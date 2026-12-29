import type { Pagination, PartialPagination } from "@/types/shared";

// Fills in per_page, from and to when the API leaves them out: the table
// needs the page size, and from / to follow from it and the rows on the page
export function completePagination(
  meta: PartialPagination,
  rowCount: number,
  // What the request asked for (per_page in the query); 20 is the API default
  requestedPerPage?: unknown,
): Pagination {
  const perPage = meta.per_page ?? (Number(requestedPerPage) || 20);
  const from =
    meta.from ?? (rowCount ? (meta.current_page - 1) * perPage + 1 : 0);
  return {
    ...meta,
    per_page: perPage,
    from,
    to: meta.to ?? (rowCount ? from + rowCount - 1 : 0),
  };
}
