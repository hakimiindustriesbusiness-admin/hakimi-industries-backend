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
    CategoryImage: {
      type: 'object',
      required: ['key', 'url', 'alt'],
      description:
        'Upload via POST /media/upload with module=categories. Persisted url is derived from key (S3/CDN).',
      properties: {
        key: {
          type: 'string',
          example: 'media/categories/550e8400-e29b-41d4-a716-446655440000.webp',
        },
        url: { type: 'string', format: 'uri' },
        alt: { type: 'string', example: 'Screws category' },
      },
    },
    PublicCategory: {
      type: 'object',
      properties: {
        _id: { type: 'string' },
        code: {
          type: 'string',
          example: 'CA-001',
          description: 'Business id: CA-### main, SC-### subcategory (auto-assigned).',
        },
        name: { type: 'string' },
        slug: { type: 'string' },
        description: { type: 'string' },
        parentId: { type: 'string', nullable: true },
        image: { nullable: true, allOf: [{ $ref: '#/components/schemas/CategoryImage' }] },
        isActive: { type: 'boolean' },
        sortOrder: { type: 'integer' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    CreateCategoryRequest: {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        parentId: { type: 'string', nullable: true, description: 'null for main category' },
        sortOrder: { type: 'integer', default: 1 },
        image: { $ref: '#/components/schemas/CategoryImage' },
      },
    },
    UpdateCategoryRequest: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        parentId: { type: 'string', nullable: true },
        sortOrder: { type: 'integer' },
        image: {
          nullable: true,
          allOf: [{ $ref: '#/components/schemas/CategoryImage' }],
        },
      },
    },
    CategoryStatusRequest: {
      type: 'object',
      required: ['isActive'],
      properties: { isActive: { type: 'boolean' } },
    },
    CategoryParentSummary: {
      type: 'object',
      properties: {
        _id: { type: 'string' },
        code: { type: 'string', example: 'CA-001' },
        name: { type: 'string' },
        slug: { type: 'string' },
      },
    },
    PublicCategoryDetail: {
      allOf: [
        { $ref: '#/components/schemas/PublicCategory' },
        {
          type: 'object',
          properties: {
            parent: {
              nullable: true,
              allOf: [{ $ref: '#/components/schemas/CategoryParentSummary' }],
            },
            subcategoryCount: { type: 'integer', description: 'Present on main categories.' },
          },
        },
      ],
    },
    PublicCategoryBySlug: {
      allOf: [
        { $ref: '#/components/schemas/PublicCategory' },
        {
          type: 'object',
          properties: {
            parent: {
              nullable: true,
              allOf: [{ $ref: '#/components/schemas/CategoryParentSummary' }],
            },
            subcategories: {
              type: 'array',
              items: { $ref: '#/components/schemas/PublicSubcategoryNode' },
            },
          },
        },
      ],
    },
    PublicCategoryTreeNode: {
      type: 'object',
      properties: {
        _id: { type: 'string' },
        code: { type: 'string', example: 'CA-001' },
        name: { type: 'string' },
        slug: { type: 'string' },
        description: { type: 'string' },
        image: { nullable: true, allOf: [{ $ref: '#/components/schemas/CategoryImage' }] },
        sortOrder: { type: 'integer' },
        subcategories: {
          type: 'array',
          items: { $ref: '#/components/schemas/PublicSubcategoryNode' },
        },
      },
    },
    PublicSubcategoryNode: {
      type: 'object',
      properties: {
        _id: { type: 'string' },
        code: { type: 'string', example: 'SC-001' },
        name: { type: 'string' },
        slug: { type: 'string' },
        description: { type: 'string' },
        image: { nullable: true, allOf: [{ $ref: '#/components/schemas/CategoryImage' }] },
        sortOrder: { type: 'integer' },
      },
    },
    ProductImage: {
      type: 'object',
      required: ['key', 'url', 'alt'],
      description:
        'Upload via POST /media/upload with module=products. Persisted url is derived from key (S3/CDN).',
      properties: {
        key: {
          type: 'string',
          example: 'media/products/550e8400-e29b-41d4-a716-446655440000.webp',
        },
        url: { type: 'string', format: 'uri' },
        alt: { type: 'string', example: 'SS Phillips Pan Head Screw' },
      },
    },
    ProductGalleryImage: {
      allOf: [
        { $ref: '#/components/schemas/ProductImage' },
        {
          type: 'object',
          required: ['sortOrder'],
          properties: { sortOrder: { type: 'integer', example: 1 } },
        },
      ],
    },
    ProductSeo: {
      type: 'object',
      required: ['metaTitle', 'metaDescription'],
      properties: {
        metaTitle: { type: 'string' },
        metaDescription: { type: 'string' },
        metaKeywords: { type: 'array', items: { type: 'string' } },
      },
    },
    CreateProductRequest: {
      type: 'object',
      required: [
        'name',
        'categoryId',
        'subcategoryId',
        'shortDescription',
        'fullDescription',
        'thumbnailImage',
        'seo',
      ],
      properties: {
        name: { type: 'string' },
        categoryId: { type: 'string' },
        subcategoryId: { type: 'string' },
        shortDescription: { type: 'string' },
        fullDescription: { type: 'string' },
        thumbnailImage: { $ref: '#/components/schemas/ProductImage' },
        galleryImages: {
          type: 'array',
          items: { $ref: '#/components/schemas/ProductGalleryImage' },
        },
        status: { type: 'string', enum: ['active', 'inactive'], default: 'active' },
        sortOrder: { type: 'integer', default: 1 },
        isFeatured: { type: 'boolean', default: false },
        hsnCode: { type: 'string', nullable: true, example: '73181500' },
        gstApplicable: { type: 'boolean', default: true },
        gstType: { type: 'string', enum: ['percentage', 'number'], default: 'percentage' },
        gstValue: { type: 'number', minimum: 0, default: 0, example: 18 },
        seo: { $ref: '#/components/schemas/ProductSeo' },
      },
    },
    UpdateProductRequest: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        categoryId: { type: 'string' },
        subcategoryId: { type: 'string' },
        shortDescription: { type: 'string' },
        fullDescription: { type: 'string' },
        thumbnailImage: { $ref: '#/components/schemas/ProductImage' },
        galleryImages: {
          type: 'array',
          items: { $ref: '#/components/schemas/ProductGalleryImage' },
        },
        status: { type: 'string', enum: ['active', 'inactive'] },
        sortOrder: { type: 'integer' },
        isFeatured: { type: 'boolean' },
        hsnCode: { type: 'string', nullable: true },
        gstApplicable: { type: 'boolean' },
        gstType: { type: 'string', enum: ['percentage', 'number'] },
        gstValue: { type: 'number', minimum: 0 },
        seo: { $ref: '#/components/schemas/ProductSeo' },
      },
    },
    ProductStatusRequest: {
      type: 'object',
      required: ['status'],
      properties: { status: { type: 'string', enum: ['active', 'inactive'] } },
    },
    PublicProduct: {
      type: 'object',
      description: 'Active catalog product (public and admin base fields).',
      properties: {
        _id: { type: 'string' },
        name: { type: 'string' },
        slug: { type: 'string' },
        categoryId: { type: 'string' },
        subcategoryId: { type: 'string' },
        shortDescription: { type: 'string' },
        fullDescription: { type: 'string' },
        productCode: {
          type: 'string',
          example: 'PR-001',
          description: 'Auto-assigned business id on create.',
        },
        thumbnailImage: { $ref: '#/components/schemas/ProductImage' },
        galleryImages: {
          type: 'array',
          items: { $ref: '#/components/schemas/ProductGalleryImage' },
        },
        status: { type: 'string', enum: ['active', 'inactive'] },
        sortOrder: { type: 'integer' },
        isFeatured: { type: 'boolean' },
        hsnCode: { type: 'string', nullable: true, example: '73181500' },
        gstApplicable: { type: 'boolean' },
        gstType: { type: 'string', enum: ['percentage', 'number'] },
        gstValue: { type: 'number', minimum: 0 },
        seo: { $ref: '#/components/schemas/ProductSeo' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    AdminProduct: {
      allOf: [
        { $ref: '#/components/schemas/PublicProduct' },
        {
          type: 'object',
          properties: {
            isDeleted: { type: 'boolean' },
            createdBy: { type: 'string', nullable: true },
            updatedBy: { type: 'string', nullable: true },
          },
        },
      ],
    },
    HealthData: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['ok', 'degraded'] },
        database: { type: 'string', enum: ['connected', 'disconnected'] },
      },
    },
    BootstrapRequest: {
      type: 'object',
      required: ['role', 'user'],
      description:
        'Only allowed when the user collection is empty and ALLOW_BOOTSTRAP is enabled.',
      properties: {
        role: { $ref: '#/components/schemas/CreateRoleRequest' },
        user: {
          type: 'object',
          required: ['firstName', 'lastName', 'email', 'password'],
          properties: {
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            email: { type: 'string', format: 'email' },
            password: { type: 'string', format: 'password', minLength: 8 },
          },
        },
      },
    },
    BootstrapResponseData: {
      type: 'object',
      properties: {
        role: { $ref: '#/components/schemas/PublicRole' },
        user: { $ref: '#/components/schemas/PublicUser' },
      },
    },
    PackagingImage: {
      type: 'object',
      required: ['key', 'url', 'alt'],
      description: 'Upload via POST /media/upload with module=product-packaging.',
      properties: {
        key: { type: 'string', example: 'media/product-packaging/550e8400-e29b-41d4-a716-446655440000.webp' },
        url: { type: 'string', format: 'uri' },
        alt: { type: 'string', example: '1 KG screw packaging packet' },
      },
    },
    CreateProductPackagingRequest: {
      type: 'object',
      required: ['packagingOption', 'packagingType', 'quantity', 'unit', 'packagingImage'],
      properties: {
        packagingOption: { type: 'string', example: '1 KG' },
        packagingType: {
          type: 'string',
          enum: ['Packet', 'Bag', 'Box', 'Carton', 'Pouch', 'Drum', 'Bucket', 'Bundle', 'Other'],
        },
        customPackagingType: { type: 'string' },
        quantity: { type: 'number', example: 1 },
        unit: {
          type: 'string',
          enum: ['kg', 'gram', 'pieces', 'dozen', 'meter', 'litre', 'roll', 'set', 'other'],
        },
        customUnit: { type: 'string' },
        packagingImage: { $ref: '#/components/schemas/PackagingImage' },
        sortOrder: { type: 'integer', default: 1 },
        status: { type: 'string', enum: ['active', 'inactive'], default: 'active' },
        showOnClient: { type: 'boolean', default: false },
        isStandard: { type: 'boolean', default: false },
      },
    },
    UpdateProductPackagingRequest: {
      type: 'object',
      properties: {
        packagingOption: { type: 'string' },
        packagingType: { type: 'string' },
        customPackagingType: { type: 'string' },
        quantity: { type: 'number' },
        unit: { type: 'string' },
        customUnit: { type: 'string' },
        packagingImage: { $ref: '#/components/schemas/PackagingImage' },
        sortOrder: { type: 'integer' },
        status: { type: 'string', enum: ['active', 'inactive'] },
        showOnClient: { type: 'boolean' },
        isStandard: { type: 'boolean' },
      },
    },
    BusinessCategory: {
      type: 'object',
      properties: {
        _id: { type: 'string' },
        categoryCode: { type: 'string', example: 'HK-BCAT-0001' },
        name: { type: 'string', example: 'Fastener Supplier' },
        description: { type: 'string' },
        sortOrder: { type: 'integer', example: 1 },
        status: { type: 'string', enum: ['active', 'inactive'] },
        isDeleted: { type: 'boolean' },
        createdBy: { type: 'string' },
        updatedBy: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    CreateBusinessCategoryRequest: {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string', example: 'Fastener Supplier' },
        description: { type: 'string' },
        sortOrder: { type: 'integer', minimum: 0, default: 1 },
        status: { type: 'string', enum: ['active', 'inactive'], default: 'active' },
      },
    },
    UpdateBusinessCategoryRequest: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        sortOrder: { type: 'integer', minimum: 0 },
        status: { type: 'string', enum: ['active', 'inactive'] },
      },
    },
    BusinessCategoryStatusRequest: {
      type: 'object',
      required: ['status'],
      properties: {
        status: { type: 'string', enum: ['active', 'inactive'] },
      },
    },
    BusinessCategorySummary: {
      type: 'object',
      properties: {
        _id: { type: 'string' },
        categoryCode: { type: 'string', example: 'HK-BCAT-0011' },
        name: { type: 'string', example: 'Client' },
        status: { type: 'string', enum: ['active', 'inactive'] },
      },
    },
    BusinessContact: {
      type: 'object',
      properties: {
        _id: { type: 'string' },
        contactCode: { type: 'string', example: 'HK-BC-0001' },
        contactName: { type: 'string' },
        phoneNumber: { type: 'string' },
        email: { type: 'string', format: 'email' },
        businessCategoryId: { type: 'string' },
        businessCategory: { $ref: '#/components/schemas/BusinessCategorySummary' },
        status: { type: 'string', enum: ['active', 'inactive'] },
        isDeleted: { type: 'boolean' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    CreateBusinessContactRequest: {
      type: 'object',
      required: ['contactName', 'phoneNumber', 'businessCategoryId'],
      properties: {
        contactName: { type: 'string', example: 'Rahul Patel' },
        phoneNumber: { type: 'string', example: '+91 9876543210' },
        businessCategoryId: { type: 'string' },
        email: { type: 'string', format: 'email' },
        status: { type: 'string', enum: ['active', 'inactive'], default: 'active' },
      },
    },
    UpdateBusinessContactRequest: {
      type: 'object',
      properties: {
        contactName: { type: 'string' },
        phoneNumber: { type: 'string' },
        businessCategoryId: { type: 'string' },
        email: { type: 'string', format: 'email' },
        status: { type: 'string', enum: ['active', 'inactive'] },
      },
    },
    BusinessContactStatusRequest: {
      type: 'object',
      required: ['status'],
      properties: {
        status: { type: 'string', enum: ['active', 'inactive'] },
      },
    },
    CompanyContentLineEntry: {
      type: 'object',
      required: ['line', 'isVisible'],
      properties: {
        _id: { type: 'string' },
        line: { type: 'string', description: 'Single line of policy or term text' },
        isVisible: { type: 'boolean', default: true },
      },
    },
    CompanyContentPolicyEntry: {
      allOf: [{ $ref: '#/components/schemas/CompanyContentLineEntry' }],
    },
    CompanyContentTermEntry: {
      allOf: [{ $ref: '#/components/schemas/CompanyContentLineEntry' }],
    },
    CompanyContent: {
      type: 'object',
      properties: {
        _id: { type: 'string' },
        contentType: { type: 'string', enum: ['terms_conditions', 'privacy_policy'] },
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        isDefault: { type: 'boolean' },
        policies: {
          type: 'array',
          items: { $ref: '#/components/schemas/CompanyContentPolicyEntry' },
        },
        terms: {
          type: 'array',
          items: { $ref: '#/components/schemas/CompanyContentTermEntry' },
        },
        totalPolicies: { type: 'integer', description: 'Present when contentType is privacy_policy' },
        totalTerms: { type: 'integer', description: 'Present when contentType is terms_conditions' },
        status: { type: 'string', enum: ['active', 'inactive'] },
        sortOrder: { type: 'integer' },
        isDeleted: { type: 'boolean' },
        createdBy: { type: 'string' },
        updatedBy: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    CreateCompanyContentRequest: {
      type: 'object',
      required: ['contentType', 'title'],
      properties: {
        contentType: { type: 'string', enum: ['terms_conditions', 'privacy_policy'] },
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        isDefault: { type: 'boolean', default: false },
        policies: {
          type: 'array',
          items: { $ref: '#/components/schemas/CompanyContentPolicyEntry' },
        },
        terms: {
          type: 'array',
          items: { $ref: '#/components/schemas/CompanyContentTermEntry' },
        },
        status: { type: 'string', enum: ['active', 'inactive'], default: 'active' },
        sortOrder: { type: 'integer', minimum: 0, default: 0 },
      },
    },
    UpdateCompanyContentRequest: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        policies: {
          type: 'array',
          items: { $ref: '#/components/schemas/CompanyContentPolicyEntry' },
        },
        terms: {
          type: 'array',
          items: { $ref: '#/components/schemas/CompanyContentTermEntry' },
        },
        status: { type: 'string', enum: ['active', 'inactive'] },
        sortOrder: { type: 'integer', minimum: 0 },
      },
    },
    CompanyContentStatusRequest: {
      type: 'object',
      required: ['status'],
      properties: {
        status: { type: 'string', enum: ['active', 'inactive'] },
      },
    },
    CompanyContentDefaultRequest: {
      type: 'object',
      required: ['isDefault'],
      properties: {
        isDefault: { type: 'boolean' },
      },
    },
    PublicPrivacyPolicy: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        policies: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              line: { type: 'string' },
            },
          },
        },
      },
    },
    TermsTemplateOption: {
      type: 'object',
      properties: {
        _id: { type: 'string' },
        title: { type: 'string' },
        isDefault: { type: 'boolean' },
        terms: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              line: { type: 'string' },
            },
          },
        },
      },
    },
    QuotationTermsSnapshot: {
      type: 'object',
      properties: {
        templateId: { type: 'string', nullable: true },
        templateName: { type: 'string', nullable: true },
        terms: {
          type: 'array',
          items: {
            type: 'object',
            required: ['line'],
            properties: {
              line: { type: 'string' },
            },
          },
        },
      },
    },
    QuotationPrivacyPolicySnapshot: {
      type: 'object',
      properties: {
        templateId: { type: 'string', nullable: true },
        templateName: { type: 'string', nullable: true },
        description: { type: 'string', nullable: true },
        policies: {
          type: 'array',
          items: {
            type: 'object',
            required: ['line'],
            properties: {
              line: { type: 'string' },
            },
          },
        },
      },
    },
    CreateEnquiryRequest: {
      type: 'object',
      required: ['source'],
      properties: {
        enquiryDate: { type: 'string', format: 'date-time' },
        clientId: { type: 'string', nullable: true },
        clientName: { type: 'string' },
        phoneNumber: { type: 'string' },
        email: { type: 'string', format: 'email' },
        source: {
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
        products: { type: 'array', items: { type: 'object' } },
        originalMessage: { type: 'string' },
        attachments: { type: 'array', items: { type: 'object' } },
        status: { type: 'string', enum: ['new', 'in_progress', 'closed'] },
      },
    },
    UpdateEnquiryRequest: {
      type: 'object',
      properties: {
        enquiryDate: { type: 'string', format: 'date-time' },
        clientId: { type: 'string', nullable: true },
        clientName: { type: 'string' },
        phoneNumber: { type: 'string' },
        email: { type: 'string', format: 'email' },
        source: { type: 'string' },
        products: { type: 'array', items: { type: 'object' } },
        originalMessage: { type: 'string' },
        status: { type: 'string', enum: ['new', 'in_progress', 'closed'] },
      },
    },
    EnquiryPurchaseStatusRequest: {
      type: 'object',
      required: ['purchaseStatus'],
      properties: {
        purchaseStatus: { type: 'string', enum: ['pending', 'purchased', 'not_purchased'] },
      },
    },
    EnquiryInternalNoteRequest: {
      type: 'object',
      required: ['message'],
      properties: {
        message: { type: 'string', maxLength: 5000 },
      },
    },
    ProductPackaging: {
      type: 'object',
      properties: {
        _id: { type: 'string' },
        packagingCode: { type: 'string', example: 'HK-PKG-0001' },
        packagingOption: { type: 'string' },
        packagingType: { type: 'string' },
        quantity: { type: 'number' },
        unit: { type: 'string' },
        packagingImage: { $ref: '#/components/schemas/PackagingImage' },
        image: { $ref: '#/components/schemas/PackagingImage' },
        sortOrder: { type: 'integer' },
        status: { type: 'string', enum: ['active', 'inactive'] },
        showOnClient: { type: 'boolean' },
        isStandard: { type: 'boolean', default: false },
        isDeleted: { type: 'boolean' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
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
    categoryId: {
      name: 'categoryId',
      in: 'path' as const,
      required: true,
      schema: { type: 'string' },
      description: 'Category MongoDB ObjectId or business code (CA-001 / SC-001)',
    },
    categorySlug: {
      name: 'slug',
      in: 'path' as const,
      required: true,
      schema: { type: 'string' },
      description: 'Category slug',
    },
    productId: {
      name: 'productId',
      in: 'path' as const,
      required: true,
      schema: { type: 'string' },
      description: 'Product MongoDB ObjectId or business code (e.g. PR-001)',
    },
    productSlug: {
      name: 'slug',
      in: 'path' as const,
      required: true,
      schema: { type: 'string' },
      description: 'Product slug',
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