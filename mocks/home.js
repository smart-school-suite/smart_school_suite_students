// Placeholder data for the Home screen, shaped exactly like the backend
// responses (the `data` of each endpoint), so wiring the API in only means
// replacing these constants with the fetched data. utils/homeData.js turns
// them into what the screen shows.

// ── Timetable ──────────────────────────────────────────────────────────────
// GET semester-timetable/version/{versionId}/slots
// (SemesterTimetableVersionService::getTimetableSlotsVersionId)

const teachers = {
  ngono: { teacher_id: "t-ngono", teacher_name: "Dr. Ngono Marie" },
  tchamba: { teacher_id: "t-tchamba", teacher_name: "Prof. Tchamba Paul" },
  fon: { teacher_id: "t-fon", teacher_name: "Mr. Fon Emmanuel" },
  abena: { teacher_id: "t-abena", teacher_name: "Dr. Abena Grace" },
  eyong: { teacher_id: "t-eyong", teacher_name: "Mrs. Eyong Sandrine" },
  mbarga: { teacher_id: "t-mbarga", teacher_name: "Dr. Mbarga Alain" },
  kamga: { teacher_id: "t-kamga", teacher_name: "Prof. Kamga Joseph" },
  nkemelu: { teacher_id: "t-nkemelu", teacher_name: "Dr. Nkemelu Ruth" },
  atangana: { teacher_id: "t-atangana", teacher_name: "Mr. Atangana Luc" },
};

const courses = {
  SWE201: { course_id: "c-swe201", course_code: "SWE201", course_title: "Data Structures & Algorithms", course_types: ["Theoritical", "Practical"] },
  MAT203: { course_id: "c-mat203", course_code: "MAT203", course_title: "Discrete Mathematics", course_types: ["Theoritical"] },
  SWE205: { course_id: "c-swe205", course_code: "SWE205", course_title: "Object-Oriented Programming", course_types: ["Practical"] },
  SWE207: { course_id: "c-swe207", course_code: "SWE207", course_title: "Database Systems", course_types: ["Theoritical", "Practical"] },
  ENG201: { course_id: "c-eng201", course_code: "ENG201", course_title: "Technical Writing", course_types: ["Theoritical"] },
  SWE209: { course_id: "c-swe209", course_code: "SWE209", course_title: "Computer Networks", course_types: ["Theoritical"] },
  SWE211: { course_id: "c-swe211", course_code: "SWE211", course_title: "Operating Systems", course_types: ["Theoritical", "Practical"] },
  SWE213: { course_id: "c-swe213", course_code: "SWE213", course_title: "Software Engineering Project", course_types: ["Practical"] },
  GEN201: { course_id: "c-gen201", course_code: "GEN201", course_title: "Entrepreneurship", course_types: ["Theoritical"] },
};

const halls = {
  amphi250: { hall_id: "h-amphi250", hall_name: "Amphi 250", hall_types: ["Lecture Hall"], hall_location: "Main Block, Ground Floor" },
  amphi300: { hall_id: "h-amphi300", hall_name: "Amphi 300", hall_types: ["Lecture Hall"], hall_location: "Main Block, First Floor" },
  hall1: { hall_id: "h-hall1", hall_name: "Hall 1", hall_types: ["Lecture Hall"], hall_location: "Block B" },
  hall3: { hall_id: "h-hall3", hall_name: "Hall 3", hall_types: ["Lecture Hall"], hall_location: "Block B" },
  room104: { hall_id: "h-room104", hall_name: "Room 104", hall_types: ["Lecture Hall"], hall_location: "Block C, First Floor" },
  labA1: { hall_id: "h-laba1", hall_name: "Lab A1", hall_types: ["Practical Hall"], hall_location: "ICT Centre" },
  labB2: { hall_id: "h-labb2", hall_name: "Lab B2", hall_types: ["Practical Hall"], hall_location: "ICT Centre" },
  innovation: { hall_id: "h-innov", hall_name: "Innovation Lab", hall_types: ["Practical Hall"], hall_location: "ICT Centre, Second Floor" },
};

