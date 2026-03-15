import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { YouTubeApiClient } from "../youtube-api.js";

export function registerSearchYouTube(
  server: McpServer,
  youtube: YouTubeApiClient
) {
  server.tool(
    "search_youtube",
    "Search YouTube for videos. Returns video URLs, titles, channels, and descriptions.",
    {
      query: z.string().describe("Search query"),
      max_results: z
        .number()
        .int()
        .min(1)
        .max(25)
        .optional()
        .default(5)
        .describe("Number of results to return (1-25, default 5)"),
    },
    async ({ query, max_results }) => {
      const result = await youtube.search(query, max_results);

      if (result.kind === "error") {
        return {
          isError: true,
          content: [
            { type: "text" as const, text: `YouTube search failed: ${result.message}` },
          ],
        };
      }

      if (result.data.length === 0) {
        return {
          content: [
            { type: "text" as const, text: "No results found." },
          ],
        };
      }

      const text = result.data
        .map(
          (r, i) =>
            `${i + 1}. **${r.title}**\n   Channel: ${r.channelTitle}\n   Published: ${r.publishedAt}\n   URL: ${r.url}\n   ${r.description}`
        )
        .join("\n\n");

      return {
        content: [{ type: "text" as const, text }],
      };
    }
  );
}
