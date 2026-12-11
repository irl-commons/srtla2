import assert from "node:assert/strict";
import { test } from "node:test";
import { collect } from "../tools/rules.ts";
import { change } from "./helpers.ts";

const DRAFT = `<rfc><section anchor="send"><name>Sending</name>
<t>The text has "MUST", "you MUST", <tt>MAY</tt> and <tt>send MUST</tt>. A sender <bcp14>MUST</bcp14> send
<tt>1</tt> (FMT-01). A receiver <bcp14>MAY</bcp14> answer (FMT-02).</t></section>
<section anchor="untested"><name>Others</name><dl><dt>FMT-02</dt><dd><t>No packet shows it.</t></dd></dl></section></rfc>`;

const CHANGES: Record<string, [old: string, changed: string]> = {
  "levels and IDs differ": [" (FMT-02)", ""],
  "an ID is used twice": ["(FMT-02)", "(FMT-01)"],
  "unknown IDs": ["<dt>FMT-02", "<dt>FMT-03"],
  "no sender, receiver or program": ["A receiver", "It"],
  "a rule needs a reference": ["<tt>1</tt>", '<xref target="send"/>'],
};

test("rules of a draft", () => {
  const [first, second, ...more] = collect(DRAFT);
  const rule = { id: "FMT-01", level: "MUST", for: "sender", section: "Sending", outside_test: true };
  assert.deepEqual(first, { ...rule, text: "A sender MUST send `1`." });
  assert.equal(second?.outside_test, false);
  assert.equal(more.length, 0);
});

for (const [message, pair] of Object.entries(CHANGES)) {
  test(message, () => assert.throws(() => collect(change(DRAFT, pair)), new RegExp(message)));
}
