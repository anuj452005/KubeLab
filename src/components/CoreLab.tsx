import { useEffect, useState } from 'react';
import {
  ArrowRight, Check, ChevronDown, CircleDot, CloudCog, Code2,
  GraduationCap, Hexagon, Info, Pause, Play, RefreshCcw, RotateCcw, Route, Send,
  Server, ServerCrash, ShieldAlert, StepForward, Trash2, TriangleAlert, Zap,
} from 'lucide-react';
import { advanceCluster, createInitialCluster, getReadyEndpoints, routeServiceRequest, type ClusterState, type Pod } from '../simulation/engine';
import type { LabKind } from '../data/curriculum';
import { LabWorkbench } from './LabWorkbench';
import { getCoreGuidance, LiveGuidance } from './guidance';
import { PodTutorial, podTutorialSteps } from './PodTutorial';

function initialState(kind: LabKind): ClusterState {
  const state = createInitialCluster(kind === 'pods' ? 1 : kind === 'nodes' ? 4 : 3);
  if (kind === 'troubleshooting') {
    state.pods = state.pods.map((pod, index) => index === 0 ? { ...pod, httpStatus: 502 } : pod);
    state.events = [{ id: 99, tick: 0, tone: 'error', message: 'Users report intermittent 502 responses', detail: 'Every Pod is Running and Ready, but one application backend returns 502 on /checkout. Readiness does not prove application correctness.' }, ...state.events];
  }
  return state;
}

const labTasks: Partial<Record<LabKind, string>> = {
  pods: 'Crash the container, then single-step through the kubelet restart. Compare the Pod identity before and after.',
  deployments: 'Delete a running Pod without changing replicas. Press Step until its replacement becomes ready.',
  services: 'Change the selector to payments. Send a request, then restore api and remove readiness from one Pod.',
  scaling: 'Set desired replicas to 30 and step until the scheduler runs out of usable CPU. Read the Pending event.',
  rollout: 'Start v2.0.0 and step until two versions coexist. Roll back before the old ReplicaSet disappears.',
  nodes: 'Take a node offline. Watch Pods become Unknown before the grace period allows rescheduling.',
  troubleshooting: 'Every backend is Ready, but one returns 502. Send requests to see routing change, then fix only the failing application backend.',
};

function statusClass(status: Pod['status'], ready: boolean) {
  if (status === 'Running' && ready) return 'running';
  if (status === 'Running') return 'degraded';
  if (status === 'Pending' || status === 'ContainerCreating') return 'pending';
  if (status === 'Unknown') return 'unknown';
  return 'failed';
}

