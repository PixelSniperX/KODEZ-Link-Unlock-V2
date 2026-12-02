import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Link, UnlockSession } from '@/models';
import { slugSchema } from '@/lib/validation';
import { jsonError } from '@/lib/utils';
import { getUnlockDuration, getEnv } from '@/lib/env';
import { rateLimit, getClientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

interface Params {
  params: Promise<{ slug: string }>;
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const ip = getClientIp(request);
    const env = getEnv();
    const limit = rateLimit(
      `access:${ip}`,
      env.RATE_LIMIT_UNLOCK_MAX,
      env.RATE_LIMIT_UNLOCK_WINDOW_MS
    );

    if (!limit.success) {
      return jsonError('Too many requests. Please wait.', 429);
    }

    const { slug } = await params;
    const parsed = slugSchema.safeParse(slug);
    if (!parsed.success) {
      return jsonError('Invalid link', 404);
    }

    let body: { attemptId?: string } = {};
    try {
      body = await request.json();
    } catch {
      return jsonError('Invalid request body', 400);
    }

    const attemptId = body.attemptId;
    if (!attemptId || typeof attemptId !== 'string') {
      return jsonError('Missing unlock attempt', 400);
    }

    const sessionToken = request.cookies.get('kodez_unlock_token')?.value;
    if (!sessionToken) {
      return jsonError('Unlock session not found. Please start the unlock process again.', 401);
    }

    await connectDB();

    const link = await Link.findOne({ slug: parsed.data, active: true }).lean();
    if (!link) {
      return jsonError('Link not found or inactive', 404);
    }

    const session = await UnlockSession.findOne({
      attemptId,
      sessionToken,
      linkId: link._id,
    });

    if (!session) {
      return jsonError('Invalid unlock attempt. Please start again.', 401);
    }

    if (session.status === 'used') {
      return jsonError('This unlock attempt has already been used. Please start again.', 403);
    }

    if (session.status === 'expired') {
      return jsonError('Unlock attempt expired. Please start again.', 403);
    }

    const now = new Date();

    if (now > session.expiresAt) {
      session.status = 'expired';
      await session.save();
      return jsonError('Unlock attempt expired. Please start again.', 403);
    }

    // Server-side elapsed time verification
    const duration = getUnlockDuration();
    const elapsedMs = now.getTime() - session.startedAt.getTime();
    const requiredMs = duration * 1000;

    if (elapsedMs < requiredMs) {
      const remaining = Math.ceil((requiredMs - elapsedMs) / 1000);
      return jsonError(
        `Please wait ${remaining} more second${remaining !== 1 ? 's' : ''} before accessing content.`,
        403
      );
    }

    // Mark as used
    session.status = 'used';
    session.usedAt = now;
    await session.save();

    // Increment successful access count
    await Link.updateOne(
      { _id: link._id },
      { $inc: { successfulAccessCount: 1 } }
    );

    // Return the destination URL (only after full validation)
    const response = NextResponse.json({
      success: true,
      data: {
        contentUrl: link.contentUrl,
      },
    });

    // Clear the unlock cookie
    response.cookies.set('kodez_unlock_token', '', {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });

    return response;
  } catch (error) {
    console.error('Access error:', error);
    return jsonError('Internal server error', 500);
  }
}
