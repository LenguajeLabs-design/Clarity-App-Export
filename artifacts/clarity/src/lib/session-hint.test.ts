import assert from "node:assert/strict";
import test from "node:test";
import { shouldOpenLocally } from "./session-hint.ts";

test("a signed-in browser opens locally, even with no tasks yet", () => {
  assert.equal(shouldOpenLocally("in", null), true);
});

test("a signed-out browser never opens locally, even if tasks are still saved", () => {
  assert.equal(shouldOpenLocally("out", '[{"id":"1"}]'), false);
});

test("a browser from before the hint existed opens locally only if it has tasks", () => {
  assert.equal(shouldOpenLocally(null, '[{"id":"1"}]'), true);
  assert.equal(shouldOpenLocally(null, "[]"), false);
  assert.equal(shouldOpenLocally(null, null), false);
});
