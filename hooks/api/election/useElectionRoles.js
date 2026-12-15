import { useQuery } from "@tanstack/react-query";
import { getElectionRoles, getMyElectionApplications } from "../../../services/election";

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
