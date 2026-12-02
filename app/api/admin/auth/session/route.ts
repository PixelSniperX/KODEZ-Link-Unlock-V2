import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, authenticated: false }, { status: 401 });
    }

    return NextResponse.json({
      success: true,
      authenticated: true,
      data: {
        username: session.username,
        adminId: session.adminId,
      },
    });
  } catch {
    return NextResponse.json({ success: false, authenticated: false }, { status: 401 });
  }
}
