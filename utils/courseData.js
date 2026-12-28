// Turns the course API responses (semesters, courses per semester) into what
// the Courses screen shows. Every function tolerates missing or partial data.
import { assetUrl } from "./assets";
import { TAG_COLORS } from "./tagColors";
import { richTextOrEmpty, richTextToPlain } from "./richText";
import { t as tr } from "../i18n/t";

const DAY_ORDER = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

/** shared_specialties from the API -> [{ id, name, level }]. */
export const toSharedWith = (list) =>
  (Array.isArray(list) ? list : [])
    .filter((s) => s?.specialty_name)
    .map((s) => ({ id: s.id ?? s.specialty_name, name: s.specialty_name, level: s.level_name ?? null }));

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm ?? "").split(":").map(Number);
  return Number.isFinite(h) ? h * 60 + (Number.isFinite(m) ? m : 0) : null;
};

/** "first semester" -> "First semester" */
export const semesterLabel = (name) => {
  const s = String(name ?? "").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : tr("Unassigned semester");
};

// The seeded type names include a typo ("Theoritical"); show it spelled correctly.
const TYPE_LABELS = { get "theoritical.course"() {
    return tr("Theoretical");
  }, get "practical.course"() {
    return tr("Practical");
  } };

// Course types are plain information, so they use the soft tag colours.
const TYPE_COLORS = { "theoritical.course": TAG_COLORS.indigo, "practical.course": TAG_COLORS.fuchsia };
const OTHER_COLORS = [TAG_COLORS.violet, TAG_COLORS.slate];

/** A course type from the API -> { id, label, description, color, backgroundColor }. */
export function toCourseType(type) {
  if (!type) return null;
  const key = type.key ?? type.name ?? "";
  const hash = [...String(key)].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const colors = TYPE_COLORS[key] ?? OTHER_COLORS[hash % OTHER_COLORS.length];
  return {
    id: type.id ?? key,
    label: TYPE_LABELS[key] ?? type.name ?? tr("Course"),
    description: type.description ?? null,
    ...colors,
  };
}

/**
 * Timetable slots for one course, in week order:
 * [{ id, day, start_time, end_time, minutes, hall_name, hall_location, hall_types, teacher_id, teacher_name }].
 */
const sessionsFor = (courseId, timetable) =>
  (Array.isArray(timetable?.timetable) ? timetable.timetable : [])
    .flatMap((d) => (Array.isArray(d?.slots) ? d.slots : []))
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
 * The course list's `lecturers` ([{ id, name, first_name, last_name,
 * avatar_object_key }]) as the app shows them: { id, name, avatar }.
 */
const fromCourseLecturers = (list) =>
  (Array.isArray(list) ? list : [])
    .map((l) => {
      const name = String(l?.name ?? "").trim() || [l?.first_name, l?.last_name].filter(Boolean).join(" ").trim();
      return name ? { id: l?.id ?? name, name, avatar: assetUrl(l?.avatar_object_key) ?? null } : null;
    })
    .filter(Boolean);

/**
 * Student courses (grouped by semester) + course details + semester timetable
 * -> [{ semesterId, semester, credits, courses: Course[] }].
 *
 * Lecturers come from the course list, or failing that the semester timetable.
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
          // The course list names its lecturers; an older API that doesn't
          // falls back to whoever teaches it on the current timetable.
          let lecturers = fromCourseLecturers(c.lecturers ?? detail.lecturers);
          if (!lecturers.length) {
            sessions.forEach((s) => {
              if (s.teacher_name && !lecturers.some((l) => l.name === s.teacher_name)) {
                lecturers.push({ id: s.teacher_id ?? s.teacher_name, name: s.teacher_name, avatar: s.teacher_avatar ?? null });
              }
            });
          }
          return {
            id: c.id,
            code: c.course_code ?? detail.course_code ?? "",
            title: c.course_title ?? detail.course_title ?? tr("Untitled course"),
            credit: Number(c.credit ?? detail.credit) || 0,
            description: richTextOrEmpty(c.description ?? detail.description ?? ""),
            status: c.status ?? detail.status ?? "active",
            semesterId: group.semesterId ?? detail.semester_id ?? null,
            semester: semesterLabel(group.semester ?? detail.semester?.name),
            types: (Array.isArray(detail.types) ? detail.types : []).map(toCourseType).filter(Boolean),
            specialty: spec?.specialty_name ?? null,
            level: spec?.level?.name ?? null,
            department: spec?.department?.department_name ?? null,
            lecturers,
            // A joint course is taken with students of other specialties.
            joint: Boolean(c.joint_course_status ?? detail.joint_course_status),
            sharedWith: toSharedWith(c.shared_specialties ?? detail.shared_specialties),
          };
        });
      return {
        semesterId: group?.semesterId ?? `semester-${gi}`,
        semester: semesterLabel(group?.semester),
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
  return [{ id: "all", label: tr("All"), count: total }, ...known, ...extra];
}

/**
 * Semesters (GET semester) + each semester's courses
 * (GET course/semester/{semesterId}/student/{studentId}, which include their
 * types) -> the same groups as toCourseGroups, in semester order.
 *
 * Those responses do not repeat the programme, so specialty, level and
 * department come from the signed-in student (/auth/student/me).
 */
export function fromSemesterCourses(semesters, coursesBySemester, user, timetable = null) {
  const ordered = [...(Array.isArray(semesters) ? semesters : [])].sort((a, b) => (a?.count ?? 0) - (b?.count ?? 0));
  const bySemester = Object.fromEntries((coursesBySemester ?? []).map((g) => [g.semesterId, g.courses ?? []]));
  const specialty = user?.specialty
    ? {
        ...user.specialty,
        level: user.level ?? user.specialty.level ?? null,
        department: user.department ?? user.specialty.department ?? null,
      }
    : null;

  const detailsById = {};
  const groups = ordered.map((s) => ({
    semesterId: s.id,
    semester: s.name,
    courses: (bySemester[s.id] ?? []).filter((c) => c?.id).map((c) => {
      detailsById[c.id] = { ...c, course_specialty: specialty ? { specialty } : null };
      return c;
    }),
  }));
  return toCourseGroups(groups, detailsById, timetable);
}

// Lower case without accents, so "eco" finds "Économie".
const fold = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Everything a student might type to find a course: title, code, lecturers, types and description. */
const searchText = (course) =>
  fold(
    [
      course.title,
      course.code,
      // "SWE 201" should find "SWE201" too.
      String(course.code ?? "").replace(/\s+/g, ""),
      ...(course.lecturers ?? []).map((l) => l.name),
      ...(course.types ?? []).map((t) => t.label),
      course.joint ? "joint" : "",
      richTextToPlain(course.description),
    ].join(" "),
  );

/**
 * Course groups narrowed to the courses that match `query`: every word of it
 * must appear in the course's title, code, lecturers, types or description.
 * Groups left empty are dropped and credits are recounted. A blank query
 * returns the groups unchanged.
 */
export function searchCourseGroups(groups, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return groups ?? [];
  return (groups ?? [])
    .map((g) => {
      const courses = g.courses.filter((course) => {
        const text = searchText(course);
        return words.every((w) => text.includes(w));
      });
      return { ...g, courses, credits: courses.reduce((sum, c) => sum + c.credit, 0) };
    })
    .filter((g) => g.courses.length);
}
