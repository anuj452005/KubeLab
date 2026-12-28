import { createContext, useContext, useEffect, useState } from 'react';
import {
  Activity, ArrowDown, ArrowRight, BadgeCheck, Check, CheckCircle2, ChevronDown,
  Cloud, CloudLightning, Database, FileKey, Globe2, KeyRound, LockKeyhole,
  Network, RefreshCcw, Route, Send, Server, ServerCrash,
  ShieldAlert, ShieldCheck, StepForward, TriangleAlert, UserRound, Waypoints,
  XCircle,
} from 'lucide-react';
import {
  advanceDisasterRecovery, createGkeState, evaluateGoogleApiCall, routeAccount,
  traceExternalEgress, traceHttpsRequest, type EvaluationResult, type GkeState,
  type ReleaseStage,
} from '../simulation/gke';
import type { LabKind } from '../data/curriculum';
import { CoreLab } from './CoreLab';
import { getGkeGuidance, LiveGuidance } from './guidance';

function useStepwiseResult() {
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [visibleCount, setVisibleCount] = useState(0);
  useEffect(() => {
    if (!result || visibleCount >= result.steps.length) return;
    const timer = window.setTimeout(() => setVisibleCount((current) => current + 1), 320);
    return () => window.clearTimeout(timer);
  }, [result, visibleCount]);
  const evaluate = (next: EvaluationResult) => {
    setResult(next);
    setVisibleCount(0);
  };
  const clear = () => {
    setResult(null);
    setVisibleCount(0);
  };
  return { result, visibleCount, evaluate, clear };
}

function ResultPanel({ result }: { result: EvaluationResult | null }) {
  if (!result) return <div className="gke-result idle"><Activity size={18} /><p>Run the experiment to inspect the response and the exact layer that produced it.</p></div>;
  return <div className={`gke-result ${result.ok ? 'success' : 'error'}`}><div>{result.ok ? <CheckCircle2 size={22} /> : <XCircle size={22} />}<strong>{result.status === 0 ? 'TIMEOUT' : `${result.status} ${result.ok ? 'OK' : 'ERROR'}`}</strong></div><p>{result.explanation}</p>{result.failedAt && <span>Failed at: <code>{result.failedAt}</code></span>}</div>;
}

function Toggle({ label, checked, onChange, detail }: { label: string; checked: boolean; onChange: () => void; detail?: string }) {
  return <button className="toggle-row" role="switch" aria-checked={checked} onClick={onChange}><span><strong>{label}</strong>{detail && <small>{detail}</small>}</span><i className={`toggle ${checked ? 'on' : ''}`}><b /></i></button>;
}

