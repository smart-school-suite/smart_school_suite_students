import { CheckFilled } from "../../assets/icons/CheckFilled";
import { PendingLine } from "../../assets/icons/PendingLine";
import { TuitionFee } from "../../assets/icons/TuitionFeeLine";
import { colorPrimitives } from "../../constants/theme";
import Pill from "../home/Pill";

const c = colorPrimitives;

export const PAYMENT_STATES = {
  paid: { label: "Paid", color: "#1f7a1f", backgroundColor: c.success[100], Icon: CheckFilled },
  partial: { label: "Part paid", color: "#8a5a00", backgroundColor: c.warning[100], Icon: PendingLine },
  unpaid: { label: "Unpaid", color: c.danger[700], backgroundColor: c.danger[50], Icon: TuitionFee },
};

/** Paid / Part paid / Unpaid. */
export function PaymentPill({ status }) {
  const s = PAYMENT_STATES[status] ?? PAYMENT_STATES.unpaid;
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
  if (!grade && !gradeStatus) return null;
  const passed = /pass/i.test(String(gradeStatus ?? ""));
  const label = [gradeStatus ? (passed ? "Passed" : "Failed") : null, grade].filter(Boolean).join(" · ");
  return (
    <Pill
      label={label}
      color={passed ? "#1f7a1f" : c.danger[700]}
      backgroundColor={passed ? c.success[50] : c.danger[50]}
    />
  );
}

/** "1st attempt", "2nd attempt", … */
export const attemptLabel = (n) => {
  const v = Math.max(1, Number(n) || 1);
  const suffix = v % 100 >= 11 && v % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][v % 10] ?? "th";
  return `${v}${suffix} attempt`;
};
