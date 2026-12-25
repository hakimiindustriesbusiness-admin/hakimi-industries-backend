import type { Types } from 'mongoose';
import { Category, type CategoryDocument } from './category.model.js';
import { AppError } from '../../shared/errors/AppError.js';
import { CATEGORY_ERROR_CODES } from './category.constants.js';
import { assertValidObjectId } from '../../shared/utils/objectId.js';
import {
  buildPaginationMeta,
  parsePagination,
} from '../../shared/utils/pagination.js';
import type { PaginationMeta } from '../../shared/response/response.js';
import { escapeRegexLiteral } from '../../shared/utils/regex.js';
import { slugifyName } from '../../shared/utils/slug.js';
import {
  generateNextCategoryCode,
  isCategoryCode,
  normalizeCategoryCode,
} from './category.code.js';
import {
  toPublicCategory,
  toPublicCategoryBySlug,
  toPublicCategoryDetail,
  toTreeNode,
} from './category.mapper.js';
import { normalizeCategoryImageInput } from './category.image.js';
import type {
  CategoryImage,
  PublicCategory,
  PublicCategoryBySlug,
  PublicCategoryDetail,
  PublicCategoryTreeNode,
} from './category.types.js';
import { countActiveProductsForCategory } from '../products/product.service.js';

async function generateUniqueSlug(name: string, excludeId?: Types.ObjectId): Promise<string> {
  const base = slugifyName(name);
  if (!base) {
    throw new AppError('Name cannot be converted to a valid slug.', 400, CATEGORY_ERROR_CODES.INVALID_HIERARCHY);
  }
  let candidate = base;
  let n = 2;
  for (;;) {
    const existing = await Category.findOne({ slug: candidate }).setOptions({
      includeDeleted: true,
    });
    if (!existing || (excludeId && existing._id.equals(excludeId))) {
      return candidate;
    }
    candidate = `${base}-${n}`;
    n += 1;
  }
}

async function assertValidParent(parentId: Types.ObjectId | null): Promise<CategoryDocument | null> {
  if (parentId === null) return null;
  const parent = await Category.findById(parentId);
  if (!parent) {
    throw new AppError('Parent category not found.', 400, CATEGORY_ERROR_CODES.INVALID_PARENT);
  }
  if (parent.parentId != null) {
    throw new AppError(
      'Subcategories cannot have children. Only two hierarchy levels are allowed.',
      400,
      CATEGORY_ERROR_CODES.INVALID_HIERARCHY
    );
  }
  return parent;
}

async function findCategoryByIdOrCode(idOrCode: string): Promise<CategoryDocument> {
  if (isCategoryCode(idOrCode)) {
    const category = await Category.findOne({ code: normalizeCategoryCode(idOrCode) });
    if (!category) {
      throw new AppError('Category not found.', 404, CATEGORY_ERROR_CODES.NOT_FOUND);
    }
    return category;
  }
  const id = assertValidObjectId(idOrCode, 'categoryId');
  const category = await Category.findById(id);
  if (!category) {
    throw new AppError('Category not found.', 404, CATEGORY_ERROR_CODES.NOT_FOUND);
  }
  return category;
}

async function resolveNextSortOrder(parentId: Types.ObjectId | null): Promise<number> {
  const top = await Category.findOne({ parentId })
    .sort({ sortOrder: -1 })
    .select('sortOrder')
    .lean();
  const next = (top?.sortOrder ?? 0) + 1;
  return Math.min(Math.max(next, 0), 9999);
}

async function assertUniqueNameUnderParent(
  name: string,
  parentId: Types.ObjectId | null,
  excludeId?: Types.ObjectId
): Promise<void> {
  const filter: Record<string, unknown> = {
    name: name.trim(),
    parentId,
  };
  const existing = await Category.findOne(filter);
  if (existing && (!excludeId || !existing._id.equals(excludeId))) {
    throw new AppError(
      'A category with this name already exists under the same parent.',
      409,
      CATEGORY_ERROR_CODES.DUPLICATE_NAME
    );
  }
}