// Courses taken together with other specialties (CourseSpecialty rows),
// as StudentTimetable marks them: is_joint and the other specialties.
const sharedWith = {
  MAT203: [{ id: "cs", specialty_name: "Computer Science", level_name: "Level 200", level_number: 200 }],
  GEN201: [
    { id: "cs", specialty_name: "Computer Science", level_name: "Level 200", level_number: 200 },
    { id: "net", specialty_name: "Networks & Telecoms", level_name: "Level 200", level_number: 200 },
  ],
};

let slotId = 0;
const slot = (day, start_time, end_time, code, teacher, hall) => ({
  id: `slot-${++slotId}`,
  day,
  start_time,
  end_time,
  break: false,
  ...teachers[teacher],
  teacher_avatar: null,
  ...courses[code],
  ...halls[hall],
  is_joint: Boolean(sharedWith[code]),
  shared_specialties: sharedWith[code] ?? [],
});
const breakSlot = (day, start_time, end_time) => ({
  id: `slot-${++slotId}`,
  day,
  start_time,
  end_time,
  break: true,
  teacher_id: null,
  teacher_name: null,
  teacher_avatar: null,
  course_id: null,
  course_title: null,
  course_code: null,
  course_types: [],
  hall_id: null,
  hall_name: null,
  hall_types: [],
  hall_location: null,
  is_joint: false,
  shared_specialties: [],
});

// GET school-semester/{schoolSemesterId} (SchoolSemesterService::getSchoolSemesterDetail):
// the semester this timetable belongs to. Its dates bound the Schedule's
// calendar. Kept relative to today so the demo always sits mid-semester.
const dayKey = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const schoolSemesterResponse = {
  id: "school-sem-1",
  start_date: dayKey(-5),
  end_date: dayKey(57),
  school_year_id: "sy-swe-2",
  semester_id: "first",
  timetable_published: true,
  school_branch_id: "branch-1",
  semester: { id: "first", name: "First Semester", count: 1, program_name: "FIS" },
  school_year: {
    id: "sy-swe-2",
    start_date: dayKey(-100),
    end_date: dayKey(230),
    specialty: { id: "swe", specialty_name: "Software Engineering", level: { id: "lvl-2", name: "Level 200", level: 200 } },
  },
};

export const semesterTimetableResponse = {
  version: { id: "ver-1", version_number: 3, label: "Version 3", scheduler_status: "completed" },
  timetable: [
    {
      day: "monday",
      slots: [
        slot("monday", "07:30", "09:30", "SWE201", "ngono", "amphi250"),
        slot("monday", "10:00", "12:00", "MAT203", "tchamba", "hall3"),
        breakSlot("monday", "12:00", "13:00"),
        slot("monday", "13:00", "16:00", "SWE205", "fon", "labB2"),
      ],
    },
    {
      day: "tuesday",
      slots: [
        slot("tuesday", "08:00", "10:00", "SWE207", "abena", "amphi300"),
        slot("tuesday", "10:30", "12:00", "ENG201", "eyong", "room104"),
        breakSlot("tuesday", "12:00", "13:00"),
        slot("tuesday", "14:00", "16:00", "SWE209", "mbarga", "hall1"),
      ],
    },
    {
      day: "wednesday",
      slots: [
        slot("wednesday", "07:30", "09:30", "SWE201", "ngono", "labB2"),
        slot("wednesday", "10:00", "12:00", "SWE211", "kamga", "amphi250"),
        breakSlot("wednesday", "12:00", "13:00"),
        slot("wednesday", "13:00", "15:00", "MAT203", "tchamba", "hall3"),
        slot("wednesday", "15:30", "17:30", "SWE213", "nkemelu", "innovation"),
      ],
    },
    {
      day: "thursday",
      slots: [
        slot("thursday", "07:30", "10:30", "SWE207", "abena", "labA1"),
        slot("thursday", "11:00", "13:00", "SWE209", "mbarga", "hall1"),
        slot("thursday", "14:00", "16:00", "GEN201", "atangana", "amphi300"),
      ],
    },
    {
      day: "friday",
      slots: [
        slot("friday", "08:00", "11:00", "SWE211", "kamga", "labB2"),
        slot("friday", "12:00", "14:00", "SWE205", "fon", "labB2"),
      ],
    },
    {
      day: "saturday",
      slots: [slot("saturday", "09:00", "12:00", "SWE213", "nkemelu", "innovation")],
    },
  ],
  // From the operational period the timetable was generated with (the request
  // payload stored with it), day exceptions applied.
  school_days: [
    ...["monday", "tuesday", "wednesday", "thursday", "friday"].map((day) => ({ day, start_time: "07:00", end_time: "17:00" })),
    { day: "saturday", start_time: "07:00", end_time: "13:00" },
  ],
};

