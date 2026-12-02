import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getAdminLoginPath } from '@/lib/env';
import AdminShell from '@/components/admin/AdminShell';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Login page is handled separately via the secret path rewrite
  // This layout protects /admin/* routes except we allow login at secret path

  const session = await getSession();
  const loginPath = getAdminLoginPath();

  // We can't easily detect if we're on login page from layout for secret path,
  // so individual pages handle auth. For dashboard/links/ads we require session.
  // Login is at the secret path which is a rewrite to /admin/login.

  return <>{children}</>;
}
