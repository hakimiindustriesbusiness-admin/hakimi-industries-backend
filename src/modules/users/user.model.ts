import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type { UserAddress, UserProfileImage } from './user.types.js';

export interface IUser {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  profileImage?: UserProfileImage;
  address?: UserAddress;
  roleId: Types.ObjectId;
  isTemporaryPassword: boolean;
  passwordExpiresAt?: Date | null;
  passwordChangedAt?: Date | null;
  isActive: boolean;
  isDeleted: boolean;
  lastLoginAt?: Date | null;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = IUser & Document<Types.ObjectId>;

const profileImageSchema = new Schema<UserProfileImage>(
  {
    profileImageKey: { type: String, required: true },
    profileImageURL: { type: String, required: true },
  },
  { _id: false }
);

const addressSchema = new Schema<UserAddress>(
  {
    addressLine1: { type: String, trim: true },
    addressLine2: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    country: { type: String, trim: true },
    postalCode: { type: String, trim: true },
  },
  { _id: false }
);

const userSchema = new Schema<UserDocument>(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    phone: { type: String, trim: true },
    password: { type: String, required: true, select: false },
    profileImage: { type: profileImageSchema, required: false },
    address: { type: addressSchema, required: false },
    roleId: { type: Schema.Types.ObjectId, ref: 'Role', required: true },
    isTemporaryPassword: { type: Boolean, default: false },
    passwordExpiresAt: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    lastLoginAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown> & { password?: string }) {
        delete ret.password;
        return ret;
      },
    },
  }
);

userSchema.pre(/^find/, function (this: mongoose.Query<unknown, unknown>) {
  const opts = this.getOptions() as { includeDeleted?: boolean };
  if (!opts.includeDeleted) {
    this.where({ isDeleted: false });
  }
});

userSchema.index({ roleId: 1, isActive: 1 });
userSchema.index({ isDeleted: 1, createdAt: -1 });

export const User = mongoose.model<UserDocument>('User', userSchema);