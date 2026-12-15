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
  placeholder: c.light.colorTextMuted,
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
  page: c.light.colorSurface,
  chip: "#eef2f5",
  chipMuted: "#eef1f3",
  countBg: "#e8eef2",
  primaryTrack: c.primary[100],
  primaryPressed: c.primary[600],
  successSoft: c.fern[50],
  successBorder: c.fern[100],
  okBg: c.success[100],
  okText: "#1f7a1f",
  accentIcon: c.primary[600],
  noteText: c.primary[800],
  soonBg: c.light.colorBackground,
  danger: c.danger[500],
  dangerStrong: c.danger[700],
  dangerSoft: c.danger[50],
  dangerPressed: c.danger[100],
  dangerBorder: c.danger[100],
  dangerSolid: c.danger[700],
  dangerTitle: c.danger[800],
  dangerBody: c.danger[900],
  warnText: "#8a5a00",
  warnSoft: c.warning[100],
  warnBar: "#d97706",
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
  placeholder: "#71717a",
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
  page: "#09090b",
  chip: "rgba(255, 255, 255, 0.08)",
  chipMuted: "rgba(255, 255, 255, 0.06)",
  countBg: "rgba(255, 255, 255, 0.12)",
  primaryTrack: "rgba(14, 167, 233, 0.22)",
  primaryPressed: c.primary[600],
  successSoft: "rgba(74, 222, 128, 0.1)",
  successBorder: "rgba(74, 222, 128, 0.25)",
  okBg: "rgba(74, 222, 128, 0.16)",
  okText: "#86efac",
  accentIcon: "#7dd4fc",
  noteText: "#bae6fd",
  soonBg: "rgba(255, 255, 255, 0.08)",
  danger: "#f87171",
  dangerStrong: "#fca5a5",
  dangerSoft: "rgba(239, 68, 68, 0.16)",
  dangerPressed: "rgba(239, 68, 68, 0.26)",
  dangerBorder: "rgba(239, 68, 68, 0.3)",
  warnText: "#fcd34d",
  warnSoft: "rgba(245, 158, 11, 0.16)",
  warnBar: "#fbbf24",
  dangerSolid: "#dc2626",
  dangerTitle: "#fecaca",
  dangerBody: "#fca5a5",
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

// Mixes a hex colour toward white: 0 keeps it, 1 is white.
const lighten = (hex, amount) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? ""));
  if (!m) return "#d4d4d8";
  const n = parseInt(m[1], 16);
  const mix = (v) => Math.round(v + (255 - v) * amount);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(mix);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
};

/**
 * Any { color, backgroundColor } pair (e.g. an announcement label whose
 * colours come from the API): unchanged in light; in dark the text is
 * lifted toward white and the fill becomes a translucent tint of it.
 */
export function softTone(color, backgroundColor, palette) {
  if (palette.scheme !== "dark") return { color, backgroundColor };
  return { color: lighten(color, 0.5), backgroundColor: hexToRgba(color, 0.18) };
}
