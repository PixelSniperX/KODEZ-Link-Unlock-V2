import { isSafeUrl, safeUrlSchema, slugSchema, loginSchema, createLinkSchema } from '../lib/validation';

describe('URL safety validation', () => {
  test('allows valid https URLs', () => {
    expect(isSafeUrl('https://example.com')).toBe(true);
    expect(isSafeUrl('https://example.com/path?q=1')).toBe(true);
  });

  test('allows valid http URLs', () => {
    expect(isSafeUrl('http://example.com')).toBe(true);
  });

  test('rejects javascript: scheme', () => {
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
  });

  test('rejects data: scheme', () => {
    expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
  });

  test('rejects file: scheme', () => {
    expect(isSafeUrl('file:///etc/passwd')).toBe(false);
  });

  test('rejects invalid URLs', () => {
    expect(isSafeUrl('not-a-url')).toBe(false);
    expect(isSafeUrl('')).toBe(false);
  });

  test('safeUrlSchema rejects dangerous URLs', () => {
    expect(safeUrlSchema.safeParse('javascript:void(0)').success).toBe(false);
    expect(safeUrlSchema.safeParse('https://safe.com').success).toBe(true);
  });
});

describe('Slug validation', () => {
  test('accepts valid slugs', () => {
    expect(slugSchema.safeParse('AbC123xyz').success).toBe(true);
    expect(slugSchema.safeParse('abc_def-123').success).toBe(true);
  });

  test('rejects short slugs', () => {
    expect(slugSchema.safeParse('abc').success).toBe(false);
  });

  test('rejects special characters', () => {
    expect(slugSchema.safeParse('abc@def').success).toBe(false);
    expect(slugSchema.safeParse('../admin').success).toBe(false);
  });
});

describe('Login schema', () => {
  test('accepts valid credentials', () => {
    expect(
      loginSchema.safeParse({ username: 'admin', password: 'password123' }).success
    ).toBe(true);
  });

  test('rejects short password', () => {
    expect(
      loginSchema.safeParse({ username: 'admin', password: 'short' }).success
    ).toBe(false);
  });
});

describe('Create link schema', () => {
  test('requires adId and valid contentUrl', () => {
    const result = createLinkSchema.safeParse({
      title: 'Test',
      contentUrl: 'https://example.com/video',
      adId: '507f1f77bcf86cd799439011',
    });
    expect(result.success).toBe(true);
  });

  test('rejects missing adId', () => {
    const result = createLinkSchema.safeParse({
      title: 'Test',
      contentUrl: 'https://example.com',
    });
    expect(result.success).toBe(false);
  });

  test('rejects unsafe contentUrl', () => {
    const result = createLinkSchema.safeParse({
      title: 'Test',
      contentUrl: 'javascript:alert(1)',
      adId: '507f1f77bcf86cd799439011',
    });
    expect(result.success).toBe(false);
  });
});
