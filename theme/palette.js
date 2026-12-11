// The colours a themed page draws with, for light and dark. Light keeps the
// app's existing colours; dark uses near-black zinc surfaces with
// #FAFAFA / #D4D4D8 text, and lighter, translucent tints for anything that
// was a pale fill in light (a pale fill would glare on a dark page).

import { colorPrimitives as c } from "../constants/theme";
import { TAG_COLORS } from "../utils/tagColors";

export const LIGHT = {
  scheme: "light",
  background: "#ffffff",
  surface: c.light.colorSurface,
  card: "#ffffff",
  cardMuted: c.light.colorSurface,
  sheet: "#ffffff",
  border: c.light.colorBorder,
  textPrimary: c.light.colorTextPrimary,
  textSecondary: c.light.colorTextSecondary,
  textMuted: c.light.colorTextMuted,
  primary: c.light.colorPrimary,
  primaryText: c.primary[700],
  primarySoft: c.primary[50],
  primaryBorder: c.primary[200],
  onPrimary: "#ffffff",
  pressed: c.primary[50],
  avatarBg: c.primary[100],
  avatarText: c.primary[600],
  liveText: c.danger[700],
  liveSoft: c.danger[50],
  success: c.fern[500],
  successText: c.fern[700],
  successTrack: c.fern[100],
  successRail: c.fern[200],
  breakCard: "#fff8ec",
  breakBorder: "#fbe3bd",
  breakTile: "#fdecd0",
  breakIcon: "#b45309",
  breakRail: "#f6d4a0",
  freeCard: TAG_COLORS.slate.backgroundColor,
  freeBorder: "#cbd5e1",
  freeTile: "#eef2f6",
  freeIcon: TAG_COLORS.slate.color,
  freeRail: "#cbd5e1",
  statusBar: "dark",
};

export const DARK = {
  scheme: "dark",
  background: "#09090b",
  surface: "#121214",
  card: "#18181b",
  cardMuted: "#121214",
  sheet: "#18181b",
  border: "#27272a",
  textPrimary: "#fafafa",
  textSecondary: "#d4d4d8",
  textMuted: "#a1a1aa",
  primary: c.light.colorPrimary,
  primaryText: "#7dd4fc",
  primarySoft: "rgba(14, 167, 233, 0.16)",
  primaryBorder: "rgba(56, 191, 248, 0.5)",
  onPrimary: "#ffffff",
  pressed: "rgba(255, 255, 255, 0.06)",
  avatarBg: "rgba(14, 167, 233, 0.2)",
  avatarText: "#7dd4fc",
  liveText: "#fca5a5",
  liveSoft: "rgba(239, 68, 68, 0.16)",
  success: "#4ade80",
  successText: "#86efac",
  successTrack: "rgba(74, 222, 128, 0.18)",
  successRail: "rgba(74, 222, 128, 0.4)",
  breakCard: "rgba(245, 158, 11, 0.08)",
  breakBorder: "rgba(245, 158, 11, 0.3)",
  breakTile: "rgba(245, 158, 11, 0.16)",
  breakIcon: "#fbbf24",
  breakRail: "rgba(245, 158, 11, 0.45)",
  freeCard: "rgba(148, 163, 184, 0.05)",
  freeBorder: "#3f3f46",
  freeTile: "rgba(148, 163, 184, 0.14)",
  freeIcon: "#cbd5e1",
  freeRail: "#3f3f46",
  statusBar: "light",
};

// Tag text for dark pages: the 300 shade of each tag colour, readable on zinc.
const DARK_TAG_TEXT = {
  [TAG_COLORS.indigo.color]: "#a5b4fc",
  [TAG_COLORS.fuchsia.color]: "#f0abfc",
  [TAG_COLORS.violet.color]: "#c4b5fd",
  [TAG_COLORS.slate.color]: "#cbd5e1",
  [TAG_COLORS.teal.color]: "#5eead4",
};

const hexToRgba = (hex, alpha) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? ""));
  if (!m) return `rgba(148, 163, 184, ${alpha})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

/** A tag's { color, backgroundColor } for the palette: unchanged in light, lifted in dark. */
export function tagTone(tag, palette) {
  if (palette.scheme !== "dark") return { color: tag.color, backgroundColor: tag.backgroundColor };
  return { color: DARK_TAG_TEXT[tag.color] ?? "#d4d4d8", backgroundColor: hexToRgba(tag.color, 0.18) };
}
