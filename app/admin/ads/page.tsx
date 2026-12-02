'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import AdminShell from '@/components/admin/AdminShell';

interface AdItem {
  id: string;
  title: string;
  url: string;
  active: boolean;
  createdAt: string;
}

export default function AdsPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [ads, setAds] = useState<AdItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<AdItem | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadAds = async () => {
    try {
      const res = await fetch('/api/admin/ads');
      const data = await res.json();
      if (data.success) {
        setAds(data.data);
      } else {
        setError(data.error || 'Failed to load ads');
      }
    } catch {
      setError('Failed to load advertisements');
    }
  };

  useEffect(() => {
    async function init() {
      try {
        const sessionRes = await fetch('/api/admin/auth/session');
        const sessionData = await sessionRes.json();
        if (!sessionData.authenticated) {
          router.replace('/');
          return;
        }
        setUsername(sessionData.data.username);
        await loadAds();
      } catch {
        setError('Failed to initialize');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [router]);

  const openCreate = () => {
    setEditing(null);
    setFormTitle('');
    setFormUrl('');
    setFormActive(true);
    setFormError('');
    setShowForm(true);
  };

  const openEdit = (ad: AdItem) => {
    setEditing(ad);
    setFormTitle(ad.title);
    setFormUrl(ad.url);
    setFormActive(ad.active);
    setFormError('');
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');

    try {
      const url = editing ? `/api/admin/ads/${editing.id}` : '/api/admin/ads';
      const method = editing ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formTitle,
          url: formUrl,
          active: formActive,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || 'Failed to save');
        setSaving(false);
        return;
      }

      setShowForm(false);
      await loadAds();
    } catch {
      setFormError('Network error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this advertisement? This cannot be undone.')) return;

    try {
      const res = await fetch(`/api/admin/ads/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || 'Failed to delete');
        return;
      }
      await loadAds();
    } catch {
      alert('Network error');
    }
  };

  const toggleActive = async (ad: AdItem) => {
    try {
      const res = await fetch(`/api/admin/ads/${ad.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !ad.active }),
      });
      const data = await res.json();
      if (data.success) await loadAds();
    } catch {
      /* ignore */
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-kodez-bg">
        <div className="w-6 h-6 border-2 border-kodez-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <AdminShell username={username}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Advertisements</h1>
            <p className="text-sm text-kodez-muted mt-1">
              Manage saved advertisement URLs for content links
            </p>
          </div>
          <button
            onClick={openCreate}
            className="px-4 py-2 rounded-lg bg-kodez-primary hover:bg-kodez-primary-hover text-white text-sm font-medium transition"
          >
            + Add Advertisement
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-sm text-red-300">
            {error}
          </div>
        )}

        {ads.length === 0 ? (
          <div className="bg-kodez-card border border-kodez-border rounded-xl p-12 text-center">
            <p className="text-kodez-muted mb-4">No advertisements saved yet.</p>
            <p className="text-sm text-kodez-muted/70 mb-6">
              Create at least one advertisement before creating content links.
            </p>
            <button
              onClick={openCreate}
              className="px-4 py-2 rounded-lg bg-kodez-primary text-white text-sm font-medium"
            >
              Add Your First Ad
            </button>
          </div>
        ) : (
          <div className="bg-kodez-card border border-kodez-border rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-kodez-border text-left text-xs text-kodez-muted uppercase tracking-wider">
                    <th className="px-4 py-3 font-medium">Title</th>
                    <th className="px-4 py-3 font-medium">URL</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {ads.map((ad) => (
                    <tr key={ad.id} className="border-b border-kodez-border/50 hover:bg-kodez-surface/50">
                      <td className="px-4 py-3 font-medium text-white">{ad.title}</td>
                      <td className="px-4 py-3 text-kodez-muted max-w-xs truncate">
                        <a href={ad.url} target="_blank" rel="noopener noreferrer" className="hover:text-kodez-accent">
                          {ad.url}
                        </a>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleActive(ad)}
                          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                            ad.active
                              ? 'bg-green-500/15 text-green-400'
                              : 'bg-kodez-muted/15 text-kodez-muted'
                          }`}
                        >
                          {ad.active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          onClick={() => openEdit(ad)}
                          className="text-kodez-accent hover:text-kodez-primary text-xs font-medium"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(ad.id)}
                          className="text-red-400 hover:text-red-300 text-xs font-medium"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal form */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
            <div className="w-full max-w-md bg-kodez-card border border-kodez-border rounded-2xl p-6 shadow-2xl">
              <h2 className="text-lg font-semibold text-white mb-4">
                {editing ? 'Edit Advertisement' : 'Add Advertisement'}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                {formError && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-sm text-red-300">
                    {formError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-kodez-muted mb-1.5">Title / Label</label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    required
                    maxLength={200}
                    className="w-full px-3 py-2.5 rounded-lg bg-kodez-surface border border-kodez-border text-white text-sm outline-none focus:border-kodez-primary"
                    placeholder="e.g. Main Offer Page"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-kodez-muted mb-1.5">Advertisement URL</label>
                  <input
                    type="url"
                    value={formUrl}
                    onChange={(e) => setFormUrl(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 rounded-lg bg-kodez-surface border border-kodez-border text-white text-sm outline-none focus:border-kodez-primary"
                    placeholder="https://example.com/ad"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="adActive"
                    checked={formActive}
                    onChange={(e) => setFormActive(e.target.checked)}
                    className="rounded border-kodez-border"
                  />
                  <label htmlFor="adActive" className="text-sm text-kodez-muted">Active</label>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-2.5 rounded-lg bg-kodez-primary hover:bg-kodez-primary-hover text-white text-sm font-semibold disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2.5 rounded-lg border border-kodez-border text-sm text-kodez-muted hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
