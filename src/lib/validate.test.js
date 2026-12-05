import { test } from "node:test";
import assert from "node:assert/strict";
import { validateEnquiry, isHoneypotFilled } from "./validate.js";

const valid = {
  name: "Ram Thapa",
  country: "Japan",
  whatsapp: "+81 90 1234 5678",
  email: "ram@example.com",
  service: "pack-carry",
  nepalLocation: "Lalitpur",
  details: "My friend flies to Tokyo on 20 Dec, I need 3 kg from my family in Patan.",
  preferredContact: "whatsapp",
  consent: true,
  website: "",
};

test("valid submission has no errors", () => {
  assert.deepEqual(validateEnquiry(valid).errors, {});
});

test("required fields are enforced", () => {
  const { errors } = validateEnquiry({});
  for (const field of ["name", "country", "whatsapp", "service", "details", "preferredContact", "consent"]) {
    assert.ok(errors[field], `expected error for ${field}`);
  }
});

test("details must be 10-1000 chars", () => {
  assert.ok(validateEnquiry({ ...valid, details: "too short" }).errors.details);
  assert.ok(validateEnquiry({ ...valid, details: "x".repeat(1001) }).errors.details);
  assert.deepEqual(validateEnquiry({ ...valid, details: "x".repeat(10) }).errors.details, undefined);
});

test("whatsapp must be a full number, not just a dial code", () => {
  assert.ok(validateEnquiry({ ...valid, whatsapp: "+81 " }).errors.whatsapp);
  assert.ok(validateEnquiry({ ...valid, whatsapp: "+977" }).errors.whatsapp);
  assert.ok(validateEnquiry({ ...valid, whatsapp: "+1 234 567 890 123 456" }).errors.whatsapp);
  assert.equal(validateEnquiry({ ...valid, whatsapp: "+977 9812345678" }).errors.whatsapp, undefined);
});

test("email is optional but validated when present", () => {
  assert.deepEqual(validateEnquiry({ ...valid, email: "" }).errors.email, undefined);
  assert.ok(validateEnquiry({ ...valid, email: "not-an-email" }).errors.email);
});

test("service must be one of the known slugs", () => {
  assert.ok(validateEnquiry({ ...valid, service: "something-else" }).errors.service);
});

test("honeypot detection", () => {
  assert.equal(isHoneypotFilled({ website: "" }), false);
  assert.equal(isHoneypotFilled({ website: "http://spam.example" }), true);
});
