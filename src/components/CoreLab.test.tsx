import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CoreLab } from './CoreLab';

describe('live learning workbench', () => {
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

  it('shows live readiness and endpoint observability from simulator state', async () => {
    const user = userEvent.setup();
    render(<CoreLab kind="deployments" />);
    await user.click(screen.getByRole('tab', { name: /live metrics/i }));
    expect(screen.getByRole('img', { name: /readiness and endpoint history/i })).toBeInTheDocument();
    expect(screen.getAllByText('100%').length).toBeGreaterThan(0);
  });
});
