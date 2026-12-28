export type PodStatus = 'Pending' | 'ContainerCreating' | 'Running' | 'Failed' | 'CrashLoopBackOff' | 'Unknown' | 'Terminating';

export interface Pod {
  id: string;
  name: string;
  nodeId: string | null;
  status: PodStatus;
  version: string;
  labels: { app: string };
  cpu: number;
  ready: boolean;
  httpStatus: number;
  restarts: number;
  age: number;
  unhealthyTicks: number;
  terminationTicks: number;
}

export interface ClusterNode {
  id: string;
  name: string;
  zone: string;
  cpuCapacity: number;
  online: boolean;
  cordoned: boolean;
}

export interface ClusterEvent {
  id: number;
  tick: number;
  tone: 'info' | 'success' | 'warning' | 'error';
  message: string;
  detail: string;
}

export interface ClusterState {
  pods: Pod[];
  nodes: ClusterNode[];
  desiredReplicas: number;
  serviceSelector: { app: string };
  currentVersion: string;
  previousVersion: string;
  targetVersion: string;
  maxSurge: number;
  maxUnavailable: number;
  rolloutActive: boolean;
  events: ClusterEvent[];
  tick: number;
  nextPodNumber: number;
}

const cloneState = (state: ClusterState): ClusterState => ({
  ...state,
  pods: state.pods.map((pod) => ({ ...pod, labels: { ...pod.labels } })),
  nodes: state.nodes.map((node) => ({ ...node })),
  serviceSelector: { ...state.serviceSelector },
  events: [...state.events],
});

function addEvent(state: ClusterState, tone: ClusterEvent['tone'], message: string, detail: string) {
  state.events = [
    { id: state.tick * 100 + state.events.length, tick: state.tick, tone, message, detail },
    ...state.events,
  ].slice(0, 60);
}

function createPod(state: ClusterState, version = state.currentVersion): Pod {
  const number = state.nextPodNumber;
  state.nextPodNumber += 1;
  return {
    id: `pod-${number}`,
    name: `api-${version.replaceAll('.', '-')}-${String(number).padStart(2, '0')}`,
    nodeId: null,
    status: 'Pending',
    version,
    labels: { app: 'api' },
    cpu: 1,
    ready: false,
    httpStatus: 200,
    restarts: 0,
    age: 0,
    unhealthyTicks: 0,
    terminationTicks: 0,
  };
}

export function createInitialCluster(replicas = 3): ClusterState {
  const state: ClusterState = {
    pods: [],
    nodes: [
      { id: 'node-a', name: 'gke-core-a', zone: 'us-west1-a', cpuCapacity: 8, online: true, cordoned: false },
      { id: 'node-b', name: 'gke-core-b', zone: 'us-west1-b', cpuCapacity: 8, online: true, cordoned: false },
      { id: 'node-c', name: 'gke-core-c', zone: 'us-west1-c', cpuCapacity: 8, online: true, cordoned: false },
    ],
    desiredReplicas: replicas,
    serviceSelector: { app: 'api' },
    currentVersion: 'v1.0.0',
    previousVersion: 'v1.0.0',
    targetVersion: 'v1.0.0',
    maxSurge: 1,
    maxUnavailable: 1,
    rolloutActive: false,
    events: [],
    tick: 0,
    nextPodNumber: replicas + 1,
  };
  for (let index = 0; index < replicas; index += 1) {
    const pod = createPod(state, 'v1.0.0');
    pod.id = `pod-${index + 1}`;
    pod.nodeId = state.nodes[index % state.nodes.length].id;
    pod.status = 'Running';
    pod.ready = true;
    pod.age = 8;
    state.pods.push(pod);
  }
  state.nextPodNumber = replicas + 1;
  addEvent(state, 'success', `${replicas}/${replicas} replicas ready`, 'The Deployment controller reports that observed state matches desired state.');
  return state;
}

export function getReadyEndpoints(state: ClusterState): Pod[] {
  return state.pods.filter((pod) => (
    pod.status === 'Running'
    && pod.ready
    && pod.labels.app === state.serviceSelector.app
    && state.nodes.find((node) => node.id === pod.nodeId)?.online
  ));
}

