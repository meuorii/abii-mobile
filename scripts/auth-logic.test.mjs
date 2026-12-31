import assert from "node:assert/strict";
import { test } from "node:test";
import * as logic from "../src/auth/logic.ts";

test("registration rules match the server", () => {
  assert.deepEqual(logic.validateRegistration("Kian", " A@B.co ", "12345678"), {});
  assert.deepEqual(Object.keys(logic.validateRegistration(" ", "nope", "1234567")), ["name", "email", "password"]);
  assert.ok(logic.validateRegistration("x".repeat(81), "a@b.co", "12345678").name);
  assert.ok(logic.validateRegistration("x", "a@b.co", "1".repeat(129)).password);
});

test("login needs an email and a password", () => {
  assert.deepEqual(logic.validateLogin("a@b.co", "x"), {});
  assert.deepEqual(Object.keys(logic.validateLogin("", "")), ["email", "password"]);
});

test("new password must be long enough and typed twice the same", () => {
  assert.deepEqual(logic.validateNewPassword("12345678", "12345678"), {});
  assert.ok(logic.validateNewPassword("123", "123").password);
  assert.ok(logic.validateNewPassword("12345678", "12345679").confirm);
});

test("only a reply with a ticket leads to email verification", () => {
  assert.deepEqual(logic.pendingVerification({ code: "EMAIL_VERIFICATION_REQUIRED", ticket: "t", deliveryStatus: "sent" }), { ticket: "t", sent: true });
  assert.deepEqual(logic.pendingVerification({ code: "EMAIL_VERIFICATION_REQUIRED", ticket: "t", deliveryStatus: "unavailable" }), { ticket: "t", sent: false });
  assert.equal(logic.pendingVerification({ code: "EMAIL_VERIFICATION_REQUIRED" }), null);
  assert.equal(logic.pendingVerification({ message: "no" }), null);
  assert.equal(logic.pendingVerification(null), null);
});

test("a registration reply says whether the code went out", () => {
  const body = { code: "EMAIL_VERIFICATION_REQUIRED", ticket: "t" };
  assert.deepEqual(logic.pendingVerification(body, 201), { ticket: "t", sent: true });
  assert.deepEqual(logic.pendingVerification(body, 503), { ticket: "t", sent: false });
});

test("server field errors are read safely", () => {
  assert.deepEqual(logic.fieldErrors({ errors: { email: "Bad", extra: 1 } }), { email: "Bad" });
  assert.deepEqual(logic.fieldErrors(null), {});
});

test("codes keep six digits", () => {
  assert.equal(logic.digits(" 12a3-4567 "), "123456");
});

test("resend countdown never goes below zero", () => {
  assert.equal(logic.secondsLeft(60_000, 0), 60);
  assert.equal(logic.secondsLeft(60_000, 59_100), 1);
  assert.equal(logic.secondsLeft(60_000, 90_000), 0);
});

test("sign-up consent matches the web rules", () => {
  const base = { ageGroup: "", acceptTerms: false, guardianConfirmed: false };
  assert.deepEqual(Object.keys(logic.validateConsent(base)), ["ageGroup", "acceptTerms"]);
  assert.deepEqual(Object.keys(logic.validateConsent({ ...base, ageGroup: "13-17", acceptTerms: true })), ["guardianConfirmed"]);
  assert.deepEqual(logic.validateConsent({ ageGroup: "13-17", acceptTerms: true, guardianConfirmed: true }), {});
  assert.deepEqual(logic.validateConsent({ ...base, ageGroup: "18+", acceptTerms: true }), {});
});
