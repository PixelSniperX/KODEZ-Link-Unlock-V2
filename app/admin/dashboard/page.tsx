'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminShell from '@/components/admin/AdminShell';
import Link from 'next/link';

interface Stats {
  totalLinks: number;
  activeLinks: number;
  disabledLinks: number;
  totalVisits: number;
  totalUnlockAttempts: number;
  successfulAccesses: number;
  totalUnlockClicks: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const sessionRes = await fetch('/api/admin/auth/session');
        const sessionData = await sessionRes.json();
        if (!sessionData.authenticated) {
          router.replace('/');
          return;
        }
        setUsername(sessionData.data.username);

        const statsRes = await fetch('/api/admin/dashboard');
        const statsData = await statsRes.json();
        if (statsData.success) {
          setStats(statsData.data);
        } else {
          setError(statsData.error || 'Failed to load stats');
        }
      } catch {
        setError('Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-kodez-bg">
        <div className="w-6 h-6 border-2 border-kodez-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const cards = stats
    ? [
        { label: 'Total Links', value: stats.totalLinks, color: 'text-kodez-primary' },
        { label: 'Active Links', value: stats.activeLinks, color: 'text-kodez-success' },
        { label: 'Disabled Links', value: stats.disabledLinks, color: 'text-kodez-muted' },
        { label: 'Total Visits', value: stats.totalVisits, color: 'text-kodez-accent' },
        { label: 'Unlock Clicks', value: stats.totalUnlockClicks, color: 'text-amber-400' },
        { label: 'Successful Accesses', value: stats.successfulAccesses, color: 'text-emerald-400' },
      ]
    : [];

  return (
    <AdminShell username={username}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Dashboard</h1>
            <p className="text-sm text-kodez-muted mt-1">Overview of your content links</p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/admin/links"
              className="px-4 py-2 rounded-lg bg-kodez-primary hover:bg-kodez-primary-hover text-white text-sm font-medium transition"
            >
              Manage Links
            </Link>
            <Link
              href="/admin/ads"
              className="px-4 py-2 rounded-lg bg-kodez-card border border-kodez-border hover:border-kodez-primary/50 text-sm font-medium transition"
            >
              Advertisements
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((card) => (
            <div
              key={card.label}
              className="bg-kodez-card border border-kodez-border rounded-xl p-5"
            >
              <p className="text-xs font-medium text-kodez-muted uppercase tracking-wider">
                {card.label}
              </p>
              <p className={`text-2xl font-bold mt-2 ${card.color}`}>
                {card.value.toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
