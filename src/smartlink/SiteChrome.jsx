/* Goongoonalo bar at the top of the smart link page: logo plus "Download app" and
   "Distribute your music". Styling matches goongoonalo.com/l/<slug>. */
import { MicVocalIcon, SmartphoneIcon } from "./icons.jsx";
import logo from "../assets/logo-high.webp";

const SITE = "https://goongoonalo.com";

const BUTTON = "inline-flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 text-[13px] leading-tight font-bold whitespace-nowrap transition-[background-color,border-color,filter] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.97] max-[419px]:gap-1 max-[419px]:px-1.5 max-[419px]:text-xs max-[359px]:text-[11px] md:px-4 md:text-sm";
// Icons drop out on narrow phones so the full labels fit.
const ICON = "h-4 w-4 shrink-0 max-[399px]:hidden";

export function BrandBar() {
  return (
    <nav aria-label="Goongoonalo" className="flex flex-col gap-2.5 rounded-2xl border border-white/12 bg-zinc-900/70 p-3 backdrop-blur-sm md:flex-row md:items-center md:justify-between md:gap-6 md:px-4 mb-4 sm:mb-10">
      <a className="flex min-w-0 items-center gap-2.5 self-start rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:self-center" href={SITE + "/"}>
        <img alt="" loading="lazy" width="40" height="40" className="h-8 w-8 shrink-0 object-contain sm:h-10 sm:w-10" src={logo} />
        <span className="text-[15px] font-bold tracking-wide text-white sm:text-base">Goongoonalo</span>
      </a>
      <div className="grid grid-cols-2 gap-2 md:flex md:shrink-0">
        <a href={SITE + "/app"} className={`${BUTTON} border-transparent bg-linear-to-r bg-origin-border from-purple-600 to-amber-500 text-white shadow-[0_4px_18px_-4px_rgba(168,36,247,0.6)] hover:brightness-110`}>
          <SmartphoneIcon className={ICON} />
          <span className="truncate">Download app</span>
        </a>
        <a href="https://artists.goongoonalo.com/" target="_blank" rel="noopener noreferrer" className={`${BUTTON} border-[#7fd3dc]/30 bg-linear-to-r bg-origin-border from-[#13262c] via-[#1f4f5b] to-[#52b0ba] text-white shadow-[0_4px_18px_-4px_rgba(78,163,176,0.65)] hover:brightness-110`}>
          <MicVocalIcon className={ICON} />
          <span className="truncate max-[359px]:text-center max-[359px]:whitespace-normal">Distribute your music</span>
        </a>
      </div>
    </nav>
  );
}
