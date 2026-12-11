import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { Mismatch } from "../checks/mismatch.ts";

/** What a test changes: its name, and pairs of old and new text. */
export type Change = [name: string, ...pairs: [old: string, changed: string][]];

export function change(source: string, ...pairs: [old: string, changed: string][]): string {
  return pairs.reduce((value, [old, changed]) => {
    assert.ok(value.includes(old), `not in the source: ${old}`);
    return value.replaceAll(old, () => changed);
  }, source);
}

/** A check fails, and its message has these words. */
export function assertMismatch(run: () => unknown, message = /./): void {
  assert.throws(run, (error) => {
    assert.ok(error instanceof Mismatch, `not a mismatch: ${error}`);
    assert.match(error.message, message);
    return true;
  });
}

/** Call a function with a folder that has these files. */
export function inFolder<Result>(files: Record<string, string | Uint8Array>, run: (folder: string) => Result): Result {
  const parent = mkdtempSync(join(tmpdir(), "srtla2-"));
  try {
    for (const [name, content] of Object.entries(files)) {
      const path = join(parent, "site", name);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content);
    }
    return run(join(parent, "site"));
  } finally {
    rmSync(parent, { recursive: true });
  }
}
