export type BjorkTone = "dark" | "light" | "ocean" | "ember";

export interface BjorkPaletteEntry {
  background: string;
  text: string;
  highlight: string;
  accent: string;
}

export const BJORK_PALETTE: Record<BjorkTone, BjorkPaletteEntry> = {
  dark: {
    background: "#071426",
    text: "#EAF3FF",
    highlight: "#ffffff",
    accent: "#398BFF",
  },
  light: {
    background: "#f5f5f5",
    text: "#111111",
    highlight: "#ffffff",
    accent: "#2563eb",
  },
  ocean: {
    background: "#0B1F3A",
    text: "#72D9F8",
    highlight: "#ffffff",
    accent: "#153B65",
  },
  ember: {
    background: "#1a0a00",
    text: "#ffd4a3",
    highlight: "#ffffff",
    accent: "#ff6a00",
  },
};
