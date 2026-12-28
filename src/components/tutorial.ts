import { useState } from 'react';
import type { LabKind } from '../data/curriculum';

export interface TutorialStep {
  id: string;
  action: string;
  target: string;
  targetLabel: string;
  evidence: string;
  instruction: string;
}

const step = (id: string, action: string, target: string, targetLabel: string, evidence: string, instruction: string): TutorialStep => ({ id, action, target, targetLabel, evidence, instruction });

const podSteps: TutorialStep[] = [
  step('crash', 'crash', 'crash', 'Crash container', 'pod-event', 'Crash the container. This triggers restart behavior; watch the Pod and crash event.'),
  step('pending', 'pending', 'step', 'Step', 'pod-event', 'Step once. The kubelet marks the restart Pending; watch the new state and event.'),
  step('creating', 'creating', 'step', 'Step', 'pod-event', 'Step again. ContainerCreating shows the kubelet preparing the container.'),
  step('unready', 'unready', 'step', 'Step', 'pod-event', 'Step again. The container runs, but readiness is still false and the endpoint is excluded.'),
  step('ready', 'ready', 'step', 'Step', 'pod-event', 'Step once more. Readiness passes and the endpoint returns.'),
  step('terminal', 'terminal', 'terminal', 'kubectl terminal', 'terminal', 'Open kubectl terminal to inspect the ready endpoint.'),
  step('reset', 'reset', 'reset', 'Reset', 'reset', 'Reset the lab to restore its initial state.'),
];

export const coreTutorialSteps: Partial<Record<LabKind, TutorialStep[]>> = {
  pods: podSteps,
  deployments: [
    step('delete', 'delete', 'delete', 'Delete selected Pod', 'pod-event', 'Delete a Pod without changing desired replicas. Watch the controller respond.'),
    step('pending', 'pending', 'step', 'Step', 'pod-event', 'Step to schedule the replacement and observe desired versus observed state.'),
    step('creating', 'creating', 'step', 'Step', 'pod-event', 'Step again to see container creation and readiness gating.'),
    step('unready', 'unready', 'step', 'Step', 'pod-event', 'Step again. The replacement runs but is not ready for traffic yet.'),
    step('ready', 'ready', 'step', 'Step', 'pod-event', 'Step once more to verify that desired and ready counts match.'),
    step('terminal', 'terminal', 'terminal', 'kubectl terminal', 'terminal', 'Open kubectl terminal and confirm the replacement endpoint.'),
    step('reset', 'reset', 'reset', 'Reset', 'reset', 'Reset to restore the original Deployment.'),
  ],
  services: [
    step('selector-payments', 'selector-payments', 'selector', 'Service selector', 'service', 'Change the selector to payments. This should remove every endpoint.'),
    step('request-failure', 'request-failure', 'request', 'Send request', 'service-request', 'Send a request and observe why zero ready endpoints produces a 502.'),
    step('selector-api', 'selector-api', 'selector', 'Service selector', 'service-request', 'Restore app=api and watch the ready endpoints return.'),
    step('readiness-off', 'readiness-off', 'readiness', 'Toggle readiness', 'pod-event', 'Make one Pod unready. The Pod remains, but its endpoint disappears.'),
    step('terminal', 'terminal', 'terminal', 'kubectl terminal', 'terminal', 'Open kubectl terminal to compare Pod existence with endpoint membership.'),
    step('reset', 'reset', 'reset', 'Reset', 'reset', 'Reset the Service and Pod readiness.'),
  ],
  scaling: [
    step('replicas-high', 'replicas-high', 'replicas', 'Desired replicas', 'capacity', 'Set desired replicas to 30 and see why demand exceeds node capacity.'),
    step('pending', 'pending', 'step', 'Step', 'pod-event', 'Step through reconciliation and watch unschedulable Pods remain Pending.'),
    step('replicas-low', 'replicas-low', 'replicas', 'Desired replicas', 'capacity', 'Reduce replicas to 3 so every request fits again.'),
    step('scale-ready', 'scale-ready', 'step', 'Step', 'pod-event', 'Step through recovery and watch Pending Pods become ready endpoints.'),
    step('metrics', 'metrics', 'metrics', 'Live metrics', 'metrics', 'Open Live metrics to compare readiness and endpoint coverage over time.'),
    step('reset', 'reset', 'reset', 'Reset', 'reset', 'Reset the cluster capacity experiment.'),
  ],
  rollout: [
    step('deploy', 'deploy', 'deploy', 'Deploy v2.0.0', 'rollout', 'Deploy v2.0.0 and watch the new ReplicaSet begin the rollout.'),
    step('coexist', 'coexist', 'step', 'Step', 'rollout', 'Step once to see old and new versions coexist within surge limits.'),
    step('rollout-creating', 'creating', 'step', 'Step', 'rollout', 'Step again. The new version enters ContainerCreating while old Pods keep serving.'),
    step('rollout-unready', 'unready', 'step', 'Step', 'rollout', 'Step again. The new container runs, but readiness still excludes it from traffic.'),
    step('rollout-ready', 'rollout-ready', 'step', 'Step', 'rollout', 'Step once more. The new Pod becomes ready before an old Pod retires.'),
    step('rollback', 'rollback', 'rollback', 'Roll back', 'rollout', 'Roll back and watch the previous Pod template become the target.'),
    step('rollback-ready', 'rollback-ready', 'step', 'Step', 'rollout', 'Step through rollback completion and verify all Pods use the previous version.'),
    step('reset', 'reset', 'reset', 'Reset', 'reset', 'Reset to the original stable release.'),
  ],
  nodes: [
    step('node-fail', 'node-fail', 'node-fail', 'Fail', 'node-event', 'Fail gke-core-a and watch its Pods lose their healthy node.'),
    step('unknown', 'unknown', 'step', 'Step', 'node-event', 'Step once. Pods become Unknown while eviction waits for the grace period.'),
    step('terminating', 'terminating', 'step', 'Step', 'node-event', 'Step again. Pods terminate and the Deployment prepares replacements.'),
    step('ready', 'ready', 'step', 'Step', 'node-event', 'Step through replacement and verify Pods recover on healthy nodes.'),
    step('drain', 'drain', 'drain', 'Drain', 'node-event', 'Drain another node to compare planned maintenance with an outage.'),
    step('reset', 'reset', 'reset', 'Reset', 'reset', 'Reset all nodes and workloads.'),
  ],
  troubleshooting: [
    step('request-error', 'request-error', 'request', 'Send request', 'request', 'Send a request and identify which ready backend returns 502.'),
    step('request-ok', 'request-ok', 'request', 'Send request', 'request', 'Send another request and compare the healthy backend response.'),
    step('app-error', 'app-error', 'app-error', 'Return 502 from selected', 'request', 'Make the selected backend fail. Readiness alone does not prevent this error.'),
    step('app-fix', 'app-fix', 'app-fix', 'Fix selected application', 'request', 'Fix only that backend and verify recovery without restarting everything.'),
    step('readiness-off', 'readiness-off', 'readiness', 'Toggle readiness', 'pod-event', 'Toggle readiness to compare routing changes with application failures.'),
    step('reset', 'reset', 'reset', 'Reset', 'reset', 'Reset the incident to reproduce it again.'),
  ],
};

