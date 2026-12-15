import { useQuery } from "@tanstack/react-query";
import { getElectionResults } from "../../../services/election";

/** An election's published results (raw API body in data.data). Pass enabled=false before they are out. */
export const useElectionResults = (electionId, enabled = true) =>
  useQuery({
    queryKey: ["elections", "results", electionId],
    queryFn: () => getElectionResults(electionId),
    enabled: !!electionId && enabled,
  });
