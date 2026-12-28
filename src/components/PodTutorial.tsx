import { ArrowLeft, ArrowRight, CheckCircle2, GraduationCap, X } from 'lucide-react';

export const podTutorialSteps = [
  { id: 'crash', instruction: 'Crash the container to see how Kubernetes responds.' },
  { id: 'pending', instruction: 'Step once. The kubelet marks the restart Pending.' },
  { id: 'creating', instruction: 'Step again. Watch ContainerCreating appear.' },
  { id: 'unready', instruction: 'Step again. The container runs, but readiness is still false.' },
  { id: 'ready', instruction: 'Step once more. Readiness passes and the endpoint returns.' },
  { id: 'terminal', instruction: 'Open kubectl terminal to inspect the ready endpoint.' },
  { id: 'reset', instruction: 'Reset the lab to restore its initial state.' },
] as const;

export function PodTutorial({ step, completed, onSkip, onReplay, onNavigate }: {
  step: number | null;
  completed: boolean;
  onSkip: () => void;
  onReplay: () => void;
  onNavigate: (direction: -1 | 1) => void;
}) {
  if (completed) {
    return <div className="tutorial-banner tutorial-complete" role="status"><CheckCircle2 size={19} /><div><strong>Tutorial complete</strong><p>You restarted a container, verified readiness, and inspected its endpoint.</p></div><button onClick={onReplay}><GraduationCap size={14} /> Replay tutorial</button></div>;
  }
  if (step === null) return null;
  const current = podTutorialSteps[step];
  return (
    <div className="tutorial-banner" role="status" aria-live="polite">
      <div className="tutorial-step-count">STEP {step + 1} OF {podTutorialSteps.length}</div>
      <div className="tutorial-instruction"><GraduationCap size={18} /><strong>{current.instruction}</strong><span className="tutorial-target-name">Highlight: {current.id === 'crash' ? 'Crash container' : current.id === 'terminal' ? 'kubectl terminal' : current.id === 'reset' ? 'Reset' : 'Step'}</span></div>
      <div className="tutorial-navigation">
        <button onClick={() => onNavigate(-1)} disabled={step === 0}><ArrowLeft size={13} /> Back</button>
        <button onClick={() => onNavigate(1)} disabled={step === podTutorialSteps.length - 1}>Next <ArrowRight size={13} /></button>
      </div>
      <button className="tutorial-skip" onClick={onSkip} aria-label="Skip tutorial"><X size={15} /> Skip</button>
    </div>
  );
}
