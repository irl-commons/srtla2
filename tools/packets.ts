// Read registry/packets.json.

import { readFileSync } from "node:fs";

export interface Field {
  name: string;
  offset: number;
  length: number;
  value?: string;
  repeat?: string;
}

export interface Form {
  form: string;
  length: number | string;
  padded_length?: number;
  min_n?: number;
  max_n?: number;
  fields?: Field[];
}

export interface Packet {
  type: string;
  name: string;
  direction: string;
  reserved?: boolean;
  /** The packet can be this long or longer; its forms are those in use. */
  min_length?: number;
  payload?: string;
  forms: Form[];
}

export function readPackets(file: string): Packet[] {
  const { packets }: { packets: Packet[] } = JSON.parse(readFileSync(file, "utf8"));
  for (const packet of packets) {
    for (const form of packet.forms) checkFields(packet, form);
  }
  return packets;
}

/** The fields follow each other without a gap and fill the form. */
function checkFields({ name }: Packet, { form, length, fields = [] }: Form): void {
  let end = 0;
  for (const field of fields) {
    if (field.offset !== end) throw new Error(`${name} ${form}: ${field.name} does not start at byte ${end}`);
    end += field.length;
  }
  if (fields.length && typeof length === "number" && length !== end) {
    throw new Error(`${name} ${form}: the fields end at byte ${end}`);
  }
}
