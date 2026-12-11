// Check llms.txt and the head of the pages, which repeat the title and the abstract.

import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { all, attribute, children, type Element, get, parse } from "../web/xml.ts";
import { render, split, words } from "./blocks.ts";
import { servedFile } from "./links.ts";
import { Mismatch } from "./mismatch.ts";

function only(what: string, found: Element[]): Element {
  const [first, ...more] = found;
  if (!first || more.length) throw new Mismatch(`${found.length} times ${what}, expected one`);
  return first;
}

function withValue(elements: Element[], name: string, value: string): Element[] {
  return elements.filter((element) => element.getAttribute(name) === value);
}

function compare(name: string, found: string[], expected: string[]): void {
  if (found.join(" ") !== expected.join(" ")) {
    throw new Mismatch(`${name} "${found.join(" ")}", page "${expected.join(" ")}"`);
  }
}

/** The links lead to served files, among them the Markdown version and the text file. */
function checkTargets(folder: string, site: string, targets: string[]): void {
  for (const target of targets) {
    if (!target.startsWith(site)) throw new Mismatch(`llms.txt: ${target} is not on ${site}`);
    servedFile(folder, join(folder, "llms.txt"), target.slice(site.length));
  }
  for (const file of ["index.html.md", ...globSync("draft-*.txt", { cwd: folder })]) {
    if (!targets.includes(site + file)) throw new Mismatch(`llms.txt: no link to ${file}`);
  }
}

function readPage(file: string): Element {
  return parse(readFileSync(file, "utf8"), "text/html");
}

/** The title and the abstract of a page, which its head repeats. */
function checkHead(page: Element): { title: string[]; summary: string[] } {
  const head = get(page, "head");
  const title = words(only("<h1> on the page", all(page, "h1")));
  const abstract = only("the abstract", withValue(all(page, "section"), "id", "section-abstract"));
  const summary = words(only("a paragraph of the abstract", children(abstract, "p")));
  const description = only("a description", withValue(children(head, "meta"), "name", "description"));
  compare("title in the head", words(only("<title>", children(head, "title"))), title);
  compare("description in the head", split(attribute(description, "content")), summary);
  return { title, summary };
}

export function check(folder: string): number {
  for (const file of globSync("**/index.html", { cwd: folder })) checkHead(readPage(join(folder, file)));
  const page = readPage(join(folder, "index.html"));
  const { title, summary } = checkHead(page);
  const index = render(readFileSync(join(folder, "llms.txt"), "utf8"));
  compare("title in llms.txt", words(only("<h1> in llms.txt", all(index, "h1"))), title);
  compare("summary in llms.txt", words(only("a summary in llms.txt", all(index, "blockquote"))), summary);
  const targets = all(index, "a").map((link) => attribute(link, "href"));
  const links = children(get(page, "head"), "link");
  const canonical = only("the address of the page", withValue(links, "rel", "canonical"));
  checkTargets(folder, attribute(canonical, "href"), targets);
  return targets.length;
}
