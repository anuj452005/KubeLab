import { render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { lessons } from '../data/curriculum';
import { LabSidebar } from './LabSidebar';

function SidebarHarness({ activeId = 'pods', onSelect = () => undefined }: { activeId?: string; onSelect?: (id: string) => void }) {
  const [collapsed, setCollapsed] = useState(false);
  return <div className={`learning-workspace ${collapsed ? 'sidebar-collapsed' : ''}`}><LabSidebar activeId={activeId} onSelect={onSelect} collapsed={collapsed} onCollapse={() => setCollapsed(true)} onReopen={() => setCollapsed(false)} /></div>;
}

describe('lab navigation sidebar', () => {
  it('lists every lab and marks the active lab', () => {
    render(<SidebarHarness activeId="services" />);
    const navigation = screen.getByRole('navigation');
    lessons.forEach((lesson) => expect(navigation).toHaveTextContent(lesson.shortTitle));
    expect(screen.getByRole('button', { name: /services & endpoints/i })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: /pods & probes/i })).not.toHaveAttribute('aria-current');
  });

  it('navigates to another lab and filters the library', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<SidebarHarness onSelect={onSelect} />);
    await user.click(screen.getByRole('button', { name: /cloud nat & egress/i }));
    expect(onSelect).toHaveBeenCalledWith('gke-nat');
    await user.type(screen.getByRole('textbox', { name: /find a lab/i }), 'regional');
    expect(screen.getByRole('button', { name: /regional dr/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /pods & probes/i })).not.toBeInTheDocument();
  });

  it('collapses and reopens the sidebar with accessible controls', async () => {
    const user = userEvent.setup();
    render(<SidebarHarness />);
    const close = screen.getByRole('button', { name: /hide lab sidebar/i });
    await user.click(close);
    expect(document.querySelector('.lab-sidebar')).toHaveClass('collapsed');
    expect(document.querySelector('.learning-workspace')).toHaveClass('sidebar-collapsed');
    const reopen = screen.getByRole('button', { name: /show lab sidebar/i });
    await waitFor(() => expect(reopen).toHaveFocus());
    await user.click(reopen);
    expect(document.querySelector('.lab-sidebar')).not.toHaveClass('collapsed');
    await waitFor(() => expect(screen.getByRole('button', { name: /hide lab sidebar/i })).toHaveFocus());
  });

  it('opens and closes the mobile lab drawer and supports Escape', async () => {
    const user = userEvent.setup();
    render(<SidebarHarness />);
    await user.click(screen.getByRole('button', { name: /show lab sidebar/i }));
    expect(document.querySelector('.lab-sidebar')).toHaveClass('open');
    await user.keyboard('{Escape}');
    expect(document.querySelector('.lab-sidebar')).toHaveClass('collapsed');
    expect(screen.getByRole('button', { name: /show lab sidebar/i })).toHaveAttribute('aria-expanded', 'false');
  });
});
