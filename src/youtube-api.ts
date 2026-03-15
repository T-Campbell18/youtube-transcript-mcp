import type { YouTubeSearchResult } from "./types.js";

interface YouTubeSearchItem {
  id: { videoId: string };
  snippet: {
    title: string;
    channelTitle: string;
    publishedAt: string;
    description: string;
  };
}

interface YouTubeSearchResponse {
  items?: YouTubeSearchItem[];
  error?: { message: string; code: number };
}

export class YouTubeApiClient {
  private apiKey: string;
  private baseUrl = "https://www.googleapis.com/youtube/v3";

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async search(
    query: string,
    maxResults: number = 5
  ): Promise<
    | { kind: "results"; data: YouTubeSearchResult[] }
    | { kind: "error"; message: string }
  > {
    const params = new URLSearchParams({
      part: "snippet",
      q: query,
      type: "video",
      maxResults: String(maxResults),
      key: this.apiKey,
    });

    const url = `${this.baseUrl}/search?${params}`;

    let res: Response;
    try {
      res = await fetch(url);
    } catch (err) {
      return { kind: "error", message: `Network error: ${err}` };
    }

    const body = (await res.json()) as YouTubeSearchResponse;

    if (!res.ok || body.error) {
      const msg = body.error?.message || `YouTube API error (${res.status})`;
      return { kind: "error", message: msg };
    }

    const results: YouTubeSearchResult[] = (body.items || []).map((item) => ({
      videoId: item.id.videoId,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      publishedAt: item.snippet.publishedAt,
      description: item.snippet.description,
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
    }));

    return { kind: "results", data: results };
  }
}
