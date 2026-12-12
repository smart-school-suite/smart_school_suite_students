import axiosInstance from "../axios/authAxios";

export const getExamResults = async (studentId, examId) => {
  const response = await axiosInstance.get(
    `exam-results/exams/${encodeURIComponent(examId)}/students/${encodeURIComponent(studentId)}/results`
  );
  return response.data;
};

export const getExamStandings = async (studentId, examId) => {
  const response = await axiosInstance.get(
    `exam-results/exams/${encodeURIComponent(examId)}/students/${encodeURIComponent(studentId)}/standings`
  );
  return response.data;
};
