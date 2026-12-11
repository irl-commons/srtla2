// The parts of the draft that come from the JSON files: the test packets and the rule index.

import { escapeText } from "../web/html.ts";
import type { Rule } from "./rules.ts";
import type { Vector } from "./vectors.ts";

function hexDump({ name, length, hex }: Vector): string {
  const rows = (hex.match(/.{1,32}/g) ?? []).map((row, index) => {
    const offset = (16 * index).toString(16).padStart(4, "0");
    return `${offset}  ${row.match(/../g)?.join(" ")}`;
  });
  return `\
      <figure>
        <name>Test packet ${name}, ${length} bytes</name>
        <artwork><![CDATA[
${rows.join("\n")}
]]></artwork>
      </figure>
`;
}

function row(cells: string[], tag: string): string {
  return `<tr>${cells.map((cell) => `<${tag}>${cell}</${tag}>`).join("")}</tr>`;
}

function ruleRow(rule: Rule): string {
  const level = `<bcp14>${rule.level}</bcp14>`;
  return row([rule.id, level, rule.for, escapeText(rule.section), rule.outside_test ? "yes" : "no"], "td");
}

function ruleIndex(rules: Rule[]): string {
  return `\
      <table anchor="tab-rules">
        <name>All rules</name>
        <thead>
          ${row(["ID", "Level", "For", "Section", "Outside test"], "th")}
        </thead>
        <tbody>
          ${rules.map(ruleRow).join("\n          ")}
        </tbody>
      </table>
`;
}

/** Replace what is between the two marks of a generated part. */
function fill(draft: string, name: string, content: string): string {
  const marks = draft.match(new RegExp(`<!-- (table|end) ${name} -->`, "g")) ?? [];
  const part = new RegExp(`(<!-- table ${name} -->\n).*?( *<!-- end ${name} -->)`, "s");
  if (marks.length !== 2 || !part.test(draft)) throw new Error(`not one start and one end of ${name} in the draft`);
  return draft.replace(part, (_, start, end) => start + content + end);
}

/** The draft with the test packets and the rules. */
export function fillDraft(draft: string, vectors: Vector[], rules: Rule[]): string {
  return fill(fill(draft, "vectors", vectors.map(hexDump).join("")), "rule-index", ruleIndex(rules));
}
