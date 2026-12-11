import assert from "node:assert/strict";
import { test } from "node:test";
import { fillDraft } from "../tools/tables.ts";
import { all, parse, text } from "../web/xml.ts";
import { change } from "./helpers.ts";

const DRAFT = `\
<rfc>
  <!-- table vectors -->
  old
  <!-- end vectors -->
  <!-- table rule-index -->
  <!-- end rule-index -->
</rfc>
`;
const VECTOR = { name: "long", type: "0x9100", length: 17, hex: "91".repeat(17), values: {} };
const RULE = { id: "FMT-01", level: "MUST", for: "sender", section: "Send & <wait>", outside_test: true, text: "" };

const MARKS: Record<string, [old: string, changed: string]> = {
  "two starts": ["old", "<!-- table vectors -->"],
  "two ends": ["old", "<!-- end vectors -->"],
  "no start": ["<!-- table vectors -->", ""],
  "no end": ["<!-- end vectors -->", ""],
};

test("filled draft", () => {
  const draft = fillDraft(DRAFT, [VECTOR], [RULE]);
  const root = parse(draft);
  assert.deepEqual(all(root, "td").map(text), ["FMT-01", "MUST", "sender", "Send & <wait>", "yes"]);
  const bytes = Array(16).fill("91").join(" ");
  assert.equal(all(root, "artwork").map(text).join(), `\n0000  ${bytes}\n0010  91\n`);
  assert.ok(!draft.includes("old"));
  assert.equal(fillDraft(draft, [VECTOR], [RULE]), draft);
});

test("marks in the wrong order", () => {
  const [, start = "", old = "", end = ""] = DRAFT.split("\n");
  const draft = change(DRAFT, [[start, old, end].join("\n"), [end, old, start].join("\n")]);
  assert.throws(() => fillDraft(draft, [], []), /not one start and one end of vectors/);
});

for (const [name, pair] of Object.entries(MARKS)) {
  test(name, () => assert.throws(() => fillDraft(change(DRAFT, pair), [], []), /not one start and one end of vectors/));
}
