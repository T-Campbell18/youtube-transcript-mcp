import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { extractVideoId } from "../youtube-url.js";
import { SupadataClient } from "../supadata.js";
import { TranscriptCache } from "../cache.js";
import type { TranscriptChunk } from "../types.js";

export function registerGetTranscript(
  server: McpServer,
  supadata: SupadataClient,
  cache: TranscriptCache | null
) {
  server.tool(
    "get_transcript",
    "Fetch the transcript of a YouTube video. Returns plain text or structured JSON with timestamps.",
    {
      url_or_id: z
        .string()
        .describe("YouTube URL (any format) or 11-character video ID"),
      format: z
        .enum(["text", "json"])
        .optional()
        .default("text")
        .describe("Output format: 'text' for plain text, 'json' for timestamped chunks"),
    },
    async ({ url_or_id, format }) => {
      // Extract video ID
      const videoId = extractVideoId(url_or_id);
      if (!videoId) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: `Invalid YouTube URL or video ID: ${url_or_id}`,
            },
          ],
        };
      }

      // Check cache
      if (cache) {
        const cached = await cache.getTranscript(videoId);
        if (cached) {
          return {
            content: [
              {
                type: "text" as const,
                text: formatOutput(
                  format,
                  cached.content_text,
                  cached.content_chunks as TranscriptChunk[],
                  cached.lang,
                  videoId,
                  true
                ),
              },
            ],
          };
        }
      }

      // Fetch from Supadata
      const result = await supadata.fetchTranscript(videoId);

      if (result.kind === "error") {
        const errorMessages: Record<number, string> = {
          401: "Authentication failed — check SUPADATA_API_KEY.",
          403: "Access forbidden — check SUPADATA_API_KEY permissions.",
          404: "Video not found or no transcript available.",
          429: "Rate limit exceeded — try again later.",
        };
        const msg =
          errorMessages[result.status] ||
          `Supadata API error (${result.status}): ${result.message}`;

        return {
          isError: true,
          content: [{ type: "text" as const, text: msg }],
        };
      }

      if (result.kind === "job") {
        // Async processing for long videos
        const { jobId } = result.data;

        if (cache) {
          await cache.saveJobMapping(jobId, videoId);
        }

        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  jobId,
                  videoId,
                  status: "processing",
                  message:
                    "This video is being processed asynchronously (likely >20 minutes long). Use the get_transcript_job tool with the jobId to check status.",
                },
                null,
                2
              ),
            },
          ],
        };
      }

      // Success — cache and return
      const { content: chunks, lang } = result.data;
      const contentText = chunks.map((c) => c.text).join(" ");

      if (cache) {
        await cache.upsertTranscript(videoId, chunks, lang);
      }

      return {
        content: [
          {
            type: "text" as const,
            text: formatOutput(format, contentText, chunks, lang, videoId, false),
          },
        ],
      };
    }
  );
}

function formatOutput(
  format: "text" | "json",
  text: string,
  chunks: TranscriptChunk[],
  lang: string,
  videoId: string,
  cached: boolean
): string {
  if (format === "json") {
    return JSON.stringify({ videoId, lang, cached, chunks }, null, 2);
  }
  return text;
}
