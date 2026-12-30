import {
  mapGalleryImagesForResponse,
  mapProductImageForResponse,
} from './product.image.js';
import type { ProductDocument } from './product.model.js';
import type { AdminProduct, PublicProduct } from './product.types.js';

export function toPublicProduct(doc: ProductDocument): PublicProduct {
  const thumbnail = mapProductImageForResponse(doc.thumbnailImage);
  if (!thumbnail) {
    throw new Error('Product thumbnail is missing or invalid.');
  }
  return {
    _id: doc._id,
    name: doc.name,
    slug: doc.slug,
    categoryId: doc.categoryId,
    subcategoryId: doc.subcategoryId,
    shortDescription: doc.shortDescription,
    fullDescription: doc.fullDescription,
    productCode: doc.productCode,
    thumbnailImage: thumbnail,
    galleryImages: mapGalleryImagesForResponse(doc.galleryImages),
    status: doc.status,
    sortOrder: doc.sortOrder,
    isFeatured: doc.isFeatured,
    hsnCode: doc.hsnCode ?? null,
    gstApplicable: doc.gstApplicable ?? true,
    gstType: doc.gstType ?? 'percentage',
    gstValue: doc.gstValue ?? 0,
    listPrice: doc.listPrice ?? null,
    seo: {
      metaTitle: doc.seo.metaTitle,
      metaDescription: doc.seo.metaDescription,
      metaKeywords: [...(doc.seo.metaKeywords ?? [])],
    },
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function toAdminProduct(doc: ProductDocument): AdminProduct {
  return {
    ...toPublicProduct(doc),
    isDeleted: doc.isDeleted,
    createdBy: doc.createdBy,
    updatedBy: doc.updatedBy,
  };
}