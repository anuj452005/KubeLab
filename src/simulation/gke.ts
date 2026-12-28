export type CertificateState = 'ACTIVE' | 'PROVISIONING' | 'FAILED';
export type ReleaseStage = 0 | 1 | 2;
export type CellName = 'Prod1' | 'Prod2' | 'Prod3';

export interface GkeState {
  certificate: CertificateState;
  cloudArmor: boolean;
  cdn: boolean;
  healthyBackends: number;
  privateNodes: boolean;
  natPrimaryRange: boolean;
  natSecondaryRange: boolean;
  workloadIdentity: boolean;
  iamPermission: boolean;
  releaseStage: ReleaseStage;
  primaryRegionOnline: boolean;
  failoverPods: number;
  activeRegion: 'us-west1' | 'us-west2';
  recoveryMinutes: number;
  drStage: number;
}

export interface PathStep {
  component: string;
  outcome: 'passed' | 'blocked' | 'failed';
  detail: string;
}

export interface EvaluationResult {
  ok: boolean;
  status: number;
  explanation: string;
  failedAt?: string;
  steps: PathStep[];
}

export function createGkeState(): GkeState {
  return {
    certificate: 'ACTIVE',
    cloudArmor: true,
    cdn: true,
    healthyBackends: 6,
    privateNodes: true,
    natPrimaryRange: true,
    natSecondaryRange: true,
    workloadIdentity: true,
    iamPermission: true,
    releaseStage: 0,
    primaryRegionOnline: true,
    failoverPods: 0,
    activeRegion: 'us-west1',
    recoveryMinutes: 0,
    drStage: 0,
  };
}

const step = (component: string, outcome: PathStep['outcome'], detail: string): PathStep => ({ component, outcome, detail });

export function traceHttpsRequest(state: GkeState, options: { malicious?: boolean } = {}): EvaluationResult {
  const steps: PathStep[] = [step('Cloud DNS', 'passed', 'app.example.com resolves to the global anycast load-balancer IP.')];
  if (state.certificate !== 'ACTIVE') {
    steps.push(step('HTTPS Load Balancer', 'failed', `The managed certificate is ${state.certificate.toLowerCase()}; the target proxy cannot present a valid certificate.`));
    return { ok: false, status: 503, failedAt: 'HTTPS Load Balancer', explanation: `The Google-managed certificate is ${state.certificate.toLowerCase()}. DNS must resolve to the load balancer and domain validation must finish before HTTPS works.`, steps };
  }
  steps.push(step('HTTPS Load Balancer', 'passed', 'The global HTTPS target proxy terminates TLS with an active Google-managed certificate.'));
  if (options.malicious && state.cloudArmor) {
    steps.push(step('Cloud Armor', 'blocked', 'The WAF policy denies the request before it reaches a backend.'));
    return { ok: false, status: 403, failedAt: 'Cloud Armor', explanation: 'Cloud Armor evaluated the edge security policy and blocked the malicious request. Your cluster never receives it.', steps };
  }
  steps.push(step('Cloud Armor', 'passed', state.cloudArmor ? 'The request passes DDoS and WAF rules.' : 'Cloud Armor is disabled; no edge WAF policy is evaluated.'));
  steps.push(step('Cloud CDN', 'passed', state.cdn ? 'Static assets use the CDN; dynamic API traffic continues to the cluster.' : 'CDN is bypassed for this request.'));
  steps.push(step('NGINX Ingress', 'passed', 'Host and path rules select the gateway Service and its healthy backend endpoints.'));
  steps.push(step('Gateway Service', 'passed', 'The gateway reads the account identifier and selects the correct logical production cell.'));
  if (state.healthyBackends < 1) {
    steps.push(step('application Pods', 'failed', 'No ready Pod matches the Service selector, so the load balancer has no healthy backend.'));
    return { ok: false, status: 502, failedAt: 'application Pods', explanation: 'The Service has zero healthy endpoints. Check readiness probes, labels, endpoint slices, and backend health checks.', steps };
  }
  steps.push(step('application Pods', 'passed', `${state.healthyBackends} ready Pods can serve the request.`));
  return { ok: true, status: 200, explanation: 'The request crossed every production layer successfully. Each layer has a different owner and a different failure signature.', steps };
}

