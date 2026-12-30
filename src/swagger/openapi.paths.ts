import { API_PREFIX } from '../shared/constants.js';
import { accessTokenSecurity } from './openapi.components.js';

const jsonSuccessUser = {
  'application/json': {
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        data: { $ref: '#/components/schemas/PublicUser' },
        meta: { type: 'object' },
      },
    },
  },
};

const jsonSuccessUserList = {
  'application/json': {
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        data: {
          type: 'array',
          items: { $ref: '#/components/schemas/PublicUser' },
        },
        meta: {
          type: 'object',
          properties: {
            pagination: { $ref: '#/components/schemas/PaginationMeta' },
          },
        },
      },
    },
  },
};

const jsonSuccessCategoryDetail = {
  'application/json': {
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        data: { $ref: '#/components/schemas/PublicCategoryDetail' },
        meta: { type: 'object' },
      },
    },
  },
};

const jsonSuccessCategoryList = {
  'application/json': {
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        data: {
          type: 'array',
          items: { $ref: '#/components/schemas/PublicCategoryDetail' },
        },
        meta: {
          type: 'object',
          properties: {
            pagination: { $ref: '#/components/schemas/PaginationMeta' },
          },
        },
      },
    },
  },
};

const jsonSuccessCategoryBySlug = {
  'application/json': {
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        data: { $ref: '#/components/schemas/PublicCategoryBySlug' },
        meta: { type: 'object' },
      },
    },
  },
};

const jsonSuccessAdminProduct = {
  'application/json': {
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        data: { $ref: '#/components/schemas/AdminProduct' },
        meta: { type: 'object' },
      },
    },
  },
};

const jsonSuccessAdminProductList = {
  'application/json': {
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        data: {
          type: 'array',
          items: { $ref: '#/components/schemas/AdminProduct' },
        },
        meta: {
          type: 'object',
          properties: {
            pagination: { $ref: '#/components/schemas/PaginationMeta' },
          },
        },
      },
    },
  },
};

const jsonSuccessPublicProduct = {
  'application/json': {
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        data: { $ref: '#/components/schemas/PublicProduct' },
        meta: { type: 'object' },
      },
    },
  },
};

const jsonSuccessPublicProductList = {
  'application/json': {
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        data: {
          type: 'array',
          items: { $ref: '#/components/schemas/PublicProduct' },
        },
        meta: {
          type: 'object',
          properties: {
            pagination: { $ref: '#/components/schemas/PaginationMeta' },
          },
        },
      },
    },
  },
};

