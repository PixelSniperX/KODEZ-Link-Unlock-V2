'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import AdminShell from '@/components/admin/AdminShell';
import Link from 'next/link';

interface AdOption {
  id: string;
  title: string;
  url: string;
  active: boolean;
}

interface LinkItem {
  id: string;
  slug: string;
  title: string;
  description?: string;
  contentUrl: string;
  publicUrl: string;
  ad: { id: string; title: string; url: string; active: boolean } | null;
  active: boolean;
  visitCount: number;
  unlockCount: number;
  successfulAccessCount: number;
  createdAt: string;
}

export default function LinksPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [ads, setAds] = useState<AdOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<LinkItem | null>(null);
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Form state
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formContentUrl, setFormContentUrl] = useState('');
  const [formAdId, setFormAdId] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'all') params.set('status', statusFilter);

      const [linksRes, adsRes] = await Promise.all([
        fetch(`/api/admin/links?${params}`),
        fetch('/api/admin/ads'),
      ]);

      const linksData = await linksRes.json();
      const adsData = await adsRes.json();

      if (linksData.success) setLinks(linksData.data.links);
      if (adsData.success) setAds(adsData.data);
    } catch {
      setError('Failed to load data');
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
        await loadData();
      } catch {
        setError('Failed to initialize');
      } finally {
        setLoading(false);
      }
    }
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  useEffect(() => {
    if (!loading) {
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setFormTitle('');
    setFormDescription('');
    setFormContentUrl('');
    setFormAdId('');
    setFormActive(true);
    setFormError('');
    setCreatedUrl(null);
    setShowForm(true);
  };

  const openEdit = (link: LinkItem) => {
    setEditing(link);
    setFormTitle(link.title);
    setFormDescription(link.description || '');
    setFormContentUrl(link.contentUrl);
    setFormAdId(link.ad?.id || '');
    setFormActive(link.active);
    setFormError('');
    setCreatedUrl(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');

    if (!formAdId) {
      setFormError('Please select an advertisement');
      setSaving(false);
      return;
    }

    try {
      const url = editing ? `/api/admin/links/${editing.id}` : '/api/admin/links';
      const method = editing ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formTitle,
          description: formDescription || undefined,
          contentUrl: formContentUrl,
          adId: formAdId,
          active: formActive,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || 'Failed to save');
        setSaving(false);
        return;
      }

      if (!editing && data.data?.publicUrl) {
        setCreatedUrl(data.data.publicUrl);
      } else {
        setShowForm(false);
      }
      await loadData();
    } catch {
      setFormError('Network error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this content link permanently?')) return;
    try {
      const res = await fetch(`/api/admin/links/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || 'Failed to delete');
        return;
      }
      await loadData();
    } catch {
      alert('Network error');
    }
  };

  const toggleActive = async (link: LinkItem) => {
    try {
      const res = await fetch(`/api/admin/links/${link.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !link.active }),
      });
      if ((await res.json()).success) await loadData();
    } catch {
      /* ignore */
    }
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-kodez-bg">
        <div className="w-6 h-6 border-2 border-kodez-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const activeAds = ads.filter((a) => a.active);

  return (
    <AdminShell username={username}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Content Links</h1>
            <p className="text-sm text-kodez-muted mt-1">Create and manage unlock links</p>
          </div>
          <button
            onClick={openCreate}
            className="px-4 py-2 rounded-lg bg-kodez-primary hover:bg-kodez-primary-hover text-white text-sm font-medium transition"
          >
            + Create Link
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search links..."
            className="flex-1 px-3 py-2 rounded-lg bg-kodez-card border border-kodez-border text-sm text-white placeholder:text-kodez-muted/50 outline-none focus:border-kodez-primary"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-kodez-card border border-kodez-border text-sm text-white outline-none focus:border-kodez-primary"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-sm text-red-300">
            {error}
          </div>
        )}

        {links.length === 0 ? (
          <div className="bg-kodez-card border border-kodez-border rounded-xl p-12 text-center">
            <p className="text-kodez-muted mb-2">No content links yet.</p>
            {ads.length === 0 ? (
              <p className="text-sm text-amber-400 mb-4">
                You need to create an advertisement first.{' '}
                <Link href="/admin/ads" className="underline hover:text-amber-300">
                  Go to Advertisement Manager
                </Link>
              </p>
            ) : (
              <button
                onClick={openCreate}
                className="mt-4 px-4 py-2 rounded-lg bg-kodez-primary text-white text-sm font-medium"
              >
                Create Your First Link
              </button>
            )}
          </div>
        ) : (
          <div className="bg-kodez-card border border-kodez-border rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-kodez-border text-left text-xs text-kodez-muted uppercase tracking-wider">
                    <th className="px-4 py-3 font-medium">Title</th>
                    <th className="px-4 py-3 font-medium">Public URL</th>
                    <th className="px-4 py-3 font-medium">Ad</th>
                    <th className="px-4 py-3 font-medium">Stats</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {links.map((link) => (
                    <tr key={link.id} className="border-b border-kodez-border/50 hover:bg-kodez-surface/50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{link.title}</p>
                        {link.description && (
                          <p className="text-xs text-kodez-muted truncate max-w-[180px]">{link.description}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <code className="text-xs text-kodez-accent bg-kodez-surface px-2 py-1 rounded max-w-[160px] truncate">
                            /{link.slug}
                          </code>
                          <button
                            onClick={() => copyUrl(link.publicUrl)}
                            className="text-xs text-kodez-muted hover:text-white"
                            title="Copy URL"
                          >
                            📋
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-kodez-muted text-xs">
                        {link.ad?.title || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-kodez-muted">
                        <span title="Visits">{link.visitCount}v</span>
                        {' · '}
                        <span title="Unlocks">{link.unlockCount}u</span>
                        {' · '}
                        <span title="Accesses">{link.successfulAccessCount}a</span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleActive(link)}
                          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                            link.active
                              ? 'bg-green-500/15 text-green-400'
                              : 'bg-kodez-muted/15 text-kodez-muted'
                          }`}
                        >
                          {link.active ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          onClick={() => openEdit(link)}
                          className="text-kodez-accent hover:text-kodez-primary text-xs font-medium"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(link.id)}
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

        {/* Create/Edit Modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
            <div className="w-full max-w-lg bg-kodez-card border border-kodez-border rounded-2xl p-6 shadow-2xl my-8">
              {createdUrl ? (
                <div className="text-center space-y-4">
                  <div className="w-12 h-12 mx-auto rounded-full bg-green-500/15 flex items-center justify-center">
                    <svg className="w-6 h-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h2 className="text-lg font-semibold text-white">Link Created!</h2>
                  <p className="text-sm text-kodez-muted">Share this public URL with your audience:</p>
                  <div className="flex items-center gap-2 bg-kodez-surface border border-kodez-border rounded-lg p-3">
                    <code className="flex-1 text-sm text-kodez-accent break-all">{createdUrl}</code>
                    <button
                      onClick={() => copyUrl(createdUrl)}
                      className="px-3 py-1.5 rounded-lg bg-kodez-primary text-white text-xs font-medium whitespace-nowrap"
                    >
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      setShowForm(false);
                      setCreatedUrl(null);
                    }}
                    className="w-full py-2.5 rounded-lg border border-kodez-border text-sm text-kodez-muted hover:text-white"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <>
                  <h2 className="text-lg font-semibold text-white mb-4">
                    {editing ? 'Edit Content Link' : 'Create Content Link'}
                  </h2>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {formError && (
                      <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-sm text-red-300">
                        {formError}
                      </div>
                    )}

                    {ads.length === 0 && (
                      <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-sm text-amber-300">
                        No advertisements found.{' '}
                        <Link href="/admin/ads" className="underline">
                          Create one first
                        </Link>
                        .
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-kodez-muted mb-1.5">Title *</label>
                      <input
                        type="text"
                        value={formTitle}
                        onChange={(e) => setFormTitle(e.target.value)}
                        required
                        maxLength={200}
                        className="w-full px-3 py-2.5 rounded-lg bg-kodez-surface border border-kodez-border text-white text-sm outline-none focus:border-kodez-primary"
                        placeholder="Content title"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-kodez-muted mb-1.5">Description</label>
                      <textarea
                        value={formDescription}
                        onChange={(e) => setFormDescription(e.target.value)}
                        maxLength={1000}
                        rows={2}
                        className="w-full px-3 py-2.5 rounded-lg bg-kodez-surface border border-kodez-border text-white text-sm outline-none focus:border-kodez-primary resize-none"
                        placeholder="Optional description"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-kodez-muted mb-1.5">
                        Destination Content URL *
                      </label>
                      <input
                        type="url"
                        value={formContentUrl}
                        onChange={(e) => setFormContentUrl(e.target.value)}
                        required
                        className="w-full px-3 py-2.5 rounded-lg bg-kodez-surface border border-kodez-border text-white text-sm outline-none focus:border-kodez-primary"
                        placeholder="https://example.com/content"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-kodez-muted mb-1.5">
                        Advertisement *
                      </label>
                      <select
                        value={formAdId}
                        onChange={(e) => setFormAdId(e.target.value)}
                        required
                        className="w-full px-3 py-2.5 rounded-lg bg-kodez-surface border border-kodez-border text-white text-sm outline-none focus:border-kodez-primary"
                      >
                        <option value="">Select an advertisement...</option>
                        {activeAds.map((ad) => (
                          <option key={ad.id} value={ad.id}>
                            {ad.title}
                          </option>
                        ))}
                      </select>
                      {activeAds.length === 0 && ads.length > 0 && (
                        <p className="text-xs text-amber-400 mt-1">
                          No active advertisements. Activate one in the Ad Manager.
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="linkActive"
                        checked={formActive}
                        onChange={(e) => setFormActive(e.target.checked)}
                        className="rounded border-kodez-border"
                      />
                      <label htmlFor="linkActive" className="text-sm text-kodez-muted">
                        Active
                      </label>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="submit"
                        disabled={saving || activeAds.length === 0}
                        className="flex-1 py-2.5 rounded-lg bg-kodez-primary hover:bg-kodez-primary-hover text-white text-sm font-semibold disabled:opacity-50"
                      >
                        {saving ? 'Saving...' : editing ? 'Update Link' : 'Create Link'}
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
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
