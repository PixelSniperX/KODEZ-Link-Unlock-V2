'use client';

import { useEffect, useState, useRef } from 'react';
import { formatTime } from '@/lib/utils';

interface CountdownTimerProps {
  duration: number;
  onComplete: () => void;
  isActive: boolean;
}

export default function CountdownTimer({
  duration,
  onComplete,
  isActive,
}: CountdownTimerProps) {
  const [remaining, setRemaining] = useState(duration);
  const [completed, setCompleted] = useState(false);
  const startTimeRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    if (!isActive) {
      setRemaining(duration);
      setCompleted(false);
      completedRef.current = false;
      startTimeRef.current = null;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      return;
    }

    startTimeRef.current = Date.now();
    completedRef.current = false;

    const tick = () => {
      if (!startTimeRef.current || completedRef.current) return;

      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      const left = Math.max(0, duration - elapsed);
      setRemaining(left);

      if (left <= 0) {
        completedRef.current = true;
        setCompleted(true);
        setRemaining(0);
        onComplete();
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isActive, duration, onComplete]);

  const progress = completed ? 100 : ((duration - remaining) / duration) * 100;
  const circumference = 2 * Math.PI * 54;
  const strokeDashoffset = circumference - (progress / 100) * circumference;
  const displaySeconds = Math.ceil(remaining);

  return (
    <div className="flex flex-col items-center gap-6 animate-fade-in">
      {/* Circular progress */}
      <div className="relative w-40 h-40">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          {/* Background ring */}
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke="#1e293b"
            strokeWidth="8"
          />
          {/* Progress ring */}
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke={completed ? '#22c55e' : '#3b82f6'}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className={completed ? 'progress-ring-success' : 'progress-ring'}
          />
        </svg>

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {completed ? (
            <div className="unlock-bounce">
              <svg
                className="w-12 h-12 text-kodez-success"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"
                />
              </svg>
            </div>
          ) : (
            <span className="text-3xl font-bold tabular-nums text-white tracking-tight">
              {formatTime(displaySeconds)}
            </span>
          )}
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-kodez-muted text-center">
        {completed
          ? 'Your content is ready!'
          : 'Please wait while your content unlocks.'}
      </p>

      {/* Horizontal progress bar */}
      <div className="w-full max-w-xs">
        <div className="h-1.5 bg-kodez-border rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-1000 ease-linear ${
              completed ? 'bg-kodez-success' : 'bg-kodez-primary'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