export const openApiPaths = {
  [`${API_PREFIX}/health`]: {
    get: {
      tags: ['Health'],
      summary: 'Health check',
      description: 'No authentication. Reports API and MongoDB connection status.',
      security: [],
      responses: {
        '200': {
          description: 'OK or degraded when database is disconnected',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'OK' },
                  data: { $ref: '#/components/schemas/HealthData' },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
      },
    },
  },
  [`${API_PREFIX}/bootstrap`]: {
    post: {
      tags: ['Bootstrap'],
      summary: 'Initial admin role and user (empty database only)',
      description:
        'Requires `ALLOW_BOOTSTRAP=true` in server env. Fails if any user already exists.',
      security: [],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/BootstrapRequest' },
          },
        },
      },
      responses: {
        '201': {
          description: 'Bootstrap completed',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/BootstrapResponseData' },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '400': { $ref: '#/components/responses/ValidationError' },
        '403': { description: 'Bootstrap disabled or users already exist' },
        '409': { description: 'Duplicate role slug or email' },
      },
    },
  },
  [`${API_PREFIX}/auth/login`]: {
    post: {
      tags: ['Auth'],
      security: [],
      summary: 'Login with email and password',
      description:
        'Sets HttpOnly auth cookie and CSRF cookie on success. Response includes `data.accessToken` for Bearer auth in Swagger. No CSRF header required for login.',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/LoginRequest' },
          },
        },
      },
      responses: {
        '200': {
          description: 'Login successful',
          headers: {
            'Set-Cookie': {
              description: 'Auth and CSRF cookies',
              schema: { type: 'string' },
            },
          },
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'Login successful.' },
                  data: { $ref: '#/components/schemas/LoginResponseData' },
                  meta: { type: 'object' },
                },
              },
              example: {
                success: true,
                message: 'Login successful.',
                data: {
                  user: { _id: '507f1f77bcf86cd799439011', email: 'admin@example.com' },
                  requiresPasswordChange: false,
                  accessToken: '<JWT from login — paste into Authorize → accessToken>',
                },
                meta: {},
              },
            },
          },
        },
        '401': {
          description: 'Invalid credentials or expired temporary password',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
            },
          },
        },
        '429': { description: 'Rate limit exceeded' },
      },
    },
  },
  [`${API_PREFIX}/auth/logout`]: {
    post: {
      tags: ['Auth'],
      summary: 'Logout and revoke current session',
      security: accessTokenSecurity,
      responses: {
        '200': {
          description: 'Logout successful; auth cookie cleared',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: { nullable: true },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/auth/me`]: {
    get: {
      tags: ['Auth'],
      summary: 'Get current authenticated user',
      description:
        'Available while on temporary password (before full dashboard access).',
      security: accessTokenSecurity,
      responses: {
        '200': {
          description: 'Current user profile',
          content: jsonSuccessUser,
        },
        '401': { $ref: '#/components/responses/Unauthorized' },
      },
    },
  },
  [`${API_PREFIX}/auth/first-login/change-password`]: {
    post: {
      tags: ['Auth'],
      summary: 'Mandatory password change after temporary credentials',
      security: accessTokenSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/PasswordChangeRequest' },
          },
        },
      },
      responses: {
        '200': {
          description: 'Password updated; new session issued',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: {
                    type: 'object',
                    properties: {
                      user: { $ref: '#/components/schemas/PublicUser' },
                    },
                  },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/auth/change-password`]: {
    post: {
      tags: ['Auth'],
      summary: 'Change password (fully authenticated users)',
      description: 'Not available while isTemporaryPassword is true.',
      security: accessTokenSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/PasswordChangeRequest' },
          },
        },
      },
      responses: {
        '200': {
          description: 'Password updated; sessions rotated',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: {
                    type: 'object',
                    properties: {
                      user: { $ref: '#/components/schemas/PublicUser' },
                    },
                  },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/roles`]: {
    get: {
      tags: ['Roles'],
      summary: 'List roles (admin)',
      description:
        'Admin role catalog including permissions matrix and default-role flag (`isDefault`).',
      security: accessTokenSecurity,
      parameters: [
        { name: 'isActive', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
      ],
      responses: {
        '200': {
          description: 'Role list',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/PublicRole' },
                  },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
    post: {
      tags: ['Roles'],
      summary: 'Create role with permissions (admin)',
      description:
        'Permissions are persisted for future enforcement. They do not restrict API access in this version.',
      security: accessTokenSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateRoleRequest' },
          },
        },
      },
      responses: {
        '201': {
          description: 'Role created',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/PublicRole' },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '409': { description: 'Duplicate slug' },
      },
    },
  },
  [`${API_PREFIX}/roles/{roleId}`]: {
    get: {
      tags: ['Roles'],
      summary: 'Get one role by id (admin)',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/roleId' }],
      responses: {
        '200': {
          description: 'Role found',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/PublicRole' },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    patch: {
      tags: ['Roles'],
      summary: 'Update role (name, description, permissions, status)',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/roleId' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/UpdateRoleRequest' },
          },
        },
      },
      responses: {
        '200': {
          description: 'Role updated',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/PublicRole' },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      tags: ['Roles'],
      summary: 'Soft-delete role (admin)',
      description:
        'Roles marked as default (`isDefault: true`) cannot be deleted.',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/roleId' }],
      responses: {
        '200': {
          description: 'Role soft-deleted',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: { nullable: true },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
        '409': {
          description: 'Default role cannot be deleted',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
              example: {
                success: false,
                error: {
                  code: 'ROLE_IS_DEFAULT',
                  message: 'The default role cannot be deleted.',
                },
                meta: {},
              },
            },
          },
        },
      },
    },
  },
  [`${API_PREFIX}/media/upload`]: {
    post: {
      tags: ['Media'],
      summary: 'Upload image to S3',
      description:
        'Multipart: `file` + `module` (folder under `media/`, e.g. `users`, `categories`, `products`, `logo`). Stored as `media/<module>/<filename>`. JPEG, PNG, or WebP, max 5 MB.',
      security: accessTokenSecurity,
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              required: ['file', 'module'],
              properties: {
                file: { type: 'string', format: 'binary' },
                module: {
                  type: 'string',
                  example: 'logo',
                  description:
                    'Required. Folder under media/ from the client (lowercase, e.g. users, logo). No server default.',
                },
              },
            },
          },
        },
      },
      responses: {
        '201': {
          description: 'File stored in bucket',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/MediaUploadData' },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '503': { description: 'S3 not configured' },
      },
    },
  },
  [`${API_PREFIX}/media`]: {
    delete: {
      tags: ['Media'],
      summary: 'Delete object from S3',
      description:
        'Removes file by `objectKey` from upload. Does not update module records automatically.',
      security: accessTokenSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/DeleteMediaRequest' },
          },
        },
      },
      responses: {
        '200': {
          description: 'Object deleted',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: { nullable: true },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '503': { description: 'S3 not configured' },
      },
    },
  },
  [`${API_PREFIX}/users`]: {
    get: {
      tags: ['Users'],
      summary: 'List users (admin)',
      security: accessTokenSecurity,
      parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
        {
          name: 'perPage',
          in: 'query',
          schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
        },
        { name: 'search', in: 'query', schema: { type: 'string', maxLength: 200 } },
        { name: 'isActive', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
      ],
      responses: {
        '200': { description: 'Paginated user list', content: jsonSuccessUserList },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
    post: {
      tags: ['Users'],
      summary: 'Create user and email temporary credentials',
      description:
        'Requires configured email provider. Does not return the temporary password.',
      security: accessTokenSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateUserRequest' },
          },
        },
      },
      responses: {
        '201': { description: 'User created', content: jsonSuccessUser },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '409': { description: 'Duplicate email' },
        '503': { description: 'Email provider not configured or delivery failed' },
      },
    },
  },
  [`${API_PREFIX}/users/{userId}`]: {
    get: {
      tags: ['Users'],
      summary: 'Get one user by id',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/userId' }],
      responses: {
        '200': { description: 'User found', content: jsonSuccessUser },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    patch: {
      tags: ['Users'],
      summary: 'Update user profile fields',
      description:
        'Cannot change password, role, isDeleted, or credential flags via this endpoint.',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/userId' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/UpdateUserRequest' },
          },
        },
      },
      responses: {
        '200': { description: 'User updated', content: jsonSuccessUser },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      tags: ['Users'],
      summary: 'Soft-delete user',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/userId' }],
      responses: {
        '200': {
          description: 'User soft-deleted',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: { nullable: true },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/users/{userId}/status`]: {
    patch: {
      tags: ['Users'],
      summary: 'Activate or deactivate user',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/userId' }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/UserStatusRequest' },
          },
        },
      },
      responses: {
        '200': { description: 'Status updated', content: jsonSuccessUser },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/users/{userId}/resend-credentials`]: {
    post: {
      tags: ['Users'],
      summary: 'Regenerate and email temporary credentials',
      description:
        'Invalidates active sessions for the user. Fails without email delivery; password unchanged on failure.',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/userId' }],
      responses: {
        '200': { description: 'Credentials sent', content: jsonSuccessUser },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
        '429': { description: 'Rate limit exceeded' },
        '503': { description: 'Email delivery failed' },
      },
    },
  },
  [`${API_PREFIX}/admin/categories`]: {
    post: {
      tags: ['Categories (Admin)'],
      summary: 'Create category or subcategory',
      description:
        'Slug is generated from name. Requires `categories` module `write` permission (or admin / all-module role).',
      security: accessTokenSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/CreateCategoryRequest' } },
        },
      },
      responses: {
        '201': { description: 'Created', content: jsonSuccessCategoryDetail },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '409': { description: 'Duplicate name or slug' },
      },
    },
    get: {
      tags: ['Categories (Admin)'],
      summary: 'List categories (paginated) or tree',
      description:
        'When `tree=true`, response `data` is an array of `PublicCategoryTreeNode` (no pagination in meta), ordered by `sortOrder` then `name`. Paginated lists use the same ordering.',
      security: accessTokenSecurity,
      parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'perPage', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
        { name: 'search', in: 'query', schema: { type: 'string', maxLength: 200 } },
        { name: 'level', in: 'query', schema: { type: 'string', enum: ['main', 'subcategory'] } },
        { name: 'parentId', in: 'query', schema: { type: 'string' } },
        { name: 'parentIds', in: 'query', schema: { type: 'string' }, description: 'ObjectId or repeatable' },
        {
          name: 'isActive',
          in: 'query',
          schema: { type: 'string', enum: ['true', 'false'] },
        },
        { name: 'tree', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
      ],
      responses: {
        '200': { description: 'Paginated list or tree', content: jsonSuccessCategoryList },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/admin/categories/{categoryId}`]: {
    get: {
      tags: ['Categories (Admin)'],
      summary: 'Get category by id or code',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/categoryId' }],
      responses: {
        '200': { description: 'Category', content: jsonSuccessCategoryDetail },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    patch: {
      tags: ['Categories (Admin)'],
      summary: 'Update category',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/categoryId' }],
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/UpdateCategoryRequest' } },
        },
      },
      responses: {
        '200': { description: 'Updated', content: jsonSuccessCategoryDetail },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      tags: ['Categories (Admin)'],
      summary: 'Soft-delete category',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/categoryId' }],
      responses: {
        '200': {
          description: 'Deleted',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: { nullable: true },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
        '409': { description: 'Has subcategories or linked products' },
      },
    },
  },
  [`${API_PREFIX}/admin/categories/{categoryId}/status`]: {
    patch: {
      tags: ['Categories (Admin)'],
      summary: 'Update category active status',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/categoryId' }],
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/CategoryStatusRequest' } },
        },
      },
      responses: {
        '200': { description: 'Status updated', content: jsonSuccessCategoryDetail },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/public/categories`]: {
    get: {
      tags: ['Categories (Public)'],
      summary: 'Active category tree with images',
      security: [],
      responses: {
        '200': {
          description: 'Tree',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/PublicCategoryTreeNode' },
                  },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
      },
    },
  },
  [`${API_PREFIX}/public/categories/{slug}`]: {
    get: {
      tags: ['Categories (Public)'],
      summary: 'Get active category by slug',
      security: [],
      parameters: [{ $ref: '#/components/parameters/categorySlug' }],
      responses: {
        '200': { description: 'Category', content: jsonSuccessCategoryBySlug },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/admin/products`]: {
    post: {
      tags: ['Products (Admin)'],
      summary: 'Create product',
      description:
        'Slug and product code (`PR-001`, …) are generated on create. Images must use POST /media/upload with `module=products`. Requires `products` module `write` permission.',
      security: accessTokenSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/CreateProductRequest' } },
        },
      },
      responses: {
        '201': { description: 'Created', content: jsonSuccessAdminProduct },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '409': { description: 'Duplicate product code or slug' },
      },
    },
    get: {
      tags: ['Products (Admin)'],
      summary: 'List products (paginated)',
      description: 'Ordered by `sortOrder` ascending, then product `name`.',
      security: accessTokenSecurity,
      parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'perPage', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
        { name: 'search', in: 'query', schema: { type: 'string', maxLength: 200 } },
        { name: 'categoryId', in: 'query', schema: { type: 'string' } },
        { name: 'subcategoryId', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'inactive'] } },
        { name: 'isFeatured', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
      ],
      responses: {
        '200': { description: 'Paginated list', content: jsonSuccessAdminProductList },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/admin/products/{productId}`]: {
    get: {
      tags: ['Products (Admin)'],
      summary: 'Get product by id or code (PR-###)',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/productId' }],
      responses: {
        '200': { description: 'Product', content: jsonSuccessAdminProduct },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    patch: {
      tags: ['Products (Admin)'],
      summary: 'Update product',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/productId' }],
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/UpdateProductRequest' } },
        },
      },
      responses: {
        '200': { description: 'Updated', content: jsonSuccessAdminProduct },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      tags: ['Products (Admin)'],
      summary: 'Soft-delete product',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/productId' }],
      responses: {
        '200': {
          description: 'Deleted',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  data: { nullable: true },
                  meta: { type: 'object' },
                },
              },
            },
          },
        },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/admin/products/{productId}/status`]: {
    patch: {
      tags: ['Products (Admin)'],
      summary: 'Update product status',
      security: accessTokenSecurity,
      parameters: [{ $ref: '#/components/parameters/productId' }],
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/ProductStatusRequest' } },
        },
      },
      responses: {
        '200': { description: 'Status updated', content: jsonSuccessAdminProduct },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/public/products`]: {
    get: {
      tags: ['Products (Public)'],
      summary: 'List active products (paginated)',
      description:
        'Returns only `status=active` products, ordered by `sortOrder` then `name`. Note: global API guard may still require JWT unless `public/products` is added to the public path allowlist.',
      security: [],
      parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'perPage', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
        { name: 'search', in: 'query', schema: { type: 'string', maxLength: 200 } },
        { name: 'categoryId', in: 'query', schema: { type: 'string' } },
        { name: 'subcategoryId', in: 'query', schema: { type: 'string' } },
        { name: 'isFeatured', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
      ],
      responses: {
        '200': { description: 'Paginated list', content: jsonSuccessPublicProductList },
      },
    },
  },
  [`${API_PREFIX}/public/products/{slug}`]: {
    get: {
      tags: ['Products (Public)'],
      summary: 'Get active product by slug',
      security: [],
      parameters: [{ $ref: '#/components/parameters/productSlug' }],
      responses: {
        '200': { description: 'Product', content: jsonSuccessPublicProduct },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/admin/product-specifications`]: {
    post: {
      tags: ['Product Specifications (Admin)'],
      summary: 'Create specification configuration for a subcategory',
      security: accessTokenSecurity,
      responses: {
        '201': { description: 'Created' },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '409': { description: 'Duplicate subcategory configuration' },
      },
    },
    get: {
      tags: ['Product Specifications (Admin)'],
      summary: 'List specification configurations (paginated)',
      description:
        'Ordered by main category `sortOrder`, subcategory `sortOrder`, then subcategory name (not `updatedAt`).',
      security: accessTokenSecurity,
      parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'perPage', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'subcategoryId', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'inactive'] } },
      ],
      responses: {
        '200': { description: 'Paginated list' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/admin/product-specifications/subcategory/{subcategoryId}`]: {
    get: {
      tags: ['Product Specifications (Admin)'],
      summary: 'Get configuration by subcategory id',
      security: accessTokenSecurity,
      parameters: [
        {
          name: 'subcategoryId',
          in: 'path',
          required: true,
          schema: { type: 'string', pattern: '^[a-f\\d]{24}$' },
        },
      ],
      responses: {
        '200': { description: 'Configuration' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/admin/product-specifications/{id}`]: {
    get: {
      tags: ['Product Specifications (Admin)'],
      summary: 'Get configuration by id',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Configuration' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    patch: {
      tags: ['Product Specifications (Admin)'],
      summary: 'Update configuration attributes',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Updated' },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      tags: ['Product Specifications (Admin)'],
      summary: 'Soft-delete configuration',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Deleted' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/admin/product-specifications/{id}/status`]: {
    patch: {
      tags: ['Product Specifications (Admin)'],
      summary: 'Update configuration status',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Status updated' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/admin/product-packaging`]: {
    get: {
      tags: ['Product Packaging (Admin)'],
      summary: 'List packaging options',
      description:
        'Results are always ordered by `sortOrder` ascending, then `packagingOption`. Each item includes `image`, `packagingImage`, `status`, and `showOnClient`. Filter with `?showOnClient=true|false`.',
      security: accessTokenSecurity,
      parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'perPage', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'packagingType', in: 'query', schema: { type: 'string' } },
        { name: 'unit', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'inactive'] } },
        { name: 'showOnClient', in: 'query', schema: { type: 'boolean' } },
      ],
      responses: {
        '200': { description: 'Paginated list' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
    post: {
      tags: ['Product Packaging (Admin)'],
      summary: 'Create packaging option',
      security: accessTokenSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateProductPackagingRequest' },
          },
        },
      },
      responses: {
        '201': { description: 'Created' },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '409': { description: 'Duplicate option' },
      },
    },
  },
  [`${API_PREFIX}/admin/product-packaging/active`]: {
    get: {
      tags: ['Product Packaging (Admin)'],
      summary: 'Packaging options with status active (admin pickers)',
      security: accessTokenSecurity,
      responses: {
        '200': { description: 'Active packaging options' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/admin/product-packaging/client`]: {
    get: {
      tags: ['Product Packaging (Admin)'],
      summary: 'Packaging for client/quotation UI (active + showOnClient)',
      security: accessTokenSecurity,
      responses: {
        '200': { description: 'Client-visible packaging options' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/admin/product-packaging/{id}`]: {
    get: {
      tags: ['Product Packaging (Admin)'],
      summary: 'Get packaging by id',
      description:
        'Detail includes `image`, `packagingImage`, `status`, and `showOnClient` (defaults to `false` for legacy rows).',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Packaging detail' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    put: {
      tags: ['Product Packaging (Admin)'],
      summary: 'Update packaging',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      requestBody: {
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/UpdateProductPackagingRequest' },
          },
        },
      },
      responses: {
        '200': { description: 'Updated' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      tags: ['Product Packaging (Admin)'],
      summary: 'Soft-delete packaging',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Deleted' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/admin/product-packaging/{id}/status`]: {
    patch: {
      tags: ['Product Packaging (Admin)'],
      summary: 'Update packaging status (admin visibility)',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Status updated' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/admin/product-packaging/{id}/show-on-client`]: {
    patch: {
      tags: ['Product Packaging (Admin)'],
      summary: 'Update showOnClient (client/quotation visibility)',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['showOnClient'],
              properties: { showOnClient: { type: 'boolean' } },
            },
          },
        },
      },
      responses: {
        '200': { description: 'Updated' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/business-categories`]: {
    get: {
      tags: ['Business Categories (Admin)'],
      summary: 'List business categories (paginated)',
      description:
        'Requires `business-categories` module `view` permission. Default order: `sortOrder` ascending, then `createdAt` descending. Pagination uses `meta.pagination` (`perPage` or alias `limit`).',
      security: accessTokenSecurity,
      parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'perPage', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'inactive'] } },
        {
          name: 'sortBy',
          in: 'query',
          schema: {
            type: 'string',
            enum: ['name', 'categoryCode', 'sortOrder', 'createdAt', 'updatedAt', 'status'],
            default: 'sortOrder',
          },
        },
        {
          name: 'sortOrder',
          in: 'query',
          description: 'Sort direction (asc or desc). When `sortBy=sortOrder`, server uses sortOrder asc + createdAt desc.',
          schema: { type: 'string', enum: ['asc', 'desc'], default: 'asc' },
        },
      ],
      responses: {
        '200': { description: 'Paginated list' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
    post: {
      tags: ['Business Categories (Admin)'],
      summary: 'Create business category',
      description:
        'Requires `business-categories` module `write` permission. `categoryCode` is generated (`HK-BCAT-0001`, …).',
      security: accessTokenSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateBusinessCategoryRequest' },
          },
        },
      },
      responses: {
        '201': { description: 'Created' },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '409': { description: 'Duplicate category name' },
      },
    },
  },
  [`${API_PREFIX}/business-categories/active`]: {
    get: {
      tags: ['Business Categories (Admin)'],
      summary: 'Active business categories (dropdown)',
      description: 'Active, non-deleted categories ordered by `sortOrder` then `name`.',
      security: accessTokenSecurity,
      responses: {
        '200': { description: 'Active categories' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/business-categories/{id}`]: {
    get: {
      tags: ['Business Categories (Admin)'],
      summary: 'Get business category by id',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Category detail' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    put: {
      tags: ['Business Categories (Admin)'],
      summary: 'Update business category',
      description: 'Requires `update` permission. `categoryCode` cannot be changed.',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/UpdateBusinessCategoryRequest' },
          },
        },
      },
      responses: {
        '200': { description: 'Updated' },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
        '409': { description: 'Duplicate category name' },
      },
    },
    delete: {
      tags: ['Business Categories (Admin)'],
      summary: 'Soft-delete business category',
      description:
        'Requires `delete` permission. Fails with 409 when referenced by active business contacts (check pending until business_contacts module exists).',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Deleted' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
        '409': { description: 'Category referenced by active contacts' },
      },
    },
  },
  [`${API_PREFIX}/business-categories/{id}/status`]: {
    patch: {
      tags: ['Business Categories (Admin)'],
      summary: 'Update business category status',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/BusinessCategoryStatusRequest' },
          },
        },
      },
      responses: {
        '200': { description: 'Status updated' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/business-contacts`]: {
    get: {
      tags: ['Business Contacts (Admin)'],
      summary: 'List business contacts (paginated)',
      description:
        'Includes populated `businessCategory`. Default sort: `createdAt` descending. Search matches contactCode, contactName, phoneNumber, and email.',
      security: accessTokenSecurity,
      parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'perPage', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'businessCategoryId', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'inactive'] } },
        {
          name: 'sortBy',
          in: 'query',
          schema: {
            type: 'string',
            enum: ['contactName', 'contactCode', 'phoneNumber', 'email', 'status', 'createdAt', 'updatedAt'],
            default: 'createdAt',
          },
        },
        {
          name: 'sortOrder',
          in: 'query',
          schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' },
        },
      ],
      responses: {
        '200': { description: 'Paginated list' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
    post: {
      tags: ['Business Contacts (Admin)'],
      summary: 'Create business contact',
      description: 'Requires active `businessCategoryId`. Generates `contactCode` (`HK-BC-0001`, …).',
      security: accessTokenSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateBusinessContactRequest' },
          },
        },
      },
      responses: {
        '201': { description: 'Created' },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/business-contacts/active`]: {
    get: {
      tags: ['Business Contacts (Admin)'],
      summary: 'Active business contacts (enquiry picker)',
      security: accessTokenSecurity,
      parameters: [
        { name: 'businessCategoryId', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        '200': { description: 'Active contacts with category summary' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/business-contacts/{id}`]: {
    get: {
      tags: ['Business Contacts (Admin)'],
      summary: 'Get business contact by id',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Contact detail' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    put: {
      tags: ['Business Contacts (Admin)'],
      summary: 'Update business contact',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/UpdateBusinessContactRequest' },
          },
        },
      },
      responses: {
        '200': { description: 'Updated' },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      tags: ['Business Contacts (Admin)'],
      summary: 'Soft-delete business contact',
      description: 'Fails with 409 when referenced by a non-deleted enquiry.',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Deleted' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
        '409': { description: 'Referenced by enquiry' },
      },
    },
  },
  [`${API_PREFIX}/business-contacts/{id}/status`]: {
    patch: {
      tags: ['Business Contacts (Admin)'],
      summary: 'Update business contact status',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/BusinessContactStatusRequest' },
          },
        },
      },
      responses: {
        '200': { description: 'Status updated' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/enquiries`]: {
    get: {
      tags: ['Enquiries (Admin)'],
      summary: 'List enquiries (paginated)',
      description:
        'Default sort: `enquiryDate` descending. Search matches enquiryNumber, clientName, and phoneNumber.',
      security: accessTokenSecurity,
      parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'perPage', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'clientId', in: 'query', schema: { type: 'string' } },
        {
          name: 'source',
          in: 'query',
          schema: {
            type: 'string',
            enum: [
              'whatsapp',
              'website',
              'instagram',
              'facebook',
              'email',
              'phone',
              'walk_in',
              'referral',
              'trade_exhibition',
              'other',
            ],
          },
        },
        {
          name: 'status',
          in: 'query',
          schema: { type: 'string', enum: ['new', 'in_progress', 'quotation_created', 'closed'] },
        },
        {
          name: 'purchaseStatus',
          in: 'query',
          schema: { type: 'string', enum: ['pending', 'purchased', 'not_purchased'] },
        },
        { name: 'enquiryDateFrom', in: 'query', schema: { type: 'string', format: 'date-time' } },
        { name: 'enquiryDateTo', in: 'query', schema: { type: 'string', format: 'date-time' } },
        {
          name: 'sortBy',
          in: 'query',
          schema: {
            type: 'string',
            enum: [
              'enquiryNumber',
              'enquiryDate',
              'clientName',
              'source',
              'status',
              'purchaseStatus',
              'createdAt',
              'updatedAt',
            ],
            default: 'enquiryDate',
          },
        },
        { name: 'sortOrder', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' } },
      ],
      responses: {
        '200': { description: 'Paginated list' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
    post: {
      tags: ['Enquiries (Admin)'],
      summary: 'Create enquiry',
      description:
        'Generates `enquiryNumber` (`HK-ENQ-0001`, …). Requires `source`. Supply `clientId` or manual `clientName` + `phoneNumber`.',
      security: accessTokenSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateEnquiryRequest' },
          },
        },
      },
      responses: {
        '201': { description: 'Created' },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/enquiries/statistics`]: {
    get: {
      tags: ['Enquiries (Admin)'],
      summary: 'Enquiry statistics',
      security: accessTokenSecurity,
      parameters: [
        { name: 'clientId', in: 'query', schema: { type: 'string' } },
        { name: 'source', in: 'query', schema: { type: 'string' } },
        { name: 'enquiryDateFrom', in: 'query', schema: { type: 'string', format: 'date-time' } },
        { name: 'enquiryDateTo', in: 'query', schema: { type: 'string', format: 'date-time' } },
      ],
      responses: {
        '200': { description: 'Aggregate counts and purchaseConversionRate' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/enquiries/client/{clientId}`]: {
    get: {
      tags: ['Enquiries (Admin)'],
      summary: 'Enquiries for a business contact',
      security: accessTokenSecurity,
      parameters: [
        { name: 'clientId', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'perPage', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
      ],
      responses: {
        '200': { description: 'Paginated client history' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/enquiries/{id}`]: {
    get: {
      tags: ['Enquiries (Admin)'],
      summary: 'Get enquiry by id',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Enquiry detail' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    put: {
      tags: ['Enquiries (Admin)'],
      summary: 'Update enquiry',
      description: 'Does not update purchase status (use PATCH purchase-status).',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/UpdateEnquiryRequest' },
          },
        },
      },
      responses: {
        '200': { description: 'Updated' },
        '400': { $ref: '#/components/responses/ValidationError' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      tags: ['Enquiries (Admin)'],
      summary: 'Soft-delete enquiry',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Deleted' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/enquiries/{id}/purchase-status`]: {
    patch: {
      tags: ['Enquiries (Admin)'],
      summary: 'Update purchase status',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/EnquiryPurchaseStatusRequest' },
          },
        },
      },
      responses: {
        '200': { description: 'Updated with audit fields' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/enquiries/{id}/notes`]: {
    get: {
      tags: ['Enquiries (Admin)'],
      summary: 'List internal notes',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Notes array' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    post: {
      tags: ['Enquiries (Admin)'],
      summary: 'Add internal note',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/EnquiryInternalNoteRequest' },
          },
        },
      },
      responses: {
        '201': { description: 'Note appended' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/enquiries/{id}/attachments/{attachmentId}`]: {
    delete: {
      tags: ['Enquiries (Admin)'],
      summary: 'Delete enquiry attachment',
      description: 'Removes metadata and deletes the object from storage.',
      security: accessTokenSecurity,
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
        {
          name: 'attachmentId',
          in: 'path',
          required: true,
          schema: { type: 'string', pattern: '^[a-f\\d]{24}$' },
        },
      ],
      responses: {
        '200': { description: 'Attachment removed' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/company-contents/privacy-policy`]: {
    get: {
      tags: ['Company Contents'],
      summary: 'Public privacy policy',
      description:
        'Returns the active default privacy policy when set; otherwise the most recently updated active policy. Visible policy lines only. No authentication.',
      responses: {
        '200': {
          description: 'Public privacy policy',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/PublicPrivacyPolicy' },
                },
              },
            },
          },
        },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/company-contents/terms`]: {
    get: {
      tags: ['Company Contents'],
      summary: 'Active terms & conditions templates',
      description:
        'All active, non-deleted `terms_conditions` templates. Visible terms only, in stored array order. Default templates first. Requires `company-contents` module `view` permission.',
      security: accessTokenSecurity,
      responses: {
        '200': {
          description: 'Template options',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  data: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/TermsTemplateOption' },
                  },
                },
              },
            },
          },
        },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
  },
  [`${API_PREFIX}/company-contents`]: {
    get: {
      tags: ['Company Contents'],
      summary: 'List company contents (paginated)',
      description:
        'Search by title; filter by `contentType`, `status`, `isDefault`. List items include `totalPolicies` or `totalTerms` by type. Requires `company-contents` `view`.',
      security: accessTokenSecurity,
      parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'perPage', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
        {
          name: 'contentType',
          in: 'query',
          schema: { type: 'string', enum: ['terms_conditions', 'privacy_policy'] },
        },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'inactive'] } },
        { name: 'isDefault', in: 'query', schema: { type: 'boolean' } },
        {
          name: 'sortBy',
          in: 'query',
          schema: {
            type: 'string',
            enum: ['title', 'contentType', 'status', 'sortOrder', 'createdAt', 'updatedAt'],
            default: 'sortOrder',
          },
        },
        { name: 'sortOrder', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'asc' } },
      ],
      responses: {
        '200': { description: 'Paginated company contents' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
      },
    },
    post: {
      tags: ['Company Contents'],
      summary: 'Create company content',
      description:
        'Creates privacy policy or terms & conditions. Structure is validated per `contentType`. Duplicate titles (case-insensitive) per type are rejected. Requires `company-contents` `write`.',
      security: accessTokenSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateCompanyContentRequest' },
          },
        },
      },
      responses: {
        '201': {
          description: 'Created',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  data: { $ref: '#/components/schemas/CompanyContent' },
                },
              },
            },
          },
        },
        '400': { description: 'Validation / structure error' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '409': { description: 'Duplicate title' },
      },
    },
  },
  [`${API_PREFIX}/company-contents/{contentId}`]: {
    get: {
      tags: ['Company Contents'],
      summary: 'Get company content by ID',
      security: accessTokenSecurity,
      parameters: [
        { name: 'contentId', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': {
          description: 'Detail',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { data: { $ref: '#/components/schemas/CompanyContent' } },
              },
            },
          },
        },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
    patch: {
      tags: ['Company Contents'],
      summary: 'Update company content',
      description: 'Replace policies/terms arrays when provided. Requires `company-contents` `update`.',
      security: accessTokenSecurity,
      parameters: [
        { name: 'contentId', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      requestBody: {
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/UpdateCompanyContentRequest' },
          },
        },
      },
      responses: {
        '200': { description: 'Updated' },
        '400': { description: 'Validation error' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
        '409': { description: 'Duplicate title' },
      },
    },
    delete: {
      tags: ['Company Contents'],
      summary: 'Soft-delete company content',
      security: accessTokenSecurity,
      parameters: [
        { name: 'contentId', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      responses: {
        '200': { description: 'Deleted' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/company-contents/{contentId}/status`]: {
    patch: {
      tags: ['Company Contents'],
      summary: 'Change status',
      description:
        'Inactive documents are not used for public/default selection. Default is managed per `contentType` via PATCH `.../default`.',
      security: accessTokenSecurity,
      parameters: [
        { name: 'contentId', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CompanyContentStatusRequest' },
          },
        },
      },
      responses: {
        '200': { description: 'Status updated' },
        '400': { description: 'Invalid request' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
  [`${API_PREFIX}/company-contents/{contentId}/default`]: {
    patch: {
      tags: ['Company Contents'],
      summary: 'Set or clear default terms template',
      description:
        'For `terms_conditions` or `privacy_policy`. At most one active default per content type; setting default clears other defaults of the same type transactionally.',
      security: accessTokenSecurity,
      parameters: [
        { name: 'contentId', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f\\d]{24}$' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CompanyContentDefaultRequest' },
          },
        },
      },
      responses: {
        '200': { description: 'Default updated' },
        '400': { description: 'Not terms template or inactive' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
      },
    },
  },
};