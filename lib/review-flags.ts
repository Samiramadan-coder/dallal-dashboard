import type { BannedWord } from "@/types/categories";
import type { Review, ReviewFlag } from "@/types/reviews";

// The API sends no flags, so they're worked out from the reviews themselves

// This many reviews of one store within a day is a burst
const BURST_SIZE = 3;
const BURST_WINDOW = 24 * 60 * 60 * 1000;

// The ids of the reviews that are part of a burst
function findBursts(reviews: Review[]): Set<number> {
  const byStore = new Map<number, { id: number; at: number }[]>();
  for (const review of reviews) {
    if (!review.store) continue;
    const list = byStore.get(review.store.id) ?? [];
    list.push({ id: review.id, at: Date.parse(review.created_at) });
    byStore.set(review.store.id, list);
  }

  const burst = new Set<number>();
  for (const list of byStore.values()) {
    list.sort((a, b) => a.at - b.at);
    let start = 0;
    for (let end = 0; end < list.length; end++) {
      while (list[end].at - list[start].at > BURST_WINDOW) start++;
      if (end - start + 1 >= BURST_SIZE) {
        for (let i = start; i <= end; i++) burst.add(list[i].id);
      }
    }
  }
  return burst;
}

// Whole words only, in any script
function wordMatcher(words: string[]): RegExp | null {
  const escaped = words
    .map((word) => word.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .filter(Boolean);
  if (escaped.length === 0) return null;

  return new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${escaped.join("|")})(?![\\p{L}\\p{N}])`,
    "iu",
  );
}

export function findFlags(
  reviews: Review[],
  bannedWords: BannedWord[],
  // Country code → id, for the words banned in one country only
  countryIds: Map<string, number>,
): Map<number, ReviewFlag[]> {
  const bursts = findBursts(reviews);
  // A category's words are about its listings, not about reviews
  const general = bannedWords.filter((word) => word.category_id === null);

  const matchers = new Map<string, RegExp | null>();
  function matcherFor(country: string) {
    let matcher = matchers.get(country);
    if (matcher === undefined) {
      const id = countryIds.get(country);
      matcher = wordMatcher(
        general
          .filter((w) => w.country_id === null || w.country_id === id)
          .map((w) => w.word),
      );
      matchers.set(country, matcher);
    }
    return matcher;
  }

  return new Map(
    reviews.map((review) => {
      const flags: ReviewFlag[] = [];
      if (review.deal_id === null) flags.push("no_deal");
      if (review.flags?.includes("same_device")) flags.push("same_device");
      if (bursts.has(review.id)) flags.push("burst");
      const matcher = matcherFor(review.country?.toUpperCase() ?? "");
      if (review.text && matcher?.test(review.text)) flags.push("profanity");
      return [review.id, flags];
    }),
  );
}
