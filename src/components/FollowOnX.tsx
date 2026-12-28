import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ExternalLink, Users } from 'lucide-react';

const profileUrl = 'https://x.com/anujtr455';
const followUrl = 'https://x.com/intent/follow?screen_name=anujtr455';
const liveAppUrl = 'https://kubelab-anujtr455.vercel.app';
const shareUrl = `https://x.com/intent/post?text=${encodeURIComponent('I am learning Kubernetes and GKE production engineering with hands-on failure simulations in KubeLab. Break systems, inspect the evidence, and recover safely.')}&url=${encodeURIComponent(liveAppUrl)}`;

function XMark({ size = 18 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" /></svg>;
}

export function FollowOnX() {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  return (
    <section className="follow-section page-width" aria-labelledby="follow-heading">
      <div className="follow-intro">
        <a className="creator-handle" href={profileUrl} target="_blank" rel="noreferrer"><span className="creator-avatar">AT<i><XMark size={10} /></i></span><strong>@anujtr455</strong><ExternalLink size={13} /></a>
        <span className="follow-kicker"><Users size={14} /> BUILDING IN PUBLIC</span>
        <h2 id="follow-heading">Follow the KubeLab journey.<br /><em>Learn together on X.</em></h2>
        <p>New labs, production-engineering notes, and practical lessons from building KubeLab. Two quick steps to join the conversation.</p>
        <div className="follow-promises"><span><Check size={14} /> New experiment ideas</span><span><Check size={14} /> Kubernetes and GKE notes</span><span><Check size={14} /> No spam, just building</span></div>
      </div>

      <div className="follow-card">
        <div className="follow-card-top"><span>{step === 3 ? 'YOU ARE ALL SET' : `STEP ${step} OF 2`}</span><div className="follow-progress" aria-hidden="true"><i className="complete" /><i className={step >= 2 ? 'complete' : ''} /></div></div>
        {step === 1 && <div className="follow-step">
          <span className="follow-step-icon"><XMark size={24} /></span>
          <h3>Follow @anujtr455</h3>
          <p>Open the profile on X and tap Follow for new labs and build notes. Come back here when you are done.</p>
          <a className="follow-primary-action" href={followUrl} target="_blank" rel="noreferrer" onClick={() => setStep(2)}><XMark size={17} /> Follow on X <ArrowRight size={16} /></a>
          <span className="follow-hint">Opens X in a new tab. No sign-in or verification is required here.</span>
        </div>}
        {step === 2 && <div className="follow-step">
          <span className="follow-step-icon"><Users size={24} /></span>
          <h3>Share KubeLab with your network</h3>
          <p>Know someone learning Kubernetes or SRE? Share the live lab so they can break and recover a system too.</p>
          <a className="follow-primary-action" href={shareUrl} target="_blank" rel="noreferrer" onClick={() => setStep(3)}><XMark size={17} /> Share on X <ArrowRight size={16} /></a>
          <button className="follow-back" onClick={() => setStep(1)}><ArrowLeft size={13} /> Back to follow</button>
        </div>}
        {step === 3 && <div className="follow-step follow-thanks">
          <span className="follow-step-icon"><Check size={25} /></span>
          <h3>Thanks for following along.</h3>
          <p>You are ready to explore. Pick a lab, change the system, and use the evidence to explain what happened.</p>
          <a className="follow-primary-action" href={liveAppUrl} target="_blank" rel="noreferrer">Open live KubeLab <ArrowRight size={16} /></a>
          <button className="follow-back" onClick={() => setStep(1)}><ArrowLeft size={13} /> Back to start</button>
        </div>}
      </div>
    </section>
  );
}
