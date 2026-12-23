import type { CoverId } from "@/lib/forms/schema";
import { cn } from "@/lib/cn";

/**
 * The band above a form, drawn in the form's accent colour. Flat shapes only: lighter ones
 * are white at a low opacity. The box has a fixed height, so nothing moves while loading.
 */
export function FormCover({ cover, className }: { cover: CoverId; className?: string }) {
  return (
    <div aria-hidden="true" data-cover={cover} className={cn("w-full overflow-hidden bg-accent", className)}>
      {cover === "plain" ? null : (
        <svg viewBox="0 0 1200 240" preserveAspectRatio="xMidYMid slice" className="block size-full" fill="#fff">
          {SHAPES[cover]}
        </svg>
      )}
    </div>
  );
}

const TILE = 80;
/** Quarter circles: the digit is the corner they grow from, a dot is an empty tile. */
const TILE_ROWS = ["0.2131.02.31.20", "31.20.13.2013.1", ".2031.2.013.02."];
const TILE_PATHS = [
  `M0 0H${TILE}A${TILE} ${TILE} 0 0 1 0 ${TILE}Z`,
  `M${TILE} 0V${TILE}A${TILE} ${TILE} 0 0 1 0 0Z`,
  `M${TILE} ${TILE}H0A${TILE} ${TILE} 0 0 1 ${TILE} 0Z`,
  `M0 ${TILE}V0A${TILE} ${TILE} 0 0 1 ${TILE} ${TILE}Z`,
];

const SHAPES: Record<Exclude<CoverId, "plain">, React.ReactNode> = {
  arcs: (
    <>
      {[420, 330, 240, 150, 60].map((radius) => (
        <circle key={radius} cx="900" cy="250" r={radius} fillOpacity="0.1" />
      ))}
      {[190, 120, 50].map((radius) => (
        <circle key={radius} cx="210" cy="0" r={radius} fillOpacity="0.1" />
      ))}
    </>
  ),
  sheets: (
    <>
      <rect x="90" y="110" width="230" height="300" rx="16" fillOpacity="0.1" transform="rotate(-12 205 260)" />
      <rect x="250" y="70" width="230" height="300" rx="16" fillOpacity="0.16" transform="rotate(7 365 220)" />
      <rect x="640" y="96" width="230" height="300" rx="16" fillOpacity="0.1" transform="rotate(-8 755 246)" />
      <rect x="810" y="46" width="230" height="300" rx="16" fillOpacity="0.2" transform="rotate(5 925 196)" />
      <g fillOpacity="0.42" transform="rotate(5 925 196)">
        <rect x="838" y="82" width="120" height="14" rx="7" />
        <rect x="838" y="118" width="174" height="9" rx="4.5" />
        <rect x="838" y="140" width="150" height="9" rx="4.5" />
        <rect x="838" y="174" width="174" height="30" rx="8" />
      </g>
    </>
  ),
  hills: (
    <>
      <circle cx="850" cy="84" r="44" fillOpacity="0.3" />
      <path d="M0 150C160 70 330 80 520 150S900 240 1200 110V240H0Z" fillOpacity="0.12" />
      <path d="M0 210C220 130 420 140 640 190S1010 190 1200 160V240H0Z" fillOpacity="0.14" />
      <path d="M0 220C300 240 520 180 760 214S1080 236 1200 206V240H0Z" fillOpacity="0.18" />
    </>
  ),
  tiles: TILE_ROWS.flatMap((row, y) =>
    [...row].map((corner, x) =>
      corner === "." ? null : (
        <path
          key={`${x}-${y}`}
          d={TILE_PATHS[Number(corner)]}
          transform={`translate(${x * TILE} ${y * TILE})`}
          fillOpacity={(x * 2 + y) % 3 === 0 ? 0.22 : 0.11}
        />
      ),
    ),
  ),
};
