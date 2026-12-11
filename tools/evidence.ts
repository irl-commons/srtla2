// Find what names a program on the page of implementations without evidence for it.

import { all, type Element, find, get, plain } from "../web/xml.ts";
import type { Evidence, Implementations } from "./implementations.ts";
import type { Results } from "./results.ts";
import { RULE_ID } from "./rules.ts";

// "irlserver (C++ and Rust)" names two programs
const TWO = /(\S+) \((\S+) and (\S+)\)/g;

/** The names in a text, each with the programs and libraries that have it. */
function named(text: string, ids: Map<string, string[]>): string[][] {
  const names = [...ids.keys()].sort((a, b) => b.length - a.length).map(RegExp.escape);
  const pattern = new RegExp(`(?<![\\w/.-])(?:${names.join("|")})(?![\\w/]|-\\w)`, "g");
  const found = text.replace(TWO, "$1 ($2), $1 ($3)").match(pattern) ?? [];
  return [...new Set(found)].map((name) => ids.get(name) ?? []);
}

function idsByName({ programs, without_source, libraries }: Implementations): Map<string, string[]> {
  const names = [
    ...[...programs, ...without_source, ...libraries].map(({ id, name }) => ({ id, name })),
    ...programs.flatMap(({ id, receiver_name }) => (receiver_name ? [{ id, name: receiver_name }] : [])),
  ];
  const groups = Map.groupBy(names, ({ name }) => name);
  return new Map([...groups].map(([name, same]) => [name, same.map(({ id }) => id)]));
}

/** The names, where the name of a program stands only for programs, also if a library has the same name. */
function programIdsByName(data: Implementations): Map<string, string[]> {
  const ids = idsByName({ ...data, libraries: [] });
  for (const [name, same] of idsByName(data)) if (!ids.has(name)) ids.set(name, same);
  return ids;
}

// The section whose evidence is in the test results
const DIVERGENCES = "divergences";
// "5 of the 6 senders tested"
const COUNT = /\b(\d+) of the (\d+) (sender|receiver)s tested\b/g;
const RULE_LINK = new RegExp(`^\\.\\./#(${RULE_ID})$`);
// The end of a sentence: "for 9.65 s. After that", but not "v4.2.0"
const SENTENCE = /(?<=\.)\s+/;

function divergences(root: Element): Element[] {
  return all(get(root, "middle"), "section").filter((section) => section.getAttribute("anchor") === DIVERGENCES);
}

/** The paragraphs, and the tables that are written by hand, except those whose evidence is in the test results. */
function parts(root: Element): Element[] {
  const middle = get(root, "middle");
  const tested = new Set(divergences(root).flatMap((section) => all(section, "t")));
  const paragraphs = all(middle, "t").filter((part) => !tested.has(part));
  return [...paragraphs, ...all(middle, "table").filter((table) => find(table, "tbody"))];
}

function words(part: Element): string {
  const isTable = part.localName === "table";
  return (isTable ? all(part, "th", "td") : [part]).map(plain).join(" | ");
}

/**
 * Every part that names a program has its lines or says that it only mentions it, and all evidence belongs to a part.
 * The parts of the section of common divergences have their evidence in the test results.
 */
export function checkEvidence(root: Element, data: Implementations, results?: Results): void {
  checkDivergences(root, data, results);
  const ids = idsByName(data);
  const anchors = parts(root).map((part) => {
    const anchor = part.getAttribute("anchor") ?? "";
    for (const same of named(words(part), ids)) requireEvidence(data.evidence, anchor, same, words(part));
    return anchor;
  });
  const unused = Object.keys(data.evidence.lines).filter((anchor) => !anchors.includes(anchor));
  if (unused.length) throw new Error(`evidence for no part of the page: ${unused}`);
}

function requireEvidence(evidence: Evidence, anchor: string, same: string[], text: string): void {
  const { lines, mentions } = evidence;
  const isKnown = same.some((id) => lines[anchor]?.[id] || mentions[anchor]?.includes(id));
  if (!isKnown) throw new Error(`no evidence of ${same.join(" or ")} for: ${text}`);
}

/**
 * Each part of the section of common divergences that names a program counts the programs tested in a role on the rule
 * that it leads to first, and those with the verdict fail, which the tables show as "not followed" for a SHOULD rule.
 * It names every program with that verdict, and only programs with a result.
 * A sentence that names a program with that verdict names no program without it.
 * A program is tested on the rule if the results have a verdict for it, also "inconclusive".
 */
function checkDivergences(root: Element, data: Implementations, results: Results | undefined): void {
  const ids = programIdsByName(data);
  for (const part of divergences(root).flatMap((section) => all(section, "t"))) {
    const text = plain(part);
    const counts = [...text.matchAll(COUNT)];
    if (!counts.length) {
      if (named(text, ids).length) throw new Error(`names a program but no count: ${text}`);
      continue;
    }
    if (!results) throw new Error(`no test results for: ${text}`);
    const [[, failing, tested, role = ""] = [], ...more] = counts;
    const [, rule = ""] = RULE_LINK.exec(all(part, "eref")[0]?.getAttribute("target") ?? "") ?? [];
    if (more.length || !rule) throw new Error(`not one rule and one count: ${text}`);
    const same = (id: string) =>
      (role === "receiver" && data.programs.find((program) => program.id === id)?.same_receiver) || id;
    const verdicts = verdictsOn(results, rule, role, same);
    const failed = [...verdicts].flatMap(([id, verdict]) => (verdict === "fail" ? [id] : []));
    if (Number(failing) !== failed.length || Number(tested) !== verdicts.size) {
      throw new Error(
        `${failed.length} of the ${verdicts.size} ${role}s tested have the verdict fail on ${rule}: ${text}`,
      );
    }
    const shown = named(text, ids).map((names) => names.map(same));
    const unknown = shown.find((names) => !names.some((id) => verdicts.has(id)));
    if (unknown) throw new Error(`no result of ${unknown.join(" or ")} on ${rule}: ${text}`);
    const missing = failed.filter((id) => !shown.some((names) => names.includes(id)));
    if (missing.length) throw new Error(`does not name ${missing}, with the verdict fail on ${rule}: ${text}`);
    for (const sentence of text.split(SENTENCE)) {
      const groups = named(sentence, ids).map((names) => names.map(same));
      const hasFailed = (names: string[]) => names.some((id) => failed.includes(id));
      const other = groups.some(hasFailed) && groups.find((names) => !hasFailed(names));
      if (other)
        throw new Error(`names ${other.join(" or ")} beside programs with the verdict fail on ${rule}: ${text}`);
    }
  }
}

/** The verdict of each program in the role on the rule. Programs with the same receiver count once. */
function verdictsOn(results: Results, rule: string, role: string, same: (id: string) => string): Map<string, string> {
  const verdicts = new Map<string, string>();
  for (const result of results.results.filter((each) => each.rule === rule && each.role === role)) {
    const id = same(result.program);
    if ((verdicts.get(id) ?? result.verdict) !== result.verdict) throw new Error(`other verdicts of ${id} on ${rule}`);
    verdicts.set(id, result.verdict);
  }
  return verdicts;
}
