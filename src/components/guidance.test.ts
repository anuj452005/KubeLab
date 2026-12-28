import { describe, expect, it } from 'vitest';
import { createInitialCluster } from '../simulation/engine';
import { createGkeState, traceExternalEgress, traceHttpsRequest } from '../simulation/gke';
import { getCoreGuidance, getGkeGuidance } from './guidance';

describe('state-dependent lab guidance', () => {
  it('explains healthy desired state with exact counts', () => {
    const guidance = getCoreGuidance(createInitialCluster(3), 'deployments');
    expect(guidance.now).toBe('Deployment is healthy');
    expect(guidance.why).toContain('3/3');
    expect(guidance.next).toContain('Delete a Pod');
  });

  it('distinguishes an unready running Pod from a scheduling failure', () => {
    const state = createInitialCluster(3);
    state.pods[0] = { ...state.pods[0], ready: false };
    const guidance = getCoreGuidance(state, 'services');
    expect(guidance.now).toBe('1 Pod is not ready');
    expect(guidance.why).toContain('2 ready endpoints');
    expect(guidance.next).toContain('readiness');
  });

  it('explains a Service with zero ready endpoints', () => {
    const state = { ...createInitialCluster(3), serviceSelector: { app: 'payments' } };
    const guidance = getCoreGuidance(state, 'services');
    expect(guidance.now).toBe('Service has no ready endpoints');
    expect(guidance.why).toContain('app=payments');
    expect(guidance.next).toContain('selector');
  });

  it('describes rollout and node-failure transitions as they happen', () => {
    const rollout = { ...createInitialCluster(3), targetVersion: 'v2.0.0', rolloutActive: true };
    expect(getCoreGuidance(rollout, 'rollout').now).toContain('Rolling out v2.0.0');

    const nodes = createInitialCluster(3);
    nodes.nodes[0] = { ...nodes.nodes[0], online: false };
    nodes.pods[0] = { ...nodes.pods[0], status: 'Unknown' };
    expect(getCoreGuidance(nodes, 'nodes').now).toBe('Node is not reporting');
  });

  it('uses current GKE certificate and NAT configuration before and after requests', () => {
    const traffic = { ...createGkeState(), certificate: 'PROVISIONING' as const };
    expect(getGkeGuidance('gke-traffic', traffic, null).now).toBe('HTTPS is not ready');
    expect(getGkeGuidance('gke-traffic', traffic, traceHttpsRequest(traffic)).next).toContain('certificate');

    const nat = { ...createGkeState(), natSecondaryRange: false };
    expect(getGkeGuidance('gke-nat', nat, null).now).toBe('Cloud NAT will block this egress');
    expect(getGkeGuidance('gke-nat', nat, traceExternalEgress(nat)).now).toBe('Packet stopped at Cloud NAT');
  });

  it('describes the current release cell and recovery stage', () => {
    const cells = createGkeState();
    expect(getGkeGuidance('gke-cells', cells, null, 'customer-42').why).toContain('Prod');
    const dr = { ...createGkeState(), primaryRegionOnline: false };
    expect(getGkeGuidance('gke-dr', dr, null).now).toBe('Primary region is unavailable');
  });
});
