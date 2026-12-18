const KEY_STORE = "gg-admin-key";

function getKey() { try { return localStorage.getItem(KEY_STORE) || ""; } catch { return ""; } }
function setKey(value) { try { localStorage.setItem(KEY_STORE, value); } catch { /* storage blocked */ } }

// JSON request to the backend. Asks for the admin key once if the server requires it.
export async function api(method, url, body, retried = false) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json", "X-Admin-Key": getKey() },
    body: body ? JSON.stringify(body) : undefined
  });
  if (res.status === 401 && !retried) {
    const key = prompt("Enter the Goongoonalo admin key to manage smart links:");
    if (key) { setKey(key.trim()); return api(method, url, body, true); }
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// Shrinks a cover to at most `max` px and returns a JPEG data URL.
export function resizeImage(file, max = 1400) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return reject(new Error("Please use a JPG, PNG or WebP image."));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.9));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That image couldn't be read.")); };
    img.src = url;
  });
}
