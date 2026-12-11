import assert from "node:assert/strict";
import { test } from "node:test";
import * as blocks from "../checks/blocks.ts";
import { compare, compareLinks } from "../checks/markdown.ts";
import { assertMismatch, type Change, change } from "./helpers.ts";

const PAGE = `\
<!doctype html>
<html>
<head><title>Two Packets</title></head>
<body>
<a class="skip" href="#section-1">Skip</a>
<main>
  <header><h1>Two Packets</h1><dl><dt>Author</dt><dd>A. Writer</dd></dl></header>
  <nav>
    <h2>Contents</h2>
    <ol><li><a href="#name-introduction">1. Introduction</a><ol><li><a href="#scope">1.1. Scope</a></li></ol></li></ol>
    <a class="to-contents" href="#toc">Contents</a>
  </nav>
  <section>
    <h2>1. Introduction</h2>
    <p>A sender <strong>MUST</strong> send <code>0x9200</code>, see <a href="#SRT">SRT</a>.</p>
    <ol><li>First packet</li><li>Second packet</li></ol>
    <ul><li>One point</li></ul>
    <figure>
      <svg viewBox="7 31 114 34" width="7.125em" height="2.125em" role="img" aria-labelledby="t" aria-describedby="d">
        <title id="t">Figure 1: A box</title>
        <path fill="none" stroke="currentColor" d="M8 32V64M72 32V64M8 32H72M80 48H112M8 64H72"/>
        <path fill="currentColor" d="M120 48L108 42.4L108 53.6Z"/>
        <g fill="currentColor" font-family="monospace" font-size="13" text-anchor="middle">
          <text x="36" y="52">REG1</text>
        </g>
      </svg>
      <figcaption>Figure 1: A box</figcaption>
    </figure>
    <div><table>
      <caption>Table 1: Lengths</caption>
      <thead><tr><th>Type</th><th>Length</th></tr></thead>
      <tbody><tr><th>REG1</th><td>258</td></tr></tbody>
    </table></div>
    <dl><dt>[SRT]</dt><dd>Author, "<cite>SRT</cite>", &lt;<a href="https://example.org/srt">https://example.org/srt</a>&gt;.</dd></dl>
  </section>
</main>
<footer>Other formats</footer>
</body>
</html>
`;
const MARKDOWN = `\
# Two Packets

- **Author** A. Writer

## 1. Introduction

A sender MUST send \`0x9200\`, see SRT.

1. First packet
2. Second packet

- One point

\`\`\`text
+-------+
| REG1  |---->
+-------+
\`\`\`

Figure 1: A box

| Type | Length |
| --- | --- |
| REG1 | 258 |

Table 1: Lengths

- [SRT] Author, "*SRT*", <https://example.org/srt>.
`;

function compareSources(page: string, markdown: string): void {
  compare(blocks.page(page), blocks.markdown(markdown));
}

