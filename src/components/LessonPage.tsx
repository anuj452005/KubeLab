import { useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, Clock3,
  Code2, ExternalLink, FileCode2, FlaskConical, Lightbulb, ListChecks, Target,
} from 'lucide-react';
import { labGuides, lessons, type Lesson } from '../data/curriculum';
import { CoreLab } from './CoreLab';
import { GkeLab } from './GkeLab';
import { LabSidebar } from './LabSidebar';

type LessonTab = 'concept' | 'yaml' | 'objectives';

export function LessonPage({ lesson, complete, onToggleComplete, onBack, onOpenLesson }: {
  lesson: Lesson;
  complete: boolean;
  onToggleComplete: () => void;
  onBack: () => void;
  onOpenLesson: (id: string) => void;
}) {
  const [tab, setTab] = useState<LessonTab>('concept');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const guide = labGuides[lesson.lab];
  const lessonIndex = lessons.findIndex((item) => item.id === lesson.id);
  const nextLesson = lessons[(lessonIndex + 1) % lessons.length];
  const isGke = lesson.lab.startsWith('gke');

  return (
    <div className="lesson-page page-width wide">
      <div className="lesson-breadcrumb">
        <button onClick={onBack}><ArrowLeft size={15} /> {isGke ? 'GKE production' : 'Learning map'}</button><ChevronRight size={13} /><span>{lesson.shortTitle}</span><ChevronRight size={13} /><strong>Interactive lab</strong>
      </div>
      <section className="lesson-header">
        <div><span className="eyebrow">{guide.eyebrow}</span><h1>{guide.title}</h1><p>{lesson.summary}</p></div>
        <div className="lesson-header-actions"><span><Clock3 size={14} /> {lesson.minutes} min lesson</span><button className={complete ? 'complete-button complete' : 'complete-button'} onClick={onToggleComplete}>{complete ? <CheckCircle2 size={17} /> : <Check size={17} />}{complete ? 'Completed' : 'Mark complete'}</button></div>
      </section>

      <div className={`learning-workspace ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <LabSidebar activeId={lesson.id} onSelect={onOpenLesson} collapsed={sidebarCollapsed} onCollapse={() => setSidebarCollapsed(true)} onReopen={() => setSidebarCollapsed(false)} />
        <aside className="lesson-inspector">
          <div className="inspector-tabs" role="tablist" aria-label="Lesson material">
            <button role="tab" aria-selected={tab === 'concept'} className={tab === 'concept' ? 'active' : ''} onClick={() => setTab('concept')}><BookOpen size={14} /> Learn</button>
            <button role="tab" aria-selected={tab === 'yaml'} className={tab === 'yaml' ? 'active' : ''} onClick={() => setTab('yaml')}><Code2 size={14} /> Config</button>
            <button role="tab" aria-selected={tab === 'objectives'} className={tab === 'objectives' ? 'active' : ''} onClick={() => setTab('objectives')}><ListChecks size={14} /> Goals</button>
          </div>
          {tab === 'concept' && <div className="inspector-content">
            <div className="concept-callout"><Lightbulb size={18} /><strong>The key idea</strong></div>
            <p>{lesson.explanation}</p>
            <details className="learn-more">
              <summary>Learn more about this concept <ChevronRight size={14} /></summary>
              <div className="learn-more-body">
                {guide.explanation.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                <div className="sre-callout"><Target size={18} /><div><strong>Why SREs care</strong><p>{lesson.sre}</p></div></div>
              </div>
            </details>
          </div>}
          {tab === 'yaml' && <div className="inspector-content"><div className="concept-callout"><FileCode2 size={18} /><strong>Configuration, not magic</strong></div><p>Compare this configuration with the objects in the simulator.</p><pre className="yaml-block"><code>{guide.yaml}</code></pre>{guide.source && <a className="source-link" href={guide.source.url} target="_blank" rel="noreferrer">{guide.source.label}<ExternalLink size={13} /></a>}</div>}
          {tab === 'objectives' && <div className="inspector-content"><div className="concept-callout"><ListChecks size={18} /><strong>Prove your understanding</strong></div><div className="objective-list">{guide.objectives.map((objective, index) => <div key={objective}><span>0{index + 1}</span><p>{objective}</p></div>)}</div><div className="prediction-card"><FlaskConical size={18} /><strong>Predict before you click</strong><p>{guide.prediction}</p></div></div>}
        </aside>

        <section className="lab-stage">
          {isGke ? <GkeLab key={lesson.lab} kind={lesson.lab} /> : <CoreLab key={lesson.lab} kind={lesson.lab} />}
        </section>
      </div>

      <section className="lesson-next"><div><span className="eyebrow">KEEP THE THREAD</span><h3>Next: {nextLesson.shortTitle}</h3><p>{nextLesson.summary}</p></div><button className="button secondary" onClick={() => onOpenLesson(nextLesson.id)}>Next topic <ArrowRight size={17} /></button></section>
    </div>
  );
}
