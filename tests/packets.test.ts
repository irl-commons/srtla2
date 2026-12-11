import assert from "node:assert/strict";
import { test } from "node:test";
import { type Block, split } from "../checks/blocks.ts";
import { compare } from "../checks/packets.ts";
import { assertMismatch, type Change, change } from "./helpers.ts";

const ART = `\
  0                   1                   2                   3
  0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
 +-------------------------------+-------------------------------+
 |         Type = 0x9200         |      Sender ID bytes 0-1      |
 +-------------------------------+-------------------------------+
 |                      Sender ID bytes 2-5                      |
 +-------------------------------+-------------------------------+
 |      Sender ID bytes 6-7      |           Window              |
 +-------------------------------+-------------------------------+
`;
const PACKETS = JSON.stringify([
  {
    type: "0x9200",
    name: "REG1",
    direction: "both",
    forms: [
      {
        form: "short",
        length: 10,
        padded_length: 32,
        fields: [
          { name: "Type", length: 2, value: "0x9200" },
          { name: "Sender ID", length: 8 },
        ],
      },
      {
        form: "long",
        length: 12,
        fields: [
          { name: "Type", length: 2, value: "0x9200" },
          { name: "Sender ID", length: 8 },
          { name: "Window", length: 2 },
        ],
      },
    ],
  },
  { type: "0x9211", name: "REG_NGP", direction: "receiver to sender", forms: [{ form: "only", length: 2 }] },
  { type: "0x9212", name: "REG_NAK", direction: "none", reserved: true, forms: [] },
]);
const TYPES = `\
Type | Name | Direction | Length in bytes
0x9200 | REG1 | both | 10 or 12; 32 if padded
0x9211 | REG_NGP | receiver to sender | 2
0x9212 | REG_NAK | none, reserved | not defined`;

function compareSources({ types = TYPES, art = [ART], packets = PACKETS } = {}): number {
  const table = types.split("\n").map((row) => row.split(" | ").map(split));
  const drawings = art.map((each): Block => ({ kind: "art", content: each.split("\n") }));
  return compare([{ kind: "table", content: table }, ...drawings], JSON.parse(packets));
}

const DRAWING_CHANGES: Change[] = [
  ["changed type in the drawing", ["0x9200", "0x9201"]],
  ["field with two more columns", ["0x9200         |      Sender", "0x9200           |      Sender"]],
  ["field with one more bit", ["0x9200         |      Sender", "0x9200           |    Sender"]],
  [
    "row of more than four bytes",
    ["Sender ID bytes 2-5                      |", `Sender ID bytes 2-5${" ".repeat(38)}|`],
  ],
  ["gap in a split field", ["2-5", "2-4"]],
  ["part with another width", ["0-1", "0-2"], ["2-5", "3-5"]],
  ["part that is too long", ["6-7", "6-8"]],
  ["part of another field", ["Sender ID bytes 6-7", "Stream ID bytes 6-7"]],
  ["part in the middle of another field", ["Sender ID bytes 2-5", "Stream ID bytes 2-5"]],
  ["no drawing of a packet", ["Type = 0x9200", "Word = 0x9200"]],
  ["two fields in place of one", ["Window    ", "Win|Dow   "]],
  ["drawing with one more field", ["Window              |", `Window              |\n |${"More".padEnd(63)}|`]],
];
const FORM_CHANGES: Change[] = [
  ["changed field name", ['"Window"', '"Windows"']],
  ["changed field length", ['"length":8', '"length":12']],
  ["changed value", ['"value":"0x9200"', '"value":"0x0001"']],
  ["changed field name in the shorter form", ['"Sender ID","length":8}]', '"Stream ID","length":8}]']],
  ["missing field in the shorter form", [',{"name":"Sender ID","length":8}]', "]"]],
];
const TYPE_CHANGES: Change[] = [
  ["missing packet", [',{"type":"0x9212","name":"REG_NAK","direction":"none","reserved":true,"forms":[]}', ""]],
  ["changed type without a drawing", ["0x9212", "0x9213"]],
  ["changed direction", ["receiver to sender", "both"]],
  ["type that is not reserved", ['"reserved":true,', ""]],
  ["changed padding", ['"padded_length":32', '"padded_length":64']],
];

test("drawing with the fields of the packet", () => {
  assert.equal(compareSources(), 1);
});

test("drawing of an unknown packet", () => {
  const other = change(ART, ["0x9200", "0x9300"]);
  assertMismatch(() => compareSources({ art: [ART, other] }), /^2 drawings of 1 packets/);
});

test("missing table", () => assertMismatch(() => compare([], JSON.parse(PACKETS))));

for (const [name, ...pairs] of DRAWING_CHANGES) {
  test(name, () => assertMismatch(() => compareSources({ art: [change(ART, ...pairs)] })));
}

for (const [name, ...pairs] of FORM_CHANGES) {
  test(name, () =>
    assertMismatch(() => compareSources({ packets: change(PACKETS, ...pairs) }), /^REG1 (short|long): /),
  );
}

for (const [name, ...pairs] of TYPE_CHANGES) {
  test(name, () => assertMismatch(() => compareSources({ packets: change(PACKETS, ...pairs) }), /^packet types/));
}

test("packet of any length from a minimum", () => {
  const packets = change(PACKETS, ['"name":"REG_NGP",', '"name":"REG_NGP","min_length":2,']);
  const types = change(TYPES, ["receiver to sender | 2", "receiver to sender | 2 or more"]);
  assert.equal(compareSources({ types, packets }), 1);
  assertMismatch(() => compareSources({ packets }), /^packet types/);
  assertMismatch(() => compareSources({ types }), /^packet types/);
});

test("form with another length", () => {
  const types = change(TYPES, ["10 or 12", "11 or 12"]);
  const packets = change(PACKETS, ['"length":10', '"length":11']);
  assertMismatch(() => compareSources({ types, packets }), /^REG1 short: 10 bytes, not 11/);
});
