import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('KubeLab application', () => {
  it('opens the hands-on learning overview', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /don't just learn kubernetes/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /start with the fundamentals/i })).toBeInTheDocument();
    expect(screen.getByText(/gke production engineering/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /your learning profile/i })).not.toBeInTheDocument();
  });
});
