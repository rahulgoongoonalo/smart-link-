import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api.js";
import CoverPicker from "./CoverPicker.jsx";
import LinksEditor from "./LinksEditor.jsx";
import Preview from "./Preview.jsx";
import Library from "./Library.jsx";
import { goongoonaloLogo } from "../shared/PlatformIcon.jsx";

const EMPTY = { title: "", artist: "", releaseDate: "", slug: "" };

function useToast() {
  const [message, setMessage] = useState("");
  const timer = useRef();
  const notify = useCallback(text => {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 1800);
  }, []);
  return [message, notify];
}

export default function App() {
  const [form, setForm] = useState(EMPTY);
  const [cover, setCover] = useState("");
  const [coverChanged, setCoverChanged] = useState(false);
  const [links, setLinks] = useState([]);
  const [editing, setEditing] = useState(null); // slug of the release being edited
  const [published, setPublished] = useState(null); // { url, message }
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [releases, setReleases] = useState(null);
  const [libraryError, setLibraryError] = useState("");
  const [toast, notify] = useToast();
  const titleInput = useRef(null);

  const set = field => e => setForm(f => ({ ...f, [field]: field === "slug" ? e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") : e.target.value }));

  const release = useMemo(() => ({
    title: form.title.trim(), artist: form.artist.trim(), releaseDate: form.releaseDate.trim(),
    cover, links, url: published?.url || ""
  }), [form, cover, links, published]);

  const loadLibrary = useCallback(async () => {
    try {
      const data = await api("GET", "/api/releases");
      setReleases(data.releases);
      setLibraryError("");
    } catch (err) { setLibraryError(err.message); }
  }, []);
  useEffect(() => { loadLibrary(); }, [loadLibrary]);

  function startEditing(r, scroll = true) {
    setEditing(r.slug);
    setForm({ title: r.title, artist: r.artist || "", releaseDate: r.releaseDate || "", slug: r.slug });
    setCover(r.coverUrl || "");
    setCoverChanged(false);
    setLinks(r.links.map(l => ({ ...l })));
    setError("");
    if (scroll) {
      setPublished({ url: r.url, message: "Editing this live link" });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function reset() {
    setEditing(null); setForm(EMPTY); setCover(""); setCoverChanged(false);
    setLinks([]); setPublished(null); setError("");
  }

  async function publish(e) {
    e.preventDefault();
    setError("");
    if (!release.title) { setError("Add the song title first."); titleInput.current.focus(); return; }
    if (!links.length) { setError("Add at least one streaming link."); return; }
    const body = { title: release.title, artist: release.artist, releaseDate: release.releaseDate, links };
    if (coverChanged) body.cover = cover;
    setBusy(true);
    try {
      if (editing) {
        const { release: saved } = await api("PUT", `/api/releases/${encodeURIComponent(editing)}`, body);
        setPublished({ url: saved.url, message: "Changes saved. Same link, updated page" });
      } else {
        body.slug = form.slug.replace(/^-+|-+$/g, "");
        const { release: saved } = await api("POST", "/api/releases", body);
        startEditing(saved, false);
        setPublished({ url: saved.url, message: "Your smart link is live" });
      }
      setCoverChanged(false);
      loadLibrary();
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  }

  async function remove(r) {
    if (!confirm(`Delete the smart link for "${r.title}"? The link /l/${r.slug} will stop working.`)) return;
    try {
      await api("DELETE", `/api/releases/${encodeURIComponent(r.slug)}`);
      if (editing === r.slug) reset();
      notify("Deleted");
      loadLibrary();
    } catch (err) { notify(err.message); }
  }

  return (
    <>
      <header className="topbar shell">
        <a className="brand" href="/create"><img className="brand-mark" src={goongoonaloLogo} alt="" width="38" height="38" /><span className="brand-name">Goongoonalo<span>.</span></span></a>
        <span className="top-label">Smart link builder</span>
      </header>

      <div className="shell layout">
        <section>
          <h1>Create a smart link</h1>
          <p className="lead">Upload the cover, paste the song's links, publish. One link for every platform.</p>

          {editing && (
            <div className="editing-banner show">
              <span>Editing <b>{form.title} (/{editing})</b></span>
              <button className="btn small" type="button" onClick={reset}>Start a new one</button>
            </div>
          )}

          <form onSubmit={publish} autoComplete="off">
            <div className="card">
              <h2><span className="step">1</span>Cover art</h2>
              <CoverPicker cover={cover} notify={notify} onChange={value => { setCover(value); setCoverChanged(true); }} />
            </div>

            <div className="card">
              <h2><span className="step">2</span>Song details</h2>
              <div className="row2">
                <div className="field"><label htmlFor="title">Song title *</label>
                  <input ref={titleInput} type="text" id="title" maxLength={150} required placeholder="e.g. Kahaan" value={form.title} onChange={set("title")} /></div>
                <div className="field"><label htmlFor="artist">Artist(s)</label>
                  <input type="text" id="artist" maxLength={200} placeholder="e.g. Tanish" value={form.artist} onChange={set("artist")} /></div>
              </div>
              <div className="row2">
                <div className="field"><label htmlFor="slug">Custom link (optional)</label>
                  <div className="prefix"><span>{location.host}/l/</span>
                    <input type="text" id="slug" maxLength={64} placeholder="auto from title" value={form.slug} disabled={!!editing} onChange={set("slug")} /></div>
                </div>
                <div className="field"><label htmlFor="releaseDate">Release date (optional)</label>
                  <input type="text" id="releaseDate" maxLength={40} placeholder="e.g. 28 Oct 2026" value={form.releaseDate} onChange={set("releaseDate")} /></div>
              </div>
            </div>

            <div className="card">
              <h2><span className="step">3</span>Streaming links</h2>
              <LinksEditor links={links} onChange={setLinks}
                onTitleGuess={title => setForm(f => (f.title.trim() ? f : { ...f, title }))} />
            </div>

            <div className="card">
              <h2><span className="step">4</span>Publish</h2>
              <div className="actions">
                <button className="btn primary" type="submit" disabled={busy}>{editing ? "Save changes" : "Publish smart link"}</button>
              </div>
              <div className="error" role="alert">{error}</div>
              {published && (
                <div className="result show">
                  <strong>{published.message}</strong>
                  <div className="url-line">
                    <input type="text" readOnly value={published.url} />
                    <button className="btn small" type="button" onClick={() => navigator.clipboard.writeText(published.url).then(() => notify("Link copied"))}>Copy</button>
                    <a className="btn small" href={published.url} target="_blank" rel="noopener noreferrer">Open</a>
                  </div>
                </div>
              )}
            </div>
          </form>
        </section>

        <Preview release={release} />
      </div>

      <Library releases={releases} error={libraryError} onEdit={startEditing} onDelete={remove} notify={notify} />

      <div className={`toast${toast ? " show" : ""}`} role="status" aria-live="polite">{toast}</div>
    </>
  );
}
