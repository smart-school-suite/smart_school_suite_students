// Tab bar icons, from Lucide (https://lucide.dev): one outline set drawn on
// the same 24px grid, so every tab icon has the same weight. The stroke width
// is set here, in one place; the active tab gets a heavier stroke and a soft
// tint of its colour instead of a separate "filled" drawing.
//
// Each icon is imported from its own file so only these five end up in the
// app bundle (importing from "lucide-react-native" would pull in all of them).
import BookOpen from "lucide-react-native/icons/book-open";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import FilePenLine from "lucide-react-native/icons/file-pen-line";
import House from "lucide-react-native/icons/house";
import RotateCcw from "lucide-react-native/icons/rotate-ccw";

export const TAB_ICONS = {
  Home: House,
  Schedule: CalendarDays,
  Exam: FilePenLine,
  Resit: RotateCcw,
  Course: BookOpen,
};

export const TAB_ICON_SIZE = 24;
export const TAB_ICON_STROKE = { active: 2.25, inactive: 1.75 };
// Opacity of the tint inside the active icon's shapes.
const ACTIVE_TINT = 0.16;
// Icons drawn as open lines (an arrow arc) would get a lopsided tint.
const NO_TINT = new Set(["Resit"]);

export function TabIcon({ name, color, focused, size = TAB_ICON_SIZE }) {
  const Icon = TAB_ICONS[name];
  if (!Icon) return null;
  const tint = focused && !NO_TINT.has(name);
  return (
    <Icon
      size={size}
      color={color}
      strokeWidth={focused ? TAB_ICON_STROKE.active : TAB_ICON_STROKE.inactive}
      // Keep the stroke the same on screen whatever the icon size.
      absoluteStrokeWidth
      fill={tint ? color : "none"}
      fillOpacity={tint ? ACTIVE_TINT : 0}
    />
  );
}
