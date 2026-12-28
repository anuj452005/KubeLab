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
});
