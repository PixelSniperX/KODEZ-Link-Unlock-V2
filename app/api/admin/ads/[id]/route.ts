import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/db';
import { requireAdmin, AuthError } from '@/lib/auth';
import { Ad, Link } from '@/models';
import { updateAdSchema } from '@/lib/validation';
import { jsonError, jsonSuccess } from '@/lib/utils';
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
      return jsonError('Invalid advertisement ID', 400);
    }

    const body = await request.json();
    const parsed = updateAdSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(parsed.error.errors[0]?.message || 'Invalid input', 400);
    }

    const ad = await Ad.findByIdAndUpdate(
      id,
      { $set: parsed.data },
      { new: true, runValidators: true }
    ).lean();

    if (!ad) {
      return jsonError('Advertisement not found', 404);
    }

    return jsonSuccess({
      id: ad._id.toString(),
      title: ad.title,
      url: ad.url,
      active: ad.active,
      createdAt: ad.createdAt,
      updatedAt: ad.updatedAt,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError('Unauthorized', 401);
    }
    console.error('Update ad error:', error);
    return jsonError('Internal server error', 500);
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonError('Invalid advertisement ID', 400);
    }

    // Check if any links use this ad
    const linkCount = await Link.countDocuments({ adId: id });
    if (linkCount > 0) {
      return jsonError(
        `Cannot delete: ${linkCount} content link(s) are using this advertisement. Reassign or delete those links first.`,
        409
      );
    }

    const ad = await Ad.findByIdAndDelete(id);
    if (!ad) {
      return jsonError('Advertisement not found', 404);
    }

    return jsonSuccess({ message: 'Advertisement deleted' });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError('Unauthorized', 401);
    }
    console.error('Delete ad error:', error);
    return jsonError('Internal server error', 500);
  }
}
