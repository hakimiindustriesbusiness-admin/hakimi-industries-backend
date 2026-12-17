import {
  DEFAULT_PAGE,
  DEFAULT_PER_PAGE,
  MAX_PER_PAGE,
} from '../constants.js';
import type { PaginationMeta } from '../response/response.js';

export function parsePagination(query: {
  page?: unknown;
  perPage?: unknown;
}): { page: number; perPage: number; skip: number } {
  let page = DEFAULT_PAGE;
  let perPage = DEFAULT_PER_PAGE;

  if (query.page !== undefined) {
    const p = Number(query.page);
    if (Number.isFinite(p) && p >= 1) page = Math.floor(p);
  }

  if (query.perPage !== undefined) {
    const pp = Number(query.perPage);
    if (Number.isFinite(pp) && pp >= 1) {
      perPage = Math.min(Math.floor(pp), MAX_PER_PAGE);
    }
  }

  const skip = (page - 1) * perPage;
  return { page, perPage, skip };
}

export function buildPaginationMeta(
  totalItems: number,
  page: number,
  perPage: number
): PaginationMeta {
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / perPage);
  return {
    totalItems,
    totalPages,
    currentPage: page,
    perPage,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1 && totalPages > 0,
  };
}