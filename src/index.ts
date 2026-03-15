import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { SupadataClient } from "./supadata.js";
import { TranscriptCache } from "./cache.js";
import { registerGetTranscript } from "./tools/get-transcript.js";
import { registerGetTranscriptJob } from "./tools/get-transcript-job.js";
import { registerSearchYouTube } from "./tools/search-youtube.js";
import { YouTubeApiClient } from "./youtube-api.js";

async function main() {
  const config = loadConfig();

  const supadata = new SupadataClient(config.supadataApiKey);

  let cache: TranscriptCache | null = null;
  if (config.cachingEnabled && config.supabaseUrl && config.supabaseServiceRoleKey) {
    cache = new TranscriptCache(config.supabaseUrl, config.supabaseServiceRoleKey);
    console.error("Supabase caching enabled.");
  }

  const server = new McpServer({
    name: "youtube-transcript",
    version: "1.0.0",
  });

  registerGetTranscript(server, supadata, cache);
  registerGetTranscriptJob(server, supadata, cache);

  if (config.youtubeApiKey) {
    const youtube = new YouTubeApiClient(config.youtubeApiKey);
    registerSearchYouTube(server, youtube);
    console.error("YouTube search enabled.");
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error("YouTube Transcript MCP server running on stdio.");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
