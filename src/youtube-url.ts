const VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

const YOUTUBE_HOSTS = new Set([
  "www.youtube.com",
  "youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "www.youtube-nocookie.com",
  "youtube-nocookie.com",
]);

const YOUTU_BE_HOSTS = new Set(["youtu.be", "www.youtu.be"]);

export function extractVideoId(input: string): string | null {
  const trimmed = input.trim();

  // Bare 11-char video ID
  if (VIDEO_ID_RE.test(trimmed)) {
    return trimmed;
  }

  // Ensure we have a protocol for URL parsing
  let urlStr = trimmed;
  if (!/^https?:\/\//i.test(urlStr)) {
    urlStr = "https://" + urlStr;
  }

  let url: URL;
  try {
    url = new URL(urlStr);
  } catch {
    return null;
  }

  const hostname = url.hostname.toLowerCase();

  // youtu.be short links: youtu.be/{videoId}
  if (YOUTU_BE_HOSTS.has(hostname)) {
    const id = url.pathname.slice(1).split("/")[0];
    return VIDEO_ID_RE.test(id) ? id : null;
  }

  // Standard YouTube hosts
  if (!YOUTUBE_HOSTS.has(hostname)) {
    return null;
  }

  const path = url.pathname;

  // /watch — video ID in query param
  if (path === "/watch") {
    const id = url.searchParams.get("v");
    return id && VIDEO_ID_RE.test(id) ? id : null;
  }

  // Path-based patterns: /shorts/, /embed/, /live/, /v/, /e/
  const pathPatterns = ["/shorts/", "/embed/", "/live/", "/v/", "/e/"];
  for (const pattern of pathPatterns) {
    if (path.startsWith(pattern)) {
      const id = path.slice(pattern.length).split("/")[0].split("?")[0];
      return VIDEO_ID_RE.test(id) ? id : null;
    }
  }

  return null;
}
