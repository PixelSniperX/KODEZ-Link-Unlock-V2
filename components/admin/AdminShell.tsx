'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

interface AdminShellProps {
  children: React.ReactNode;
  username: string;
}

const navItems = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0a1 1 0 01-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 01-1 1h-2z' },
  { href: '/admin/links', label: 'Links', icon: 'M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1' },
  { href: '/admin/ads', label: 'Advertisements', icon: 'M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z' },
];

export default function AdminShell({ children, username }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' });
      router.push('/');
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-kodez-bg flex">
      {/* Sidebar - desktop */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r border-kodez-border bg-kodez-surface">
        <div className="p-6 border-b border-kodez-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-kodez-primary/15 border border-kodez-primary/25 flex items-center justify-center">
              <span className="text-sm font-bold text-kodez-primary">K</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">KODEZ</p>
              <p className="text-xs text-kodez-muted">Admin Panel</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-kodez-primary/15 text-kodez-primary'
                    : 'text-kodez-muted hover:text-white hover:bg-kodez-card'
                }`}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={item.icon} />
                </svg>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-kodez-border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-kodez-muted">Signed in as</p>
              <p className="text-sm font-medium text-white truncate max-w-[120px]">{username}</p>
            </div>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="text-xs text-kodez-muted hover:text-red-400 transition-colors px-2 py-1 rounded"
            >
              {loggingOut ? '...' : 'Logout'}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-kodez-border bg-kodez-surface">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-kodez-primary/15 flex items-center justify-center">
              <span className="text-xs font-bold text-kodez-primary">K</span>
            </div>
            <span className="text-sm font-semibold">KODEZ Admin</span>
          </div>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 text-kodez-muted hover:text-white"
            aria-label="Toggle menu"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </header>

        {/* Mobile nav */}
        {mobileOpen && (
          <nav className="md:hidden border-b border-kodez-border bg-kodez-surface p-4 space-y-1">
            {navItems.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    active
                      ? 'bg-kodez-primary/15 text-kodez-primary'
                      : 'text-kodez-muted hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <button
              onClick={handleLogout}
              className="w-full text-left px-3 py-2.5 text-sm text-red-400"
            >
              Logout ({username})
            </button>
          </nav>
        )}

        {/* Main content */}
        <main className="flex-1 p-4 md:p-8 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
