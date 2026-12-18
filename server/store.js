/* Releases are kept in data/releases.json and covers in data/uploads/. Swap this module for a real database later. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(import.meta.dirname, "..", "data"));
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "releases.json");

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

let releases = {};
try { releases = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); } catch { releases = {}; }

function saveNow() {
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(releases, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

let saveTimer = null;
function saveSoon() { // batches view/click counters
  if (saveTimer) return;
  saveTimer = setTimeout(() => { saveTimer = null; saveNow(); }, 2000);
}

export function flush() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  saveNow();
}

export const get = slug => (Object.hasOwn(releases, slug) ? releases[slug] : undefined);
export const list = () => Object.values(releases).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export function put(release) {
  releases[release.slug] = release;
  saveNow();
}

export function remove(slug) {
  removeCover(releases[slug]?.cover);
  delete releases[slug];
  saveNow();
}

export function countView(release) {
  release.views = (release.views || 0) + 1;
  saveSoon();
}

export function countClick(release, platform) {
  release.clicks[platform] = (release.clicks[platform] || 0) + 1;
  saveSoon();
}

// Saves a data: URL cover and returns its public path.
export function saveCover(dataUrl, slug) {
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/.exec(String(dataUrl || ""));
  if (!match) throw Object.assign(new Error("Cover must be a JPEG, PNG or WebP image"), { status: 400 });
  const ext = match[1] === "jpeg" ? "jpg" : match[1];
  const file = `${slug}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, file), Buffer.from(match[2], "base64"));
  return `/uploads/${file}`;
}

export function removeCover(coverPath) {
  if (!coverPath || !coverPath.startsWith("/uploads/")) return;
  fs.rm(path.join(UPLOADS_DIR, path.basename(coverPath)), () => {});
}
