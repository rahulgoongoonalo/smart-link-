import { useState } from "react";

export default function Library({ releases, error, onEdit, onDelete, notify }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const list = (releases || []).filter(r => !q || `${r.title} ${r.artist} ${r.slug}`.toLowerCase().includes(q));

  let body;
  if (error) body = <div className="notice">{error}</div>;
  else if (!releases) body = <div className="notice">Loading…</div>;
  else if (!releases.length) body = <div className="notice">No smart links yet. Your published songs will show up here.</div>;
  else if (!list.length) body = <div className="notice">No songs match "{query}".</div>;
  else body = (
    <div className="rel-grid">
      {list.map(r => {
        const clicks = Object.values(r.clicks || {}).reduce((a, b) => a + b, 0);
        return (
          <div className="rel" key={r.slug}>
            {r.coverUrl ? <img src={r.coverUrl} alt="" loading="lazy" /> : <div className="noimg" />}
            <div className="rel-body">
              <div className="rel-title">{r.title}</div>
              <div className="rel-artist">{r.artist}</div>
              <div className="rel-stats"><b>{r.views || 0}</b> views · <b>{clicks}</b> clicks · {r.links.length} platforms</div>
              <div className="actions">
                <button className="btn small" type="button"
                  onClick={() => navigator.clipboard.writeText(r.url).then(() => notify("Link copied"))}>Copy link</button>
                <a className="btn small" href={r.url} target="_blank" rel="noopener noreferrer">Open</a>
                <button className="btn small" type="button" onClick={() => onEdit(r)}>Edit</button>
                <button className="btn small danger" type="button" onClick={() => onDelete(r)}>Delete</button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <section className="shell library">
      <div className="library-head">
        <h2>Your smart links</h2>
        <input type="text" className="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search songs or artists" />
      </div>
      {body}
    </section>
  );
}
