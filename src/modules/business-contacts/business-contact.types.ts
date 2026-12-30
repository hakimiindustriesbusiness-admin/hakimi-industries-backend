import type { Types } from 'mongoose';
import type { BusinessContactStatus } from './business-contact.constants.js';

export interface BusinessCategorySummary {
  _id: Types.ObjectId;
  categoryCode: string;
  name: string;
  status: string;
}

export interface AdminBusinessContact {
  _id: Types.ObjectId;
  contactCode: string;
  contactName: string;
  phoneNumber: string;
  email?: string;
  businessCategoryId: Types.ObjectId;
  businessCategory: BusinessCategorySummary;
  status: BusinessContactStatus;
  isDeleted: boolean;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type BusinessContactPickerOption = Pick<
  AdminBusinessContact,
  '_id' | 'contactCode' | 'contactName' | 'phoneNumber' | 'email' | 'businessCategoryId' | 'status'
> & {
  businessCategory: BusinessCategorySummary;
};