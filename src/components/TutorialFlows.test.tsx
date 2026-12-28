import { render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CoreLab } from './CoreLab';
import { GkeLab } from './GkeLab';

function expectTarget(target: string) {
  expect(document.querySelector(`.tutorial-target[data-tutorial="${target}"]`)).not.toBeNull();
}

async function start(user: UserEvent) {
  await user.click(screen.getByRole('button', { name: /guide me/i }));
}

async function stepUntil(user: UserEvent, target: string, limit = 10) {
  for (let index = 0; index < limit; index += 1) {
    if (document.querySelector(`.tutorial-target[data-tutorial="${target}"]`)) return;
    await user.click(screen.getByRole('button', { name: /^step$/i }));
  }
  expectTarget(target);
}

describe('complete core tutorial flows', () => {
  it('runs Deployment replacement through readiness and reset', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="deployments" />);
    await start(user);
    await user.click(screen.getByRole('button', { name: /delete selected pod/i }));
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getByText(/step again to see container creation/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getByText(/replacement runs but is not ready/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expectTarget('terminal');
    await user.click(screen.getByRole('tab', { name: /kubectl terminal/i }));
    expectTarget('reset');
    await user.click(screen.getByRole('button', { name: /^reset$/i }));
    expect(screen.getByText(/tutorial complete/i)).toBeInTheDocument();
  });

  it('runs Service failure, recovery, readiness, and inspection', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="services" />);
    await start(user);
    await user.selectOptions(screen.getByLabelText(/service selector/i), 'payments');
    await user.click(screen.getByRole('button', { name: /send request/i }));
    await user.selectOptions(screen.getByLabelText(/service selector/i), 'api');
    expectTarget('readiness');
    await user.click(screen.getByRole('button', { name: /toggle selected readiness/i }));
    expectTarget('terminal');
    await user.click(screen.getByRole('tab', { name: /kubectl terminal/i }));
    expectTarget('reset');
    await user.click(screen.getByRole('button', { name: /^reset$/i }));
    expect(screen.getByText(/tutorial complete/i)).toBeInTheDocument();
  });

  it('does not skip scaling recovery before excess Pods reconcile', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="scaling" />);
    await start(user);
    await user.selectOptions(screen.getByLabelText(/desired replicas/i), '30');
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    await user.selectOptions(screen.getByLabelText(/desired replicas/i), '3');
    expectTarget('step');
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getByText(/step through recovery/i)).toBeInTheDocument();
    await stepUntil(user, 'metrics');
    await user.click(screen.getByRole('tab', { name: /live metrics/i }));
    expectTarget('reset');
    await user.click(screen.getByRole('button', { name: /^reset$/i }));
    expect(screen.getByText(/tutorial complete/i)).toBeInTheDocument();
  });

  it('does not skip new-version readiness during a rollout', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="rollout" />);
    await start(user);
    await user.click(screen.getByRole('button', { name: /deploy v2/i }));
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getByText(/new version enters containercreating/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getByText(/new container runs, but readiness/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getByText(/new pod becomes ready/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expectTarget('rollback');
    await user.click(screen.getByRole('button', { name: /roll back/i }));
    await stepUntil(user, 'reset');
    await user.click(screen.getByRole('button', { name: /^reset$/i }));
    expect(screen.getByText(/tutorial complete/i)).toBeInTheDocument();
  });

  it('runs node eviction, replacement, and planned drain', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="nodes" />);
    await start(user);
    await user.click(screen.getAllByRole('button', { name: /^fail$/i })[0]);
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getByText(/step again\. pods terminate/i)).toBeInTheDocument();
    await stepUntil(user, 'drain');
    await user.click(screen.getAllByRole('button', { name: /^drain$/i }).find((button) => !button.hasAttribute('disabled'))!);
    expectTarget('reset');
    await user.click(screen.getByRole('button', { name: /^reset$/i }));
    expect(screen.getByText(/tutorial complete/i)).toBeInTheDocument();
  });

  it('does not skip the explicit application-failure action', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="troubleshooting" />);
    await start(user);
    await user.click(screen.getByRole('button', { name: /send request/i }));
    await user.click(screen.getByRole('button', { name: /send request/i }));
    expectTarget('app-error');
    expect(screen.getByText(/make the selected backend fail/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /return 502 from selected/i }));
    expectTarget('app-fix');
    await user.click(screen.getByRole('button', { name: /fix selected application/i }));
    expectTarget('readiness');
    await user.click(screen.getByRole('button', { name: /toggle selected readiness/i }));
    expectTarget('reset');
    await user.click(screen.getByRole('button', { name: /^reset$/i }));
    expect(screen.getByText(/tutorial complete/i)).toBeInTheDocument();
  });
});