export function CoreLab({ kind }: { kind: LabKind }) {
  const [state, setState] = useState<ClusterState>(() => initialState(kind));
  const [playing, setPlaying] = useState(false);
  const [selectedPodId, setSelectedPodId] = useState<string | null>(null);
  const [requestResult, setRequestResult] = useState<{ status: number; text: string } | null>(null);
  const [requestCount, setRequestCount] = useState(0);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [workbenchResetKey, setWorkbenchResetKey] = useState(0);
  const [workbenchTab, setWorkbenchTab] = useState<'events' | 'terminal' | 'metrics'>('events');
  const [tutorialStep, setTutorialStep] = useState<number | null>(null);
  const [tutorialComplete, setTutorialComplete] = useState(false);
  const [tutorialReviewMode, setTutorialReviewMode] = useState(false);
  const [playbackNotice, setPlaybackNotice] = useState<string | null>(null);

  const resetSimulation = () => {
    setState(initialState(kind));
    setPlaying(false);
    setSelectedPodId(null);
    setRequestResult(null);
    setRequestCount(0);
    setShowAllEvents(false);
    setPlaybackNotice(null);
    setWorkbenchResetKey((current) => current + 1);
    if (tutorialStep === podTutorialSteps.length - 1) {
      setTutorialStep(null);
      setTutorialComplete(true);
    }
  };

  const startTutorial = () => {
    resetSimulation();
    setTutorialComplete(false);
    setTutorialReviewMode(false);
    setTutorialStep(0);
  };

  const navigateTutorial = (direction: -1 | 1) => {
    setTutorialReviewMode(true);
    setTutorialStep((current) => current === null ? 0 : Math.min(podTutorialSteps.length - 1, Math.max(0, current + direction)));
  };

  useEffect(() => {
    setState(initialState(kind));
    setPlaying(false);
    setSelectedPodId(null);
    setRequestResult(null);
    setRequestCount(0);
    setShowAllEvents(false);
    setWorkbenchResetKey((current) => current + 1);
  }, [kind]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setState((current) => advanceCluster(current)), 1200);
    return () => window.clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    if (tutorialReviewMode) return;
    if (tutorialStep === 0 && state.pods.some((pod) => pod.status === 'CrashLoopBackOff' || pod.status === 'Failed')) setTutorialStep(1);
    if (tutorialStep === 1 && state.pods.some((pod) => pod.status === 'Pending')) setTutorialStep(2);
    if (tutorialStep === 2 && state.pods.some((pod) => pod.status === 'ContainerCreating')) setTutorialStep(3);
    if (tutorialStep === 3 && state.pods.some((pod) => pod.status === 'Running' && !pod.ready)) setTutorialStep(4);
    if (tutorialStep === 4 && state.pods.some((pod) => pod.restarts > 0 && pod.status === 'Running' && pod.ready)) setTutorialStep(5);
    if (tutorialStep === 5 && workbenchTab === 'terminal') setTutorialStep(6);
  }, [state, tutorialStep, workbenchTab]);

  const endpoints = getReadyEndpoints(state);
  const readyPods = state.pods.filter((pod) => pod.ready && pod.status === 'Running').length;
  const selectedPod = state.pods.find((pod) => pod.id === selectedPodId) ?? state.pods[0];
  const cpuUsed = state.pods.filter((pod) => pod.status !== 'Terminating').reduce((sum, pod) => sum + pod.cpu, 0);
  const cpuCapacity = state.nodes.filter((node) => node.online).reduce((sum, node) => sum + node.cpuCapacity, 0);
  const eventList = showAllEvents ? state.events : state.events.slice(0, 5);
  const task = labTasks[kind] ?? labTasks.nodes;
  const isSettled = !state.rolloutActive
    && readyPods === state.desiredReplicas
    && state.pods.every((pod) => pod.status === 'Running' && pod.ready);
  const tutorialTarget = tutorialStep === null ? null : podTutorialSteps[tutorialStep].id;
  const evidencePod = tutorialStep === null ? null : state.pods.find((pod) => pod.status !== 'Running' || !pod.ready || pod.restarts > 0) ?? state.pods[0];

  useEffect(() => {
    if (!tutorialTarget) return;
    const target = document.querySelector(`[data-tutorial="${tutorialTarget === 'pending' || tutorialTarget === 'creating' || tutorialTarget === 'unready' || tutorialTarget === 'ready' ? 'step' : tutorialTarget}"]`);
    target?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }, [tutorialTarget]);

  useEffect(() => {
    if (playing && isSettled) {
      setPlaying(false);
      setPlaybackNotice(`Stable at tick ${state.tick}. Reconciliation is complete.`);
    }
  }, [playing, isSettled, state.tick]);

  useEffect(() => {
    if (!isSettled) setPlaybackNotice(null);
  }, [isSettled]);

  const sendRequest = () => {
    const response = routeServiceRequest(state, requestCount);
    setRequestCount((current) => current + 1);
    if (!response.pod) {
      setRequestResult({ status: 502, text: '502 from the Service data plane: zero ready endpoints matched the selector.' });
    } else {
      setRequestResult({
        status: response.status,
        text: `${response.status} from ${response.pod.name} · selected from ${getReadyEndpoints(state).length} ready endpoints; application HTTP status was returned unchanged.`,
      });
    }
  };

  const updatePod = (update: (pod: Pod) => Pod) => {
    setState((current) => {
      const target = current.pods.find((pod) => pod.id === selectedPodId) ?? current.pods[0];
      if (!target) return current;
      return { ...current, pods: current.pods.map((pod) => pod.id === target.id ? update(pod) : pod) };
    });
  };

  const crashContainer = () => {
    setTutorialReviewMode(false);
    setState((current) => {
      const target = current.pods.find((pod) => pod.id === selectedPodId) ?? current.pods[0];
      if (!target) return current;
      const nextEventId = Math.max(0, ...current.events.map((event) => event.id)) + 1;
      return {
        ...current,
        pods: current.pods.map((pod) => pod.id === target.id ? { ...pod, status: 'CrashLoopBackOff', ready: false, age: 0 } : pod),
        events: [{
          id: nextEventId,
          tick: current.tick,
          tone: 'error',
          message: `${target.name} crashed`,
          detail: 'Readiness is false and the Service removed its endpoint. The kubelet will apply restart behavior on the next reconciliation step.',
        }, ...current.events],
      };
    });
  };

  const deletePod = () => setState((current) => ({ ...current, pods: current.pods.filter((pod) => pod.id !== (selectedPodId ?? current.pods[0]?.id)) }));
  const updateNode = (nodeId: string, update: Partial<ClusterState['nodes'][number]>) => setState((current) => ({ ...current, nodes: current.nodes.map((node) => node.id === nodeId ? { ...node, ...update } : node) }));
  const drainNode = (nodeId: string) => setState((current) => ({
    ...current,
    nodes: current.nodes.map((node) => node.id === nodeId ? { ...node, cordoned: true } : node),
    pods: current.pods.map((pod) => pod.nodeId === nodeId ? { ...pod, status: 'Terminating', ready: false, terminationTicks: 0 } : pod),
  }));
  const nodeUsage = (nodeId: string) => state.pods.filter((pod) => pod.nodeId === nodeId).reduce((sum, pod) => sum + pod.cpu, 0);

  return (
    <div className={`simulation-shell ${tutorialStep !== null ? 'tutorial-active' : ''}`} data-tutorial-step={tutorialTarget ?? undefined}>
      <div className="sim-topbar">
        <div className="sim-metrics">
          <div><span>DESIRED</span><strong>{state.desiredReplicas}</strong><small>replicas</small></div>
          <div><span>OBSERVED</span><strong className={readyPods === state.desiredReplicas ? 'green-text' : 'amber-text'}>{readyPods}</strong><small>ready</small></div>
          <div><span>ENDPOINTS</span><strong>{endpoints.length}</strong><small>ready</small></div>
          <div className="capacity-metric"><span>CPU ALLOCATION</span><strong>{cpuUsed}<small> / {cpuCapacity}</small></strong><div className="mini-meter"><i style={{ width: `${Math.min(100, (cpuUsed / Math.max(cpuCapacity, 1)) * 100)}%` }} /></div></div>
        </div>
        <div className="playback-controls">
          <button className={playing ? 'pause-button' : 'play-button'} onClick={() => {
            if (playing) setPlaying(false);
            else if (isSettled) setPlaybackNotice('Cluster is already stable. Trigger an action to continue.');
            else setPlaying(true);
          }}>{playing ? <Pause size={15} /> : <Play size={15} />}{playing ? 'Pause' : 'Run'}</button>
          <button className={tutorialTarget === 'pending' || tutorialTarget === 'creating' || tutorialTarget === 'unready' || tutorialTarget === 'ready' ? 'tutorial-target' : ''} data-tutorial="step" onClick={() => { setTutorialReviewMode(false); setState((current) => advanceCluster(current)); }} title="Advance one reconciliation step"><StepForward size={16} /><span>Step</span></button>
          <button className={tutorialTarget === 'reset' ? 'tutorial-target' : ''} data-tutorial="reset" onClick={resetSimulation} title="Reset simulation"><RefreshCcw size={15} /><span>Reset</span></button>
          {kind === 'pods' && <button className="guide-button" onClick={startTutorial}><GraduationCap size={15} /><span>Guide me</span></button>}
        </div>
      </div>

      {playbackNotice && <div className="playback-notice" role="status">{playbackNotice}</div>}
      <LiveGuidance guidance={getCoreGuidance(state, kind)} />
      <PodTutorial step={tutorialStep} completed={tutorialComplete} onSkip={() => setTutorialStep(null)} onReplay={startTutorial} onNavigate={navigateTutorial} />
      <div className="sim-body">
        <div className="cluster-viewport">
          <div className="viewport-heading"><div><span className="eyebrow">CLUSTER VIEW</span><span className="cluster-name"><i /> production · us-west1</span></div><button className="send-request" onClick={sendRequest}><Send size={14} /> Send request</button></div>
          <div className="traffic-lane">
            <div className="traffic-source"><GlobeIcon /><span>client</span></div>
            <div className="traffic-connection"><i /><i /><i /><ArrowRight size={15} /></div>
            <div className="service-object"><Route size={19} /><div><strong>api</strong><span>ClusterIP · :80</span></div><small>app={state.serviceSelector.app}</small></div>
            <div className="traffic-connection"><i /><i /><i /><ArrowRight size={15} /></div>
            <div className="endpoint-count"><strong>{endpoints.length}</strong><span>endpoints</span></div>
          </div>
          {requestResult && <div className={`request-result ${requestResult.status === 200 ? 'success' : 'error'}`}><span>{requestResult.status}</span><p>{requestResult.text}</p></div>}

          <div className="node-grid">
            {state.nodes.map((node) => (
              <div className={`cluster-node ${!node.online ? 'offline' : ''} ${node.cordoned ? 'cordoned' : ''} ${evidencePod?.nodeId === node.id ? 'evidence-node' : ''}`} key={node.id}>
                <div className="node-heading"><div><Server size={16} /><strong>{node.name}</strong></div><span className={`node-state ${node.online ? 'online' : ''}`}>{!node.online ? 'NotReady' : node.cordoned ? 'Cordoned' : 'Ready'}</span></div>
                <div className="node-meta"><span>{node.zone}</span><span>{nodeUsage(node.id)}/{node.cpuCapacity} CPU</span></div>
                <div className="node-capacity"><i style={{ width: `${Math.min(100, (nodeUsage(node.id) / node.cpuCapacity) * 100)}%` }} /></div>
                <div className="node-pods">
                  {state.pods.filter((pod) => pod.nodeId === node.id).map((pod) => (
                    <button key={pod.id} className={`pod-object ${statusClass(pod.status, pod.ready)} ${selectedPod?.id === pod.id ? 'selected' : ''} ${evidencePod?.id === pod.id ? 'evidence-target' : ''}`} onClick={() => setSelectedPodId(pod.id)}>
                      <div className="pod-object-top"><Hexagon size={17} /><span className="pod-status-dot" /><small>{pod.version}</small></div>
                      <strong>{pod.name}</strong>
                      <span>{pod.status}{pod.status === 'Running' && !pod.ready ? ' · not ready' : ''}</span>
                      <small>{pod.cpu} CPU {pod.restarts > 0 ? `· ${pod.restarts} restarts` : ''}</small>
                    </button>
                  ))}
                  {state.pods.filter((pod) => !pod.nodeId).length === 0 && state.pods.filter((pod) => pod.nodeId === node.id).length === 0 && <div className="empty-node"><CloudCog size={20} /><span>Available capacity</span></div>}
                </div>
                {kind === 'nodes' && <div className="node-actions"><button onClick={() => updateNode(node.id, { online: !node.online })}>{node.online ? <ServerCrash size={12} /> : <Zap size={12} />}{node.online ? 'Fail' : 'Recover'}</button><button onClick={() => updateNode(node.id, { cordoned: !node.cordoned })}>{node.cordoned ? 'Uncordon' : 'Cordon'}</button><button disabled={!node.online} onClick={() => drainNode(node.id)}>Drain</button></div>}
              </div>
            ))}
          </div>
          {state.pods.some((pod) => !pod.nodeId) && <div className="unscheduled-row"><span>UNSCHEDULED</span><div>{state.pods.filter((pod) => !pod.nodeId).map((pod) => <button key={pod.id} className={`pod-object ${statusClass(pod.status, pod.ready)}`} onClick={() => setSelectedPodId(pod.id)}><Hexagon size={15} /><strong>{pod.name}</strong><span>{pod.status}</span></button>)}</div></div>}
        </div>

        <aside className="lab-controls">
          <div className="control-section"><span className="eyebrow">EXPERIMENT CONTROLS</span><h3>Change the system</h3></div>
          {(kind === 'deployments' || kind === 'scaling') && <label className="control-field"><span>Desired replicas <strong>{state.desiredReplicas}</strong></span><select value={state.desiredReplicas} onChange={(event) => setState((current) => ({ ...current, desiredReplicas: Number(event.target.value) }))}>{[1, 3, 5, 8, 12, 20, 24, 30].map((count) => <option key={count} value={count}>{count} replicas</option>)}</select><ChevronDown size={14} /></label>}
          {kind === 'services' && <div className="control-section"><label className="control-field"><span>Service selector</span><select value={state.serviceSelector.app} onChange={(event) => setState((current) => ({ ...current, serviceSelector: { app: event.target.value } }))}><option value="api">app=api</option><option value="payments">app=payments</option></select><ChevronDown size={14} /></label><button className="control-action" onClick={() => updatePod((pod) => ({ ...pod, ready: !pod.ready }))}><CircleDot size={14} /> Toggle selected readiness</button></div>}
          {kind === 'rollout' && <div className="control-section"><label className="control-field"><span>maxSurge</span><select value={state.maxSurge} onChange={(event) => setState((current) => ({ ...current, maxSurge: Number(event.target.value) }))}><option value={0}>0</option><option value={1}>1</option><option value={2}>2</option></select></label><label className="control-field"><span>maxUnavailable</span><select value={state.maxUnavailable} onChange={(event) => setState((current) => ({ ...current, maxUnavailable: Number(event.target.value) }))}><option value={0}>0</option><option value={1}>1</option></select></label><button className="control-action primary-control" onClick={() => setState((current) => ({ ...current, previousVersion: current.currentVersion, targetVersion: 'v2.0.0', rolloutActive: true }))}><Zap size={14} /> Deploy v2.0.0</button><button className="control-action" onClick={() => setState((current) => ({ ...current, targetVersion: current.previousVersion, rolloutActive: true }))}><RotateCcw size={14} /> Roll back</button></div>}
          {(kind === 'pods' || kind === 'deployments') && <div className="control-section">{kind === 'pods' && <button className={`control-action danger-control ${tutorialTarget === 'crash' ? 'tutorial-target' : ''}`} data-tutorial="crash" onClick={crashContainer}><TriangleAlert size={14} /> Crash container</button>}<button className="control-action" onClick={deletePod}><Trash2 size={14} /> Delete selected Pod</button></div>}
          {kind === 'troubleshooting' && <div className="control-section"><button className="control-action primary-control" onClick={() => updatePod((pod) => ({ ...pod, httpStatus: 200 }))}><Check size={14} /> Fix selected application</button><button className="control-action" onClick={() => updatePod((pod) => ({ ...pod, httpStatus: 502 }))}><ShieldAlert size={14} /> Return 502 from selected</button><button className="control-action" onClick={() => updatePod((pod) => ({ ...pod, ready: !pod.ready }))}><CircleDot size={14} /> Toggle selected readiness</button></div>}
          <details className="try-this lab-goal"><summary><Info size={16} /><span>LAB GOAL</span></summary><p>{task}</p></details>
          {selectedPod && <div className="object-inspector"><div><span className="eyebrow">SELECTED OBJECT</span><Code2 size={15} /></div><strong>{selectedPod.name}</strong><dl><div><dt>Phase</dt><dd>{selectedPod.status}</dd></div><div><dt>Ready</dt><dd>{String(selectedPod.ready)}</dd></div><div><dt>Version</dt><dd>{selectedPod.version}</dd></div><div><dt>Node</dt><dd>{selectedPod.nodeId ?? 'unassigned'}</dd></div><div><dt>Restarts</dt><dd>{selectedPod.restarts}</dd></div><div><dt>HTTP status</dt><dd>{selectedPod.httpStatus}</dd></div></dl></div>}
        </aside>
      </div>

      <LabWorkbench key={workbenchResetKey} state={state} events={eventList} totalEvents={state.events.length} showAllEvents={showAllEvents} onToggleEvents={() => setShowAllEvents((value) => !value)} onTabChange={(tab) => { setWorkbenchTab(tab); if (tab === 'terminal') setTutorialReviewMode(false); }} tutorialTarget={tutorialTarget} />
    </div>
  );
}

function GlobeIcon() {
  return <span className="globe-icon"><Route size={18} /></span>;
}
