export function normalizeBusinessCategoryName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}