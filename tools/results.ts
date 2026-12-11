// The results of the tests of the programs. They come as a file with its digest, or not at all.
// Next to them are the labels of the undecided results, also with a digest.

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { isCommit, isDay, isRepository, nameInRole, type Program } from "./implementations.ts";
import type { Rule } from "./rules.ts";

export const RESULTS = "results.json";
export const LABELS = "labels.json";
const VERDICTS = ["pass", "fail", "inconclusive"];
const LABEL_KINDS = ["not observable", "not exercised", "blocked", "measured"];

/** The one rule whose results only record counts, and how many REG2 the tests send for it in each trial. */
export const RECORDED = { rule: "SEC-06", sent: 2000 };

export interface Result {
  program: string;
  role: string;
  commit: string;
  rule: string;
  verdict: string;
  date: string;
  runs: number;
}

/** What one trial of a result that only records counts counted. */
export interface Measurement {
  sent: number;
  answered: number;
  drops_from_second: number | null;
  answered_after_pause: boolean;
  slow_seconds: number[];
}

/** Why the tests could not tell whether a program follows a rule. */
export interface Label {
  program: string;
  role: string;
  rule: string;
  label: string;
  /** For "blocked": the failed rules that the tests of this rule build on. */
  blocked_by?: string[];
  /** For "not exercised" and "measured": the earliest exit of the program, in seconds after the start of its trial. */
  exits_after_seconds?: number;
  /** For "measured": the counts of each trial that finished, in the order of the trials. */
  measurements?: Measurement[];
}

export interface Results {
  /** The tests, and the SHA-256 hash of the list of rules that they test. */
  tests: { repository: string; commit: string; spec: string };
  results: Result[];
  /** The labels of undecided results, from labels.json. */
  labels?: Label[];
}

/** What the results refer to. */
export interface Tested {
  programs: Program[];
  rules: Rule[];
  /** The SHA-256 hash of registry/requirements.json. */
  spec: string;
}

type Fields = Record<string, (value: unknown) => boolean>;

const isText = (value: unknown) => typeof value === "string" && value !== "";
const isCount = (value: unknown) => Number.isInteger(value) && Number(value) >= 0;
const TESTS: Fields = { repository: isRepository, commit: isCommit, spec: isText };
const RESULT: Fields = {
  program: isText,
  role: isText,
  commit: isCommit,
  rule: isText,
  verdict: (value) => VERDICTS.some((verdict) => verdict === value),
  date: isDay,
  runs: (value) => Number.isInteger(value) && Number(value) > 0,
};
const LABELS_FILE: Fields = { tests: () => true, results_sha256: isText, labels: Array.isArray };
const LABEL: Fields = {
  program: isText,
  role: isText,
  rule: isText,
  label: (value) => LABEL_KINDS.some((kind) => kind === value),
};
const MEASUREMENT: Fields = {
  sent: isCount,
  answered: isCount,
  drops_from_second: (value) => value === null || isCount(value),
  answered_after_pause: (value) => typeof value === "boolean",
  slow_seconds: (value) => Array.isArray(value) && value.every(isCount),
};

// A byte order mark stays in the text, so that JSON.parse refuses it.
const UTF8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

export function sha256(content: string | Uint8Array): string {
  return createHash("sha256").update(content).digest("hex");
}

/** The text of the results or of their labels, which have to be UTF-8. */
export function decodeResults(bytes: Uint8Array, name = RESULTS): string {
  try {
    return UTF8.decode(bytes);
  } catch {
    throw new Error(`${name} is not UTF-8`);
  }
}

/** The results and their labels, if the bytes of each file have the hash in the line that sha256sum writes for it. */
export function readResults(folder: string, tested: Tested): Results | undefined {
  if (!existsSync(join(folder, RESULTS))) return undefined;
  return parseLabelled(readDigested(folder, RESULTS), readDigested(folder, LABELS), tested);
}

