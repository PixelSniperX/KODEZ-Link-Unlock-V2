'use client';

import { useState, useCallback, useEffect } from 'react';
import CountdownTimer from './CountdownTimer';

interface UnlockPageProps {
  slug: string;
  title: string;
  description: string;
  adUrl: string;
  duration: number;
}

type Phase = 'idle' | 'unlocking' | 'ready' | 'error';

export default function UnlockPage({
  slug,
  title,
  description,
  adUrl,
  duration,
}: UnlockPageProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [popupBlocked, setPopupBlocked] = useState(false);
  const [accessing, setAccessing] = useState(false);

  // On mount / refresh: always reset to idle (server-side session is not reused)
  useEffect(() => {
    setPhase('idle');
    setAttemptId(null);
    setError(null);
    setPopupBlocked(false);
  }, [slug]);

  const handleUnlock = useCallback(async () => {
    setError(null);
    setPopupBlocked(false);

    try {
      const res = await fetch(`/api/public/links/${slug}/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to start unlock process');
        return;
      }

      const { attemptId: id, adUrl: serverAdUrl } = data.data;
      setAttemptId(id);

      // Open ad in new tab
      const popup = window.open(serverAdUrl || adUrl, '_blank', 'noopener,noreferrer');

      if (!popup || popup.closed || typeof popup.closed === 'undefined') {
        setPopupBlocked(true);
        // Still start the timer even if popup was blocked
      }

      setPhase('unlocking');
    } catch {
      setError('Network error. Please try again.');
    }
  }, [slug, adUrl]);

  const handleCountdownComplete = useCallback(() => {
    setPhase('ready');
  }, []);

  const handleAccess = useCallback(async () => {
    if (!attemptId || phase !== 'ready' || accessing) return;

    setAccessing(true);
    setError(null);

    try {
      const res = await fetch(`/api/public/links/${slug}/access`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attemptId }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Access denied');
        setAccessing(false);
        // If attempt is invalid, reset
        if (res.status === 401 || res.status === 403) {
          setPhase('idle');
          setAttemptId(null);
        }
        return;
      }

      const contentUrl = data.data?.contentUrl;
      if (contentUrl) {
        window.location.href = contentUrl;
      } else {
        setError('Content URL not available');
        setAccessing(false);
      }
    } catch {
      setError('Network error. Please try again.');
      setAccessing(false);
    }
  }, [attemptId, phase, accessing, slug]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      {/* Brand */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center gap-2 mb-1">
          <div className="w-8 h-8 rounded-lg bg-kodez-primary/15 border border-kodez-primary/25 flex items-center justify-center">
            <span className="text-sm font-bold text-kodez-primary">K</span>
          </div>
          <span className="text-lg font-semibold tracking-tight text-white">KODEZ</span>
        </div>
      </div>

      {/* Card */}
      <div className="w-full max-w-md bg-kodez-card border border-kodez-border rounded-2xl p-8 shadow-xl shadow-black/20">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-kodez-primary/10 mb-4">
            <svg
              className="w-6 h-6 text-kodez-primary"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <h1 className="text-xl font-semibold text-white mb-1">Content Locked</h1>
          <p className="text-sm text-kodez-muted">
            Complete the unlock process to access your content.
          </p>
          {title && (
            <p className="mt-3 text-sm font-medium text-kodez-accent truncate px-2">
              {title}
            </p>
          )}
          {description && (
            <p className="mt-1 text-xs text-kodez-muted/70 line-clamp-2 px-2">
              {description}
            </p>
          )}
        </div>

        {/* Countdown (shown during unlocking / ready) */}
        {(phase === 'unlocking' || phase === 'ready') && (
          <div className="mb-8">
            <CountdownTimer
              duration={duration}
              onComplete={handleCountdownComplete}
              isActive={phase === 'unlocking' || phase === 'ready'}
            />
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-kodez-danger/10 border border-kodez-danger/20 text-sm text-red-300 text-center">
            {error}
          </div>
        )}

        {/* Popup blocked notice */}
        {popupBlocked && phase === 'unlocking' && (
          <div className="mb-4 p-3 rounded-lg bg-kodez-warning/10 border border-kodez-warning/20 text-sm text-amber-300 text-center">
            Popup blocked. Please allow popups for this site and click Unlock Content again.
          </div>
        )}

        {/* Buttons */}
        <div className="space-y-3">
          {/* Unlock Content */}
          <button
            onClick={handleUnlock}
            disabled={phase === 'unlocking' || phase === 'ready'}
            className={`
              w-full py-3.5 px-6 rounded-xl font-semibold text-sm
              transition-all duration-200
              ${
                phase === 'idle'
                  ? 'bg-kodez-primary hover:bg-kodez-primary-hover text-white shadow-lg shadow-kodez-primary/20 hover:shadow-kodez-primary/30'
                  : 'bg-kodez-surface text-kodez-muted btn-locked'
              }
            `}
          >
            {phase === 'unlocking' ? 'Unlocking...' : 'Unlock Content'}
          </button>

          {/* Access Content */}
          <button
            onClick={handleAccess}
            disabled={phase !== 'ready' || accessing}
            className={`
              w-full py-3.5 px-6 rounded-xl font-semibold text-sm
              transition-all duration-300 flex items-center justify-center gap-2
              ${
                phase === 'ready'
                  ? 'bg-kodez-success hover:bg-green-600 text-white shadow-lg shadow-green-500/20 success-pulse animate-fade-in'
                  : 'bg-kodez-surface text-kodez-muted/50 btn-locked border border-kodez-border'
              }
            `}
          >
            {accessing ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Redirecting...
              </>
            ) : phase === 'ready' ? (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                </svg>
                Access Content
              </>
            ) : (
              <>
                <svg className="w-4 h-4 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Access Content
              </>
            )}
          </button>
        </div>
      </div>

      {/* Footer */}
      <p className="mt-8 text-xs text-kodez-muted/40">
        Powered by KODEZ · Build. Automate. Scale.
      </p>
    </div>
  );
}
