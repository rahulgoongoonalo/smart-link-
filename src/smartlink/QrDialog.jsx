/* "Scan to Listen" dialog: QR code for the smart link, plus a downloadable studio QR card. */
import { forwardRef, useEffect, useState } from "react";
import QRCode from "qrcode";
import { CopyIcon, DownloadIcon, QrIcon, XIcon } from "./icons.jsx";

const loadImage = src => new Promise((resolve, reject) => {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

// Shortens text with an ellipsis until it fits the width.
function fit(g, text, maxWidth) {
  if (g.measureText(text).width <= maxWidth) return text;
  let s = text;
  while (s.length > 1 && g.measureText(s + "…").width > maxWidth) s = s.slice(0, -1);
  return s.trimEnd() + "…";
}

async function drawCard({ qr, cover, title, artist, displayUrl }) {
  const W = 1080, H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  await Promise.all(["900 64px grift", "600 30px grift"].map(f => document.fonts?.load(f).catch(() => {})));

  g.fillStyle = "#0c0c11";
  g.fillRect(0, 0, W, H);
  const glow = (x, y, r, color) => {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "rgba(12,12,17,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  };
  glow(240, 240, 760, "rgba(168,36,247,0.34)");
  glow(890, 330, 620, "rgba(232,56,159,0.22)");
  glow(540, 1220, 640, "rgba(245,158,11,0.16)");

  // Cover art
  const size = 380, cx = (W - size) / 2, cy = 96;
  const art = cover ? await loadImage(cover).catch(() => null) : null;
  g.save();
  g.shadowColor = "rgba(0,0,0,0.7)";
  g.shadowBlur = 60;
  g.shadowOffsetY = 24;
  roundRect(g, cx, cy, size, size, 36);
  g.fillStyle = "#18181b";
  g.fill();
  g.restore();
  g.save();
  roundRect(g, cx, cy, size, size, 36);
  g.clip();
  if (art) g.drawImage(art, cx, cy, size, size);
  g.restore();
  roundRect(g, cx, cy, size, size, 36);
  g.strokeStyle = "rgba(255,255,255,0.2)";
  g.lineWidth = 2;
  g.stroke();

  // Title and artist
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillStyle = "#ffffff";
  g.font = '900 62px grift, "grift Fallback", Arial, sans-serif';
  g.fillText(fit(g, title, W - 140), W / 2, 570);
  g.fillStyle = "#e4e4e7";
  g.font = '500 30px grift, "grift Fallback", Arial, sans-serif';
  g.fillText(fit(g, artist, W - 160), W / 2, 618);

  // QR on a white panel
  const qrImg = await loadImage(qr);
  const panel = 440, px = (W - panel) / 2, py = 670;
  roundRect(g, px, py, panel, panel, 40);
  g.fillStyle = "#ffffff";
  g.fill();
  g.drawImage(qrImg, px + 28, py + 28, panel - 56, panel - 56);

  g.fillStyle = "#ffd236";
  g.font = '700 24px grift, "grift Fallback", Arial, sans-serif';
  g.letterSpacing = "5px";
  g.fillText("SCAN TO LISTEN", W / 2, 1172);
  g.letterSpacing = "0px";
  g.fillStyle = "#d4d4d8";
  g.font = '26px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  g.fillText(fit(g, displayUrl, W - 160), W / 2, 1218);
  g.fillStyle = "#9f9fa9";
  g.font = '600 24px grift, "grift Fallback", Arial, sans-serif';
  g.fillText("Goongoonalo", W / 2, 1290);

  return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
}

const QrDialog = forwardRef(function QrDialog({ open, onClose, pageUrl, displayUrl, title, artist, cover, slug, onCopy }, ref) {
  const [qr, setQr] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !pageUrl) return;
    let live = true;
    QRCode.toDataURL(pageUrl, { margin: 1, width: 640, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#ffffff" } })
      .then(url => { if (live) setQr(url); }, () => {});
    return () => { live = false; };
  }, [open, pageUrl]);

  async function saveCard() {
    if (!qr || saving) return;
    setSaving(true);
    try {
      const blob = await drawCard({ qr, cover, title, artist, displayUrl });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${slug || "goongoonalo"}-qr-card.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch {
      // A cover from another site without CORS can't be drawn; save the QR on its own instead.
      const a = document.createElement("a");
      a.href = qr;
      a.download = `${slug || "goongoonalo"}-qr.png`;
      a.click();
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog ref={ref} closedby="any" aria-labelledby="qr-dialog-title" onClose={onClose}
      onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      className="smart-link-dialog m-auto max-h-[90dvh] w-[min(calc(100vw-2rem),360px)] overflow-y-auto rounded-3xl border border-white/20 bg-[#121118] p-5 text-white shadow-2xl ring-1 ring-white/10">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-600/30 text-purple-300 ring-1 ring-purple-500/40">
            <QrIcon className="h-4 w-4" />
          </span>
          <h1 id="qr-dialog-title" className="truncate text-base font-bold tracking-tight text-white">Scan to Listen</h1>
        </div>
        <button type="button" autoFocus onClick={() => ref.current?.close()} aria-label="Close QR dialog"
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-all hover:scale-105 hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95">
          <XIcon className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 text-center">
        <p className="line-clamp-1 text-sm font-semibold text-white">{title}</p>
        <p className="mt-0.5 line-clamp-1 text-xs text-zinc-300">{artist}</p>
      </div>
      <div className="relative mx-auto my-4 flex aspect-square w-48 items-center justify-center overflow-hidden rounded-2xl bg-white p-2.5 shadow-lg ring-2 ring-white/20 sm:w-52">
        {qr ? (
          <img src={qr} alt={`QR code for ${title}`} className="h-full w-full object-contain" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-400">
            <QrIcon className="h-8 w-8 animate-pulse" />
          </div>
        )}
      </div>
      <p className="text-center text-xs text-zinc-300">Point your camera to open this release</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onCopy}
          className="flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95">
          <CopyIcon className="h-3.5 w-3.5" />
          <span>Copy Link</span>
        </button>
        <button type="button" disabled={!qr || saving} onClick={saveCard}
          className="flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-amber-500 px-3 py-2 text-xs font-semibold text-white shadow-md shadow-purple-600/30 transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-50">
          <DownloadIcon className="h-3.5 w-3.5" />
          <span>{saving ? "Saving…" : "Save QR Card"}</span>
        </button>
      </div>
    </dialog>
  );
});

export default QrDialog;
