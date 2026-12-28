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
import { PodTutorial } from './PodTutorial';
import { coreTutorialSteps, useGuidedTutorial } from './tutorial';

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

function matchesCoreStep(action: string, state: ClusterState) {
  const pods = state.pods;
  const has = (status: Pod['status']) => pods.some((pod) => pod.status === status);
  const readyCount = pods.filter((pod) => pod.ready && pod.status === 'Running').length;
  switch (action) {
    case 'pending': return has('Pending');
    case 'creating': return has('ContainerCreating');
    case 'unready': return pods.some((pod) => pod.status === 'Running' && !pod.ready);
    case 'ready': return readyCount === state.desiredReplicas;
    case 'scale-ready': return pods.length === state.desiredReplicas && pods.every((pod) => pod.status === 'Running' && pod.ready);
    case 'coexist': return pods.some((pod) => pod.version === 'v1.0.0') && pods.some((pod) => pod.version === 'v2.0.0');
    case 'rollout-ready': return state.rolloutActive && pods.some((pod) => pod.version === 'v2.0.0' && pod.status === 'Running' && pod.ready);
    case 'rollback-ready': return pods.length === state.desiredReplicas && pods.every((pod) => pod.version === 'v1.0.0' && pod.status === 'Running' && pod.ready);
    case 'unknown': return has('Unknown');
    case 'terminating': return has('Terminating');
    default: return false;
  }
}

