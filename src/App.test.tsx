import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { accessGateStorageKey } from './components/AccessGate';

beforeEach(() => localStorage.setItem(accessGateStorageKey, 'true'));

describe('KubeLab application', () => {
  it('opens the hands-on learning overview', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /don't just learn kubernetes/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /start with the fundamentals/i })).toBeInTheDocument();
    expect(screen.getByText(/gke production engineering/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /your learning profile/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /follow @anujtr455 on x/i })).not.toBeInTheDocument();
    expect(document.querySelector('.follow-section')).not.toBeInTheDocument();
  });

  it('keeps homepage and labs inaccessible until both required steps complete', async () => {
    const user = userEvent.setup();
    localStorage.removeItem(accessGateStorageKey);
    render(<App />);
    expect(screen.getByRole('heading', { name: /follow the build.*unlock the lab/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /don't just learn kubernetes/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /core labs/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /start with the fundamentals/i })).not.toBeInTheDocument();

    expect(screen.getByRole('textbox', { name: /x post\/status url/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /follow on x/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /continue to follow/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/paste your x post link/i);
    await user.type(screen.getByRole('textbox', { name: /x post\/status url/i }), 'https://example.com/not-valid');
    await user.click(screen.getByRole('button', { name: /continue to follow/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/valid x or twitter status url/i);
    expect(screen.queryByRole('heading', { name: /don't just learn kubernetes/i })).not.toBeInTheDocument();

    await user.clear(screen.getByRole('textbox', { name: /x post\/status url/i }));
    await user.type(screen.getByRole('textbox', { name: /x post\/status url/i }), 'https://x.com/anujtr455/status/1234567890');
    await user.click(screen.getByRole('button', { name: /continue to follow/i }));
    expect(screen.getByRole('link', { name: /follow on x/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /don't just learn kubernetes/i })).not.toBeInTheDocument();
    expect(localStorage.getItem(accessGateStorageKey)).not.toBe('true');
    await user.click(screen.getByRole('button', { name: /i’ve followed — unlock kubelab/i }));
    expect(screen.getByRole('heading', { name: /don't just learn kubernetes/i })).toBeInTheDocument();
    expect(localStorage.getItem(accessGateStorageKey)).toBe('true');
  });

  it('skips the gate on returning visits in the same browser', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /don't just learn kubernetes/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /follow the build.*unlock the lab/i })).not.toBeInTheDocument();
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
