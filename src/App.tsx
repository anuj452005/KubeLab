import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, Cloud, Command, Map } from 'lucide-react';
import { HomePage } from './components/HomePage';
import { LessonPage } from './components/LessonPage';
import { GkeOverview } from './components/GkeOverview';
import { AccessGate, accessGateStorageKey } from './components/AccessGate';
import { getLesson } from './data/curriculum';
import { emptyProgress, parseProgress, toggleLessonComplete, type LearningProgress } from './state/progress';

const STORAGE_KEY = 'kubelab-progress-v1';
type View = 'home' | 'lesson' | 'gke';

function Brand({ onClick }: { onClick: () => void }) {
  return (
    <button className="brand" onClick={onClick} aria-label="KubeLab home">
      <span className="brand-mark" aria-hidden="true"><span>K</span><i /></span>
      <span className="brand-name">kube<span>lab</span></span>
      <span className="brand-beta">BETA</span>
    </button>
  );
}

export default function App() {
  const [unlocked, setUnlocked] = useState(() => {
    try { return localStorage.getItem(accessGateStorageKey) === 'true'; } catch { return false; }
  });
  const [view, setView] = useState<View>('home');
  const [lessonId, setLessonId] = useState('pods');
  const [progress, setProgress] = useState<LearningProgress>(() => {
    try { return parseProgress(localStorage.getItem(STORAGE_KEY)); } catch { return emptyProgress; }
  });

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch { /* Private browsing can disable storage. */ }
  }, [progress]);

  const navigate = (next: View) => {
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const openLesson = (id: string) => {
    setLessonId(id);
    navigate('lesson');
  };
  const activeLesson = getLesson(lessonId);
  const unlock = () => {
    try { localStorage.setItem(accessGateStorageKey, 'true'); } catch { /* Storage can be unavailable in private browsing. */ }
    setUnlocked(true);
  };

  if (!unlocked) return <AccessGate onComplete={unlock} />;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="topbar">
        <Brand onClick={() => navigate('home')} />
        <nav className="main-nav" aria-label="Main navigation">
          <button className={view === 'home' ? 'active' : ''} onClick={() => navigate('home')}><Map size={16} /> Learning map</button>
          <button className={view === 'lesson' && !activeLesson.id.startsWith('gke') ? 'active' : ''} onClick={() => openLesson('pods')}><BookOpen size={16} /> Core labs</button>
          <button className={view === 'gke' || activeLesson.id.startsWith('gke') ? 'active' : ''} onClick={() => navigate('gke')}><Cloud size={16} /> GKE production</button>
        </nav>
        <div className="topbar-actions">
          <span className="system-status"><i /> Simulator online</span>
          <button className="command-button" aria-label="Open current lesson" onClick={() => openLesson(activeLesson.id)}><Command size={15} /><span>K</span></button>
        </div>
      </header>

      <main id="main-content">
        {view === 'home' && <HomePage progress={progress} onOpenLesson={openLesson} onOpenGke={() => navigate('gke')} />}
        {view === 'gke' && <GkeOverview onOpenLesson={openLesson} onBack={() => navigate('home')} />}
        {view === 'lesson' && (
          <LessonPage
            lesson={activeLesson}
            complete={progress.completedLessonIds.includes(activeLesson.id)}
            onToggleComplete={() => setProgress((current) => toggleLessonComplete(current, activeLesson.id))}
            onBack={() => navigate(activeLesson.moduleId === 'gke' ? 'gke' : 'home')}
            onOpenLesson={openLesson}
          />
        )}
      </main>

      <footer className="site-footer">
        <div><Brand onClick={() => navigate('home')} /><p>Learn the system. Then learn to trust it.</p></div>
        <div className="footer-links">
          <button onClick={() => openLesson('troubleshooting')}>Incident practice <ArrowUpRight size={14} /></button>
          <button onClick={() => navigate('gke')}>GKE architecture <ArrowUpRight size={14} /></button>
          <span>No clusters were harmed.</span>
        </div>
      </footer>
    </div>
  );
}
