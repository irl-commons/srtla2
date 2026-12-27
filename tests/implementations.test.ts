import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { check } from "../checks/implementations.ts";
import { checkEvidence } from "../tools/evidence.ts";
import { type Implementations, verify } from "../tools/implementations.ts";
import { parseResults, readResults } from "../tools/results.ts";
import { loadImplementations } from "../web/implementations.ts";
import { implementationFiles } from "../web/site.ts";
import { all, type Element, get, parse, plain, text } from "../web/xml.ts";
import { assertMismatch, type Change, change, inFolder } from "./helpers.ts";
import { DATA, PAGE, RESULTS, RULES, SPEC } from "./programs.ts";

/** What a test changes in the data, and the message it expects. */
type DataChange = [message: RegExp, change: (data: Implementations) => void];

function first<Item>([item]: Item[]): Item {
  assert.ok(item);
  return item;
}

const program = ({ programs }: Implementations) => first(programs);
const difference = ({ differences }: Implementations) => first(differences);
const library = ({ libraries }: Implementations) => first(libraries);

const STATEMENT = { text: "8", lines: ["one.c:8"] };

const DATA_CHANGES: Record<string, DataChange> = {
  "page without a date": [/not a date/, (data) => Object.assign(data, { date: "soon" })],
  "program twice": [/twice: One/, (data) => data.programs.push({ ...program(data), id: "other" })],
  "two programs with one ID": [/twice: one/, (data) => data.programs.push({ ...program(data), name: "Other" })],
  "difference twice": [/twice: FMT-01/, (data) => data.differences.push({ ...difference(data) })],
  "library twice": [/twice: lib/, (data) => data.libraries.push({ ...library(data) })],
  "program without a name": [/without a name/, (data) => Object.assign(program(data), { name: "" })],
  "no repository": [/not a repository/, (data) => Object.assign(program(data), { repository: "example" })],
  "list of repositories": [
    /not a repository/,
    (data) => Object.assign(program(data), { repository: ["https://example.org/one"] }),
  ],
  "short commit": [/not a commit/, (data) => Object.assign(program(data), { commit: "0123456789" })],
  "short tested commit": [/not a commit/, (data) => Object.assign(program(data), { tested_commit: "0123456789" })],
  "date after the page": [/not a date/, (data) => Object.assign(program(data), { date: "2026-02-02" })],
  "date without a day": [/not a date/, (data) => Object.assign(program(data), { date: "2025-01" })],
  "program without lines": [/no evidence: One/, (data) => Object.assign(program(data), { lines: [] })],
  "file without a line": [/not a line of a file/, (data) => Object.assign(program(data), { lines: ["one.c"] })],
  "submodule with a short commit": [
    /not a line of a file/,
    (data) => Object.assign(program(data), { lines: ["srt@0123456789"] }),
  ],
  "submodule with a space in its path": [
    /not a line of a file/,
    (data) => Object.assign(program(data), { lines: [`deps/a b@${"3".repeat(40)}`] }),
  ],
  "unknown kind": [/unknown kind/, (data) => Object.assign(program(data), { kind: "other" })],
  "program without a role": [/not the roles/, (data) => Object.assign(program(data), { roles: [] })],
  "program with a role twice": [
    /not the roles/,
    (data) => Object.assign(program(data), { roles: ["receiver", "receiver"] }),
  ],
  "program with an unknown role": [
    /not the roles/,
    (data) => Object.assign(program(data), { roles: ["receiver", "extra"] }),
  ],
  "program without a license": [/no license/, (data) => Object.assign(program(data), { license: "" })],
  "separate program that is based on another one": [
    /based on no program/,
    (data) => Object.assign(program(data), { based_on: "Two" }),
  ],
  "same receiver as an unknown program": [
    /not a program with the same receiver: nine/,
    (data) => Object.assign(program(data), { same_receiver: "nine" }),
  ],
  "same receiver as itself": [
    /not a program with the same receiver: one/,
    (data) => Object.assign(program(data), { same_receiver: "one" }),
  ],
  "statement for another role": [
    /unknown field/,
    (data) => Object.assign(program(data), { sender: { first: STATEMENT } }),
  ],
  "unknown statement": [/unknown field/, (data) => Object.assign(program(data), { receiver: { other: STATEMENT } })],
  "statement without text": [
    /no text/,
    (data) => Object.assign(program(data), { receiver: { links: { ...STATEMENT, text: "" } } }),
  ],
  "statement without lines": [
    /no evidence: One \(C\), receiver links/,
    (data) => Object.assign(program(data), { receiver: { links: { ...STATEMENT, lines: [] } } }),
  ],
  "unknown rule": [/unknown rule/, (data) => Object.assign(difference(data), { rule: "FMT-09" })],
  "rule for the other role": [/a rule for another role/, (data) => Object.assign(difference(data), { rule: "FMT-02" })],
  "difference of an unknown program": [
    /unknown program or role/,
    (data) => Object.assign(difference(data), { program: "other" }),
  ],
  "difference in another role": [
    /unknown program or role/,
    (data) => Object.assign(difference(data), { role: "sender", rule: "FMT-02" }),
  ],
  "difference without text": [/no text/, (data) => Object.assign(difference(data), { text: "" })],
  "difference without lines": [/no evidence: FMT-01 of one/, (data) => Object.assign(difference(data), { lines: [] })],
  "library of an unknown program": [
    /unknown program or role: other/,
    (data) => Object.assign(first(data.uses), { program: "other" }),
  ],
  "library in another role": [
    /unknown program or role: one, sender/,
    (data) => Object.assign(first(data.uses), { role: "sender" }),
  ],
  "library in both roles of a receiver": [
    /unknown program or role: one, both/,
    (data) => Object.assign(first(data.uses), { role: "both" }),
  ],
  "use of no library": [/no library: one/, (data) => Object.assign(first(data.uses), { library: "" })],
  "library without lines": [/no evidence: one/, (data) => Object.assign(first(data.uses), { lines: [] })],
  "evidence of an unknown program": [
    /evidence of an unknown program: other/,
    (data) => Object.assign(data.evidence.lines, { speed: { other: ["one.c:1"] } }),
  ],
  "evidence without a program": [/no evidence: speed/, (data) => Object.assign(data.evidence.lines, { speed: {} })],
  "one of two programs without lines": [
    /no evidence: two, speed/,
    (data) => Object.assign(data.evidence.lines, { speed: { one: ["one.c:9"], two: [] } }),
  ],
  "unknown program in a mention": [
    /evidence of an unknown program: other/,
    (data) => Object.assign(data.evidence.mentions, { speed: ["other"] }),
  ],
  "part with mentions only": [
    /only mentions, and no evidence: other/,
    (data) => Object.assign(data.evidence.mentions, { other: ["one"] }),
  ],
};

