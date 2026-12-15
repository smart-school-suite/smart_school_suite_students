import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { applyForElectionRole, getElectionRoles, getMyElectionApplications } from "../../../services/election";

/** The active positions in an election (raw API rows in data.data). */
export const useElectionRoles = (electionId) =>
  useQuery({
    queryKey: ["elections", "roles", electionId],
    queryFn: () => getElectionRoles(electionId),
    enabled: !!electionId,
  });

/** The signed-in student's applications in an election (raw API rows in data.data). */
export const useMyElectionApplications = (electionId) =>
  useQuery({
    queryKey: ["elections", "applications", "mine", electionId],
    queryFn: () => getMyElectionApplications(electionId),
    enabled: !!electionId,
  });

/**
 * Sends an application to stand for a position. On success the election's
 * lists (positions with their application counts, the student's
 * applications) are fetched again.
 */
export const useApplyForElectionRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: applyForElectionRole,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["elections"] }),
  });
};
