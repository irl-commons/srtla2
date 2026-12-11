import assert from "node:assert/strict";
import { test } from "node:test";
import { type Block, split } from "../checks/blocks.ts";
import { compare } from "../checks/text.ts";
import { assertMismatch, type Change, change } from "./helpers.ts";

const TEXT = `\
                                                              A. Writer
                                                             A Publisher
                                                         3 December 2026


                              Two Packets
                            draft-writer-two-00

Abstract

   Two packets.

Table of Contents

   1.  Introduction  . . . . . . . . . . . . . . . . . . . . . . . .   1
     1.1.  Scope . . . . . . . . . . . . . . . . . . . . . . . . . .   2

1.  Introduction

   A sender MUST send both (rule FMT-
   01).  See <https://example.org/a/
   long/path>.



Writer                        Informational                     [Page 1]
\f
                                Packets                    December 2026


   *  The first packet
      is short.

1.1.  Scope

    +------+

    | 9200 |
    +------+

Writer                        Informational                     [Page 2]
\f
                                Packets                    December 2026


   +=======+==========+
   | Type  | Length   |
   +=======+==========+
   | REG1  | 258      |
   |       | bytes    |
   +-------+----------+



Writer                        Informational                     [Page 3]
`;
const CONTENTS = [
  ["Table", "of", "Contents"],
  ["1.", "Introduction"],
  ["1.1.", "Scope"],
];
const BLOCKS: Block[] = [
  { kind: "h1", content: ["Two", "Packets"] },
  { kind: "definition", content: split("Document draft-writer-two, individual draft") },
  { kind: "definition", content: split("Draft of 3 December 2026") },
  { kind: "definition", content: split("Author A. Writer, A Publisher") },
  { kind: "h2", content: ["Abstract"] },
  { kind: "paragraph", content: ["Two", "packets."] },
  { kind: "h2", content: ["1.", "Introduction"] },
  {
    kind: "paragraph",
    content: split("A sender MUST send both (rule FMT-01). See <https://example.org/a/long/path>."),
  },
  { kind: "item", content: split("The first packet is short.") },
  { kind: "h3", content: ["1.1.", "Scope"] },
  { kind: "art", content: ["+------+", "", "| 9200 |", "+------+"] },
  {
    kind: "table",
    content: [
      [["Type"], ["Length"]],
      [["REG1"], ["258", "bytes"]],
    ],
  },
];

const CHANGES: Change[] = [
  ["changed word", ["MUST", "SHOULD"]],
  ["missing word", ["send both", "both"]],
  ["added word", ["send both", "not send both"]],
  ["added word at the end of a paragraph", ["is short.", "is short. Mostly."]],
  ["changed rule ID across lines", ["   01).", "   02)."]],
  ["changed URL across lines", ["   long/path>", "   other/path>"]],
  ["changed heading number", ["1.1.  Scope\n", "1.2.  Scope\n"]],
  ["changed digit in art", ["9200", "9201"]],
  ["moved line in art", ["| 9200 |", "|9200  |"]],
  ["added empty line in art", ["    | 9200 |\n", "    | 9200 |\n\n"]],
  ["missing empty line in art", ["    +------+\n\n    | 9200", "    +------+\n    | 9200"]],
  ["spaces at the end of a line in art", ["| 9200 |\n", "| 9200 |  \n"]],
  ["missing sign of an item", ["   *  The first", "      The first"]],
  ["added line in a table cell", ["   |       | bytes    |\n", "   |       | bytes    |\n   |       | or 512   |\n"]],
  ["changed rule of a table", ["+=======+==========+\n   | Type", "+-======+==========+\n   | Type"]],
  ["changed table cell", ["258", "256"]],
  ["swapped table cells", ["| REG1  | 258      |", "| 258   | REG1     |"]],
  ["missing table row", ["   | REG1  | 258      |\n   |       | bytes    |\n", ""]],
  ["line with one more column", ["   |       | bytes    |", "   |       | bytes | x |"]],
  ["added word at the end of a cell", ["bytes    |", "bytes or |"]],
  ["row above a table", ["   +=======+==========+\n   | Type", "   | REG0  | 0 |\n   +=======+==========+\n   | Type"]],
  ["changed heading of the contents", ["Table of Contents", "Contents"]],
  ["changed contents", ["Scope .", "Range ."]],
  ["changed title", ["Two Packets", "Three Packets"]],
  ["changed date", ["  3 December 2026", "  4 December 2026"]],
  ["changed author", ["A. Writer", "B. Writer"]],
  ["changed document name", ["draft-writer-two-00", "draft-writer-three-00"]],
  ["text after the end", ["   +-------+----------+\n", "   +-------+----------+\n\n   More.\n"]],
  ["missing last footer", ["Writer                        Informational                     [Page 3]\n", ""]],
  ["missing page", ["[Page 2]", "[Page 3]"], ["[Page 3]", "[Page 4]"]],
  [
    "changed page header",
    ["Packets                    December 2026\n\n\n   *", "Packets                    2026\n\n\n   *"],
  ],
  ["changed page footer", ["Informational                     [Page 3]", "Draft                             [Page 3]"]],
];

test("same text", () => compare(TEXT, BLOCKS, CONTENTS));

test("early end", () => {
  assertMismatch(() => compare(TEXT, [...BLOCKS, { kind: "paragraph", content: ["More."] }], CONTENTS));
});

test("page without section 1", () => {
  const blocks = BLOCKS.filter((block) => block.kind !== "h2");
  assert.throws(() => compare(TEXT, blocks, CONTENTS), { message: "the page has no section 1" });
});

for (const [name, ...pairs] of CHANGES) {
  test(name, () => {
    assert.equal(TEXT.split(pairs[0]?.[0] ?? "").length, 2);
    assertMismatch(() => compare(change(TEXT, ...pairs), BLOCKS, CONTENTS));
  });
}
