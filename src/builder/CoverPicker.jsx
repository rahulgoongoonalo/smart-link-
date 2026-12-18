import { useRef, useState } from "react";
import { resizeImage } from "./api.js";

export default function CoverPicker({ cover, onChange, notify }) {
  const [dragging, setDragging] = useState(false);
  const input = useRef(null);

  async function take(file) {
    if (!file) return;
    try { onChange(await resizeImage(file)); }
    catch (err) { notify(err.message); }
  }

  const dragProps = {
    onDragEnter: e => { e.preventDefault(); setDragging(true); },
    onDragOver: e => { e.preventDefault(); setDragging(true); },
    onDragLeave: e => { e.preventDefault(); setDragging(false); },
    onDrop: e => { e.preventDefault(); setDragging(false); take(e.dataTransfer.files[0]); }
  };

  return (
    <div className="cover-row">
      <label className={`drop${dragging ? " drag" : ""}`} {...dragProps}>
        {cover ? <img src={cover} alt="" /> : <span>Drop image here<br />or click to upload</span>}
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => take(e.target.files[0])} />
      </label>
      <div>
        <p className="hint" style={{ marginTop: 0 }}>Square JPG or PNG, ideally 3000×3000. It's resized to 1400px for fast loading.</p>
        {cover && (
          <button className="btn small danger" type="button" onClick={() => { input.current.value = ""; onChange(""); }}>
            Remove cover
          </button>
        )}
      </div>
    </div>
  );
}