function TrafficLab({ state, setState }: { state: GkeState; setState: React.Dispatch<React.SetStateAction<GkeState>> }) {
  const { result, visibleCount, evaluate, clear } = useStepwiseResult();
  useEffect(clear, [state.certificate, state.cloudArmor, state.cdn, state.healthyBackends]);
  const components = [
    { name: 'Cloud DNS', icon: Globe2, detail: 'app.example.com' },
    { name: 'HTTPS Load Balancer', icon: ShieldCheck, detail: state.certificate },
    { name: 'Cloud Armor', icon: LockKeyhole, detail: state.cloudArmor ? 'WAF enabled' : 'disabled' },
    { name: 'Cloud CDN', icon: Cloud, detail: state.cdn ? 'static cache' : 'bypassed' },
    { name: 'NGINX Ingress', icon: Waypoints, detail: 'host + path' },
    { name: 'Gateway Service', icon: Route, detail: 'account route' },
    { name: 'application Pods', icon: Server, detail: `${state.healthyBackends} ready` },
  ];
  const failedAt = result?.failedAt;
  return <>
    <div className="gke-request-canvas">
      <div className="gke-canvas-label"><span className="eyebrow">REQUEST PATH</span><span>Client → production</span></div>
      <LiveGuidance guidance={getGkeGuidance('gke-traffic', state, result)} />
      <div className="gke-path">
        {components.map(({ name, icon: Icon, detail }, index) => {
          const stepResult = index < visibleCount ? result?.steps[index] : undefined;
          const current = index === visibleCount - 1;
          return <div className="gke-path-step" key={name}><div className={`gke-layer ${stepResult?.outcome ?? ''} ${failedAt === name ? 'failed-at' : ''} ${current ? 'current-step' : ''}`}><div><Icon size={20} /><span>{stepResult?.outcome === 'passed' ? <Check size={14} /> : stepResult?.outcome ? <XCircle size={14} /> : null}</span></div><strong>{name}</strong><small>{stepResult?.detail ?? detail}</small></div>{index < components.length - 1 && <div className="gke-path-arrow"><i /><ArrowDown size={14} /></div>}</div>;
        })}
      </div>
      <div className="gke-request-actions"><button className="button primary small" onClick={() => evaluate(traceHttpsRequest(state))}><Send size={14} /> Send normal request</button><button className="button secondary small" onClick={() => evaluate(traceHttpsRequest(state, { malicious: true }))}><ShieldAlert size={14} /> Send malicious request</button></div>
      <ResultPanel result={result} />
    </div>
    <GkeControlPanel title="Edge & backend configuration">
      <label className="control-field"><span>Managed certificate</span><select value={state.certificate} onChange={(event) => setState((current) => ({ ...current, certificate: event.target.value as GkeState['certificate'] }))}><option value="ACTIVE">ACTIVE</option><option value="PROVISIONING">PROVISIONING</option><option value="FAILED">FAILED</option></select><ChevronDown size={14} /></label>
      <Toggle label="Cloud Armor" detail="DDoS + WAF rules" checked={state.cloudArmor} onChange={() => setState((current) => ({ ...current, cloudArmor: !current.cloudArmor }))} />
      <Toggle label="Cloud CDN" detail="Static content cache" checked={state.cdn} onChange={() => setState((current) => ({ ...current, cdn: !current.cdn }))} />
      <label className="control-field"><span>Healthy application backends</span><select value={state.healthyBackends} onChange={(event) => setState((current) => ({ ...current, healthyBackends: Number(event.target.value) }))}><option value={6}>6 ready Pods</option><option value={2}>2 ready Pods</option><option value={0}>0 ready Pods</option></select><ChevronDown size={14} /></label>
    </GkeControlPanel>
  </>;
}

function NatLab({ state, setState }: { state: GkeState; setState: React.Dispatch<React.SetStateAction<GkeState>> }) {
  const { result, visibleCount, evaluate, clear } = useStepwiseResult();
  useEffect(clear, [state.privateNodes, state.natPrimaryRange, state.natSecondaryRange]);
  const nodeName = state.privateNodes ? 'Private node' : 'Public node';
  const layers = [
    { name: 'Application Pod', icon: Server, address: '10.20.4.18:42132', detail: 'secondary Pod range' },
    { name: nodeName, icon: Network, address: '10.10.2.14', detail: state.privateNodes ? 'no external IP' : 'external IP present' },
    { name: 'Cloud NAT', icon: CloudLightning, address: state.natPrimaryRange && state.natSecondaryRange ? '34.102.18.7:42132' : 'mapping missing', detail: 'via Cloud Router' },
    { name: 'External API', icon: Globe2, address: 'api.partner.io:443', detail: 'internet endpoint' },
  ];
  return <>
    <div className="gke-request-canvas">
      <div className="gke-canvas-label"><span className="eyebrow">OUTBOUND PACKET</span><span>Pod → external API</span></div>
      <LiveGuidance guidance={getGkeGuidance('gke-nat', state, result)} />
      <div className="egress-diagram">
        {layers.map(({ name, icon: Icon, address, detail }, index) => {
          const stepResult = index < visibleCount ? result?.steps[index] : undefined;
          return <div className="egress-hop" key={name}><div className={`egress-node ${stepResult?.outcome === 'failed' ? 'failed' : stepResult?.outcome === 'passed' ? 'passed' : ''}`}><Icon size={23} /><strong>{name}</strong><span>{address}</span><small>{detail}</small></div>{index < layers.length - 1 && <ArrowRight size={20} />}</div>;
        })}
      </div>
      <div className="gke-request-actions"><button className="button primary small" onClick={() => evaluate(traceExternalEgress(state))}><Send size={14} /> Call external API</button></div>
      {result && <div className="packet-log"><span className="eyebrow">PACKET TRANSITIONS</span>{result.steps.slice(0, visibleCount).map((packetStep, index) => <div key={packetStep.component}><span>0{index + 1}</span><strong>{packetStep.component}</strong><p>{packetStep.detail}</p></div>)}</div>}
      <ResultPanel result={result} />
      <div className="concept-footnote"><Network size={16} /><p><strong>Not the same thing:</strong> Private Google Access connects to Google APIs through private routing. Cloud NAT provides general outbound internet translation.</p></div>
    </div>
    <GkeControlPanel title="VPC & NAT configuration">
      <Toggle label="Private nodes" detail="Remove external node IPs" checked={state.privateNodes} onChange={() => setState((current) => ({ ...current, privateNodes: !current.privateNodes }))} />
      <Toggle label="Primary node range" detail="10.10.0.0/20" checked={state.natPrimaryRange} onChange={() => setState((current) => ({ ...current, natPrimaryRange: !current.natPrimaryRange }))} />
      <Toggle label="Secondary Pod range" detail="10.20.0.0/16" checked={state.natSecondaryRange} onChange={() => setState((current) => ({ ...current, natSecondaryRange: !current.natSecondaryRange }))} />
    </GkeControlPanel>
  </>;
}

