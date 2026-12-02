import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAdmin, AuthError } from '@/lib/auth';
import { Link, Ad } from '@/models';
import { createLinkSchema } from '@/lib/validation';
import { createUniqueSlug, jsonError, jsonSuccess } from '@/lib/utils';
import { getAppUrl } from '@/lib/env';
import mongoose from 'mongoose';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status'); // active | inactive | all
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));

    const filter: Record<string, unknown> = {};

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { slug: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    if (status === 'active') filter.active = true;
    if (status === 'inactive') filter.active = false;

    const [links, total] = await Promise.all([
      Link.find(filter)
        .populate('adId', 'title url active')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Link.countDocuments(filter),
    ]);

    const appUrl = getAppUrl();

    return jsonSuccess({
      links: links.map((link) => {
        const ad = link.adId as unknown as { _id: mongoose.Types.ObjectId; title: string; url: string; active: boolean } | null;
        return {
          id: link._id.toString(),
          slug: link.slug,
          title: link.title,
          description: link.description,
          contentUrl: link.contentUrl,
          publicUrl: `${appUrl}/${link.slug}`,
          ad: ad
            ? {
                id: ad._id.toString(),
                title: ad.title,
                url: ad.url,
                active: ad.active,
              }
            : null,
          active: link.active,
          visitCount: link.visitCount,
          unlockCount: link.unlockCount,
          successfulAccessCount: link.successfulAccessCount,
          createdAt: link.createdAt,
          updatedAt: link.updatedAt,
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError('Unauthorized', 401);
    }
    console.error('Get links error:', error);
    return jsonError('Internal server error', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    await connectDB();

    const body = await request.json();
    const parsed = createLinkSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(parsed.error.errors[0]?.message || 'Invalid input', 400);
    }

    const { title, description, contentUrl, adId, active } = parsed.data;

    if (!mongoose.Types.ObjectId.isValid(adId)) {
      return jsonError('Invalid advertisement ID', 400);
    }

    const ad = await Ad.findById(adId);
    if (!ad) {
      return jsonError('Advertisement not found. Please create one first.', 404);
    }

    // Generate unique slug with retry
    let slug = createUniqueSlug();
    let attempts = 0;
    while (attempts < 5) {
      const existing = await Link.findOne({ slug }).lean();
      if (!existing) break;
      slug = createUniqueSlug();
      attempts++;
    }

    const link = await Link.create({
      slug,
      title,
      description: description || '',
      contentUrl,
      adId,
      active: active ?? true,
    });

    const appUrl = getAppUrl();

    return jsonSuccess(
      {
        id: link._id.toString(),
        slug: link.slug,
        title: link.title,
        description: link.description,
        contentUrl: link.contentUrl,
        publicUrl: `${appUrl}/${link.slug}`,
        adId: link.adId.toString(),
        active: link.active,
        visitCount: 0,
        unlockCount: 0,
        successfulAccessCount: 0,
        createdAt: link.createdAt,
        updatedAt: link.updatedAt,
      },
      201
    );
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError('Unauthorized', 401);
    }
    console.error('Create link error:', error);
    return jsonError('Internal server error', 500);
  }
}
