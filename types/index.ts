export interface Admin {
  _id: string;
  username: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Ad {
  _id: string;
  title: string;
  url: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Link {
  _id: string;
  slug: string;
  title: string;
  description?: string;
  contentUrl: string;
  adId: string;
  active: boolean;
  visitCount: number;
  unlockCount: number;
  successfulAccessCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export type UnlockSessionStatus = 'pending' | 'completed' | 'expired' | 'used';

export interface UnlockSession {
  _id: string;
  attemptId: string;
  linkId: string;
  sessionToken: string;
  startedAt: Date;
  expiresAt: Date;
  usedAt?: Date;
  status: UnlockSessionStatus;
  createdAt: Date;
}

export interface PublicLinkData {
  slug: string;
  title: string;
  description?: string;
  active: boolean;
  adUrl: string;
}

export interface DashboardStats {
  totalLinks: number;
  activeLinks: number;
  disabledLinks: number;
  totalVisits: number;
  totalUnlockAttempts: number;
  successfulAccesses: number;
}

export interface SessionPayload {
  adminId: string;
  username: string;
  exp: number;
  iat: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
