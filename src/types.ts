export interface TranscriptChunk {
  text: string;
  offset: number;
  duration: number;
  lang: string;
}

export interface SupadataTranscriptResponse {
  content: TranscriptChunk[];
  lang: string;
}

export interface SupadataJobAccepted {
  jobId: string;
  status: "processing";
}

export interface SupadataJobStatus {
  status: "queued" | "active" | "completed" | "failed";
  content?: TranscriptChunk[];
  lang?: string;
  error?: string;
}

export interface CachedTranscript {
  video_id: string;
  content_text: string;
  content_chunks: TranscriptChunk[];
  lang: string;
  fetched_at: string;
}

export interface TranscriptJobRecord {
  job_id: string;
  video_id: string;
  created_at: string;
}

export interface YouTubeSearchResult {
  videoId: string;
  title: string;
  channelTitle: string;
  publishedAt: string;
  description: string;
  url: string;
}
