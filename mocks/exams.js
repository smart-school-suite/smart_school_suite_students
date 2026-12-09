// Placeholder data for the Exams screen (and Home's upcoming exam), shaped
// exactly like the backend response, so wiring the API in only means replacing
// this constant with the fetched data. utils/examData.js turns it into what the
// screen shows.
//
// GET exam/student/{studentId}/exams-all (ExamService::getAllExamsByStudentId):
// the student's exams and resit exams, grouped by semester. Names and
// descriptions are the seeded exam types (ExamTypeSeeder).
import { toDateKey } from "../utils/schedule";

const daysFromToday = (d) => {
  const date = new Date();
  date.setDate(date.getDate() + d);
  return toDateKey(date);
};

const examTypes = {
  firstCa: {
    exam_type_id: "type-first-ca",
    exam_name: "First Semester CA (Continous Accessment)",
    description:
      "This is your day-to-day score throughout the first semester (usually August/September to December). It includes quizzes, class tests, assignments, projects, attendance, and participation. In most schools, CA is worth 30–40% of your total grade for each subject. Staying consistent here reduces the pressure on the final exam and keeps your GP high from the start!",
  },
  firstExam: {
    exam_type_id: "type-first-exam",
    exam_name: "First Semester Exam",
    description:
      "The main written exam taken at the end of first semester (November/December/January). It tests everything you’ve been taught from the beginning of the session till that point. Usually carries 60–70% of your total grade per subject. Doing well here locks in a strong foundation for the year.",
  },
  firstResit: {
    exam_type_id: "type-first-resit",
    exam_name: "First Semester Resit",
    description:
      "A makeup assessment offered to students who scored below the passing threshold or missed the main first semester examination. It provides a second chance to earn necessary course credits before progressing further.",
  },
  secondCa: {
    exam_type_id: "type-second-ca",
    exam_name: "Second Semester CA (Continous Accessment)",
    description:
      "Just like first semester CA, but for the second half of the session (January/February to May/June). All your tests, assignments, quizzes, practicals, and attendance during this period count here. Still 30–40% of your final grade. Many students use this semester to boost subjects they were weak in earlier.",
  },
  secondExam: {
    exam_type_id: "type-second-exam",
    exam_name: "Second Semester Exam",
    description:
      "The final major exam of the entire academic session, usually written in May/June or June/July. Covers only second-semester topics, but your result here combines with everything else to determine if you pass or move to the next class/level. Typically 60–70%. Clear this and you’re done for the year – no more tension!",
  },
  secondResit: {
    exam_type_id: "type-second-resit",
    exam_name: "Second Semester Resit",
    description:
      "A supplementary examination opportunity provided at the end of the academic session for students needing to clear failed or missed courses from the second semester. Passing this allows you to satisfy academic requirements without repeating the entire semester.",
  },
};

const exam = (exam_id, type, start, end, { timetable = false, results = false } = {}) => ({
  exam_name: examTypes[type].exam_name,
  exam_id,
  level_id: "lvl-200",
  level_name: "Level 200",
  specialty_id: "spec-swe",
  specialty_name: "Software Engineering",
  description: examTypes[type].description,
  exam_type_id: examTypes[type].exam_type_id,
  student_batch_id: "batch-2025",
  timetable_created: timetable,
  result_released: results,
  start_date: daysFromToday(start),
  end_date: daysFromToday(end),
  result_message: results
    ? {
        id: `msg-${exam_id}`,
        title: `${examTypes[type].exam_name} Results Are Out`,
        body: "Well done on completing the exams! Your results are ready.",
      }
    : null,
});

export const studentExamsResponse = [
  {
    semester: "first semester",
    semesterId: "sem-1",
    exams: [
      exam("exam-first-ca", "firstCa", -50, -39, { timetable: true, results: true }),
      exam("exam-first-exam", "firstExam", 6, 17, { timetable: true }),
      exam("exam-first-resit", "firstResit", 60, 65),
    ],
  },
  {
    semester: "second semester",
    semesterId: "sem-2",
    exams: [
      exam("exam-second-ca", "secondCa", 110, 121),
      exam("exam-second-exam", "secondExam", 170, 184),
      exam("exam-second-resit", "secondResit", 215, 220),
    ],
  },
];
