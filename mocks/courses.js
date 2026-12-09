// Placeholder data for the Courses screen, shaped exactly like the backend
// responses (the `data` of each endpoint), so wiring the API in only means
// replacing these constants with the fetched data. utils/courseData.js turns
// them into what the screen shows. Lecturers and weekly lectures come from the
// semester timetable (mocks/home.js), the same place the API has them.

// ── Semesters ──────────────────────────────────────────────────────────────
// GET semester (SemesterService::getSemester)
export const semestersResponse = [
  { id: "sem-1", name: "first semester", count: 1, program_name: "FIS" },
  { id: "sem-2", name: "second semester", count: 2, program_name: "SES" },
];

// ── Course types ───────────────────────────────────────────────────────────
// Seeded by CourseTypeSeeder; returned under each course's `types`.
const courseTypes = {
  practical: {
    id: "ctype-practical",
    name: "Practical",
    key: "practical.course",
    text_color: "#3d889d",
    background_color: "#bcdee5",
    description: "Emphasizes hands-on skills and real-world application through exercises, projects, and activities.",
    status: "active",
  },
  theory: {
    id: "ctype-theory",
    name: "Theoritical",
    key: "theoritical.course",
    text_color: "#ffccc6",
    background_color: "#fd614f",
    description: "Focuses on concepts and ideas, using lectures, reading, and discussions.",
    status: "active",
  },
};

// ── Courses ────────────────────────────────────────────────────────────────
const semester = Object.fromEntries(semestersResponse.map((s) => [s.id, s]));

const specialty = {
  id: "spec-swe",
  specialty_name: "Software Engineering",
  level_id: "lvl-200",
  department_id: "dep-ict",
  level: { id: "lvl-200", name: "Level 200", level: 200, program_name: "Bachelor" },
  department: { id: "dep-ict", department_name: "Information & Communication Technology" },
};

let n = 0;
const course = (id, course_code, course_title, credit, semester_id, types, description) => ({
  id,
  course_code,
  course_title,
  credit,
  description,
  status: "active",
  semester_id,
  joint_course_status: false,
  semester: semester[semester_id],
  types: types.map((t) => courseTypes[t]),
  course_specialty: {
    id: `cs-${++n}`,
    course_id: id,
    specialty_id: specialty.id,
    semester_id,
    status: "active",
    specialty,
  },
});

const allCourses = [
  course("c-swe201", "SWE201", "Data Structures & Algorithms", 4, "sem-1", ["theory", "practical"],
    "Arrays, linked lists, stacks, queues, trees, graphs and hash tables, with the algorithms that work on them. Covers time and space complexity, sorting and searching, and recursion, with weekly lab exercises in C."),
  course("c-mat203", "MAT203", "Discrete Mathematics", 3, "sem-1", ["theory"],
    "Logic, sets, relations and functions, counting, proof techniques, graph theory and Boolean algebra: the mathematics behind algorithms, databases and computer architecture."),
  course("c-swe205", "SWE205", "Object-Oriented Programming", 4, "sem-1", ["practical"],
    "Classes, objects, encapsulation, inheritance and polymorphism in Java. Students build a complete desktop application in pairs and learn to use version control along the way."),
  course("c-swe207", "SWE207", "Database Systems", 4, "sem-1", ["theory", "practical"],
    "The relational model, entity-relationship design, normalisation and SQL. Includes transactions, indexing and a term project designing and building a database for a real organisation."),
  course("c-eng201", "ENG201", "Technical Writing", 2, "sem-1", ["theory"],
    "Writing clear reports, specifications, user guides and emails for technical audiences. Assessed through a portfolio of written work and one oral presentation."),
  course("c-swe209", "SWE209", "Computer Networks", 3, "sem-1", ["theory"],
    "The OSI and TCP/IP models, addressing and subnetting, routing, switching, and the protocols behind the web, email and DNS."),
  course("c-swe211", "SWE211", "Operating Systems", 4, "sem-1", ["theory", "practical"],
    "Processes and threads, scheduling, synchronisation, memory management, file systems and security, with practical work on Linux."),
  course("c-swe213", "SWE213", "Software Engineering Project", 3, "sem-1", ["practical"],
    "Teams of four take a small product from requirements to release using Scrum: user stories, sprints, code review, testing and a final demo to a client."),
  course("c-gen201", "GEN201", "Entrepreneurship", 2, "sem-1", ["theory"],
    "Spotting opportunities, validating ideas, business models and basic finance for start-ups. Ends with a pitch to a panel of local founders."),

  course("c-swe202", "SWE202", "Web Application Development", 4, "sem-2", ["theory", "practical"],
    "HTML, CSS and JavaScript, then building full-stack web applications with a framework, a REST API and a database, and deploying them."),
  course("c-swe204", "SWE204", "Software Testing & Quality Assurance", 3, "sem-2", ["theory", "practical"],
    "Unit, integration and system testing, test-driven development, code coverage, and quality standards used in industry."),
  course("c-mat206", "MAT206", "Probability & Statistics", 3, "sem-2", ["theory"],
    "Probability, random variables, distributions, estimation and hypothesis testing, with examples from computing and data analysis."),
  course("c-swe206", "SWE206", "Mobile Application Development", 4, "sem-2", ["practical"],
    "Designing and building cross-platform mobile apps: navigation, state, offline storage, device features and publishing to app stores."),
  course("c-swe208", "SWE208", "Human-Computer Interaction", 3, "sem-2", ["theory"],
    "User research, prototyping, usability testing and accessibility, and how to design interfaces people find easy to use."),
  course("c-swe210", "SWE210", "Cloud Computing Fundamentals", 3, "sem-2", ["theory", "practical"],
    "Virtualisation, containers, cloud service models and deploying scalable applications on a public cloud platform."),
  course("c-gen202", "GEN202", "Professional Ethics", 2, "sem-2", ["theory"],
    "Ethical, legal and social responsibilities of computing professionals: privacy, intellectual property and codes of conduct."),
];

// GET course/student/{studentId}
// (CourseService::getAllCoursesByStudentId -> groupAndFormatCourses)
export const studentCoursesResponse = semestersResponse
  .map((s) => ({
    semesterId: s.id,
    semester: s.name,
    courses: allCourses
      .filter((c) => c.semester_id === s.id)
      .map(({ id, course_code, course_title, credit, description, status }) => ({
        id,
        course_code,
        course_title,
        credit,
        description,
        status,
      })),
  }))
  .filter((group) => group.courses.length);

// GET course/{courseId} (CourseService::courseDetails), keyed by course id.
export const courseDetailsResponses = Object.fromEntries(allCourses.map((c) => [c.id, c]));
