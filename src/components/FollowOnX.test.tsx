import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FollowOnX } from './FollowOnX';

describe('front-page X follow flow', () => {
  it('links to the correct profile and advances through follow and share', async () => {
    const user = userEvent.setup();
    render(<FollowOnX />);
    expect(screen.getByRole('link', { name: /@anujtr455/i })).toHaveAttribute('href', 'https://x.com/anujtr455');
    const follow = screen.getByRole('link', { name: /follow on x/i });
    expect(follow).toHaveAttribute('href', 'https://x.com/intent/follow?screen_name=anujtr455');
    expect(follow).toHaveAttribute('target', '_blank');

    await user.click(follow);
    expect(screen.getByText(/step 2 of 2/i)).toBeInTheDocument();
    const share = screen.getByRole('link', { name: /share on x/i });
    expect(share.getAttribute('href')).toContain('https://x.com/intent/post?text=');
    expect(share.getAttribute('href')).toContain('kubelab-anujtr455.vercel.app');

    await user.click(screen.getByRole('button', { name: /back to follow/i }));
    expect(screen.getByText(/step 1 of 2/i)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /follow on x/i }));
    await user.click(screen.getByRole('link', { name: /share on x/i }));
    expect(screen.getByText(/thanks for following along/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open live kubelab/i })).toHaveAttribute('href', 'https://kubelab-anujtr455.vercel.app');
  });
});
