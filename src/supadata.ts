import type {
  SupadataTranscriptResponse,
  SupadataJobAccepted,
  SupadataJobStatus,
} from "./types.js";

export class SupadataClient {
  private apiKey: string;
  private baseUrl = "https://api.supadata.ai/v1";

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async fetchTranscript(
    videoId: string
  ): Promise<
    | { kind: "transcript"; data: SupadataTranscriptResponse }
    | { kind: "job"; data: SupadataJobAccepted }
    | { kind: "error"; status: number; message: string }
  > {
    const url = `${this.baseUrl}/transcript?url=https://www.youtube.com/watch?v=${videoId}&lang=en&text=false`;

    const res = await fetch(url, {
      headers: { "x-api-key": this.apiKey },
    });

    if (res.status === 200) {
      const body = await res.json() as SupadataTranscriptResponse;
      return { kind: "transcript", data: body };
    }

    if (res.status === 202) {
      const body = await res.json() as SupadataJobAccepted;
      return { kind: "job", data: { ...body, status: "processing" } };
    }

    const text = await res.text();
    let message: string;
    try {
      const parsed = JSON.parse(text);
      message = parsed.message || parsed.error || text;
    } catch {
      message = text;
    }

    return { kind: "error", status: res.status, message };
  }

  async getJobStatus(jobId: string): Promise<
    | { kind: "status"; data: SupadataJobStatus }
    | { kind: "error"; status: number; message: string }
  > {
    const url = `${this.baseUrl}/transcript/${jobId}`;

    const res = await fetch(url, {
      headers: { "x-api-key": this.apiKey },
    });

    if (res.ok) {
      const body = await res.json() as SupadataJobStatus;
      return { kind: "status", data: body };
    }

    const text = await res.text();
    let message: string;
    try {
      const parsed = JSON.parse(text);
      message = parsed.message || parsed.error || text;
    } catch {
      message = text;
    }

    return { kind: "error", status: res.status, message };
  }
}
