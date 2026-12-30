import { mapPackagingImageForResponse } from './product-packaging.image.js';
import type { ProductPackagingDocument } from './product-packaging.model.js';
import type { AdminProductPackaging, PackagingImage, PublicPackagingOption } from './product-packaging.types.js';

function readPackagingImageRaw(doc: ProductPackagingDocument): PackagingImage | undefined {
  const direct = doc.packagingImage;
  if (direct?.key?.trim()) {
    return {
      key: direct.key,
      url: direct.url,
      alt: direct.alt,
    };
  }
  const plain = doc.toObject({ flattenMaps: true }) as { packagingImage?: PackagingImage };
  return plain.packagingImage;
}

function mapImage(doc: ProductPackagingDocument): PackagingImage {
  const image = mapPackagingImageForResponse(readPackagingImageRaw(doc));
  if (!image) {
    throw new Error('Packaging image is missing or invalid.');
  }
  return image;
}

export function toAdminProductPackaging(doc: ProductPackagingDocument): AdminProductPackaging {
  const packagingImage = mapImage(doc);
  return {
    _id: doc._id,
    packagingCode: doc.packagingCode,
    packagingOption: doc.packagingOption,
    packagingType: doc.packagingType,
    customPackagingType: doc.customPackagingType,
    quantity: doc.quantity,
    unit: doc.unit,
    customUnit: doc.customUnit,
    packagingImage,
    image: packagingImage,
    sortOrder: doc.sortOrder,
    status: doc.status,
    showOnClient: doc.showOnClient ?? false,
    isStandard: doc.isStandard ?? false,
    isDeleted: doc.isDeleted,
    createdBy: doc.createdBy,
    updatedBy: doc.updatedBy,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function toPublicPackagingOption(doc: ProductPackagingDocument): PublicPackagingOption {
  const base = toAdminProductPackaging(doc);
  return {
    _id: base._id,
    packagingCode: base.packagingCode,
    packagingOption: base.packagingOption,
    packagingType: base.packagingType,
    customPackagingType: base.customPackagingType,
    quantity: base.quantity,
    unit: base.unit,
    customUnit: base.customUnit,
    packagingImage: base.packagingImage,
    image: base.image,
    sortOrder: base.sortOrder,
    status: base.status,
    showOnClient: base.showOnClient,
    isStandard: base.isStandard,
  };
}