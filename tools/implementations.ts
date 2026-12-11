// What the JSON files in implementations/ say about the programs, for the page of implementations.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { isDate } from "../web/references.ts";
import type { Rule } from "./rules.ts";

export const ROLES = ["sender", "receiver"] as const;
const ROLES_OF_PROGRAMS = [["sender"], ["receiver"], ["sender", "receiver"], ["relay"]];
export const FIELDS = {
  receiver: [
    "link_timeout",
    "links",
    "groups",
    "empty_group",
    "padding",
    "keepalive_answer",
    "own_keepalive",
    "nak_to",
    "repeat_reg1",
    "family",
  ],
  sender: ["link_timeout", "first", "keepalive", "all_dead", "reg_err", "family"],
};
export const FILES = ["programs.json", "differences.json", "srt-libraries.json", "evidence.json"];
const KINDS = ["separate", "derived", "launcher"];
const COMMIT = /^[0-9a-f]{40}$/;
const REPOSITORY = /^https:\/\/[\w.-]+(\/[\w.-]+)+$/;
// A line of a file, a commit, or a submodule at its path with the commit that the program pins it at
const LINE = /^([^\s:][^:]*:[1-9]\d*|[0-9a-f]{40}|[^\s:@]+@[0-9a-f]{40})$/;
const PIN = /^([^\s:@]+)@([0-9a-f]{40})$/;

export type Role = (typeof ROLES)[number];

/** A statement about a program and the lines of its source code that show it. */
export interface Statement {
  text: string;
  lines: string[];
}

export interface Source {
  id: string;
  name: string;
  repository: string;
  commit: string;
  date: string;
  lines: string[];
}

export interface Program extends Source {
  roles: string[];
  language: string;
  license: string;
  kind: string;
  based_on?: string;
  /** The name of its receiver, if it is another one. */
  receiver_name?: string;
  /** The program whose receiver it has, so that a count of receivers counts both once. */
  same_receiver?: string;
  /** The commit that the tests ran, if it is another one. */
  tested_commit?: string;
  build?: string;
  /** Text below the tables of test results, on the results of this program. */
  results_note?: string;
  receiver?: Record<string, Statement>;
  sender?: Record<string, Statement>;
}

export interface Difference extends Statement {
  rule: string;
  program: string;
  role: string;
}

export interface Library extends Source {
  version: string;
  setting: string;
  first_nak: string;
  repeated_nak: string;
}

export interface LibraryUse {
  program: string;
  role: string;
  library: string;
  settings: string;
  lines: string[];
}

export interface Evidence {
  /** The lines of each program for each part of the page. */
  lines: Record<string, Record<string, string[]>>;
  /** The programs that a part only mentions, with no statement about their source code. */
  mentions: Record<string, string[]>;
}

export interface Implementations {
  date: string;
  programs: Program[];
  without_source: Source[];
  differences: Difference[];
  libraries: Library[];
  uses: LibraryUse[];
  evidence: Evidence;
}

export function readImplementations(folder: string, rules: Rule[]): Implementations {
  const read = (file: string) => JSON.parse(readFileSync(join(folder, file), "utf8"));
  const data: Implementations = {
    ...read("programs.json"),
    differences: read("differences.json"),
    ...read("srt-libraries.json"),
    evidence: read("evidence.json"),
  };
  verify(data, rules);
  return data;
}

function require(condition: unknown, problem: string): asserts condition {
  if (!condition) throw new Error(problem);
}

function matches(value: unknown, pattern: RegExp): boolean {
  return typeof value === "string" && pattern.test(value);
}

export function isCommit(value: unknown): boolean {
  return matches(value, COMMIT);
}

/** The path and the pinned commit of a submodule, as in "srt@" and the full commit. */
export function pin(line: string): { path: string; commit: string } | undefined {
  const [, path, commit] = PIN.exec(line) ?? [];
  return path && commit ? { path, commit } : undefined;
}

export function isRepository(value: unknown): boolean {
  return matches(value, REPOSITORY);
}

export function isDay(value: unknown): boolean {
  return matches(value, /^.{10}$/) && isDate(String(value));
}

export function verify(data: Implementations, rules: Rule[]): void {
  const { programs, without_source, libraries, differences, uses, evidence } = data;
  const sources = [...programs, ...without_source, ...libraries];
  require(isDate(data.date), `not a date: ${data.date}`);
  requireOnce(programs.map(({ name }) => name));
  requireOnce(differences.map(({ rule, program, role, text }) => [rule, program, role, text].join(" ")));
  for (const listed of [programs, without_source, libraries]) requireOnce(listed.map(({ id }) => id));
  for (const source of sources) verifySource(source, data.date);
  for (const program of programs) verifyProgram(program);
  for (const program of programs) verifySameReceiver(program, programs);
  for (const difference of differences) verifyDifference(difference, programs, rules);
  for (const use of uses) verifyUse(use, programs);
  verifyEvidence(evidence, sources);
}

