import axiosInstance from "../axios/authAxios";

export const getAllExams = async (studentId) =>  {
     const response = await axiosInstance.get(`exam/student/${encodeURIComponent(studentId)}/exams-all`);
     return response.data;
}

export const getExamBySemester = async (studentId, semesterId) => {
      const response = await axiosInstance.get(`exam/student/${encodeURIComponent(studentId)}/semester/${encodeURIComponent(semesterId)}`);
      return response.data;
} 

export const getExamTimetable = async (studentId, examId) => {
       const response = await axiosInstance.get(`exam-timetable/student/${encodeURIComponent(studentId)}/exam/${encodeURIComponent(examId)}/timetable`);
       return response.data;
}

export const getExamGradeScale = async (examId) => {
       const response = await axiosInstance.get(`exam/${encodeURIComponent(examId)}/grade-scale`);
       return response.data;
}
/** The exam under way, or else the next one with a timetable: { exam, slots } or null. */
export const getCurrentExamTimetable = async (studentId) => {
       const response = await axiosInstance.get(`exam-timetable/student/${encodeURIComponent(studentId)}/current`);
       return response.data;
}

/** Form B: { student, school, exam, courses, total_credit } from the student's records. */
export const getFormB = async (studentId, examId) => {
       const response = await axiosInstance.get(`exam/student/${encodeURIComponent(studentId)}/exam/${encodeURIComponent(examId)}/form-b`);
       return response.data;
}

/** A resit's timetable, only the papers the student writes: { exam, slots }. */
export const getResitTimetable = async (studentId, resitExamId) => {
       const response = await axiosInstance.get(`exam-timetable/student/${encodeURIComponent(studentId)}/resit/${encodeURIComponent(resitExamId)}/timetable`);
       return response.data;
}
