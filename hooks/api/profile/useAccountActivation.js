import { useQuery } from "@tanstack/react-query";
import { getAccountActivation } from "../../../services/account";

/** The student's account activation, for the card in Settings. */
export const useAccountActivation = (studentId) =>
  useQuery({
    queryKey: ["account-activation", studentId],
    queryFn: getAccountActivation,
    enabled: !!studentId,
    staleTime: 5 * 60 * 1000,
  });