export function traceExternalEgress(state: GkeState): EvaluationResult {
  const nodeName = state.privateNodes ? 'Private node' : 'Public node';
  const steps: PathStep[] = [
    step('Application Pod', 'passed', 'The application opens TCP source port 42132 from Pod IP 10.20.4.18 toward api.partner.io:443.'),
    step(nodeName, 'passed', state.privateNodes ? 'The node has only internal IP 10.10.2.14 and forwards the packet toward the regional Cloud Router.' : 'The node has an external IP and can source-NAT internet traffic directly.'),
  ];
  if (!state.privateNodes) {
    steps.push(step('Cloud NAT', 'passed', 'Cloud NAT is not required because the node already has an external IP.'));
    steps.push(step('External API', 'passed', 'The internet endpoint accepts the TCP connection and returns a response.'));
    return { ok: true, status: 200, explanation: 'The node has an external IP address, so internet egress does not require Cloud NAT. Production clusters usually avoid this exposure.', steps };
  }
  const missing = [
    !state.natPrimaryRange ? 'primary node subnet' : null,
    !state.natSecondaryRange ? 'secondary Pod IP range' : null,
  ].filter(Boolean).join(' and ');
  if (missing) {
    steps.push(step('Cloud NAT', 'failed', `No NAT mapping exists for the ${missing}. The connection cannot be translated and times out.`));
    return { ok: false, status: 0, failedAt: 'Cloud NAT', explanation: `Private nodes have no external IP. Cloud NAT does not cover the ${missing}, so packets leave the Pod but have no usable outbound translation path.`, steps };
  }
  steps.push(step('Cloud NAT', 'passed', 'Cloud NAT translates 10.20.4.18:42132 → 34.102.18.7:42132 using primary and secondary range mappings.'));
  steps.push(step('External API', 'passed', 'The external service receives the translated connection and returns 200 OK.'));
  return { ok: true, status: 200, explanation: 'Cloud Router and Cloud NAT translate both node and Pod subnet ranges. Private workloads can make outbound connections without accepting inbound internet traffic.', steps };
}

export function evaluateGoogleApiCall(state: GkeState): EvaluationResult {
  if (!state.workloadIdentity) {
    return { ok: false, status: 401, failedAt: 'Workload Identity', explanation: 'The Kubernetes ServiceAccount is not linked to a GCP service account. No federated identity means no short-lived Google credentials.', steps: [step('Workload Identity', 'failed', 'ServiceAccount federation is disabled.')] };
  }
  if (!state.iamPermission) {
    return { ok: false, status: 403, failedAt: 'IAM', explanation: 'Workload Identity authenticated the Pod, but the GCP service account lacks the required IAM role. Authentication and authorization are separate checks.', steps: [step('IAM', 'failed', 'The identity is valid but not authorized.')] };
  }
  return { ok: true, status: 200, explanation: 'The Kubernetes ServiceAccount federates to a GCP service account. Google issues short-lived credentials and IAM authorizes the request—no static JSON key is stored.', steps: [step('Workload Identity', 'passed', 'Federated identity accepted.'), step('IAM', 'passed', 'Least-privilege role accepted.')] };
}

export function routeAccount(state: GkeState, accountId: string): { cell: CellName; version: string; receivingRelease: boolean } {
  const cells: CellName[] = ['Prod1', 'Prod2', 'Prod3'];
  const hash = [...accountId].reduce((total, character) => ((total * 31) + character.charCodeAt(0)) >>> 0, 7);
  const index = hash % cells.length;
  const receivingRelease = index <= state.releaseStage;
  return { cell: cells[index], version: receivingRelease ? 'v2.4.0' : 'v2.3.0', receivingRelease };
}

export function advanceDisasterRecovery(input: GkeState): GkeState {
  const state = { ...input };
  if (state.primaryRegionOnline) {
    state.drStage = 0;
    state.activeRegion = 'us-west1';
    state.recoveryMinutes = 0;
    return state;
  }
  state.drStage += 1;
  if (state.drStage === 1) {
    state.recoveryMinutes = 5;
  } else if (state.drStage === 2) {
    state.failoverPods = 12;
    state.recoveryMinutes = 15;
  } else {
    state.activeRegion = 'us-west2';
    state.recoveryMinutes = 25;
  }
  return state;
}