const MARKDOWN_CHANGES: Change[] = [
  ["changed word", ["MUST", "SHOULD"]],
  ["missing paragraph", ["A sender MUST send `0x9200`, see SRT.\n\n", ""]],
  ["paragraph that became an item", ["A sender", "- A sender"]],
  ["changed heading level", ["## 1.", "### 1."]],
  ["swapped steps", ["1. First packet\n2. Second packet", "1. Second packet\n2. First packet"]],
  ["another first number", ["1. First packet\n2. Second packet", "7. First packet\n8. Second packet"]],
  ["missing last block", ['- [SRT] Author, "*SRT*", <https://example.org/srt>.\n', ""]],
  ["added last block", ["/srt>.\n", "/srt>.\n\nMore"]],
  ["missing table row", ["| REG1 | 258 |\n", ""]],
  ["changed caption", ["Lengths", "Sizes"]],
  ["markup of HTML", ["- One point", "- One <b>point</b>"]],
  ["changed art", ["| REG1  |", "| REG2  |"]],
  ["changed reference", ["<https://example.org/srt>", "<https://example.org/other>"]],
];
const DRAWING_CHANGES: Change[] = [
  ["changed label in the drawing", ["REG1</text>", "REG2</text>"]],
  ["label with another look", ['<text x="36"', '<text opacity="0" x="36"']],
  ["label in another element", ["<text x", "<tspan x"], ["</text>", "</tspan>"]],
  ["second text in a label", ["REG1</text>", "REG1<tspan>, REG2</tspan></text>"]],
  ["label in another cell", ['<text x="36"', '<text x="44"']],
  ["label between two cells", ['<text x="36" y="52">', '<text x="39" y="59">']],
  ["stretched label", ['y="52">', 'y="52" textLength="8">']],
  ["two labels in one place", ["</text>", '</text><text x="36" y="52">REG2</text>']],
  ["missing line in the drawing", ["M72 32V64", ""]],
  ["line that is too short", ["M72 32V64", "M72 32V56"]],
  ["line that is too long", ["M72 32V64", "M72 24V72"]],
  ["line between two cells", ["M80 48H112", "M80 55H112"]],
  ["line that ends inside a cell", ["M80 48H112", "M80 48H115"]],
  ["line that runs backwards", ["M8 64H72", "M8 64H72M72 56H8"]],
  ["line without length", ["M8 64H72", "M8 64H8M16 64H72"]],
  ["slanted line", ["M8 32V64", "M8 32L72 64M8 32V64"]],
  ["arrowhead with another form", ["L108 53.6Z", "L108 90Z"]],
  ["moved arrowhead", ["M120 48L108 42.4L108 53.6Z", "M124 48L112 42.4L112 53.6Z"]],
  ["moved lines", ['<path fill="none"', '<path transform="translate(0 500)" fill="none"']],
  ["invisible lines", ['stroke="currentColor"', 'stroke="none"']],
  ["hidden drawing", ["<svg ", '<svg style="visibility: hidden" ']],
  ["drawing with another role", ['role="img"', 'role="none"']],
  ["drawing that is named by its description", ['aria-labelledby="t"', 'aria-labelledby="d"']],
  ["drawing that is cut off", ['viewBox="7 31 114 34" width="7.125em"', 'viewBox="7 31 58 34" width="3.625em"']],
  [
    "drawing that is cut off on the left",
    ['viewBox="7 31 114 34" width="7.125em"', 'viewBox="39 31 82 34" width="5.125em"'],
  ],
  ["drawing that is cut off at the top", ["7 31 114 34", "7 47 114 18"], ["2.125em", "1.125em"]],
  ["drawing that is cut off at the bottom", ["7 31 114 34", "7 31 114 18"], ["2.125em", "1.125em"]],
  ["drawing in another width", ['width="7.125em"', 'width="1em"']],
  ["drawing in another height", ['height="2.125em"', 'height="1em"']],
];
const PAGE_CHANGES: Change[] = [
  ["unknown part of the page", ["<footer>", "<p>More</p><footer>"]],
  ["term without a text", ["<dd>A. Writer</dd>", ""]],
  ["unknown element", ["<ul><li>One point</li></ul>", "<menu><li>One point</li></menu>"]],
  ["hidden item", ["<li>First", "<li hidden>First"]],
  ["item with a style", ["<li>First", '<li style="display: none">First']],
  ["item with a number", ["<li>First", '<li value="7">First']],
  ["hidden page", ["<html>", "<html hidden>"]],
  ["hidden body", ["<body>", "<body hidden>"]],
  ["hidden main part", ["<main>", "<main hidden>"]],
  ["word in a comment", ["A sender", "<!--A--> sender"]],
  ["word with the look of the skip link", ["<strong>MUST</strong>", '<a class="skip">MUST</a>']],
  ["word with the look of the link to the contents", ["<strong>MUST</strong>", '<a class="to-contents">MUST</a>']],
  ["word with the class of the skip link", ["<strong>MUST</strong>", '<strong class="skip">MUST</strong>']],
  ["paragraph with a role", ["<p>A sender", '<p role="none">A sender']],
  ["item in another language", ["<li>First", '<li lang="de">First']],
  ["page without skip link", ['<a class="skip" href="#section-1">Skip</a>', ""]],
];
const DATES = ["2026-12-4", "2026-11-04", "2026-12", "2026-12-32", "2026/12/04", "2026-12-04T12:00:00.000Z"];
const CONTENTS_CHANGES: Change[] = [
  ["no table of contents", ["nav>", "div>"]],
  ["two tables of contents", ["</nav>", "</nav><nav></nav>"]],
  ["paragraph in the contents", ["</nav>", "<p>More</p></nav>"]],
  ["words beside an entry", ["1.1. Scope</a>", "1.1. Scope</a><em>More</em>"]],
  ["entry without link", ['<a href="#scope">1.1. Scope</a>', "<em>1.1. Scope</em>"]],
];
const PLACES_WITHOUT_TEXT = ["</main>", "</section>", "<footer>", "<li>One", "<dt>[SRT]", "<thead>", "<td>258"];

