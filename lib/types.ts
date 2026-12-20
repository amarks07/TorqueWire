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
  publishedAt: string;
  score: number;
};

/** What it takes to create or update a post. */
export type PostInput = Omit<Post, "id" | "score" | "publishedAt"> & { publishedAt: string | null };

export type FeedSort = "new" | "hot" | "top";
