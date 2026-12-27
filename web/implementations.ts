// The page of implementations: implementations/page.xml with the parts that come from the JSON files.

import {
  type Implementations,
  itemsByRule,
  type Library,
  type LibraryUse,
  nameInRole,
  type Piece,
  type Program,
  pinLink,
  type Role,
  roleName,
} from "../tools/implementations.ts";
import { failures, RECORDED, type Results, resultRows, type Tested } from "../tools/results.ts";
import { RULE_ID, type Rule } from "../tools/rules.ts";
import type { Detail } from "./draft.ts";
import { escapeAttribute, escapeText } from "./html.ts";
import { number } from "./numbers.ts";
import { all, children, type Element, get, parse, plain, text } from "./xml.ts";

const STANDARD = "../";

type Cells = string[];

export function loadImplementations(source: string, data: Implementations, rules: Rule[], results?: Results): Element {
  const root = parse(source);
  for (const [anchor, [head, rows]] of Object.entries(tables(data))) fill(root, anchor, table(head, rows));
  fill(root, "build-notes", builds(data.programs));
  fill(root, "differences", differences(data, rules, results));
  if (results) placeAfterPrograms(root, parse(resultSection(results, { programs: data.programs, rules })));
  number(root);
  return root;
}

export function implementationFacts(root: Element, data: Implementations) {
  return {
    title: text(get(root, "front", "title")),
    summary: plain(get(root, "front", "abstract")),
    details: [{ term: "As of", text: readable(data.date), machine: data.date }] satisfies Detail[],
  };
}

function readable(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" });
}

/** The results come right after the programs. */
function placeAfterPrograms(root: Element, section: Element): void {
  const middle = get(root, "middle");
  const programs = children(middle, "section").find((each) => each.getAttribute("anchor") === "programs");
  if (!programs) throw new Error("no section with the anchor programs");
  middle.insertBefore(section, programs.nextSibling);
}

/** Add the content at the end of the part with this anchor. */
function fill(root: Element, anchor: string, content: string): void {
  const [part, ...more] = all(root, "section", "table", "ul").filter((each) => each.getAttribute("anchor") === anchor);
  if (!part || more.length) throw new Error(`not one part with the anchor ${anchor}`);
  for (const child of children(parse(`<part>${content}</part>`))) part.appendChild(child);
}

// Pieces of XML

function row(cells: Cells, tag = "td"): string {
  return `<tr>${cells.map((cell) => `<${tag}>${cell}</${tag}>`).join("")}</tr>`;
}

function table(head: Cells, rows: Cells[]): string {
  return `<thead>${row(head, "th")}</thead><tbody>${rows.map((cells) => row(cells)).join("")}</tbody>`;
}

function link(target: string, label: string): string {
  return `<eref target="${escapeAttribute(target)}">${escapeText(label)}</eref>`;
}

function commitLink({ repository, commit }: { repository: string; commit: string }): string {
  return link(`${repository}/tree/${commit}`, commit.slice(0, 10));
}

function ruleLink(rule: string): string {
  return link(`${STANDARD}#${rule}`, rule);
}

function list(items: string[]): string {
  return items.map((item) => `<li><t>${item}</t></li>`).join("");
}

// Tables