test("same blocks", () => compareSources(PAGE, MARKDOWN));

const MARKDOWN_LINKS = "<https://example.org/srt> See SRT, [the standard](../) and <https://example.org/>";

function compareLinkSources(markdown: string): void {
  const links = '<a href="../">the standard</a> and <a href="https://example.org/">https://example.org/</a>';
  const page = change(PAGE, ["</main>", `<p>See <a href="#SRT">SRT</a>, ${links}</p></main>`]);
  compareLinks(blocks.pageLinks(page), blocks.markdownLinks(markdown));
}

test("same links", () => compareLinkSources(MARKDOWN_LINKS));

const LINK_CHANGES: Change[] = [
  ["link to another place", ["(../)", "(../../)"]],
  ["link without a target", ["[the standard](../)", "the standard"]],
  ["link with other words", ["[the standard]", "[a standard]"]],
  ["links in another order", ["[the standard](../)", "<https://example.org/>"]],
];

for (const [name, ...pairs] of LINK_CHANGES) {
  test(name, () => assertMismatch(() => compareLinkSources(change(MARKDOWN_LINKS, ...pairs)), /^link: /));
}

for (const [name, ...pairs] of MARKDOWN_CHANGES) {
  test(name, () => {
    assert.equal(MARKDOWN.split(pairs[0]?.[0] ?? "").length, 2);
    assertMismatch(() => compareSources(PAGE, change(MARKDOWN, ...pairs)));
  });
}

for (const [name, ...pairs] of [...DRAWING_CHANGES, ...PAGE_CHANGES]) {
  test(name, () => assertMismatch(() => compareSources(change(PAGE, ...pairs), MARKDOWN)));
}

for (const place of PLACES_WITHOUT_TEXT) {
  test(`text in front of ${place}`, () => {
    assertMismatch(() => compareSources(change(PAGE, [place, `More${place}`]), MARKDOWN));
  });
}

test("table of contents", () => {
  assert.deepEqual(blocks.contents(PAGE), [["Contents"], ["1.", "Introduction"], ["1.1.", "Scope"]]);
});

for (const [name, ...pairs] of CONTENTS_CHANGES) {
  test(name, () => assertMismatch(() => blocks.contents(change(PAGE, ...pairs))));
}

/** The page with a date in place of the author. */
function pageWithDate(machine: string, date = "4 December 2026"): string {
  return change(PAGE, ["A. Writer", `<time datetime="${machine}">${date}</time>`]);
}

test("date", () => {
  blocks.page(pageWithDate("2026-12-04"));
});

for (const machine of DATES) {
  test(`date as ${machine}`, () => assertMismatch(() => blocks.page(pageWithDate(machine)), /^date "4 December/));
}

test("date that is not in the calendar", () => {
  assertMismatch(() => blocks.page(pageWithDate("2026-02-29", "1 March 2026")), /^date "1 March 2026"/);
});

test("date without a form for machines", () => {
  blocks.page(change(PAGE, ["A. Writer", "<time>2026-12-04</time>"]));
  assertMismatch(() => blocks.page(change(PAGE, ["A. Writer", "<time>4 December 2026</time>"])), /^date "4 December/);
  assertMismatch(() => blocks.page(change(PAGE, ["A. Writer", "<time>2026-02-29</time>"])), /^date "2026-02-29"/);
});

test("added empty line in art", () => {
  const markdown = change(MARKDOWN, ["| REG1  |---->\n", "| REG1  |---->\n\n"]);
  assert.throws(() => compareSources(PAGE, markdown), /a \+ with one line only/);
});

test("changed table cell", () => {
  const message = "table row 2, column 2: page 258, Markdown 256";
  assert.throws(() => compareSources(PAGE, change(MARKDOWN, ["258", "256"])), { message });
});
