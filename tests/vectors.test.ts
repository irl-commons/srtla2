import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { readPackets } from "../tools/packets.ts";
import { build, checkVectors, STATISTICS, statistics } from "../tools/vectors.ts";
import { change, inFolder } from "./helpers.ts";

const PACKETS = new URL("../registry/packets.json", import.meta.url).pathname;

/** Read the registry with a change. */
function changedPackets(old: string, changed: string) {
  const source = change(readFileSync(PACKETS, "utf8"), [old, changed]);
  return inFolder({ "packets.json": source }, (folder) => readPackets(join(folder, "packets.json")));
}

test("test packets for the registry", () => {
  checkVectors(readPackets(PACKETS), build());
});

test("changed value of a field", () => {
  assert.throws(() => checkVectors(changedPackets('"0xC01F"', '"0xC01E"'), build()), /keepalive-extended/);
});

test("field with a gap in front", () => {
  assert.throws(() => changedPackets('"RTT", "offset": 26', '"RTT", "offset": 28'), /RTT does not start at byte 26/);
});

test("form that is longer than its fields", () => {
  assert.throws(() => changedPackets('"extended", "length": 38', '"extended", "length": 40'), /fields end at byte 38/);
});

test("form without a test packet", () => {
  const others = build().filter(({ name }) => name !== "reg2");
  assert.throws(() => checkVectors(readPackets(PACKETS), others), /no test packet for REG2/);
});

test("list that is too long", () => {
  const changed = changedPackets('"max_n": 10', '"max_n": 9');
  assert.throws(() => checkVectors(changed, build()), /ack-10/);
});

test("padding that is not zero", () => {
  const vectors = build().map((vector) =>
    vector.name === "reg3-padded" ? { ...vector, hex: vector.hex.replace(/00$/, "01") } : vector,
  );
  assert.throws(() => checkVectors(readPackets(PACKETS), vectors), /reg3-padded/);
});

test("order of the names", () => {
  const { connection_id, ...others } = STATISTICS;
  assert.deepEqual(statistics({ ...others, connection_id }), statistics(STATISTICS));
});
