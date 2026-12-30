import assert from "node:assert/strict";
import { test } from "node:test";
import { createDownloads } from "./materialDownloads.mjs";
import { allMaterials, fileNameOf, nextPage, savedList, totalSize } from "./materials.mjs";

const NOTES = { id: "m1", title: "Notes", description: null, filename: "Notes.pdf", extension: "pdf", size_bytes: 100, course: { id: "net" } };
const SLIDES = { id: "m2", title: "Slides", filename: "Slides.pptx", extension: "pptx", size_bytes: 50, course: { id: "data" } };
const tick = () => new Promise((r) => setImmediate(r));

/** A phone: its files, its lists, and what was asked of the network. */
function phone() {
  const p = { files: {}, parts: {}, lists: {}, asked: [], answers: [], links: [] };
  p.disk = {
    load: async (owner) => JSON.parse(p.lists[owner] ?? "{}"),
    save: async (owner, list) => void (p.lists[owner] = JSON.stringify(list)),
    size: async (owner, m) => p.files[`${owner}/${m.id}`] ?? null,
    fetch: async (url, owner, m, options) => {
      p.asked.push(url);
      p.parts[`${owner}/${m.id}`] = true;
      const answer = p.answers.length ? p.answers.shift() : m.size_bytes;
      const value = typeof answer === "function" ? await answer(options) : answer;
      if (value instanceof Error) throw value;
      return value;
    },
    keep: async (owner, m) => {
      delete p.parts[`${owner}/${m.id}`];
      p.files[`${owner}/${m.id}`] = m.size_bytes;
    },
    remove: async (owner, id) => {
      delete p.files[`${owner}/${id}`];
      delete p.parts[`${owner}/${id}`];
    },
    tidy: async (owner, ids) => {
      for (const map of [p.files, p.parts]) for (const key of Object.keys(map)) if (key.startsWith(`${owner}/`) && !ids.includes(key.split("/")[1])) delete map[key];
    },
  };
  let n = 0;
  p.start = () =>
    createDownloads({
      getLink: async (id) => {
        const answer = p.links.shift();
        if (answer instanceof Error) throw answer;
        return { url: `link-${id}-${++n}` };
      },
      disk: p.disk,
      messageOf: () => "The download stopped",
      now: () => ++n,
    });
  p.open = async (owner = "ada") => {
    const downloads = p.start();
    await downloads.use(owner);
    return downloads;
  };
  return p;
}

test("a file is saved once all of it has arrived, and never fetched again", async () => {
  const p = phone();
  const d = await p.open();
  const seen = [];
  d.subscribe(() => seen.push(d.get().active.m1?.progress));
  p.answers = [({ onProgress }) => (onProgress(0.5), onProgress(0.504), onProgress(0.2), assert.equal(d.get().saved.m1, undefined), 100)];
  await d.download(NOTES);
  assert.deepEqual([...new Set(seen)], [0, 0.5, undefined]);
  assert.equal(await d.has("m1"), true);
  await d.download(NOTES);
  assert.equal(p.asked.length, 1);
  assert.deepEqual(p.parts, {});
});

test("saved files are there after a restart without a network, and the link isn't kept", async () => {
  const p = phone();
  await (await p.open()).download(NOTES);
  p.links = [new Error("offline")];
  const d = await p.open();
  assert.deepEqual(savedList(d.get().saved, "net"), [NOTES]);
  assert.deepEqual(savedList(d.get().saved, "data"), []);
  assert.equal(await d.has("m1"), true);
  assert.equal(p.links.length, 1, "nothing was asked");
  assert.doesNotMatch(p.lists.ada, /link-/);
});

test("a file that arrived in part is thrown away, and can be tried again with a new link", async () => {
  const p = phone();
  const d = await p.open();
  p.answers = [40, new Error("reset")];
  await d.download(NOTES);
  assert.deepEqual([d.get().active.m1.status, d.get().active.m1.error], ["failed", "The file did not arrive whole. Please try again."]);
  assert.deepEqual([p.files, p.parts], [{}, {}]);
  await d.download(NOTES);
  assert.equal(d.get().active.m1.error, "The download stopped");
  await d.download(NOTES);
  assert.equal(d.get().active.m1, undefined);
  assert.ok(d.get().saved.m1);
  assert.equal(new Set(p.asked).size, 3);
});

test("without a link nothing is fetched", async () => {
  const p = phone();
  const d = await p.open();
  p.links = [new Error("offline")];
  await d.download(NOTES);
  assert.equal(d.get().active.m1.status, "failed");
  assert.equal(p.asked.length, 0);
  d.cancel("m1");
  assert.deepEqual(d.get().active, {});
});

