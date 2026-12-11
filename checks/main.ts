// Check the served files.
// Usage: node checks/main.ts FOLDER

import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readPackets } from "../tools/packets.ts";
import { sha256 } from "../tools/results.ts";
import { readRules } from "../tools/rules.ts";
import { DESCRIPTIONS } from "../web/page.ts";
import * as blocks from "./blocks.ts";
import * as implementations from "./implementations.ts";
import * as links from "./links.ts";
import * as markdown from "./markdown.ts";
import { Mismatch } from "./mismatch.ts";
import * as packets from "./packets.ts";
import * as summaries from "./summaries.ts";
import * as text from "./text.ts";

const KEPT_IDS = join(import.meta.dirname, "ids.txt");

function compareMarkdown(folder: string): void {
  const read = (file: string) => readFileSync(join(folder, file), "utf8");
  const [html, plain] = [read("index.html"), read("index.html.md")];
  const page = blocks.page(html);
  markdown.compare(page, blocks.markdown(plain));
  markdown.compareLinks(blocks.pageLinks(html), blocks.markdownLinks(plain));
  console.log(`ok  page and Markdown say the same: ${page.length} blocks`);
}

function main(folder: string): void {
  const read = (file: string) => readFileSync(join(folder, file), "utf8");
  const [textFile = "", ...more] = globSync("draft-*.txt", { cwd: folder });
  if (!textFile || more.length) throw new Mismatch("not one text file");
  const pageSource = read("index.html");
  const page = blocks.page(pageSource);
  const plain = blocks.markdown(read("index.html.md"));
  const requirements = "registry/requirements.json";
  const rules = readRules(join(folder, requirements));
  const registry = readPackets(join(folder, "registry/packets.json"));
  const keptIds = blocks.split(readFileSync(KEPT_IDS, "utf8"));

  compareMarkdown(folder);
  text.compare(read(textFile), markdown.withArt(page, plain), blocks.contents(pageSource));
  console.log(`ok  page and text file say the same: ${page.length} blocks`);
  console.log(`ok  table of packet types and ${packets.compare(plain, registry)} drawings match packets.json`);
  console.log(`ok  ${links.check(folder, rules, keptIds, DESCRIPTIONS)} links inside the pages`);
  console.log(`ok  ${summaries.check(folder)} links in llms.txt`);

  const companion = join(folder, "implementations");
  compareMarkdown(companion);
  console.log(
    `ok  ${implementations.check(companion, rules, sha256(read(requirements)))} differences on the page of implementations`,
  );
}

try {
  main(process.argv[2] ?? "");
} catch (error) {
  if (!(error instanceof Mismatch)) throw error;
  console.error(`failed: ${error.message}`);
  process.exitCode = 1;
}
