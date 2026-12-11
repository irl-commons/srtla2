// The list of all rules in the draft, for registry/requirements.json.

import { readFileSync } from "node:fs";
import { all, children, type Element, get, isElement, parse, text } from "../web/xml.ts";

export const RULE_ID = "[A-Z]+-\\d\\d";
const LEVEL = /\b(MUST NOT|MUST|SHOULD NOT|SHOULD|MAY)\b/g;
// Text that states no rule
const QUOTED = /"[^"]*"|`[^`]*`/g;
const SUBJECT = /^(?:[^.]*? )?(?:A|The|An) (sender|receiver|program|ACK|answer)\b/;
const ROLES: Record<string, string> = { ACK: "receiver", answer: "receiver", program: "both" };

export interface Rule {
  id: string;
  level: string;
  for: string;
  section: string;
  outside_test: boolean;
  text: string;
}

/** The text of a paragraph. A link to another part is written as {name}. */
function paragraphText(element: Element): string {
  const parts = [...element.childNodes].map((node) => {
    if (!isElement(node)) return text(node);
    if (node.localName === "xref") return `{${node.getAttribute("target")}}`;
    return node.localName === "tt" ? `\`${text(node)}\`` : text(node);
  });
  return parts.join("").replace(/\s+/g, " ").trim();
}

function sentences(section: Element): string[] {
  const paragraphs = children(section, "t", "ul", "ol", "dl").flatMap((block) => all(block, "t"));
  return paragraphs.flatMap((paragraph) => paragraphText(paragraph).split(/(?<=[.)]) (?=[A-Z{])/));
}

function role(sentence: string): string {
  const subject = SUBJECT.exec(sentence)?.[1];
  if (!subject) throw new Error(`no sender, receiver or program in: ${sentence}`);
  return ROLES[subject] ?? subject;
}

/** The rules that a sentence states. */
function rulesIn(sentence: string, section: string, withoutTest: Set<string>): Rule[] {
  const ids = sentence.match(new RegExp(`(?<=\\()${RULE_ID}(?=\\))`, "g")) ?? [];
  const levels = sentence.replace(QUOTED, "").match(LEVEL) ?? [];
  if (ids.length !== levels.length) throw new Error(`levels and IDs differ: ${sentence}`);
  const text = sentence.replaceAll(new RegExp(` ?\\(${RULE_ID}\\)`, "g"), "").trim();
  return ids.map((id, index) => {
    const level = levels[index] ?? "";
    return { id, level, for: role(text), section, outside_test: !withoutTest.has(id), text };
  });
}

/** The rules that the appendix lists as "without an outside test". */
function unobservable(root: Element): Set<string> {
  const section = all(root, "section").find((element) => element.getAttribute("anchor") === "untested");
  const terms = section ? all(section, "dt").map(text).join(" ") : "";
  return new Set(terms.match(new RegExp(RULE_ID, "g")));
}

export function collect(source: string): Rule[] {
  const root = parse(source);
  const withoutTest = unobservable(root);
  const rules = all(root, "section").flatMap((section) => {
    const name = text(get(section, "name"));
    return sentences(section).flatMap((sentence) => rulesIn(sentence, name, withoutTest));
  });
  verify(rules, withoutTest);
  return rules.sort((a, b) => (a.id < b.id ? -1 : 1));
}

function verify(rules: Rule[], withoutTest: Set<string>): void {
  const ids = new Set(rules.map((rule) => rule.id));
  if (ids.size !== rules.length) throw new Error("an ID is used twice");
  if (!withoutTest.isSubsetOf(ids)) throw new Error("unknown IDs in the list of rules without an outside test");
  if (rules.some((rule) => rule.text.includes("{"))) throw new Error("a rule needs a reference to be understood");
}

export function readRules(file: string): Rule[] {
  return JSON.parse(readFileSync(file, "utf8"));
}
