import { AlertFilled } from "../../assets/icons/AlertFilled";
import { AlertLine } from "../../assets/icons/AlertLine";
import { ImportantFilled } from "../../assets/icons/ImportantFilled";
import { ImportantLine } from "../../assets/icons/ImportantLine";
import { InfoFilled } from "../../assets/icons/InfoFilled";
import { InfoLine } from "../../assets/icons/InfoLine";
import { MenuFilled } from "../../assets/icons/MenuFilled";
import { MenuLine } from "../../assets/icons/MenuLine";

/** Icon (line / filled) and tint per announcement category. */
export const CATEGORY_STYLES = {
  all: { Line: MenuLine, Filled: MenuFilled, label: "All", color: "#036aa1", backgroundColor: "#e0f2fe" },
  urgent: { Line: AlertLine, Filled: AlertFilled, label: "Urgent", color: "#c62828", backgroundColor: "#fff0f0" },
  important: {
    Line: ImportantLine,
    Filled: ImportantFilled,
    label: "Important",
    color: "#9a6100",
    backgroundColor: "#fff6e0",
  },
  info: { Line: InfoLine, Filled: InfoFilled, label: "General", color: "#0e7f91", backgroundColor: "#eefcfd" },
};

export const categoryStyle = (id) => CATEGORY_STYLES[id] ?? CATEGORY_STYLES.info;

/**
 * Style for a backend label (urgent, important, info, all): our icons and
 * names, with the label's own colours from the API when it has them
 * ({ color_light, color_thick }).
 */
export const labelStyle = (name, color) => {
  const base = categoryStyle(name);
  return {
    ...base,
    color: color?.color_thick || base.color,
    backgroundColor: color?.color_light || base.backgroundColor,
  };
};

/** "Dr. Abena Grace" -> "AG", "Registrar's Office" -> "RO" */
export const authorInitials = (name = "") =>
  String(name)
    .replace(/^(Dr|Prof|Mr|Mrs|Ms)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
