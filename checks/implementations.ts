// Check that the page of implementations shows its JSON files, and needs no file outside of its folder.

import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import {
  FILES,
  type Implementations,
  itemsByRule,
  type Piece,
  readImplementations,
  type Source,
} from "../tools/implementations.ts";
import { failures, LABELS, parseLabelled, RESULTS, type Results, resultRows, type Tested } from "../tools/results.ts";
import { RULE_ID, type Rule } from "../tools/rules.ts";
import { all, attribute, children, type Element, find, get, parse, plain, walk } from "../web/xml.ts";
import { Mismatch } from "./mismatch.ts";

const CORRECTIONS = "https://github.com/irl-commons/srtla2/issues";
const STYLE = "style.css";
const IMPLEMENTATIONS_STYLE = readFileSync(new URL("../web/implementations.css", import.meta.url), "utf8");
// The links in the head that load no file
const ABOUT = ["alternate", "canonical", "license"];

function links(element: Element, name = "a"): string[] {
  return all(element, name).flatMap((link) => link.getAttribute("href") ?? []);
}

/** Some table has a row with the program, its commit and its date. */
function checkSource(rows: Element[], { name, repository, commit, date }: Source): void {
  const isShown = rows.some((row) => {
    const cells = all(row, "th", "td").map(plain);
    return cells[0] === name && cells.at(-1) === date && links(row).includes(`${repository}/tree/${commit}`);
  });
  if (!isShown) throw new Mismatch(`no row with the commit and the date of ${name}`);
}

type Item = [text: string, links: string[]];

/** The items of each section that has the name of a rule, and leads to it. */
function shownDifferences(root: Element): [rule: string, items: Item[]][] {
  const sections = all(root, "section").filter((section) => new RegExp(`^${RULE_ID}$`).test(heading(section)));
  return sections.map((section) => {
    const rule = heading(section);
    if (links(get(section, "p"))[0] !== `../#${rule}`) throw new Mismatch(`no link to the rule ${rule}`);
    return [rule, all(section, "li").map((item): Item => [plain(item), links(item)])];
  });
}

function shownItem(pieces: Piece[]): Item {
  const words = pieces.map((piece) => (typeof piece === "string" ? piece : piece.label)).join("");
  const targets = pieces.flatMap((piece) => (typeof piece === "string" ? [] : [piece.target]));
  return [words.trim().replace(/\s+/g, " "), targets];
}

function heading(section: Element): string {
  return all(section, "h2", "h3").map(plain)[0] ?? "";
}

function checkDifferences(root: Element, data: Implementations, failed: Map<string, string>): void {
  const shown = shownDifferences(root);
  const expected = [...itemsByRule(data, failed)].map(([rule, items]): [string, Item[]] => [
    rule,
    items.map(shownItem),
  ]);
  const [rule] =
    [...shown, ...expected].find(([id]) => {
      const [ours, theirs] = [shown, expected].map((listed) => listed.filter(([other]) => other === id));
      return !isDeepStrictEqual(ours, theirs);
    }) ?? [];
  if (rule) throw new Mismatch(`the differences from ${rule} are not those in differences.json`);
}

/** A reader finds each part that evidence.json names, by its id. */
function checkEvidence(root: Element, { evidence }: Implementations): void {
  const ids = [...walk(root)].map((element) => element.getAttribute("id"));
  const missing = Object.keys(evidence.lines).filter((id) => !ids.includes(id));
  if (missing.length) throw new Mismatch(`evidence for no part of the page: ${missing}`);
}

/** The results that the folder serves, if any, with their labels. */
function servedResults(folder: string, tested: Tested): Results | undefined {
  const [results, labels] = [join(folder, RESULTS), join(folder, LABELS)];
  if (!existsSync(results)) return undefined;
  if (!existsSync(labels)) throw new Mismatch(`${RESULTS} without ${LABELS}`);
  return parseLabelled(readFileSync(results), readFileSync(labels), tested);
}

/** The page shows the verdicts in the results and leads to the tests, or there are no results at all. */
function checkResults(root: Element, results: Results | undefined, tested: Tested): void {
  const [section, ...more] = all(root, "section").filter((each) => find(each, "h2")?.getAttribute("id") === "results");
  if (Boolean(results) !== Boolean(section) || more.length) throw new Mismatch("results on one side only");
  if (!section || !results) return;
  const { repository, commit } = results.tests;
  const [tests, source] = links(get(section, "p"));
  if (tests !== repository || source !== `${repository}/tree/${commit}`) throw new Mismatch(`other tests: ${tests}`);
  const shown = all(section, "table").map((table) => all(table, "tr").map((row) => all(row, "th", "td").map(plain)));
  const expected = ["receiver", "sender"].map((role) => resultRows(results, tested, role));
  const filled = expected.filter((rows) => rows.length);
  if (!isDeepStrictEqual(shown, filled)) throw new Mismatch("the results are not those in results.json");
}

/**
 * The files of the page are those that belong to it.
 * Its style sheet is that of the standard with the rules of the page after it.
 */
function checkFiles(folder: string, hasResults: boolean): void {
  const expected = ["index.html", "index.html.md", STYLE, ...FILES, ...(hasResults ? [RESULTS, LABELS] : [])];
  const found = globSync("**", { cwd: folder }).filter((file) => file !== ".");
  const other = [...new Set(found).symmetricDifference(new Set(expected))];
  if (other.length) throw new Mismatch(`files of the page missing or too many: ${other}`);
  const [ours, theirs] = [folder, join(folder, "..")].map((path) => readFileSync(join(path, STYLE), "utf8"));
  if (ours !== `${theirs}\n${IMPLEMENTATIONS_STYLE}`)
    throw new Mismatch("not the style sheet of the standard with that of the page");
}

/** The folder can have a password of its own: the page loads only the style sheet in it, and has no script. */
function checkLoaded(root: Element): void {
  const head = children(get(root, "head"));
  const loading = [
    ...head.filter((element) => !["meta", "title", "link"].includes(element.localName ?? "")),
    ...head.filter((element) => element.hasAttribute("http-equiv")),
    ...all(root, "script", "img", "iframe", "object", "embed", "style"),
  ];
  if (loading.length) throw new Mismatch(`the page has <${loading[0]?.localName}>`);
  const loaded = head
    .filter((element) => element.localName === "link" && !ABOUT.includes(attribute(element, "rel")))
    .map((link) => `${attribute(link, "rel")} ${attribute(link, "href")}`);
  if (loaded.join() !== `stylesheet ${STYLE}`) throw new Mismatch(`the page loads ${loaded}`);
}

export function check(folder: string, rules: Rule[], spec: string): number {
  const root = parse(readFileSync(join(folder, "index.html"), "utf8"), "text/html");
  const data = readImplementations(folder, rules);
  const rows = all(root, "tr");
  const sources = [...data.programs, ...data.without_source, ...data.libraries];
  for (const source of sources) checkSource(rows, source);
  const tested = { programs: data.programs, rules, spec };
  const results = servedResults(folder, tested);
  checkResults(root, results, tested);
  checkDifferences(root, data, failures(results, rules));
  checkEvidence(root, data);
  if (!links(get(root, "body", "main")).includes(CORRECTIONS)) throw new Mismatch("no address for corrections");
  checkFiles(folder, Boolean(results));
  checkLoaded(root);
  return data.differences.length;
}
