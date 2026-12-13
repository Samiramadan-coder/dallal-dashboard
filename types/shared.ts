export type Locale = "en" | "ar";

export type T = (key: string) => string;

export type Pagination = {
  current_page: number;
  from: number;
  last_page: number;
  per_page: number;
  to: number;
  total: number;
};

// The meta some lists answer: current_page, last_page and total for sure,
// the rest maybe. completePagination (lib/api/pagination) fills it in
export type PartialPagination = Pick<
  Pagination,
  "current_page" | "last_page" | "total"
> &
  Partial<Pagination>;

// Envelope every Laravel API response comes in
export type ApiResponse<T> = {
  success: boolean;
  message?: string | null;
  data: T;
};
