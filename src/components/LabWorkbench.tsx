import { useEffect, useState } from 'react';
import { Activity, BarChart3, ChevronDown, TerminalSquare } from 'lucide-react';
import { getReadyEndpoints, type ClusterEvent, type ClusterState } from '../simulation/engine';

export type WorkbenchTab = 'events' | 'terminal' | 'metrics';
type TerminalCommand = 'endpoints' | 'pods' | 'events';

interface LabWorkbenchProps {
  state: ClusterState;
  events: ClusterEvent[];
  totalEvents: number;
  showAllEvents: boolean;
  onToggleEvents: () => void;
  onTabChange?: (tab: WorkbenchTab) => void;
  tutorialTarget?: string | null;
  evidenceKind?: string;
}

interface MetricSample {
  tick: number;
  readiness: number;
  endpoints: number;
}

export function LabWorkbench({ state, events, totalEvents, showAllEvents, onToggleEvents, onTabChange, tutorialTarget, evidenceKind }: LabWorkbenchProps) {
  const [tab, setTab] = useState<WorkbenchTab>('events');
  const [command, setCommand] = useState<TerminalCommand>('endpoints');
  const [samples, setSamples] = useState<MetricSample[]>([]);
  const endpoints = getReadyEndpoints(state);
  const readyPods = state.pods.filter((pod) => pod.ready && pod.status === 'Running').length;
  const readiness = state.desiredReplicas ? Math.round((readyPods / state.desiredReplicas) * 100) : 100;
  const endpointCoverage = state.desiredReplicas ? Math.round((endpoints.length / state.desiredReplicas) * 100) : 100;

  useEffect(() => {
    onTabChange?.(tab);
  }, [tab, onTabChange]);

  useEffect(() => {
    setSamples((current) => [
      ...current.filter((sample) => sample.tick !== state.tick),
      { tick: state.tick, readiness, endpoints: endpoints.length },
    ].slice(-18).sort((a, b) => a.tick - b.tick));
  }, [state.tick, readiness, endpoints.length]);

  return (
    <div className="lab-workbench">
      <div className="workbench-tabs" role="tablist" aria-label="Simulation workbench">
        <button role="tab" aria-selected={tab === 'events'} className={tab === 'events' ? 'active' : ''} onClick={() => setTab('events')}><Activity size={14} /> Controller events</button>
        <button role="tab" aria-selected={tab === 'terminal'} className={`${tab === 'terminal' ? 'active' : ''} ${tutorialTarget === 'terminal' ? 'tutorial-target' : ''}`} data-tutorial="terminal" onClick={() => setTab('terminal')}><TerminalSquare size={14} /> kubectl terminal</button>
        <button role="tab" aria-selected={tab === 'metrics'} className={`${tab === 'metrics' ? 'active' : ''} ${tutorialTarget === 'metrics' ? 'tutorial-target' : ''}`} data-tutorial="metrics" onClick={() => setTab('metrics')}><BarChart3 size={14} /> Live metrics</button>
        <span>tick {state.tick}</span>
      </div>

      {tab === 'events' && <div className="event-timeline">
        <div className="event-list">
          {events.map((event, index) => <div className={`event-item ${event.tone} ${evidenceKind?.includes('event') && index === 0 ? 'evidence-event' : ''}`} key={event.id}><span className="event-tick">T{String(event.tick).padStart(2, '0')}</span><i /><div><strong>{event.message}</strong><p>{event.detail}</p></div></div>)}
        </div>
        {totalEvents > 5 && <button className="show-events" onClick={onToggleEvents}>{showAllEvents ? 'Show recent only' : `Show all ${totalEvents} events`}<ChevronDown size={13} /></button>}
      </div>}

      {tab === 'terminal' && <div className="terminal-workbench">
        <div className="terminal-command-list" aria-label="kubectl commands">
          <button className={command === 'endpoints' ? 'active' : ''} onClick={() => setCommand('endpoints')}>get endpointslice</button>
          <button className={command === 'pods' ? 'active' : ''} onClick={() => setCommand('pods')}>get pods</button>
          <button className={command === 'events' ? 'active' : ''} onClick={() => setCommand('events')}>get events</button>
        </div>
        <div className={`terminal-output ${evidenceKind === 'terminal' ? 'evidence-target' : ''}`} aria-live="polite">
          {command === 'endpoints' && <>
            <div><span className="terminal-prompt">$</span> kubectl get endpointslice -l kubernetes.io/service-name=api</div>
            <div className="terminal-summary">{endpoints.length} ready endpoints</div>
            <div className="terminal-muted">NAME&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;ADDRESSES&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;READY</div>
            {state.pods.map((pod) => <div key={pod.id}><span>{pod.name}</span><span>{pod.nodeId ? `10.20.${pod.nodeId === 'node-a' ? '4' : pod.nodeId === 'node-b' ? '5' : '6'}.${pod.id.replace('pod-', '')}` : 'unassigned'}</span><span className={pod.ready && endpoints.includes(pod) ? 'terminal-success' : 'terminal-warning'}>{endpoints.includes(pod) ? 'true' : 'false'}</span></div>)}
          </>}
          {command === 'pods' && <>
            <div><span className="terminal-prompt">$</span> kubectl get pods -o wide</div>
            <div className="terminal-muted">NAME&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;STATUS&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;READY&nbsp;&nbsp;&nbsp;RESTARTS</div>
            {state.pods.map((pod) => <div key={pod.id}><span>{pod.name}</span><span>{pod.status}</span><span>{pod.ready ? '1/1' : '0/1'}</span><span>{pod.restarts}</span></div>)}
          </>}
          {command === 'events' && <>
            <div><span className="terminal-prompt">$</span> kubectl get events --sort-by=.lastTimestamp</div>
            {state.events.slice(0, 8).map((event) => <div key={event.id}><span className={`terminal-${event.tone === 'error' || event.tone === 'warning' ? 'warning' : 'muted'}`}>T{event.tick}</span><span>{event.message}</span></div>)}
          </>}
        </div>
      </div>}

      {tab === 'metrics' && <div className={`metrics-workbench ${evidenceKind === 'metrics' ? 'evidence-target' : ''}`}>
        <div className="metric-cards">
          <div><span>READINESS</span><strong>{readiness}%</strong><small>{readyPods}/{state.desiredReplicas} desired Pods ready</small></div>
          <div><span>ENDPOINT COVERAGE</span><strong>{endpointCoverage}%</strong><small>{endpoints.length} backends accepting traffic</small></div>
          <div><span>RECONCILIATION</span><strong>T{state.tick}</strong><small>{state.rolloutActive ? 'rollout in progress' : 'observing desired state'}</small></div>
        </div>
        <div className="metrics-chart-card">
          <div className="chart-heading"><div><span className="eyebrow">STATE HISTORY</span><strong>Readiness vs. endpoint count</strong></div><div className="chart-legend"><span><i className="legend-ready" /> Ready %</span><span><i className="legend-endpoints" /> Endpoints</span></div></div>
          <svg className="metrics-chart" viewBox="0 0 720 190" role="img" aria-label="Readiness and endpoint history">
            <title>Readiness percentage and ready endpoint count over reconciliation ticks</title>
            {[30, 75, 120, 165].map((y) => <line key={y} x1="42" x2="704" y1={y} y2={y} className="chart-gridline" />)}
            <text x="4" y="34" className="chart-axis-label">100%</text><text x="18" y="169" className="chart-axis-label">0%</text>
            {samples.map((sample, index) => {
              const slot = 650 / Math.max(samples.length, 1);
              const x = 48 + index * slot;
              const readyHeight = (sample.readiness / 100) * 130;
              const endpointHeight = state.desiredReplicas ? Math.min(1, sample.endpoints / state.desiredReplicas) * 130 : 0;
              return <g key={sample.tick}>
                <rect x={x} y={160 - readyHeight} width={Math.max(4, slot * 0.34)} height={readyHeight} rx="2" className="chart-bar-ready" />
                <rect x={x + slot * 0.4} y={160 - endpointHeight} width={Math.max(4, slot * 0.34)} height={endpointHeight} rx="2" className="chart-bar-endpoints" />
                {(index === 0 || index === samples.length - 1) && <text x={x} y="181" className="chart-tick-label">T{sample.tick}</text>}
              </g>;
            })}
          </svg>
        </div>
      </div>}
    </div>
  );
}
