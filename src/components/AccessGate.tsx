import { useState, type FormEvent } from 'react';
import { ArrowRight, Check, ExternalLink, FlaskConical, LockKeyhole, Users, X } from 'lucide-react';

const followUrl = 'https://x.com/intent/follow?screen_name=anujtr455';
export const accessGateStorageKey = 'kubelab-x-follow-complete-v1';
const statusPattern = /^https:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/[A-Za-z0-9_]{1,15}\/status\/\d+(?:[/?#].*)?$/;

export function AccessGate({ onComplete }: { onComplete: () => void }) {
  const [confirmed, setConfirmed] = useState(false);
  const [postUrl, setPostUrl] = useState('');
  const [error, setError] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = postUrl.trim();
    if (!value) {
      setError('Paste your X post link to continue.');
      return;
    }
    if (!statusPattern.test(value)) {
      setError('Enter a valid X or Twitter status URL, such as https://x.com/username/status/123456789.');
      return;
    }
    setError('');
    onComplete();
  };

  return (
    <main className="access-gate" id="main-content">
      <section className="access-gate-card" aria-labelledby="access-title">
        <div className="access-intro">
          <div className="access-brand"><span><FlaskConical size={20} /></span><strong>kubelab</strong><small>BETA</small></div>
          <div className="access-lock"><LockKeyhole size={17} /> PRIVATE LEARNING ACCESS</div>
          <h1 id="access-title">Follow the build.<br /><em>Unlock the lab.</em></h1>
          <p>KubeLab is a hands-on Kubernetes and GKE academy. Complete two quick steps to enter the interactive learning space.</p>
          <div className="access-benefits"><span><Check size={14} /> Deterministic failure simulations</span><span><Check size={14} /> Guided production-engineering labs</span><span><Check size={14} /> Your completion is remembered only in this browser</span></div>
        </div>

        <div className="access-verification">
          <div className="access-card-heading"><span>{confirmed ? 'STEP 2 OF 2' : 'STEP 1 OF 2'}</span><div aria-hidden="true"><i className="complete" /><i className={confirmed ? 'complete' : ''} /></div></div>
          {!confirmed ? <div className="access-step">
            <span className="access-step-icon"><X size={23} /></span>
            <h2>Follow @anujtr455 on X</h2>
            <p>Open the profile, tap Follow, then return here and confirm below.</p>
            <a className="access-primary" href={followUrl} target="_blank" rel="noreferrer"><X size={16} /> Follow on X <ExternalLink size={15} /></a>
            <button className="access-confirm" onClick={() => setConfirmed(true)}>I’ve followed @anujtr455 <ArrowRight size={16} /></button>
            <span className="access-hint">X opens in a new tab. Your post link is required next.</span>
          </div> : <div className="access-step">
            <span className="access-step-icon"><Users size={23} /></span>
            <h2>Paste your X post link</h2>
            <p>Enter the URL of your X post/status to verify this step and unlock KubeLab.</p>
            <form className="access-form" onSubmit={submit} noValidate>
              <label htmlFor="access-post-url">X post/status URL</label>
              <input id="access-post-url" type="url" inputMode="url" autoComplete="url" required value={postUrl} onChange={(event) => { setPostUrl(event.target.value); setError(''); }} placeholder="https://x.com/username/status/..." aria-invalid={Boolean(error)} aria-describedby={error ? 'access-error' : undefined} />
              {error && <p className="access-error" id="access-error" role="alert">{error}</p>}
              <button className="access-primary" type="submit">Unlock KubeLab <ArrowRight size={16} /></button>
            </form>
            <button className="access-back" onClick={() => { setConfirmed(false); setError(''); }}>Back to follow</button>
          </div>}
          <div className="access-privacy"><LockKeyhole size={12} /> Stored locally on this device only. No account is created.</div>
        </div>
      </section>
    </main>
  );
}