function requireOnce(values: string[]): void {
  const repeated = values.filter((value, index) => values.indexOf(value) !== index);
  require(!repeated.length, `twice: ${repeated}`);
}

function verifyLines(lines: string[], owner: string): void {
  require(Array.isArray(lines) && lines.length, `no evidence: ${owner}`);
  for (const line of lines) require(matches(line, LINE), `not a line of a file: ${line}, ${owner}`);
}

function verifySource({ name, repository, commit, date, lines }: Source, latest: string): void {
  require(name, "a program without a name");
  require(isRepository(repository), `not a repository: ${repository}, ${name}`);
  require(isCommit(commit), `not a commit: ${commit}, ${name}`);
  require(isDay(date) && date <= latest, `not a date: ${date}, ${name}`);
  verifyLines(lines, name);
}

function verifyProgram(program: Program): void {
  const { name, roles, kind, based_on, license, language, tested_commit } = program;
  require(KINDS.includes(kind), `unknown kind: ${kind}, ${name}`);
  require(license && language, `no license or language: ${name}`);
  require(ROLES_OF_PROGRAMS.some((known) =>
    isDeepStrictEqual(known, roles),
  ), `not the roles of a program: ${roles}, ${name}`);
  require((kind === "separate") === (based_on === undefined), `based on no program, or not to say so: ${name}`);
  require(tested_commit === undefined || isCommit(tested_commit), `not a commit: ${tested_commit}, ${name}`);
  for (const role of ROLES) {
    for (const [field, { text, lines }] of Object.entries(program[role] ?? {})) {
      require(roles.includes(role) && FIELDS[role].includes(field), `unknown field: ${role} ${field}, ${name}`);
      require(text, `no text: ${field}, ${name}`);
      verifyLines(lines, `${name}, ${role} ${field}`);
    }
  }
}

/** A program with the same receiver as another one names a program of its own that has a receiver. */
function verifySameReceiver({ id, name, roles, same_receiver }: Program, programs: Program[]): void {
  if (same_receiver === undefined) return;
  const other = programs.find((program) => program.id === same_receiver);
  const hasReceiver = (program: Program) => program.roles.includes("receiver");
  require(other &&
    other.id !== id &&
    hasReceiver(other) &&
    roles.includes("receiver") &&
    !other.same_receiver, `not a program with the same receiver: ${same_receiver}, ${name}`);
}

/** The role is that of the program. The library is free text, because not every one has an entry of its own. */
function verifyUse({ program, role, library, lines }: LibraryUse, programs: Program[]): void {
  const roles = programs.find(({ id }) => id === program)?.roles;
  require(roles && (role === roleName(roles) || roles.includes(role)), `unknown program or role: ${program}, ${role}`);
  require(library, `no library: ${program}`);
  verifyLines(lines, program);
}

function verifyDifference({ rule, program, role, text, lines }: Difference, programs: Program[], rules: Rule[]): void {
  const found = rules.find(({ id }) => id === rule);
  const entry = `${rule} of ${program}`;
  require(found, `unknown rule: ${entry}`);
  require(found.for === role || found.for === "both", `a rule for another role: ${entry}`);
  require(programs.find(({ id }) => id === program)?.roles.includes(role), `unknown program or role: ${entry}`);
  require(text, `no text: ${entry}`);
  verifyLines(lines, entry);
}

function verifyEvidence({ lines, mentions }: Evidence, sources: Source[]): void {
  const requireKnown = (id: string, part: string) =>
    require(sources.some((source) => source.id === id), `evidence of an unknown program: ${id}, ${part}`);
  for (const [part, programs] of Object.entries(lines)) {
    require(Object.keys(programs).length, `no evidence: ${part}`);
    for (const [id, linesOfProgram] of Object.entries(programs)) {
      requireKnown(id, part);
      verifyLines(linesOfProgram, `${id}, ${part}`);
    }
  }
  for (const [part, programs] of Object.entries(mentions)) {
    for (const id of programs) requireKnown(id, part);
    require(lines[part], `only mentions, and no evidence: ${part}`);
  }
}

// What the page and its check show in the same way

export function roleName(roles: string[]): string {
  return ROLES.every((role) => roles.includes(role)) ? "both" : roles.join();
}

export function nameInRole(program: Program, role: string): string {
  return (role === "receiver" && program.receiver_name) || program.name;
}

/** A part of an item: words, or words that lead to a line of source code. */
export type Piece = string | { label: string; target: string };

const GITHUB = "https://github.com/";

