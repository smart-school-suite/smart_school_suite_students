import AsyncStorage from "@react-native-async-storage/async-storage";
import { fileNameOf } from "../utils/materials";

// The browser's side of materialDisk.js: files are kept in its Cache Storage.
const NAME = "course-materials";
const address = (owner, id) => `/course-materials-files/${owner}/${id}`;
const listKey = (owner) => `course-materials:${owner}`;
const arrived = new Map();

const find = async (owner, id) => (await (await caches.open(NAME)).match(address(owner, id)))?.blob();

export const materialDisk = {
  load: async (owner) => JSON.parse((await AsyncStorage.getItem(listKey(owner))) ?? "{}"),
  save: (owner, list) => AsyncStorage.setItem(listKey(owner), JSON.stringify(list)),
  size: async (owner, material) => (await find(owner, material.id))?.size ?? null,

  fetch: async (url, owner, material, { signal, onProgress }) => {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Download failed (${response.status})`);
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      chunks.push(chunk.value);
      received += chunk.value.length;
      onProgress(received / material.size_bytes);
    }
    arrived.set(material.id, new Blob(chunks, { type: material.mime_type }));
    return received;
  },

  keep: async (owner, material) => {
    await (await caches.open(NAME)).put(address(owner, material.id), new Response(arrived.get(material.id)));
    arrived.delete(material.id);
  },

  remove: async (owner, id) => {
    arrived.delete(id);
    await (await caches.open(NAME)).delete(address(owner, id));
  },

  tidy: async () => {},
};

export const openSavedMaterial = async (owner, material) => {
  const blob = await find(owner, material.id);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileNameOf(material);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
};
