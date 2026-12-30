import swaggerJSDoc from 'swagger-jsdoc';
import { env } from '../config/env.js';
import { openApiComponents } from './openapi.components.js';
import { openApiPaths } from './openapi.paths.js';

const options: swaggerJSDoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Hakimi Industries API',
      version: '1.0.0',
      description: [
        'Users and authentication module for the Hakimi Industries admin backend.',
        '',
        '**Authentication:** `Authorization: Bearer <accessToken>` where `accessToken` comes from POST `/auth/login` → `data.accessToken` (24h HS256 JWT, verified on every API except login and health).',
        '',
        '**Swagger:** 1) Call **POST /auth/login**. 2) Copy `data.accessToken` from the response. 3) Click **Authorize** → **accessToken** → paste token → Authorize. 4) Call other endpoints.',
        '',
        '**Frontend (Vite app):** After login, the browser sends the HttpOnly JWT cookie on `credentials: include` requests from origins listed in `CORS_ORIGINS` — no manual token in UI code. Swagger on this server must use **Authorize → accessToken** (cookie auth is not accepted from the docs origin).',
        '**CORS:** Use explicit allowed origins with `credentials: include` on the browser client.',
        '',
        '**Media:** POST `/media/upload` (`file`, `module` → `media/<module>/...`, e.g. users, categories, products, product-packaging, enquiries) and DELETE `/media` with `objectKey`.',
        '',
        'Out of scope (not implemented): refresh tokens, forgot/reset password, per-route role permission matrix.',
      ].join('\n'),
    },
    servers: [{ url: `http://localhost:${env.PORT}` }],
    tags: [
      { name: 'Health', description: 'Service health (no authentication)' },
      {
        name: 'Bootstrap',
        description: 'One-time setup when the database has no users (ALLOW_BOOTSTRAP)',
      },
      { name: 'Auth', description: 'Login, logout, session, password changes' },
      { name: 'Users', description: 'Admin user management (requires admin role slug)' },
      {
        name: 'Roles',
        description:
          'Role catalog and admin CRUD. Module permissions are enforced on categories and products routes.',
      },
      {
        name: 'Media',
        description: 'Shared S3 upload/delete (`media/<module>/<filename>`).',
      },
      {
        name: 'Categories (Admin)',
        description:
          'Category and subcategory management (`categories` module permissions: view, write, update, delete).',
      },
      {
        name: 'Categories (Public)',
        description: 'Read-only active category tree and slug lookup (no auth).',
      },
      {
        name: 'Products (Admin)',
        description:
          'Product catalog management (`products` module permissions: view, write, update, delete).',
      },
      {
        name: 'Products (Public)',
        description: 'Read-only active products list and slug detail (no auth).',
      },
      {
        name: 'Product Specifications (Admin)',
        description:
          'Subcategory specification field definitions (`product-specifications` module permissions).',
      },
      {
        name: 'Product Packaging (Admin)',
        description:
          'Per-variant packaging options (`product-packaging` module permissions). Upload images with `module=product-packaging`.',
      },
      {
        name: 'Business Categories (Admin)',
        description:
          'External business classifications for future business contacts (`business-categories` module permissions: view, write, update, delete).',
      },
      {
        name: 'Business Contacts (Admin)',
        description:
          'External business contacts linked to business categories (`business-contacts` module permissions: view, write, update, delete).',
      },
      {
        name: 'Enquiries (Admin)',
        description:
          'Customer enquiries with client snapshots, product requirements, attachments, and internal notes (`enquiries` module permissions: view, write, update, delete). Upload attachments with `module=enquiries`.',
      },
      {
        name: 'Quotations (Admin)',
        description:
          'Quotations with GST calculation, PDF versions (private S3), and delivery history (`quotations` module: view, write, update, delete). PDF/send require update permission.',
      },
      {
        name: 'Company Contents',
        description:
          'Privacy policy and terms & conditions templates (`company-contents` module). Public: GET `/company-contents/privacy-policy` (no auth).',
      },
    ],
    components: openApiComponents,
    paths: openApiPaths,
    security: [{ accessToken: [] as string[] }],
  },
  apis: [],
};

export type OpenApiSpec = {
  paths?: Record<string, unknown>;
  components?: {
    securitySchemes?: Record<string, unknown>;
  };
};

export const swaggerSpec = swaggerJSDoc(options) as OpenApiSpec;