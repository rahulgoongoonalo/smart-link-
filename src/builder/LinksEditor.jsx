import { useState } from "react";
import { parseLinks, sortLinks } from "../shared/platforms.js";
import PlatformIcon from "../shared/PlatformIcon.jsx";

// A short line with no URL (e.g. "DZ") in the pasted text is most likely the song title.
const guessTitle = text => text.split(/\r?\n/).map(s => s.trim())
  .find(s => s && s.length <= 60 && !/https?:\/\//i.test(s) && !/:$/.test(s)) || "";

export default function LinksEditor({ links, onChange, onTitleGuess }) {
  const [paste, setPaste] = useState("");
  const [hint, setHint] = useState("");

  function add(text) {
    const found = parseLinks(text);
    const existing = new Set(links.map(l => l.url));
    const fresh = found.filter(l => !existing.has(l.url));
    const title = guessTitle(text);
    if (title) onTitleGuess(title);
    setHint(found.length
      ? `Added ${fresh.length} link${fresh.length === 1 ? "" : "s"}${found.length > fresh.length ? ` (${found.length - fresh.length} already in the list)` : ""}.`
      : "No links found. Make sure each one starts with https://");
    if (fresh.length) {
      onChange(sortLinks([...links, ...fresh]));
      setPaste("");
    }
  }

  const update = (i, patch) => onChange(links.map((link, j) => (j === i ? { ...link, ...patch } : link)));
  const move = (i, step) => {
    const next = [...links];
    [next[i], next[i + step]] = [next[i + step], next[i]];
    onChange(next);
  };

  return (
    <>
      <label htmlFor="paste">Paste all the song's links at once, in any format. Platforms are detected automatically.</label>
      <textarea id="paste" value={paste} onChange={e => setPaste(e.target.value)}
        onPaste={e => {
          const text = e.clipboardData.getData("text");
          if (parseLinks(text).length) { e.preventDefault(); add(text); }
        }}
        placeholder={"https://open.spotify.com/track/…\nhttps://music.apple.com/…\nhttps://www.jiosaavn.com/…\nListen to it here: https://gaana.com/song/…"} />
      <div className="actions" style={{ marginTop: 10 }}>
        <button className="btn gold" type="button" onClick={() => add(paste)}>Add links</button>
        <span className="hint">{hint}</span>
      </div>

      <div className="links">
        {links.map((link, i) => (
          <div className="link-item" key={link.url}>
            <PlatformIcon platform={link.platform} name={link.name} />
            <div className="meta">
              <input type="text" value={link.name} maxLength={60} aria-label="Button label"
                onChange={e => update(i, { name: e.target.value })} />
              <a className="url" href={link.url} target="_blank" rel="noopener noreferrer" title={link.url}>{link.url}</a>
            </div>
            <div className="link-tools">
              <button type="button" className="icon-btn" disabled={i === 0} aria-label="Move up" onClick={() => move(i, -1)}>↑</button>
              <button type="button" className="icon-btn" disabled={i === links.length - 1} aria-label="Move down" onClick={() => move(i, 1)}>↓</button>
              <button type="button" className="icon-btn del" aria-label="Remove" onClick={() => onChange(links.filter((_, j) => j !== i))}>✕</button>
            </div>
          </div>
        ))}
      </div>
      {links.length === 0 && <div className="empty-links">No links yet. Paste them above.</div>}
    </>
  );
}