function tables({ programs, without_source, libraries, uses }: Implementations): Record<string, [Cells, Cells[]]> {
  return {
    separate: [
      ["Program", "Role", "Language", "License", "Commit", "Date"],
      programRows(programs, "separate", ({ language }) => language),
    ],
    derived: [
      ["Program", "Role", "Based on", "License", "Commit", "Date"],
      programRows(programs, "derived", ({ based_on }) => based_on),
    ],
    launcher: [
      ["Program", "Role", "Starts or embeds", "License", "Commit", "Date"],
      programRows(programs, "launcher", ({ based_on }) => based_on),
    ],
    "without-source": [
      ["Program", "Commit", "Date"],
      without_source.map((program) => [escapeText(program.name), commitLink(program), program.date]),
    ],
    "receiver-limits": [
      [
        "Receiver",
        "Link is dead after",
        "Maximum links per group",
        "Maximum number of groups",
        "Group without links is removed",
      ],
      statementRows(programs, "receiver", ["link_timeout", "links", "groups", "empty_group"]),
    ],
    "receiver-answers": [
      [
        "Receiver",
        "Padding of short SRTLA2 packets",
        "KEEPALIVE answer",
        "Own KEEPALIVE",
        "SRT NAK goes to",
        "Second REG1 from the same address before a REG2",
      ],
      statementRows(programs, "receiver", ["padding", "keepalive_answer", "own_keepalive", "nak_to", "repeat_reg1"]),
    ],
    "sender-behavior": [
      ["Sender", "Link is dead after", "First packet", "KEEPALIVE", "All links dead", "On REG_ERR"],
      statementRows(programs, "sender", ["link_timeout", "first", "keepalive", "all_dead", "reg_err"]),
    ],
    families: [
      ["Program", "Sender", "Receiver"],
      programs
        .filter(({ sender, receiver }) => sender || receiver)
        .map((program) => [
          escapeText(program.name),
          statement(program, "sender", "family"),
          statement(program, "receiver", "family"),
        ]),
    ],
    "library-versions": [["Library", "SRT version", "Commit", "Date"], libraries.map(libraryVersion)],
    "library-behavior": [
      ["Library", "Turned on by", "Wait before the first NAK", "Repeated NAK"],
      libraries.map(libraryBehavior),
    ],
    "library-uses": [["Program", "Role", "SRT code", "Settings"], uses.map((use) => libraryUse(use, programs))],
  };
}

function programRows(programs: Program[], kind: string, detail: (program: Program) => string | undefined): Cells[] {
  return programs
    .filter((program) => program.kind === kind)
    .map((program) => [
      escapeText(program.name),
      roleName(program.roles),
      escapeText(detail(program) ?? ""),
      escapeText(program.license),
      commitLink(program),
      program.date,
    ]);
}

function statement(program: Program, role: Role, field: string): string {
  return escapeText(program[role]?.[field]?.text ?? "");
}

function statementRows(programs: Program[], role: Role, fields: string[]): Cells[] {
  return programs
    .filter((program) => program[role])
    .map((program) => [
      escapeText(nameInRole(program, role)),
      ...fields.map((field) => statement(program, role, field)),
    ]);
}

function libraryVersion(library: Library): Cells {
  return [escapeText(library.name), escapeText(library.version), commitLink(library), library.date];
}

function libraryBehavior({ name, setting, first_nak, repeated_nak }: Library): Cells {
  return [name, setting, first_nak, repeated_nak].map(escapeText);
}

/** The submodules that the program pins follow the library, as links to the tree of the program's commit. */
function libraryUse({ program, role, library, settings, lines }: LibraryUse, programs: Program[]): Cells {
  const found = programs.find(({ id }) => id === program);
  const pins = found ? lines.flatMap((line) => pinLink(found, line) ?? []) : [];
  const code = [escapeText(library), pins.map(({ target, label }) => link(target, label)).join(", ")];
  return [escapeText(found?.name ?? ""), escapeText(role), code.filter(Boolean).join(": "), escapeText(settings)];
}

// Lists

function builds(programs: Program[]): string {
  const notes = programs.map((program) => {
    const { repository, tested_commit: commit } = program;
    const tested = commit && `The tests ran commit ${commitLink({ repository, commit })}.`;
    const build = program.build && escapeText(program.build);
    return { name: escapeText(program.name), note: [tested, build].filter(Boolean).join(" ") };
  });
  return list(notes.filter(({ note }) => note).map(({ name, note }) => `${name}: ${note}`));
}

/** One section for each rule that a program differs from, after a note on the verdicts if there are results. */
function differences(data: Implementations, rules: Rule[], results?: Results): string {
  const items = itemsByRule(data, failures(results, rules));
  const note = results ? VERDICT_NOTE : "";
  return note + rules.map((rule) => ruleSection(rule, items.get(rule.id) ?? [])).join("");
}

