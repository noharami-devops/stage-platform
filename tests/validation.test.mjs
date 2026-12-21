import { test } from "node:test";
import assert from "node:assert/strict";
import { validateOffer } from "../lib/validation.ts";
const now = new Date("2026-01-01T00:00:00Z");
const offer = {
  title: " DevOps ",
  location: " Rabat ",
  description: " CI/CD ",
  deadline: "2026-02-01",
};
test("normalizes a valid offer", () => {
  assert.deepEqual(validateOffer(offer, now).value, {
    title: "DevOps",
    location: "Rabat",
    description: "CI/CD",
    deadline: "2026-02-01",
  });
});
test("rejects malformed and oversized data", () => {
  for (const value of [
    null,
    [],
    {},
    { ...offer, title: " " },
    { ...offer, title: "a".repeat(151) },
    { ...offer, description: "é".repeat(40000) },
  ]) {
    assert.equal(validateOffer(value, now).error, "Invalid offer data");
  }
});
test("rejects invalid and past dates; accepts today", () => {
  for (const deadline of ["2026-02-30", "2025-12-31", "2026-1-01", "bad"])
    assert.equal(
      validateOffer({ ...offer, deadline }, now).error,
      "Invalid deadline",
    );
  assert.ok(validateOffer({ ...offer, deadline: "2026-01-01" }, now).value);
});
