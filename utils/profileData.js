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
  const date = day.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return age >= 0 ? `${date} · ${age} ${age === 1 ? "year" : "years"} old` : date;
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
      title: "School",
      rows: [
        { key: "school", label: "School", value: clean(data.schoolbranches?.name) },
        { key: "department", label: "Department", value: clean(department?.department_name) },
        { key: "specialty", label: "Specialty", value: clean(data.specialty?.specialty_name) },
        { key: "level", label: "Level", value: clean(level?.name) },
      ],
    },
    {
      title: "Personal",
      rows: [
        { key: "username", label: "Username", value: clean(data.username) },
        { key: "first_name", label: "First name", value: clean(data.first_name) },
        { key: "last_name", label: "Last name", value: clean(data.last_name) },
        { key: "dob", label: "Date of birth", value: formatBirthday(data.DOB, now) },
      ],
    },
    {
      title: "Contact",
      rows: [
        { key: "email", label: "Email", value: clean(data.email) },
        { key: "phone", label: "Phone", value: clean(data.phone) },
      ],
    },
  ];

  if (guardian) {
    sections.push({
      title: "Guardian",
      rows: [
        { key: "guardian_name", label: "Name", value: clean(guardian.name) },
        { key: "guardian_phone", label: "Phone", value: clean(guardian.phone) },
      ],
    });
  }
  return sections;
}
