// Compare the table of packet types and the packet drawings with registry/packets.json.

import { isDeepStrictEqual } from "node:util";
import type { Form, Packet } from "../tools/packets.ts";
import type { Block } from "./blocks.ts";
import { Mismatch } from "./mismatch.ts";

const BYTES_PER_ROW = 4;
const COLUMNS_PER_BYTE = 16;
const TYPES_HEAD = ["Type", "Name", "Direction", "Length in bytes"];
const ALTERNATIVES = new Intl.ListFormat("en-GB", { type: "disjunction" });

interface Field {
  name: string;
  length: number;
  value?: number;
}

/** Label and number of bytes of every cell of a packet drawing. */
function cells(art: string[]): { label: string; size: number }[] {
  return art.flatMap((line) => {
    const row = /^ *\|(.*)\| *$/.exec(line)?.[1]?.split("|") ?? [];
    const found = row.map((cell) => ({ label: cell.trim(), size: (cell.length + 1) / COLUMNS_PER_BYTE }));
    if (bytes(found.map(({ size }) => size)) > BYTES_PER_ROW) throw new Mismatch(`too wide: ${line}`);
    return found;
  });
}

function bytes(sizes: number[]): number {
  return sizes.reduce((sum, size) => sum + size, 0);
}

/** Name, length in bytes and value of every field, with the parts of a split field put together. */
function drawnFields(art: string[]): Field[] {
  const fields: Field[] = [];
  for (const { label, size } of cells(art)) {
    const [, name = "", value, first, last] = /^(.+?)(?: = (\w+)| bytes (\d+)-(\d+))?$/.exec(label) ?? [];
    if (first === undefined) {
      fields.push(field(name, size, value));
      continue;
    }
    const begin = Number(first);
    const end = Number(last) + 1;
    if (size < BYTES_PER_ROW && end - begin !== size) throw new Mismatch(`${label}: drawn with ${size} bytes`);
    const before = begin === 0 ? field(name, 0) : fields.pop();
    if (before?.name !== name || before.length !== begin) throw new Mismatch(`${label}: does not continue a field`);
    fields.push(field(name, end));
  }
  return fields;
}

function field(name: string, length: number, value?: string): Field {
  return value === undefined ? { name, length } : { name, length, value: Number(value) };
}

function listedFields({ fields = [] }: Form): Field[] {
  return fields.flatMap(({ name, length, value, repeat }) => {
    const names = repeat === undefined ? [name] : [`${name} 1`, `${name} N`];
    return names.map((each) => field(each, length, value));
  });
}

/** The fields of a form are the first ones of the drawing, and fill the form. A form of any length has all of them. */
function compareForm({ name }: Packet, form: Form, drawn: Field[]): void {
  const listed = listedFields(form);
  const isFixed = typeof form.length === "number";
  const expected = isFixed ? drawn.slice(0, listed.length) : drawn;
  if (!isDeepStrictEqual(listed, expected)) {
    const fields = `drawn ${JSON.stringify(expected)}, in packets.json ${JSON.stringify(listed)}`;
    throw new Mismatch(`${name} ${form.form}: ${fields}`);
  }
  const end = bytes(listed.map(({ length }) => length));
  if (isFixed && end !== form.length) throw new Mismatch(`${name} ${form.form}: ${end} bytes, not ${form.length}`);
}

/** The drawings of packets start with the field Type. Each packet with fields has one, as long as its longest form. */
function compareDrawings(art: string[][], packets: Packet[]): number {
  const drawings = art.filter((lines) => lines.some((line) => /\| .*Type = /.test(line))).map(drawnFields);
  const drawn = packets.filter(({ forms }) => forms.some(({ fields }) => fields));
  if (drawings.length !== drawn.length) throw new Mismatch(`${drawings.length} drawings of ${drawn.length} packets`);
  for (const packet of drawn) {
    const drawing = drawings.find(([first]) => first?.value === Number(packet.type)) ?? [];
    for (const form of packet.forms) compareForm(packet, form, drawing);
    const longest = Math.max(...packet.forms.map((form) => listedFields(form).length));
    if (longest !== drawing.length) throw new Mismatch(`${packet.name}: drawn with other fields at the end`);
  }
  return drawn.length;
}

function lengths({ min_length, forms }: Packet): string {
  if (min_length !== undefined) return `${min_length} or more`;
  const padded = [...new Set(forms.flatMap(({ padded_length }) => padded_length ?? []))].map(String);
  const unpadded = ALTERNATIVES.format(forms.map(({ length }) => String(length)));
  return padded.length ? `${unpadded}; ${ALTERNATIVES.format(padded)} if padded` : unpadded;
}

/** The table of packet types has every packet with its direction and its lengths. */
function compareTypes(blocks: Block[], packets: Packet[]): void {
  const rows = packets.map((packet) => {
    const { type, name, direction, reserved } = packet;
    return reserved ? [type, name, `${direction}, reserved`, "not defined"] : [type, name, direction, lengths(packet)];
  });
  const expected = [TYPES_HEAD, ...rows].map((row) => row.join(" | "));
  const tables = blocks.flatMap((block) => (block.kind === "table" ? [block.content] : []));
  const found = tables.map((table) => table.map((row) => row.map((words) => words.join(" ")).join(" | ")));
  const types = found.find(([head]) => head === expected[0]) ?? [];
  if (types.join("\n") !== expected.join("\n")) {
    throw new Mismatch(`packet types\n${types.join("\n")}\nin packets.json\n${expected.join("\n")}`);
  }
}

/** The number of packets with a drawing. */
export function compare(blocks: Block[], packets: Packet[]): number {
  compareTypes(blocks, packets);
  const art = blocks.flatMap((block) => (block.kind === "art" ? [block.content] : []));
  return compareDrawings(art, packets);
}
