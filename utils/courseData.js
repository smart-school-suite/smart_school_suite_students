// Turns backend responses (see mocks/courses.js for their shapes) into what
// the Courses screen shows. Every function tolerates missing or partial data.

const DAY_ORDER = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm ?? "").split(":").map(Number);
  return Number.isFinite(h) ? h * 60 + (Number.isFinite(m) ? m : 0) : null;
};

/** "first semester" -> "First semester" */
export const semesterLabel = (name) => {
  const s = String(name ?? "").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "Unassigned semester";
};

/** "#abc" / "#aabbcc" -> relative luminance (0 dark … 1 light), null if unreadable. */
const luminance = (hex) => {
  let h = String(hex ?? "").replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((x) => x + x).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// The seeded type names include a typo ("Theoritical"); show it spelled correctly.
const TYPE_LABELS = { "theoritical.course": "Theoretical", "practical.course": "Practical" };

/**
 * A course type from the API -> { id, label, color, backgroundColor }.
 * Uses the type's own two colours, with the darker one as the text so the
 * label stays readable whichever way round they were saved.
 */
export function toCourseType(type) {
  if (!type) return null;
  let color = type.text_color ?? type.color_text ?? null;
  let backgroundColor = type.background_color ?? null;
  const lc = luminance(color);
  const lb = luminance(backgroundColor);
  if (lc !== null && lb !== null && lc > lb) [color, backgroundColor] = [backgroundColor, color];
  return {
    id: type.id ?? type.key ?? type.name,
    label: TYPE_LABELS[type.key] ?? type.name ?? "Course",
    description: type.description ?? null,
    color: color ?? "#036aa1",
    backgroundColor: backgroundColor ?? "#e0f2fe",
  };
}

/**
 * Timetable slots for one course, in week order:
 * [{ id, day, start_time, end_time, minutes, hall_name, hall_location, hall_types, teacher_id, teacher_name }].
 */
const sessionsFor = (courseId, timetable) =>
  (timetable?.timetable ?? [])
    .flatMap((d) => d?.slots ?? [])
    .filter((s) => s && !s.break && s.course_id === courseId)
    .map((s) => {
      const start = toMinutes(s.start_time);
      const end = toMinutes(s.end_time);
      return { ...s, day: String(s.day ?? "").toLowerCase(), minutes: start !== null && end !== null ? Math.max(0, end - start) : 0 };
    })
    .sort(
      (a, b) =>
        DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day) ||
        (toMinutes(a.start_time) ?? 0) - (toMinutes(b.start_time) ?? 0),
    );

/**
 * Student courses (grouped by semester) + course details + semester timetable
 * -> [{ semesterId, semester, isCurrent, credits, courses: Course[] }].
 *
 * A semester is "current" when the timetable has lectures for its courses.
 */
export function toCourseGroups(groups, detailsById = {}, timetable = null) {
  return (Array.isArray(groups) ? groups : [])
    .map((group, gi) => {
      const courses = (Array.isArray(group?.courses) ? group.courses : [])
        .filter((c) => c?.id)
        .map((c) => {
          const detail = detailsById?.[c.id] ?? {};
          const spec = detail.course_specialty?.specialty ?? null;
          const sessions = sessionsFor(c.id, timetable);
          const lecturers = [];
          sessions.forEach((s) => {
            if (s.teacher_name && !lecturers.some((l) => l.name === s.teacher_name)) {
              lecturers.push({ id: s.teacher_id ?? s.teacher_name, name: s.teacher_name, avatar: s.teacher_avatar ?? null });
            }
          });
          return {
            id: c.id,
            code: c.course_code ?? detail.course_code ?? "",
            title: c.course_title ?? detail.course_title ?? "Untitled course",
            credit: Number(c.credit ?? detail.credit) || 0,
            description: c.description ?? detail.description ?? "",
            status: c.status ?? detail.status ?? "active",
            semesterId: group.semesterId ?? detail.semester_id ?? null,
            semester: semesterLabel(group.semester ?? detail.semester?.name),
            types: (Array.isArray(detail.types) ? detail.types : []).map(toCourseType).filter(Boolean),
            specialty: spec?.specialty_name ?? null,
            level: spec?.level?.name ?? null,
            department: spec?.department?.department_name ?? null,
            lecturers,
            sessions,
            weeklyMinutes: sessions.reduce((sum, s) => sum + s.minutes, 0),
          };
        });
      return {
        semesterId: group?.semesterId ?? `semester-${gi}`,
        semester: semesterLabel(group?.semester),
        isCurrent: courses.some((c) => c.sessions.length),
        credits: courses.reduce((sum, c) => sum + c.credit, 0),
        courses,
      };
    })
    .filter((g) => g.courses.length);
}

/** Tabs: "All" + one per semester the student has courses in, in semester order. */
export function toSemesterTabs(semesters, groups) {
  const counts = Object.fromEntries((groups ?? []).map((g) => [g.semesterId, g.courses.length]));
  const total = (groups ?? []).reduce((sum, g) => sum + g.courses.length, 0);
  const known = (Array.isArray(semesters) ? semesters : [])
    .filter((s) => counts[s?.id])
    .sort((a, b) => (a.count ?? 0) - (b.count ?? 0))
    .map((s) => ({ id: s.id, label: semesterLabel(s.name), count: counts[s.id] }));
  // Groups the semester list doesn't know about still get a tab.
  const extra = (groups ?? [])
    .filter((g) => !known.some((t) => t.id === g.semesterId))
    .map((g) => ({ id: g.semesterId, label: g.semester, count: g.courses.length }));
  return [{ id: "all", label: "All", count: total }, ...known, ...extra];
}

/** "monday" -> "Monday" */
export const dayLabel = (day) => {
  const d = String(day ?? "");
  return d ? d.charAt(0).toUpperCase() + d.slice(1) : "";
};

/** "13:00" -> "1:00 PM" */
export const clockLabel = (hhmm) => {
  const mins = toMinutes(hhmm);
  if (mins === null) return "";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
