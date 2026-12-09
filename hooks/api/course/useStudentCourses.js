import { useQueries } from "@tanstack/react-query";
import { getCoursesBySemester } from "../../../services/course";
import { asArray } from "../../../utils/safe";
import { useGetSemesters } from "../semester/useGetSemesters";

// The API answers 404 when a semester has no courses for the student.
const coursesOrEmpty = async (semesterId, studentId) => {
  try {
    return asArray((await getCoursesBySemester(semesterId, studentId))?.data);
  } catch (error) {
    if (error?.response?.status === 404) return [];
    throw error;
  }
};

/**
 * Everything the Courses screen needs: the semesters, then each semester's
 * courses (GET course/semester/{semesterId}/student/{studentId}), which come
 * with their course types.
 *
 * Returns { semesters, coursesBySemester: [{ semesterId, courses }], isLoading,
 * isError, error, refetch, isRefetching }.
 */
export function useStudentCourses(studentId) {
  const semestersQuery = useGetSemesters();
  const semesters = asArray(semestersQuery.data?.data);

  const courseQueries = useQueries({
    queries: semesters.map((s) => ({
      queryKey: ["courses", studentId, "semester", s.id],
      queryFn: () => coursesOrEmpty(s.id, studentId),
      enabled: !!studentId && !!s.id,
    })),
  });

  const failed = [semestersQuery, ...courseQueries].find((q) => q.isError);
  return {
    semesters,
    coursesBySemester: semesters.map((s, i) => ({ semesterId: s.id, courses: courseQueries[i]?.data ?? [] })),
    isLoading: !studentId || semestersQuery.isLoading || courseQueries.some((q) => q.isLoading),
    isError: Boolean(failed),
    error: failed?.error ?? null,
    isRefetching: semestersQuery.isRefetching || courseQueries.some((q) => q.isRefetching),
    refetch: async () => {
      await semestersQuery.refetch();
      await Promise.all(courseQueries.map((q) => q.refetch()));
    },
  };
}
