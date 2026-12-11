import assert from "node:assert/strict";
import { test } from "node:test";
import { citations, contentsUrl, findProblem, lookups, pinProblem, rawUrl } from "../tools/source-lines.ts";
import { DATA } from "./programs.ts";

const C = `\
// Start
int a; // the first
/* A note
   int b; */
int c = 1; /* one */

}
`;

const LINES: Record<number, string | undefined> = {
  1: "comment",
  2: undefined,
  3: "comment",
  4: "comment",
  5: undefined,
  6: "empty",
  7: "empty",
  9: "no such line",
};

for (const [line, problem] of Object.entries(LINES)) {
  test(`line ${line}: ${problem ?? "code"}`, () => assert.equal(findProblem(C, "a.c", Number(line)), problem));
}

test("comments in other files", () => {
  assert.equal(findProblem("# Note", "Cargo.toml", 1), "comment");
  assert.equal(findProblem('version = "1" # one', "Cargo.toml", 1), undefined);
  assert.equal(findProblem("# Title", "README.md", 1), undefined);
});

test("submodule pins", () => {
  const pinned = "3".repeat(40);
  const entry = (type: string, sha: string) => JSON.stringify({ type, sha, name: "srt" });
  assert.equal(pinProblem(entry("submodule", pinned), pinned), undefined);
  assert.equal(pinProblem(entry("submodule", "4".repeat(40)), pinned), "pinned at another commit");
  assert.equal(pinProblem(entry("file", pinned), pinned), "not a submodule");
  assert.equal(pinProblem(undefined, pinned), "no such path");
  assert.equal(
    contentsUrl("https://github.com/a/b", "0".repeat(40), "deps/a b"),
    `https://api.github.com/repos/a/b/contents/deps/a%20b?ref=${"0".repeat(40)}`,
  );
});

test("pins, commits and lines of files, each looked up once", () => {
  const [source = DATA.libraries[0]] = DATA.programs;
  assert.ok(source);
  const at = `deps/lib@${"3".repeat(40)}`;
  const lines = [at, `${at}:1`, `${at}:2`, "4".repeat(40), "a.c:1", "a.c:5"];
  assert.deepEqual(
    lookups(lines.map((line) => ({ source, line, place: "x" }))).map(({ kind, file, cited }) => [
      kind,
      file,
      cited.length,
    ]),
    [
      ["pin", at, 1],
      ["file", at, 2],
      ["commit", "4".repeat(40), 1],
      ["file", "a.c", 2],
    ],
  );
});

test("cited lines", () => {
  const cited = citations(DATA).map(({ source, line, place }) => `${source.id} ${line} ${place}`);
  assert.deepEqual(cited, [
    "one one.c:1 its own lines",
    "two two.c:1 its own lines",
    "three three.c:1 its own lines",
    "lib lib.c:1 its own lines",
    "one one.c:8 receiver links",
    "two two.c:4 sender family",
    "one one.c:2 FMT-01",
    "two src/two.c:9 FMT-01",
    "two src/two.c:2 FMT-01",
    "two src/two.c:3 FMT-01",
    "two a/mod.rs:3 FMT-01",
    "two b/mod.rs:4 FMT-01",
    "two 2222222222222222222222222222222222222222 FMT-01",
    "two two.c:5 FMT-02",
    "one one.c:7 SRT code",
    "one one.c:9 speed",
    "two two.c:9 speed-table",
  ]);
});

test("the same field in both roles", () => {
  const programs = DATA.programs.map((program) =>
    program.id === "two" ? { ...program, receiver: { family: { text: "IPv6", lines: ["two.c:6"] } } } : program,
  );
  const cited = citations({ ...DATA, programs }).map(({ line, place }) => `${line} ${place}`);
  assert.ok(cited.includes("two.c:6 receiver family") && cited.includes("two.c:4 sender family"));
});

test("files on GitHub, and on no other host", () => {
  assert.equal(rawUrl("https://github.com/a/b", "c", "d/e.c"), "https://raw.githubusercontent.com/a/b/c/d/e.c");
  assert.equal(rawUrl("https://gitlab.com/a/b", "c", "d/e.c"), undefined);
});
