import assert from "node:assert/strict";
import { relative } from "node:path";
import { test } from "node:test";
import { check } from "../checks/links.ts";
import { assertMismatch, type Change, change, inFolder } from "./helpers.ts";

const PAGE = `\
<!doctype html>
<html>
<head><title>Two Packets</title><link rel="stylesheet" href="style.css"></head>
<body>
<main>
  <nav aria-labelledby="toc-name">
    <h2 id="toc-name">Contents</h2>
    <ol>
      <li><a href="#name-scope">1. Scope</a></li>
      <li><a href="#name-more">10. More</a></li>
    </ol>
    <a class="to-contents" href="#toc-name">Contents</a>
  </nav>
  <section id="section-1">
    <h2 id="scope"><a id="name-scope" href="#section-1">1. Scope</a></h2>
    <p id="section-1-1"><a href="#scope">Section 1</a>, <a href="#fig-box">Figure 1</a>, [<a href="#SRT">SRT</a>]</p>
    <p id="section-1-2"><a class="rule" id="FMT-01" href="#FMT-01">FMT-01</a></p>
    <p id="section-1-3">rule <a class="rule" href="#FMT-01">FMT-01</a></p>
    <figure id="figure-1">
      <svg aria-labelledby="box" aria-describedby="section-1-1"><title id="box">Figure 1: A box</title></svg>
      <figcaption id="fig-box"><a href="#figure-1">Figure 1</a>: A box</figcaption>
    </figure>
  </section>
  <section id="section-10">
    <h2 id="more"><a id="name-more" href="#section-10">10. More</a></h2>
    <dl><dt id="SRT">[SRT]</dt><dd><a href="https://example.org/">https://example.org/</a></dd></dl>
  </section>
</main>
<footer><a href="other/">Other page</a></footer>
</body>
</html>
`;
const OTHER = `\
<!doctype html>
<html>
<body>
<main>
  <nav aria-labelledby="toc-name"><h2 id="toc-name">Contents</h2></nav>
  <p id="top"><a href="../index.html#scope">Section 1</a> of <a href="../">the standard</a></p>
  <p id="rule"><a href="../#FMT-01">FMT-01</a> in <a href="rules.json">rules.json</a></p>
  <p id="commit"><a href="https://example.org/tree/0123456789012345678901234567890123456789">0123456789</a></p>
  <p id="lines">
    <a href="https://github.com/a/b/blob/0123456789012345678901234567890123456789/src/net/one.c#L8">net/one.c:8</a>,
    <a href="https://github.com/a/b/blob/0123456789012345678901234567890123456789/src/net/one.c#L10-L12">10-12</a>,
    <a href="https://github.com/a/b/blob/0123456789012345678901234567890123456789/src/a%23b%20c.c#L7">a#b c.c:7</a>
    in <a href="data/list.json">list.json</a>
  </p>
</main>
</body>
</html>
`;
const RULES = [{ id: "FMT-01" }];
const DESCRIPTIONS = { "fig-box": "section-1-1" };
const FILES = {
  "index.html": PAGE,
  "other/index.html": OTHER,
  "other/rules.json": "",
  "other/data/list.json": "",
  "style.css": "",
  "../outside.txt": "",
};
const KEPT_IDS = PAGE.match(/(?<= id=").+?(?=")/g) ?? [];

function checkLinks({ page = PAGE, other = OTHER, rules = RULES } = {}): number {
  const files = { ...FILES, "index.html": page, "other/index.html": other };
  return inFolder(files, (folder) => check(folder, rules, KEPT_IDS, DESCRIPTIONS));
}

