import { ICONS } from "./icons.js";
import { byId } from "./platforms.js";
import goongoonaloLogo from "../assets/logos/goongoonalo.png";
import appleMusicLogo from "../assets/logos/applemusic.png";
import amazonMusicLogo from "../assets/logos/amazonmusic.png";
import gaanaLogo from "../assets/logos/gaana.png";
import jioSaavnLogo from "../assets/logos/jiosaavn.png";

// Official app logos (160×160, cropped from logo/). These win over the drawn icons.
const LOGOS = {
  goongoonalo: goongoonaloLogo,
  applemusic: appleMusicLogo,
  amazonmusic: amazonMusicLogo,
  gaana: gaanaLogo,
  jiosaavn: jioSaavnLogo
};

export { goongoonaloLogo };

export function Svg({ d }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d={d} /></svg>;
}

// App logo where we have one, then a drawn brand icon, otherwise a coloured letter badge.
export default function PlatformIcon({ platform, name }) {
  const p = byId[platform];
  if (LOGOS[platform]) {
    return <span className="pf-logo"><img src={LOGOS[platform]} alt="" width="160" height="160" /></span>;
  }
  if (p && p.icon && ICONS[p.icon]) {
    return <span className="pf-icon" style={{ color: p.color }}><Svg d={ICONS[p.icon]} /></span>;
  }
  const letter = p ? p.badge : (name || "?").replace(/^www\./, "").charAt(0).toUpperCase();
  return <span className="pf-badge" style={{ background: p ? p.color : "#5b5566" }}>{letter || "?"}</span>;
}
