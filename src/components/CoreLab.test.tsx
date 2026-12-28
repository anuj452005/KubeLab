import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CoreLab } from './CoreLab';

describe('live learning workbench', () => {
  it('synchronizes crash state across objects, guidance, endpoints, and events immediately', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="pods" />);
    await user.click(screen.getByRole('button', { name: /crash container/i }));

    expect(screen.getAllByText('CrashLoopBackOff').length).toBeGreaterThan(0);
    expect(screen.getByText('Container crashed')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /kubectl terminal/i }));
    expect(screen.getByText(/0 ready endpoints/i)).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /controller events/i }));
    expect(screen.getByText(/readiness is false and the service removed its endpoint/i)).toBeInTheDocument();
    expect(screen.getByText('tick 0')).toBeInTheDocument();
  });

  it('renders kubectl output from current endpoint state', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="services" />);
    await user.click(screen.getByRole('tab', { name: /kubectl terminal/i }));
    expect(screen.getByText(/kubectl get endpointslice/)).toBeInTheDocument();
    const terminal = document.querySelector<HTMLElement>('.terminal-output')!;
    expect(within(terminal).getByText(/3 ready endpoints/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /toggle selected readiness/i }));
    expect(within(terminal).getByText(/2 ready endpoints/i)).toBeInTheDocument();
  });

  it('resets every dependent view and allows the simulation to advance again', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="pods" />);
    await user.click(screen.getByRole('button', { name: /crash container/i }));
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getAllByText('ContainerCreating').length).toBeGreaterThan(0);
    await user.click(screen.getByRole('tab', { name: /kubectl terminal/i }));
    expect(screen.getByText(/0 ready endpoints/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^reset$/i }));

    expect(screen.getByText('tick 0')).toBeInTheDocument();
    expect(screen.getByText('Pod is running and ready')).toBeInTheDocument();
    expect(screen.getByText('1/1 replicas ready')).toBeInTheDocument();
    expect(screen.queryByText('ContainerCreating')).not.toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /kubectl terminal/i }));
    expect(screen.getByText(/1 ready endpoints/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /crash container/i }));
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getAllByText('Pending').length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getAllByText('ContainerCreating').length).toBeGreaterThan(0);
  });

  it('advances the guided tutorial only after each required action', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="pods" />);
    await user.click(screen.getByRole('button', { name: /guide me/i }));
    expect(screen.getByText(/crash the container to see how kubernetes responds/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /crash container/i }));
    expect(screen.getByText(/step once\. the kubelet marks the restart pending/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getByText(/step again\. watch containercreating appear/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getByText(/step again\. the container runs, but readiness is still false/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getByText(/step once more\. readiness passes and the endpoint returns/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getByText(/open kubectl terminal to inspect the ready endpoint/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /kubectl terminal/i }));
    expect(screen.getByText(/reset the lab to restore its initial state/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^reset$/i }));
    expect(screen.getByText(/tutorial complete/i)).toBeInTheDocument();
  });

  it('supports previous and next without losing the correct highlighted control', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="pods" />);
    await user.click(screen.getByRole('button', { name: /guide me/i }));
    await user.click(screen.getByRole('button', { name: /crash container/i }));
    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(screen.getByText(/step again\. watch containercreating appear/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^back$/i }));
    expect(screen.getByText(/step once\. the kubelet marks the restart pending/i)).toBeInTheDocument();
    expect(document.querySelector('[data-tutorial="step"]')?.classList.contains('tutorial-target')).toBe(true);

    await user.click(screen.getByRole('button', { name: /^back$/i }));
    expect(screen.getByText(/crash the container to see how kubernetes responds/i)).toBeInTheDocument();
    expect(document.querySelector('[data-tutorial="crash"]')?.classList.contains('tutorial-target')).toBe(true);

    await user.click(screen.getByRole('button', { name: /^next$/i }));
    expect(screen.getByText(/step once\. the kubelet marks the restart pending/i)).toBeInTheDocument();
    expect(document.querySelector('[data-tutorial="step"]')?.classList.contains('tutorial-target')).toBe(true);
    expect(document.querySelector('[data-tutorial="crash"]')?.classList.contains('tutorial-target')).toBe(false);
  });

  it('highlights the changed Pod and newest event after a reconciliation action', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="pods" />);
    await user.click(screen.getByRole('button', { name: /guide me/i }));
    await user.click(screen.getByRole('button', { name: /crash container/i }));

    expect(document.querySelector('.pod-object.evidence-target')).toHaveTextContent('CrashLoopBackOff');
    expect(document.querySelector('.evidence-node')).toHaveTextContent('gke-core-a');
    expect(document.querySelector('.event-item.evidence-event')).toHaveTextContent(/crashed/);

    await user.click(screen.getByRole('button', { name: /^step$/i }));
    expect(document.querySelector('.pod-object.evidence-target')).toHaveTextContent('Pending');
    expect(document.querySelector('.event-item.evidence-event')).toHaveTextContent(/Restarting/);
  });

  it('stops playback with clear feedback once the cluster is stable', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="pods" />);
    await user.click(screen.getByRole('button', { name: /^run$/i }));
    expect(screen.getByText(/cluster is already stable/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^pause$/i })).not.toBeInTheDocument();
  });

  it('shows live readiness and endpoint observability from simulator state', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="deployments" />);
    await user.click(screen.getByRole('tab', { name: /live metrics/i }));
    expect(screen.getByRole('img', { name: /readiness and endpoint history/i })).toBeInTheDocument();
    expect(screen.getAllByText('100%').length).toBeGreaterThan(0);
  });
});