function IdentityLab({ state, setState }: { state: GkeState; setState: React.Dispatch<React.SetStateAction<GkeState>> }) {
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const steps = [
    { icon: FileKey, name: 'KSA', detail: 'orders-api · production' },
    { icon: KeyRound, name: 'Workload Identity', detail: state.workloadIdentity ? 'federated' : 'not linked' },
    { icon: UserRound, name: 'GCP service account', detail: 'orders-api@project' },
    { icon: ShieldCheck, name: 'Cloud IAM', detail: state.iamPermission ? 'secretAccessor' : 'role missing' },
    { icon: Database, name: 'Secret Manager', detail: 'payments/api-key' },
  ];
  return <>
    <div className="gke-request-canvas"><div className="gke-canvas-label"><span className="eyebrow">KEYLESS TRUST CHAIN</span><span>Workload → Google API</span></div><LiveGuidance guidance={getGkeGuidance('gke-identity', state, result)} /><div className="identity-chain">{steps.map(({ icon: Icon, name, detail }, index) => <div className="identity-step" key={name}><div className={result && !result.ok && ((name === 'Workload Identity' && !state.workloadIdentity) || (name === 'Cloud IAM' && !state.iamPermission)) ? 'failed' : ''}><Icon size={21} /><strong>{name}</strong><span>{detail}</span></div>{index < steps.length - 1 && <ArrowRight size={16} />}</div>)}</div><div className="no-key-banner"><BadgeCheck size={17} /><span>No service-account JSON key is mounted or stored.</span></div><div className="gke-request-actions"><button className="button primary small" onClick={() => setResult(evaluateGoogleApiCall(state))}><KeyRound size={14} /> Read secret</button></div><ResultPanel result={result} /></div>
    <GkeControlPanel title="Identity & authorization"><Toggle label="Workload Identity" detail="KSA ↔ GSA federation" checked={state.workloadIdentity} onChange={() => setState((current) => ({ ...current, workloadIdentity: !current.workloadIdentity }))} /><Toggle label="IAM permission" detail="roles/secretmanager.secretAccessor" checked={state.iamPermission} onChange={() => setState((current) => ({ ...current, iamPermission: !current.iamPermission }))} /><div className="concept-footnote"><KeyRound size={16} /><p><strong>401 vs 403:</strong> A 401 means identity could not be established. A 403 means identity worked, but authorization did not.</p></div></GkeControlPanel>
  </>;
}

