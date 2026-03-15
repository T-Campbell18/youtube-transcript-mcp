CREATE TABLE transcripts (
  video_id TEXT PRIMARY KEY,
  content_text TEXT NOT NULL,
  content_chunks JSONB NOT NULL,
  lang TEXT NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE transcript_jobs (
  job_id TEXT PRIMARY KEY,
  video_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_transcript_jobs_video_id ON transcript_jobs(video_id);
