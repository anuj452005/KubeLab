import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { FollowOnX, followCompletionKey } from './FollowOnX';

beforeEach(() => localStorage.clear());

describe('front-page X follow flow', () => {
  it('reveals the website only after confirmation and a valid X post link', async () => {
    const user = userEvent.setup();
    render(<FollowOnX />);
    expect(screen.getByRole('link', { name: /@anujtr455/i })).toHaveAttribute('href', 'https://x.com/anujtr455');
    const follow = screen.getByRole('link', { name: /follow on x/i });
    expect(follow).toHaveAttribute('href', 'https://x.com/intent/follow?screen_name=anujtr455');
    expect(follow).toHaveAttribute('target', '_blank');
    expect(screen.queryByRole('textbox', { name: /x post link/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /open kubelab website/i })).not.toBeInTheDocument();

    await user.click(follow);
    expect(screen.queryByRole('textbox', { name: /x post link/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /yes, i followed/i }));
    const input = screen.getByRole('textbox', { name: /x post link/i });
    await user.type(input, 'https://example.com/not-an-x-post');
    await user.click(screen.getByRole('button', { name: /reveal kubelab website/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/valid x post link/i);
    expect(screen.queryByRole('link', { name: /open kubelab website/i })).not.toBeInTheDocument();

    await user.clear(input);
    await user.type(input, 'https://x.com/anujtr455/status/1234567890');
    await user.click(screen.getByRole('button', { name: /reveal kubelab website/i }));
    expect(screen.getByRole('link', { name: /open kubelab website/i })).toHaveAttribute('href', 'https://kubelab-anujtr455.vercel.app');
    expect(localStorage.getItem(followCompletionKey)).toBe('true');
  });

  it('shows the website directly on later visits in the same browser', async () => {
    const user = userEvent.setup();
    const firstVisit = render(<FollowOnX />);
    await user.click(screen.getByRole('link', { name: /follow on x/i }));
    await user.click(screen.getByRole('button', { name: /yes, i followed/i }));
    await user.type(screen.getByRole('textbox', { name: /x post link/i }), 'https://twitter.com/anujtr455/status/987654321');
    await user.click(screen.getByRole('button', { name: /reveal kubelab website/i }));
    firstVisit.unmount();

    render(<FollowOnX />);
    expect(screen.getByRole('link', { name: /open kubelab website/i })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /x post link/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /follow on x/i })).not.toBeInTheDocument();
  });

  it('does not treat cleared browser storage as completed', () => {
    localStorage.setItem(followCompletionKey, 'true');
    const first = render(<FollowOnX />);
    expect(screen.getByRole('link', { name: /open kubelab website/i })).toBeInTheDocument();
    first.unmount();
    localStorage.clear();
    render(<FollowOnX />);
    expect(screen.getByRole('link', { name: /follow on x/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /open kubelab website/i })).not.toBeInTheDocument();
  });
});
