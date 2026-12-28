import { useState } from 'react';
import {
  Activity, ArrowRight, ArrowUpRight, BookOpen, Boxes, Check, ChevronRight, Clock3, Cloud,
  CloudLightning, Container, FlaskConical, Gauge, Globe2, Hexagon,
  Network, Plus, Route, Server, ShieldCheck, Sparkles, Terminal, Trash2,
  TriangleAlert, Zap,
} from 'lucide-react';
import { getModuleLessons, lessons, modules } from '../data/curriculum';
import type { LearningProgress } from '../state/progress';
import { FollowOnX, followOpenedEvent } from './FollowOnX';

interface HomePageProps {
  progress: LearningProgress;
  onOpenLesson: (id: string) => void;
  onOpenGke: () => void;
}

const moduleIcons = [Terminal, Boxes, Activity, Cloud] as const;
const moduleLabNames: Record<string, string> = {
  foundations: '3 foundations',
  core: '7 core labs',
  production: '4 production topics',
  gke: '7 GKE scenarios',
};

function ClusterPreview() {
  const [pods, setPods] = useState([1, 2, 3]);
  const [message, setMessage] = useState('All systems normal');
  const deletePod = () => {
    if (pods.length === 0) return;
    const removed = pods[0];
    setPods((current) => current.slice(1));
    setMessage(`pod-${removed} deleted · desired: 3`);
    window.setTimeout(() => {
      setPods((current) => [...current, Math.max(...current, 3) + 1]);
      setMessage('Replacement scheduled · 3/3 ready');
    }, 1400);
  };
  return (
    <div className="hero-console">
      <div className="console-topbar">
        <div><i className="window-dot red" /><i className="window-dot yellow" /><i className="window-dot green" /></div>
        <span>production / default</span>
        <span className="console-live"><i /> LIVE</span>
      </div>
      <div className="console-titlebar">
        <div><span className="eyebrow">DEPLOYMENT</span><h3>storefront-api</h3></div>
        <span className="status-pill success"><Check size={13} /> Healthy</span>
      </div>
      <div className="preview-flow">
        <div className="preview-user"><Globe2 size={19} /><span>Traffic</span></div>
        <div className="preview-line"><i /><i /><i /></div>
        <div className="preview-service"><Route size={18} /><span>Service :80</span></div>
        <div className="preview-line"><i /><i /><i /></div>
        <div className="preview-desired"><span>3/3</span><small>READY</small></div>
      </div>
      <div className="preview-pods">
        {[0, 1, 2].map((slot) => {
          const pod = pods[slot];
          return pod ? (
            <div className="preview-pod" key={pod}>
              <div className="pod-cube"><Hexagon size={27} /><span /></div>
              <strong>api-{String(pod).padStart(2, '0')}</strong>
              <span><i /> Running</span>
              <small>1 CPU · 256 Mi</small>
            </div>
          ) : (
            <div className="preview-pod pod-empty" key={`empty-${slot}`}><Plus size={24} /><span>Reconciling…</span></div>
          );
        })}
      </div>
      <div className="console-event"><Activity size={15} /><span>{message}</span><code>just now</code></div>
      <button className="console-action" onClick={deletePod}><Trash2 size={15} /> Delete a pod <span>Watch it self-heal</span></button>
    </div>
  );
}

