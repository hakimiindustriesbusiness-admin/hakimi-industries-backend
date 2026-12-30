import type { Types } from 'mongoose';
import type { PackagingStatus, PackagingType, PackagingUnit } from './product-packaging.constants.js';

export interface PackagingImage {
  key: string;
  url: string;
  alt: string;
}

export interface AdminProductPackaging {
  _id: Types.ObjectId;
  packagingCode: string;
  packagingOption: string;
  packagingType: PackagingType;
  customPackagingType?: string;
  quantity: number;
  unit: PackagingUnit;
  customUnit?: string;
  packagingImage: PackagingImage;
  /** Same as packagingImage — used by admin UI */
  image: PackagingImage;
  sortOrder: number;
  status: PackagingStatus;
  showOnClient: boolean;
  isStandard: boolean;
  isDeleted: boolean;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type PublicPackagingOption = Pick<
  AdminProductPackaging,
  | '_id'
  | 'packagingCode'
  | 'packagingOption'
  | 'packagingType'
  | 'customPackagingType'
  | 'quantity'
  | 'unit'
  | 'customUnit'
  | 'packagingImage'
  | 'image'
  | 'sortOrder'
  | 'status'
  | 'showOnClient'
  | 'isStandard'
>;