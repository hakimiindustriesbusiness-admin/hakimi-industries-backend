import type { Types } from 'mongoose';
import { Category, type CategoryDocument } from '../categories/category.model.js';
import { Product, type ProductDocument } from './product.model.js';
import { AppError } from '../../shared/errors/AppError.js';
import {
  PRODUCT_ERROR_CODES,
  type ProductGstType,
  type ProductStatus,
} from './product.constants.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import {
  buildPaginationMeta,
  parsePagination,
} from '../../shared/utils/pagination.js';
import type { PaginationMeta } from '../../shared/response/response.js';
import { catalogListSort } from '../../shared/utils/catalogListSort.js';
import { escapeRegexLiteral } from '../../shared/utils/regex.js';
import { slugifyName } from '../../shared/utils/slug.js';
import {
  generateNextProductCode,
  isProductCode,
  normalizeProductCode,
} from './product.code.js';
import {
  normalizeGalleryImagesInput,
  normalizeProductImageInput,
} from './product.image.js';
import { toAdminProduct, toPublicProduct } from './product.mapper.js';
import type { AdminProduct, ProductGalleryImage, ProductImage, PublicProduct } from './product.types.js';

async function generateUniqueSlug(name: string, excludeId?: Types.ObjectId): Promise<string> {
  const base = slugifyName(name);
  if (!base) {
    throw new AppError('Name cannot be converted to a valid slug.', 400, PRODUCT_ERROR_CODES.DUPLICATE_SLUG);
  }
  let candidate = base;
  let n = 2;
  for (;;) {
    const existing = await Product.findOne({ slug: candidate }).setOptions({
      includeDeleted: true,
    });
    if (!existing || (excludeId && existing._id.equals(excludeId))) {
      return candidate;
    }
    candidate = `${base}-${n}`;
    n += 1;
  }
}

async function resolveCategoryHierarchy(
  categoryId: Types.ObjectId,
  subcategoryId: Types.ObjectId
): Promise<{ category: CategoryDocument; subcategory: CategoryDocument }> {
  const [category, subcategory] = await Promise.all([
    Category.findById(categoryId),
    Category.findById(subcategoryId),
  ]);

  if (!category) {
    throw new AppError('Main category not found.', 400, PRODUCT_ERROR_CODES.INVALID_CATEGORY);
  }
  if (category.parentId != null) {
    throw new AppError(
      'categoryId must be a main category (not a subcategory).',
      400,
      PRODUCT_ERROR_CODES.INVALID_CATEGORY
    );
  }

  if (!subcategory) {
    throw new AppError('Subcategory not found.', 400, PRODUCT_ERROR_CODES.INVALID_SUBCATEGORY);
  }
  if (subcategory.parentId == null) {
    throw new AppError(
      'subcategoryId must be a subcategory under a main category.',
      400,
      PRODUCT_ERROR_CODES.INVALID_SUBCATEGORY
    );
  }
  if (!subcategory.parentId.equals(category._id)) {
    throw new AppError(
      'Subcategory does not belong to the selected main category.',
      400,
      PRODUCT_ERROR_CODES.CATEGORY_MISMATCH
    );
  }

  return { category, subcategory };
}

async function resolveNextSortOrder(subcategoryId: Types.ObjectId): Promise<number> {
  const top = await Product.findOne({ subcategoryId })
    .sort({ sortOrder: -1 })
    .select('sortOrder')
    .lean();
  const next = (top?.sortOrder ?? 0) + 1;
  return Math.min(Math.max(next, 0), 9999);
}

async function listProducts(
  query: {
    page?: unknown;
    perPage?: unknown;
    search?: string;
    categoryId?: string;
    subcategoryId?: string;
    status?: ProductStatus;
    isFeatured?: boolean;
  },
): Promise<{ rows: ProductDocument[]; pagination: PaginationMeta }> {
  const { page, perPage, skip } = parsePagination(query);
  const filter: Record<string, unknown> = {};

  if (query.categoryId) {
    filter.categoryId = assertValidObjectId(query.categoryId, 'categoryId');
  }
  if (query.subcategoryId) {
    filter.subcategoryId = assertValidObjectId(query.subcategoryId, 'subcategoryId');
  }
  if (query.status) {
    filter.status = query.status;
  }
  if (query.isFeatured !== undefined) {
    filter.isFeatured = query.isFeatured;
  }

  if (query.search) {
    const term = escapeRegexLiteral(query.search.trim());
    if (term.length > 0) {
      filter.$or = [
        { name: { $regex: term, $options: 'i' } },
        { productCode: { $regex: term, $options: 'i' } },
        { slug: { $regex: term, $options: 'i' } },
      ];
    }
  }

  const [totalItems, rows] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter).sort(catalogListSort('name')).skip(skip).limit(perPage),
  ]);

  return {
    rows,
    pagination: buildPaginationMeta(totalItems, page, perPage),
  };
}

