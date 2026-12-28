import { describe, expect, it } from 'vitest';
import {
  advanceDisasterRecovery,
  createGkeState,
  evaluateGoogleApiCall,
  routeAccount,
  traceExternalEgress,
  traceHttpsRequest,
} from './gke';

describe('GKE request path', () => {
  it('traces a healthy request through every production layer', () => {
    const result = traceHttpsRequest(createGkeState());
    expect(result.status).toBe(200);
    expect(result.steps.map((step) => step.component)).toEqual([
      'Cloud DNS',
      'HTTPS Load Balancer',
      'Cloud Armor',
      'Cloud CDN',
      'NGINX Ingress',
      'Gateway Service',
      'application Pods',
    ]);
  });

  it('fails at the load balancer while a managed certificate is provisioning', () => {
    const state = { ...createGkeState(), certificate: 'PROVISIONING' as const };
    const result = traceHttpsRequest(state);
    expect(result.ok).toBe(false);
    expect(result.failedAt).toBe('HTTPS Load Balancer');
    expect(result.explanation).toContain('certificate');
  });

  it('blocks a request marked as malicious at Cloud Armor', () => {
    const result = traceHttpsRequest(createGkeState(), { malicious: true });
    expect(result.status).toBe(403);
    expect(result.failedAt).toBe('Cloud Armor');
  });

  it('returns 502 when ingress has no healthy application backend', () => {
    const result = traceHttpsRequest({ ...createGkeState(), healthyBackends: 0 });
    expect(result.status).toBe(502);
    expect(result.failedAt).toBe('application Pods');
  });
});

describe('private GKE networking and identity', () => {
  it('allows private pod egress only when NAT covers primary and secondary ranges', () => {
    const state = { ...createGkeState(), privateNodes: true };
    const healthy = traceExternalEgress(state);
    expect(healthy.ok).toBe(true);
    expect(healthy.steps.map((step) => step.component)).toEqual(['Application Pod', 'Private node', 'Cloud NAT', 'External API']);
    expect(healthy.steps[2].detail).toContain('10.20.4.18');
    expect(traceExternalEgress({ ...state, natSecondaryRange: false }).failedAt).toBe('Cloud NAT');
    expect(traceExternalEgress({ ...state, natPrimaryRange: false }).ok).toBe(false);
  });

  it('explains that public nodes do not need Cloud NAT for internet egress', () => {
    const result = traceExternalEgress({ ...createGkeState(), privateNodes: false, natPrimaryRange: false, natSecondaryRange: false });
    expect(result.ok).toBe(true);
    expect(result.explanation).toContain('external IP');
  });

  it('requires both workload identity and IAM permission without a static key', () => {
    const state = createGkeState();
    expect(evaluateGoogleApiCall(state).ok).toBe(true);
    expect(evaluateGoogleApiCall({ ...state, workloadIdentity: false }).status).toBe(401);
    expect(evaluateGoogleApiCall({ ...state, iamPermission: false }).status).toBe(403);
  });
});

describe('Harness-inspired delivery and disaster recovery', () => {
  it('routes an account consistently to one cell', () => {
    const state = createGkeState();
    expect(routeAccount(state, 'account-42')).toEqual(routeAccount(state, 'account-42'));
    expect(['Prod1', 'Prod2', 'Prod3']).toContain(routeAccount(state, 'account-42').cell);
  });

  it('limits a staged release to cells included in the current stage', () => {
    const state = { ...createGkeState(), releaseStage: 0 as const };
    const first = routeAccount(state, 'account-42');
    const second = routeAccount({ ...state, releaseStage: 1 as const }, 'account-42');
    const expectedVersion = first.cell === 'Prod1' ? 'v2.4.0' : 'v2.3.0';
    const expectedNextVersion = first.cell === 'Prod3' ? 'v2.3.0' : 'v2.4.0';
    expect(first.version).toBe(expectedVersion);
    expect(second.version).toBe(expectedNextVersion);
    expect(second.cell).toBe(first.cell);
  });

  it('scales the failover cluster before moving production traffic', () => {
    let state = { ...createGkeState(), primaryRegionOnline: false };
    state = advanceDisasterRecovery(state);
    expect(state.activeRegion).toBe('us-west1');
    state = advanceDisasterRecovery(state);
    state = advanceDisasterRecovery(state);
    expect(state.failoverPods).toBeGreaterThan(0);
    expect(state.activeRegion).toBe('us-west2');
    expect(state.recoveryMinutes).toBe(25);
  });
});
