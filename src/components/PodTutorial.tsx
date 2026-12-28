import { ArrowLeft, ArrowRight, CheckCircle2, GraduationCap, X } from 'lucide-react';
import type { TutorialStep } from './tutorial';

export function PodTutorial({ steps, step, completed, onSkip, onReplay, onNavigate }: {
  steps: TutorialStep[];
  step: number | null;
  completed: boolean;
  onSkip: () => void;
  onReplay: () => void;
  onNavigate: (direction: -1 | 1) => void;
}) {
  if (completed) {
    return <div className="tutorial-banner tutorial-complete" role="status"><CheckCircle2 size={19} /><div><strong>Tutorial complete</strong><p>You completed every guided action and inspected the resulting system state.</p></div><button onClick={onReplay}><GraduationCap size={14} /> Replay tutorial</button></div>;
  }
  if (step === null) return null;
  const current = steps[step];
  return (
    <div className="tutorial-banner" role="status" aria-live="polite">
      <div className="tutorial-step-count">STEP {step + 1} OF {steps.length}</div>
      <div className="tutorial-instruction"><GraduationCap size={18} /><strong>{current.instruction}</strong><span className="tutorial-target-name">Highlight: {current.targetLabel}</span></div>
      <div className="tutorial-navigation">
        <button onClick={() => onNavigate(-1)} disabled={step === 0}><ArrowLeft size={13} /> Back</button>
        <button onClick={() => onNavigate(1)} disabled={step === steps.length - 1}>Next <ArrowRight size={13} /></button>
      </div>
      <button className="tutorial-skip" onClick={onSkip} aria-label="Skip tutorial"><X size={15} /> Skip</button>
    </div>
  );
}
