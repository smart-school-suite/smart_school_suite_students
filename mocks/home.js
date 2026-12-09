// Realistic placeholder data for the Home screen, used until these sections
// are wired to the API. Shapes mirror what the backend returns so swapping in
// real data only means replacing the import.
import { toDateKey } from "../utils/schedule";

const course = (id, course_code, course_title, lecturer, hall, start_time, end_time) => ({
  id,
  course_code,
  course_title,
  lecturer,
  hall,
  start_time,
  end_time,
});

/** Weekly timetable for Software Engineering, Level 200 — keyed by weekday (0 = Sunday). */
export const weeklyTimetable = {
  1: [
    course("mon-1", "SWE201", "Data Structures & Algorithms", "Dr. Ngono Marie", "Amphi 250", "07:30", "09:30"),
    course("mon-2", "MAT203", "Discrete Mathematics", "Prof. Tchamba Paul", "Hall 3", "10:00", "12:00"),
    course("mon-3", "SWE205", "Object-Oriented Programming", "Mr. Fon Emmanuel", "Lab B2", "13:00", "16:00"),
  ],
  2: [
    course("tue-1", "SWE207", "Database Systems", "Dr. Abena Grace", "Amphi 300", "08:00", "10:00"),
    course("tue-2", "ENG201", "Technical Writing", "Mrs. Eyong Sandrine", "Room 104", "10:30", "12:00"),
    course("tue-3", "SWE209", "Computer Networks", "Dr. Mbarga Alain", "Hall 1", "14:00", "16:00"),
  ],
  3: [
    course("wed-1", "SWE201", "Data Structures & Algorithms", "Dr. Ngono Marie", "Lab B2", "07:30", "09:30"),
    course("wed-2", "SWE211", "Operating Systems", "Prof. Kamga Joseph", "Amphi 250", "10:00", "12:00"),
    course("wed-3", "MAT203", "Discrete Mathematics", "Prof. Tchamba Paul", "Hall 3", "13:00", "15:00"),
    course("wed-4", "SWE213", "Software Engineering Project", "Dr. Nkemelu Ruth", "Innovation Lab", "15:30", "17:30"),
  ],
  4: [
    course("thu-1", "SWE207", "Database Systems", "Dr. Abena Grace", "Lab A1", "07:30", "10:30"),
    course("thu-2", "SWE209", "Computer Networks", "Dr. Mbarga Alain", "Hall 1", "11:00", "13:00"),
    course("thu-3", "GEN201", "Entrepreneurship", "Mr. Atangana Luc", "Amphi 300", "14:00", "16:00"),
  ],
  5: [
    course("fri-1", "SWE211", "Operating Systems", "Prof. Kamga Joseph", "Lab B2", "08:00", "11:00"),
    course("fri-2", "SWE205", "Object-Oriented Programming", "Mr. Fon Emmanuel", "Lab B2", "12:00", "14:00"),
  ],
  6: [course("sat-1", "SWE213", "Software Engineering Project", "Dr. Nkemelu Ruth", "Innovation Lab", "09:00", "12:00")],
};

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
const daysFromToday = (d) => {
  const date = new Date();
  date.setDate(date.getDate() + d);
  return toDateKey(date);
};

/** Announcement categories, in tab order. `all` is the default tab. */
export const announcementCategories = [
  { id: "all", label: "All" },
  { id: "urgent", label: "Urgent" },
  { id: "important", label: "Important" },
  { id: "info", label: "General" },
];

export const announcements = [
  {
    id: "an-1",
    category: "urgent",
    title: "Second semester registration closes this Friday",
    body: "Complete your course registration and pay the outstanding tuition balance before Friday at 5:00 PM. Late registrations will attract a 10,000 FCFA penalty and may not be accepted.",
    author: "Registrar's Office",
    posted_at: hoursAgo(1.5),
    audience: "All Level 200 students",
    deadline: daysFromToday(2),
    read: false,
  },
  {
    id: "an-2",
    category: "important",
    title: "Venue change: Discrete Mathematics moves to Hall 3",
    body: "Starting this week, all Discrete Mathematics (MAT203) lectures will hold in Hall 3 instead of Amphi 300 because of ongoing renovation works.",
    author: "Department of Software Engineering",
    posted_at: hoursAgo(5),
    audience: "Software Engineering · Level 200",
    deadline: null,
    read: false,
  },
  {
    id: "an-3",
    category: "info",
    title: "Library opens until 10 PM during exam period",
    body: "To support revision, the central library will extend its opening hours to 10:00 PM from Monday to Saturday until the end of the first semester exams.",
    author: "University Library",
    posted_at: hoursAgo(26),
    audience: "All students",
    deadline: null,
    read: true,
  },
  {
    id: "an-4",
    category: "urgent",
    title: "Water supply interruption on Thursday morning",
    body: "Maintenance on the main pipeline will interrupt water supply across campus on Thursday between 8:00 AM and 12:00 PM. Hostels will be supplied by tanker.",
    author: "Facilities Management",
    posted_at: hoursAgo(30),
    audience: "All students and hostel residents",
    deadline: daysFromToday(1),
    read: true,
  },
  {
    id: "an-5",
    category: "important",
    title: "CA marks for Database Systems are now available",
    body: "Continuous assessment marks for SWE207 have been published. Review them in the Exams tab and report any discrepancy to your lecturer within 72 hours.",
    author: "Dr. Abena Grace",
    posted_at: hoursAgo(50),
    audience: "SWE207 · Database Systems students",
    deadline: daysFromToday(3),
    read: true,
  },
  {
    id: "an-6",
    category: "info",
    title: "Career fair with MTN, Orange and Andela",
    body: "Meet recruiters and learn about internship opportunities at the annual career fair in the Main Auditorium. Bring a printed CV and your student ID card.",
    author: "Career Services",
    posted_at: hoursAgo(76),
    audience: "Level 200 and above",
    deadline: daysFromToday(9),
    read: true,
  },
];

/** The next exam, in the same shape as the exams API. */
export const upcomingExam = {
  exam_id: "exam-mock-1",
  exam_name: "First Semester Examination",
  specialty_name: "Software Engineering",
  level_name: "Level 200",
  description:
    "Written exams for all first semester courses. Bring your student ID card and exam pass; candidates arriving 30 minutes late will not be admitted.",
  start_date: daysFromToday(6),
  end_date: daysFromToday(17),
};
