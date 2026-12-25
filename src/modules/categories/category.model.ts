import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type { CategoryImage } from './category.types.js';

export interface ICategory {
  /** Human-readable id, e.g. CA-001 (main) or SC-001 (subcategory). */
  code: string;
  name: string;
  slug: string;
  description?: string;
  parentId: Types.ObjectId | null;
  image?: CategoryImage | null;
  isActive: boolean;
  isDeleted: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export type CategoryDocument = ICategory & Document<Types.ObjectId>;

const categoryImageSchema = new Schema<CategoryImage>(
  {
    key: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    alt: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const categorySchema = new Schema<CategoryDocument>(
  {
    code: { type: String, required: true, trim: true, uppercase: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    description: { type: String, trim: true },
    parentId: { type: Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    image: { type: categoryImageSchema, default: null },
    isActive: { type: Boolean, default: true, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    sortOrder: { type: Number, default: 1, index: true },
  },
  { timestamps: true, collection: 'categories' }
);

categorySchema.index(
  { code: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

categorySchema.index(
  { slug: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

categorySchema.index(
  { parentId: 1, name: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

categorySchema.pre(/^find/, function (this: mongoose.Query<unknown, unknown>) {
  const opts = this.getOptions() as { includeDeleted?: boolean };
  if (!opts.includeDeleted) {
    this.where({ isDeleted: false });
  }
});

export const Category = mongoose.model<CategoryDocument>('Category', categorySchema);