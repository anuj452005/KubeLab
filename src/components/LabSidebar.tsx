import { useEffect, useRef, useState } from 'react';
import { FlaskConical, Menu, Search, X } from 'lucide-react';
import { getModuleLessons, lessons, modules } from '../data/curriculum';

export function LabSidebar({ activeId, onSelect, collapsed, onCollapse, onReopen }: { activeId: string; onSelect: (id: string) => void; collapsed: boolean; onCollapse: () => void; onReopen: () => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const reopenRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const filtered = lessons.filter((lesson) => `${lesson.shortTitle} ${lesson.summary}`.toLowerCase().includes(query.toLowerCase()));
  const select = (id: string) => { onSelect(id); setOpen(false); };
  const close = () => {
    setOpen(false);
    onCollapse();
    window.setTimeout(() => reopenRef.current?.focus(), 0);
  };
  const reopen = () => {
    onReopen();
    setOpen(window.innerWidth <= 1120);
    window.setTimeout(() => closeRef.current?.focus(), 0);
  };

  useEffect(() => {
    if (collapsed && !open) return;
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [collapsed, open]);

  return (
    <>
      <button ref={reopenRef} className="lab-nav-reopen" onClick={reopen} aria-label="Show lab sidebar" aria-controls="lab-sidebar" aria-expanded={!collapsed && open}><Menu size={16} /> Show labs <span>{lessons.length}</span></button>
      {open && !collapsed && <button className="lab-sidebar-backdrop" aria-label="Close lab navigation overlay" onClick={close} />}
      <aside id="lab-sidebar" className={`lab-sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`} aria-label="Lab navigation">
        <div className="lab-sidebar-heading"><div><FlaskConical size={16} /><span>LAB LIBRARY</span></div><button ref={closeRef} className="lab-sidebar-close" onClick={close} aria-label="Hide lab sidebar" aria-controls="lab-sidebar" title="Hide lab sidebar"><X size={17} /></button></div>
        <label className="lab-search"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a lab" aria-label="Find a lab" /></label>
        <nav className="lab-sidebar-list">
          {modules.map((module) => {
            const moduleLessons = getModuleLessons(module.id).filter((lesson) => filtered.includes(lesson));
            if (!moduleLessons.length) return null;
            return <div className="lab-nav-group" key={module.id}>
              <span>{module.number} · {module.title}</span>
              {moduleLessons.map((lesson) => <button key={lesson.id} className={lesson.id === activeId ? 'active' : ''} aria-current={lesson.id === activeId ? 'page' : undefined} onClick={() => select(lesson.id)}>
                <i />
                <span>{lesson.shortTitle}<small>{lesson.lab.startsWith('gke') ? 'GKE production' : 'Kubernetes core'}</small></span>
              </button>)}
            </div>;
          })}
          {!filtered.length && <p className="lab-search-empty">No labs match this search.</p>}
        </nav>
      </aside>
    </>
  );
}