export const categoryService = {
  async createCategory(input: {
    name: string;
    description?: string;
    parentId?: string | null;
    sortOrder?: number;
    image?: CategoryImage | null;
  }): Promise<PublicCategoryDetail> {
    const parentObjectId =
      input.parentId == null || input.parentId === undefined
        ? null
        : assertValidObjectId(input.parentId, 'parentId');

    await assertValidParent(parentObjectId);
    await assertUniqueNameUnderParent(input.name, parentObjectId);

    const slug = await generateUniqueSlug(input.name);
    const code = await generateNextCategoryCode(parentObjectId != null);

    const image =
      input.image != null ? normalizeCategoryImageInput(input.image) : null;

    const sortOrder =
      input.sortOrder !== undefined
        ? input.sortOrder
        : await resolveNextSortOrder(parentObjectId);

    const category = await Category.create({
      code,
      name: input.name.trim(),
      slug,
      description: input.description,
      parentId: parentObjectId,
      image,
      isActive: true,
      sortOrder,
    });

    let parent: CategoryDocument | null = null;
    if (parentObjectId) {
      parent = await Category.findById(parentObjectId);
    }

    return toPublicCategoryDetail(category, { parent: parent ?? null });
  },

  async listCategoriesAdmin(query: {
    page?: unknown;
    perPage?: unknown;
    search?: string;
    level?: 'main' | 'subcategory';
    parentId?: string;
    parentIds?: string[];
    isActive?: boolean;
    sort?: 'sortOrder' | 'name' | 'createdAt';
    order?: 'asc' | 'desc';
    tree?: boolean;
  }): Promise<
    | { items: PublicCategoryDetail[]; pagination: PaginationMeta }
    | { tree: PublicCategoryTreeNode[] }
  > {
    if (query.tree) {
      const mains = await Category.find({ parentId: null, isDeleted: false }).sort({
        sortOrder: 1,
        name: 1,
      });
      const tree: PublicCategoryTreeNode[] = [];
      for (const main of mains) {
        const children = await Category.find({ parentId: main._id, isDeleted: false }).sort({
          sortOrder: 1,
          name: 1,
        });
        tree.push(toTreeNode(main, children));
      }
      return { tree };
    }

    const { page, perPage, skip } = parsePagination(query);
    const filter: Record<string, unknown> = {};

    if (query.level === 'main') {
      filter.parentId = null;
    } else if (query.level === 'subcategory') {
      filter.parentId = { $ne: null };
    }

    if (query.parentIds && query.parentIds.length > 0) {
      const parentObjectIds = query.parentIds.map((id) =>
        assertValidObjectId(id, 'parentIds')
      );
      filter.parentId = { $in: parentObjectIds };
    } else if (query.parentId) {
      filter.parentId = assertValidObjectId(query.parentId, 'parentId');
    }

    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }

    if (query.search) {
      const term = escapeRegexLiteral(query.search.trim());
      if (term.length > 0) {
        filter.$or = [
          { name: { $regex: term, $options: 'i' } },
          { code: { $regex: term, $options: 'i' } },
        ];
      }
    }

    const sortField = query.sort ?? 'sortOrder';
    const sortDir = query.order === 'desc' ? -1 : 1;
    const sort: Record<string, 1 | -1> = { [sortField]: sortDir, name: 1 };

    const [totalItems, rows] = await Promise.all([
      Category.countDocuments(filter),
      Category.find(filter).sort(sort).skip(skip).limit(perPage),
    ]);

    const items: PublicCategoryDetail[] = [];
    for (const row of rows) {
      let parent: CategoryDocument | null = null;
      if (row.parentId) {
        parent = await Category.findById(row.parentId);
      }
      let subcategoryCount: number | undefined;
      if (row.parentId == null) {
        subcategoryCount = await Category.countDocuments({ parentId: row._id });
      }
      items.push(
        toPublicCategoryDetail(row, {
          parent: row.parentId ? parent : null,
          subcategoryCount,
        })
      );
    }

    return {
      items,
      pagination: buildPaginationMeta(totalItems, page, perPage),
    };
  },

  async getCategoryById(categoryId: string): Promise<PublicCategoryDetail> {
    const category = await findCategoryByIdOrCode(categoryId);

    let parent: CategoryDocument | null = null;
    if (category.parentId) {
      parent = await Category.findById(category.parentId);
    }

    let subcategoryCount: number | undefined;
    if (category.parentId == null) {
      subcategoryCount = await Category.countDocuments({ parentId: category._id });
    }

    return toPublicCategoryDetail(category, {
      parent: category.parentId ? parent : null,
      subcategoryCount,
    });
  },

  async updateCategory(
    categoryId: string,
    input: {
      name?: string;
      description?: string;
      parentId?: string | null;
      sortOrder?: number;
      image?: CategoryImage | null;
    }
  ): Promise<PublicCategoryDetail> {
    const category = await findCategoryByIdOrCode(categoryId);

    const isMain = category.parentId == null;
    const isSub = !isMain;

    if (input.parentId !== undefined) {
      if (isMain && input.parentId !== null) {
        throw new AppError(
          'Main categories cannot be moved under a parent.',
          400,
          CATEGORY_ERROR_CODES.INVALID_HIERARCHY
        );
      }
      if (isSub) {
        const nextParent =
          input.parentId === null
            ? null
            : assertValidObjectId(input.parentId, 'parentId');
        if (nextParent === null) {
          throw new AppError(
            'Subcategories must keep a main category parent.',
            400,
            CATEGORY_ERROR_CODES.INVALID_HIERARCHY
          );
        }
        if (nextParent.equals(category._id)) {
          throw new AppError('Invalid parent reference.', 400, CATEGORY_ERROR_CODES.INVALID_PARENT);
        }
        await assertValidParent(nextParent);
        category.parentId = nextParent;
      }
    }

    if (input.name !== undefined) {
      category.name = input.name.trim();
      category.slug = await generateUniqueSlug(category.name, category._id);
    }

    if (input.description !== undefined) {
      category.description = input.description;
    }

    if (input.sortOrder !== undefined) {
      category.sortOrder = input.sortOrder;
    }

    if (input.image !== undefined) {
      category.image =
        input.image === null ? null : normalizeCategoryImageInput(input.image);
    }

    const parentIdForName = category.parentId ?? null;
    await assertUniqueNameUnderParent(category.name, parentIdForName, category._id);

    await category.save();

    return categoryService.getCategoryById(category._id.toString());
  },

  async setCategoryStatus(categoryId: string, isActive: boolean): Promise<PublicCategoryDetail> {
    const category = await findCategoryByIdOrCode(categoryId);
    category.isActive = isActive;
    await category.save();
    return categoryService.getCategoryById(category._id.toString());
  },

  async softDeleteCategory(categoryId: string): Promise<void> {
    const category = await findCategoryByIdOrCode(categoryId);

    if (category.parentId == null) {
      const childCount = await Category.countDocuments({ parentId: category._id });
      if (childCount > 0) {
        throw new AppError(
          'Cannot delete a main category while it has subcategories. Remove or reassign subcategories first.',
          409,
          CATEGORY_ERROR_CODES.HAS_CHILDREN
        );
      }
    }

    const productCount = await countActiveProductsForCategory(category._id);
    if (productCount > 0) {
      throw new AppError(
        'Cannot delete a category while products reference it. Remove or reassign products first.',
        409,
        CATEGORY_ERROR_CODES.HAS_CHILDREN
      );
    }

    category.isDeleted = true;
    category.isActive = false;
    await category.save();
  },

  async getPublicCategoryTree(): Promise<PublicCategoryTreeNode[]> {
    const mains = await Category.find({
      parentId: null,
      isActive: true,
      isDeleted: false,
    }).sort({ sortOrder: 1, name: 1 });

    const tree: PublicCategoryTreeNode[] = [];
    for (const main of mains) {
      const children = await Category.find({
        parentId: main._id,
        isActive: true,
        isDeleted: false,
      }).sort({ sortOrder: 1, name: 1 });

      tree.push(toTreeNode(main, children));
    }
    return tree;
  },

  async getPublicCategoryBySlug(slug: string): Promise<PublicCategoryBySlug> {
    const normalized = slug.trim().toLowerCase();
    const category = await Category.findOne({
      slug: normalized,
      isActive: true,
      isDeleted: false,
    });
    if (!category) {
      throw new AppError('Category not found.', 404, CATEGORY_ERROR_CODES.NOT_FOUND);
    }

    if (category.parentId != null) {
      const parent = await Category.findOne({
        _id: category.parentId,
        isActive: true,
        isDeleted: false,
      });
      if (!parent) {
        throw new AppError('Category not found.', 404, CATEGORY_ERROR_CODES.NOT_FOUND);
      }
      return toPublicCategoryBySlug(category, { parent });
    }

    const subcategories = await Category.find({
      parentId: category._id,
      isActive: true,
      isDeleted: false,
    }).sort({ sortOrder: 1, name: 1 });

    return toPublicCategoryBySlug(category, {
      parent: null,
      subcategories,
    });
  },

  documentToPublic(doc: CategoryDocument): PublicCategory {
    return toPublicCategory(doc);
  },
};