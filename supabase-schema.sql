-- Run this in the Supabase SQL Editor

create table if not exists topics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  keywords text[] not null default '{}',
  sources text[] not null default '{news,papers}',
  color text not null default '#F59E0B',
  created_at timestamptz not null default now()
);

create table if not exists articles (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid references topics(id) on delete cascade,
  title text not null,
  url text not null,
  source_name text not null,
  published_at timestamptz,
  summary text not null default '',
  why_it_matters text not null default '',
  sources_json text not null default '[]',
  image_url text,
  is_bookmarked boolean not null default false,
  is_read boolean not null default false,
  relevance_score integer not null default 0,
  fetched_at timestamptz not null default now()
);

create table if not exists reading_progress (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  topic_id uuid references topics(id) on delete cascade,
  articles_read integer not null default 0,
  unique(date, topic_id)
);

-- Migration: add sources_json if not already present (run this if you set up the DB before this column existed)
ALTER TABLE articles ADD COLUMN IF NOT EXISTS sources_json text NOT NULL DEFAULT '[]';

-- Indexes for common queries
create index if not exists articles_topic_date on articles(topic_id, fetched_at);
create index if not exists articles_bookmarked on articles(is_bookmarked) where is_bookmarked = true;
create index if not exists progress_date on reading_progress(date);

-- Seed the two default topics
insert into topics (name, slug, keywords, sources, color)
values
  ('AI & ML', 'ai-ml', array['artificial intelligence', 'machine learning', 'AI', 'LLM', 'deep learning'], array['news', 'papers'], '#F59E0B'),
  ('India', 'india', array['India', 'Indian politics', 'Indian economy', 'Modi', 'BJP', 'RBI'], array['news'], '#10B981')
on conflict (slug) do nothing;
