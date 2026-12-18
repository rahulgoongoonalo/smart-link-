import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import SmartLinkPage from "./SmartLinkPage.jsx";
import "./smartlink.css";

const isPreview = location.pathname === "/preview";

function App() {
  const [release, setRelease] = useState(window.RELEASE || {});

  // In the builder, the page sits in an iframe and receives live updates.
  useEffect(() => {
    if (!isPreview) return;
    const onMessage = event => {
      if (event.origin === location.origin && event.data?.type === "gg-release") setRelease(event.data.release);
    };
    window.addEventListener("message", onMessage);
    parent.postMessage({ type: "gg-preview-ready" }, location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    document.title = `${release.artist ? release.artist + " – " : ""}${release.title || "Song title"} · Listen now`;
  }, [release.artist, release.title]);

  return <SmartLinkPage release={release} preview={isPreview} />;
}

createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
