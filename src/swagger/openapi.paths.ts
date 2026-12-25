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
        'When `tree=true`, response `data` is an array of `PublicCategoryTreeNode` (no pagination in meta). Otherwise paginated `PublicCategoryDetail` list.',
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
        {
          name: 'sort',
          in: 'query',
          schema: { type: 'string', enum: ['sortOrder', 'name', 'createdAt'], default: 'sortOrder' },
        },
        { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'asc' } },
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
      security: accessTokenSecurity,
      parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'perPage', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
        { name: 'search', in: 'query', schema: { type: 'string', maxLength: 200 } },
        { name: 'categoryId', in: 'query', schema: { type: 'string' } },
        { name: 'subcategoryId', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'inactive'] } },
        { name: 'isFeatured', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
        {
          name: 'sort',
          in: 'query',
          schema: {
            type: 'string',
            enum: ['sortOrder', 'name', 'createdAt', 'productCode'],
            default: 'sortOrder',
          },
        },
        { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'asc' } },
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
        'Returns only `status=active` products. Note: global API guard may still require JWT unless `public/products` is added to the public path allowlist.',
      security: [],
      parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'perPage', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
        { name: 'search', in: 'query', schema: { type: 'string', maxLength: 200 } },
        { name: 'categoryId', in: 'query', schema: { type: 'string' } },
        { name: 'subcategoryId', in: 'query', schema: { type: 'string' } },
        { name: 'isFeatured', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
        {
          name: 'sort',
          in: 'query',
          schema: {
            type: 'string',
            enum: ['sortOrder', 'name', 'createdAt', 'productCode'],
            default: 'sortOrder',
          },
        },
        { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'asc' } },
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
      security: accessTokenSecurity,
      parameters: [
        { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        { name: 'perPage', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'subcategoryId', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'inactive'] } },
        {
          name: 'sort',
          in: 'query',
          schema: { type: 'string', enum: ['updatedAt', 'createdAt', 'status'], default: 'updatedAt' },
        },
        { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' } },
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
};