import type { Localized } from "./pages";

export const HELP_TOPICS = [
  "account",
  "buying",
  "selling",
  "stores",
  "payments",
  "verification",
  "safety",
  "other",
] as const;
export type HelpTopic = (typeof HELP_TOPICS)[number];

// GET /admin/help-articles (catalog.view): published and drafts. The
// topic is translated here, so the API's `topic_label` isn't read
export type HelpArticle = {
  id: number;
  slug: string;
  topic: HelpTopic;
  title: Localized;
  body: Localized;
  sort: number;
  is_published: boolean;
  updated_at?: string;
};

export type HelpArticleInput = Omit<HelpArticle, "id" | "updated_at">;

// Lower case words joined by dashes, as the API requires
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
