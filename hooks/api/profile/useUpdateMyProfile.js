import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { handleSetAuthUser } from "../../../features/slices/authSlice";
import { updateMyProfile } from "../../../services/profile";

/**
 * Saves the student's own username/phone. The answer is the signed-in
 * student (as /me returns it), so the session's copy is replaced with it
 * and My account is fetched again.
 */
export const useUpdateMyProfile = (studentId) => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  return useMutation({
    mutationFn: updateMyProfile,
    onSuccess: (body) => {
      const user = body?.data;
      if (user?.id) dispatch(handleSetAuthUser({ user }));
      return queryClient.invalidateQueries({ queryKey: ["studentProfile", studentId] });
    },
  });
};
