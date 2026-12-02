import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface ILink extends Document {
  slug: string;
  title: string;
  description?: string;
  contentUrl: string;
  adId: Types.ObjectId;
  active: boolean;
  visitCount: number;
  unlockCount: number;
  successfulAccessCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const LinkSchema = new Schema<ILink>(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      index: true,
      minlength: 6,
      maxlength: 32,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      maxlength: 1000,
      default: '',
    },
    contentUrl: {
      type: String,
      required: true,
      maxlength: 2048,
    },
    adId: {
      type: Schema.Types.ObjectId,
      ref: 'Ad',
      required: true,
    },
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
    visitCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    unlockCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    successfulAccessCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'links',
  }
);

LinkSchema.index({ createdAt: -1 });
LinkSchema.index({ active: 1, createdAt: -1 });

export const Link: Model<ILink> =
  mongoose.models.Link || mongoose.model<ILink>('Link', LinkSchema);