test("cancelling leaves nothing behind, also when it is started again at once", async () => {
  const p = phone();
  const d = await p.open();
  const stops = ({ signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => setImmediate(() => reject(new Error("Aborted")))));
  p.answers = [stops];
  const first = d.download(NOTES);
  await tick();
  assert.equal(d.get().active.m1.status, "downloading");
  d.cancel("m1");
  const second = d.download(NOTES);
  await Promise.all([first, second]);
  assert.ok(d.get().saved.m1);
  assert.equal(await d.has("m1"), true);

  p.answers = [stops];
  const third = d.download(SLIDES);
  await tick();
  d.cancel("m2");
  await third;
  assert.deepEqual([d.get().active, p.parts, Object.keys(p.files)], [{}, {}, ["ada/m1"]]);
});

test("tapping twice downloads once", async () => {
  const p = phone();
  const d = await p.open();
  await Promise.all([d.download(NOTES), d.download(NOTES)]);
  assert.equal(p.asked.length, 1);
});

test("a file that was deleted or damaged is no longer saved", async () => {
  const p = phone();
  const d = await p.open();
  await d.download(NOTES);
  await d.download(SLIDES);
  p.files["ada/m1"] = 7;
  assert.equal(await d.has("m1"), false);
  assert.equal(d.get().saved.m1, undefined);
  delete p.files["ada/m2"];
  assert.deepEqual((await p.open()).get().saved, {});
});

test("removing a file frees it, on the phone and in the list", async () => {
  const p = phone();
  const d = await p.open();
  await d.download(NOTES);
  await d.remove("m1");
  assert.deepEqual([p.files, JSON.parse(p.lists.ada), d.get().saved], [{}, {}, {}]);
});

test("what an interrupted download left is tidied at the next start; a broken list is not fatal", async () => {
  const p = phone();
  p.parts["ada/m9"] = true;
  p.lists.ada = "{not json";
  const d = await p.open();
  assert.equal(d.get().ready, true);
  assert.deepEqual(p.parts, {});
});

test("another student on the same phone sees none of it, and signing out stops downloads", async () => {
  const p = phone();
  const d = await p.open("ada");
  await d.download(NOTES);
  p.answers = [({ signal }) => new Promise((resolve) => signal.addEventListener("abort", () => resolve(50)))];
  const going = d.download(SLIDES);
  await tick();
  await d.use(null);
  await going;
  assert.deepEqual([d.get().saved, d.get().active], [{}, {}]);
  await d.download(NOTES);
  assert.equal(p.asked.length, 2, "signed out: nothing is fetched");
  await d.use("ben");
  assert.deepEqual(d.get().saved, {});
  await d.use("ada");
  assert.deepEqual(Object.keys(d.get().saved), ["m1"]);
});

test("a saved file takes the teacher's new title, and stays the same file", async () => {
  const p = phone();
  const d = await p.open();
  await d.download(NOTES);
  d.learn([{ ...NOTES, title: "Week 1", filename: "other.pdf" }, SLIDES]);
  assert.deepEqual([d.get().saved.m1.material.title, d.get().saved.m1.material.filename], ["Week 1", "Notes.pdf"]);
  assert.equal(d.get().saved.m2, undefined);
  await tick();
  assert.equal((await p.open()).get().saved.m1.material.title, "Week 1");
});

test("file names are safe on any phone", () => {
  const name = (filename, extension = "pdf") => fileNameOf({ filename, extension });
  assert.equal(name("Leçon 1.pdf"), "Leçon 1.pdf");
  assert.equal(name("../../etc/passwd.pdf"), "_.._etc_passwd.pdf");
  assert.equal(name("50% #1: a/b?.pdf"), "50_ _1_ a_b_.pdf");
  assert.equal(name("...pdf"), "document.pdf");
  assert.equal(name(undefined, "../x"), "document.x");
  assert.equal([...name("é".repeat(300) + ".pdf")].length, 84);
});

test("lists", () => {
  assert.deepEqual(allMaterials([{ data: [NOTES] }, { data: [NOTES, SLIDES, null] }, {}]).map((m) => m.id), ["m1", "m2"]);
  assert.equal(nextPage({ meta: { pagination: { current_page: 1, last_page: 3 } } }), 2);
  assert.equal(nextPage({ meta: { pagination: { current_page: 3, last_page: 3 } } }), undefined);
  assert.equal(totalSize([NOTES, SLIDES, {}]), 150);
  assert.deepEqual(savedList({ m1: { material: NOTES, savedAt: 1 }, m2: { material: SLIDES, savedAt: 2 } }).map((m) => m.id), ["m2", "m1"]);
});
