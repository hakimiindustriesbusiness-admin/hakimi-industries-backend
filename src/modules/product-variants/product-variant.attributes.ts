import { createHash } from 'node:crypto';
import { AppError } from '../../shared/errors/AppError.js';
import type { SpecificationAttribute } from '../product-specifications/product-specification.types.js';
import { PRODUCT_VARIANT_ERROR_CODES } from './product-variant.constants.js';
import type { VariantAttributeValues } from './product-variant.types.js';

function normalizePrimitive(value: unknown): string | number | boolean | string[] {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    return value.trim();
  }
  if (Array.isArray(value)) {
    return value.map((v) => (typeof v === 'string' ? v.trim() : String(v))).sort();
  }
  throw new AppError(
    'Invalid attribute value type.',
    400,
    PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
  );
}

export function buildAttributeCombinationHash(values: VariantAttributeValues): string {
  const keys = Object.keys(values).sort();
  const canonical = keys.map((k) => [k, normalizePrimitive(values[k])]);
  const payload = JSON.stringify(canonical);
  return createHash('sha256').update(payload).digest('hex');
}

export function validateVariantAttributes(
  specAttributes: SpecificationAttribute[],
  rawInput: Record<string, unknown>,
  options: { allowInactiveKeys?: Set<string> } = {}
): VariantAttributeValues {
  const allowInactiveKeys = options.allowInactiveKeys ?? new Set<string>();
  const configByCode = new Map(specAttributes.map((a) => [a.code, a]));
  const result: VariantAttributeValues = {};

  for (const key of Object.keys(rawInput)) {
    if (!configByCode.has(key)) {
      throw new AppError(
        `Unknown attribute "${key}".`,
        400,
        PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
      );
    }
  }

  for (const attr of specAttributes) {
    if (!attr.isActive && !allowInactiveKeys.has(attr.code)) {
      if (rawInput[attr.code] !== undefined) {
        throw new AppError(
          `Attribute "${attr.code}" is not active.`,
          400,
          PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
        );
      }
      continue;
    }

    const hasValue = rawInput[attr.code] !== undefined && rawInput[attr.code] !== null;
    if (attr.required && attr.isActive && !hasValue) {
      throw new AppError(
        `Attribute "${attr.code}" is required.`,
        400,
        PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
      );
    }
    if (!hasValue) {
      continue;
    }

    let raw = rawInput[attr.code];
    if (attr.type === 'select' && Array.isArray(raw) && raw.length === 1 && typeof raw[0] === 'string') {
      raw = raw[0];
    }
    if (attr.type === 'multiselect' && typeof raw === 'string') {
      raw = [raw];
    }

    switch (attr.type) {
      case 'select': {
        if (typeof raw !== 'string') {
          throw new AppError(
            `Attribute "${attr.code}" must be a string.`,
            400,
            PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
          );
        }
        const value = raw.trim();
        const option = attr.options?.find((o) => o.value === value);
        if (!option) {
          throw new AppError(
            `Invalid value for attribute "${attr.code}".`,
            400,
            PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
          );
        }
        result[attr.code] = value;
        break;
      }
      case 'multiselect': {
        if (!Array.isArray(raw)) {
          throw new AppError(
            `Attribute "${attr.code}" must be an array.`,
            400,
            PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
          );
        }
        const values = raw.map((v) => (typeof v === 'string' ? v.trim() : '')).filter(Boolean);
        const uniq = new Set(values);
        if (uniq.size !== values.length) {
          throw new AppError(
            `Duplicate values in attribute "${attr.code}".`,
            400,
            PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
          );
        }
        if (values.length > 1) {
          throw new AppError(
            `Attribute "${attr.code}" allows only one value per variant (e.g. one grade per SKU).`,
            400,
            PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
          );
        }
        for (const v of values) {
          if (!attr.options?.some((o) => o.value === v)) {
            throw new AppError(
              `Invalid value "${v}" for attribute "${attr.code}".`,
              400,
              PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
            );
          }
        }
        result[attr.code] = values.sort();
        break;
      }
      case 'number': {
        const num = typeof raw === 'number' ? raw : Number(raw);
        if (!Number.isFinite(num)) {
          throw new AppError(
            `Attribute "${attr.code}" must be a number.`,
            400,
            PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
          );
        }
        if (attr.min !== undefined && num < attr.min) {
          throw new AppError(
            `Attribute "${attr.code}" must be at least ${attr.min}.`,
            400,
            PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
          );
        }
        if (attr.max !== undefined && num > attr.max) {
          throw new AppError(
            `Attribute "${attr.code}" must be at most ${attr.max}.`,
            400,
            PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
          );
        }
        result[attr.code] = num;
        break;
      }
      case 'boolean': {
        if (typeof raw !== 'boolean') {
          throw new AppError(
            `Attribute "${attr.code}" must be a boolean.`,
            400,
            PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
          );
        }
        result[attr.code] = raw;
        break;
      }
      case 'text':
      case 'textarea': {
        if (typeof raw !== 'string') {
          throw new AppError(
            `Attribute "${attr.code}" must be a string.`,
            400,
            PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
          );
        }
        const text = raw.trim();
        if (attr.minLength !== undefined && text.length < attr.minLength) {
          throw new AppError(
            `Attribute "${attr.code}" is too short.`,
            400,
            PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
          );
        }
        if (attr.maxLength !== undefined && text.length > attr.maxLength) {
          throw new AppError(
            `Attribute "${attr.code}" is too long.`,
            400,
            PRODUCT_VARIANT_ERROR_CODES.INVALID_ATTRIBUTES
          );
        }
        result[attr.code] = text;
        break;
      }
      default:
        break;
    }
  }

  return result;
}