// ── Announcements ──────────────────────────────────────────────────────────
// GET announcement-label/  (labels table, as seeded by AnnouncementSeeder)
export const announcementLabelsResponse = [
  { id: "lbl-all", name: "all", icon: "mage:dashboard-fill", color: { color_light: "#e0f2fe", color_thick: "#0ea7e9" }, status: true },
  { id: "lbl-urgent", name: "urgent", icon: "fluent:alert-urgent-24-filled", color: { color_light: "#fbe6e5", color_thick: "#d9534f" }, status: true },
  { id: "lbl-important", name: "important", icon: "fluent:important-20-filled", color: { color_light: "#fcf1d8", color_thick: "#e6751a" }, status: true },
  { id: "lbl-info", name: "info", icon: "material-symbols:info-rounded", color: { color_light: "#dfe5ff", color_thick: "#4345ff" }, status: true },
];

const label = (name) => announcementLabelsResponse.find((l) => l.name === name);
const categories = {
  registry: { id: "cat-registry", name: "Registry", description: null, status: "active" },
  academics: { id: "cat-academics", name: "Academics", description: null, status: "active" },
  library: { id: "cat-library", name: "Library", description: null, status: "active" },
  facilities: { id: "cat-facilities", name: "Facilities", description: null, status: "active" },
  careers: { id: "cat-careers", name: "Career Services", description: null, status: "active" },
};
const tag = (name) => ({ id: `tag-${name.toLowerCase().replace(/\W+/g, "-")}`, name, status: true });

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
const inDays = (from, d) => new Date(new Date(from).getTime() + d * 86400 * 1000).toISOString();

// GET announcement/student/announcements (AnnouncementService::getAllStudentAnnouncements):
// one row per announcement the student received, newest first: the recipient
// record (seen_at) with its announcement, category and label loaded. Only
// active, published, unexpired announcements. Content is HTML from the
// editor; utils/homeData.js turns it into text.
const received = (n, labelName, category, title, content, tags, publishedHoursAgo, seen) => {
  const published_at = hoursAgo(publishedHoursAgo);
  return {
    id: `rcp-${n}`,
    announcement_id: `ann-${n}`,
    seen_at: seen ? hoursAgo(publishedHoursAgo - 0.5) : null,
    announcement: {
      id: `ann-${n}`,
      title,
      content: `<p>${content}</p>`, // HTML from the editor
      status: "active",
      published_at,
      expires_at: inDays(published_at, 7), // the backend sets publish + 7 days
      category_id: categories[category].id,
      label_id: label(labelName).id,
      tags: tags.map(tag),
      audience: { school_wide: true },
      announcement_category: categories[category],
      announcement_label: label(labelName),
    },
  };
};

export const studentAnnouncementsResponse = [
  received(1, "urgent", "registry", "Second semester registration closes this Friday",
    "Complete your course registration and pay the outstanding tuition balance before Friday at 5:00 PM. Late registrations will attract a 10,000 FCFA penalty and may not be accepted.",
    ["Registration", "Fees"], 1.5, false),
  received(2, "important", "academics", "Venue change: Discrete Mathematics moves to Hall 3",
    "Starting this week, all Discrete Mathematics (MAT203) lectures will hold in Hall 3 instead of Amphi 300 because of ongoing renovation works.",
    ["Timetable"], 5, false),
  received(3, "info", "library", "Library opens until 10 PM during exam period",
    "To support revision, the central library will extend its opening hours to 10:00 PM from Monday to Saturday until the end of the first semester exams.",
    ["Library", "Exams"], 26, true),
  received(4, "urgent", "facilities", "Water supply interruption on Thursday morning",
    "Maintenance on the main pipeline will interrupt water supply across campus on Thursday between 8:00 AM and 12:00 PM. Hostels will be supplied by tanker.",
    ["Campus"], 30, true),
  received(5, "important", "academics", "CA marks for Database Systems are now available",
    "Continuous assessment marks for SWE207 have been published. Review them in the Exams tab and report any discrepancy to your lecturer within 72 hours.",
    ["Results", "SWE207"], 50, true),
  received(6, "info", "careers", "Career fair with MTN, Orange and Andela",
    "Meet recruiters and learn about internship opportunities at the annual career fair in the Main Auditorium. Bring a printed CV and your student ID card.",
    ["Careers", "Internships"], 76, true),
];

