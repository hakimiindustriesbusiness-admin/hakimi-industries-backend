import type { Types } from 'mongoose';

export interface UserProfileImage {
  profileImageKey: string;
  profileImageURL: string;
}

export interface UserAddress {
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
}

export interface PublicUser {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  profileImage?: UserProfileImage;
  address?: UserAddress;
  roleId: Types.ObjectId;
  role?: {
    _id: Types.ObjectId;
    name: string;
    slug: string;
  };
  isTemporaryPassword: boolean;
  passwordExpiresAt?: Date | null;
  passwordChangedAt?: Date | null;
  isActive: boolean;
  lastLoginAt?: Date | null;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}