describe('complete GKE tutorial flows', () => {
  it('runs certificate recovery and malicious-request blocking', async () => {
    const user = userEvent.setup();
    render(<GkeLab kind="gke-traffic" />);
    await start(user);
    await user.selectOptions(screen.getByLabelText(/managed certificate/i), 'PROVISIONING');
    await user.click(screen.getByRole('button', { name: /send normal request/i }));
    await user.selectOptions(screen.getByLabelText(/managed certificate/i), 'ACTIVE');
    await user.click(screen.getByRole('button', { name: /send normal request/i }));
    expectTarget('malicious');
    await user.click(screen.getByRole('button', { name: /send malicious request/i }));
    expectTarget('reset');
    await user.click(screen.getByRole('button', { name: /reset scenario/i }));
    expect(screen.getByText(/tutorial complete/i)).toBeInTheDocument();
  });

  it('runs NAT failure, restored egress, and primary-range comparison', async () => {
    const user = userEvent.setup();
    render(<GkeLab kind="gke-nat" />);
    await start(user);
    await user.click(screen.getByRole('switch', { name: /secondary pod range/i }));
    await user.click(screen.getByRole('button', { name: /call external api/i }));
    await user.click(screen.getByRole('switch', { name: /secondary pod range/i }));
    await user.click(screen.getByRole('button', { name: /call external api/i }));
    expectTarget('nat-primary');
    await user.click(screen.getByRole('switch', { name: /primary node range/i }));
    expectTarget('reset');
    await user.click(screen.getByRole('button', { name: /reset scenario/i }));
    expect(screen.getByText(/tutorial complete/i)).toBeInTheDocument();
  });

  it('distinguishes identity 401 from authorization 403 and restores access', async () => {
    const user = userEvent.setup();
    render(<GkeLab kind="gke-identity" />);
    await start(user);
    await user.click(screen.getByRole('switch', { name: /workload identity/i }));
    await user.click(screen.getByRole('button', { name: /read secret/i }));
    await user.click(screen.getByRole('switch', { name: /workload identity/i }));
    await user.click(screen.getByRole('switch', { name: /iam permission/i }));
    await user.click(screen.getByRole('button', { name: /read secret/i }));
    expectTarget('iam');
    await user.click(screen.getByRole('switch', { name: /iam permission/i }));
    expectTarget('reset');
    await user.click(screen.getByRole('button', { name: /reset scenario/i }));
    expect(screen.getByText(/tutorial complete/i)).toBeInTheDocument();
  });

  it('runs account routing, staged release, and release review', async () => {
    const user = userEvent.setup();
    render(<GkeLab kind="gke-cells" />);
    await start(user);
    await user.type(screen.getByRole('textbox'), '-updated');
    await user.click(screen.getByRole('button', { name: /day 1/i }));
    await user.click(screen.getByRole('button', { name: /^new$/i }));
    await user.click(screen.getByRole('button', { name: /week 1/i }));
    expectTarget('release-status');
    await user.click(screen.getByRole('button', { name: /release blast radius/i }));
    expectTarget('reset');
    await user.click(screen.getByRole('button', { name: /reset scenario/i }));
    expect(screen.getByText(/tutorial complete/i)).toBeInTheDocument();
  });

  it('runs regional failover through traffic shift and evidence review', async () => {
    const user = userEvent.setup();
    render(<GkeLab kind="gke-dr" />);
    await start(user);
    await user.click(screen.getByRole('button', { name: /fail primary region/i }));
    await user.click(screen.getByRole('button', { name: /advance recovery/i }));
    await user.click(screen.getByRole('button', { name: /advance recovery/i }));
    await user.click(screen.getByRole('button', { name: /advance recovery/i }));
    expectTarget('dr-evidence');
    await user.click(screen.getByRole('button', { name: /global load balancer healthy/i }));
    expectTarget('reset');
    await user.click(screen.getByRole('button', { name: /reset scenario/i }));
    expect(screen.getByText(/tutorial complete/i)).toBeInTheDocument();
  });
});
