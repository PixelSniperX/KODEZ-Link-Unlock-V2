import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Admin } from '@/models';
import {
  verifyPassword,
  createSessionToken,
  setSessionCookie,
} from '@/lib/auth';
import { loginSchema } from '@/lib/validation';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { getEnv } from '@/lib/env';
import { jsonError, jsonSuccess } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const env = getEnv();
    const limit = rateLimit(
      `login:${ip}`,
      env.RATE_LIMIT_LOGIN_MAX,
      env.RATE_LIMIT_LOGIN_WINDOW_MS
    );

    if (!limit.success) {
      return jsonError('Too many login attempts. Please try again later.', 429);
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError('Invalid credentials format', 400);
    }

    const { username, password } = parsed.data;

    await connectDB();

    const admin = await Admin.findOne({ username }).lean();
    if (!admin) {
      // Constant-time-ish delay to prevent user enumeration timing
      await verifyPassword(
        '$argon2id$v=19$m=65536,t=3,p=4$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
        password
      );
      return jsonError('Invalid username or password', 401);
    }

    const valid = await verifyPassword(admin.passwordHash, password);
    if (!valid) {
      return jsonError('Invalid username or password', 401);
    }

    const token = await createSessionToken({
      adminId: admin._id.toString(),
      username: admin.username,
    });

    const response = NextResponse.json({
      success: true,
      data: { username: admin.username },
    });

    setSessionCookie(response, token);
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return jsonError('Internal server error', 500);
  }
}
