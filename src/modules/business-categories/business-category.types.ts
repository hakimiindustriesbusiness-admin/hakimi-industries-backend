import type { Types } from 'mongoose';
import type { BusinessCategoryStatus } from './business-category.constants.js';

export interface AdminBusinessCategory {
  _id: Types.ObjectId;
  categoryCode: string;
  name: string;
  description?: string;
  sortOrder: number;
  status: BusinessCategoryStatus;
  isDeleted: boolean;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type BusinessCategoryDropdownOption = Pick<
  AdminBusinessCategory,
  '_id' | 'categoryCode' | 'name' | 'description' | 'sortOrder' | 'status'
>;