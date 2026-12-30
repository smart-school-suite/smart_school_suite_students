import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, DownloadTask, File, Paths } from "expo-file-system";
import { t } from "../i18n/t";
import { fileNameOf } from "../utils/materials";

// course-materials/{student}/{material}/{file name}, in the app's own folder.
// Paths are made when needed, never kept: iOS moves the app's folder on updates.
const home = (owner) => new Directory(Paths.document, "course-materials", owner);
const folder = (owner, id) => new Directory(home(owner), id);
const savedFile = (owner, material) => new File(folder(owner, material.id), fileNameOf(material));
/** What is still arriving. */
const partFile = (owner, material) => new File(folder(owner, material.id), "part");
const listKey = (owner) => `course-materials:${owner}`;

const shown = (message) => Object.assign(new Error(message), { shown: true });

/** The phone's files, for utils/materialDownloads.js. */
export const materialDisk = {
  load: async (owner) => JSON.parse((await AsyncStorage.getItem(listKey(owner))) ?? "{}"),
  save: (owner, list) => AsyncStorage.setItem(listKey(owner), JSON.stringify(list)),

  size: async (owner, material) => {
    const file = savedFile(owner, material);
    return file.exists ? file.size : null;
  },

  fetch: async (url, owner, material, { signal, onProgress }) => {
    if (Paths.availableDiskSpace < material.size_bytes * 1.1) throw shown(t("There isn’t enough space on your phone for this file."));
    folder(owner, material.id).create({ intermediates: true, idempotent: true });
    const part = partFile(owner, material);
    if (part.exists) part.delete();
    const task = new DownloadTask(url, part, {
      signal,
      onProgress: ({ bytesWritten }) => onProgress(bytesWritten / material.size_bytes),
    });
    await task.downloadAsync();
    return partFile(owner, material).size;
  },

  keep: async (owner, material) => {
    const target = savedFile(owner, material);
    if (target.exists) target.delete();
    await partFile(owner, material).move(target);
  },

  remove: async (owner, id) => {
    const files = folder(owner, id);
    if (files.exists) files.delete();
  },

  tidy: async (owner, ids) => {
    const all = home(owner);
    if (!all.exists) return;
    for (const item of all.list()) if (!ids.includes(item.name)) item.delete();
  },
};

/** Opens a saved file in the phone's viewer, or an app that reads it. Works offline. */
export const openSavedMaterial = async (owner, material) => {
  const file = savedFile(owner, material);
  const options = { mimeType: material.mime_type };
  if (!(await file.canPreview(options))) {
    throw shown(t("No app on this phone opens {0} files. Install one and try again.", [String(material.extension).toUpperCase()]));
  }
  await file.preview({ ...options, title: material.title });
};
