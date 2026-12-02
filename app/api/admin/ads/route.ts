import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAdmin, AuthError } from '@/lib/auth';
import { Ad } from '@/models';
import { createAdSchema } from '@/lib/validation';
import { jsonError, jsonSuccess } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdmin();
    await connectDB();

    const ads = await Ad.find().sort({ createdAt: -1 }).lean();

    return jsonSuccess(
      ads.map((ad) => ({
        id: ad._id.toString(),
        title: ad.title,
        url: ad.url,
        active: ad.active,
        createdAt: ad.createdAt,
        updatedAt: ad.updatedAt,
      }))
    );
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError('Unauthorized', 401);
    }
    console.error('Get ads error:', error);
    return jsonError('Internal server error', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    await connectDB();

    const body = await request.json();
    const parsed = createAdSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(parsed.error.errors[0]?.message || 'Invalid input', 400);
    }

    const ad = await Ad.create({
      title: parsed.data.title,
      url: parsed.data.url,
      active: parsed.data.active ?? true,
    });

    return jsonSuccess(
      {
        id: ad._id.toString(),
        title: ad.title,
        url: ad.url,
        active: ad.active,
        createdAt: ad.createdAt,
        updatedAt: ad.updatedAt,
      },
      201
    );
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError('Unauthorized', 401);
    }
    console.error('Create ad error:', error);
    return jsonError('Internal server error', 500);
  }
}
