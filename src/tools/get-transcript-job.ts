import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SupadataClient } from "../supadata.js";
import { TranscriptCache } from "../cache.js";
import type { TranscriptChunk } from "../types.js";

export function registerGetTranscriptJob(
  server: McpServer,
  supadata: SupadataClient,
  cache: TranscriptCache | null
) {
  server.tool(
    "get_transcript_job",
    "Check the status of an async transcript job. Use this when get_transcript returned a jobId for a long video.",
    {
      job_id: z
        .string()
        .describe("Job ID returned from a prior get_transcript call"),
    },
    async ({ job_id }) => {
      const result = await supadata.getJobStatus(job_id);

      if (result.kind === "error") {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: `Failed to check job status (${result.status}): ${result.message}`,
            },
          ],
        };
      }

      const { status, content: chunks, lang, error } = result.data;

      if (status === "failed") {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: `Transcript job failed: ${error || "Unknown error"}`,
            },
          ],
        };
      }

      if (status === "queued" || status === "active") {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  jobId: job_id,
                  status,
                  message:
                    "The transcript is still being processed. Try again in a moment.",
                },
                null,
                2
              ),
            },
          ],
        };
      }

      // Completed
      if (!chunks || !lang) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: "Job completed but no transcript content was returned.",
            },
          ],
        };
      }

      // Cache the result if we can look up the video ID
      if (cache) {
        const videoId = await cache.getVideoIdForJob(job_id);
        if (videoId) {
          await cache.upsertTranscript(videoId, chunks as TranscriptChunk[], lang);
        }
      }

      const text = (chunks as TranscriptChunk[]).map((c) => c.text).join(" ");

      return {
        content: [
          {
            type: "text" as const,
            text,
          },
        ],
      };
    }
  );
}
