export interface Config {
  supadataApiKey: string;
  youtubeApiKey: string | null;
  supabaseUrl: string | null;
  supabaseServiceRoleKey: string | null;
  cachingEnabled: boolean;
}

export function loadConfig(): Config {
  const supadataApiKey = process.env.SUPADATA_API_KEY;
  if (!supadataApiKey) {
    console.error("SUPADATA_API_KEY is required but not set. Exiting.");
    process.exit(1);
  }

  const youtubeApiKey = process.env.YOUTUBE_API_KEY || null;
  if (!youtubeApiKey) {
    console.error("YOUTUBE_API_KEY not set — search_youtube tool disabled.");
  }

  const supabaseUrl = process.env.SUPABASE_URL || null;
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || null;

  const cachingEnabled = !!(supabaseUrl && supabaseServiceRoleKey);
  if (!cachingEnabled) {
    console.error(
      "SUPABASE_URL and/or SUPABASE_SERVICE_ROLE_KEY not set — caching disabled."
    );
  }

  return { supadataApiKey, youtubeApiKey, supabaseUrl, supabaseServiceRoleKey, cachingEnabled };
}
