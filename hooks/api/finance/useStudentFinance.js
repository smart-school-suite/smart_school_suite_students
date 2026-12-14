import { useQueries, useQuery } from "@tanstack/react-query";
import {
  getStudentAdditionalFees,
  getStudentFeeSchedule,
  getStudentRegistrationFees,
  getStudentTransactions,
} from "../../../services/finance";

// The student's own finance data. Keys include the student id so a different
// account never sees cached data from the last one.

export const useStudentRegistrationFees = (studentId) =>
  useQuery({
    queryKey: ["registration-fees", studentId],
    queryFn: getStudentRegistrationFees,
    enabled: !!studentId,
  });

export const useStudentTransactions = (studentId) =>
  useQuery({
    queryKey: ["student-transactions", studentId],
    queryFn: getStudentTransactions,
    enabled: !!studentId,
  });

export const useStudentFeeSchedule = (studentId) =>
  useQuery({
    queryKey: ["student-fee-schedule", studentId],
    queryFn: getStudentFeeSchedule,
    enabled: !!studentId,
  });

const ADDITIONAL_FEE_STATUSES = ["unpaid", "due", "paid"];

/**
 * Additional fees, read one status at a time as the API serves them. `data`
 * is { unpaid, due, paid } (each the rows for that status) once all three
 * have loaded, the shape utils/additionalFeeData.js `toFeeLists` reads.
 */
export const useStudentAdditionalFees = (studentId) =>
  useQueries({
    queries: ADDITIONAL_FEE_STATUSES.map((status) => ({
      queryKey: ["additional-fees", studentId, status],
      queryFn: () => getStudentAdditionalFees(status),
      enabled: !!studentId,
    })),
    combine: (results) => ({
      data: results.every((r) => r.data)
        ? Object.fromEntries(ADDITIONAL_FEE_STATUSES.map((s, i) => [s, results[i].data?.data ?? []]))
        : undefined,
      isLoading: results.some((r) => r.isLoading),
      isError: results.some((r) => r.isError),
      error: results.find((r) => r.error)?.error ?? null,
      isRefetching: results.some((r) => r.isRefetching),
      refetch: () => Promise.all(results.map((r) => r.refetch())),
    }),
  });
