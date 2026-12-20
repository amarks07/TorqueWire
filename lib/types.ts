export type Source = { name: string; url?: string };

export type Post = {
  id: number;
  slug: string;
  title: string;
  dek: string;
  /** Markdown */
  body: string;
  category: string;
  author: string | null;
  aiAssisted: boolean;
  sources: Source[];
  imageUrl: string | null;
  /** Who took the photo, when it is a stock photo used because the post has none. */
  imageCredit?: { name: string; url?: string; source?: string } | null;
  publishedAt: string;
  score: number;
};

export type StockImage = {
  id: number;
  url: string;
  alt: string;
  credit: string;
  creditUrl: string | null;
  source: string;
  license: string;
};

/** What it takes to create or update a post. */
export type PostInput = Omit<Post, "id" | "score" | "publishedAt" | "imageCredit"> & { publishedAt: string | null };

export type FeedSort = "new" | "hot" | "top";
