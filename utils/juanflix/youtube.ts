/**
 * The video id of a YouTube link (watch, youtu.be, embed, shorts), or null
 * for any other address. Jellyfin's RemoteTrailers and Seerr's related
 * videos are YouTube links.
 */
export const youtubeId = (url: string): string | null => {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^(www\.|m\.|music\.)/, "");
  let id: string | null = null;
  if (host === "youtu.be") id = parsed.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id =
      parsed.searchParams.get("v") ??
      parsed.pathname.match(/^\/(?:embed|shorts|v|live)\/([^/?#]+)/)?.[1] ??
      null;
  }
  return id && /^[\w-]{6,20}$/.test(id) ? id : null;
};

/**
 * A page holding the YouTube player, for a WebView. YouTube refuses an
 * embed without a referring origin (error 153), hence the page is loaded
 * with one and passes it on.
 */
export const youtubeEmbedHtml = (id: string, origin: string): string => {
  const params = new URLSearchParams({
    autoplay: "1",
    playsinline: "1",
    rel: "0",
    modestbranding: "1",
    origin,
  });
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><style>html,body{margin:0;height:100%;background:#000}iframe{border:0;width:100%;height:100%}</style></head><body><iframe src="https://www.youtube-nocookie.com/embed/${id}?${params}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></body></html>`;
};
