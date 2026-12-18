/* Public smart link page. Layout and styling match goongoonalo.com/l/<slug>. */
import { useEffect, useRef, useState } from "react";
import { ICONS } from "../shared/icons.js";
import { byId, safeUrl } from "../shared/platforms.js";
import { BrandBar } from "./SiteChrome.jsx";
import QrDialog from "./QrDialog.jsx";
import logo from "../assets/logo-high.webp";
import {
  ArrowUpRightIcon, CalendarIcon, CheckIcon, CircleCheckIcon, DiscIcon, EllipsisIcon, LinkIcon, MailIcon,
  MessageCircleIcon, QrIcon, RadioIcon, SearchIcon, SparklesIcon, XIcon
} from "./icons.jsx";

// Square app icons, keyed by file name (= platform id).
const PLATFORM_IMAGES = Object.fromEntries(
  Object.entries(import.meta.glob("../assets/smart-links/*.png", { eager: true, import: "default" }))
    .map(([file, url]) => [file.split("/").pop().replace(".png", ""), url])
);

// Brand colour, hover glow and the line under each platform name (same table as goongoonalo.com).
const PLATFORM_META = {
  goongoonalo: { color: "#a824f7", glow: "rgba(168, 36, 247, 0.55)", tagline: "Official Artist Stream" },
  spotify: { color: "#1DB954", glow: "rgba(29, 185, 84, 0.45)", tagline: "Stream in High Quality" },
  applemusic: { color: "#FA243C", glow: "rgba(250, 36, 60, 0.45)", tagline: "Spatial Audio & Lossless" },
  youtubemusic: { color: "#FF0033", glow: "rgba(255, 0, 51, 0.45)", tagline: "Listen & Music Videos" },
  jiosaavn: { color: "#2BC5B4", glow: "rgba(43, 197, 180, 0.45)", tagline: "Listen on JioSaavn" },
  amazonmusic: { color: "#00A8E1", glow: "rgba(0, 168, 225, 0.45)", tagline: "HD & Ultra HD Audio" },
  gaana: { color: "#E72C30", glow: "rgba(231, 44, 48, 0.45)", tagline: "Listen on Gaana" },
  wynk: { color: "#FF0B4F", glow: "rgba(255, 11, 79, 0.45)", tagline: "Hellotunes & Stream" },
  hungama: { color: "#E8202A", glow: "rgba(232, 32, 42, 0.45)", tagline: "Listen on Hungama" },
  youtube: { color: "#FF0033", glow: "rgba(255, 0, 51, 0.45)", tagline: "Watch Official Video" },
  deezer: { color: "#A238FF", glow: "rgba(162, 56, 255, 0.45)", tagline: "Hi-Fi Lossless Streaming" },
  tidal: { color: "#00FFFF", glow: "rgba(0, 255, 255, 0.45)", tagline: "Tidal Master Quality" },
  soundcloud: { color: "#FF5500", glow: "rgba(255, 85, 0, 0.45)", tagline: "Stream & Support Artist" },
  audiomack: { color: "#FFA200", glow: "rgba(255, 162, 0, 0.45)", tagline: "Stream on Audiomack" },
  pandora: { color: "#224099", glow: "rgba(34, 64, 153, 0.45)", tagline: "Radio & On Demand" },
  shazam: { color: "#0088FF", glow: "rgba(0, 136, 255, 0.45)", tagline: "Discover & Track" },
  boomplay: { color: "#00D2FF", glow: "rgba(0, 210, 255, 0.45)", tagline: "Listen on Boomplay" },
  anghami: { color: "#7B2CBF", glow: "rgba(123, 44, 191, 0.45)", tagline: "Stream on Anghami" },
  instagram: { color: "#E4405F", glow: "rgba(228, 64, 95, 0.45)", tagline: "Audio on Instagram" },
  facebook: { color: "#0866FF", glow: "rgba(8, 102, 255, 0.45)", tagline: "View on Facebook" },
  tiktok: { color: "#00F2FE", glow: "rgba(0, 242, 254, 0.45)", tagline: "Use Sound on TikTok" }
};
const DEFAULT_META = { color: "#8e13cb", glow: "rgba(142, 19, 203, 0.4)", tagline: "Listen Now" };
const metaFor = platform => PLATFORM_META[platform] || DEFAULT_META;


