export interface Topic {
  id: string;
  name: string;
  slug: string;
  keywords: string[];
  sources: ('news' | 'papers' | 'blogs')[];
  color: string;
  created_at: string;
}

export interface ArticleSource {
  name: string;
  url: string;
}

// A "Story" is one important development, potentially covered by multiple sources
export interface Story {
  id: string;
  topic_id: string;
  headline: string;
  summary: string;
  why_it_matters: string;
  sources: ArticleSource[];
  published_at: string;
  relevance_score: number;
  is_bookmarked: boolean;
  is_read: boolean;
  fetched_at: string;
}

// Legacy single-article type (kept for DB compat)
export interface Article {
  id: string;
  topic_id: string;
  title: string;
  url: string;
  source_name: string;
  published_at: string;
  summary: string;
  why_it_matters: string;
  sources_json?: string; // JSON array of ArticleSource
  is_bookmarked: boolean;
  is_read: boolean;
  relevance_score: number;
  fetched_at: string;
}

export interface ReadingProgress {
  date: string;
  articles_read: number;
  topic_id: string;
}
