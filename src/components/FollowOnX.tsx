import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, ExternalLink, Users } from 'lucide-react';

const profileUrl = 'https://x.com/anujtr455';
const followUrl = 'https://x.com/intent/follow?screen_name=anujtr455';
const liveAppUrl = 'https://kubelab-anujtr455.vercel.app';
const postIntentUrl = `https://x.com/intent/post?text=${encodeURIComponent('Following @anujtr455 for Kubernetes and GKE production-engineering notes and the KubeLab build journey.')}`;
export const followCompletionKey = 'kubelab-x-follow-complete-v1';
export const followOpenedEvent = 'kubelab:x-follow-opened';

function hasCompletedFollowFlow() {
  try { return localStorage.getItem(followCompletionKey) === 'true'; } catch { return false; }
}

function XMark({ size = 18 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" /></svg>;
}

export function FollowOnX() {
  const [step, setStep] = useState<'follow' | 'confirm' | 'post' | 'complete'>(() => hasCompletedFollowFlow() ? 'complete' : 'follow');
  const [postLink, setPostLink] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const handleFollowOpened = () => setStep((current) => current === 'complete' ? current : 'confirm');
    window.addEventListener(followOpenedEvent, handleFollowOpened);
    return () => window.removeEventListener(followOpenedEvent, handleFollowOpened);
  }, []);

  const submitPost = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = postLink.trim();
    if (!/^https:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/[A-Za-z0-9_]{1,15}\/status\/\d+(?:[/?#].*)?$/.test(value)) {
      setError('Enter a valid X post link, such as https://x.com/username/status/123456789.');
      return;
    }
    try { localStorage.setItem(followCompletionKey, 'true'); } catch { /* Storage can be unavailable in private browsing. */ }
    setError('');
    setStep('complete');
  };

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
        <div className="follow-card-top"><span>{step === 'complete' ? 'WEBSITE UNLOCKED' : step === 'confirm' ? 'CONFIRM FOLLOW' : step === 'post' ? 'STEP 2 OF 2' : 'STEP 1 OF 2'}</span><div className="follow-progress" aria-hidden="true"><i className="complete" /><i className={step === 'post' || step === 'complete' ? 'complete' : ''} /></div></div>
        {step === 'follow' && <div className="follow-step">
          <span className="follow-step-icon"><XMark size={24} /></span>
          <h3>Follow @anujtr455</h3>
          <p>Open the profile on X and tap Follow for new labs and build notes. Return here after following.</p>
          <a className="follow-primary-action" href={followUrl} target="_blank" rel="noreferrer" onClick={() => setStep('confirm')}><XMark size={17} /> Follow on X <ArrowRight size={16} /></a>
          <span className="follow-hint">X opens in a new tab. Come back here to confirm.</span>
        </div>}
        {step === 'confirm' && <div className="follow-step">
          <span className="follow-step-icon"><Check size={24} /></span>
          <h3>Have you followed @anujtr455?</h3>
          <p>Confirm below to continue to the required X post link.</p>
          <button className="follow-primary-action follow-confirm" onClick={() => setStep('post')}>Yes, I followed <ArrowRight size={16} /></button>
          <button className="follow-back" onClick={() => setStep('follow')}><ArrowLeft size={13} /> Back to follow</button>
        </div>}
        {step === 'post' && <div className="follow-step">
          <span className="follow-step-icon"><XMark size={24} /></span>
          <h3>Paste your X post link</h3>
          <p>Share a post about following the KubeLab journey, then paste its link here to reveal the website.</p>
          <a className="follow-post-intent" href={postIntentUrl} target="_blank" rel="noreferrer">Create a post on X <ExternalLink size={12} /></a>
          <form className="follow-post-form" onSubmit={submitPost} noValidate>
            <label htmlFor="x-post-link">X post link</label>
            <input id="x-post-link" type="url" required value={postLink} onChange={(event) => { setPostLink(event.target.value); setError(''); }} placeholder="https://x.com/username/status/..." aria-describedby={error ? 'x-post-error' : undefined} />
            {error && <p className="follow-form-error" id="x-post-error" role="alert">{error}</p>}
            <button className="follow-primary-action follow-confirm" type="submit">Reveal KubeLab website <ArrowRight size={16} /></button>
          </form>
          <button className="follow-back" onClick={() => setStep('follow')}><ArrowLeft size={13} /> Back to start</button>
        </div>}
        {step === 'complete' && <div className="follow-step follow-thanks">
          <span className="follow-step-icon"><Check size={25} /></span>
          <h3>Your KubeLab website is ready.</h3>
          <p>This step is complete in this browser. On your next visit, the website link will be available immediately.</p>
          <a className="follow-primary-action" href={liveAppUrl} target="_blank" rel="noreferrer">Open KubeLab website <ArrowRight size={16} /></a>
          <span className="follow-website-url">{liveAppUrl}</span>
        </div>}
      </div>
    </section>
  );
}
