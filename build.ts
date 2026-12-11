// Write or check every generated file except the plain text, and put the served files into build/www.
// Usage: node build.ts write | check

import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { checkEvidence } from "./tools/evidence.ts";
import { FILES, readImplementations } from "./tools/implementations.ts";
import { readPackets } from "./tools/packets.ts";
import { LABELS, RESULTS, readResults, sha256 } from "./tools/results.ts";
import { collect } from "./tools/rules.ts";
import { fillDraft } from "./tools/tables.ts";
import { build, checkVectors } from "./tools/vectors.ts";
import { loadImplementations } from "./web/implementations.ts";
import { files, implementationFiles } from "./web/site.ts";
import { parse } from "./web/xml.ts";

const NAME = "draft-pjeweb-srtla2";
const DRAFT = `${NAME}.xml`;
const PACKETS = "registry/packets.json";
const IMPLEMENTATIONS = "implementations";
const SERVED = "build/www";

const [command, ...more] = process.argv.slice(2);
if ((command !== "write" && command !== "check") || more.length) throw new Error("usage: node build.ts write | check");

process.chdir(import.meta.dirname);
const source = readFileSync(DRAFT, "utf8");
const vectors = build();
const rules = collect(source);
checkVectors(readPackets(PACKETS), vectors);

const programs = readImplementations(IMPLEMENTATIONS, rules);
const requirements = `${JSON.stringify(rules, null, 1)}\n`;
const results = readResults(IMPLEMENTATIONS, { programs: programs.programs, rules, spec: sha256(requirements) });
const companion = readFileSync(join(IMPLEMENTATIONS, "page.xml"), "utf8");
checkEvidence(parse(companion), programs, results);

const draft = fillDraft(source, vectors, rules);
const companionPage = loadImplementations(companion, programs, rules, results);
const made = new Map([
  [DRAFT, draft],
  ["registry/requirements.json", requirements],
  ["vectors/vectors.json", `${JSON.stringify(vectors, null, 1)}\n`],
  ...inFolder("site", files(draft)),
  ...inFolder(join("site", IMPLEMENTATIONS), implementationFiles(companionPage, programs)),
]);
for (const [file, content] of made) {
  if (command === "write") {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  } else if (readFileSync(file, "utf8") !== content) {
    throw new Error(`${file} is not up to date, run "npm run build"`);
  }
}
console.log(`ok  ${vectors.length} test packets, ${rules.length} rules and ${made.size} files`);

rmSync(SERVED, { recursive: true, force: true });
const data = [...FILES, ...(results ? [RESULTS, LABELS] : [])].map((name) => join(IMPLEMENTATIONS, name));
const copied = [PACKETS, ...data, "LICENSE", "LICENSE-CONTENT"];
for (const file of [...made.keys(), join("site", `${NAME}.txt`), ...copied]) {
  cpSync(file, join(SERVED, file.replace(/^site\//, "")));
}

function inFolder(folder: string, content: Record<string, string>): [string, string][] {
  return Object.entries(content).map(([name, text]) => [join(folder, name), text]);
}
