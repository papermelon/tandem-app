import { strict as assert } from "node:assert";
import { test } from "node:test";

import { getErrorMessage } from "./error-message.ts";

test("Error instances expose their message", () => {
  assert.equal(getErrorMessage(new Error("boom"), "fallback"), "boom");
});

test("message-like objects are unwrapped when the message is a non-empty string", () => {
  assert.equal(getErrorMessage({ message: "supabase down" }, "fallback"), "supabase down");
  assert.equal(getErrorMessage({ message: "   " }, "fallback"), "fallback");
  assert.equal(getErrorMessage({ message: 42 }, "fallback"), "fallback");
  assert.equal(getErrorMessage({ code: "500" }, "fallback"), "fallback");
});

test("everything else falls back", () => {
  assert.equal(getErrorMessage(null, "fallback"), "fallback");
  assert.equal(getErrorMessage(undefined, "fallback"), "fallback");
  assert.equal(getErrorMessage("string error", "fallback"), "fallback");
});