export function CoreLab({ kind }: { kind: LabKind }) {
  const [state, setState] = useState<ClusterState>(() => initialState(kind));
  const [playing, setPlaying] = useState(false);
  const [selectedPodId, setSelectedPodId] = useState<string | null>(null);
  const [requestResult, setRequestResult] = useState<{ status: number; text: string } | null>(null);
  const [requestCount, setRequestCount] = useState(0);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [workbenchResetKey, setWorkbenchResetKey] = useState(0);
  const [, setWorkbenchTab] = useState<'events' | 'terminal' | 'metrics'>('events');
  const [playbackNotice, setPlaybackNotice] = useState<string | null>(null);
  const tutorialSteps = coreTutorialSteps[kind] ?? [];

  const resetToInitial = () => {
    setState(initialState(kind));
    setPlaying(false);
    setSelectedPodId(null);
    setRequestResult(null);
    setRequestCount(0);
    setShowAllEvents(false);
    setPlaybackNotice(null);
    setWorkbenchTab('events');
    setWorkbenchResetKey((current) => current + 1);
  };
  const tutorial = useGuidedTutorial(tutorialSteps, resetToInitial);
  const { stepIndex: tutorialStep, completed: tutorialComplete, currentStep, completeAction } = tutorial;
  const resetSimulation = () => {
    resetToInitial();
    if (currentStep?.action === 'reset') completeAction('reset');
  };
  const startTutorial = () => tutorial.start();
  const navigateTutorial = (direction: -1 | 1) => tutorial.navigate(direction);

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
  const tutorialTarget = currentStep?.target ?? null;
  const evidencePod = currentStep && ['pod-event', 'node-event', 'rollout'].includes(currentStep.evidence) ? state.pods.find((pod) => pod.status !== 'Running' || !pod.ready || pod.restarts > 0) ?? state.pods[0] : null;
  const evidenceNode = currentStep?.evidence === 'node-event' ? state.nodes.find((node) => !node.online || node.cordoned) : evidencePod ? state.nodes.find((node) => node.id === evidencePod.nodeId) : null;

  useEffect(() => {
    if (!tutorialTarget) return;
    const target = document.querySelector(`[data-tutorial="${tutorialTarget}"]`);
    target?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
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

  const advanceOneStep = () => {
    const next = advanceCluster(state);
    setState(next);
    if (currentStep && matchesCoreStep(currentStep.action, next)) completeAction(currentStep.action);
  };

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
    const action = currentStep?.action;
    if ((action === 'request-ok' && response.status === 200) || ((action === 'request-error' || action === 'request-failure') && response.status >= 500)) completeAction(action);
  };

  const updatePod = (update: (pod: Pod) => Pod, action?: string) => {
    if (action) completeAction(action);
    setState((current) => {
      const target = current.pods.find((pod) => pod.id === selectedPodId) ?? current.pods[0];
      if (!target) return current;
      return { ...current, pods: current.pods.map((pod) => pod.id === target.id ? update(pod) : pod) };
    });
  };

  const toggleSelectedReadiness = () => updatePod((pod) => ({ ...pod, ready: !pod.ready }), selectedPod?.ready ? 'readiness-off' : 'readiness-on');

  const crashContainer = () => {
    completeAction('crash');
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

  const deletePod = () => {
    completeAction('delete');
    setState((current) => ({ ...current, pods: current.pods.filter((pod) => pod.id !== (selectedPodId ?? current.pods[0]?.id)) }));
  };
  const updateNode = (nodeId: string, update: Partial<ClusterState['nodes'][number]>) => setState((current) => ({ ...current, nodes: current.nodes.map((node) => node.id === nodeId ? { ...node, ...update } : node) }));
  const drainNode = (nodeId: string) => {
    completeAction('drain');
    setState((current) => ({
      ...current,
      nodes: current.nodes.map((node) => node.id === nodeId ? { ...node, cordoned: true } : node),
      pods: current.pods.map((pod) => pod.nodeId === nodeId ? { ...pod, status: 'Terminating', ready: false, terminationTicks: 0 } : pod),
    }));
  };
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
          <button className={tutorialTarget === 'step' ? 'tutorial-target' : ''} data-tutorial="step" onClick={advanceOneStep} title="Advance one reconciliation step"><StepForward size={16} /><span>Step</span></button>
          <button className={tutorialTarget === 'reset' ? 'tutorial-target' : ''} data-tutorial="reset" onClick={resetSimulation} title="Reset simulation"><RefreshCcw size={15} /><span>Reset</span></button>
          {tutorialSteps.length > 0 && <button className="guide-button" onClick={startTutorial}><GraduationCap size={15} /><span>Guide me</span></button>}
        </div>
      </div>

      {playbackNotice && <div className="playback-notice" role="status">{playbackNotice}</div>}
      <LiveGuidance guidance={getCoreGuidance(state, kind)} />
      <PodTutorial steps={tutorialSteps} step={tutorialStep} completed={tutorialComplete} onSkip={tutorial.skip} onReplay={startTutorial} onNavigate={navigateTutorial} />
      <div className="sim-body">
        <div className="cluster-viewport">
          <div className="viewport-heading"><div><span className="eyebrow">CLUSTER VIEW</span><span className="cluster-name"><i /> production · us-west1</span></div><button className={`send-request ${tutorialTarget === 'request' ? 'tutorial-target' : ''}`} data-tutorial="request" onClick={sendRequest}><Send size={14} /> Send request</button></div>
          <div className="traffic-lane">
            <div className="traffic-source"><GlobeIcon /><span>client</span></div>
            <div className="traffic-connection"><i /><i /><i /><ArrowRight size={15} /></div>
            <div className={`service-object ${currentStep?.evidence.includes('service') ? 'evidence-target' : ''}`}><Route size={19} /><div><strong>api</strong><span>ClusterIP · :80</span></div><small>app={state.serviceSelector.app}</small></div>
            <div className="traffic-connection"><i /><i /><i /><ArrowRight size={15} /></div>
            <div className={`endpoint-count ${currentStep?.evidence === 'capacity' ? 'evidence-target' : ''}`}><strong>{endpoints.length}</strong><span>endpoints</span></div>
          </div>
          {requestResult && <div className={`request-result ${requestResult.status === 200 ? 'success' : 'error'} ${currentStep?.evidence.includes('request') ? 'evidence-target' : ''}`}><span>{requestResult.status}</span><p>{requestResult.text}</p></div>}

          <div className="node-grid">
            {state.nodes.map((node) => (
              <div className={`cluster-node ${!node.online ? 'offline' : ''} ${node.cordoned ? 'cordoned' : ''} ${evidenceNode?.id === node.id ? 'evidence-node' : ''}`} key={node.id}>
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
                {kind === 'nodes' && <div className="node-actions"><button className={tutorialTarget === 'node-fail' ? 'tutorial-target' : ''} data-tutorial="node-fail" onClick={() => { updateNode(node.id, { online: !node.online }); completeAction(node.online ? 'node-fail' : 'node-recover'); }}>{node.online ? <ServerCrash size={12} /> : <Zap size={12} />}{node.online ? 'Fail' : 'Recover'}</button><button onClick={() => updateNode(node.id, { cordoned: !node.cordoned })}>{node.cordoned ? 'Uncordon' : 'Cordon'}</button><button className={tutorialTarget === 'drain' ? 'tutorial-target' : ''} data-tutorial="drain" disabled={!node.online} onClick={() => drainNode(node.id)}>Drain</button></div>}
              </div>
            ))}
          </div>
          {state.pods.some((pod) => !pod.nodeId) && <div className="unscheduled-row"><span>UNSCHEDULED</span><div>{state.pods.filter((pod) => !pod.nodeId).map((pod) => <button key={pod.id} className={`pod-object ${statusClass(pod.status, pod.ready)}`} onClick={() => setSelectedPodId(pod.id)}><Hexagon size={15} /><strong>{pod.name}</strong><span>{pod.status}</span></button>)}</div></div>}
        </div>

        <aside className="lab-controls">
          <div className="control-section"><span className="eyebrow">EXPERIMENT CONTROLS</span><h3>Change the system</h3></div>
          {(kind === 'deployments' || kind === 'scaling') && <label className={`control-field ${tutorialTarget === 'replicas' ? 'tutorial-target' : ''}`} data-tutorial="replicas"><span>Desired replicas <strong>{state.desiredReplicas}</strong></span><select value={state.desiredReplicas} onChange={(event) => { const replicas = Number(event.target.value); setState((current) => ({ ...current, desiredReplicas: replicas })); completeAction(replicas === 30 ? 'replicas-high' : replicas === 3 ? 'replicas-low' : 'replicas-other'); }}>{[1, 3, 5, 8, 12, 20, 24, 30].map((count) => <option key={count} value={count}>{count} replicas</option>)}</select><ChevronDown size={14} /></label>}
          {kind === 'services' && <div className="control-section"><label className={`control-field ${tutorialTarget === 'selector' ? 'tutorial-target' : ''}`} data-tutorial="selector"><span>Service selector</span><select value={state.serviceSelector.app} onChange={(event) => { const selector = event.target.value; setState((current) => ({ ...current, serviceSelector: { app: selector } })); completeAction(`selector-${selector}`); }}><option value="api">app=api</option><option value="payments">app=payments</option></select><ChevronDown size={14} /></label><button className={`control-action ${tutorialTarget === 'readiness' ? 'tutorial-target' : ''}`} data-tutorial="readiness" onClick={toggleSelectedReadiness}><CircleDot size={14} /> Toggle selected readiness</button></div>}
          {kind === 'rollout' && <div className="control-section"><label className="control-field"><span>maxSurge</span><select value={state.maxSurge} onChange={(event) => setState((current) => ({ ...current, maxSurge: Number(event.target.value) }))}><option value={0}>0</option><option value={1}>1</option><option value={2}>2</option></select></label><label className="control-field"><span>maxUnavailable</span><select value={state.maxUnavailable} onChange={(event) => setState((current) => ({ ...current, maxUnavailable: Number(event.target.value) }))}><option value={0}>0</option><option value={1}>1</option></select></label><button className={`control-action primary-control ${tutorialTarget === 'deploy' ? 'tutorial-target' : ''}`} data-tutorial="deploy" onClick={() => { setState((current) => ({ ...current, previousVersion: current.currentVersion, targetVersion: 'v2.0.0', rolloutActive: true })); completeAction('deploy'); }}><Zap size={14} /> Deploy v2.0.0</button><button className={`control-action ${tutorialTarget === 'rollback' ? 'tutorial-target' : ''}`} data-tutorial="rollback" onClick={() => { setState((current) => ({ ...current, targetVersion: current.previousVersion, rolloutActive: true })); completeAction('rollback'); }}><RotateCcw size={14} /> Roll back</button></div>}
          {(kind === 'pods' || kind === 'deployments') && <div className="control-section">{kind === 'pods' && <button className={`control-action danger-control ${tutorialTarget === 'crash' ? 'tutorial-target' : ''}`} data-tutorial="crash" onClick={crashContainer}><TriangleAlert size={14} /> Crash container</button>}<button className={`control-action ${tutorialTarget === 'delete' ? 'tutorial-target' : ''}`} data-tutorial="delete" onClick={deletePod}><Trash2 size={14} /> Delete selected Pod</button></div>}
          {kind === 'troubleshooting' && <div className="control-section"><button className={`control-action primary-control ${tutorialTarget === 'app-fix' ? 'tutorial-target' : ''}`} data-tutorial="app-fix" onClick={() => updatePod((pod) => ({ ...pod, httpStatus: 200 }), 'app-fix')}><Check size={14} /> Fix selected application</button><button className={`control-action ${tutorialTarget === 'app-error' ? 'tutorial-target' : ''}`} data-tutorial="app-error" onClick={() => updatePod((pod) => ({ ...pod, httpStatus: 502 }), 'app-error')}><ShieldAlert size={14} /> Return 502 from selected</button><button className={`control-action ${tutorialTarget === 'readiness' ? 'tutorial-target' : ''}`} data-tutorial="readiness" onClick={toggleSelectedReadiness}><CircleDot size={14} /> Toggle selected readiness</button></div>}
          <details className="try-this lab-goal"><summary><Info size={16} /><span>LAB GOAL</span></summary><p>{task}</p></details>
          {selectedPod && <div className="object-inspector"><div><span className="eyebrow">SELECTED OBJECT</span><Code2 size={15} /></div><strong>{selectedPod.name}</strong><dl><div><dt>Phase</dt><dd>{selectedPod.status}</dd></div><div><dt>Ready</dt><dd>{String(selectedPod.ready)}</dd></div><div><dt>Version</dt><dd>{selectedPod.version}</dd></div><div><dt>Node</dt><dd>{selectedPod.nodeId ?? 'unassigned'}</dd></div><div><dt>Restarts</dt><dd>{selectedPod.restarts}</dd></div><div><dt>HTTP status</dt><dd>{selectedPod.httpStatus}</dd></div></dl></div>}
        </aside>
      </div>

      <LabWorkbench key={workbenchResetKey} state={state} events={eventList} totalEvents={state.events.length} showAllEvents={showAllEvents} onToggleEvents={() => setShowAllEvents((value) => !value)} onTabChange={(tab) => { setWorkbenchTab(tab); if (currentStep?.action === tab) completeAction(tab); }} tutorialTarget={tutorialTarget} evidenceKind={currentStep?.evidence} />
    </div>
  );
}

function GlobeIcon() {
  return <span className="globe-icon"><Route size={18} /></span>;
}
