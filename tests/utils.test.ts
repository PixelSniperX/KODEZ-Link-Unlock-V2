import { createUniqueSlug, createAttemptId, formatTime } from '../lib/utils';

describe('createUniqueSlug', () => {
  test('generates 12-character alphanumeric slug', () => {
    const slug = createUniqueSlug();
    expect(slug).toHaveLength(12);
    expect(slug).toMatch(/^[0-9A-Za-z]+$/);
  });

  test('generates unique values', () => {
    const set = new Set(Array.from({ length: 100 }, () => createUniqueSlug()));
    expect(set.size).toBe(100);
  });
});

describe('createAttemptId', () => {
  test('generates 24-character id', () => {
    const id = createAttemptId();
    expect(id).toHaveLength(24);
  });
});

describe('formatTime', () => {
  test('formats seconds correctly', () => {
    expect(formatTime(30)).toBe('00:30');
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(90)).toBe('01:30');
    expect(formatTime(5)).toBe('00:05');
  });
});
