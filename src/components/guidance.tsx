import { Activity, ArrowRight, Eye, Info } from 'lucide-react';
import { getReadyEndpoints, type ClusterState } from '../simulation/engine';
import { routeAccount, type EvaluationResult, type GkeState } from '../simulation/gke';
import type { LabKind } from '../data/curriculum';

export interface LabGuidance {
  now: string;
  why: string;
  next: string;
}

export function getCoreGuidance(state: ClusterState, kind: LabKind): LabGuidance {
  const endpoints = getReadyEndpoints(state);
  const terminating = state.pods.filter((pod) => pod.status === 'Terminating').length;
  const unknown = state.pods.filter((pod) => pod.status === 'Unknown').length;
  const creating = state.pods.filter((pod) => pod.status === 'ContainerCreating').length;
  const unscheduled = state.pods.filter((pod) => pod.status === 'Pending' && !pod.nodeId).length;
  const unready = state.pods.filter((pod) => pod.status === 'Running' && !pod.ready).length;
  const crashed = state.pods.filter((pod) => pod.status === 'CrashLoopBackOff' || pod.status === 'Failed').length;
  const ready = state.pods.filter((pod) => pod.status === 'Running' && pod.ready).length;

  if (kind === 'services' && endpoints.length === 0) {
    return { now: 'Service has no ready endpoints', why: `Selector app=${state.serviceSelector.app} matches no ready Pod, so the Service cannot route traffic.`, next: 'Restore the api selector, or inspect Pod readiness and labels before sending another request.' };
  }
  if (terminating > 0) {
    return { now: `${terminating} ${terminating === 1 ? 'Pod is' : 'Pods are'} terminating`, why: 'The old backend is leaving the ready set while the controller reconciles its replacement.', next: 'Press Step to watch deletion complete and the replacement become ready.' };
  }
  if (unknown > 0) {
    return { now: 'Node is not reporting', why: `${unknown} ${unknown === 1 ? 'Pod is' : 'Pods are'} Unknown because its node stopped heartbeats. Eviction waits for the grace period.`, next: 'Press Step to reach the eviction timeout and watch replacement scheduling.' };
  }
  if (unscheduled > 0) {
    return { now: `${unscheduled} ${unscheduled === 1 ? 'Pod is' : 'Pods are'} waiting for capacity`, why: 'No online, schedulable node has enough unallocated CPU for the resource request.', next: 'Inspect the scheduling event, then reduce replicas or requests before stepping again.' };
  }
  if (creating > 0) {
    return { now: 'Container is being created', why: 'The kubelet accepted the Pod and is pulling the image, mounting volumes, and starting the container.', next: 'Press Step to see Running/not ready, then Step again for the readiness probe.' };
  }
  if (crashed > 0) {
    return { now: 'Container crashed', why: 'The container is unavailable, so the kubelet applies restart behavior while the Pod object remains.', next: 'Press Step to watch the restart progress through creation and readiness.' };
  }
  if (unready > 0) {
    return { now: `${unready} ${unready === 1 ? 'Pod is' : 'Pods are'} not ready`, why: `The container is Running, but only ${endpoints.length} ready ${endpoints.length === 1 ? 'endpoint remains' : 'endpoints remain'} in the Service.`, next: 'Watch the probe complete, or toggle readiness to see the endpoint set change.' };
  }
  if (state.rolloutActive) {
    const targetReady = state.pods.filter((pod) => pod.version === state.targetVersion && pod.ready && pod.status === 'Running').length;
    return { now: `Rolling out ${state.targetVersion}`, why: `${targetReady}/${state.desiredReplicas} target Pods are ready. New Pods must pass readiness before old Pods retire.`, next: 'Press Step to advance the rollout, or roll back to the previous Pod template.' };
  }
  if (ready !== state.desiredReplicas) {
    return { now: `Reconciling ${ready}/${state.desiredReplicas} ready`, why: 'Observed readiness does not yet match the Deployment’s desired replica count.', next: 'Press Step and watch scheduling, readiness, and the endpoint count converge.' };
  }

  if (kind === 'pods') return { now: 'Pod is running and ready', why: 'The readiness probe passed, so this backend can receive Service traffic.', next: 'Crash the container, then single-step through the restart.' };
  if (kind === 'deployments') return { now: 'Deployment is healthy', why: `${ready}/${state.desiredReplicas} replicas are ready; observed state matches desired state.`, next: 'Delete a Pod and watch the controller replace it without changing replicas.' };
  if (kind === 'services') return { now: `Service routes to ${endpoints.length} ready ${endpoints.length === 1 ? 'endpoint' : 'endpoints'}`, why: 'Matching labels and passing readiness make these Pods eligible for routing.', next: 'Change the selector or readiness, then send a request to verify the result.' };
  if (kind === 'scaling') return { now: 'All requested Pods fit', why: 'Online nodes have enough allocatable CPU for every resource request.', next: 'Increase desired replicas to 30 and watch which Pods remain Pending.' };
  if (kind === 'rollout') return { now: `Application is stable on ${state.currentVersion}`, why: 'Every ready Pod uses the same Pod template; no rollout is active.', next: 'Deploy v2.0.0 and watch the new and old ReplicaSets coordinate.' };
  if (kind === 'nodes') return { now: 'All nodes are healthy', why: 'Every node reports Ready and can accept schedulable workloads.', next: 'Fail or drain a node and compare involuntary failure with maintenance.' };
  return { now: 'Ready to test the request path', why: 'Endpoint selection and application responses are evaluated independently.', next: 'Send requests, then make one backend unready or return 502 and compare the effects.' };
}

