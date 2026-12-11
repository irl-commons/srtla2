import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compare } from "../checks/drawings.ts";
import { draw } from "../web/diagram.ts";
import { files } from "../web/site.ts";
import { all, attribute, get, parse, walk } from "../web/xml.ts";
import { assertMismatch, type Change, change } from "./helpers.ts";

const ART = `
   0 1 2
  +------+   REG1   +--------+
  | A<&  |--------->| B      |
  +--+---+          +---+----+
     |    ^             |
     |    |             v
     +----+----
                 <--->  lost
`.slice(1, -1);
const SVG = `\
<svg viewBox="7 22 218 131" width="13.625em" height="8.1875em" role="img" aria-labelledby="name" aria-describedby="p">
  <title id="name">A &amp; B</title>
  <path fill="none" stroke="currentColor" d="M8 48V80M32 80V128M64 48V80M72 96V128M152 48V80M184 80V112M224 48V80M8 48H64M152 48H224M72 64H144M8 80H64M152 80H224M32 128H104M128 144H160"/>
  <path fill="currentColor" d="M184 128L189.6 116L178.4 116ZM168 144L156 138.4L156 149.6ZM152 64L140 58.4L140 69.6ZM120 144L132 149.6L132 138.4ZM72 80L66.4 92L77.6 92Z"/>
  <g fill="currentColor" font-family="monospace" font-size="13" text-anchor="middle">
    <text x="32" y="36" textLength="40">0 1 2</text>
    <text x="108" y="52">REG1</text>
    <text x="32" y="68">A&lt;&amp;</text>
    <text x="168" y="68">B</text>
    <text x="196" y="148">lost</text>
  </g>
</svg>`;

test("drawing of art", () => {
  assert.equal(draw(ART, "A & B", "name", "p").join("\n"), SVG);
});

// An upright line meets flat lines above and below.
const DESCRIBED_ART = `
---
 |
---
`.slice(1, -1);
const DESCRIBED_SVG = `\
<svg viewBox="7 31 18 34" width="1.125em" height="2.125em" role="img" aria-labelledby="name" aria-describedby="p">
  <title id="name">Lines</title>
  <desc id="p">A to B: &lt;more&gt;.</desc>
  <path fill="none" stroke="currentColor" d="M16 40V56M8 32H24M8 64H24"/>
  <g fill="currentColor" font-family="monospace" font-size="13" text-anchor="middle">
  </g>
</svg>`;

test("drawing with a description of its own", () => {
  assert.equal(draw(DESCRIBED_ART, "Lines", "name", "p", "A to B: <more>.").join("\n"), DESCRIBED_SVG);
});

test("corner with one line only", () => {
  assert.throws(() => draw("+--+\n|\n+--+", "A box", "name", "p"), /a \+ with one line only: \+--\+/);
});

const DRAFT = readFileSync(new URL("../draft-pjeweb-srtla2.xml", import.meta.url), "utf8");
const PAGE = files(DRAFT)["index.html"] ?? "";
// SHA-256 hash of each drawing, without indentation. Look at a changed drawing before you update its hash.
const SEEN = [
  "54c227c7fc3fa54456926c94b2a118375a26522cb92444a3876f46019471d76c",
  "48365a6132f03131c785885f74885f066b922ad43d7c42f449e03c532ecae8b5",
  "f3f12ea9dc78751da200a12bbf089246b4aeb973f938f290e33e8c589f40cdb7",
  "55e023edd59a15b379c1579b1c44f5e48cf8e08fe1a533d7497cbf3a80a2a58c",
  "c08f47d7d2d438389ce3b8aa5fc9638e9478ce59343fc811e4776d2aab028240",
  "41ae8b0f93d5a2decb44ecac1028c06a65be6d63d67953b07660365583d5d6df",
  "96c1b7bd708d96a4900ced7bf4b9733cd67d3963bd36b8896521e1e5a7d4d737",
  "76f46cc71fcdb7c7be96b5d80ebb8d9b7b31d64c27e9049e8637f30b77e6c552",
  "23d6c8a6fc3abb59e906c6d8038021a42bad2e210aca95b8413ad0051d0bdfce",
  "e90e1670d18358ecedd6ac29d4e45f94cad8d31ad9ab5ba0465d6fb38bb728d9",
];
// Labels, lines and arrowheads, counted by hand in the text art. The digits of a scale are one label, its tens are four.
const COUNTS = [
  [11, 21, 10],
  [12, 11, 0],
  [12, 11, 0],
  [4, 4, 0],
  [12, 10, 0],
  [23, 15, 0],
  [11, 10, 8],
  [6, 6, 4],
  [12, 23, 5],
  [13, 24, 6],
];

function figure(number: number): string {
  return new RegExp(`<figure id="figure-${number}".*?</figure>`, "s").exec(PAGE)?.[0] ?? "";
}

test("drawings that were looked at", () => {
  const drawings = PAGE.match(/<svg .*?<\/svg>/gs) ?? [];
  assert.deepEqual(
    drawings.map((drawing) => hash("sha256", drawing.replace(/^ +/gm, ""))),
    SEEN,
  );
});

for (const [index, [labels, lines, heads]] of COUNTS.entries()) {
  const number = index + 1;
  test(`parts of Figure ${number}`, () => {
    const svg = get(parse(figure(number), "text/html"), "svg");
    const parts = all(svg, "path").map((path) => attribute(path, "d").split("M").slice(1).length);
    assert.deepEqual(parts, heads ? [lines, heads] : [lines]);
    const start = number === 10 ? ["svg", "title", "desc"] : ["svg", "title"];
    const expected = [...start, ...parts.map(() => "path"), "g", ...Array(labels).fill("text")];
    const names = [...walk(svg)].map((element) => element.localName);
    assert.deepEqual(names, expected);
  });
}

// The middle of the first sign is at 8, 32. A column is 8 wide and a row 16 high. Counted from 0, the arrow is in column
// 18, from the upper edge of row 4 to the lower edge of row 6.
test("arrow in Figure 10 from Pending to Active", () => {
  assert.match(figure(10), /M152 88V136/);
});

const FIGURE = figure(10);
const TEXT = readFileSync(new URL("../site/index.html.md", import.meta.url), "utf8");
const [, FIGURE_ART = ""] = /```text\n([^`]*)\n```\n\nFigure 10:/.exec(TEXT) ?? [];

function compareFigure(source: string): void {
  compare(get(parse(source, "text/html"), "svg"), FIGURE_ART.split("\n"));
}

// What the description says is compared with the drawing. Other changes of a drawing are in markdown.test.ts.
const CHANGES: Change[] = [
  ["changed label in the description", ["Active to Empty: last link out", "Active to Empty: last link lost"]],
  ["changed state in the description", ["Empty to Removed", "Empty to Gone"]],
  ["missing arrow in the description", [" Empty to Active: REG2.", ""]],
  ["added sentence in the description", [">To Pending", ">The states of a group. To Pending"]],
];

test("drawing with a description", () => compareFigure(FIGURE));

for (const [name, ...pairs] of CHANGES) {
  test(name, () => assertMismatch(() => compareFigure(change(FIGURE, ...pairs))));
}
