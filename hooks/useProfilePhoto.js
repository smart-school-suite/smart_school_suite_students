import * as ImagePicker from "expo-image-picker";
import { useCallback, useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { useSelector } from "react-redux";
import { getAvatarSources } from "../components/ui/Avatar";
import { useAuth } from "../context/authContext";
import { removeStudentAvatar, uploadStudentAvatar } from "../services/avatar";
import { describeApiError } from "../utils/safe";
import { t } from "../i18n/t";

// The server keeps the last 3 changes in 30 days (StudentAvatarService).
export const PHOTO_CHANGE_LIMIT = { changes: 3, days: 30 };

// What the profile photo is doing, shared by the profile screen, the photo
// viewer and the photo sheet:
//  - status: "idle" | "uploading" | "removing"
//  - progress: 0..1 while uploading
//  - preview: the picked image, shown while it uploads and, once saved, until
//    the student's avatar changes again (so the new photo shows at once)
//  - previewFor: the object key the preview stands for once saved
//  - error: { title, message } of the last failure, until dismissed
let state = { status: "idle", progress: 0, preview: null, previewFor: null, error: null };
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => state;

const PICKER_OPTIONS = {
  mediaTypes: ["images"],
  // A square crop, as the photo shows in a circle everywhere.
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.8,
};

const permissionError = (what) => ({
  title: t("No access to your {0}", [what]),
  message: t("Allow access to your {0} in your phone's settings to choose a profile photo.", [what]),
});

/**
 * The signed-in student's profile photo and what can be done with it.
 * `sources` are the image candidates for <Avatar>, the picked photo first
 * while it uploads or right after it was saved.
 */
export function useProfilePhoto() {
  const user = useSelector((s) => s.auth.user);
  const photo = useSyncExternalStore(subscribe, snapshot, snapshot);
  const { getAuthenticatedUser } = useAuth();

  const remote = getAvatarSources(user);
  const currentKey = user?.current_avatar?.object_key ?? null;
  const showPreview =
    photo.preview && (photo.status === "uploading" || (photo.previewFor && photo.previewFor === currentKey));
  const sources = showPreview ? [photo.preview, ...remote] : remote;
  const hasPhoto = Boolean(currentKey) || photo.status === "uploading";
  const busy = photo.status !== "idle";

  /** Opens the camera or the gallery, then uploads the cropped photo. */
  const choose = useCallback(
    async (source) => {
      if (state.status !== "idle") return;
      set({ error: null });
      try {
        const fromCamera = source === "camera" && Platform.OS !== "web";
        const permission = fromCamera
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          set({ error: permissionError(fromCamera ? "camera" : "photos") });
          return;
        }
        const result = fromCamera
          ? await ImagePicker.launchCameraAsync(PICKER_OPTIONS)
          : await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
        const asset = result?.canceled ? null : result?.assets?.[0];
        if (!asset?.uri) return;

        set({ status: "uploading", progress: 0, preview: asset.uri, previewFor: null });
        const avatar = await uploadStudentAvatar(asset, (progress) => set({ progress }));
        set({ previewFor: avatar?.object_key ?? null, progress: 1 });
        await getAuthenticatedUser();
        set({ status: "idle" });
      } catch (error) {
        set({ status: "idle", progress: 0, preview: null, previewFor: null, error: describeApiError(error) });
      }
    },
    [getAuthenticatedUser],
  );

  /** Removes the photo; the initials show again. */
  const remove = useCallback(async () => {
    if (state.status !== "idle") return false;
    set({ status: "removing", error: null });
    try {
      await removeStudentAvatar();
      await getAuthenticatedUser();
      set({ status: "idle", preview: null, previewFor: null });
      return true;
    } catch (error) {
      set({ status: "idle", error: describeApiError(error) });
      return false;
    }
  }, [getAuthenticatedUser]);

  const dismissError = useCallback(() => set({ error: null }), []);

  return { user, sources, hasPhoto, busy, ...photo, choose, remove, dismissError };
}
