// The test packets for vectors/vectors.json, one for each form of a packet.

import type { Form, Packet } from "./packets.ts";

const PADDED_LENGTH = 32;
const TIMESTAMP = 1700000000000;
const SENDER_ID = hex(1, ...Array(128).keys());
const RECEIVER_ID = hex(
  1,
  ...Array(128)
    .keys()
    .map((index) => 128 + index),
);
const FILLER = "00".repeat(128);
const SEQUENCE_NUMBERS = Array.from({ length: 10 }, (_, index) => 0x12345678 + index);
export const STATISTICS = {
  connection_id: 7,
  window: 20000,
  in_flight: 12,
  rtt_ms: 45,
  nak_count: 3,
  bitrate_bytes_per_s: 625000,
};

export interface Vector {
  name: string;
  type: string;
  length: number;
  hex: string;
  values: Record<string, unknown>;
}

/** Numbers as hexadecimal digits, each with this many bytes. */
function hex(bytes: number, ...values: number[]): string {
  return values.map((value) => value.toString(16).padStart(2 * bytes, "0")).join("");
}

export function statistics(values: typeof STATISTICS): string {
  const { connection_id, window, in_flight, rtt_ms, nak_count, bitrate_bytes_per_s } = values;
  return `c01f0001${hex(4, connection_id, window, in_flight, rtt_ms, nak_count, bitrate_bytes_per_s)}`;
}

function vector(name: string, hex: string, values: Vector["values"] = {}): Vector {
  return { name, type: `0x${hex.slice(0, 4)}`, length: hex.length / 2, hex, values };
}

function padded({ name, length, hex, values }: Vector): Vector {
  const padding = PADDED_LENGTH - length;
  return vector(`${name}-padded`, hex + "00".repeat(padding), { ...values, padding });
}

function ack(name: string, sequence_numbers: number[]): Vector {
  return vector(name, `91000000${hex(4, ...sequence_numbers)}`, { sequence_numbers });
}

export function build(): Vector[] {
  const bare = vector("keepalive-bare", "9000");
  const time = { timestamp_ms: TIMESTAMP };
  const timestamp = vector("keepalive-timestamp", bare.hex + hex(8, TIMESTAMP), time);
  const extended = timestamp.hex + statistics(STATISTICS);
  const ids = { sender_id: SENDER_ID, receiver_id: RECEIVER_ID };
  const reg3 = vector("reg3", "9202");
  return [
    bare,
    timestamp,
    vector("keepalive-extended", extended, { ...time, ...STATISTICS }),
    padded(bare),
    padded(timestamp),
    ack("ack-10", SEQUENCE_NUMBERS),
    ack("ack-1", SEQUENCE_NUMBERS.slice(0, 1)),
    vector("reg1", `9200${SENDER_ID}${FILLER}`, { sender_id: SENDER_ID }),
    vector("reg2", `9201${SENDER_ID}${RECEIVER_ID}`, ids),
    reg3,
    padded(reg3),
    vector("reg-err", "9210"),
    vector("reg-ngp", "9211"),
  ];
}

function hasLength({ length, min_n = 0, max_n = Number.POSITIVE_INFINITY }: Form, bytes: number): boolean {
  const n = (bytes - 4) / 4;
  return length === "4 + 4 * N" ? Number.isInteger(n) && n >= min_n && n <= max_n : length === bytes;
}

/** Whether a packet is an example of a form: it has its length, and the fields with a fixed value have it. */
function isExample(hex: string, form: Form): boolean {
  const hasValues = (form.fields ?? []).every(({ offset, length, value }) => {
    const found = `0x${hex.slice(2 * offset, 2 * (offset + length))}`;
    return value === undefined || found === value.toLowerCase();
  });
  return hasValues && hasLength(form, hex.length / 2);
}

/** Whether a packet is an example of a form with zero bytes behind it. */
function isPaddedExample(hex: string, form: Form): boolean {
  const bytes = 2 * Number(form.length);
  return hex.length / 2 === form.padded_length && isExample(hex.slice(0, bytes), form) && /^0+$/.test(hex.slice(bytes));
}

/** Every test packet is an example of a form, and every form has one. */
export function checkVectors(packets: Packet[], vectors: Vector[]): void {
  for (const { name, type, hex } of vectors) {
    const forms = packets.find((packet) => packet.type === type)?.forms ?? [];
    if (!forms.some((form) => isExample(hex, form) || isPaddedExample(hex, form))) {
      throw new Error(`${name} is not an example of a form in packets.json`);
    }
  }
  for (const { name, type, forms } of packets) {
    const examples = vectors.filter((vector) => vector.type === type);
    for (const form of forms) {
      if (!examples.some(({ hex }) => isExample(hex, form))) throw new Error(`no test packet for ${name} ${form.form}`);
    }
  }
}
