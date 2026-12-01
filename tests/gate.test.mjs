import { test } from "node:test";
import assert from "node:assert/strict";
import { gated, requireAuth } from "../js/gate.js";
import { AUTH_GATE } from "../js/config.js";

test("crop, pasture and download ask for sign-in by default", () => {
  for (const k of ["crop", "pasture", "download"]) assert.ok(AUTH_GATE.includes(k), k);
  assert.ok(gated("crop") && gated("pasture") && gated("download"));
  assert.equal(gated("flood"), false);
});

test("an empty list removes the notice: the action runs at once", () => {
  let ran = 0;
  assert.equal(gated("crop", []), false);
  requireAuth({ showModal() { throw new Error("no notice expected"); } }, "crop", () => ran++, { t: (k) => k, list: [] });
  assert.equal(ran, 1);
});
