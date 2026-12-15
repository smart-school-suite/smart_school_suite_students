import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { castElectionVote, getElectionBallot, getMyBallot } from "../../../services/election";

/** An election's ballot: each position with its candidates (raw API rows in data.data). */
export const useElectionBallot = (electionId) =>
  useQuery({
    queryKey: ["elections", "ballot", electionId],
    queryFn: () => getElectionBallot(electionId),
    enabled: !!electionId,
  });

/** What the signed-in student has voted in an election, and whether they can vote now. */
export const useMyBallot = (electionId) =>
  useQuery({
    queryKey: ["elections", "my-ballot", electionId],
    queryFn: () => getMyBallot(electionId),
    enabled: !!electionId,
  });

/**
 * Casts the student's ballot. On success the election's lists (my ballot,
 * the student's elections with has_voted) are fetched again.
 */
export const useCastVote = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: castElectionVote,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["elections"] }),
  });
};
