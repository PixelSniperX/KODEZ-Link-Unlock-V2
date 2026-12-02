import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/db';
import { Link, Ad } from '@/models';
import { slugSchema } from '@/lib/validation';
import { jsonError, jsonSuccess } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface Params {
  params: Promise<{ slug: string }>;
}

export async function GET(request: NextRequest, { params }: Params) {
  try {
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

    // Increment visit count (fire and forget)
    Link.updateOne({ _id: link._id }, { $inc: { visitCount: 1 } }).exec().catch(() => {});

    // NEVER expose contentUrl to the public
    return jsonSuccess({
      slug: link.slug,
      title: link.title,
      description: link.description || '',
      active: link.active,
      adUrl: ad.url,
    });
  } catch (error) {
    console.error('Get public link error:', error);
    return jsonError('Internal server error', 500);
  }
}
