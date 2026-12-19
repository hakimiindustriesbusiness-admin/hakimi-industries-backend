import { z } from 'zod';
import { MODULE_ACTION_KEYS } from './role.types.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'Slug is required.')
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must use lowercase letters, numbers, and hyphens.');

const moduleNameSchema = z
  .string()
  .trim()
  .min(1)
  .regex(/^[a-z][a-z0-9-]*$/, 'Invalid module name in permissions.');

export const modulePermissionEntrySchema = z
  .object({
    module: moduleNameSchema,
    read: z.boolean(),
    write: z.boolean(),
    view: z.boolean(),
    delete: z.boolean(),
    update: z.boolean(),
  })
  .strict();

export const permissionsListSchema = z
  .array(modulePermissionEntrySchema)
  .max(100)
  .superRefine((items, ctx) => {
    const seen = new Set<string>();
    for (const [index, item] of items.entries()) {
      if (seen.has(item.module)) {
        ctx.addIssue({
          code: 'custom',
          message: `Duplicate module "${item.module}" in permissions.`,
          path: [index, 'module'],
        });
      }
      seen.add(item.module);

      const hasAny = MODULE_ACTION_KEYS.some((key) => item[key] === true);
      if (!hasAny) {
        ctx.addIssue({
          code: 'custom',
          message: `Module "${item.module}" must have at least one action set to true.`,
          path: [index],
        });
      }
    }
  });

export const listRolesQuerySchema = z.object({
  isActive: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
});

export const roleIdParamSchema = z.object({
  roleId: objectIdSchema,
});

export const createRoleSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required.').max(100),
    slug: slugSchema,
    description: z.string().trim().max(500).optional(),
    isAllModuleAccessible: z.boolean().default(false),
    permissions: permissionsListSchema.nullable().optional(),
    isActive: z.boolean().optional().default(true),
    isDefault: z.boolean().optional().default(false),
  })
  .strict();

export const updateRoleSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    slug: slugSchema.optional(),
    description: z.string().trim().max(500).optional(),
    isAllModuleAccessible: z.boolean().optional(),
    permissions: permissionsListSchema.nullable().optional(),
    isActive: z.boolean().optional(),
    isDefault: z.boolean().optional(),
  })
  .strict();

export type CreateRoleInput = z.infer<typeof createRoleSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;