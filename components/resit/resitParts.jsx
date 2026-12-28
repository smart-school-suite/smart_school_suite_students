import { CheckFilled } from "../../assets/icons/CheckFilled";
import { PendingLine } from "../../assets/icons/PendingLine";
import { TuitionFee } from "../../assets/icons/TuitionFeeLine";
import { useColors } from "../../theme/ThemeScope";
import Pill from "../home/Pill";
import { currentLanguage, t } from "../../i18n/t";

/** Label, icon and colours of each payment state, for the palette in scope. */
export const paymentTone = (status, c) =>
  ({
    paid: { label: t("Paid"), color: c.okText, backgroundColor: c.okBg, bar: c.success, Icon: CheckFilled },
    partial: { label: t("Part paid"), color: c.warnText, backgroundColor: c.warnSoft, bar: c.warnBar, Icon: PendingLine },
    unpaid: { label: t("Unpaid"), color: c.dangerStrong, backgroundColor: c.dangerSoft, bar: c.danger, Icon: TuitionFee },
  })[status] ?? paymentTone("unpaid", c);

/** Paid / Part paid / Unpaid. */
export function PaymentPill({ status }) {
  const s = paymentTone(status, useColors());
  return (
    <Pill
      label={s.label}
      color={s.color}
      backgroundColor={s.backgroundColor}
      icon={<s.Icon width={14} height={14} color={s.color} />}
    />
  );
}

/** Passed / Failed once the resit is graded. */
export function ResultPill({ grade, gradeStatus }) {
  const c = useColors();
  if (!grade && !gradeStatus) return null;
  const passed = /pass/i.test(String(gradeStatus ?? ""));
  const label = [gradeStatus ? (passed ? t("Passed") : t("Failed")) : null, grade].filter(Boolean).join(" · ");
  return (
    <Pill
      label={label}
      color={passed ? c.okText : c.dangerStrong}
      backgroundColor={passed ? c.successSoft : c.dangerSoft}
    />
  );
}

/** "1st attempt", "2nd attempt", … */
export const attemptLabel = (n) => {
  const v = Math.max(1, Number(n) || 1);
  if (currentLanguage() === "fr") return v === 1 ? "1re tentative" : `${v}e tentative`;
  const suffix = v % 100 >= 11 && v % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][v % 10] ?? "th";
  return `${v}${suffix} attempt`;
};
