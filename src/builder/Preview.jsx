import { useEffect, useRef, useState } from "react";

// Renders the real smart link page in an iframe and streams the draft into it.
export default function Preview({ release }) {
  const frame = useRef(null);
  const box = useRef(null);
  const latest = useRef(release);
  const [mode, setMode] = useState("mobile");
  const [size, setSize] = useState({ w: 0, h: 0 });

  latest.current = release;
  const send = () => frame.current?.contentWindow?.postMessage({ type: "gg-release", release: latest.current }, location.origin);

  useEffect(() => {
    const onMessage = e => { if (e.origin === location.origin && e.data?.type === "gg-preview-ready") send(); };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    const t = setTimeout(send, 80);
    return () => clearTimeout(t);
  }, [release]);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const desktop = mode === "desktop";
  const width = desktop ? 1100 : Math.min(size.w, 420);
  const scale = desktop && size.w ? size.w / width : 1;
  const style = {
    width,
    height: size.h / scale,
    left: desktop ? 0 : (size.w - width) / 2,
    transform: `scale(${scale})`
  };

  return (
    <aside className="preview-col" aria-label="Live preview">
      <div className="preview-head">
        <h2>Live preview</h2>
        <div className="seg" role="group" aria-label="Preview size">
          {["mobile", "desktop"].map(m => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === "mobile" ? "Mobile" : "Desktop"}
            </button>
          ))}
        </div>
      </div>
      <div className="frame-box" ref={box}>
        <iframe ref={frame} src="/preview" title="Smart link preview" style={style} />
      </div>
    </aside>
  );
}
