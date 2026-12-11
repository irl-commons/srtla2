import assert from "node:assert/strict";
import { test } from "node:test";
import { Mismatch } from "../checks/mismatch.ts";
import { assertMismatch } from "./helpers.ts";

function fail(error: Error): () => never {
  return () => {
    throw error;
  };
}

test("expected mismatch", () => assertMismatch(fail(new Mismatch("two links")), /links/));

test("no mismatch", () => {
  assert.throws(() => assertMismatch(() => {}));
});

test("other error with the expected message", () => {
  assert.throws(() => assertMismatch(fail(new Error("links")), /links/), /not a mismatch: Error: links/);
});

test("mismatch with another message", () => {
  assert.throws(() => assertMismatch(fail(new Mismatch("ids")), /links/), /ids/);
});

test("a second call does not complete the first one", () => {
  const errors = [new Mismatch("ids"), new Error("links")];
  assert.throws(() => assertMismatch(() => fail(errors.shift() ?? new Error("called too often"))(), /links/), /ids/);
});