export function rolloutIsComplete(state: ClusterState): boolean {
  const activePods = state.pods.filter((pod) => pod.status !== 'Terminating');
  const readyTargets = activePods.filter((pod) => pod.version === state.targetVersion && pod.status === 'Running' && pod.ready);
  return readyTargets.length >= state.desiredReplicas
    && state.pods.every((pod) => pod.version === state.targetVersion);
}

export function routeServiceRequest(state: ClusterState, requestIndex: number): { status: number; pod?: Pod } {
  const endpoints = getReadyEndpoints(state);
  if (endpoints.length === 0) return { status: 502 };
  const pod = endpoints[requestIndex % endpoints.length];
  return { status: pod.httpStatus, pod };
}

function usedCpu(state: ClusterState, nodeId: string) {
  return state.pods
    .filter((pod) => pod.nodeId === nodeId && pod.status !== 'Terminating')
    .reduce((total, pod) => total + pod.cpu, 0);
}

function schedulePendingPods(state: ClusterState) {
  for (const pod of state.pods) {
    if (pod.status === 'Pending') {
      if (pod.nodeId) {
        const assigned = state.nodes.find((node) => node.id === pod.nodeId);
        if (!assigned?.online || assigned.cordoned || usedCpu(state, assigned.id) > assigned.cpuCapacity) pod.nodeId = null;
      }
      if (!pod.nodeId) {
        const node = state.nodes.find((candidate) => (
          candidate.online
          && !candidate.cordoned
          && usedCpu(state, candidate.id) + pod.cpu <= candidate.cpuCapacity
        ));
        if (node) {
          pod.nodeId = node.id;
          addEvent(state, 'info', `${pod.name} assigned to ${node.name}`, `The scheduler selected ${node.zone} because the node has ${node.cpuCapacity - usedCpu(state, node.id) + pod.cpu} CPU units available.`);
        } else {
          addEvent(state, 'warning', `Insufficient CPU for ${pod.name}`, 'No online, schedulable node has enough unallocated CPU. The Pod remains Pending instead of failing silently.');
        }
      }
      if (pod.nodeId) {
        pod.age += 1;
        if (pod.age >= 2) {
          pod.status = 'ContainerCreating';
          pod.age = 0;
          addEvent(state, 'info', `${pod.name} entered ContainerCreating`, 'The kubelet accepted the Pod and is pulling the image, mounting volumes, and starting its container. It is not eligible for traffic yet.');
        }
      }
    } else if (pod.status === 'ContainerCreating') {
      pod.status = 'Running';
      pod.ready = false;
      pod.age = 0;
      addEvent(state, 'info', `${pod.name} is Running but not Ready`, 'The container process started. The readiness probe has not passed, so the Service still excludes this backend.');
    } else if (pod.status === 'Running' && !pod.ready && pod.age < 8) {
      pod.age += 1;
      pod.ready = true;
      addEvent(state, 'success', `${pod.name} passed its readiness probe`, 'The readiness endpoint returned 200. EndpointSliceController can now add this Pod to the Service backend set.');
    }
  }
}