const VERDICT_NOTE = `\
<t>
  Some entries end with a test result.
  It means that the tests recorded a failure for that program, role and rule (see <xref target="results"/>).
  For a SHOULD or SHOULD NOT rule, the result is "not followed", and for other rules it is "fail".
  If a result names programs, it applies only to those programs. If it names none, it applies to every program in the entry.
</t>`;

function piece(part: Piece): string {
  return typeof part === "string" ? escapeText(part) : link(part.target, part.label);
}

function ruleSection({ id, text }: Rule, items: Piece[][]): string {
  if (!items.length) return "";
  const words = escapeText(text)
    .replace(/`(.*?)`/g, "<tt>$1</tt>")
    .replace(new RegExp(RULE_ID, "g"), ruleLink);
  return `\
<section anchor="${id}" numbered="false" toc="exclude">
  <name>${id}</name>
  <t>${ruleLink(id)}: ${words}</t>
  <ul>${list(items.map((pieces) => pieces.map(piece).join("")))}</ul>
</section>`;
}

// Results of the tests

/** The trials of each case, as the text below the tables puts it. */
const TRIALS = 3;

function resultSection(results: Results, tested: Omit<Tested, "spec">): string {
  const { tests } = results;
  if (results.results.some(({ runs }) => runs !== TRIALS)) throw new Error(`results of other than ${TRIALS} trials`);
  const recorded = results.labels?.some(({ label }) => label === "measured") ? RECORDED_ITEM : "";
  const notes = tested.programs
    .filter(({ id, results_note }) => results_note && results.results.some(({ program }) => program === id))
    .map(({ results_note = "" }) => `<t>${escapeText(results_note)}</t>`);
  return `\
<section anchor="results">
  <name>Test results</name>
  <t>The tests are in <eref target="${escapeAttribute(tests.repository)}"/> at commit ${commitLink(tests)}.
  For some programs, they ran an older commit than the one in <xref target="programs"/> (see <xref target="builds"/>).</t>
  ${resultTable("receiver", "Receivers", resultRows(results, tested, "receiver"))}
  ${resultTable("sender", "Senders", resultRows(results, tested, "sender"))}
  <section anchor="reading-results">
    <name>How to read the results</name>
    <t>Each cell shows how one program did on one rule. An empty cell means there is no result for that rule. When the tests could not tell whether a program follows a rule, the cell shows why:</t>
    <ul>
      <li><t>Not observable: everything the tests could check passed, but the rest of the rule can't be checked by watching the network traffic.</t></li>
      <li><t>Not exercised: the program never got into the situation the rule is about, or it exited first. If it exited, the cell shows after how many seconds (the earliest exit).</t></li>
      <li><t>Blocked by &lt;rule&gt;: the tests for this rule build on &lt;rule&gt;. The program failed &lt;rule&gt;, so they had nothing to check.</t></li>${recorded}
      <li><t>Inconclusive: the tests could not tell, for another reason.</t></li>
    </ul>${notes.join("")}
    <t>All results come from one test run, and each test case runs three times. Some results can change from one run to the next. The full results are in <eref target="results.json">results.json</eref>, and the reasons are in <eref target="labels.json">labels.json</eref>.</t>
    <t>SHOULD and SHOULD NOT mark recommendations, and a program can have good reasons not to follow them. For these rules, the tables show "not followed" instead of "fail".</t>
  </section>
</section>`;
}

const RECORDED_ITEM = `
      <li><t>Recorded only (${ruleLink(RECORDED.rule)}): the numbers of the limit are up to the receiver. This row shows how many of ${RECORDED.sent} REG2 got an answer.</t></li>`;

function resultTable(role: Role, name: string, [head, ...rows]: string[][]): string {
  if (!head) return "";
  const cells = rows.map(([rule = "", ...verdicts]) => [ruleLink(rule), ...verdicts]);
  return `<table anchor="results-${role}"><name>${name}</name>${table(head.map(escapeText), cells)}</table>`;
}
