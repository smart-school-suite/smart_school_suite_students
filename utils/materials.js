// Course materials: lists, and the names of the files kept on the phone. No
// imports, so the tests run it as it is.

/** Every loaded page of materials as one list, each once. */
export const allMaterials = (pages) => {
  const seen = new Set();
  return (pages ?? [])
    .flatMap((page) => (Array.isArray(page?.data) ? page.data : []))
    .filter((m) => m?.id && !seen.has(m.id) && seen.add(m.id));
};

/** The page after this one, or undefined at the end. */
export const nextPage = (page) => {
  const { current_page: now, last_page: last } = page?.meta?.pagination ?? {};
  return now && last && now < last ? now + 1 : undefined;
};

/**
 * What a material's file is called on the phone: its own name, without what a
 * file system or a file address could trip over, and not too long for it.
 */
export const fileNameOf = (material) => {
  const extension = String(material?.extension ?? "").replace(/[^a-z0-9]/gi, "") || "pdf";
  const base = String(material?.filename ?? "")
    .replace(/\.[A-Za-z0-9]{1,8}$/, "")
    .replace(/[\\/:*?"<>|%#\u0000-\u001f]+/g, "_")
    .replace(/^[.\s]+|[.\s]+$/g, "");
  return `${[...base].slice(0, 80).join("").trim() || "document"}.${extension}`;
};

/** Files on the phone, newest first; of one course when it is given. */
export const savedList = (saved, courseId) =>
  Object.values(saved ?? {})
    .filter((entry) => !courseId || entry.material.course?.id === courseId)
    .sort((a, b) => b.savedAt - a.savedAt)
    .map((entry) => entry.material);

export const totalSize = (materials) => materials.reduce((sum, m) => sum + (Number(m.size_bytes) || 0), 0);