function CellsLab({ state, setState }: { state: GkeState; setState: React.Dispatch<React.SetStateAction<GkeState>> }) {
  const [accountId, setAccountId] = useState('customer-42');
  const route = routeAccount(state, accountId || 'anonymous');
  const cells = ['Prod1', 'Prod2', 'Prod3'] as const;
  return <>
    <div className="gke-request-canvas"><div className="gke-canvas-label"><span className="eyebrow">ACCOUNT-AWARE DELIVERY</span><span>Production cell routing</span></div><LiveGuidance guidance={getGkeGuidance('gke-cells', state, null, accountId)} /><label className="account-input"><span>Simulate request from account</span><div><UserRound size={16} /><input value={accountId} onChange={(event) => setAccountId(event.target.value)} /><button onClick={() => setAccountId(`customer-${Math.floor(Math.random() * 90 + 10)}`)}>New</button></div></label><div className="gateway-routing"><div><Route size={20} /><strong>Gateway Service</strong><span>stable account hash</span></div><ArrowDown size={18} /><span>{accountId || 'anonymous'} belongs to <strong>{route.cell}</strong></span></div><div className="cell-grid">{cells.map((cell, index) => { const cellRoute = routeAccount(state, accountId || 'anonymous'); const active = route.cell === cell; const released = index <= state.releaseStage; return <div className={`cell-card ${active ? 'selected' : ''}`} key={cell}><div><Server size={18} /><span>{cell}</span>{active && <small>THIS ACCOUNT</small>}</div><strong>{released ? 'v2.4.0' : 'v2.3.0'}</strong><span>{released ? 'New release' : 'Previous stable'}</span><div className="cell-pods"><i /><i /><i /><i /></div><small>{cellRoute.cell === cell ? 'Receiving account traffic' : 'Serving other accounts'}</small></div>; })}</div><div className="release-status"><div><span>RELEASE BLAST RADIUS</span><strong>{state.releaseStage + 1} of 3 cells</strong></div><div className="release-meter"><i style={{ width: `${((state.releaseStage + 1) / 3) * 100}%` }} /></div><p>{state.releaseStage === 0 ? 'Only Prod1 receives v2.4.0. Most accounts remain on the stable version.' : state.releaseStage === 1 ? 'Prod2 now receives the release. Prod3 remains a stable fallback population.' : 'Every cell has the new version. Progressive exposure is complete.'}</p></div></div>
    <GkeControlPanel title="Staged release"><label className="control-field"><span>Release stage</span><select value={state.releaseStage} onChange={(event) => setState((current) => ({ ...current, releaseStage: Number(event.target.value) as ReleaseStage }))}><option value={0}>0 · Prod1 only</option><option value={1}>1 · Prod1 + Prod2</option><option value={2}>2 · all cells</option></select><ChevronDown size={14} /></label><div className="stage-buttons">{([0, 1, 2] as ReleaseStage[]).map((stage) => <button className={state.releaseStage === stage ? 'active' : ''} key={stage} onClick={() => setState((current) => ({ ...current, releaseStage: stage }))}>{stage === 0 ? 'Day 0' : stage === 1 ? 'Day 1' : 'Week 1'}</button>)}</div><div className="concept-footnote"><Route size={16} /><p>Stable assignment keeps an account in one cell as stages advance. Only the software version in that cell changes.</p></div></GkeControlPanel>
  </>;
}