export function advanceCluster(input: ClusterState): ClusterState {
  const state = cloneState(input);
  state.tick += 1;
  const previouslyReady = state.pods.filter((pod) => pod.ready && pod.status === 'Running').length;

  state.pods = state.pods
    .map((pod) => pod.status === 'Terminating' ? { ...pod, terminationTicks: pod.terminationTicks + 1 } : pod)
    .filter((pod) => pod.terminationTicks < 1);

  for (const pod of state.pods) {
    if (pod.status === 'Failed' || pod.status === 'CrashLoopBackOff') {
      pod.status = 'Pending';
      pod.ready = false;
      pod.restarts += 1;
      pod.age = 0;
      addEvent(state, 'warning', `Restarting ${pod.name}`, `The kubelet restarted the container (restart ${pod.restarts}). The Pod object and its identity remain in place.`);
    }
  }

  for (const node of state.nodes.filter((candidate) => !candidate.online)) {
    for (const pod of state.pods.filter((candidate) => candidate.nodeId === node.id)) {
      pod.unhealthyTicks += 1;
      pod.status = 'Unknown';
      pod.ready = false;
      if (pod.unhealthyTicks === 1) {
        addEvent(state, 'error', `${node.name} stopped reporting heartbeats`, `${pod.name} enters Unknown. Kubernetes waits before evicting because a short network partition should not cause unnecessary replacement.`);
      }
      if (pod.unhealthyTicks >= 3) {
        pod.status = 'Terminating';
        pod.ready = false;
        pod.terminationTicks = 0;
        pod.unhealthyTicks = 0;
        addEvent(state, 'warning', `${pod.name} is being evicted from ${node.name}`, 'The node missed the simulated grace period. The Pod enters Terminating while the Deployment creates a new identity on a healthy node.');
      }
    }
  }

  if (state.rolloutActive) {
    const activePods = state.pods.filter((pod) => pod.status !== 'Terminating');
    const readyTargets = activePods.filter((pod) => pod.version === state.targetVersion && pod.ready && pod.status === 'Running').length;
    const total = activePods.length;
    if (readyTargets < state.desiredReplicas && total < state.desiredReplicas + state.maxSurge) {
      const pod = createPod(state, state.targetVersion);
      state.pods.push(pod);
      addEvent(state, 'info', `Rolling out ${state.targetVersion}`, `The new ReplicaSet adds ${pod.name}. maxSurge=${state.maxSurge} permits up to ${state.desiredReplicas + state.maxSurge} total Pods.`);
    }
    const readyAfterAdd = state.pods.filter((pod) => pod.version === state.targetVersion && pod.ready && pod.status === 'Running').length;
    const oldPods = state.pods.filter((pod) => pod.version !== state.targetVersion && pod.status !== 'Terminating');
    const minimumAvailable = state.desiredReplicas - state.maxUnavailable;
    const readyTotal = state.pods.filter((pod) => pod.ready && pod.status === 'Running').length;
    if (oldPods.length > 0 && readyAfterAdd > 0 && readyTotal > minimumAvailable) {
      const old = oldPods[0];
      old.status = 'Terminating';
      old.ready = false;
      addEvent(state, 'info', `Retiring ${old.name}`, 'A new Pod is ready, so the old ReplicaSet can scale down without violating maxUnavailable.');
    }
  } else {
    const activePods = state.pods.filter((pod) => pod.status !== 'Terminating');
    if (activePods.length < state.desiredReplicas) {
      const pod = createPod(state);
      state.pods.push(pod);
      addEvent(state, 'info', `Deployment creates ${pod.name}`, `Observed count is ${activePods.length}; desired count is ${state.desiredReplicas}. Reconciliation creates a replacement.`);
    } else if (activePods.length > state.desiredReplicas) {
      const excess = activePods[activePods.length - 1];
      excess.status = 'Terminating';
      excess.ready = false;
      addEvent(state, 'info', `Deployment removes ${excess.name}`, 'Desired replica count decreased. The ReplicaSet scales down excess Pods.');
    }
  }

  schedulePendingPods(state);

  if (rolloutIsComplete(state)) {
    if (state.rolloutActive) {
      addEvent(state, 'success', `Rollout to ${state.targetVersion} complete`, `${state.desiredReplicas} new Pods are ready and the old ReplicaSet has scaled to zero.`);
    }
    state.rolloutActive = false;
    state.currentVersion = state.targetVersion;
    state.previousVersion = state.targetVersion;
  }

  const readyNow = state.pods.filter((pod) => pod.ready && pod.status === 'Running').length;
  if (!state.rolloutActive && readyNow === state.desiredReplicas && previouslyReady !== state.desiredReplicas) {
    addEvent(state, 'success', `${readyNow}/${state.desiredReplicas} replicas ready`, 'Observed state once again matches desired state. This is self-healing through reconciliation.');
  }
  return state;
}
