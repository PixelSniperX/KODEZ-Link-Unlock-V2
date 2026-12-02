import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAdmin, AuthError } from '@/lib/auth';
import { Link, Ad, UnlockSession } from '@/models';
import { updateLinkSchema } from '@/lib/validation';
import { jsonError, jsonSuccess } from '@/lib/utils';
import { getAppUrl } from '@/lib/env';
import mongoose from 'mongoose';

export const dynamic = 'force-dynamic';

interface Params {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonError('Invalid link ID', 400);
    }

    const body = await request.json();
    const parsed = updateLinkSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(parsed.error.errors[0]?.message || 'Invalid input', 400);
    }

    const updateData: Record<string, unknown> = { ...parsed.data };

    if (parsed.data.adId) {
      if (!mongoose.Types.ObjectId.isValid(parsed.data.adId)) {
        return jsonError('Invalid advertisement ID', 400);
      }
      const ad = await Ad.findById(parsed.data.adId);
      if (!ad) {
        return jsonError('Advertisement not found', 404);
      }
    }

    if (parsed.data.description === null) {
      updateData.description = '';
    }

    const link = await Link.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate('adId', 'title url active')
      .lean();

    if (!link) {
      return jsonError('Link not found', 404);
    }

    const appUrl = getAppUrl();
    const ad = link.adId as unknown as {
      _id: mongoose.Types.ObjectId;
      title: string;
      url: string;
      active: boolean;
    } | null;

    return jsonSuccess({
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
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError('Unauthorized', 401);
    }
    console.error('Update link error:', error);
    return jsonError('Internal server error', 500);
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonError('Invalid link ID', 400);
    }

    const link = await Link.findByIdAndDelete(id);
    if (!link) {
      return jsonError('Link not found', 404);
    }

    // Clean up related unlock sessions
    await UnlockSession.deleteMany({ linkId: id });

    return jsonSuccess({ message: 'Link deleted' });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError('Unauthorized', 401);
    }
    console.error('Delete link error:', error);
    return jsonError('Internal server error', 500);
  }
}
