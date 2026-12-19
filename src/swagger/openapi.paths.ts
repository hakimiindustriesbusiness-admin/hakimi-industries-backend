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

export const openApiPaths = {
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
        'Multipart: `file` + `module` (folder under `media/`, e.g. `users`, `logo`). Stored as `media/<module>/<filename>`. JPEG, PNG, or WebP, max 5 MB.',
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
};