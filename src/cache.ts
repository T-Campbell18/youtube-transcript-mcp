import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { TranscriptChunk, CachedTranscript } from "./types.js";

export class TranscriptCache {
  private client: SupabaseClient;

  constructor(supabaseUrl: string, supabaseKey: string) {
    this.client = createClient(supabaseUrl, supabaseKey);
  }

  async getTranscript(videoId: string): Promise<CachedTranscript | null> {
    try {
      const { data, error } = await this.client
        .from("transcripts")
        .select("*")
        .eq("video_id", videoId)
        .single();

      if (error || !data) return null;
      return data as CachedTranscript;
    } catch (err) {
      console.error("Cache read error:", err);
      return null;
    }
  }

  async upsertTranscript(
    videoId: string,
    chunks: TranscriptChunk[],
    lang: string
  ): Promise<void> {
    try {
      const contentText = chunks.map((c) => c.text).join(" ");
      await this.client.from("transcripts").upsert(
        {
          video_id: videoId,
          content_text: contentText,
          content_chunks: chunks,
          lang,
          fetched_at: new Date().toISOString(),
        },
        { onConflict: "video_id" }
      );
    } catch (err) {
      console.error("Cache write error:", err);
    }
  }

  async saveJobMapping(jobId: string, videoId: string): Promise<void> {
    try {
      await this.client.from("transcript_jobs").upsert(
        {
          job_id: jobId,
          video_id: videoId,
          created_at: new Date().toISOString(),
        },
        { onConflict: "job_id" }
      );
    } catch (err) {
      console.error("Job mapping write error:", err);
    }
  }

  async getVideoIdForJob(jobId: string): Promise<string | null> {
    try {
      const { data, error } = await this.client
        .from("transcript_jobs")
        .select("video_id")
        .eq("job_id", jobId)
        .single();

      if (error || !data) return null;
      return data.video_id;
    } catch (err) {
      console.error("Job mapping read error:", err);
      return null;
    }
  }
}