export function HomePage({ progress, onOpenLesson, onOpenGke }: HomePageProps) {
  const completed = progress.completedLessonIds.length;
  return (
    <>
      <section className="hero page-width">
        <div className="hero-copy">
          <div className="hero-kicker"><span><FlaskConical size={15} /> THE HANDS-ON SRE ACADEMY</span><i /></div>
          <h1>Don't just learn Kubernetes.<br /><em>Break it. Understand it.</em></h1>
          <p>Hands-on Kubernetes and GKE labs. Change configuration, watch the system respond, and use the evidence to explain why.</p>
          <div className="hero-actions">
            <button className="button primary" onClick={() => onOpenLesson('pods')}>Start with the fundamentals <ArrowRight size={18} /></button>
            <button className="button secondary" onClick={onOpenGke}><Cloud size={17} /> Explore GKE production</button>
          </div>
          <a className="hero-x-follow" href="https://x.com/intent/follow?screen_name=anujtr455" target="_blank" rel="noreferrer" aria-label="Follow @anujtr455 on X" onClick={() => { window.dispatchEvent(new Event(followOpenedEvent)); document.querySelector('.follow-section')?.scrollIntoView?.({ behavior: 'smooth', block: 'center' }); }}><span aria-hidden="true">𝕏</span> Follow @anujtr455 on X <ArrowUpRight size={16} /></a>
          <div className="hero-proof">
            <span><Check size={14} /> No cluster setup</span>
            <span><Check size={14} /> Real controller logic</span>
            <span><Check size={14} /> Safe to break</span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-grid" />
          <div className="floating-label label-one"><Zap size={14} /> desired state</div>
          <div className="floating-label label-two"><Activity size={14} /> observed state</div>
          <ClusterPreview />
          <div className="visual-caption"><span>01</span> Delete something. Watch the system respond.</div>
        </div>
      </section>

      <section className="metric-strip page-width">
        <div><strong>{lessons.length}</strong><span>deep-dive topics</span></div>
        <div><strong>13</strong><span>interactive scenarios</span></div>
        <div><strong>2</strong><span>production regions</span></div>
        <div><strong>{completed}</strong><span>completed by you</span></div>
        <p><Sparkles size={16} /> Built for understanding,<br />not collecting certificates.</p>
      </section>

      <FollowOnX />

      <section className="roadmap-section page-width" id="roadmap">
        <div className="section-heading">
          <div><span className="eyebrow">YOUR LEARNING MAP</span><h2>From first pod to production SRE.</h2></div>
          <p>A guided path, but never a passive one.<br />Every stop opens something you can experiment with.</p>
        </div>
        <div className="roadmap-layout">
          <aside className="roadmap-aside">
            <span className="eyebrow">YOUR PROGRESS</span>
            <strong>{Math.round((completed / lessons.length) * 100)}%</strong>
            <div className="progress-track"><i style={{ width: `${(completed / lessons.length) * 100}%` }} /></div>
            <p>{completed} of {lessons.length} topics complete</p>
            <div className="aside-note"><BookOpen size={19} /><span>Learn the concept.<br /><strong>Prove it in the lab.</strong></span></div>
          </aside>
          <div className="module-list">
            {modules.map((module, moduleIndex) => {
              const moduleLessons = getModuleLessons(module.id);
              const moduleCompleted = moduleLessons.filter((lesson) => progress.completedLessonIds.includes(lesson.id)).length;
              const Icon = moduleIcons[moduleIndex];
              return (
                <article className="module" key={module.id} style={{ '--module-accent': module.accent } as React.CSSProperties}>
                  <div className="module-intro">
                    <div className="module-number">{module.number}</div>
                    <div className="module-icon"><Icon size={22} /></div>
                    <div><span className="eyebrow">{module.subtitle}</span><h3>{module.title}</h3><p>{module.description}</p><small>{moduleCompleted}/{moduleLessons.length} complete · {moduleLabNames[module.id]}</small></div>
                  </div>
                  <div className="lesson-grid">
                    {moduleLessons.map((lesson) => {
                      const isComplete = progress.completedLessonIds.includes(lesson.id);
                      return (
                        <button className="lesson-card" key={lesson.id} onClick={() => onOpenLesson(lesson.id)}>
                          <div className="lesson-card-top"><span className={`level-dot ${lesson.level.toLowerCase()}`} /> <span>{lesson.level}</span><span className="lesson-time"><Clock3 size={12} /> {lesson.minutes} min</span>{isComplete && <span className="complete-icon"><Check size={12} /></span>}</div>
                          <strong>{lesson.shortTitle}</strong>
                          <p>{lesson.summary}</p>
                          <span className="lesson-lab"><FlaskConical size={13} /> Open interactive lab <ChevronRight size={14} /></span>
                        </button>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="gke-feature page-width">
        <div className="gke-feature-copy">
          <span className="feature-badge"><CloudLightning size={15} /> PRODUCTION CASE STUDY</span>
          <h2>See how the pieces fit<br /><em>beyond the cluster.</em></h2>
          <p>Trace traffic through DNS, TLS, edge security, ingress, and cells. Then break NAT, identity, and regional recovery safely.</p>
          <div className="feature-points">
            <span><ShieldCheck size={16} /> Based on production cell architecture</span>
            <span><Network size={16} /> End-to-end request and egress paths</span>
            <span><Gauge size={16} /> Real RTO/RPO and blast-radius tradeoffs</span>
          </div>
          <button className="button primary" onClick={onOpenGke}>Enter GKE production engineering <ArrowRight size={18} /></button>
        </div>
        <div className="architecture-mini">
          <div className="arch-row"><span><Globe2 size={16} /> Users</span><i /><span><Cloud size={16} /> Cloud DNS</span><i /><span><ShieldCheck size={16} /> GCLB + TLS</span></div>
          <div className="arch-connector"><i /><i /><i /></div>
          <div className="arch-row muted"><span>Cloud Armor</span><span>Cloud CDN</span><span>NGINX</span></div>
          <div className="arch-connector"><i /><i /><i /></div>
          <div className="arch-cells">
            {['Prod1', 'Prod2', 'Prod3'].map((cell, index) => <div key={cell}><span>{cell}</span><small>{index === 0 ? 'v2.4.0 · release' : 'v2.3.0 · stable'}</small><div><i /><i /><i /></div></div>)}
          </div>
          <div className="arch-footer"><span><Server size={15} /> us-west1 · primary</span><span><CloudLightning size={15} /> us-west2 · standby</span></div>
        </div>
      </section>

      <section className="principles page-width">
        <div><span>01</span><Container size={22} /><h3>Read the state</h3><p>See desired and observed state change together.</p></div>
        <div><span>02</span><TriangleAlert size={22} /><h3>Cause the failure</h3><p>Trigger failures and inspect the actual transitions.</p></div>
        <div><span>03</span><Gauge size={22} /><h3>Explain the response</h3><p>Use events, state, and YAML to explain the result.</p></div>
      </section>
    </>
  );
}