// Each visitor's last-clicked platform, shared by every smart link (same key as goongoonalo.com).
const PREFERRED_KEY = "gg:preferred-platform";
// From 8 platforms up, a search box appears above the list.
const SEARCH_FROM = 8;

// The page's colour wash. Same values the live page uses.
const ART_COLORS = { "--art-primary": "#a824f7", "--art-secondary": "#e8389f", "--art-accent": "#f59e0b" };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "28/10/2026" or "2026-10-28" -> "28 Oct 2026". Anything else is shown as typed.
function formatDate(value) {
  const s = String(value || "").trim();
  if (!s) return "";
  let d, m, y, match;
  if ((match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s))) [d, m, y] = [+match[1], +match[2], +match[3]];
  else if ((match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) [y, m, d] = [+match[1], +match[2], +match[3]];
  else return s;
  if (m < 1 || m > 12 || d < 1 || d > 31) return s;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

function track(release, platform) {
  if (!release.slug || !release.track || !navigator.sendBeacon) return;
  navigator.sendBeacon(`/api/releases/${encodeURIComponent(release.slug)}/click`, new Blob([JSON.stringify({ platform })], { type: "application/json" }));
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers and plain-http pages have no clipboard API.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

/* ---------- cover art with the vinyl record behind it ---------- */

function CoverArt({ cover, title }) {
  const [vinylOut, setVinylOut] = useState(false);
  const box = useRef(null);

  function moveGlare(e) {
    const r = box.current.getBoundingClientRect();
    box.current.style.setProperty("--glare-x", `${((e.clientX - r.left) / r.width) * 100}%`);
    box.current.style.setProperty("--glare-y", `${((e.clientY - r.top) / r.height) * 100}%`);
  }

  return (
    <div className="relative z-0 min-w-0">
      <div className="mx-auto w-full max-w-[240px] pr-10 select-none sm:max-w-[340px] sm:pr-16 md:mx-0 md:max-w-[390px] md:pr-20">
        <div ref={box} onPointerMove={moveGlare} style={{ "--glare-x": "50%", "--glare-y": "25%" }} className="group relative aspect-square w-full">
          <div className="pointer-events-none absolute -inset-4 -z-20 rounded-full opacity-50 blur-3xl transition-opacity duration-500 group-hover:opacity-75"
            style={{ background: "radial-gradient(circle, color-mix(in oklab, var(--art-primary) 55%, transparent), color-mix(in oklab, var(--art-secondary) 35%, transparent) 55%, transparent 75%)" }} aria-hidden="true" />
          <div className={`pointer-events-none absolute top-1/2 left-0 -z-10 aspect-square h-[90%] -translate-y-1/2 rounded-full bg-zinc-950 p-1.5 shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-2 ${vinylOut ? "translate-x-[52%]" : "translate-x-[24%] group-hover:translate-x-[36%]"}`}
            style={{ boxShadow: "0 18px 42px rgba(0,0,0,0.88), inset 0 0 16px rgba(255,255,255,0.07)" }} aria-hidden="true">
            <div className="animate-spin-slower relative h-full w-full rounded-full bg-gradient-to-tr from-zinc-950 via-zinc-900 to-zinc-950">
              <div className="absolute inset-2 rounded-full border border-white/[0.04]" />
              <div className="absolute inset-4 rounded-full border border-white/[0.07] sm:inset-5" />
              <div className="absolute inset-7 rounded-full border border-white/[0.03] sm:inset-8" />
              <div className="absolute inset-10 rounded-full border border-white/[0.06] sm:inset-11" />
              <div className="pointer-events-none absolute inset-0 rounded-full opacity-30"
                style={{ background: "conic-gradient(from 40deg, transparent 0deg, rgba(255,255,255,0.26) 45deg, transparent 95deg, color-mix(in oklab, var(--art-accent) 35%, white) 215deg, transparent 265deg)" }} />
              <div className="absolute top-1/2 left-1/2 h-[35%] w-[35%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-2 border-zinc-800 bg-zinc-900 shadow-md">
                <img alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" src={cover || logo} />
                <div className="absolute top-1/2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-zinc-700 bg-zinc-950 shadow-inner sm:h-3 sm:w-3" />
              </div>
            </div>
          </div>
          <button type="button" aria-label={vinylOut ? "Slide vinyl record in" : "Slide vinyl record out"} aria-pressed={vinylOut} onClick={() => setVinylOut(v => !v)}
            className="relative block h-full w-full cursor-pointer overflow-hidden rounded-2xl border border-white/20 bg-zinc-900/80 text-left shadow-[0_24px_60px_-14px_rgba(0,0,0,0.9)] transition-[transform,border-color] duration-300 ease-out group-hover:scale-[1.01] group-hover:border-white/35 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:rounded-3xl">
            {cover ? (
              <img alt={`${title} cover art`} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" src={cover} />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-purple-950 via-zinc-900 to-zinc-950 p-6 text-center">
                <DiscIcon className="h-10 w-10 text-purple-300" />
                <span className="text-[10px] font-semibold tracking-[0.18em] text-zinc-400 uppercase">Your artwork goes here</span>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{ background: "radial-gradient(circle 160px at var(--glare-x) var(--glare-y), rgba(255,255,255,0.16), transparent 72%)" }} aria-hidden="true" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/40 via-transparent to-white/10" aria-hidden="true" />
            <div className="pointer-events-none absolute top-3 left-3 z-10 sm:top-3.5 sm:left-3.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/75 px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase shadow-lg sm:px-3 sm:text-[11px]">
                <DiscIcon className="h-3 w-3 text-emerald-400" />
                <span>Out Now</span>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- one streaming service ---------- */

function PlatformLogo({ link, size = "h-12 w-12" }) {
  const p = byId[link.platform];
  const src = PLATFORM_IMAGES[link.platform];
  let inner;
  if (src) {
    inner = <img alt="" loading="lazy" width="48" height="48" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110" src={src} />;
  } else if (p?.icon && ICONS[p.icon]) {
    inner = (
      <span className="flex h-full w-full items-center justify-center bg-white transition-transform duration-300 group-hover:scale-110" style={{ color: p.color }}>
        <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true"><path fill="currentColor" d={ICONS[p.icon]} /></svg>
      </span>
    );
  } else {
    const letter = p ? p.badge : (link.name || "?").replace(/^www\./, "").charAt(0).toUpperCase();
    inner = (
      <span className="flex h-full w-full items-center justify-center text-xl font-black text-white transition-transform duration-300 group-hover:scale-110" style={{ background: p ? p.color : "#52525b" }}>
        {letter || "?"}
      </span>
    );
  }
  return (
    <span className={`relative flex ${size} shrink-0 items-center justify-center rounded-2xl overflow-hidden ring-1 ring-white/15 shadow-md transition-transform duration-300 group-hover:scale-105 bg-white/5 backdrop-blur-md`}>
      {inner}
      <span className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-white/20 ring-inset" aria-hidden="true" />
    </span>
  );
}

function PlatformCard({ link, preferred, lastUsed, onSelect, tagline, accent, buttonText = "Play Song" }) {
  const meta = metaFor(link.platform);
  const style = { "--platform-glow": meta.glow, "--platform-color": meta.color, "--mx": "50%", "--my": "50%" };

  function moveSpotlight(e) {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(0)}px`);
    e.currentTarget.style.setProperty("--my", `${(e.clientY - r.top).toFixed(0)}px`);
  }

  return (
    <a href={safeUrl(link.url)} target="_blank" rel="noopener noreferrer" style={style} onPointerMove={moveSpotlight} onClick={() => onSelect(link.platform)}
      className={`group relative flex min-h-[68px] w-full items-center justify-between gap-3 overflow-hidden rounded-2xl border px-3.5 py-3 transition-[transform,border-color,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.985] sm:min-h-[76px] sm:px-4 sm:py-3.5 ${accent || (preferred
        ? "border-white/30 bg-zinc-900/85 shadow-[0_6px_26px_-8px_var(--platform-glow)] hover:border-white/45 hover:bg-zinc-800/90"
        : "border-white/12 bg-zinc-900/70 hover:border-white/30 hover:bg-zinc-800/85 hover:shadow-[0_10px_28px_-8px_var(--platform-glow)]")}`}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white/25 to-transparent opacity-60 transition-opacity group-hover:opacity-100" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        style={{ background: "radial-gradient(200px circle at var(--mx) var(--my), color-mix(in oklab, var(--platform-color) 18%, transparent), transparent 72%)" }} aria-hidden="true" />
      <div className="relative z-10 flex min-w-0 flex-1 items-center gap-3 sm:gap-3.5">
        <PlatformLogo link={link} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="truncate text-sm font-bold text-white sm:text-base">{link.name}</span>
            {lastUsed && (
              <span className="inline-flex shrink-0 items-center rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-emerald-200 uppercase">Last used</span>
            )}
          </div>
          <span className="mt-0.5 block truncate text-xs text-zinc-300 transition-colors group-hover:text-white">{tagline || meta.tagline}</span>
        </div>
      </div>
      <div className="relative z-10 flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide transition-all duration-200 sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-xs border border-white/15 bg-white/10 text-white group-hover:border-white/40 group-hover:bg-white group-hover:text-black">
        <span>{buttonText}</span>
        <ArrowUpRightIcon className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
    </a>
  );
}

/* ---------- Goongoonalo YouTube channel + Goongoonalo app, under the release details ---------- */

// Goongoonalo's own channels: shown on every smart link, whatever links the release has.
const CHANNEL_URL = "https://www.youtube.com/@goongoonalo?sub_confirmation=1";
const INSTAGRAM_URL = "https://www.instagram.com/goongoonalo/";
const APP_URL = "https://goongoonalo.com/app";

// Same card as the platform list, with a light brand tint so they stand out.
const YOUTUBE_ACCENT = "border-red-500/45 bg-linear-to-r from-red-950/70 to-zinc-900/80 shadow-[0_6px_26px_-8px_rgba(255,0,51,0.5)] hover:border-red-400/70 hover:bg-red-950/85";
const INSTAGRAM_ACCENT = "border-pink-500/45 bg-linear-to-r from-pink-950/70 via-purple-950/50 to-zinc-900/80 shadow-[0_6px_26px_-8px_rgba(225,48,108,0.5)] hover:border-pink-400/70 hover:bg-pink-950/85";
const GOONGOONALO_ACCENT = "border-purple-400/50 bg-linear-to-r from-purple-950/80 to-zinc-900/80 shadow-[0_6px_26px_-8px_rgba(168,36,247,0.5)] hover:border-amber-300/70 hover:bg-purple-950/90";

function GoongoonaloLinks({ songLink, onSongClick }) {
  const channel = { platform: "youtube", name: "YouTube", url: CHANNEL_URL };
  const instagram = { platform: "instagram", name: "Instagram", url: INSTAGRAM_URL };
  const app = songLink ? { ...songLink, name: "Goongoonalo" } : { platform: "goongoonalo", name: "Goongoonalo", url: APP_URL };
  return (
    <ul role="list" className="mt-5 grid list-none grid-cols-1 gap-2.5 sm:mt-10 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
      <li className="min-w-0">
        <PlatformCard link={channel} tagline="Subscribe @goongoonalo" accent={YOUTUBE_ACCENT} onSelect={() => {}} />
      </li>
      <li className="min-w-0">
        <PlatformCard link={instagram} tagline="Follow @goongoonalo" buttonText="Follow us" accent={INSTAGRAM_ACCENT} onSelect={() => {}} />
      </li>
      <li className="min-w-0 sm:col-span-2 lg:col-span-1">
        <PlatformCard link={app} tagline={songLink ? "Listen on Goongoonalo" : "Get the Goongoonalo app"} accent={GOONGOONALO_ACCENT}
          onSelect={songLink ? onSongClick : () => {}} />
      </li>
    </ul>
  );
}

/* ---------- share station ---------- */

// Spotify-style share sheet: a story-card preview of what is shared, then round targets with labels.
const SHARE_CIRCLE = "relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full ring-1 ring-white/10 shadow-[0_8px_20px_-8px_rgba(0,0,0,0.8)] transition-[transform,box-shadow] duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_10px_28px_-6px_var(--share-glow)] group-active:scale-95 sm:h-[60px] sm:w-[60px]";
const SHARE_ITEM = "group flex w-[66px] shrink-0 cursor-pointer snap-start flex-col items-center gap-2 rounded-2xl text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:w-[72px]";
const SHARE_LABEL = "w-full truncate text-[11px] font-medium text-zinc-300 transition-colors group-hover:text-white sm:text-xs";

function ShareStation({ pageUrl, shareText, title, artist, cover, copied, toast, onCopy, onOpenQr }) {
  const u = encodeURIComponent(pageUrl);
  const t = encodeURIComponent(shareText);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => { setCanShare(typeof navigator.share === "function"); }, []);
  const art = cover || logo;

  const apps = [
    { label: "WhatsApp", img: PLATFORM_IMAGES.whatsapp, glow: "rgba(37,211,102,0.55)", href: `https://wa.me/?text=${u}` },
    { label: "Message", icon: MessageCircleIcon, bg: "bg-linear-to-b from-emerald-400 to-green-600 text-white", glow: "rgba(52,211,153,0.5)", href: `sms:?&body=${t}%20${u}`, self: true },
    { label: "Telegram", img: PLATFORM_IMAGES.telegram, glow: "rgba(36,161,222,0.55)", href: `https://t.me/share/url?url=${u}&text=${t}` },
    { label: "Facebook", img: PLATFORM_IMAGES.facebook, glow: "rgba(8,102,255,0.55)", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { label: "X", img: PLATFORM_IMAGES.x, glow: "rgba(255,255,255,0.35)", href: `https://twitter.com/intent/tweet?text=${t}&url=${u}` },
    { label: "Email", icon: MailIcon, bg: "bg-zinc-700 text-white", glow: "rgba(255,255,255,0.25)", href: `mailto:?subject=${t}&body=${t}%0A${u}`, self: true }
  ];

  function nativeShare() {
    navigator.share({ title: shareText, url: pageUrl }).catch(() => { /* closed */ });
  }

  return (
    <section id="share-station" aria-labelledby="share-heading"
      className="relative isolate mt-10 overflow-hidden rounded-[28px] border border-white/12 bg-zinc-950/70 p-5 shadow-2xl sm:mt-14 sm:p-8 md:p-10">
      {/* soft cover-coloured light behind everything */}
      <img alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 h-full w-full scale-125 object-cover opacity-30 blur-3xl saturate-150" src={art} />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-zinc-950/40 via-zinc-950/70 to-zinc-950/90" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white/30 to-transparent" aria-hidden="true" />

      <div className="grid items-center gap-7 md:grid-cols-[auto_minmax(0,1fr)] md:gap-12">
        {/* story card */}
        <div className="mx-auto w-[200px] -rotate-2 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:rotate-0 sm:w-[220px] md:order-none">
          <div className="relative overflow-hidden rounded-3xl p-3.5 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.95)] ring-1 ring-white/15">
            <img alt="" aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full scale-150 object-cover blur-2xl saturate-150" src={art} />
            <div className="absolute inset-0 -z-10 bg-black/45" aria-hidden="true" />
            <div className="overflow-hidden rounded-2xl shadow-[0_12px_30px_-10px_rgba(0,0,0,0.9)] ring-1 ring-white/20">
              <img alt={`${title} cover art`} loading="lazy" className="aspect-square w-full object-cover" src={art} />
            </div>
            <p className="mt-3 truncate text-base leading-tight font-black text-white">{title}</p>
            <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-white/75">{artist}</p>
            <div className="mt-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-white">
                <img alt="" loading="lazy" width="18" height="18" className="h-[18px] w-[18px] object-contain" src={logo} />
                Goongoonalo
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-black">Listen now</span>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <div className="text-center md:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1">
              <SparklesIcon className="h-3.5 w-3.5 text-amber-300" />
              <p className="text-[11px] font-bold tracking-[0.16em] text-amber-300 uppercase">Share the Music</p>
            </div>
            <h2 id="share-heading" className="mt-3 text-2xl font-black tracking-tight text-balance text-white sm:text-3xl">Spread this release with friends</h2>
            <p className="mt-2 text-sm text-zinc-300">Every share helps this song reach new listeners.</p>
          </div>

          <div className="relative mt-6">
            <div role="status" aria-live="polite"
              className={`pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 rounded-full border border-emerald-400/40 bg-emerald-950/95 px-3 py-1 text-xs font-semibold whitespace-nowrap text-emerald-200 shadow-xl transition-all duration-200 md:left-0 md:translate-x-0 ${toast ? "translate-y-0 scale-100 opacity-100" : "translate-y-1.5 scale-95 opacity-0"}`}>
              {toast}
            </div>
            <nav aria-label="Share this release"
              className="-mx-5 snap-x scroll-px-5 overflow-x-auto px-5 pt-2 pb-2 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:px-8 md:mx-0 md:scroll-px-0 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
              <div className="mx-auto flex w-max gap-2.5 sm:gap-3 md:mx-0 md:w-auto md:flex-wrap md:gap-x-3 md:gap-y-5">
                <button type="button" onClick={onCopy} className={SHARE_ITEM} style={{ "--share-glow": "rgba(255,255,255,0.35)" }}>
                  <span className={`${SHARE_CIRCLE} ${copied ? "bg-emerald-500 text-white" : "bg-white text-zinc-950"}`}>
                    {copied ? <CheckIcon className="h-6 w-6" /> : <LinkIcon className="h-6 w-6" />}
                  </span>
                  <span className={SHARE_LABEL}>{copied ? "Copied" : "Copy link"}</span>
                </button>
                {apps.map(item => (
                  <a key={item.label} href={item.href} target={item.self ? undefined : "_blank"} rel="noopener noreferrer" className={SHARE_ITEM} style={{ "--share-glow": item.glow }}>
                    <span className={`${SHARE_CIRCLE} ${item.bg || ""}`}>
                      {item.img
                        ? <img alt="" loading="lazy" width="64" height="64" className="h-full w-full object-cover" src={item.img} />
                        : <item.icon className="h-6 w-6" />}
                    </span>
                    <span className={SHARE_LABEL}>{item.label}</span>
                  </a>
                ))}
                <button type="button" onClick={onOpenQr} className={SHARE_ITEM} style={{ "--share-glow": "rgba(245,158,11,0.55)" }}>
                  <span className={`${SHARE_CIRCLE} bg-linear-to-br from-amber-300 to-orange-500 text-zinc-950`}>
                    <QrIcon className="h-6 w-6" />
                  </span>
                  <span className={SHARE_LABEL}>QR card</span>
                </button>
                {canShare && (
                  <button type="button" onClick={nativeShare} className={SHARE_ITEM} style={{ "--share-glow": "rgba(255,255,255,0.25)" }}>
                    <span className={`${SHARE_CIRCLE} bg-zinc-700 text-white`}>
                      <EllipsisIcon className="h-6 w-6" />
                    </span>
                    <span className={SHARE_LABEL}>More</span>
                  </button>
                )}
              </div>
            </nav>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- page ---------- */

const PILL = "inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 sm:gap-1.5 sm:px-3";

export default function SmartLinkPage({ release = {}, preview = false }) {
  const [toast, setToast] = useState("");
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [visitorPick, setVisitorPick] = useState(""); // platform this visitor clicked last time
  const [query, setQuery] = useState("");
  const qrDialog = useRef(null);
  const timers = useRef({});

  const title = release.title || "Song Title";
  const artist = release.artist || "Artist Name";
  const links = (release.links || []).filter(link => safeUrl(link.url));

  // The builder preview shows what a first-time visitor sees, so it ignores the stored choice.
  useEffect(() => {
    if (preview) return;
    try { setVisitorPick(localStorage.getItem(PREFERRED_KEY) || ""); } catch { /* storage blocked */ }
  }, [preview]);

  function selectPlatform(platform) {
    track(release, platform);
    if (preview) return;
    setVisitorPick(platform);
    try { localStorage.setItem(PREFERRED_KEY, platform); } catch { /* storage blocked */ }
  }

  // The platform this visitor used last time gets a "Last used" badge in the list.
  const visitorLink = visitorPick ? links.find(l => l.platform === visitorPick) : null;
  const goongoonaloLink = links.find(l => l.platform === "goongoonalo") || null;

  const q = query.trim().toLowerCase();
  // Goongoonalo has its own button at the top, so the list shows every other platform.
  const listLinks = links.filter(l => l.platform !== "goongoonalo");
  const visible = q ? listLinks.filter(l => l.name.toLowerCase().includes(q) || l.platform.toLowerCase().includes(q)) : listLinks;
  const cover = release.cover && (release.cover.startsWith("data:image/") ? release.cover : safeUrl(release.cover));
  const released = formatDate(release.releaseDate);
  const pageUrl = safeUrl(release.url) || location.href.split(/[?#]/)[0];
  const displayUrl = pageUrl.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  const shareText = `${title}${release.artist ? " by " + release.artist : ""}, out now`;

  function notify(message) {
    setToast(message);
    clearTimeout(timers.current.toast);
    timers.current.toast = setTimeout(() => setToast(""), 1800);
  }

  async function copyLink() {
    const ok = await copyText(pageUrl);
    notify(ok ? "Link copied!" : "Couldn't copy the link");
    if (!ok) return;
    setCopied(true);
    clearTimeout(timers.current.copied);
    timers.current.copied = setTimeout(() => setCopied(false), 1800);
  }

  function openQr() {
    setQrOpen(true);
    qrDialog.current?.showModal();
  }

  return (
    <>
      <main>
        <section style={ART_COLORS} className="relative min-h-[100dvh] w-full overflow-x-clip px-4 pt-4 pb-14 text-white sm:px-6 sm:pt-12 sm:pb-18 md:pt-16">
          <div className="pointer-events-none fixed inset-0 -z-20 transition-all duration-1000 ease-out" aria-hidden="true"
            style={{ background: `radial-gradient(65% 55% at 22% 18%, color-mix(in oklab, var(--art-primary) 24%, transparent), transparent 72%),
              radial-gradient(60% 50% at 82% 24%, color-mix(in oklab, var(--art-secondary) 18%, transparent), transparent 72%),
              radial-gradient(55% 45% at 52% 85%, color-mix(in oklab, var(--art-accent) 12%, transparent), transparent 72%)` }} />
          <div className="animate-aura-pulse pointer-events-none fixed top-1/4 left-1/2 -z-10 h-[340px] w-[340px] -translate-x-1/2 rounded-full blur-[110px] sm:h-[460px] sm:w-[460px] sm:blur-[130px]" aria-hidden="true"
            style={{ background: "linear-gradient(135deg, color-mix(in oklab, var(--art-primary) 24%, transparent), color-mix(in oklab, var(--art-accent) 16%, transparent))" }} />

          <div className="relative z-10 mx-auto w-full max-w-5xl">
            <BrandBar />
            <header className="grid grid-cols-1 items-center gap-5 sm:gap-9 md:grid-cols-[minmax(0,390px)_minmax(0,1fr)] md:gap-10 lg:gap-12">
              <CoverArt cover={cover} title={title} />

              <div className="relative z-10 min-w-0 text-center md:text-left">
                <div className="inline-flex items-center justify-center gap-2 md:justify-start">
                  <DiscIcon className="h-3.5 w-3.5 text-amber-300" />
                  <span className="text-[11px] font-bold tracking-[0.18em] text-amber-300 uppercase sm:text-xs sm:tracking-[0.2em]">Official Release</span>
                </div>
                <h1 className="mt-2.5 text-[clamp(1.75rem,4.2vw,3.35rem)] leading-[1.08] font-black tracking-tight text-balance break-words text-white drop-shadow-sm sm:mt-3">{title}</h1>
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 text-base font-medium text-zinc-200 sm:mt-3 sm:gap-2 sm:text-lg md:justify-start md:text-xl">
                  <span className="break-words">{artist}</span>
                  <CircleCheckIcon className="h-4 w-4 shrink-0 text-purple-300 sm:h-5 sm:w-5" aria-hidden={undefined} role="img" aria-label="Verified artist" />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-medium sm:gap-2 sm:text-xs text-zinc-200 sm:mt-5 md:justify-start">
                  {released && (
                    <span className={PILL}>
                      <CalendarIcon className="h-3.5 w-3.5 text-zinc-300" />
                      <span>Released {released}</span>
                    </span>
                  )}
                  <span className={PILL}>
                    <RadioIcon className="h-3.5 w-3.5 text-zinc-300" />
                    <span>{links.length} {links.length === 1 ? "Platform" : "Platforms"}</span>
                  </span>
                </div>
              </div>
            </header>

            <GoongoonaloLinks songLink={goongoonaloLink} onSongClick={() => selectPlatform("goongoonalo")} />

            <section aria-labelledby="listen-heading" className="mt-8 sm:mt-14 md:mt-16">
              <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
                <div className="text-center sm:text-left">
                  <h2 id="listen-heading" className="text-xl font-bold tracking-tight text-white sm:text-2xl md:text-3xl">Choose other platforms</h2>
                  <p className="mt-1 text-xs text-zinc-300 sm:text-sm">Tap any service below to open this release directly.</p>
                </div>
                {listLinks.length >= SEARCH_FROM && (
                  <div className="relative mx-auto w-full max-w-xs sm:mx-0">
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find your app..." aria-label="Filter streaming platforms"
                      className="w-full rounded-full border border-white/15 bg-white/[0.06] py-2 pr-9 pl-9 text-xs text-white placeholder-zinc-400 transition-colors focus:border-white/40 focus:bg-white/10 focus:outline-none sm:text-sm" />
                    {query && (
                      <button type="button" onClick={() => setQuery("")} aria-label="Clear platform filter"
                        className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-300 hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-white">
                        <XIcon className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
              {listLinks.length > 0 ? (
                visible.length > 0 ? (
                  <ul role="list" className="grid list-none grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                    {visible.map((link, i) => (
                      <li key={`${link.platform}:${link.url}:${i}`} className="min-w-0">
                        <PlatformCard link={link} preferred={visitorLink === link} lastUsed={visitorLink === link} onSelect={selectPlatform} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="rounded-3xl border border-dashed border-white/20 bg-white/[0.03] p-6 text-center">
                    <p className="text-sm font-semibold text-white">No platform matched “{query}”</p>
                    <button type="button" onClick={() => setQuery("")}
                      className="mt-3 inline-flex cursor-pointer items-center rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white">
                      Show all {listLinks.length} platforms
                    </button>
                  </div>
                )
              ) : (
                <div className="rounded-3xl border border-dashed border-white/20 bg-white/[0.03] p-6 text-center sm:p-8">
                  <RadioIcon className="mx-auto h-8 w-8 text-zinc-400" />
                  <h3 className="mt-3 text-base font-bold text-white">Streaming links coming soon</h3>
                  <p className="mt-1 text-xs text-zinc-300 sm:text-sm">Platforms are synchronizing this release. Check back shortly.</p>
                </div>
              )}
            </section>

            <ShareStation pageUrl={pageUrl} shareText={shareText} title={title} artist={artist} cover={cover} copied={copied} toast={toast} onCopy={copyLink} onOpenQr={openQr} />

            <div className="mt-10 text-center sm:mt-12">
              <p className="text-xs text-zinc-400">Powered by{" "}
                <a href="https://goongoonalo.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-zinc-200 underline-offset-4 transition-colors hover:text-white hover:underline">Goongoonalo Distribution</a>
                {" "}• For artists, poets &amp; creators
              </p>
            </div>

            <QrDialog ref={qrDialog} open={qrOpen} onClose={() => setQrOpen(false)} onCopy={copyLink}
              pageUrl={pageUrl} displayUrl={displayUrl} title={title} artist={artist} cover={cover} slug={release.slug} />
          </div>
        </section>
      </main>
    </>
  );
}
