import { z } from 'zod';

const DANGEROUS_SCHEMES = /^(javascript|data|vbscript|file|about|blob):/i;

export function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (DANGEROUS_SCHEMES.test(parsed.protocol)) {
      return false;
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export const safeUrlSchema = z
  .string()
  .min(1, 'URL is required')
  .max(2048, 'URL is too long')
  .refine(isSafeUrl, {
    message: 'Invalid or unsafe URL. Only http and https URLs are allowed.',
  });

export const loginSchema = z.object({
  username: z.string().min(3).max(64),
  password: z.string().min(8).max(128),
});

export const createAdSchema = z.object({
  title: z.string().min(1).max(200),
  url: safeUrlSchema,
  active: z.boolean().optional().default(true),
});

export const updateAdSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  url: safeUrlSchema.optional(),
  active: z.boolean().optional(),
});

export const createLinkSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  contentUrl: safeUrlSchema,
  adId: z.string().min(1, 'Advertisement is required'),
  active: z.boolean().optional().default(true),
});

export const updateLinkSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional().nullable(),
  contentUrl: safeUrlSchema.optional(),
  adId: z.string().min(1).optional(),
  active: z.boolean().optional(),
});

export const slugSchema = z
  .string()
  .min(6)
  .max(32)
  .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid slug format');
