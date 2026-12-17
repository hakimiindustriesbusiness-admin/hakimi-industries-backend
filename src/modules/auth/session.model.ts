import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface ISession {
  userId: Types.ObjectId;
  tokenId: string;
  expiresAt: Date;
  isRevoked: boolean;
  revokedAt?: Date | null;
  revocationReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type SessionDocument = ISession & Document<Types.ObjectId>;

const sessionSchema = new Schema<SessionDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tokenId: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    isRevoked: { type: Boolean, default: false },
    revokedAt: { type: Date, default: null },
    revocationReason: { type: String, default: null },
  },
  { timestamps: true }
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.index(
  { userId: 1 },
  {
    unique: true,
    partialFilterExpression: { isRevoked: false },
  }
);

export const Session = mongoose.model<SessionDocument>('Session', sessionSchema);