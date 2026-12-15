// The rich text editor's HTML (TipTap) -> blocks and plain text. Run with
// npm run test:rich-text.
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseRichText as p, richTextToPlain as plain, safeHref } from "./richText.mjs";

const j = (x) => JSON.stringify(x);

test("rich text parses into blocks and plain text", () => {
  let b;

  assert.equal(plain("<p> sakldjalksdjlaksjd </p>"), "sakldjalksdjlaksjd");
  assert.equal(plain("<p></p>"), "");
  assert.equal(plain(""), "");
  assert.equal(plain(null), "");
  assert.equal(plain("Plain text\nsecond line\n\nNew paragraph"), "Plain text\nsecond line\nNew paragraph");
  assert.equal(plain("Tom &amp; Jerry&#39;s &nbsp;show&#x2019;s"), "Tom & Jerry's  show’s");

  b = p('<p>Bring your <strong>ID card</strong> and <em>a pen</em>.</p><p style="text-align: center">Centred</p>');
  assert.equal(b.length, 2);
  assert.equal(j(b[0].runs), j([{ text: "Bring your " }, { text: "ID card", bold: true }, { text: " and " }, { text: "a pen", italic: true }, { text: "." }]));
  assert.equal(b[1].align, "center");

  b = p("<h2>Rules</h2><ul><li><p>No phones</p></li><li><p>Be on time</p><ul><li><p>Doors close at 9</p></li></ul></li></ul><ol start=\"3\"><li>Third</li><li>Fourth</li></ol>");
  assert.equal(b[0].type, "heading"); assert.equal(b[0].level, 2);
  assert.equal(j(b.slice(1).map((x) => [x.type, x.ordered, x.index, x.depth, x.runs[0].text])), j([["item", false, 1, 0, "No phones"], ["item", false, 2, 0, "Be on time"], ["item", false, 1, 1, "Doors close at 9"], ["item", true, 3, 0, "Third"], ["item", true, 4, 0, "Fourth"]]));
  assert.equal(plain("<ul><li><p>A</p></li><li><p>B</p></li></ul><ol><li>One</li></ol>"), "• A\n• B\n1. One");

  b = p('<p>See <a href="https://school.example/rules">the rules</a> or <a href="javascript:alert(1)">this</a>.</p>');
  assert.equal(b[0].runs[1].href, "https://school.example/rules");
  assert.equal(j(b[0].runs.slice(2)), j([{ text: " or this." }]));
  assert.equal(safeHref("javascript:alert(1)"), null);
  assert.equal(safeHref("mailto:a@b.c"), "mailto:a@b.c");

  b = p("<p>Line one<br>Line two<br/>three</p>");
  assert.equal(b[0].runs[0].text, "Line one\nLine two\nthree");

  b = p("<blockquote><p>Quoted</p></blockquote><hr><pre><code>x = 1\n  y = 2</code></pre><p><u>u</u><s>s</s><code>c</code></p>");
  assert.equal(b[0].quote, true); assert.equal(b[1].type, "rule"); assert.equal(b[2].type, "code"); assert.equal(b[2].text, "x = 1\n  y = 2");
  assert.equal(j(b[3].runs), j([{ text: "u", underline: true }, { text: "s", strike: true }, { text: "c", code: true }]));

  b = p('<p>Hi</p><img src="https://cdn.x/a.png" width="800" height="400" alt="Map"><img src="javascript:x">');
  assert.equal(b[1].type, "image"); assert.equal(b[1].ratio, 2); assert.equal(b.length, 2);

  assert.equal(plain("<script>alert(1)</script><style>p{}</style><p>Safe</p>"), "Safe");
  assert.equal(plain('<p><span style="color: rgb(255,0,0)">Red</span> text</p>'), "Red text");
  assert.equal(plain("<p>a < b and c > d</p>"), "a < b and c > d");
  assert.equal(plain("<div>Unclosed <strong>bold"), "Unclosed bold");
  assert.equal(plain("<p>  lots   of\n  space  </p>"), "lots of space");
  assert.equal(plain("Use x<y in maths"), "Use x<y in maths");
});
