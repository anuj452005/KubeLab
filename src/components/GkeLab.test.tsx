import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { GkeLab } from './GkeLab';

describe('GKE scenario controls', () => {
  it('resets the changed configuration and result without reloading the page', async () => {
    const user = userEvent.setup();
    render(<GkeLab kind="gke-traffic" />);
    await user.selectOptions(screen.getByLabelText(/managed certificate/i), 'PROVISIONING');
    await user.click(screen.getByRole('button', { name: /send normal request/i }));
    expect(screen.getByText('503 ERROR')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset scenario/i }));

    expect(screen.getByLabelText(/managed certificate/i)).toHaveValue('ACTIVE');
    expect(screen.queryByText('503 ERROR')).not.toBeInTheDocument();
    expect(screen.getByText(/run the experiment to inspect/i)).toBeInTheDocument();
  });

  it.each(['gke-traffic', 'gke-nat', 'gke-identity', 'gke-cells', 'gke-dr', 'gke-ops'] as const)('provides a guided tutorial for %s', async (kind) => {
    const user = userEvent.setup();
    render(<GkeLab kind={kind} />);
    await user.click(screen.getByRole('button', { name: /guide me/i }));
    expect(screen.getByText(/step 1 of/i)).toBeInTheDocument();
    expect(document.querySelector('.tutorial-target[data-tutorial]')).not.toBeNull();
  });

  it('guides certificate recovery and highlights the load-balancer evidence', async () => {
    const user = userEvent.setup();
    render(<GkeLab kind="gke-traffic" />);
    await user.click(screen.getByRole('button', { name: /guide me/i }));
    await user.selectOptions(screen.getByLabelText(/managed certificate/i), 'PROVISIONING');
    expect(screen.getByText(/send a request.*tls failure/i)).toBeInTheDocument();
    expect(document.querySelector('.gke-layer.evidence-target')).toHaveTextContent('HTTPS Load Balancer');
    await user.click(screen.getByRole('button', { name: /send normal request/i }));
    expect(screen.getByText(/activate the certificate/i)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/managed certificate/i), 'ACTIVE');
    expect(screen.getByText(/send another request/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^back$/i }));
    expect(screen.getByText(/activate the certificate/i)).toBeInTheDocument();
    expect(document.querySelector('[data-tutorial="certificate"]')).toHaveClass('tutorial-target');
  });

  it('guides identity failures with distinct Workload Identity and IAM evidence', async () => {
    const user = userEvent.setup();
    render(<GkeLab kind="gke-identity" />);
    await user.click(screen.getByRole('button', { name: /guide me/i }));
    await user.click(screen.getByRole('switch', { name: /workload identity/i }));
    await user.click(screen.getByRole('button', { name: /read secret/i }));
    expect(screen.getByText(/restore federation/i)).toBeInTheDocument();
    expect(document.querySelector('.identity-step .evidence-target')).toHaveTextContent('Workload Identity');
    await user.click(screen.getByRole('switch', { name: /workload identity/i }));
    expect(screen.getByText(/remove secretaccessor/i)).toBeInTheDocument();
    await user.click(screen.getByRole('switch', { name: /iam permission/i }));
    expect(screen.getByText(/distinguish this 403/i)).toBeInTheDocument();
  });

  it('guides cell release and regional recovery with scenario evidence', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<GkeLab kind="gke-cells" />);
    await user.click(screen.getByRole('button', { name: /guide me/i }));
    await user.type(screen.getByRole('textbox'), '-updated');
    expect(screen.getByText(/advance to day 1/i)).toBeInTheDocument();
    expect(document.querySelector('.cell-card.evidence-target')).not.toBeNull();
    await user.click(screen.getByRole('button', { name: /day 1/i }));
    expect(screen.getByText(/try another account/i)).toBeInTheDocument();
    unmount();

    render(<GkeLab kind="gke-dr" />);
    await user.click(screen.getByRole('button', { name: /guide me/i }));
    await user.click(screen.getByRole('button', { name: /fail primary region/i }));
    expect(screen.getByText(/advance once/i)).toBeInTheDocument();
    expect(document.querySelector('.region-card.evidence-target')).toHaveTextContent('us-west1');
    await user.click(screen.getByRole('button', { name: /advance recovery/i }));
    expect(screen.getByText(/advance again/i)).toBeInTheDocument();
    expect(document.querySelector('.dr-status.evidence-target')).not.toBeNull();
  });
});
