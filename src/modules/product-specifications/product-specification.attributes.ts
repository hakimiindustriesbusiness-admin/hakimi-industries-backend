import { AppError } from '../../shared/errors/AppError.js';
import { slugifyName } from '../../shared/utils/slug.js';
import {
  MIN_MAX_FIELD_TYPES,
  MIN_MAX_LENGTH_FIELD_TYPES,
  OPTION_FIELD_TYPES,
  PLACEHOLDER_FIELD_TYPES,
  PRODUCT_SPECIFICATION_ERROR_CODES,
  UNIT_FIELD_TYPES,
  type AttributeType,
} from './product-specification.constants.js';
import type {
  SpecificationAttribute,
  SpecificationAttributeInput,
  SpecificationOption,
} from './product-specification.types.js';

const CODE_PATTERN = /^[a-z][a-z0-9_]{0,63}$/;

function attributeCodeFromLabel(label: string): string {
  const base = slugifyName(label).replace(/-/g, '_');
  if (!base || !CODE_PATTERN.test(base)) {
    throw new AppError(
      `Label "${label}" cannot be converted to a valid attribute code.`,
      400,
      PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_ATTRIBUTES
    );
  }
  return base;
}

function allocateUniqueAttributeCodes(labels: string[]): string[] {
  const used = new Set<string>();
  return labels.map((label) => {
    const base = attributeCodeFromLabel(label);
    let candidate = base;
    let n = 2;
    while (used.has(candidate)) {
      const suffix = `_${n}`;
      candidate = `${base.slice(0, Math.max(1, 64 - suffix.length))}${suffix}`;
      n += 1;
    }
    used.add(candidate);
    return candidate;
  });
}

function normalizeOptions(options: SpecificationOption[] | undefined): SpecificationOption[] | undefined {
  if (!options?.length) return undefined;
  return options.map((o) => ({
    label: o.label.trim(),
    displayLabel: o.displayLabel.trim(),
    value: o.value.trim(),
  }));
}

function assertUniqueOptionFields(
  options: SpecificationOption[],
  attributeLabel: string
): void {
  const seenValues = new Set<string>();
  const seenLabels = new Set<string>();
  for (const opt of options) {
    if (seenValues.has(opt.value)) {
      throw new AppError(
        `Duplicate option value "${opt.value}" in attribute "${attributeLabel}".`,
        400,
        PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_ATTRIBUTES
      );
    }
    if (seenLabels.has(opt.label.toLowerCase())) {
      throw new AppError(
        `Duplicate option label "${opt.label}" in attribute "${attributeLabel}".`,
        400,
        PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_ATTRIBUTES
      );
    }
    seenValues.add(opt.value);
    seenLabels.add(opt.label.toLowerCase());
  }
}

export function validateAndNormalizeAttributes(
  rawAttributes: SpecificationAttributeInput[]
): SpecificationAttribute[] {
  if (!rawAttributes.length) {
    throw new AppError(
      'At least one attribute is required.',
      400,
      PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_ATTRIBUTES
    );
  }

  const labels = rawAttributes.map((attr, index) => {
    const label = attr.label?.trim();
    if (!label) {
      throw new AppError(
        `Attribute at index ${index} requires a label.`,
        400,
        PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_ATTRIBUTES
      );
    }
    return label;
  });

  const codes = allocateUniqueAttributeCodes(labels);

  const normalized: SpecificationAttribute[] = rawAttributes.map((attr, index) => {
    const label = labels[index]!;
    const code = codes[index]!;
    const type = attr.type as AttributeType;
    const sortOrder =
      typeof attr.sortOrder === 'number' && Number.isFinite(attr.sortOrder)
        ? Math.max(0, Math.min(9999, Math.trunc(attr.sortOrder)))
        : index + 1;

    const options = normalizeOptions(attr.options?.length ? attr.options : undefined);
    if (OPTION_FIELD_TYPES.has(type)) {
      if (!options?.length) {
        throw new AppError(
          `Attribute "${label}" of type ${type} requires at least one option.`,
          400,
          PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_ATTRIBUTES
        );
      }
      assertUniqueOptionFields(options, label);
    } else if (options?.length) {
      throw new AppError(
        `Attribute "${label}" of type ${type} must not include options.`,
        400,
        PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_ATTRIBUTES
      );
    }

    let unit: string | undefined;
    if (attr.unit?.trim()) {
      if (!UNIT_FIELD_TYPES.has(type)) {
        throw new AppError(
          `Attribute "${label}" of type ${type} must not include unit.`,
          400,
          PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_ATTRIBUTES
        );
      }
      unit = attr.unit.trim();
    }

    let placeholder: string | undefined;
    if (attr.placeholder?.trim()) {
      if (!PLACEHOLDER_FIELD_TYPES.has(type)) {
        throw new AppError(
          `Attribute "${label}" of type ${type} must not include placeholder.`,
          400,
          PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_ATTRIBUTES
        );
      }
      placeholder = attr.placeholder.trim();
    }

    let min: number | undefined;
    let max: number | undefined;
    if (attr.min !== undefined || attr.max !== undefined) {
      if (!MIN_MAX_FIELD_TYPES.has(type)) {
        throw new AppError(
          `Attribute "${label}" of type ${type} must not include min or max.`,
          400,
          PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_ATTRIBUTES
        );
      }
      if (attr.min !== undefined) min = attr.min;
      if (attr.max !== undefined) max = attr.max;
      if (min !== undefined && max !== undefined && min > max) {
        throw new AppError(
          `Attribute "${label}" has min greater than max.`,
          400,
          PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_ATTRIBUTES
        );
      }
    }

    let minLength: number | undefined;
    let maxLength: number | undefined;
    if (attr.minLength !== undefined || attr.maxLength !== undefined) {
      if (!MIN_MAX_LENGTH_FIELD_TYPES.has(type)) {
        throw new AppError(
          `Attribute "${label}" of type ${type} must not include minLength or maxLength.`,
          400,
          PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_ATTRIBUTES
        );
      }
      if (attr.minLength !== undefined) {
        minLength = Math.max(0, Math.trunc(attr.minLength));
      }
      if (attr.maxLength !== undefined) {
        maxLength = Math.max(0, Math.trunc(attr.maxLength));
      }
      if (minLength !== undefined && maxLength !== undefined && minLength > maxLength) {
        throw new AppError(
          `Attribute "${label}" has minLength greater than maxLength.`,
          400,
          PRODUCT_SPECIFICATION_ERROR_CODES.INVALID_ATTRIBUTES
        );
      }
    }

    return {
      code,
      label,
      type,
      required: Boolean(attr.required),
      sortOrder,
      isActive: attr.isActive !== false,
      ...(options ? { options } : {}),
      ...(unit ? { unit } : {}),
      ...(placeholder ? { placeholder } : {}),
      ...(min !== undefined ? { min } : {}),
      ...(max !== undefined ? { max } : {}),
      ...(minLength !== undefined ? { minLength } : {}),
      ...(maxLength !== undefined ? { maxLength } : {}),
    };
  });

  normalized.sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code));
  return normalized;
}