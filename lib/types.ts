export type Post = {
  id: number;
  slug: string;
  title: string;
  dek: string;
  body: string;
  category: string;
  author: string | null;
  aiAssisted: boolean;
  sources: { name: string; url: string }[];
  imageUrl: string | null;
  publishedAt: string;
  score: number;
};

export type FeedSort = "new" | "hot" | "top";
