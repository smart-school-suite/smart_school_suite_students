import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";
import { useSelector } from "react-redux";
import { materialDownloads } from "../../../services/materialDownloads";
import { getMaterials } from "../../../services/materials";
import { nextPage } from "../../../utils/materials";

/** What a course's lecturers have shared, a page at a time. */
export const useMaterials = (studentId, courseId, search) =>
  useInfiniteQuery({
    queryKey: ["course-materials", studentId, courseId, search],
    queryFn: ({ pageParam }) => getMaterials({ courseId, search, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    // The list stays while another search loads.
    placeholderData: (previous, query) => (query?.queryKey[2] === courseId ? previous : undefined),
    enabled: !!studentId && !!courseId,
  });

/** The files on this phone and the ones arriving: { ready, saved, active }. */
export const useDownloads = () => useSyncExternalStore(materialDownloads.subscribe, materialDownloads.get, materialDownloads.get);

/** Gives the downloads their student, and stops them at sign-out. Used once, for the whole app. */
export const useDownloadsOwner = () => {
  const studentId = useSelector((state) => (state.auth.isAuthenticated ? (state.auth.user?.id ?? null) : null));
  useEffect(() => {
    materialDownloads.use(studentId);
  }, [studentId]);
};
