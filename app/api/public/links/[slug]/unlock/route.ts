import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Link, Ad, UnlockSession } from '@/models';
import { slugSchema } from '@/lib/validation';
import { createAttemptId, createSessionToken, jsonError, jsonSuccess } from '@/lib/utils';
import { getUnlockDuration } from '@/lib/env';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { getEnv } from '@/lib/env';

export const dynamic = 'force-dynamic';

interface Params {
  params: Promise<{ slug: string }>;
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const ip = getClientIp(request);
    const env = getEnv();
    const limit = rateLimit(
      `unlock:${ip}`,
      env.RATE_LIMIT_UNLOCK_MAX,
      env.RATE_LIMIT_UNLOCK_WINDOW_MS
    );

    if (!limit.success) {
      return jsonError('Too many unlock attempts. Please wait a moment.', 429);
    }

    const { slug } = await params;
    const parsed = slugSchema.safeParse(slug);
    if (!parsed.success) {
      return jsonError('Invalid link', 404);
    }

    await connectDB();

    const link = await Link.findOne({ slug: parsed.data, active: true })
      .populate('adId', 'url active')
      .lean();

    if (!link) {
      return jsonError('Link not found or inactive', 404);
    }

    const ad = link.adId as unknown as { url: string; active: boolean } | null;
    if (!ad || !ad.active) {
      return jsonError('This link is temporarily unavailable', 503);
    }

    const now = new Date();
    const duration = getUnlockDuration();
    // Session expires after duration + 5 minute grace window
    const expiresAt = new Date(now.getTime() + (duration + 300) * 1000);

    const attemptId = createAttemptId();
    const sessionToken = createSessionToken();

    await UnlockSession.create({
      attemptId,
      linkId: link._id,
      sessionToken,
      startedAt: now,
      expiresAt,
      status: 'pending',
    });

    // Increment unlock count
    Link.updateOne({ _id: link._id }, { $inc: { unlockCount: 1 } }).exec().catch(() => {});

    const response = NextResponse.json({
      success: true,
      data: {
        attemptId,
        duration,
        startedAt: now.toISOString(),
        adUrl: ad.url,
      },
    });

    // Set httpOnly cookie for the unlock session (not the destination)
    const isProd = env.NODE_ENV === 'production';
    response.cookies.set('kodez_unlock_token', sessionToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: duration + 300,
    });

    return response;
  } catch (error) {
    console.error('Unlock error:', error);
    return jsonError('Internal server error', 500);
  }
}
