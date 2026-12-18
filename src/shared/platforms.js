/* Platform detection, shared by the builder, the smart link page and the server. */

// Order here is the default display order on a smart link.
export const PLATFORMS = [
  { id: "goongoonalo",  name: "Goongoonalo",   test: /(^|\.)goongoonalo\.com$/,              color: "#8e13cb", badge: "G", action: "Play" },
  { id: "spotify",      name: "Spotify",       test: /(^|\.)(spotify\.com|spotify\.link)$/,  color: "#1DB954", icon: "spotify", action: "Play" },
  { id: "applemusic",   name: "Apple Music",   test: /^(music|itunes|geo\.music)\.apple\.com$/, color: "#FA243C", icon: "applemusic", action: "Play" },
  { id: "youtubemusic", name: "YouTube Music", test: /^music\.youtube\.com$/,                color: "#FF0000", icon: "youtubemusic", action: "Play" },
  { id: "jiosaavn",     name: "JioSaavn",      test: /(^|\.)(jiosaavn\.com|saavn\.com)$/,     color: "#2BC5B4", badge: "J", action: "Play" },
  { id: "amazonmusic",  name: "Amazon Music",  test: /(^|\.)music\.amazon\.[a-z.]+$|^amzn\.to$/, color: "#25D1DA", badge: "a", action: "Play" },
  { id: "gaana",        name: "Gaana",         test: /(^|\.)gaana\.com$/,                    color: "#E72C30", badge: "g", action: "Play" },
  { id: "wynk",         name: "Wynk Music",    test: /(^|\.)wynk\.in$/,                      color: "#FF0B4F", badge: "W", action: "Play" },
  { id: "hungama",      name: "Hungama",       test: /(^|\.)hungama\.com$/,                  color: "#E8202A", badge: "H", action: "Play" },
  { id: "youtube",      name: "YouTube",       test: /(^|\.)(youtube\.com|youtu\.be)$/,       color: "#FF0000", icon: "youtube", action: "Watch" },
  { id: "deezer",       name: "Deezer",        test: /(^|\.)(deezer\.com|deezer\.page\.link|dzr\.page\.link)$/, color: "#A238FF", icon: "deezer", action: "Play" },
  { id: "tidal",        name: "TIDAL",         test: /(^|\.)tidal\.com$/,                    color: "#000000", icon: "tidal", action: "Play" },
  { id: "soundcloud",   name: "SoundCloud",    test: /(^|\.)(soundcloud\.com|on\.soundcloud\.com)$/, color: "#FF5500", icon: "soundcloud", action: "Play" },
  { id: "audiomack",    name: "Audiomack",     test: /(^|\.)audiomack\.com$/,                color: "#FFA200", icon: "audiomack", action: "Play" },
  { id: "pandora",      name: "Pandora",       test: /(^|\.)pandora\.com$/,                  color: "#224099", icon: "pandora", action: "Play" },
  { id: "shazam",       name: "Shazam",        test: /(^|\.)shazam\.com$/,                   color: "#0088FF", icon: "shazam", action: "Open" },
  { id: "boomplay",     name: "Boomplay",      test: /(^|\.)boomplay(music)?\.com$/,         color: "#0B1C3A", badge: "B", action: "Play" },
  { id: "anghami",      name: "Anghami",       test: /(^|\.)anghami\.com$/,                  color: "#7B2CBF", badge: "A", action: "Play" },
  { id: "instagram",    name: "Instagram",     test: /(^|\.)(instagram\.com|instagr\.am)$/,   color: "#E4405F", icon: "instagram", action: "Use audio" },
  { id: "facebook",     name: "Facebook",      test: /(^|\.)(facebook\.com|fb\.watch)$/,      color: "#0866FF", icon: "facebook", action: "Open" },
  { id: "tiktok",       name: "TikTok",        test: /(^|\.)tiktok\.com$/,                   color: "#000000", icon: "tiktok", action: "Use sound" }
];
export const byId = Object.fromEntries(PLATFORMS.map(p => [p.id, p]));

export function safeUrl(value) {
  if (!value || typeof value !== "string") return "";
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch { return ""; }
}

// Pull every http(s) URL out of free text ("Listen to DZ here: https://…").
export function extractUrls(text) {
  const found = String(text || "").match(/https?:\/\/[^\s<>"'`]+/gi) || [];
  return found.map(u => safeUrl(u.replace(/[),.;!?\]]+$/, ""))).filter(Boolean);
}

export function detect(rawUrl) {
  const url = safeUrl(rawUrl);
  if (!url) return null;
  const { hostname, pathname } = new URL(url);
  const host = hostname.replace(/^www\./, "").toLowerCase();
  const p = PLATFORMS.find(item => item.test.test(host));
  if (!p) return { platform: "link", name: host, url, action: "Open" };
  let action = p.action;
  if (p.id === "instagram" && !/\/audio\//.test(pathname)) action = "Open";
  return { platform: p.id, name: p.name, url, action };
}

export function platformOrder(id) {
  const i = PLATFORMS.findIndex(p => p.id === id);
  return i === -1 ? PLATFORMS.length : i;
}

export const sortLinks = links => [...links].sort((a, b) => platformOrder(a.platform) - platformOrder(b.platform));

// Detect every link in the text, drop duplicates, sort in display order.
export function parseLinks(text) {
  const seen = new Set();
  return sortLinks(extractUrls(text).map(detect).filter(link => {
    if (!link || seen.has(link.url)) return false;
    seen.add(link.url);
    return true;
  }));
}
