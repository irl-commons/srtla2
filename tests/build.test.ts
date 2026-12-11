import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, globSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import { change, inFolder } from "./helpers.ts";

const ROOT = join(import.meta.dirname, "..");
const SOURCES = ["build.ts", "tools", "web", "checks", "registry", "vectors", "implementations", "site", "LICENSE"];
const DRAFT = "draft-pjeweb-srtla2.xml";
const RESULTS = "implementations/results.json";
const LABELS = "implementations/labels.json";
const SERVED = [
  "LICENSE",
  "LICENSE-CONTENT",
  "draft-pjeweb-srtla2.txt",
  DRAFT,
  "implementations/differences.json",
  "implementations/evidence.json",
  "implementations/index.html",
  "implementations/index.html.md",
  "implementations/programs.json",
  "implementations/srt-libraries.json",
  "implementations/style.css",
  "index.html",
  "index.html.md",
  "llms.txt",
  "registry/packets.json",
  "registry/requirements.json",
  "style.css",
  "vectors/vectors.json",
];

function build(folder: string, ...parameters: string[]) {
  return spawnSync(process.execPath, [join(folder, "build.ts"), ...parameters], { encoding: "utf8" });
}

/** Call a function with a copy of the sources. */
function inCopy(run: (folder: string) => void): void {
  inFolder({ "site/extra.txt": "not served" }, (folder) => {
    for (const name of [...SOURCES, DRAFT, "LICENSE-CONTENT", "package.json"]) {
      cpSync(join(ROOT, name), join(folder, name), { recursive: true });
    }
    symlinkSync(join(ROOT, "node_modules"), join(folder, "node_modules"));
    run(folder);
  });
}

function removeLabels(folder: string): void {
  for (const name of [LABELS, `${LABELS}.sha256`]) rmSync(join(folder, name), { force: true });
}

/** No results, and so no section that counts the programs with a verdict. */
function removeResults(folder: string): void {
  removeLabels(folder);
  for (const name of [RESULTS, `${RESULTS}.sha256`]) rmSync(join(folder, name), { force: true });
  const page = join(folder, "implementations/page.xml");
  const counted = /\n *<section anchor="divergences">[\s\S]*?<\/section>/;
  writeFileSync(page, readFileSync(page, "utf8").replace(counted, ""));
}

function sha256(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

function writeResults(folder: string, more = {}, labelled = true): void {
  const read = (file: string) => readFileSync(join(folder, file), "utf8");
  const { id, commit } = JSON.parse(read("implementations/programs.json")).programs[0];
  const tests = { repository: "https://example.org/tests", commit, spec: sha256(read("registry/requirements.json")) };
  const result = {
    program: id,
    role: "receiver",
    commit,
    rule: "ACK-01",
    verdict: "pass",
    date: "2026-01-30",
    runs: 3,
  };
  const content = JSON.stringify({ tests, results: [{ ...result, ...more }] });
  writeFileSync(join(folder, RESULTS), content);
  writeFileSync(join(folder, `${RESULTS}.sha256`), `${sha256(content)}  results.json\n`);
  if (!labelled) {
    removeLabels(folder);
    return;
  }
  const labels = JSON.stringify({ tests, results_sha256: sha256(content), labels: [] });
  writeFileSync(join(folder, LABELS), labels);
  writeFileSync(join(folder, `${LABELS}.sha256`), `${sha256(labels)}  labels.json\n`);
}

function checkServed(folder: string) {
  const files = join(folder, "build/www");
  return spawnSync(process.execPath, [join(folder, "checks/main.ts"), files], { encoding: "utf8" });
}

/** The served files after a build that also passes the checks. */
function served(folder: string): string[] {
  assert.equal(build(folder, "write").stderr, "");
  assert.equal(checkServed(folder).stderr, "");
  const www = join(folder, "build/www");
  const files = globSync("**/*", { cwd: www, withFileTypes: true }).filter((file) => file.isFile());
  return files.map(({ parentPath, name }) => relative(www, join(parentPath, name))).sort();
}

test("written files", () => {
  inCopy((folder) => {
    rmSync(join(folder, "site/implementations"), { recursive: true });
    writeFileSync(join(folder, "implementations/more notes.json"), "{}");
    assert.deepEqual(served(folder), [...SERVED, LABELS, RESULTS].sort());
  });
});

test("written files without results", () => {
  inCopy((folder) => {
    removeResults(folder);
    assert.deepEqual(served(folder), SERVED);
  });
});

test("written files with other results", () => {
  inCopy((folder) => {
    removeResults(folder);
    writeResults(folder);
    assert.deepEqual(served(folder), [...SERVED, LABELS, RESULTS].sort());
  });
});

test("results without labels", () => {
  inCopy((folder) => {
    writeResults(folder, {}, false);
    const { status, stderr } = build(folder, "write");
    assert.equal(status, 1);
    assert.match(stderr, /results\.json without labels\.json/);
  });
});

test("results with a verdict that is not known", () => {
  inCopy((folder) => {
    writeResults(folder, { verdict: "<b>pass</b>" });
    const { status, stderr } = build(folder, "write");
    assert.equal(status, 1);
    assert.match(stderr, /not the fields/);
  });
});

test("Markdown version with a link to another place", () => {
  inCopy((folder) => {
    assert.equal(build(folder, "write").stderr, "");
    const file = join(folder, "build/www/implementations/index.html.md");
    writeFileSync(file, change(readFileSync(file, "utf8"), ["](https://", "](https://www."]));
    assert.match(checkServed(folder).stderr, /^failed: link: page /);
  });
});

test("file that is not up to date", () => {
  inCopy((folder) => {
    writeFileSync(join(folder, "site/llms.txt"), "# Old");
    const { status, stderr } = build(folder, "check");
    assert.equal(status, 1);
    assert.match(stderr, /site\/llms\.txt is not up to date/);
  });
});

test("statement without evidence", () => {
  inCopy((folder) => {
    const page = join(folder, "implementations/page.xml");
    writeFileSync(page, change(readFileSync(page, "utf8"), ['anchor="check-interval"', ""]));
    const { status, stderr } = build(folder, "check");
    assert.equal(status, 1);
    assert.match(stderr, /no evidence of /);
  });
});

test("results with another digest", () => {
  inCopy((folder) => {
    writeFileSync(join(folder, "implementations/results.json"), "{}");
    writeFileSync(join(folder, "implementations/results.json.sha256"), `${"0".repeat(64)}  results.json\n`);
    const { status, stderr } = build(folder, "check");
    assert.equal(status, 1);
    assert.match(stderr, /results\.json\.sha256 is not what sha256sum writes/);
  });
});

for (const parameters of [[], ["chek"], ["check", "site"]]) {
  test(`build ${parameters.join(" ")}`, () => {
    const { status, stderr } = build(ROOT, ...parameters);
    assert.equal(status, 1);
    assert.match(stderr, /usage: node build\.ts write \| check/);
  });
}