test("good data", () => verify(DATA, RULES));

for (const [name, [message, change]] of Object.entries(DATA_CHANGES)) {
  test(name, () => {
    const data = structuredClone(DATA);
    change(data);
    assert.throws(() => verify(data, RULES), message);
  });
}

// The page

function rows(root: ReturnType<typeof parse>, anchor: string): string[][] {
  const [table] = all(root, "table").filter((each) => each.getAttribute("anchor") === anchor);
  assert.ok(table);
  return all(table, "tr").map((row) => all(row, "th", "td").map(plain));
}

test("tables", () => {
  const root = loadImplementations(PAGE, DATA, RULES);
  const commit = DATA.programs[0]?.commit.slice(0, 10);
  assert.deepEqual(rows(root, "separate")[1], ["One (C)", "receiver", "C", "MIT", commit, "2025-12-31"]);
  assert.deepEqual(rows(root, "derived")[1], ["Two", "both", "One (C)", "MIT", commit, "2025-12-31"]);
  assert.deepEqual(rows(root, "without-source")[1], ["Three", commit, "2025-12-31"]);
  assert.deepEqual(rows(root, "receiver-limits").slice(1), [["One", "", "8 < 9", "", ""]]);
  assert.deepEqual(rows(root, "families").slice(1), [
    ["One (C)", "", ""],
    ["Two", "IPv4", ""],
  ]);
  assert.deepEqual(rows(root, "library-versions")[1], ["Lib", "1", commit, "2025-12-31"]);
  assert.deepEqual(rows(root, "library-uses")[1], ["One (C)", "receiver", "Lib", "FAST"]);
});

test("lists", () => {
  const root = loadImplementations(PAGE, DATA, RULES);
  assert.deepEqual(all(root, "li").map(plain), [
    "Two: The tests ran commit 1111111111. Built with a patch.",
    "One, Two: sends 2. Source: Two src/two.c:2-3, 9",
    "Two: sends 3. Source: a/mod.rs:3, b/mod.rs:4, 2222222222",
    "Two: follows nothing. Source: two.c:5",
  ]);
});

test("folder of a mod.rs", () => {
  const differences = [{ rule: "FMT-02", program: "two", role: "sender", text: "x", lines: ["src/x/mod.rs:5"] }];
  const root = loadImplementations(PAGE, { ...DATA, differences }, RULES);
  assert.equal(plain(all(root, "li")[1] ?? root), "Two: x. Source: x/mod.rs:5");
});

test("signs in the name of a file", () => {
  const differences = [{ rule: "FMT-02", program: "two", role: "sender", text: "x", lines: ["src/a#b c.c:5"] }];
  const root = loadImplementations(PAGE, { ...DATA, differences }, RULES);
  const [link] = all(all(root, "li")[1] ?? root, "eref");
  assert.equal(
    link?.getAttribute("target"),
    `https://github.com/example/two/blob/${program(DATA).commit}/src/a%23b%20c.c#L5`,
  );
});

test("submodule pinned at a commit", () => {
  const lines = ["src/x.c:5", `deps/srt@${"3".repeat(40)}`];
  const differences = [{ rule: "FMT-02", program: "two", role: "sender", text: "x", lines }];
  const root = loadImplementations(PAGE, { ...DATA, differences }, RULES);
  const item = all(root, "li")[1] ?? root;
  assert.equal(plain(item), "Two: x. Source: x.c:5, deps/srt @ 3333333333");
  assert.equal(
    all(item, "eref")[1]?.getAttribute("target"),
    `https://github.com/example/two/tree/${program(DATA).commit}`,
  );
});

test("submodule of a program that uses a library", () => {
  const uses = [{ ...DATA.uses[0], lines: ["one.c:7", `deps/lib@${"4".repeat(40)}`] }] as typeof DATA.uses;
  const root = loadImplementations(PAGE, { ...DATA, uses }, RULES);
  assert.deepEqual(rows(root, "library-uses")[1], ["One (C)", "receiver", "Lib: deps/lib @ 4444444444", "FAST"]);
  const [table] = all(root, "table").filter((each) => each.getAttribute("anchor") === "library-uses");
  const targets = all(table ?? root, "eref").map((link) => link.getAttribute("target"));
  const one = DATA.programs[0];
  assert.deepEqual(targets, [`${one?.repository}/tree/${one?.commit}`]);
});

test("links to the source lines on GitHub only", () => {
  const root = loadImplementations(PAGE, DATA, RULES);
  const targets = (item: Element | undefined) => all(item ?? root, "eref").map((link) => link.getAttribute("target"));
  const [, both, two] = all(root, "li");
  const at = `https://github.com/example/two/blob/${program(DATA).commit}`;
  assert.deepEqual(targets(both), [`${at}/src/two.c#L2-L3`, `${at}/src/two.c#L9`]);
  assert.deepEqual(targets(two), [
    `${at}/a/mod.rs#L3`,
    `${at}/b/mod.rs#L4`,
    `https://github.com/example/two/commit/${"2".repeat(40)}`,
  ]);
});

test("rules", () => {
  const root = loadImplementations(PAGE, DATA, RULES);
  const links = all(root, "eref").map((link) => link.getAttribute("target"));
  assert.deepEqual(
    links.filter((link) => link?.startsWith("../")),
    ["../#FMT-01", "../#FMT-02", "../#FMT-01"],
  );
  assert.ok(all(root, "t").map(plain).includes("FMT-01: A receiver MUST send 1."));
  assert.ok(all(root, "tt").map(plain).includes("1"));
});

