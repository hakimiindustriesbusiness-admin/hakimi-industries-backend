/** All protected operations require JWT from login `data.accessToken`. */
export const accessTokenSecurity = [{ accessToken: [] as string[] }];

export const openApiComponents = {
  securitySchemes: {
    accessToken: {
      type: 'http' as const,
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description:
        'Paste the JWT from POST /auth/login → response `data.accessToken`. Sent as Authorization: Bearer <token>. Valid 24 hours.',
    },
  },
  schemas: {
    ErrorResponse: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: {
          type: 'object',
          properties: {
            code: { type: 'string', example: 'USER_NOT_FOUND' },
            message: { type: 'string', example: 'User not found.' },
          },
        },
        meta: { type: 'object', additionalProperties: true },
      },
    },
    PaginationMeta: {
      type: 'object',
      properties: {
        totalItems: { type: 'integer', example: 100 },
        totalPages: { type: 'integer', example: 10 },
        currentPage: { type: 'integer', example: 1 },
        perPage: { type: 'integer', example: 10 },
        hasNextPage: { type: 'boolean', example: true },
        hasPreviousPage: { type: 'boolean', example: false },
      },
    },
    RoleSummary: {
      type: 'object',
      properties: {
        _id: { type: 'string', example: '507f1f77bcf86cd799439011' },
        name: { type: 'string', example: 'Admin' },
        slug: { type: 'string', example: 'admin' },
      },
    },
    ModulePermissionEntry: {
      type: 'object',
      required: ['module', 'read', 'write', 'view', 'delete', 'update'],
      properties: {
        module: { type: 'string', example: 'users' },
        read: { type: 'boolean', example: true },
        write: { type: 'boolean', example: true },
        view: { type: 'boolean', example: true },
        delete: { type: 'boolean', example: false },
        update: { type: 'boolean', example: false },
      },
    },
    RolePermissionsList: {
      type: 'array',
      description: 'Module permission entries. Required when isAllModuleAccessible is false.',
      items: { $ref: '#/components/schemas/ModulePermissionEntry' },
      example: [
        {
          module: 'users',
          read: true,
          write: true,
          view: true,
          delete: false,
          update: false,
        },
        {
          module: 'content',
          read: true,
          write: false,
          view: true,
          delete: false,
          update: false,
        },
      ],
    },
    PublicRole: {
      type: 'object',
      description: 'Role with module permissions or full access flag.',
      properties: {
        _id: { type: 'string', example: '507f1f77bcf86cd799439011' },
        name: { type: 'string', example: 'Admin' },
        slug: { type: 'string', example: 'admin' },
        description: { type: 'string' },
        isAllModuleAccessible: {
          type: 'boolean',
          example: false,
          description: 'When true, permissions must be null (access all modules).',
        },
        permissions: {
          nullable: true,
          allOf: [{ $ref: '#/components/schemas/RolePermissionsList' }],
        },
        isActive: { type: 'boolean', example: true },
        isDefault: {
          type: 'boolean',
          example: false,
          description: 'When true, at most one role in the system may be default.',
        },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    ProfileImage: {
      type: 'object',
      required: ['profileImageKey', 'profileImageURL'],
      properties: {
        profileImageKey: {
          type: 'string',
          description: 'From POST /media/upload (client sends module)',
          example: 'media/users/550e8400-e29b-41d4-a716-446655440000.jpg',
        },
        profileImageURL: {
          type: 'string',
          format: 'uri',
          description: 'Public URL for the object in the bucket (or CDN)',
        },
      },
    },
    MediaUploadData: {
      type: 'object',
      required: ['module', 'objectKey', 'objectURL'],
      properties: {
        module: { type: 'string', example: 'users' },
        objectKey: {
          type: 'string',
          example: 'media/users/550e8400-e29b-41d4-a716-446655440000.jpg',
        },
        objectURL: { type: 'string', format: 'uri' },
      },
    },
    DeleteMediaRequest: {
      type: 'object',
      required: ['objectKey'],
      properties: {
        objectKey: {
          type: 'string',
          description: 'Key returned from POST /media/upload',
        },
      },
    },
    Address: {
      type: 'object',
      properties: {
        addressLine1: { type: 'string' },
        addressLine2: { type: 'string' },
        city: { type: 'string' },
        state: { type: 'string' },
        country: { type: 'string' },
        postalCode: { type: 'string' },
      },
    },
    PublicUser: {
      type: 'object',
      description: 'Never includes password or hash fields.',
      properties: {
        _id: { type: 'string' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        email: { type: 'string', format: 'email' },
        phone: { type: 'string' },
        profileImage: { $ref: '#/components/schemas/ProfileImage' },
        address: { $ref: '#/components/schemas/Address' },
        roleId: { type: 'string' },
        role: { $ref: '#/components/schemas/RoleSummary' },
        isTemporaryPassword: { type: 'boolean' },
        passwordExpiresAt: { type: 'string', format: 'date-time', nullable: true },
        passwordChangedAt: { type: 'string', format: 'date-time', nullable: true },
        isActive: { type: 'boolean' },
        lastLoginAt: { type: 'string', format: 'date-time', nullable: true },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    LoginRequest: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string', format: 'password' },
      },
    },
    LoginResponseData: {
      type: 'object',
      required: ['user', 'accessToken', 'requiresPasswordChange'],
      properties: {
        user: { $ref: '#/components/schemas/PublicUser' },
        requiresPasswordChange: { type: 'boolean', example: false },
        accessToken: {
          type: 'string',
          description:
            'JWT for Swagger Authorize → accessToken. Copy from your login response only (no default token).',
        },
      },
    },
    PasswordChangeRequest: {
      type: 'object',
      required: ['currentPassword', 'password', 'confirmPassword'],
      properties: {
        currentPassword: { type: 'string', format: 'password' },
        password: {
          type: 'string',
          format: 'password',
          description:
            '8–128 chars, upper, lower, digit, special from @#$%&*!, no spaces.',
        },
        confirmPassword: { type: 'string', format: 'password' },
      },
    },
    CreateUserRequest: {
      type: 'object',
      required: ['firstName', 'lastName', 'email', 'roleId'],
      properties: {
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        email: { type: 'string', format: 'email' },
        phone: { type: 'string' },
        roleId: { type: 'string', description: 'MongoDB ObjectId of an active role' },
        profileImage: { $ref: '#/components/schemas/ProfileImage' },
        address: { $ref: '#/components/schemas/Address' },
      },
    },
    UpdateUserRequest: {
      type: 'object',
      properties: {
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        phone: { type: 'string' },
        profileImage: { $ref: '#/components/schemas/ProfileImage' },
        address: { $ref: '#/components/schemas/Address' },
      },
    },
    UserStatusRequest: {
      type: 'object',
      required: ['isActive'],
      properties: {
        isActive: { type: 'boolean' },
      },
    },
    CreateRoleRequest: {
      type: 'object',
      required: ['name', 'slug', 'isAllModuleAccessible'],
      properties: {
        name: { type: 'string', example: 'Sales Manager' },
        slug: { type: 'string', example: 'sales-manager' },
        description: { type: 'string' },
        isAllModuleAccessible: {
          type: 'boolean',
          example: false,
          description: 'If true, omit or set permissions to null.',
        },
        permissions: {
          nullable: true,
          allOf: [{ $ref: '#/components/schemas/RolePermissionsList' }],
        },
        isActive: { type: 'boolean', default: true },
        isDefault: { type: 'boolean', default: false },
      },
    },
    UpdateRoleRequest: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        isAllModuleAccessible: { type: 'boolean' },
        permissions: {
          nullable: true,
          allOf: [{ $ref: '#/components/schemas/RolePermissionsList' }],
        },
        isActive: { type: 'boolean' },
        isDefault: { type: 'boolean' },
      },
    },
  },
  parameters: {
    userId: {
      name: 'userId',
      in: 'path' as const,
      required: true,
      schema: { type: 'string', pattern: '^[a-f\\d]{24}$' },
      description: 'User MongoDB ObjectId',
    },
    roleId: {
      name: 'roleId',
      in: 'path' as const,
      required: true,
      schema: { type: 'string', pattern: '^[a-f\\d]{24}$' },
      description: 'Role MongoDB ObjectId',
    },
  },
  responses: {
    Unauthorized: {
      description: 'Missing or invalid authentication',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ErrorResponse' },
        },
      },
    },
    Forbidden: {
      description: 'Authenticated but not permitted',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ErrorResponse' },
        },
      },
    },
    ValidationError: {
      description: 'Invalid request input',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ErrorResponse' },
        },
      },
    },
    NotFound: {
      description: 'Resource not found',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ErrorResponse' },
        },
      },
    },
  },
};