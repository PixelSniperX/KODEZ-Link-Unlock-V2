import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { customAlphabet } from 'nanoid';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const slugAlphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const generateSlug = customAlphabet(slugAlphabet, 12);

export function createUniqueSlug(): string {
  return generateSlug();
}

const attemptAlphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const generateAttemptId = customAlphabet(attemptAlphabet, 24);

export function createAttemptId(): string {
  return generateAttemptId();
}

const sessionTokenAlphabet =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const generateSessionToken = customAlphabet(sessionTokenAlphabet, 32);

export function createSessionToken(): string {
  return generateSessionToken();
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function jsonError(message: string, status: number = 400) {
  return Response.json({ success: false, error: message }, { status });
}

export function jsonSuccess<T>(data: T, status: number = 200) {
  return Response.json({ success: true, data }, { status });
}
