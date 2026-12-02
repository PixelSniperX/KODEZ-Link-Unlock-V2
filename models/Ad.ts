import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAd extends Document {
  title: string;
  url: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AdSchema = new Schema<IAd>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    url: {
      type: String,
      required: true,
      maxlength: 2048,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'ads',
  }
);

AdSchema.index({ active: 1 });
AdSchema.index({ createdAt: -1 });

export const Ad: Model<IAd> =
  mongoose.models.Ad || mongoose.model<IAd>('Ad', AdSchema);