/**
 * The items below each rule. Programs with the same difference share an item.
 * It leads to the source lines on GitHub, and gives the verdict of the tests if they failed the program on the rule.
 */
export function itemsByRule(
  { programs, differences }: Implementations,
  failed = new Map<string, string>(),
): Map<string, Piece[][]> {
  // A file has the same short name in all items of a program.
  const files = (program: string) =>
    differences
      .filter((each) => each.program === program)
      .flatMap(({ lines }) => lines.flatMap(place).map(({ file }) => file));
  const item = (entries: Difference[]): Piece[] => {
    const named = entries.flatMap((entry) =>
      programs
        .filter(({ id }) => id === entry.program)
        .map((program) => ({ entry, program, name: nameInRole(program, entry.role) })),
    );
    const names = (some: typeof named) => some.map(({ name }) => name).join(", ");
    const pieces: Piece[] = [`${names(named)}: ${entries[0]?.text}`];
    const linked = named.filter(({ program }) => program.repository.startsWith(GITHUB));
    for (const [index, { entry, program, name }] of linked.entries()) {
      pieces.push(
        index ? "; " : ". Source: ",
        named.length > 1 ? `${name} ` : "",
        ...sourceLinks(program, entry.lines, files(program.id)),
      );
    }
    const verdict = (entry: Difference) => failed.get(`${entry.program} ${entry.role} ${entry.rule}`);
    const failing = named.filter(({ entry }) => verdict(entry));
    const [some] = failing;
    if (some) {
      const whose = failing.length < named.length ? ` for ${names(failing)}` : "";
      pieces.push(`. Test result${whose}: ${verdict(some.entry)}`);
    }
    return pieces.filter((piece) => piece !== "");
  };
  const items = (entries: Difference[]) => [...Map.groupBy(entries, ({ text }) => text).values()].map(item);
  return new Map([...Map.groupBy(differences, ({ rule }) => rule)].map(([rule, entries]) => [rule, items(entries)]));
}

/** The file and the line, unless the line is a commit or a submodule. */
function place(line: string): { file: string; number: number }[] {
  const colon = line.lastIndexOf(":");
  return isCommit(line) || pin(line) ? [] : [{ file: line.slice(0, colon), number: Number(line.slice(colon + 1)) }];
}

/**
 * Links to the lines at the commit of the program, with runs of lines as one link.
 * A commit links to that commit, and a submodule to the tree of the program's commit.
 * Only the first link to a file names it, with the shortest end of its path that no other file of the program has.
 */
function sourceLinks({ repository, commit }: Source, lines: string[], files: string[]): Piece[] {
  const commits = lines
    .filter(isCommit)
    .map((hash) => ({ label: hash.slice(0, 10), target: `${repository}/commit/${hash}` }));
  const links = [...Map.groupBy(lines.flatMap(place), ({ file }) => file)].flatMap(([file, found]) =>
    runs(found.map(({ number }) => number)).map(([start, end], index) => {
      const range = start === end ? `${start}` : `${start}-${end}`;
      const lines = start === end ? `#L${start}` : `#L${start}-L${end}`;
      return {
        label: index ? range : `${shortName(file, files)}:${range}`,
        target: `${repository}/blob/${commit}/${file.split("/").map(encodeURIComponent).join("/")}${lines}`,
      };
    }),
  );
  const pins = lines.flatMap((line) => pinLink({ repository, commit }, line) ?? []);
  return [...links, ...commits, ...pins].flatMap((link, index) => (index ? [", ", link] : [link]));
}

/** A link to the tree of the program's commit, which shows the submodule with the start of its pinned commit. */
export function pinLink(
  { repository, commit }: Pick<Source, "repository" | "commit">,
  line: string,
): { label: string; target: string } | undefined {
  const found = pin(line);
  return found && { label: `${found.path} @ ${found.commit.slice(0, 10)}`, target: `${repository}/tree/${commit}` };
}

/** Runs of numbers that follow each other, from the smallest. */
function runs(numbers: number[]): [start: number, end: number][] {
  const found: [number, number][] = [];
  for (const number of [...new Set(numbers)].sort((a, b) => a - b)) {
    const last = found.at(-1);
    if (last && last[1] === number - 1) last[1] = number;
    else found.push([number, number]);
  }
  return found;
}

/** The shortest end of the path that no other file has. A mod.rs says nothing without its folder. */
function shortName(file: string, files: string[]): string {
  const parts = file.split("/");
  const others = files.filter((other) => other !== file);
  for (let count = parts.at(-1) === "mod.rs" ? 2 : 1; count < parts.length; count++) {
    const end = parts.slice(-count).join("/");
    if (!others.some((other) => other === end || other.endsWith(`/${end}`))) return end;
  }
  return file;
}
