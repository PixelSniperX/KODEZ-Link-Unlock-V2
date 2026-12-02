import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAdmin, AuthError } from '@/lib/auth';
import { Link, UnlockSession } from '@/models';
import { jsonError } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdmin();
    await connectDB();

    const [
      totalLinks,
      activeLinks,
      totalVisitsAgg,
      totalUnlocksAgg,
      totalAccessesAgg,
      totalUnlockAttempts,
    ] = await Promise.all([
      Link.countDocuments(),
      Link.countDocuments({ active: true }),
      Link.aggregate([{ $group: { _id: null, total: { $sum: '$visitCount' } } }]),
      Link.aggregate([{ $group: { _id: null, total: { $sum: '$unlockCount' } } }]),
      Link.aggregate([
        { $group: { _id: null, total: { $sum: '$successfulAccessCount' } } },
      ]),
      UnlockSession.countDocuments(),
    ]);

    const stats = {
      totalLinks,
      activeLinks,
      disabledLinks: totalLinks - activeLinks,
      totalVisits: totalVisitsAgg[0]?.total ?? 0,
      totalUnlockAttempts: totalUnlockAttempts,
      successfulAccesses: totalAccessesAgg[0]?.total ?? 0,
      totalUnlockClicks: totalUnlocksAgg[0]?.total ?? 0,
    };

    return NextResponse.json({ success: true, data: stats });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError('Unauthorized', 401);
    }
    console.error('Dashboard error:', error);
    return jsonError('Internal server error', 500);
  }
}
