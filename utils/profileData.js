import { dateLocale, t, tn } from "../i18n/t";
// Turns GET student/{id}/profile into the groups shown on My account.
// The response is the student with specialty.level, specialty.department,
// guardian and schoolbranches loaded, plus level and department shortcuts.

const clean = (v) => {
  const s = String(v ?? "").trim();
  return s || null;
};

/** "12 Mar 2004 · 22 years old", or null when there is no valid date. */
export function formatBirthday(value, now = new Date()) {
  if (!value) return null;
  const day = new Date(value);
  if (Number.isNaN(day.getTime())) return null;
  let age = now.getFullYear() - day.getFullYear();
  const beforeBirthday =
    now.getMonth() < day.getMonth() || (now.getMonth() === day.getMonth() && now.getDate() < day.getDate());
  if (beforeBirthday) age -= 1;
  const date = day.toLocaleDateString(dateLocale(), { day: "numeric", month: "short", year: "numeric" });
  return age >= 0 ? `${date} · ${tn(age, "{0} year old", "{0} years old")}` : date;
}

/**
 * [{ title, rows: [{ key, label, value }] }]. `value` is null when the
 * school has not recorded it, so the screen can say so instead of
 * leaving a blank.
 */
export function toProfileSections(data, now = new Date()) {
  if (!data) return [];
  const level = data.level ?? data.specialty?.level;
  const department = data.department ?? data.specialty?.department;
  const guardian = data.guardian;

  const sections = [
    {
      title: t("School"),
      rows: [
        { key: "school", label: t("School"), value: clean(data.schoolbranches?.name) },
        { key: "department", label: t("Department"), value: clean(department?.department_name) },
        { key: "specialty", label: t("Specialty"), value: clean(data.specialty?.specialty_name) },
        { key: "level", label: t("Level"), value: clean(level?.name) },
      ],
    },
    {
      title: t("Personal"),
      rows: [
        { key: "username", label: t("Username"), value: clean(data.username) },
        { key: "first_name", label: t("First name"), value: clean(data.first_name) },
        { key: "last_name", label: t("Last name"), value: clean(data.last_name) },
        { key: "dob", label: t("Date of birth"), value: formatBirthday(data.DOB, now) },
      ],
    },
    {
      title: t("Contact"),
      rows: [
        { key: "email", label: t("Email"), value: clean(data.email) },
        { key: "phone", label: t("Phone"), value: clean(data.phone) },
      ],
    },
  ];

  if (guardian) {
    sections.push({
      title: t("Guardian"),
      rows: [
        { key: "guardian_name", label: t("Name"), value: clean(guardian.name) },
        { key: "guardian_phone", label: t("Phone"), value: clean(guardian.phone) },
      ],
    });
  }
  return sections;
}
