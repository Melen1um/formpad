import type { AccentId, BackgroundId, CoverId, FormTheme } from "./schema";

/**
 * How a form looks. The definition stores preset ids only; this module knows what they mean.
 * Every accent carries white text on buttons and is itself used for small marks on the page,
 * so theme.test.ts checks the contrast of each combination.
 */

export const ACCENTS: Record<AccentId, { name: string; color: string }> = {
  pine: { name: "Pine", color: "#1f6b58" },
  blue: { name: "Blue", color: "#2458b3" },
  plum: { name: "Plum", color: "#7b3069" },
  berry: { name: "Berry", color: "#b3264c" },
  clay: { name: "Clay", color: "#b0481c" },
  ochre: { name: "Ochre", color: "#8a5a00" },
  olive: { name: "Olive", color: "#56651c" },
  ink: { name: "Ink", color: "#1a1d21" },
};

export const BACKGROUNDS: Record<BackgroundId, { name: string }> = {
  white: { name: "White" },
  grey: { name: "Grey" },
  tint: { name: "Tinted" },
};

export const COVERS: Record<CoverId, { name: string }> = {
  plain: { name: "Plain" },
  arcs: { name: "Arcs" },
  sheets: { name: "Sheets" },
  hills: { name: "Hills" },
  tiles: { name: "Tiles" },
};

export type ResolvedTheme = { accent: AccentId; background: BackgroundId; cover: CoverId | null };

export const DEFAULT_THEME: ResolvedTheme = { accent: "pine", background: "white", cover: null };

export function resolveTheme(theme: FormTheme | undefined): ResolvedTheme {
  return {
    accent: theme?.accent ?? DEFAULT_THEME.accent,
    background: theme?.background ?? DEFAULT_THEME.background,
    cover: theme?.cover ?? DEFAULT_THEME.cover,
  };
}

/** Only what differs from the default, so going back to it equals never having changed it. */
export function compactTheme(theme: ResolvedTheme): FormTheme | undefined {
  const compact: FormTheme = {};
  if (theme.accent !== DEFAULT_THEME.accent) compact.accent = theme.accent;
  if (theme.background !== DEFAULT_THEME.background) compact.background = theme.background;
  if (theme.cover) compact.cover = theme.cover;
  return Object.keys(compact).length > 0 ? compact : undefined;
}

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/** `share` of `hex`, the rest of `other`. */
export function mix(hex: string, other: string, share: number): string {
  const b = channels(other);
  return `#${channels(hex)
    .map((value, i) =>
      Math.round(value * share + (b[i] ?? 0) * (1 - share))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

export function themeColors(theme: FormTheme | undefined) {
  const { accent, background } = resolveTheme(theme);
  const color = ACCENTS[accent].color;
  return {
    accent: color,
    accentStrong: mix(color, "#000000", 0.78),
    accentSoft: mix(color, "#ffffff", 0.12),
    page: background === "grey" ? "#f4f5f6" : background === "tint" ? mix(color, "#ffffff", 0.07) : "#ffffff",
  };
}

/** CSS variables that recolour everything inside the form. They override the app's tokens. */
export function themeVariables(theme: FormTheme | undefined): Record<`--${string}`, string> {
  const colors = themeColors(theme);
  return {
    "--color-accent": colors.accent,
    "--color-accent-strong": colors.accentStrong,
    "--color-accent-soft": colors.accentSoft,
    "--form-page": colors.page,
  };
}
