-- Phase 6: pgvector embeddings table for Ask Javelin semantic retrieval
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS question_embeddings (
  question_id TEXT PRIMARY KEY REFERENCES questions(id) ON DELETE CASCADE,
  embedding vector(1536) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS question_embeddings_cosine_idx
  ON question_embeddings USING ivfflat (embedding vector_cosine_ops) WITH (lists = 20);