// ── Exams ──────────────────────────────────────────────────────────────────
// The exams-all response lives with the Exams screen's mocks.
// ── Elections ──────────────────────────────────────────────────────────────
// GET election/student/upcoming-elections (ElectionService::getParticipantElections):
// the elections the student takes part in. Dates are Laravel datetimes (ISO),
// kept relative to now so each phase always shows.
const hoursFromNow = (h) => new Date(Date.now() + h * 3600 * 1000).toISOString();
export const studentElectionsResponse = [
  {
    election_id: "el-sug-2026",
    title: "Student Union Government Election",
    description: "The window is open to submit your candidacy. Step up, get involved and make your voice heard!",
    status: "application_open",
    application_start: hoursFromNow(-48),
    application_end: hoursFromNow(4 * 24),
    voting_start: hoursFromNow(9 * 24),
    voting_end: hoursFromNow(10 * 24),
    can_vote: true,
    can_apply: true,
    application_open: true,
    voting_open: false,
    has_voted: false,
    results_published: false,
  },
  {
    election_id: "el-class-rep",
    title: "Level 200 Class Representative",
    description: "Choose who speaks for Software Engineering Level 200 this year.",
    status: "voting_open",
    application_start: hoursFromNow(-14 * 24),
    application_end: hoursFromNow(-7 * 24),
    voting_start: hoursFromNow(-18),
    voting_end: hoursFromNow(6),
    can_vote: true,
    can_apply: false,
    application_open: false,
    voting_open: true,
    has_voted: false,
    results_published: false,
  },
  {
    election_id: "el-faculty",
    title: "Faculty Delegates Election",
    description: "Delegates for the Faculty of Engineering council. Voting opens soon.",
    status: "application_closed",
    application_start: hoursFromNow(-20 * 24),
    application_end: hoursFromNow(-2 * 24),
    voting_start: hoursFromNow(3 * 24),
    voting_end: hoursFromNow(4 * 24),
    can_vote: true,
    can_apply: false,
    application_open: false,
    voting_open: false,
    has_voted: false,
    results_published: false,
  },
];

// ── School events ──────────────────────────────────────────────────────────
// GET school-event/student/event-upcoming (EventService::getStudentUpcomingEvents):
// the events the student is invited to that have not ended, soonest first.
// Pictures are object keys (utils/assets.js assetUrl makes the URL); dates
// are Laravel datetimes (ISO). POST school-event/{id}/like toggles the
// student's like and returns { event_id, likes_count, is_liked }.
export const studentEventsResponse = [
  {
    event_id: "ev-cultural-week",
    title: "Cultural Week Activities",
    description: "A week of music, dance and food from every region.",
    images: [{ id: "img-1", object_key: "school-events/ev-cultural-week/cover.jpg", width: 1200, height: 800 }],
    location: "Main Campus Square",
    organizer: "Student Union",
    start_date: hoursFromNow(24),
    end_date: hoursFromNow(6 * 24),
    category: "Culture",
    tags: [{ id: "tag-culture", name: "Culture" }],
    likes_count: 200,
    is_liked: false,
  },
  {
    event_id: "ev-career-fair",
    title: "Career Fair",
    description: "Meet recruiters and learn about internships.",
    images: [],
    location: "Main Auditorium",
    organizer: "Career Services",
    start_date: hoursFromNow(10 * 24),
    end_date: hoursFromNow(10 * 24 + 6),
    category: "Careers",
    tags: [],
    likes_count: 12,
    is_liked: true,
  },
];

export { studentExamsResponse } from "./exams";