function readDigested(folder: string, name: string): Uint8Array {
  const file = join(folder, name);
  if (!existsSync(file)) throw new Error(`${RESULTS} without ${name}`);
  const bytes = readFileSync(file);
  if (readFileSync(join(folder, `${name}.sha256`), "utf8") !== `${sha256(bytes)}  ${name}\n`) {
    throw new Error(`${name}.sha256 is not what sha256sum writes for ${name}`);
  }
  return bytes;
}

/** The results with the labels of their undecided results. */
export function parseLabelled(results: Uint8Array, labels: Uint8Array, tested: Tested): Results {
  const parsed = parseResults(decodeResults(results), tested);
  return { ...parsed, labels: parseLabels(decodeResults(labels, LABELS), parsed, sha256(results)) };
}

export function parseResults(content: string, tested: Tested): Results {
  const results: unknown = JSON.parse(content);
  requireFields(results, { tests: () => true, results: Array.isArray });
  const { tests, results: listed } = results as Results;
  requireFields(tests, TESTS);
  if (tests.spec !== tested.spec) throw new Error(`results for other rules: ${tests.spec}`);
  for (const result of listed) {
    requireFields(result, RESULT);
    const problem = findProblem(result, tested);
    if (problem) throw new Error(`${problem}: ${JSON.stringify(result)}`);
  }
  if (!inOrder(listed)) throw new Error("results not in order");
  return { tests, results: listed };
}

/**
 * The labels of the results: each belongs to an inconclusive result, and a label "blocked" names only rules
 * that the program failed in its role.
 */
export function parseLabels(content: string, results: Results, digest: string): Label[] {
  const file: unknown = JSON.parse(content);
  requireFields(file, LABELS_FILE);
  const { tests, results_sha256, labels } = file as { tests: unknown; results_sha256: string; labels: Label[] };
  if (!isDeepStrictEqual(tests, results.tests) || results_sha256 !== digest) {
    throw new Error(`${LABELS} for other results`);
  }
  for (const label of labels) {
    requireFields(label, labelFields(label));
    const problem = findLabelProblem(label, results);
    if (problem) throw new Error(`${problem}: ${JSON.stringify(label)}`);
  }
  if (!inOrder(labels)) throw new Error("labels not in order");
  return labels;
}

const key = ({ program, role, rule }: { program: string; role: string; rule: string }) => `${program} ${role} ${rule}`;

/** Sorted by program, role and rule, each once. */
function inOrder(list: { program: string; role: string; rule: string }[]): boolean {
  const keys = list.map(key);
  return keys.every((each, index) => !index || each > (keys[index - 1] ?? ""));
}

/** The value is an object that has these fields, and no others. */
function hasFields(value: unknown, fields: Fields): boolean {
  const names = Object.keys(fields);
  const found = Object.entries(value ?? {});
  const isObject = typeof value === "object" && found.length === names.length;
  return isObject && names.every((name) => found.some(([other, content]) => other === name && fields[name]?.(content)));
}

function requireFields(value: unknown, fields: Fields): void {
  if (!hasFields(value, fields)) throw new Error(`not the fields ${Object.keys(fields)}: ${JSON.stringify(value)}`);
}

/** The fields of a label, with those that belong to its kind. */
function labelFields(value: unknown): Fields {
  const label: Record<string, unknown> = typeof value === "object" && value ? { ...value } : {};
  const exit: Fields =
    ["not exercised", "measured"].includes(String(label.label)) && "exits_after_seconds" in label
      ? { exits_after_seconds: (seconds) => typeof seconds === "number" && seconds >= 0 }
      : {};
  if (label.label === "blocked") {
    return { ...LABEL, blocked_by: (rules) => Array.isArray(rules) && rules.length > 0 && rules.every(isText) };
  }
  if (label.label === "measured") {
    return {
      ...LABEL,
      ...exit,
      measurements: (counts) =>
        Array.isArray(counts) && counts.length > 0 && counts.every((each) => hasFields(each, MEASUREMENT)),
    };
  }
  return { ...LABEL, ...exit };
}

