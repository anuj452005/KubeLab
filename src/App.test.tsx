import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('KubeLab application', () => {
  it('opens the hands-on learning overview', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /don't just learn kubernetes/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /start with the fundamentals/i })).toBeInTheDocument();
    expect(screen.getByText(/gke production engineering/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /your learning profile/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /follow @anujtr455 on x/i })).toHaveAttribute('href', 'https://x.com/intent/follow?screen_name=anujtr455');
  });

  it('connects the hero follow link to the same confirmation flow', async () => {
    const user = userEvent.setup();
    localStorage.removeItem('kubelab-x-follow-complete-v1');
    render(<App />);
    await user.click(screen.getByRole('link', { name: /follow @anujtr455 on x/i }));
    expect(screen.getByRole('button', { name: /yes, i followed/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /yes, i followed/i }));
    expect(screen.getByRole('textbox', { name: /x post link/i })).toBeInTheDocument();
  });

  it('starts a fresh tutorial when navigating between labs', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /start with the fundamentals/i }));
    await user.click(screen.getByRole('button', { name: /guide me/i }));
    await user.click(screen.getByRole('button', { name: /crash container/i }));
    expect(screen.getByText(/step 2 of/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^deployments/i }));
    expect(screen.queryByText(/step 2 of/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /guide me/i }));
    expect(screen.getByText(/step 1 of/i)).toBeInTheDocument();
    expect(screen.getByText(/delete a pod without changing desired replicas/i)).toBeInTheDocument();
  });

  it('does not carry tutorial progress between GKE scenarios', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /start with the fundamentals/i }));
    await user.click(screen.getByRole('button', { name: /lb & certificates/i }));
    await user.click(screen.getByRole('button', { name: /guide me/i }));
    await user.selectOptions(screen.getByLabelText(/managed certificate/i), 'PROVISIONING');
    expect(screen.getByText(/step 2 of/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cloud nat & egress/i }));
    expect(screen.queryByText(/step 2 of/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /guide me/i }));
    expect(screen.getByText(/step 1 of/i)).toBeInTheDocument();
    expect(screen.getByText(/disable the secondary pod range/i)).toBeInTheDocument();
  });
});