async function findProductByIdOrCode(idOrCode: string): Promise<ProductDocument> {
  if (isProductCode(idOrCode)) {
    const product = await Product.findOne({
      productCode: normalizeProductCode(idOrCode),
    });
    if (!product) {
      throw new AppError('Product not found.', 404, PRODUCT_ERROR_CODES.NOT_FOUND);
    }
    return product;
  }
  const id = assertValidObjectId(idOrCode, 'productId');
  const product = await Product.findById(id);
  if (!product) {
    throw new AppError('Product not found.', 404, PRODUCT_ERROR_CODES.NOT_FOUND);
  }
  return product;
}

export async function countActiveProductsForCategory(categoryId: Types.ObjectId): Promise<number> {
  return Product.countDocuments({
    $or: [{ categoryId }, { subcategoryId: categoryId }],
    isDeleted: false,
  });
}

export const productService = {
  async createProduct(
    input: {
      name: string;
      categoryId: string;
      subcategoryId: string;
      shortDescription: string;
      fullDescription: string;
      thumbnailImage: ProductImage;
      galleryImages?: ProductGalleryImage[];
      status?: ProductStatus;
      sortOrder?: number;
      isFeatured?: boolean;
      seo: {
        metaTitle: string;
        metaDescription: string;
        metaKeywords: string[];
      };
      hsnCode?: string | null;
      gstApplicable?: boolean;
      gstType?: ProductGstType;
      gstValue?: number;
      listPrice?: number | null;
    },
    audit: { userId: Types.ObjectId }
  ): Promise<AdminProduct> {
    const categoryObjectId = assertValidObjectId(input.categoryId, 'categoryId');
    const subcategoryObjectId = assertValidObjectId(input.subcategoryId, 'subcategoryId');
    await resolveCategoryHierarchy(categoryObjectId, subcategoryObjectId);

    const productCode = await generateNextProductCode();

    const slug = await generateUniqueSlug(input.name);
    const thumbnailImage = normalizeProductImageInput(input.thumbnailImage);
    const galleryImages = normalizeGalleryImagesInput(input.galleryImages ?? []);

    const sortOrder =
      input.sortOrder !== undefined
        ? input.sortOrder
        : await resolveNextSortOrder(subcategoryObjectId);

    const product = await Product.create({
      name: input.name.trim(),
      slug,
      categoryId: categoryObjectId,
      subcategoryId: subcategoryObjectId,
      shortDescription: input.shortDescription.trim(),
      fullDescription: input.fullDescription.trim(),
      productCode,
      thumbnailImage,
      galleryImages,
      status: input.status ?? 'active',
      sortOrder,
      isFeatured: input.isFeatured ?? false,
      hsnCode: input.hsnCode ?? null,
      gstApplicable: input.gstApplicable ?? true,
      gstType: input.gstType ?? 'percentage',
      gstValue: input.gstValue ?? 0,
      listPrice: input.listPrice ?? null,
      seo: {
        metaTitle: input.seo.metaTitle.trim(),
        metaDescription: input.seo.metaDescription.trim(),
        metaKeywords: input.seo.metaKeywords.map((k) => k.trim()).filter(Boolean),
      },
      createdBy: audit.userId,
      updatedBy: audit.userId,
    });

    return toAdminProduct(product);
  },

  async listProductsAdmin(query: {
    page?: unknown;
    perPage?: unknown;
    search?: string;
    categoryId?: string;
    subcategoryId?: string;
    status?: ProductStatus;
    isFeatured?: boolean;
  }): Promise<{ items: AdminProduct[]; pagination: PaginationMeta }> {
    const listed = await listProducts(query);
    return {
      items: listed.rows.map(toAdminProduct),
      pagination: listed.pagination,
    };
  },

  async listProductsPublic(query: {
    page?: unknown;
    perPage?: unknown;
    search?: string;
    categoryId?: string;
    subcategoryId?: string;
    isFeatured?: boolean;
  }): Promise<{ items: PublicProduct[]; pagination: PaginationMeta }> {
    const listed = await listProducts({ ...query, status: 'active' });
    return {
      items: listed.rows.map(toPublicProduct),
      pagination: listed.pagination,
    };
  },

  async getProductById(productId: string): Promise<AdminProduct> {
    const product = await findProductByIdOrCode(productId);
    return toAdminProduct(product);
  },

  async getPublicProductBySlug(slug: string): Promise<PublicProduct> {
    const normalized = slug.trim().toLowerCase();
    const product = await Product.findOne({
      slug: normalized,
      status: 'active',
      isDeleted: false,
    });
    if (!product) {
      throw new AppError('Product not found.', 404, PRODUCT_ERROR_CODES.NOT_FOUND);
    }
    return toPublicProduct(product);
  },

  async updateProduct(
    productId: string,
    input: {
      name?: string;
      categoryId?: string;
      subcategoryId?: string;
      shortDescription?: string;
      fullDescription?: string;
      thumbnailImage?: ProductImage;
      galleryImages?: ProductGalleryImage[];
      status?: ProductStatus;
      sortOrder?: number;
      isFeatured?: boolean;
      seo?: {
        metaTitle: string;
        metaDescription: string;
        metaKeywords: string[];
      };
      hsnCode?: string | null;
      gstApplicable?: boolean;
      gstType?: ProductGstType;
      gstValue?: number;
      listPrice?: number | null;
    },
    audit: { userId: Types.ObjectId }
  ): Promise<AdminProduct> {
    const product = await findProductByIdOrCode(productId);

    const nextCategoryId =
      input.categoryId !== undefined
        ? assertValidObjectId(input.categoryId, 'categoryId')
        : product.categoryId;
    const nextSubcategoryId =
      input.subcategoryId !== undefined
        ? assertValidObjectId(input.subcategoryId, 'subcategoryId')
        : product.subcategoryId;

    if (input.categoryId !== undefined || input.subcategoryId !== undefined) {
      await resolveCategoryHierarchy(nextCategoryId, nextSubcategoryId);
      product.categoryId = nextCategoryId;
      product.subcategoryId = nextSubcategoryId;
    }

    if (input.name !== undefined) {
      product.name = input.name.trim();
      product.slug = await generateUniqueSlug(product.name, product._id);
    }

    if (input.shortDescription !== undefined) {
      product.shortDescription = input.shortDescription.trim();
    }
    if (input.fullDescription !== undefined) {
      product.fullDescription = input.fullDescription.trim();
    }

    if (input.thumbnailImage !== undefined) {
      product.thumbnailImage = normalizeProductImageInput(input.thumbnailImage);
    }

    if (input.galleryImages !== undefined) {
      product.galleryImages = normalizeGalleryImagesInput(input.galleryImages);
    }

    if (input.status !== undefined) {
      product.status = input.status;
    }
    if (input.sortOrder !== undefined) {
      product.sortOrder = input.sortOrder;
    }
    if (input.isFeatured !== undefined) {
      product.isFeatured = input.isFeatured;
    }

    if (input.seo !== undefined) {
      product.seo = {
        metaTitle: input.seo.metaTitle.trim(),
        metaDescription: input.seo.metaDescription.trim(),
        metaKeywords: input.seo.metaKeywords.map((k) => k.trim()).filter(Boolean),
      };
    }

    if (input.hsnCode !== undefined) {
      product.hsnCode = input.hsnCode;
    }
    if (input.gstApplicable !== undefined) {
      product.gstApplicable = input.gstApplicable;
    }
    if (input.gstType !== undefined) {
      product.gstType = input.gstType;
    }
    if (input.gstValue !== undefined) {
      product.gstValue = input.gstValue;
    }
    if (input.listPrice !== undefined) {
      product.listPrice = input.listPrice;
    }

    product.updatedBy = audit.userId;
    await product.save();

    return toAdminProduct(product);
  },

  async setProductStatus(
    productId: string,
    status: ProductStatus,
    audit: { userId: Types.ObjectId }
  ): Promise<AdminProduct> {
    const product = await findProductByIdOrCode(productId);
    product.status = status;
    product.updatedBy = audit.userId;
    await product.save();
    return toAdminProduct(product);
  },

  async softDeleteProduct(productId: string, audit: { userId: Types.ObjectId }): Promise<void> {
    const product = await findProductByIdOrCode(productId);
    product.isDeleted = true;
    product.status = 'inactive';
    product.updatedBy = audit.userId;
    await product.save();
  },
};