export function getGkeGuidance(kind: LabKind, state: GkeState, result: EvaluationResult | null, accountId?: string): LabGuidance {
  if (kind === 'gke-traffic') {
    if (result?.failedAt) return { now: `Request failed at ${result.failedAt}`, why: result.explanation, next: result.failedAt === 'HTTPS Load Balancer' ? 'Activate the managed certificate, then resend. Backend Pods cannot fix a certificate problem.' : 'Inspect the failing layer, change its configuration, and resend the request.' };
    if (result?.ok) return { now: 'Request reached the application', why: `${state.healthyBackends} ready backends accepted the request after DNS, TLS, edge, and routing checks.`, next: 'Send a malicious request or change the certificate to compare failure layers.' };
    if (state.certificate !== 'ACTIVE') return { now: 'HTTPS is not ready', why: `The managed certificate is ${state.certificate.toLowerCase()}, so the HTTPS target proxy cannot present it.`, next: 'Send a request to confirm the failure, then activate the certificate.' };
    if (state.healthyBackends === 0) return { now: 'No healthy application backend', why: 'The load balancer has no ready endpoint to receive the request.', next: 'Send a request to see the 502, then restore backend health.' };
    return { now: 'Request path is configured', why: 'DNS, certificate, edge policy, ingress, and backends are ready to be evaluated.', next: 'Send a normal request and watch each layer accept or reject it.' };
  }
  if (kind === 'gke-nat') {
    if (result?.failedAt === 'Cloud NAT') return { now: 'Packet stopped at Cloud NAT', why: result.explanation, next: 'Enable the missing primary or secondary range, then call the external API again.' };
    if (result?.ok) return { now: 'Cloud NAT translated the packet', why: 'The private workload reached the external API using a translated source address.', next: 'Disable the secondary Pod range and repeat the call to compare the failure.' };
    if (state.privateNodes && (!state.natPrimaryRange || !state.natSecondaryRange)) return { now: 'Cloud NAT will block this egress', why: `The ${!state.natPrimaryRange ? 'primary node subnet' : 'secondary Pod IP range'} is not covered by the NAT configuration.`, next: 'Call the external API to locate the timeout, or restore the missing range first.' };
    return { now: 'Egress path is configured', why: state.privateNodes ? 'Primary and secondary ranges have a NAT mapping for outbound traffic.' : 'The public node can use its external IP for outbound traffic.', next: 'Call the external API and inspect each packet transition.' };
  }
  if (kind === 'gke-identity') {
    if (result?.failedAt === 'Workload Identity') return { now: 'Identity could not be established', why: 'The Kubernetes ServiceAccount is not federated, so Google cannot issue short-lived credentials.', next: 'Enable Workload Identity before checking IAM permissions.' };
    if (result?.failedAt === 'IAM') return { now: 'Identity is valid but not authorized', why: 'The GCP service account authenticated, but its IAM role does not allow this Secret Manager read.', next: 'Restore the secretAccessor permission and retry.' };
    if (result?.ok) return { now: 'Secret read succeeded', why: 'Workload Identity authenticated the Pod and IAM authorized the request without a static key.', next: 'Remove IAM permission to distinguish a 403 from an identity failure.' };
    return { now: 'Trust chain is ready to test', why: 'Kubernetes identity, GCP federation, and IAM authorization are separate checks.', next: 'Read the secret, then disable federation or permission to compare 401 and 403.' };
  }
  if (kind === 'gke-cells') {
    const route = routeAccount(state, accountId ?? 'customer-42');
    return { now: `${route.cell} is serving ${route.version}`, why: `This account maps consistently to ${route.cell}; release stage ${state.releaseStage} updates ${state.releaseStage + 1} of 3 cells.`, next: state.releaseStage < 2 ? 'Advance the release stage and watch which cells change version.' : 'Try another account ID or return to an earlier release stage.' };
  }
  if (kind === 'gke-dr') {
    if (state.activeRegion === 'us-west2') return { now: 'Failover region is serving traffic', why: `Standby compute is ready and traffic moved after ${state.recoveryMinutes} simulated minutes.`, next: 'Verify user journeys and data freshness before calling recovery complete.' };
    if (!state.primaryRegionOnline) return { now: 'Primary region is unavailable', why: `Recovery is at step ${state.drStage + 1}: compute, data, and traffic must recover independently.`, next: 'Advance the runbook to verify dependencies, scale standby Pods, and shift traffic.' };
    return { now: 'Primary region is healthy', why: 'us-west1 serves production while us-west2 keeps manifests but runs zero standby Pods.', next: 'Fail the primary region, then advance the recovery runbook.' };
  }
  return { now: 'Cluster is ready for a game day', why: 'Node health, capacity, and workload readiness are visible in one operational view.', next: 'Drain a node and verify that remaining capacity and readiness stay healthy.' };
}

export function LiveGuidance({ guidance }: { guidance: LabGuidance }) {
  return (
    <section className="live-guidance" aria-label="Current simulation guidance" aria-live="polite">
      <div><span><Activity size={13} /> NOW</span><strong>{guidance.now}</strong></div>
      <div><span><Info size={13} /> WHY</span><p>{guidance.why}</p></div>
      <div><span><Eye size={13} /> WATCH / DO NEXT</span><p>{guidance.next}</p><ArrowRight size={15} /></div>
    </section>
  );
}