const CHANGES: Change[] = [
  ["link without ID", ['href="#scope"', 'href="#range"']],
  ["paragraph without ID", ["</figure>", "</figure><p>More</p>"]],
  ["renamed ID", ['id="section-1-3"', 'id="section-1-4"']],
  ["swapped IDs", ['"section-1-2"', '"old"'], ['"section-1-3"', '"section-1-2"'], ['"old"', '"section-1-3"']],
  ["ID that is not in the list", ["<main>", '<main id="top">']],
  ["link to another section", ['href="#scope">Section 1<', 'href="#more">Section 1<']],
  ["heading that links to another section", ['href="#section-1">', 'href="#section-10">']],
  ["link to another figure", ['href="#fig-box">Figure 1<', 'href="#scope">Figure 1<']],
  ["link to another reference", ['href="#SRT"', 'href="#scope"']],
  ["link to another rule", ['rule <a class="rule" href="#FMT-01"', 'rule <a class="rule" href="#scope"']],
  ["link to another address", ['href="https://example.org/"', 'href="https://example.org/other"']],
  ["link without file", ['href="other/"', 'href="missing/"']],
  ["link into a file without IDs", ['href="other/"', 'href="style.css#top"']],
  ["link out of the folder", ['href="other/"', 'href="../outside.txt"']],
  ["label without ID", ['aria-labelledby="toc-name"', 'aria-labelledby="name"']],
  [
    "heading that the contents do not list",
    ["</main>", '<section><h2 id="end"><a id="name-end" href="#end">2. End</a></h2></section></main>'],
  ],
  ["contents with another title", [">1. Scope</a></li>", ">1. Range</a></li>"]],
  ["drawing with another title", [">Figure 1: A box</title>", ">Figure 1: A line</title>"]],
  ["drawing with another description", ['describedby="section-1-1"', 'describedby="section-1-2"']],
  ["drawing with another name", ['svg aria-labelledby="box"', 'svg aria-labelledby="section-1-1"']],
];
const OTHER_CHANGES: Change[] = [
  ["ID used twice", ["<main>", '<main id="top">']],
  ["link without ID on the other page", ["#scope", "#range"]],
  ["link to another section of the first page", ["index.html#scope", "index.html#more"]],
  ["link to another rule of the first page", ["../#FMT-01", "../#more"]],
  ["link to another file", ['href="rules.json"', 'href="index.html"']],
  ["link to another commit", [">0123456789<", ">1123456789<"]],
  ["link with a short commit", [">0123456789<", ">012345678<"]],
  ["link with a commit that is too short", ['6789"', '678"']],
  ["link to another part of a repository", ["/tree/", "/blob/"]],
  ["link with words of its own to another site", ['../">the standard', 'https://example.org/">the standard']],
  ["contents of the other page", ["</nav>", '<ol><li><a href="#top">Top</a></li></ol></nav>']],
  ["link to another line", ['#L8"', '#L9"']],
  ["link to other lines", [">10-12<", ">10-13<"]],
  ["link to lines of another file", [">net/one.c:8<", ">net/two.c:8<"]],
  ["link to lines of a file with the same name", [">net/one.c:8<", ">et/one.c:8<"]],
  ["link to lines of another file without its name", ["one.c#L10-L12", "two.c#L10-L12"]],
  [
    "link to lines of another repository without the name of the file",
    [
      "a/b/blob/0123456789012345678901234567890123456789/src/net/one.c#L10",
      "a/c/blob/0123456789012345678901234567890123456789/src/net/one.c#L10",
    ],
  ],
  ["link with a # in the path", ["a%23b", "a#b"]],
  [
    "link to lines of a branch",
    ["blob/0123456789012345678901234567890123456789/src/net/one.c#L", "blob/main/src/net/one.c#L"],
  ],
  ["link to lines on another site", ["https://github.com/a/b/blob", "https://example.org/a/b/blob"]],
  ["link to another file with its name", [">list.json<", ">rules.json<"]],
];

test("good links", () => {
  assert.equal(checkLinks(), 18);
});

for (const [name, ...pairs] of CHANGES) {
  test(name, () => assertMismatch(() => checkLinks({ page: change(PAGE, ...pairs) })));
}

for (const [name, ...pairs] of OTHER_CHANGES) {
  test(name, () => assertMismatch(() => checkLinks({ other: change(OTHER, ...pairs) })));
}

test("link to a pinned submodule", () => {
  const tree = "https://github.com/a/b/tree/0123456789012345678901234567890123456789";
  const pinned = (label: string, target = tree) =>
    change(OTHER, ["</main>", `<p id="pin"><a href="${target}">${label}</a></p></main>`]);
  checkLinks({ other: pinned("srt @ 3333333333") });
  assertMismatch(() => checkLinks({ other: pinned("srt @ 333333333") }));
  assertMismatch(() => checkLinks({ other: pinned("srt 3333333333") }));
  assertMismatch(() => checkLinks({ other: pinned("srt @ 3333333333", `${tree}/srt`) }));
  assertMismatch(() => checkLinks({ other: pinned("srt @ 3333333333", tree.replace("/tree/", "/commit/")) }));
});

test("contents without and with a rule", () => {
  const rule = '<section id="more"><h2 id="FMT-01"><a id="name-rule" href="#more">FMT-01</a></h2></section>';
  const other = change(OTHER, ["</main>", `${rule}</main>`]);
  assert.equal(checkLinks({ other }), 19);
  const listed = change(other, ["</nav>", '<ol><li><a href="#name-rule">FMT-01</a></li></ol></nav>']);
  assertMismatch(() => checkLinks({ other: listed }), /^contents/);
});

test("contents in another order", () => {
  const [first = "", second = ""] = PAGE.split("\n").filter((line) => line.includes("<li>"));
  const page = change(PAGE, [`${first}\n${second}`, `${second}\n${first}`]);
  assertMismatch(() => checkLinks({ page }));
});

test("path from the working directory", () => {
  inFolder(FILES, (folder) => check(relative(process.cwd(), folder), RULES, KEPT_IDS, DESCRIPTIONS));
});

test("no page", () => {
  assertMismatch(() =>
    inFolder({ "other.html": OTHER.replaceAll(/<a.*a>/g, "") }, (folder) => check(folder, [], [], {})),
  );
});

test("encoded ID", () => {
  checkLinks({ page: change(PAGE, ['href="#fig-box"', 'href="#fig%2Dbox"']) });
});

test("link from the root", () => {
  checkLinks({ other: change(OTHER, ["../index.html", "/index.html"]) });
});

test("rule that is not on the page", () => {
  assertMismatch(() => checkLinks({ rules: [...RULES, { id: "FMT-02" }] }));
});

test("rule that is not in the registry", () => {
  assertMismatch(() => checkLinks({ rules: [] }));
});