for (const [name, changed] of Object.entries({ "missing part": "other", "part used twice": "separate" })) {
  test(name, () => {
    const page = change(PAGE, ['anchor="families"', `anchor="${changed}"`]);
    assert.throws(() => loadImplementations(page, DATA, RULES), /not one part with the anchor/);
  });
}

// Evidence

const EVIDENCE_CHANGES: Change[] = [
  ["paragraph without evidence", ['anchor="speed"', ""]],
  ["program without evidence", ["than Two", "than Three"]],
  ["library without evidence", ["than Two", "than Lib"]],
  ["name of the receiver", ["is faster than Two", "is faster than Two and Three"]],
  ["second name of a program", ["One (C) is", "One (C and Three) is"], ["than Two", "than (Three)"]],
  ["table without evidence", ['anchor="speed-table"', 'anchor="another-table"']],
  ["program in a table without evidence", ["<td>Two</td>", "<td>One</td>"]],
  ["program in the head of a table without evidence", ["<th>Programs</th>", "<th>One</th>"]],
];

test("good evidence", () => checkEvidence(parse(PAGE), DATA));

for (const [name, ...pairs] of EVIDENCE_CHANGES) {
  test(name, () => assert.throws(() => checkEvidence(parse(change(PAGE, ...pairs)), DATA), /no evidence of/));
}

// Common divergences, with their evidence in the test results

const DIVERGING = change(PAGE, [
  '    <section anchor="differences">',
  `    <section anchor="divergences">
      <name>Common divergences</name>
      <t>The tests found these.</t>
      <ul>
        <li><t anchor="divergence-one">
          Sending 2 (rule <eref target="../#FMT-01">FMT-01</eref>): 1 of the 2 receivers tested, One.
          Two sends 1.
        </t></li>
      </ul>
    </section>
    <section anchor="differences">`,
]);

const DIVERGENCE_CHANGES: [name: string, message: RegExp, ...pairs: [string, string][]][] = [
  [
    "count of failed programs",
    /1 of the 2 receivers tested have the verdict fail on FMT-01/,
    ["1 of the 2", "2 of the 2"],
  ],
  [
    "count of tested programs",
    /1 of the 2 receivers tested have the verdict fail on FMT-01/,
    ["1 of the 2", "1 of the 3"],
  ],
  [
    "count in another role",
    /0 of the 0 senders tested have the verdict fail on FMT-01/,
    ["receivers tested", "senders tested"],
  ],
  ["another rule", /0 of the 1 receivers tested have the verdict fail on FMT-03/, ["#FMT-01", "#FMT-03"]],
  ["count without a rule", /not one rule and one count/, ['<eref target="../#FMT-01">FMT-01</eref>', "FMT-01"]],
  ["two counts", /not one rule and one count/, ["Two sends 1.", "Two: 1 of the 2 receivers tested."]],
  ["failed program not named", /does not name one, with the verdict fail on FMT-01/, ["tested, One.", "tested."]],
  ["named program without a result", /no result of three on FMT-01/, ["Two sends 1.", "Three sends 1."]],
  ["program named without a count", /names a program but no count/, ["The tests found these.", "One fails."]],
  [
    "program without the verdict named beside one with it",
    /names two beside programs with the verdict fail on FMT-01/,
    ["tested, One.", "tested, One and Two."],
  ],
];

test("divergences with their results", () => {
  checkEvidence(parse(DIVERGING), DATA, RESULTS);
  assert.throws(() => checkEvidence(parse(DIVERGING), DATA), /no test results for/);
});

for (const [name, message, ...pairs] of DIVERGENCE_CHANGES) {
  test(name, () => assert.throws(() => checkEvidence(parse(change(DIVERGING, ...pairs)), DATA, RESULTS), message));
}

test("a library with the name of a program does not stand for the program", () => {
  const data = structuredClone(DATA);
  Object.assign(data.libraries[0] ?? {}, { id: "one", name: "Two" });
  const page = parse(change(DIVERGING, ["tested, One.", "tested, Two."]));
  assert.throws(() => checkEvidence(page, data, RESULTS), /does not name one, with the verdict fail on FMT-01/);
});

test("programs with the same receiver count once", () => {
  const data = structuredClone(DATA);
  Object.assign(data.programs[1] ?? {}, { same_receiver: "one" });
  const page = parse(change(DIVERGING, ["1 of the 2", "1 of the 1"]));
  assert.throws(() => checkEvidence(page, data, RESULTS), /other verdicts of one on FMT-01/);
  const results = structuredClone(RESULTS);
  for (const result of results.results) result.verdict = "fail";
  checkEvidence(page, data, results);
});

test("evidence for no part", () => {
  const page = change(PAGE, ["One (C) is faster than Two.", "It is fast."], ['anchor="speed"', 'anchor="fast"']);
  assert.throws(() => checkEvidence(parse(page), DATA), /evidence for no part of the page: speed/);
});

// The files

const PROGRAMS = { date: DATA.date, programs: DATA.programs, without_source: DATA.without_source };

function checkFiles(files: Record<string, string | Uint8Array>, data = DATA, rules = RULES): number {
  const json = {
    "programs.json": JSON.stringify(PROGRAMS),
    "differences.json": JSON.stringify(data.differences),
    "srt-libraries.json": JSON.stringify({ libraries: data.libraries, uses: data.uses }),
    "evidence.json": JSON.stringify(data.evidence),
  };
  return inFolder({ "../style.css": STANDARD_STYLE, ...json, ...files }, (folder) => check(folder, rules, SPEC));
}

const FILES = implementationFiles(loadImplementations(PAGE, DATA, RULES), DATA);
const HTML = FILES["index.html"] ?? "";
const STYLE = FILES["style.css"] ?? "";
const STANDARD_STYLE = readFileSync(new URL("../web/style.css", import.meta.url), "utf8");