function DisasterRecoveryLab({ state, setState }: { state: GkeState; setState: React.Dispatch<React.SetStateAction<GkeState>> }) {
  const stageText = state.primaryRegionOnline ? 'Normal operations' : state.drStage === 0 ? 'Outage detected. Declare the incident and validate dependencies.' : state.drStage === 1 ? 'Runbook started · verify replicated data and standby dependencies' : state.drStage === 2 ? 'Standby compute is ready · shift global traffic when checks pass' : 'Traffic is now served from us-west2 · verify user journeys';
  return <>
    <div className="gke-request-canvas"><div className="gke-canvas-label"><span className="eyebrow">REGIONAL RECOVERY RUNBOOK</span><span>RTO exercise</span></div><LiveGuidance guidance={getGkeGuidance('gke-dr', state, null)} /><div className="region-grid"><div className={`region-card ${!state.primaryRegionOnline ? 'offline' : ''}`}><div><Server size={21} /><span>PRIMARY</span></div><h3>us-west1</h3><strong>{state.primaryRegionOnline ? '12 healthy Pods' : 'REGION UNAVAILABLE'}</strong><p>{state.primaryRegionOnline ? 'Serving all production traffic' : 'Heartbeats and application health checks failed'}</p><div className="region-pods">{Array.from({ length: 6 }, (_, index) => <i className={!state.primaryRegionOnline ? 'dead' : ''} key={index} />)}</div></div><div className="failover-arrow"><CloudLightning size={22} /><ArrowRight size={20} /><span>{state.activeRegion === 'us-west2' ? 'TRAFFIC MOVED' : 'STANDBY'}</span></div><div className={`region-card ${state.activeRegion === 'us-west2' ? 'active' : ''}`}><div><Cloud size={21} /><span>FAILOVER</span></div><h3>us-west2</h3><strong>{state.failoverPods} healthy Pods</strong><p>{state.activeRegion === 'us-west2' ? 'Serving production traffic' : 'Warm configuration · zero compute initially'}</p><div className="region-pods">{Array.from({ length: 6 }, (_, index) => <i className={index * 2 >= state.failoverPods ? 'dead' : ''} key={index} />)}</div></div></div><div className="dr-timeline">{['Detect', 'Verify data', 'Scale compute', 'Shift traffic'].map((label, index) => <div className={state.drStage >= index ? 'complete' : ''} key={label}><span>{state.drStage > index ? <Check size={13} /> : index + 1}</span><strong>{label}</strong></div>)}</div><div className="dr-status"><Activity size={18} /><div><strong>{stageText}</strong><p>Elapsed recovery time: <b>{state.recoveryMinutes} minutes</b> · replicated data RPO: <b>42 seconds</b></p></div></div><div className="gke-request-actions"><button className="button primary small" disabled={state.primaryRegionOnline || state.activeRegion === 'us-west2'} onClick={() => setState((current) => advanceDisasterRecovery(current))}><StepForward size={14} /> Advance recovery</button><button className="button secondary small" onClick={() => setState((current) => ({ ...current, primaryRegionOnline: !current.primaryRegionOnline, drStage: 0, activeRegion: 'us-west1', recoveryMinutes: 0 }))}><ServerCrash size={14} /> {state.primaryRegionOnline ? 'Fail primary region' : 'Recover primary'}</button></div></div>
    <GkeControlPanel title="Recovery evidence"><div className="evidence-checks"><span><CheckCircle2 size={15} /> Global load balancer healthy</span><span><CheckCircle2 size={15} /> Standby manifests synchronized</span><span><CheckCircle2 size={15} /> Data replicated 42 seconds ago</span><span className={state.failoverPods ? '' : 'muted'}><CheckCircle2 size={15} /> Standby compute ready</span><span className={state.activeRegion === 'us-west2' ? '' : 'muted'}><CheckCircle2 size={15} /> User journeys verified</span></div><div className="concept-footnote"><TriangleAlert size={16} /><p><strong>RTO ≠ RPO:</strong> RTO measures service restoration time. RPO measures tolerable data loss. Healthy standby Pods cannot recover data that was never replicated.</p></div></GkeControlPanel>
  </>;
}

const GkeResetContext = createContext<() => void>(() => undefined);

function GkeControlPanel({ title, children }: { title: string; children: React.ReactNode }) {
  const onReset = useContext(GkeResetContext);
  return <aside className="lab-controls gke-controls"><div className="control-section"><span className="eyebrow">EXPERIMENT CONTROLS</span><h3>{title}</h3></div>{children}<button className="reset-gke" onClick={onReset}><RefreshCcw size={13} /> Reset scenario</button></aside>;
}

export function GkeLab({ kind }: { kind: LabKind }) {
  const [state, setState] = useState<GkeState>(createGkeState);
  const [resetKey, setResetKey] = useState(0);
  useEffect(() => setState(createGkeState()), [kind]);
  const reset = () => {
    setState(createGkeState());
    setResetKey((current) => current + 1);
  };
  if (kind === 'gke-ops') return <CoreLab kind="nodes" />;
  return <GkeResetContext.Provider value={reset}><div className="gke-simulation"><div className="gke-sim-top"><div><span className="eyebrow">GKE PRODUCTION SIMULATOR</span><strong>Deterministic · safe to experiment</strong></div><span className="status-pill success"><i /> Connected</span></div><div className="gke-sim-body" key={resetKey}>{kind === 'gke-traffic' && <TrafficLab state={state} setState={setState} />}{kind === 'gke-nat' && <NatLab state={state} setState={setState} />}{kind === 'gke-identity' && <IdentityLab state={state} setState={setState} />}{kind === 'gke-cells' && <CellsLab state={state} setState={setState} />}{kind === 'gke-dr' && <DisasterRecoveryLab state={state} setState={setState} />}</div></div></GkeResetContext.Provider>;
}
