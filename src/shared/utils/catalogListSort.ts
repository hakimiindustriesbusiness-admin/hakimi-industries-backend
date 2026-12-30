import type { SortOrder } from 'mongoose';

export type CatalogListSort = Record<string, SortOrder>;

/** Default admin catalog list: low `sortOrder` first, then label, then id. */
export function catalogListSort(nameField = 'name'): CatalogListSort {
  return { sortOrder: 1, [nameField]: 1, _id: 1 };
}