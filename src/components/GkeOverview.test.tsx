import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GkeOverview } from './GkeOverview';

describe('interactive GKE architecture map', () => {
  it('inspects a layer and opens its related lab', async () => {
    const user = userEvent.setup();
    const onOpenLesson = vi.fn();
    render(<GkeOverview onOpenLesson={onOpenLesson} onBack={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /cloud dns app\.example\.com/i }));
    expect(screen.getByText(/resolves the application hostname/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /open cloud dns lab/i }));
    expect(onOpenLesson).toHaveBeenCalledWith('gke-architecture');
  });
});
