import { describe, expect, it } from 'vitest';
import {
  advanceCluster,
  createInitialCluster,
  getReadyEndpoints,
  routeServiceRequest,
  rolloutIsComplete,
} from './engine';

function runSteps(state: ReturnType<typeof createInitialCluster>, count = 1) {
  for (let index = 0; index < count; index += 1) state = advanceCluster(state);
  return state;
}

describe('cluster reconciliation', () => {
  it('schedules new replicas onto nodes with available capacity', () => {
    let state = createInitialCluster(3);
    state = { ...state, desiredReplicas: 5 };
    state = runSteps(state, 5);
    expect(state.pods.filter((pod) => pod.status === 'Running')).toHaveLength(5);
    expect(state.events.some((event) => event.message.includes('5/5'))).toBe(true);
  });

  it('walks a new pod through scheduling, container creation, and readiness', () => {
    let state = createInitialCluster(1);
    state = { ...state, desiredReplicas: 2 };
    state = runSteps(state, 1);
    const created = state.pods.find((pod) => pod.id === 'pod-2')!;
    expect(created.status).toBe('Pending');
    expect(created.nodeId).not.toBeNull();
    state = runSteps(state, 1);
    expect(state.pods.find((pod) => pod.id === 'pod-2')?.status).toBe('ContainerCreating');
    state = runSteps(state, 1);
    expect(state.pods.find((pod) => pod.id === 'pod-2')?.status).toBe('Running');
    expect(state.pods.find((pod) => pod.id === 'pod-2')?.ready).toBe(false);
    state = runSteps(state, 1);
    expect(state.pods.find((pod) => pod.id === 'pod-2')?.ready).toBe(true);
  });

  it('keeps terminating pods visible for one reconciliation step', () => {
    let state = createInitialCluster(3);
    state = { ...state, desiredReplicas: 2 };
    state = runSteps(state, 1);
    expect(state.pods.some((pod) => pod.status === 'Terminating')).toBe(true);
    state = runSteps(state, 1);
    expect(state.pods.every((pod) => pod.status !== 'Terminating')).toBe(true);
    expect(state.pods).toHaveLength(2);
  });

  it('replaces a deleted pod to restore desired state', () => {
    let state = createInitialCluster(3);
    const originalId = state.pods[0].id;
    state = { ...state, pods: state.pods.filter((pod) => pod.id !== originalId) };
    state = runSteps(state, 3);
    expect(state.pods.filter((pod) => pod.status === 'Running')).toHaveLength(3);
    expect(state.pods.some((pod) => pod.id === originalId)).toBe(false);
  });

  it('restarts a crashed container without creating a duplicate pod', () => {
    let state = createInitialCluster(1);
    state = { ...state, pods: [{ ...state.pods[0], status: 'Failed' as const, ready: false }] };
    state = runSteps(state, 4);
    expect(state.pods).toHaveLength(1);
    expect(state.pods[0].status).toBe('Running');
    expect(state.pods[0].restarts).toBe(1);
  });

  it('only routes to ready pods whose labels match the service selector', () => {
    let state = createInitialCluster(3);
    state = { ...state, pods: state.pods.map((pod, index) => index === 0 ? { ...pod, ready: false } : pod) };
    expect(getReadyEndpoints(state)).toHaveLength(2);
    state = { ...state, serviceSelector: { app: 'payments' } };
    expect(getReadyEndpoints(state)).toHaveLength(0);
  });

  it('returns the selected ready backend response, including application errors', () => {
    let state = createInitialCluster(3);
    state = { ...state, pods: state.pods.map((pod, index) => index === 0 ? { ...pod, httpStatus: 502 } : pod) };
    expect(routeServiceRequest(state, 0).status).toBe(502);
    expect(routeServiceRequest(state, 0).pod?.id).toBe('pod-1');
    expect(routeServiceRequest(state, 1).status).toBe(200);
    expect(routeServiceRequest(state, 1).pod?.id).toBe('pod-2');
    state = { ...state, serviceSelector: { app: 'payments' } };
    expect(routeServiceRequest(state, 0).status).toBe(502);
    expect(routeServiceRequest(state, 0).pod).toBeUndefined();
  });

  it('shows unknown and terminating states before replacing pods on a failed node', () => {
    let state = createInitialCluster(3);
    const failedNode = state.pods[0].nodeId;
    const failedPodId = state.pods[0].id;
    state = { ...state, nodes: state.nodes.map((node) => node.id === failedNode ? { ...node, online: false } : node) };
    state = runSteps(state, 1);
    expect(state.pods.find((pod) => pod.id === failedPodId)?.status).toBe('Unknown');
    state = runSteps(state, 2);
    expect(state.pods.find((pod) => pod.id === failedPodId)?.status).toBe('Terminating');
    state = runSteps(state, 7);
    expect(state.pods.filter((pod) => pod.status === 'Running')).toHaveLength(3);
    expect(state.pods.every((pod) => pod.nodeId !== failedNode)).toBe(true);
    expect(state.pods.some((pod) => pod.id === failedPodId)).toBe(false);
  });

  it('leaves pods pending when no online node has enough capacity', () => {
    let state = createInitialCluster(3);
    state = { ...state, desiredReplicas: 30 };
    state = runSteps(state, 30);
    expect(state.pods.some((pod) => pod.status === 'Pending')).toBe(true);
    expect(state.events.some((event) => event.message.includes('Insufficient'))).toBe(true);
  });
});

describe('rolling updates', () => {
  it('honors surge capacity and finishes with only the target version', () => {
    let state = createInitialCluster(3);
    state = { ...state, targetVersion: 'v2.0.0', maxSurge: 1, maxUnavailable: 1 };
    state = { ...state, rolloutActive: true };
    let largestPodCount = state.pods.length;
    for (let index = 0; index < 20 && !rolloutIsComplete(state); index += 1) {
      state = advanceCluster(state);
      largestPodCount = Math.max(largestPodCount, state.pods.length);
    }
    expect(rolloutIsComplete(state)).toBe(true);
    expect(largestPodCount).toBeLessThanOrEqual(4);
    expect(state.pods.every((pod) => pod.version === 'v2.0.0')).toBe(true);
  });

  it('rolls back to the version recorded before the rollout', () => {
    let state = createInitialCluster(3);
    state = { ...state, previousVersion: 'v1.0.0', targetVersion: 'v2.0.0', rolloutActive: true };
    state = runSteps(state, 2);
    state = { ...state, targetVersion: state.previousVersion, rolloutActive: true };
    state = runSteps(state, 20);
    expect(state.pods.every((pod) => pod.version === 'v1.0.0')).toBe(true);
  });
});
