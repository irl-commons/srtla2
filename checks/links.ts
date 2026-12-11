// Check the ids, links and labels of the pages.

import { globSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { RULE_ID } from "../tools/rules.ts";
import { all, attribute, children, type Element, find, get, parse, text, walk } from "../web/xml.ts";
import { Mismatch } from "./mismatch.ts";

const REFERRING = ["aria-labelledby", "aria-describedby", "headers", "for"];
const TITLES = ["h2", "h3", "h4", "figcaption", "caption"];
const LOCAL = /^(?![a-z]+:)/;
// Lines of a file at a commit on GitHub: the path, the first line and the last one
const LINES = /^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[0-9a-f]{40}\/([^#]+)#L([1-9]\d*)(?:-L([1-9]\d*))?$/;

interface Page {
  root: Element;
  ids: Map<string, Element>;
}

function readPage(file: string): Page {
  const root = parse(readFileSync(file, "utf8"), "text/html");
  const named = [...walk(root)].filter((element) => element.hasAttribute("id"));
  return { root, ids: new Map(named.map((element) => [attribute(element, "id"), element])) };
}

function values(root: Element, ...names: string[]): string[] {
  const elements = [...walk(root)];
  return names
    .flatMap((name) => elements.map((element) => element.getAttribute(name)))
    .filter((value) => value !== null);
}

function difference(a: Iterable<string>, b: Iterable<string>): string[] {
  return [...new Set(a).symmetricDifference(new Set(b))];
}

function checkIds({ root, ids }: Page): void {
  const repeated = values(root, "id").filter(isRepeated);
  if (repeated.length) throw new Mismatch(`ids used twice: ${repeated}`);
  const missing = values(root, ...REFERRING)
    .flatMap((value) => value.split(/\s+/))
    .filter((id) => !ids.has(id));
  if (missing.length) throw new Mismatch(`no element with the id: ${missing}`);
  const parts = all(root, "section").flatMap((section) => all(section, "p", "li"));
  const without = parts.find((part) => !part.hasAttribute("id"));
  if (without) throw new Mismatch(`no id: ${text(without)}`);
}

function isRepeated(id: string, index: number, listed: string[]): boolean {
  return listed.indexOf(id) !== index;
}

/** The page has the IDs of the list in the same order, because other sites can link to them, and no others. */
function checkKeptIds({ ids }: Page, kept: string[]): void {
  const found = [...ids.keys()];
  if (found.join(" ") !== kept.join(" ")) {
    throw new Mismatch(`IDs on the page and in the list differ: ${difference(found, kept).join() || "the order"}`);
  }
}

/** The file in the folder that a link leads to. Links to folders lead to the index.html in them. */
export function servedFile(folder: string, pageFile: string, path: string): string {
  const target = path.startsWith("/") ? join(folder, path) : resolve(dirname(pageFile), path);
  const file = statSync(target, { throwIfNoEntry: false })?.isDirectory() ? join(target, "index.html") : target;
  if (relative(folder, file).startsWith("..") || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
    throw new Mismatch(`${pageFile}: no file for ${path}`);
  }
  return file;
}

/** The element that a link inside the pages leads to, if it names one. */
function findTarget(folder: string, pageFile: string, link: string, pages: Map<string, Page>): Element | undefined {
  const [path = "", fragment] = link.split("#").map(decodeURIComponent);
  const file = path ? servedFile(folder, pageFile, path) : pageFile;
  if (!fragment) return undefined;
  const target = pages.get(file)?.ids.get(fragment);
  if (!target) throw new Mismatch(`${pageFile}: no id for ${link}`);
  return target;
}

function checkLinks(folder: string, pageFile: string, { root }: Page, pages: Map<string, Page>): number {
  const links = values(root, "href", "src").filter((link) => LOCAL.test(link));
  for (const link of links) findTarget(folder, pageFile, link, pages);
  return links.length;
}

/** The heading or caption of a section, figure or table, or the text of another element. */
function title(element: Element): string {
  return text(all(element, ...TITLES)[0] ?? element);
}

/**
 * A link in the text has the number or the name of its target, or is the address it leads to,
 * or the start of a commit, or a submodule with the start of its pinned commit, or the lines of a file.
 */
function checkLabels(folder: string, pageFile: string, { root }: Page, pages: Map<string, Page>): void {
  const links = all(root, "main").flatMap((main) => all(main, "a"));
  let previous = "";
  for (const link of links.filter((each) => each.getAttribute("class") !== "to-contents")) {
    const label = text(link);
    const target = attribute(link, "href");
    const isRight = LOCAL.test(target)
      ? isLocalLabel(label, target, findTarget(folder, pageFile, target, pages))
      : label === target ||
        isCommitLabel(label, target) ||
        isPinLabel(label, target) ||
        isLinesLabel(label, target, previous);
    if (!isRight) throw new Mismatch(`"${label}" leads to ${target}`);
    previous = target;
  }
}

/** A link to a folder can have any words, and a link to a file its name. */
function isLocalLabel(label: string, link: string, target: Element | undefined): boolean {
  if (target) return isTitleOf(label.replace(/^Section /, ""), target);
  return label === link || link.endsWith("/") || link.endsWith(`/${label}`);
}

function isCommitLabel(label: string, link: string): boolean {
  return /^[0-9a-f]{10}$/.test(label) && new RegExp(`/(commit|tree)/${label}[0-9a-f]{30}$`).test(link);
}

/** A submodule and the start of the commit it is pinned at, leading to the tree that pins it. */
function isPinLabel(label: string, link: string): boolean {
  return (
    /^[^\s@]+ @ [0-9a-f]{10}$/.test(label) && /^https:\/\/github\.com\/[^/]+\/[^/]+\/tree\/[0-9a-f]{40}$/.test(link)
  );
}

/** The end of the path and the lines, or only the lines if the link before leads to the same file. */
function isLinesLabel(label: string, link: string, previous: string): boolean {
  const [, path, start, end = start] = LINES.exec(link) ?? [];
  const [, file, lines] = /^(?:(.+):)?(\d+(?:-\d+)?)$/.exec(label) ?? [];
  if (!path || lines !== (start === end ? start : `${start}-${end}`)) return false;
  return file ? `/${decodeURIComponent(path)}`.endsWith(`/${file}`) : sameFile(link, previous);
}

function sameFile(link: string, other: string): boolean {
  return link.replace(/#L.*/, "") === other.replace(/#L.*/, "");
}

function isTitleOf(name: string, target: Element): boolean {
  return new RegExp(`^\\[?${RegExp.escape(name)}(\\. |:|\\]|$)`).test(title(target));
}

/** Every rule has its ID as an id on the page, and no other rule is there. */
function checkRules({ root }: Page, rules: { id: string }[]): void {
  const stated = all(root, "a").filter((link) => link.getAttribute("class") === "rule" && link.hasAttribute("id"));
  const changed = difference(
    stated.map((link) => attribute(link, "id")),
    rules.map((rule) => rule.id),
  );
  if (changed.length) throw new Mismatch(`rules on the page and in requirements.json differ: ${changed}`);
}

/** The table of contents lists every section in order, except for those that have the name of a rule. */
function checkContents({ root }: Page): void {
  const entries = all(root, "nav")
    .flatMap((nav) => all(nav, "li"))
    .flatMap((item) => children(item, "a"));
  const headings = all(get(root, "body", "main"), "h2", "h3", "h4")
    .flatMap((heading) => children(heading, "a"))
    .filter((link) => !new RegExp(`^${RULE_ID}$`).test(text(link)));
  const listed = entries.map((link) => `${link.getAttribute("href")} ${text(link)}`);
  const expected = headings.map((link) => `#${link.getAttribute("id")} ${text(link)}`);
  if (listed.join("\n") !== expected.join("\n")) throw new Mismatch(`contents ${listed}\nheadings ${expected}`);
}

/** For screen readers, a drawing has its caption as its name, and the description that is expected for it. */
function checkDrawings({ root }: Page, descriptions: Record<string, string>): void {
  for (const figure of all(root, "figure").filter((each) => find(each, "svg"))) {
    const svg = get(figure, "svg");
    const title = get(svg, "title");
    const caption = get(figure, "figcaption");
    const name = text(caption);
    if (text(title) !== name) throw new Mismatch(`title "${text(title)}", caption "${name}"`);
    if (svg.getAttribute("aria-labelledby") !== title.getAttribute("id")) {
      throw new Mismatch(`"${name}" is not the name of its drawing`);
    }
    const description = attribute(svg, "aria-describedby");
    const expected = descriptions[attribute(caption, "id")];
    if (description !== expected) throw new Mismatch(`"${name}" is described by ${description}, not by ${expected}`);
  }
}

export function check(
  folder: string,
  rules: { id: string }[],
  keptIds: string[],
  descriptions: Record<string, string>,
): number {
  const root = resolve(folder);
  const files = globSync("**/*.html", { cwd: root }).map((file) => join(root, file));
  const pages = new Map(files.map((file) => [file, readPage(file)]));
  const counts = [...pages].map(([file, page]) => {
    checkIds(page);
    const count = checkLinks(root, file, page, pages);
    checkLabels(root, file, page, pages);
    checkContents(page);
    checkDrawings(page, descriptions);
    return count;
  });
  const standard = pages.get(join(root, "index.html"));
  if (!standard) throw new Mismatch("no index.html");
  checkKeptIds(standard, keptIds);
  checkRules(standard, rules);
  return counts.reduce((sum, count) => sum + count, 0);
}