function findLabelProblem(label: Label, { results }: Results): string | undefined {
  const result = (rule: string) => results.find((each) => key(each) === key({ ...label, rule }));
  const labelled = result(label.rule);
  if (labelled?.verdict !== "inconclusive") return "a label of no inconclusive result";
  const blocked = label.blocked_by ?? [];
  if (
    blocked.some((rule, index) => result(rule)?.verdict !== "fail" || (index && rule <= (blocked[index - 1] ?? "")))
  ) {
    return "blocked by rules that the program did not fail, or not in order";
  }
  const { measurements } = label;
  const isRecorded = (counts: Measurement[]) =>
    label.rule === RECORDED.rule &&
    counts.length <= labelled.runs &&
    counts.every(({ sent, answered }) => sent === RECORDED.sent && answered <= sent);
  if (measurements && !isRecorded(measurements)) {
    return `not the counts of ${RECORDED.sent} REG2 in trials of ${RECORDED.rule}`;
  }
  return undefined;
}

function findProblem(result: Result, { programs, rules }: Tested): string | undefined {
  const program = programs.find(({ id }) => id === result.program);
  const rule = rules.find(({ id }) => id === result.rule);
  if (!program?.roles.includes(result.role)) return "unknown program or role";
  if (!rule) return "unknown rule";
  if (rule.for !== result.role && rule.for !== "both") return "a rule for another role";
  if (![program.commit, program.tested_commit].includes(result.commit)) return "unknown commit";
  return undefined;
}

/** The verdicts of a role, with rules in rows and programs in columns, and the labels of undecided results. */
export function resultRows(
  { results, labels = [] }: Results,
  { programs, rules }: Omit<Tested, "spec">,
  role: string,
): string[][] {
  const ofRole = results.filter((result) => result.role === role);
  const tested = programs.filter(({ id }) => ofRole.some(({ program }) => program === id));
  const testedRules = rules.filter(({ id }) => ofRole.some(({ rule }) => rule === id));
  if (!testedRules.length) return [];
  const cell = ({ id, level }: Rule, program: Program) => {
    const result = ofRole.find((each) => each.rule === id && each.program === program.id);
    const label = labels.find((each) => each.role === role && each.rule === id && each.program === program.id);
    return label && result ? labelWord(label, result.runs) : verdictWord(result?.verdict ?? "", level);
  };
  return [
    ["Rule", "Level", ...tested.map((program) => nameInRole(program, role))],
    ...testedRules.map((rule) => [rule.id, rule.level, ...tested.map((program) => cell(rule, program))]),
  ];
}

/**
 * Why the tests could not tell whether the program follows the rule. Recorded counts are those of the trials
 * that finished, with how many of the trials those are if some did not finish.
 */
function labelWord({ label, blocked_by = [], exits_after_seconds, measurements }: Label, runs: number): string {
  if (label === "blocked") return `blocked by ${listed(blocked_by)}`;
  const exit = exits_after_seconds === undefined ? "" : `exited after ${exits_after_seconds.toFixed(1)} s`;
  if (!measurements) return exit ? `${label} (${exit})` : label;
  const counts = measurements.map(({ answered }) => answered).join(", ");
  const trials = measurements.length < runs ? ` in ${measurements.length} of ${runs} trials` : "";
  return `recorded only (answered: ${counts}${trials}${exit && `; ${exit}`})`;
}

function listed(items: string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items.join("");
}

/** A failed SHOULD rule is "not followed", because a program can have good reasons not to follow it. */
function verdictWord(verdict: string, level: string): string {
  return verdict === "fail" && level.startsWith("SHOULD") ? "not followed" : verdict;
}

/** The failed rules of each program in its role, as "program role rule", with the word that the tables show. */
export function failures(results: Results | undefined, rules: Rule[]): Map<string, string> {
  const failed = (results?.results ?? []).filter(({ verdict }) => verdict === "fail");
  return new Map(
    failed.flatMap(({ program, role, rule, verdict }) => {
      const level = rules.find(({ id }) => id === rule)?.level;
      return level ? [[`${program} ${role} ${rule}`, verdictWord(verdict, level)]] : [];
    }),
  );
}