const HTML_CHANGES: Change[] = [
  ["program that is not on the page", [">One (C)</th>", ">Other</th>"]],
  ["page with another commit", [`one/tree/${"0123456789".repeat(4)}`, `one/tree/${"1".repeat(40)}`]],
  ["page with another date", ["<time>2025-12-31</time>", "<time>2025-12-30</time>"]],
  ["page with another difference", ["sends 2", "sends 4"]],
  ["page with another program for a difference", ["One, Two: sends", "Two: sends"]],
  ["page without a difference", [/<li[^>]*>Two: follows nothing.*?<\/li>/.exec(HTML)?.[0] ?? "", ""]],
  ["page with a link to another line", ["two.c#L9", "two.c#L8"]],
  ["page with lines of another commit", [`two/blob/${"0123456789".repeat(4)}`, `two/blob/${"1".repeat(40)}`]],
  ["page with the words of a link and no link", [/<a [^>]*>two.c:5<\/a>/.exec(HTML)?.[0] ?? "", "two.c:5"]],
  ["link to another rule of the standard", ["../#FMT-02", "../#FMT-03"]],
  ["section of another rule", [">FMT-02</a></h3>", ">FMT-03</a></h3>"]],
  ["no part with the evidence", ['id="speed"', 'id="other"']],
  ["no address for corrections", ["srtla2/issues", "srtla2"]],
  ["style sheet outside of the folder", ['href="style.css"', 'href="../style.css"']],
  ["style sheet of the standard", ["</head>", '<link rel="preload" as="style" href="../style.css"></head>']],
  ["second style sheet", ["</head>", '<link rel="stylesheet" href="index.html"></head>']],
  ["script", ["</main>", "<script></script></main>"]],
  ["address for all links", ["</head>", '<base href="../"></head>']],
  ["page that leads to another one", ["</head>", '<meta http-equiv="refresh" content="0; url=../"></head>']],
];

test("good files", () => assert.equal(checkFiles(FILES), 4));

for (const [name, ...pairs] of HTML_CHANGES) {
  test(name, () => assertMismatch(() => checkFiles({ ...FILES, "index.html": change(HTML, ...pairs) })));
}

function contents(html: string): string[] {
  return all(get(parse(html, "text/html"), "body", "main", "nav", "ol"), "a").map(plain);
}

test("rules are not in the contents", () => {
  assert.deepEqual(contents(HTML), ["1. Programs", "2. Builds", "3. Differences"]);
});

