// Descriptions written in the admin app's rich text editor (TipTap) arrive as
// HTML: "<p>Bring your <strong>ID card</strong>.</p><ul><li>…</li></ul>".
// parseRichText turns that into blocks the app draws with its own Text
// (components/ui/RichContent.jsx); richTextToPlain gives the words alone, for
// previews cut to a few lines. Plain text (no tags) passes through as
// paragraphs. Pure functions, no React Native imports.

const ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  bull: "•",
  copy: "©",
  reg: "®",
  trade: "™",
  euro: "€",
  pound: "£",
  laquo: "«",
  raquo: "»",
};

/** "&amp;", "&#39;", "&#x2019;" -> the characters they stand for. */
export function decodeEntities(text) {
  return String(text ?? "").replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, code) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

const looksLikeHtml = (s) => /<\/?[a-z][a-z0-9]*(\s[^<>]*)?\/?>/i.test(s);

const MARK_TAGS = {
  strong: "bold",
  b: "bold",
  em: "italic",
  i: "italic",
  u: "underline",
  s: "strike",
  strike: "strike",
  del: "strike",
  code: "code",
  mark: "highlight",
};
const BLOCK_TAGS = new Set(["p", "div", "section", "article", "header", "footer", "h1", "h2", "h3", "h4", "h5", "h6"]);
// Contents never shown.
const SKIP_TAGS = new Set(["script", "style", "head", "title", "noscript", "template", "iframe", "object", "svg"]);

/** Only links a student can safely open: web pages, email, phone. */
export function safeHref(href) {
  const s = decodeEntities(href).trim();
  return /^(https?:\/\/|mailto:|tel:)/i.test(s) && !/\s/.test(s) ? s : null;
}

const attr = (attrs, name) => {
  const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i").exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3] ?? "") : null;
};

const alignOf = (attrs) => {
  const m = /text-align\s*:\s*(left|right|center|justify)/i.exec(attr(attrs, "style") ?? "");
  return m && m[1].toLowerCase() !== "left" ? m[1].toLowerCase() : null;
};

/**
 * @typedef {{ text: string, bold?: true, italic?: true, underline?: true, strike?: true,
 *   code?: true, highlight?: true, href?: string }} Run
 * @typedef {(
 *   { type: "paragraph", runs: Run[], quote?: true, align?: string } |
 *   { type: "heading", level: number, runs: Run[], quote?: true, align?: string } |
 *   { type: "item", ordered: boolean, index: number, depth: number, runs: Run[], quote?: true } |
 *   { type: "code", text: string } |
 *   { type: "rule" } |
 *   { type: "image", src: string, alt: string, ratio: number | null }
 * )} Block
 */

