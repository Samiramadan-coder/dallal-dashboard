import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { ForbiddenError } from "@/lib/api/errors";
import { completePagination } from "@/lib/api/pagination";
import { getBannedWords } from "@/lib/banned-words";
import { paginationQuery } from "@/components/common/data-table/search-params";
import type { ReviewsSearchParams } from "@/components/reviews/search-params";
import type {
  Review,
  ReviewFlag,
  ReviewsResponse,
  StoreRating,
} from "@/types/reviews";

// The most getAllReviews reads: 20 pages of 100
const ALL_PAGE_SIZE = 100;
const ALL_MAX_PAGES = 20;

function fetchReviews(query: QueryParams) {
  return api.get<ReviewsResponse>("/api/v1/admin/reviews", {
    query,
    next: { tags: ["reviews"] },
  });
}

// One page of reviews. `query` comes from reviewsApiQuery
// (components/reviews/search-params). reports.view
export async function getReviews(query: QueryParams) {
  const response = await fetchReviews(query);
  const reviews = response.data.data;

  const pagination = completePagination(
    response.data.meta,
    reviews.length,
    query.per_page,
  );

  return { reviews, pagination };
}

// Every review, for what the API can't do itself: search, flags and the
// ratings summary. `complete` is false when there are too many to read
export async function getAllReviews() {
  const first = await fetchReviews({ page: 1, per_page: ALL_PAGE_SIZE });
  const lastPage = first.data.meta.last_page;

  const rest = await Promise.all(
    Array.from({ length: Math.min(lastPage, ALL_MAX_PAGES) - 1 }, (_, index) =>
      fetchReviews({ page: index + 2, per_page: ALL_PAGE_SIZE }),
    ),
  );

  return {
    reviews: [first, ...rest].flatMap((response) => response.data.data),
    complete: lastPage <= ALL_MAX_PAGES,
  };
}

// The words behind the profanity flag; without access to them, no flag
export async function getReviewBannedWords() {
  try {
    return await getBannedWords();
  } catch (error) {
    if (error instanceof ForbiddenError) return [];
    throw error;
  }
}

// One page of the reviews matching every filter, search and flag included
export function searchReviews(
  all: Review[],
  params: ReviewsSearchParams,
  {
    flags,
    countryCode,
  }: {
    flags: Map<number, ReviewFlag[]>;
    // Of the chosen country
    countryCode: string | undefined;
  },
) {
  const q = params.q.trim().toLowerCase();
  const { flag } = params;

  const matching = all.filter(
    (review) =>
      (params.store === null || review.store?.id === params.store) &&
      (params.seller === null || review.seller_user_id === params.seller) &&
      (params.country === null ||
        review.country?.toUpperCase() === countryCode) &&
      (params.rating === null || review.rating <= params.rating) &&
      (params.visibility === "all" ||
        review.hidden === (params.visibility === "hidden")) &&
      (flag === "all" || (flags.get(review.id)?.includes(flag) ?? false)) &&
      (!q ||
        [review.store?.name, review.reviewer?.name, review.text].some((value) =>
          value?.toLowerCase().includes(q),
        )),
  );

  const { page, per_page } = paginationQuery(params);
  const lastPage = Math.max(1, Math.ceil(matching.length / per_page));
  const current = Math.min(page, lastPage);
  const reviews = matching.slice((current - 1) * per_page, current * per_page);

  const pagination = completePagination(
    { current_page: current, last_page: lastPage, total: matching.length },
    reviews.length,
    per_page,
  );

  return { reviews, pagination };
}

const average = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

// Every reviewed store with its rating before and after hidden reviews
export function rateStores(all: Review[]): StoreRating[] {
  const byStore = new Map<number, { name: string; reviews: Review[] }>();
  for (const review of all) {
    if (!review.store) continue;
    const entry = byStore.get(review.store.id) ?? {
      name: review.store.name,
      reviews: [],
    };
    entry.reviews.push(review);
    byStore.set(review.store.id, entry);
  }

  return [...byStore].map(([id, entry]) => {
    const visible = entry.reviews.filter((review) => !review.hidden);
    return {
      id,
      name: entry.name,
      reviews: entry.reviews.length,
      hidden: entry.reviews.length - visible.length,
      before: average(entry.reviews.map((review) => review.rating)),
      after: visible.length
        ? average(visible.map((review) => review.rating))
        : null,
    };
  });
}
