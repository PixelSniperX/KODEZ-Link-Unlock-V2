import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type UnlockStatus = 'pending' | 'completed' | 'expired' | 'used';

export interface IUnlockSession extends Document {
  attemptId: string;
  linkId: Types.ObjectId;
  sessionToken: string;
  startedAt: Date;
  expiresAt: Date;
  usedAt?: Date;
  status: UnlockStatus;
  createdAt: Date;
}

const UnlockSessionSchema = new Schema<IUnlockSession>(
  {
    attemptId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    linkId: {
      type: Schema.Types.ObjectId,
      ref: 'Link',
      required: true,
      index: true,
    },
    sessionToken: {
      type: String,
      required: true,
      index: true,
    },
    startedAt: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    usedAt: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'expired', 'used'],
      default: 'pending',
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'unlock_sessions',
  }
);

// TTL index - automatically remove sessions 24 hours after expiry
UnlockSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 });

export const UnlockSession: Model<IUnlockSession> =
  mongoose.models.UnlockSession ||
  mongoose.model<IUnlockSession>('UnlockSession', UnlockSessionSchema);
