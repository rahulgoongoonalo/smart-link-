/* Goongoonalo smart links server (Express).
 *
 *   /create                      React builder
 *   /preview                     smart link page used by the builder's live preview
 *   /l/<slug> (and /<slug>)      public smart link page (with social preview tags)
 *   /api/releases                GET list, POST create            (admin)
 *   /api/releases/<slug>         GET one, PUT update, DELETE      (admin)
 *   /api/releases/<slug>/click   POST click tracking              (public)
 *
 * `npm run dev` serves the React source through Vite with hot reload.
 * `npm run build && npm start` serves the built files from dist/.
 *
 * Env: PORT (3000), ADMIN_KEY (protects the builder API when set),
 *      PUBLIC_URL (e.g. https://link.goongoonalo.com), DATA_DIR (./data)
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import express from "express";
import { safeUrl } from "../src/shared/platforms.js";
import * as store from "./store.js";

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || "";
const PUBLIC_URL = (process.env.PUBLIC_URL || "").replace(/\/+$/, "");
const IS_PROD = process.env.NODE_ENV === "production";
const ROOT = path.join(import.meta.dirname, "..");
const DIST = path.join(ROOT, "dist");
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
const RESERVED = new Set(["create", "preview", "api", "l", "uploads", "assets", "src", "node_modules", "favicon.ico", "robots.txt"]);

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const UNSAFE_JSON = new RegExp("[<" + String.fromCharCode(0x2028, 0x2029) + "]", "g");
const safeJson = value => JSON.stringify(value).replace(UNSAFE_JSON, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
const clip = (value, max) => String(value ?? "").trim().slice(0, max);
const httpError = (status, message) => Object.assign(new Error(message), { status });

function slugify(text) {
  return String(text || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "release";
}

function uniqueSlug(base) {
  let slug = base;
  while (store.get(slug) || RESERVED.has(slug)) slug = `${base}-${crypto.randomBytes(2).toString("hex")}`;
  return slug;
}

function baseUrl(req) {
  if (PUBLIC_URL) return PUBLIC_URL;
  const proto = String(req.headers["x-forwarded-proto"] || req.protocol).split(",")[0].trim();
  return `${proto}://${req.headers["x-forwarded-host"] || req.get("host")}`;
}

function cleanLinks(links) {
  if (!Array.isArray(links)) return [];
  return links.slice(0, 40).map(link => ({
    platform: clip(link?.platform, 40).toLowerCase().replace(/[^a-z0-9-]/g, "") || "link",
    name: clip(link?.name, 60),
    url: safeUrl(link?.url).slice(0, 2000),
    action: clip(link?.action, 20) || "Play"
  })).filter(link => link.url && link.name);
}

const adminView = (rel, req) => ({ ...rel, coverUrl: rel.cover ? baseUrl(req) + rel.cover : "", url: `${baseUrl(req)}/l/${rel.slug}` });

function requireAdmin(req, res, next) {
  if (!ADMIN_KEY) return next();
  const given = Buffer.from(String(req.get("x-admin-key") || ""));
  const want = Buffer.from(ADMIN_KEY);
  if (given.length === want.length && crypto.timingSafeEqual(given, want)) return next();
  res.status(401).json({ error: "Admin key required" });
}

// ---------- API ----------
const api = express.Router();
api.use(express.json({ limit: "15mb" }));

api.post("/releases/:slug/click", (req, res) => {
  const rel = store.get(req.params.slug);
  if (!rel) return res.status(404).json({ error: "Not found" });
  const platform = clip(req.body?.platform, 40).replace(/[^a-z0-9-]/g, "");
  if (rel.links.some(l => l.platform === platform)) store.countClick(rel, platform);
  res.status(204).end();
});

api.use(requireAdmin);

api.get("/releases", (req, res) => {
  res.json({ releases: store.list().map(r => adminView(r, req)) });
});

api.post("/releases", (req, res) => {
  const body = req.body || {};
  const title = clip(body.title, 150);
  if (!title) throw httpError(400, "Song title is required");
  const requested = clip(body.slug, 64).toLowerCase();
  if (requested && (!SLUG_RE.test(requested) || RESERVED.has(requested))) throw httpError(400, "Link name can only use a-z, 0-9 and dashes");
  if (requested && store.get(requested)) throw httpError(409, `"${requested}" is already taken`);
  const slug = requested || uniqueSlug(slugify(title));
  const now = new Date().toISOString();
  const rel = {
    slug, title, artist: clip(body.artist, 200), releaseDate: clip(body.releaseDate, 40),
    cover: body.cover ? store.saveCover(body.cover, slug) : "", links: cleanLinks(body.links),
    views: 0, clicks: {}, createdAt: now, updatedAt: now
  };
  store.put(rel);
  res.status(201).json({ release: adminView(rel, req) });
});

api.get("/releases/:slug", (req, res) => {
  const rel = store.get(req.params.slug);
  if (!rel) throw httpError(404, "Release not found");
  res.json({ release: adminView(rel, req) });
});

api.put("/releases/:slug", (req, res) => {
  const rel = store.get(req.params.slug);
  if (!rel) throw httpError(404, "Release not found");
  const body = req.body || {};
  if ("title" in body) {
    const title = clip(body.title, 150);
    if (!title) throw httpError(400, "Song title is required");
    rel.title = title;
  }
  if ("artist" in body) rel.artist = clip(body.artist, 200);
  if ("releaseDate" in body) rel.releaseDate = clip(body.releaseDate, 40);
  if ("links" in body) rel.links = cleanLinks(body.links);
  if (body.cover && String(body.cover).startsWith("data:")) {
    const old = rel.cover;
    rel.cover = store.saveCover(body.cover, rel.slug);
    store.removeCover(old);
  } else if (body.cover === "") {
    store.removeCover(rel.cover);
    rel.cover = "";
  }
  rel.updatedAt = new Date().toISOString();
  store.put(rel);
  res.json({ release: adminView(rel, req) });
});

api.delete("/releases/:slug", (req, res) => {
  if (!store.get(req.params.slug)) throw httpError(404, "Release not found");
  store.remove(req.params.slug);
  res.json({ ok: true });
});

api.use((req, res) => res.status(404).json({ error: "Not found" }));
api.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status === 413 ? "Upload too large (max 15 MB)" : status < 500 ? err.message : "Server error" });
});

// ---------- pages ----------
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", true);
app.use("/api", api);
app.use("/uploads", express.static(store.UPLOADS_DIR, { immutable: true, maxAge: "1y", index: false }));

let vite;
if (IS_PROD) {
  app.use("/assets", express.static(path.join(DIST, "assets"), { immutable: true, maxAge: "1y" }));
} else {
  const { createServer } = await import("vite");
  vite = await createServer({ root: ROOT, server: { middlewareMode: true }, appType: "custom" });
  app.use(vite.middlewares);
}

async function template(file, url) {
  if (IS_PROD) return fs.promises.readFile(path.join(DIST, file), "utf8");
  return vite.transformIndexHtml(url, await fs.promises.readFile(path.join(ROOT, file), "utf8"));
}

function smartLinkHead(rel, req) {
  const base = baseUrl(req);
  const url = `${base}/l/${rel.slug}`;
  const cover = rel.cover ? base + rel.cover : "";
  const heading = `${rel.artist ? rel.artist + " – " : ""}${rel.title}`;
  const names = rel.links.map(l => l.name).slice(0, 5).join(", ");
  const description = names ? `Listen on ${names}${rel.links.length > 5 ? " and more" : ""}.` : "Listen now.";
  const data = { slug: rel.slug, title: rel.title, artist: rel.artist, releaseDate: rel.releaseDate, cover, links: rel.links, url, track: true };
  const head = [
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<link rel="canonical" href="${escapeHtml(url)}">`,
    `<meta property="og:site_name" content="Goongoonalo">`,
    `<meta property="og:type" content="music.song">`,
    `<meta property="og:title" content="${escapeHtml(heading)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(url)}">`,
    cover && `<meta property="og:image" content="${escapeHtml(cover)}">`,
    cover && `<meta property="og:image:alt" content="${escapeHtml(rel.title)} cover art">`,
    `<meta name="twitter:card" content="${cover ? "summary_large_image" : "summary"}">`,
    `<meta name="twitter:title" content="${escapeHtml(heading)}">`,
    cover && `<meta name="twitter:image" content="${escapeHtml(cover)}">`
  ].filter(Boolean).join("\n  ");
  return { heading, head, data };
}

const sendHtml = (res, html, status = 200) => res.status(status).set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }).send(html);

app.get("/", (req, res) => res.redirect(302, "/create"));
app.get("/create", async (req, res, next) => {
  try { sendHtml(res, await template("create.html", req.originalUrl)); } catch (err) { next(err); }
});
app.get("/preview", async (req, res, next) => {
  try {
    const html = (await template("smartlink.html", req.originalUrl)).replace("<!--HEAD-->", '<meta name="robots" content="noindex">').replace("<!--DATA-->", "");
    sendHtml(res, html);
  } catch (err) { next(err); }
});
app.get(["/:slug", "/l/:slug"], async (req, res, next) => {
  try {
    const rel = store.get(req.params.slug);
    if (!rel) {
      return sendHtml(res, "<!doctype html><meta charset=utf-8><title>Not found</title><p style='font-family:sans-serif;padding:40px'>This smart link doesn't exist.</p>", 404);
    }
    store.countView(rel);
    const { heading, head, data } = smartLinkHead(rel, req);
    const html = (await template("smartlink.html", req.originalUrl))
      .replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(heading)} · Listen now</title>`)
      .replace("<!--HEAD-->", () => head)
      .replace("<!--DATA-->", () => `<script>window.RELEASE = ${safeJson(data)};</script>`);
    sendHtml(res, html);
  } catch (err) { next(err); }
});

app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  vite?.ssrFixStacktrace(err);
  console.error(err);
  res.status(500).send("Server error");
});

for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { store.flush(); process.exit(0); });

app.listen(PORT, () => {
  console.log(`Goongoonalo smart links (${IS_PROD ? "production" : "dev"}) at http://localhost:${PORT}/create`);
  if (!ADMIN_KEY) console.log("Note: ADMIN_KEY is not set, so anyone who can reach /create can publish. Set it before going live.");
});