export const gkeTutorialSteps: Partial<Record<LabKind, TutorialStep[]>> = {
  'gke-traffic': [
    step('certificate-provisioning', 'certificate-provisioning', 'certificate', 'Managed certificate', 'gke-lb', 'Set the certificate to PROVISIONING. This should prevent the HTTPS target proxy from presenting it.'),
    step('request-failure', 'request-failure', 'request', 'Send normal request', 'gke-lb', 'Send a request and locate the TLS failure at the HTTPS load balancer.'),
    step('certificate-active', 'certificate-active', 'certificate', 'Managed certificate', 'gke-lb', 'Activate the certificate so the target proxy can terminate TLS.'),
    step('request-success', 'request-success', 'request', 'Send normal request', 'gke-lb', 'Send another request and watch it reach the application backends.'),
    step('malicious', 'malicious', 'malicious', 'Send malicious request', 'gke-armor', 'Send a malicious request and observe Cloud Armor stop it at the edge.'),
    step('reset', 'reset', 'reset', 'Reset scenario', 'reset', 'Reset the complete request path.'),
  ],
  'gke-nat': [
    step('nat-secondary-off', 'nat-secondary-off', 'nat-secondary', 'Secondary Pod range', 'nat', 'Disable the secondary Pod range. Private Pods should lose their outbound translation path.'),
    step('request-failure', 'request-failure', 'request', 'Call external API', 'nat', 'Call the external API and locate the timeout at Cloud NAT.'),
    step('nat-secondary-on', 'nat-secondary-on', 'nat-secondary', 'Secondary Pod range', 'nat', 'Restore the secondary range so Pod IPs can be translated.'),
    step('request-success', 'request-success', 'request', 'Call external API', 'nat', 'Call again and inspect the translated source address.'),
    step('nat-primary-off', 'nat-primary-off', 'nat-primary', 'Primary node range', 'nat', 'Disable the primary range to compare a different missing mapping.'),
    step('reset', 'reset', 'reset', 'Reset scenario', 'reset', 'Reset private networking and NAT ranges.'),
  ],
  'gke-identity': [
    step('identity-off', 'identity-off', 'identity-wi', 'Workload Identity', 'identity-wi', 'Disable Workload Identity so the Kubernetes ServiceAccount cannot federate.'),
    step('identity-401', 'identity-401', 'request', 'Read secret', 'identity-wi', 'Read the secret and observe the 401 authentication failure.'),
    step('identity-on', 'identity-on', 'identity-wi', 'Workload Identity', 'identity-wi', 'Restore federation, then remove the IAM permission.'),
    step('iam-off', 'iam-off', 'iam', 'IAM permission', 'iam', 'Remove secretAccessor while keeping identity federation enabled.'),
    step('iam-403', 'iam-403', 'request', 'Read secret', 'iam', 'Read the secret and distinguish this 403 authorization failure from the 401.'),
    step('iam-on', 'iam-on', 'iam', 'IAM permission', 'iam', 'Restore least-privilege access and verify that the trust chain works again.'),
    step('reset', 'reset', 'reset', 'Reset scenario', 'reset', 'Reset identity and authorization.'),
  ],
  'gke-cells': [
    step('account', 'account', 'account', 'Account input', 'cells', 'Edit the account ID and observe its stable cell assignment.'),
    step('release-day1', 'release-day1', 'release-stage', 'Day 1', 'cells', 'Advance to Day 1 and compare which cells receive v2.4.0.'),
    step('account-new', 'account-new', 'account-new', 'New account', 'cells', 'Try another account and verify that only its assigned cell changes version.'),
    step('release-week1', 'release-week1', 'release-stage', 'Week 1', 'cells', 'Advance to Week 1 and inspect the final blast radius.'),
    step('release-review', 'release-review', 'release-status', 'Release status', 'cells', 'Review all three cell versions and the completed rollout stage.'),
    step('reset', 'reset', 'reset', 'Reset scenario', 'reset', 'Reset accounts and release stages.'),
  ],
  'gke-dr': [
    step('dr-fail', 'dr-fail', 'dr-fail', 'Fail primary region', 'dr-primary', 'Fail us-west1 and notice that standby compute has not started yet.'),
    step('dr-detect', 'dr-detect', 'dr-step', 'Advance recovery', 'dr-primary-status', 'Advance once to begin dependency and data verification.'),
    step('dr-compute', 'dr-compute', 'dr-step', 'Advance recovery', 'dr-compute-status', 'Advance again and watch standby Pods become ready.'),
    step('dr-traffic', 'dr-traffic', 'dr-step', 'Advance recovery', 'dr-compute', 'Advance once more to move production traffic to us-west2.'),
    step('dr-verify', 'dr-verify', 'dr-evidence', 'Recovery evidence', 'dr-status', 'Inspect the recovery evidence and distinguish RTO from data freshness.'),
    step('reset', 'reset', 'reset', 'Reset scenario', 'reset', 'Reset the primary and failover regions.'),
  ],
};

export function useGuidedTutorial(steps: TutorialStep[], onStart: () => void) {
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const [completed, setCompleted] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);

  const start = () => {
    onStart();
    setStepIndex(0);
    setCompleted(false);
    setReviewMode(false);
  };
  const navigate = (direction: -1 | 1) => {
    setReviewMode(true);
    setStepIndex((current) => current === null ? 0 : Math.min(steps.length - 1, Math.max(0, current + direction)));
  };
  const skip = () => setStepIndex(null);
  const completeAction = (action: string) => {
    setReviewMode(false);
    if (stepIndex === null || steps[stepIndex].action !== action) return;
    if (stepIndex === steps.length - 1) {
      setStepIndex(null);
      setCompleted(true);
    } else {
      setStepIndex(stepIndex + 1);
    }
  };

  return { stepIndex, completed, reviewMode, currentStep: stepIndex === null ? null : steps[stepIndex], start, navigate, skip, completeAction };
}
