import { notFound } from 'next/navigation';
import UnlockPage from '@/components/public/UnlockPage';
import { connectDB } from '@/lib/db';
import { Link, Ad } from '@/models';
import { getUnlockDuration } from '@/lib/env';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getLinkData(slug: string) {
  try {
    await connectDB();

    const link = await Link.findOne({ slug, active: true })
      .populate('adId', 'url active')
      .lean();

    if (!link) return null;

    const ad = link.adId as unknown as { url: string; active: boolean } | null;
    if (!ad || !ad.active) return null;

    // Increment visit (best effort)
    Link.updateOne({ _id: link._id }, { $inc: { visitCount: 1 } }).exec().catch(() => {});

    return {
      slug: link.slug,
      title: link.title,
      description: link.description || '',
      adUrl: ad.url,
    };
  } catch {
    return null;
  }
}

export default async function PublicLinkPage({ params }: PageProps) {
  const { slug } = await params;

  // Basic slug validation
  if (!slug || slug.length < 6 || slug.length > 32 || !/^[a-zA-Z0-9_-]+$/.test(slug)) {
    notFound();
  }

  const data = await getLinkData(slug);
  if (!data) {
    notFound();
  }

  const duration = getUnlockDuration();

  return (
    <UnlockPage
      slug={data.slug}
      title={data.title}
      description={data.description}
      adUrl={data.adUrl}
      duration={duration}
    />
  );
}
