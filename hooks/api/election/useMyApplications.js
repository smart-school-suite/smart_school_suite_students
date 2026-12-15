import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyApplications, withdrawElectionApplication } from "../../../services/election";

/** Every application of the signed-in student (raw API rows in data.data). */
export const useMyApplications = (studentId) =>
  useQuery({
    queryKey: ["elections", "applications", "mine", "all", studentId],
    queryFn: getMyApplications,
    enabled: !!studentId,
  });

/** Withdraws an application; the election lists are fetched again afterwards. */
export const useWithdrawApplication = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: withdrawElectionApplication,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["elections"] }),
  });
};