/** Rich text (HTML from the editor, or plain text) -> Block[]. Never throws. */
export function parseRichText(input) {
  const source = typeof input === "string" ? input : input == null ? "" : String(input);
  if (!source.trim()) return [];
  if (!looksLikeHtml(source)) return plainBlocks(source);

  const blocks = [];
  const marks = []; // [{ tag, mark?: string, href?: string }]
  const lists = []; // [{ ordered, count }]
  let current = null; // the block being filled
  let quote = 0;
  let pre = null; // code text while inside <pre>
  let skip = 0;

  const start = (block) => {
    flush();
    current = { ...block, runs: [] };
    if (quote) current.quote = true;
  };
  const flush = () => {
    if (!current) return;
    const runs = tidyRuns(current.runs);
    if (runs.length) blocks.push({ ...current, runs });
    current = null;
  };
  const activeMarks = () => {
    const out = {};
    for (const m of marks) {
      if (m.mark) out[m.mark] = true;
      if (m.href) out.href = m.href;
    }
    return out;
  };
  const addText = (text) => {
    if (!text) return;
    if (!current) {
      if (!text.trim()) return;
      if (lists.length) {
        const list = lists[lists.length - 1];
        start({ type: "item", ordered: list.ordered, index: Math.max(1, list.count), depth: lists.length - 1 });
      } else start({ type: "paragraph" });
    }
    current.runs.push({ text, ...activeMarks() });
  };

  const TOKEN = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s[^<>]*?)?)(\/?)>|([^<]+|<)/g;
  let m;
  while ((m = TOKEN.exec(source))) {
    const [whole, closing, rawTag, attrs = "", selfClosing, text] = m;
    if (whole.startsWith("<!--")) continue;
    if (text !== undefined) {
      if (skip) continue;
      const decoded = decodeEntities(text);
      if (pre !== null) pre += decoded;
      else addText(decoded.replace(/\s+/g, " "));
      continue;
    }
    const tag = rawTag.toLowerCase();
    if (SKIP_TAGS.has(tag)) {
      if (!selfClosing) skip += closing ? -1 : 1;
      skip = Math.max(0, skip);
      continue;
    }
    if (skip) continue;

    if (pre !== null && !(closing && tag === "pre")) {
      if (tag === "br") pre += "\n";
      continue;
    }

    if (tag === "br") {
      if (current) current.runs.push({ text: "\n", ...activeMarks() });
      continue;
    }
    if (tag === "hr") {
      flush();
      blocks.push({ type: "rule" });
      continue;
    }
    if (tag === "img") {
      const src = safeHref(attr(attrs, "src") ?? "");
      if (src && /^https?:/i.test(src)) {
        flush();
        const w = Number(attr(attrs, "width"));
        const h = Number(attr(attrs, "height"));
        blocks.push({ type: "image", src, alt: decodeEntities(attr(attrs, "alt") ?? ""), ratio: w > 0 && h > 0 ? w / h : null });
      }
      continue;
    }
    if (tag === "pre") {
      if (closing) {
        const code = (pre ?? "").replace(/^\n+|\s+$/g, "");
        if (code) blocks.push({ type: "code", text: code });
        pre = null;
      } else {
        flush();
        pre = "";
      }
      continue;
    }
    if (tag === "ul" || tag === "ol") {
      flush();
      if (closing) lists.pop();
      else {
        const startAt = Number(attr(attrs, "start"));
        lists.push({ ordered: tag === "ol", count: Number.isFinite(startAt) && startAt > 0 ? startAt - 1 : 0 });
      }
      continue;
    }
    if (tag === "li") {
      if (closing) flush();
      else {
        const list = lists[lists.length - 1] ?? { ordered: false, count: 0 };
        list.count += 1;
        start({ type: "item", ordered: list.ordered, index: list.count, depth: Math.max(0, lists.length - 1) });
      }
      continue;
    }
    if (tag === "blockquote") {
      flush();
      quote = Math.max(0, quote + (closing ? -1 : 1));
      continue;
    }
    if (BLOCK_TAGS.has(tag)) {
      // A paragraph inside a list item continues the item on a new line.
      if (current?.type === "item") {
        if (!closing && current.runs.some((r) => r.text.trim())) current.runs.push({ text: "\n" });
        continue;
      }
      if (closing) {
        flush();
        continue;
      }
      const heading = /^h([1-6])$/.exec(tag);
      const align = alignOf(attrs);
      start(heading ? { type: "heading", level: Number(heading[1]) } : { type: "paragraph" });
      if (align) current.align = align;
      continue;
    }
    const mark = MARK_TAGS[tag];
    if (mark || tag === "a") {
      if (closing) {
        const at = marks.map((x) => x.tag).lastIndexOf(tag);
        if (at >= 0) marks.splice(at, 1);
      } else if (!selfClosing) {
        marks.push(tag === "a" ? { tag, href: safeHref(attr(attrs, "href") ?? "") } : { tag, mark });
      }
    }
    // Any other tag (span, font, sup...) keeps its text and drops its look.
  }
  if (pre) {
    const code = pre.replace(/^\n+|\s+$/g, "");
    if (code) blocks.push({ type: "code", text: code });
  }
  flush();
  return blocks;
}

/** Plain text -> paragraphs split on blank lines, single line breaks kept. */
function plainBlocks(text) {
  return decodeEntities(text)
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => ({ type: "paragraph", runs: [{ text: p }] }));
}

const sameMarks = (a, b) =>
  a.bold === b.bold &&
  a.italic === b.italic &&
  a.underline === b.underline &&
  a.strike === b.strike &&
  a.code === b.code &&
  a.highlight === b.highlight &&
  a.href === b.href;

/** Merges neighbouring runs that look the same, and trims spaces at line ends. */
function tidyRuns(runs) {
  const merged = [];
  for (const run of runs) {
    const last = merged[merged.length - 1];
    if (last && sameMarks(last, run)) last.text += run.text;
    else merged.push({ ...run });
  }
  // No space at the start or end of a line.
  for (let i = 0; i < merged.length; i++) {
    const prev = i > 0 ? merged[i - 1].text : "\n";
    if (prev.endsWith("\n") || prev.endsWith(" ")) merged[i].text = merged[i].text.replace(/^ +/, "");
    merged[i].text = merged[i].text.replace(/ +\n/g, "\n").replace(/\n +/g, "\n");
  }
  while (merged.length && !merged[merged.length - 1].text.replace(/\s+$/, "")) merged.pop();
  if (merged.length) merged[merged.length - 1].text = merged[merged.length - 1].text.replace(/\s+$/, "");
  while (merged.length && !merged[0].text.replace(/^\s+/, "")) merged.shift();
  if (merged.length) merged[0].text = merged[0].text.replace(/^\s+/, "");
  return merged.filter((r) => r.text);
}

const runsText = (runs) => runs.map((r) => r.text).join("");

/**
 * Rich text -> plain words: one line per paragraph, "• " or "1. " before list
 * items. For previews (numberOfLines) and anywhere formatting can't show.
 */
export function richTextToPlain(input) {
  return parseRichText(input)
    .map((b) => {
      if (b.type === "item") return `${"  ".repeat(b.depth)}${b.ordered ? `${b.index}.` : "•"} ${runsText(b.runs)}`;
      if (b.type === "code") return b.text;
      if (b.type === "rule" || b.type === "image") return "";
      return runsText(b.runs);
    })
    .filter(Boolean)
    .join("\n")
    .trim();
}

/** The value itself when it has any words in it, else "" (an empty editor saves "<p></p>"). */
export const richTextOrEmpty = (input) => (richTextToPlain(input) ? String(input) : "");