test("lists and definitions in the note", () => {
  const list = "<ul><li><t>first</t></li></ul><dl><dt>Term:</dt><dd><t>what it means</t></dd></dl>";
  const page = change(PAGE, ["<name>Corrections</name>", `<name>Corrections</name>${list}`]);
  const files = implementationFiles(loadImplementations(page, DATA, RULES), DATA);
  const sections = all(parse(files["index.html"] ?? "", "text/html"), "section");
  const note = sections.find((section) => section.getAttribute("id") === "section-note.1");
  assert.ok(note);
  assert.deepEqual(all(note, "li", "dt", "dd").map(plain), ["first", "Term:", "what it means"]);
  assert.match(files["index.html.md"] ?? "", /## Corrections\n\n- first\n\n- \*\*Term:\*\* what it means\n\n/);
});

test("number and unit in a cell", () => {
  const page = change(PAGE, ["slow", "5 s or 20 ms, 2 bytes"]);
  const { "index.html": html = "" } = implementationFiles(loadImplementations(page, DATA, RULES), DATA);
  assert.match(html, />5&nbsp;s or 20&nbsp;ms, 2 bytes<\/th>/);
});

test("another style sheet", () => {
  const message = /not the style sheet of the standard with that of the page/;
  assertMismatch(() => checkFiles({ ...FILES, "style.css": `${STYLE}p { color: red }` }), message);
  assertMismatch(() => checkFiles({ ...FILES, "style.css": STANDARD_STYLE }), message);
});

for (const name of ["notes.json", "a/b.txt", "results.json.sha256"]) {
  test(`file that is no part of the page: ${name}`, () => {
    assertMismatch(() => checkFiles({ ...FILES, [name]: "" }), /missing or too many/);
  });
}

test("rule that the standard does not have", () => {
  assert.throws(() => checkFiles(FILES, DATA, RULES.slice(1)), /unknown rule: FMT-01 of one/);
});

// Results of the tests

type ResultChange = [message: RegExp, change: (results: typeof RESULTS) => void];

const result = ({ results }: typeof RESULTS) => first(results);

const RESULT_CHANGES: Record<string, ResultChange> = {
  "tests without a repository": [/not the fields/, ({ tests }) => Object.assign(tests, { repository: "tests" })],
  "tests with a short commit": [/not the fields/, ({ tests }) => Object.assign(tests, { commit: "0123456789" })],
  "tests without the hash of the rules": [/not the fields/, ({ tests }) => Object.assign(tests, { spec: "" })],
  "tests for other rules": [/for other rules/, ({ tests }) => Object.assign(tests, { spec: "b".repeat(64) })],
  "repository with more words": [
    /not the fields/,
    ({ tests }) => Object.assign(tests, { repository: "https://example.org/x>more" }),
  ],
  "list of repositories for the tests": [
    /not the fields/,
    ({ tests }) => Object.assign(tests, { repository: ["https://example.org/tests"] }),
  ],
  "more text in the tests": [/not the fields/, ({ tests }) => Object.assign(tests, { note: "text" })],
  "more text in a result": [/not the fields/, (data) => Object.assign(result(data), { note: "text" })],
  "more text next to the results": [/not the fields/, (data) => Object.assign(data, { note: "text" })],
  "no tests": [/not the fields/, (data) => Object.assign(data, { tests: null })],
  "results that are no list": [/not the fields/, (data) => Object.assign(data, { results: {} })],
  "result that is a text": [/not the fields/, ({ results }) => Object.assign(results, ["result"])],
  "result without a commit": [/not the fields/, (data) => Object.assign(result(data), { commit: undefined })],
  "result of an unknown program": [/unknown program/, (data) => Object.assign(result(data), { program: "other" })],
  "result in another role": [/unknown program or role/, (data) => Object.assign(result(data), { role: "sender" })],
  "result for an unknown rule": [/unknown rule/, (data) => Object.assign(result(data), { rule: "FMT-09" })],
  "result for a rule for senders": [/for another role/, (data) => Object.assign(result(data), { rule: "FMT-02" })],
  "result for another commit": [/unknown commit/, (data) => Object.assign(result(data), { commit: "2".repeat(40) })],
  "unknown verdict": [/not the fields/, (data) => Object.assign(result(data), { verdict: "good" })],
  "result without a date": [/not the fields/, (data) => Object.assign(result(data), { date: "2026" })],
  "result without runs": [/not the fields/, (data) => Object.assign(result(data), { runs: 0 })],
  "result twice": [/not in order/, ({ results }) => results.splice(1, 0, { ...first(results) })],
  "results in another order": [/not in order/, ({ results }) => results.reverse()],
};

const TESTED = { programs: DATA.programs, rules: RULES, spec: SPEC };

const sha256sum = (hash: string, name = "results.json") => `${hash}  ${name}\n`;

function hashOf(content: string | Uint8Array): string {
  return createHash("sha256").update(content).digest("hex");
}

/** What labels.json holds for the results with this text. */
function labelsFile(results: string, labels: unknown[] = [], tests: unknown = RESULTS.tests) {
  return { tests, results_sha256: hashOf(results), labels };
}

/** The results read from a folder, with labels.json for them unless there are other labels. */
function read(results: unknown, digest = sha256sum, labels?: unknown, tested = TESTED) {
  const content = JSON.stringify(results);
  const labelled = JSON.stringify(labels ?? labelsFile(content, [], (results as { tests?: unknown } | null)?.tests));
  const files = {
    "results.json": content,
    "results.json.sha256": digest(hashOf(content)),
    "labels.json": labelled,
    "labels.json.sha256": sha256sum(hashOf(labelled), "labels.json"),
  };
  return inFolder(files, (folder) => readResults(folder, tested));
}

test("no results", () => {
  assert.equal(
    inFolder({ "programs.json": "" }, (folder) => readResults(folder, TESTED)),
    undefined,
  );
});

test("results after the programs", () => {
  assert.deepEqual(contents(RESULT_PAGE["index.html"] ?? ""), [
    "1. Programs",
    "2. Test results",
    "2.1. How to read the results",
    "3. Builds",
    "4. Differences",
  ]);
});

/** The entries of the section Differences. */
function entries(root: Element): string[] {
  const section = all(root, "section").find((each) => each.getAttribute("anchor") === "differences");
  assert.ok(section);
  return all(section, "li").map(plain);
}

test("verdicts in the list", () => {
  const root = loadImplementations(PAGE, DATA, RULES, read(RESULTS));
  assert.deepEqual(entries(root), [
    "One, Two: sends 2. Source: Two src/two.c:2-3, 9. Test result for One: fail",
    "Two: sends 3. Source: a/mod.rs:3, b/mod.rs:4, 2222222222",
    "Two: follows nothing. Source: two.c:5",
  ]);
  assert.match(
    all(root, "t").map(plain).join(" "),
    /Some entries end with a test result\. It means that the tests recorded a failure for that program, role and rule \(see .*\)\. For a SHOULD or SHOULD NOT rule, the result is "not followed", and for other rules it is "fail"\. If a result names programs, it applies only to those programs\. If it names none, it applies to every program in the entry\./,
  );
});

test("verdict of all programs in an item", () => {
  const failed = RESULTS.results.map((each) => ({ ...each, verdict: "fail" }));
  const root = loadImplementations(PAGE, DATA, RULES, read({ ...RESULTS, results: failed }));
  assert.deepEqual(entries(root).slice(0, 2), [
    "One, Two: sends 2. Source: Two src/two.c:2-3, 9. Test result: fail",
    "Two: sends 3. Source: a/mod.rs:3, b/mod.rs:4, 2222222222. Test result: fail",
  ]);
});

test("no note on the verdicts without results", () => {
  const root = loadImplementations(PAGE, DATA, RULES);
  assert.doesNotMatch(all(root, "t").map(plain).join(" "), /test result/i);
});

test("good results", () => {
  const root = loadImplementations(PAGE, DATA, RULES, read(RESULTS));
  assert.deepEqual(rows(root, "results-receiver"), [
    ["Rule", "Level", "One", "Two"],
    ["FMT-01", "MUST", "fail", "pass"],
    ["FMT-03", "MUST", "inconclusive", ""],
  ]);
  assert.deepEqual(rows(root, "results-sender"), [
    ["Rule", "Level", "Two"],
    ["FMT-03", "MUST", "pass"],
  ]);
});

test("note on the results of a program", () => {
  const note = "With Two, the tests got no answer.";
  const programs = DATA.programs.map((each) => (each.id === "two" ? { ...each, results_note: note } : each));
  const tested = { ...TESTED, programs };
  const root = loadImplementations(PAGE, { ...DATA, programs }, RULES, read(RESULTS, sha256sum, undefined, tested));
  const section = all(root, "section").find((each) => each.getAttribute("anchor") === "reading-results");
  assert.ok(section);
  const texts = all(section, "t").map(plain);
  assert.equal(texts.indexOf(note), texts.findIndex((each) => each.startsWith("Inconclusive:")) + 1);
  assert.equal(texts.filter((each) => each === note).length, 1);
});

test("no note on the results of a program without results", () => {
  const note = "With Two, the tests got no answer.";
  const programs = DATA.programs.map((each) => (each.id === "two" ? { ...each, results_note: note } : each));
  const results = { ...RESULTS, results: RESULTS.results.filter(({ program }) => program !== "two") };
  const tested = { ...TESTED, programs };
  const root = loadImplementations(PAGE, { ...DATA, programs }, RULES, read(results, sha256sum, undefined, tested));
  assert.ok(all(root, "section").some((each) => each.getAttribute("anchor") === "reading-results"));
  assert.ok(!all(root, "t").map(plain).includes(note));
});

for (const level of ["SHOULD", "SHOULD NOT"]) {
  test(`results for a rule with ${level}`, () => {
    const rules = RULES.map((rule) => ({ ...rule, level }));
    const root = loadImplementations(PAGE, DATA, rules, read(RESULTS));
    assert.deepEqual(rows(root, "results-receiver").slice(1), [
      ["FMT-01", level, "not followed", "pass"],
      ["FMT-03", level, "inconclusive", ""],
    ]);
    assert.ok(
      all(root, "li")
        .map(plain)
        .some((item) => item.endsWith("Test result for One: not followed")),
    );
  });
}

test("no results in the list", () => {
  const root = loadImplementations(PAGE, DATA, RULES, read({ ...RESULTS, results: [] }));
  assert.ok(all(root, "table").every((table) => !table.getAttribute("anchor")?.startsWith("results")));
});

for (const content of ["null", "[]", '"results"']) {
  test(`${content} in place of the results`, () => {
    assert.throws(() => parseResults(content, TESTED), /not the fields/);
  });
}

const RESULT_PAGE = implementationFiles(loadImplementations(PAGE, DATA, RULES, RESULTS), DATA);
const RESULT_FILES = {
  ...RESULT_PAGE,
  "results.json": JSON.stringify(RESULTS),
  "labels.json": JSON.stringify(labelsFile(JSON.stringify(RESULTS))),
};

test("rules in the tables stay on one line", () => {
  assert.match(RESULT_PAGE["index.html"] ?? "", /<th scope="row"><a href="\.\.\/#([A-Z]+-\d\d)">\1<\/a><\/th>/);
  assert.ok(STYLE.startsWith(STANDARD_STYLE));
  assert.match(STYLE.slice(STANDARD_STYLE.length), /^\nth a\[href\^="\.\.\/#"\] \{\n {2}white-space: nowrap;\n\}\n$/);
});

test("good files with results", () => assert.equal(checkFiles(RESULT_FILES), 4));

const RESULT_PAGE_CHANGES: Change[] = [
  ["page with another verdict", [">inconclusive<", ">pass<"]],
  ["page with another level of a rule", ["<td>MUST</td>", "<td>SHOULD</td>"]],
  ["page with another program for the results", [">Two</th></tr>", ">One</th></tr>"]],
  ["page with another commit of the tests", ["tests/tree/", "other/tree/"]],
  ["page with another repository of the tests", ['"https://example.org/tests"', '"https://example.org/other"']],
  ["page without the verdict of a difference", [". Test result for One: fail", ""]],
  ["page with the verdict for another program", ["Test result for One", "Test result for Two"]],
];

for (const [name, ...pairs] of RESULT_PAGE_CHANGES) {
  const html = change(RESULT_PAGE["index.html"] ?? "", ...pairs);
  test(name, () => assertMismatch(() => checkFiles({ ...RESULT_FILES, "index.html": html })));
}

test("results without a section", () => {
  const { "results.json": results, "labels.json": labels } = RESULT_FILES;
  assertMismatch(() => checkFiles({ ...FILES, "results.json": results, "labels.json": labels }), /one side only/);
});

test("served results without labels", () => {
  const files = Object.fromEntries(Object.entries(RESULT_FILES).filter(([name]) => name !== "labels.json"));
  assertMismatch(() => checkFiles(files), /results\.json without labels\.json/);
});

test("served labels without results", () => {
  assertMismatch(() => checkFiles({ ...FILES, "labels.json": RESULT_FILES["labels.json"] }), /missing or too many/);
});

test("served label that the page does not show", () => {
  const labels = labelsFile(RESULT_FILES["results.json"], [{ ...UNDECIDED, label: "not observable" }]);
  const files = { ...RESULT_FILES, "labels.json": JSON.stringify(labels) };
  assertMismatch(() => checkFiles(files), /not those in results\.json/);
});

test("section without results", () => assertMismatch(() => checkFiles(RESULT_PAGE), /one side only/));

test("served results that are not UTF-8", () => {
  const bytes = Buffer.concat([
    Buffer.from('{"tests":"'),
    Buffer.from([0xff]),
    Buffer.from(`",${RESULT_FILES["results.json"].slice(1)}`),
  ]);
  assert.throws(() => checkFiles({ ...RESULT_FILES, "results.json": bytes }), /results\.json is not UTF-8/);
});

test("served results with more text", () => {
  const results = JSON.stringify({ ...RESULTS, note: "text" });
  assert.throws(() => checkFiles({ ...RESULT_FILES, "results.json": results }), /not the fields/);
});

const OTHER_DIGESTS: Record<string, typeof sha256sum> = {
  "another hash": () => sha256sum("0".repeat(64)),
  "hash in capital letters": (hash) => sha256sum(hash.toUpperCase()),
  "hash without a file name": (hash) => `${hash}\n`,
  "hash of another file": (hash) => `${hash}  other.json\n`,
  "hash with one space": (hash) => `${hash} results.json\n`,
  "hash of a binary file": (hash) => `${hash} *results.json\n`,
  "hash without a newline": (hash) => `${hash}  results.json`,
  "hash with a carriage return": (hash) => `${hash}  results.json\r\n`,
  "hash after a space": (hash) => ` ${sha256sum(hash)}`,
  "hash twice": (hash) => sha256sum(hash).repeat(2),
  "no hash": () => "",
};

for (const [name, digest] of Object.entries(OTHER_DIGESTS)) {
  test(name, () => {
    assert.throws(() => read(RESULTS, digest), /results\.json\.sha256 is not what sha256sum writes for results\.json/);
  });
}

// The key "tests" twice, so that JSON.parse keeps the second one. The first one has a byte that is not UTF-8.
const NOT_UTF8 = Buffer.concat([
  Buffer.from('{"tests":"'),
  Buffer.from([0xff]),
  Buffer.from(`",${JSON.stringify(RESULTS).slice(1)}`),
]);
const LABEL_FILES = {
  "labels.json": RESULT_FILES["labels.json"],
  "labels.json.sha256": sha256sum(hashOf(RESULT_FILES["labels.json"]), "labels.json"),
};
const readBytes = (files: Record<string, string | Uint8Array>) =>
  inFolder({ ...LABEL_FILES, ...files }, (folder) => readResults(folder, TESTED));

test("results that are not UTF-8", () => {
  const files = { "results.json": NOT_UTF8, "results.json.sha256": sha256sum(hashOf(NOT_UTF8)) };
  assert.throws(() => readBytes(files), /results\.json is not UTF-8/);
});

test("hash of the decoded text", () => {
  const files = { "results.json": NOT_UTF8, "results.json.sha256": sha256sum(hashOf(NOT_UTF8.toString())) };
  assert.throws(() => readBytes(files), /results\.json\.sha256 is not what sha256sum writes/);
});

test("labels that are not UTF-8", () => {
  const results = RESULT_FILES["results.json"];
  const files = {
    "results.json": results,
    "results.json.sha256": sha256sum(hashOf(results)),
    "labels.json": NOT_UTF8,
    "labels.json.sha256": sha256sum(hashOf(NOT_UTF8), "labels.json"),
  };
  assert.throws(() => readBytes(files), /labels\.json is not UTF-8/);
});

test("results without labels", () => {
  const results = RESULT_FILES["results.json"];
  const files = { "results.json": results, "results.json.sha256": sha256sum(hashOf(results)) };
  assert.throws(() => inFolder(files, (folder) => readResults(folder, TESTED)), /results\.json without labels\.json/);
});

test("labels with another hash", () => {
  const files = { ...LABEL_FILES, "labels.json.sha256": sha256sum("0".repeat(64), "labels.json") };
  const results = RESULT_FILES["results.json"];
  const withResults = { ...files, "results.json": results, "results.json.sha256": sha256sum(hashOf(results)) };
  assert.throws(
    () => inFolder(withResults, (folder) => readResults(folder, TESTED)),
    /labels\.json\.sha256 is not what sha256sum writes for labels\.json/,
  );
});

for (const [name, [message, change]] of Object.entries(RESULT_CHANGES)) {
  test(name, () => {
    const results = structuredClone(RESULTS);
    change(results);
    assert.throws(() => read(results), message);
  });
}

// Labels of the results that the tests could not decide

const UNDECIDED = { program: "one", role: "receiver", rule: "FMT-03" };
const COUNTS = { sent: 2000, answered: 2000, drops_from_second: null, answered_after_pause: true, slow_seconds: [] };

type LabelsFile = ReturnType<typeof labelsFile>;

const label = (file: LabelsFile) => first(file.labels) as Record<string, unknown>;

const LABEL_CHANGES: Record<string, [message: RegExp, change: (file: LabelsFile) => void]> = {
  "labels of other tests": [
    /labels\.json for other results/,
    (file) => Object.assign(file, { tests: { ...RESULTS.tests, commit: "1".repeat(40) } }),
  ],
  "labels of other results": [/labels\.json for other results/, (file) => Object.assign(file, { results_sha256: "0" })],
  "more text in the tests of the labels": [
    /labels\.json for other results/,
    (file) => Object.assign(file, { tests: { ...RESULTS.tests, note: "text" } }),
  ],
  "more text next to the labels": [/not the fields/, (file) => Object.assign(file, { note: "text" })],
  "labels that are no list": [/not the fields/, (file) => Object.assign(file, { labels: {} })],
  "label that is a text": [/not the fields/, (file) => Object.assign(file, { labels: ["not observable"] })],
  "unknown label": [/not the fields/, (file) => Object.assign(label(file), { label: "skipped" })],
  "more text in a label": [/not the fields/, (file) => Object.assign(label(file), { note: "text" })],
  "label of a failed result": [
    /a label of no inconclusive result/,
    (file) => Object.assign(label(file), { rule: "FMT-01" }),
  ],
  "label of a result that passed": [
    /a label of no inconclusive result/,
    (file) => Object.assign(label(file), { program: "two", rule: "FMT-01" }),
  ],
  "label of no result": [/a label of no inconclusive result/, (file) => Object.assign(label(file), { role: "sender" })],
  "label twice": [/labels not in order/, (file) => file.labels.push({ ...label(file) })],
  "blocked by no rule": [/not the fields/, (file) => Object.assign(label(file), { label: "blocked", blocked_by: [] })],
  "blocked without rules": [/not the fields/, (file) => Object.assign(label(file), { label: "blocked" })],
  "blocked by a rule that is not failed": [
    /blocked by rules that the program did not fail/,
    (file) => Object.assign(label(file), { label: "blocked", blocked_by: ["FMT-03"] }),
  ],
  "blocked by a rule twice": [
    /not in order/,
    (file) => Object.assign(label(file), { label: "blocked", blocked_by: ["FMT-01", "FMT-01"] }),
  ],
  "rules that block with another label": [
    /not the fields/,
    (file) => Object.assign(label(file), { blocked_by: ["FMT-01"] }),
  ],
  "exit with another label": [/not the fields/, (file) => Object.assign(label(file), { exits_after_seconds: 1 })],
  "exit with a label blocked": [
    /not the fields/,
    (file) => Object.assign(label(file), { label: "blocked", blocked_by: ["FMT-01"], exits_after_seconds: 1 }),
  ],
  "exit before the start": [
    /not the fields/,
    (file) => Object.assign(label(file), { label: "not exercised", exits_after_seconds: -1 }),
  ],
  "exit as a text": [
    /not the fields/,
    (file) => Object.assign(label(file), { label: "not exercised", exits_after_seconds: "1" }),
  ],
  "counts with another label": [
    /not the fields/,
    (file) => Object.assign(label(file), { label: "not exercised", measurements: [COUNTS, COUNTS, COUNTS] }),
  ],
  "recorded without counts": [/not the fields/, (file) => Object.assign(label(file), { label: "measured" })],
  "counts of another rule": [
    /not the counts of 2000 REG2 in trials of SEC-06/,
    (file) => Object.assign(label(file), { label: "measured", measurements: [COUNTS, COUNTS, COUNTS] }),
  ],
};

function readLabels(change: (file: LabelsFile) => void) {
  const file = labelsFile(JSON.stringify(RESULTS), [{ ...UNDECIDED, label: "not observable" }]);
  change(file);
  return read(RESULTS, sha256sum, file);
}

test("good labels", () => {
  assert.deepEqual(readLabels(() => {})?.labels, [{ ...UNDECIDED, label: "not observable" }]);
});

for (const [name, [message, change]] of Object.entries(LABEL_CHANGES)) {
  test(name, () => assert.throws(() => readLabels(change), message));
}

const CELLS: [more: Record<string, unknown>, cell: string][] = [
  [{ label: "not observable" }, "not observable"],
  [{ label: "not exercised" }, "not exercised"],
  [{ label: "not exercised", exits_after_seconds: 22.818 }, "not exercised (exited after 22.8 s)"],
  [{ label: "blocked", blocked_by: ["FMT-01"] }, "blocked by FMT-01"],
];

for (const [more, cell] of CELLS) {
  test(`cell of a label: ${cell}`, () => {
    const root = loadImplementations(
      PAGE,
      DATA,
      RULES,
      readLabels((file) => Object.assign(label(file), more)),
    );
    assert.deepEqual(rows(root, "results-receiver").slice(1), [
      ["FMT-01", "MUST", "fail", "pass"],
      ["FMT-03", "MUST", cell, ""],
    ]);
  });
}

// SEC-06 has no numbers to judge by, so its results only record counts.

const RECORDING_RULES = [...RULES, { ...first(RULES), id: "SEC-06", text: "A receiver MUST limit REG2." }];
const RECORDING = {
  ...RESULTS,
  results: [
    ...RESULTS.results.slice(0, 2),
    { ...first(RESULTS.results), rule: "SEC-06", verdict: "inconclusive" },
    ...RESULTS.results.slice(2),
  ],
};

function readRecorded(more: Record<string, unknown>, results = RECORDING) {
  const recorded = { program: "one", role: "receiver", rule: "SEC-06", ...more };
  const file = labelsFile(JSON.stringify(results), [recorded]);
  return read(results, sha256sum, file, { ...TESTED, rules: RECORDING_RULES });
}

const recordedCounts = (measurements: unknown) => readRecorded({ label: "measured", measurements });

test("recorded counts with their line", () => {
  const results = recordedCounts([COUNTS, { ...COUNTS, answered: 1990 }, COUNTS]);
  const root = loadImplementations(PAGE, DATA, RECORDING_RULES, results);
  assert.deepEqual(rows(root, "results-receiver").at(-1), [
    "SEC-06",
    "MUST",
    "recorded only (answered: 2000, 1990, 2000)",
    "",
  ]);
  const line = "the numbers of the limit are up to the receiver. This row shows how many of 2000 REG2 got an answer.";
  assert.ok(all(root, "li").map(plain).includes(`Recorded only (SEC-06): ${line}`));
});

const RECORDED_CELLS: [more: Record<string, unknown>, cell: string][] = [
  [{ measurements: [COUNTS, { ...COUNTS, answered: 1500 }] }, "recorded only (answered: 2000, 1500 in 2 of 3 trials)"],
  [
    { measurements: [COUNTS], exits_after_seconds: 3.14 },
    "recorded only (answered: 2000 in 1 of 3 trials; exited after 3.1 s)",
  ],
  [{ label: "not exercised", measurements: undefined, exits_after_seconds: 2.4 }, "not exercised (exited after 2.4 s)"],
];

for (const [more, cell] of RECORDED_CELLS) {
  test(`cell of SEC-06: ${cell}`, () => {
    const results = readRecorded({ label: "measured", ...more });
    const root = loadImplementations(PAGE, DATA, RECORDING_RULES, results);
    assert.deepEqual(rows(root, "results-receiver").at(-1), ["SEC-06", "MUST", cell, ""]);
  });
}

test("no line on recorded counts without them", () => {
  const root = loadImplementations(PAGE, DATA, RULES, read(RESULTS));
  assert.ok(
    !all(root, "li")
      .map(plain)
      .some((item) => item.startsWith("Recorded only")),
  );
});

test("blocked by two rules", () => {
  const failed = {
    ...RECORDING,
    results: RECORDING.results.map((each, index) => (index === 1 ? { ...each, verdict: "fail" } : each)),
  };
  const results = readRecorded({ label: "blocked", blocked_by: ["FMT-01", "FMT-03"] }, failed);
  const root = loadImplementations(PAGE, DATA, RECORDING_RULES, results);
  assert.deepEqual(rows(root, "results-receiver").at(-1), ["SEC-06", "MUST", "blocked by FMT-01 and FMT-03", ""]);
});

const COUNT_CHANGES: Record<string, [message: RegExp, counts: unknown]> = {
  "counts of four trials": [/not the counts of 2000 REG2/, [COUNTS, COUNTS, COUNTS, COUNTS]],
  "counts of another number of REG2": [/not the counts of 2000 REG2/, [COUNTS, COUNTS, { ...COUNTS, sent: 1999 }]],
  "more answers than REG2": [/not the counts of 2000 REG2/, [COUNTS, COUNTS, { ...COUNTS, answered: 2001 }]],
  "no counts": [/not the fields/, []],
  "counts with more text": [/not the fields/, [{ ...COUNTS, note: "text" }, COUNTS, COUNTS]],
  "first short second as a text": [/not the fields/, [{ ...COUNTS, drops_from_second: "1" }, COUNTS, COUNTS]],
  "answer after the pause as a number": [/not the fields/, [{ ...COUNTS, answered_after_pause: 1 }, COUNTS, COUNTS]],
  "slow seconds that are no counts": [/not the fields/, [{ ...COUNTS, slow_seconds: [0.5] }, COUNTS, COUNTS]],
};

for (const [name, [message, counts]] of Object.entries(COUNT_CHANGES)) {
  test(name, () => assert.throws(() => recordedCounts(counts), message));
}

test("recorded counts with an exit before the start", () => {
  const counts = { label: "measured", measurements: [COUNTS], exits_after_seconds: -1 };
  assert.throws(() => readRecorded(counts), /not the fields/);
});

test("how to read the results", () => {
  const root = loadImplementations(PAGE, DATA, RULES, read(RESULTS));
  const [section, ...more] = all(root, "section").filter((each) => each.getAttribute("anchor") === "reading-results");
  assert.ok(section && !more.length);
  assert.equal(text(get(section, "name")), "How to read the results");
  assert.deepEqual(
    all(section, "li").map((item) => plain(item).split(":")[0]),
    ["Not observable", "Not exercised", "Blocked by <rule>", "Inconclusive"],
  );
  assert.deepEqual(
    all(section, "eref").map((link) => link.getAttribute("target")),
    ["results.json", "labels.json"],
  );
  const last = all(section, "t").at(-1);
  assert.ok(last);
  assert.equal(
    plain(last),
    'SHOULD and SHOULD NOT mark recommendations, and a program can have good reasons not to follow them. For these rules, the tables show "not followed" instead of "fail".',
  );
});

test("results of other than three trials", () => {
  const results = { ...RESULTS, results: RESULTS.results.map((each) => ({ ...each, runs: 5 })) };
  assert.throws(() => loadImplementations(PAGE, DATA, RULES, results), /results of other than 3 trials/);
});
