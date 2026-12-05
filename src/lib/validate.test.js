import { test } from "node:test";
import assert from "node:assert/strict";
import { validateEnquiry, isHoneypotFilled } from "./validate.js";

const valid = {
  name: "Ram Thapa",
  country: "Japan",
  whatsapp: "+81 90 1234 5678",
  email: "ram@gmail.com",
  service: "pack-carry",
  nepalLocation: "Lalitpur",
  details: "My friend flies to Tokyo on 20 Dec, I need 3 kg from my family in Patan.",
  consent: true,
  website: "",
};
const errs = (patch) => validateEnquiry({ ...valid, ...patch }).errors;

test("valid submission has no errors and is normalised", () => {
  const { errors, clean } = validateEnquiry({ ...valid, email: " Ram@Gmail.com " });
  assert.deepEqual(errors, {});
  assert.equal(clean.whatsapp, "+819012345678");
  assert.equal(clean.email, "ram@gmail.com");
  assert.equal(clean.preferredContact, "whatsapp");
});

test("required fields are enforced", () => {
  const { errors } = validateEnquiry({});
  for (const f of ["name", "country", "contact", "service", "details", "consent"]) assert.ok(errors[f], f);
});

test("phone OR email is enough", () => {
  assert.deepEqual(errs({ email: "" }), {});
  const emailOnly = validateEnquiry({ ...valid, whatsapp: "" });
  assert.deepEqual(emailOnly.errors, {});
  assert.equal(emailOnly.clean.preferredContact, "email");
  assert.ok(errs({ whatsapp: "", email: "" }).contact);
});

test("a bare dial code counts as no number", () => {
  assert.ok(errs({ whatsapp: "+81 ", email: "" }).contact);
  assert.deepEqual(errs({ whatsapp: "+81 " }), {});
});

test("phone must be a real number for its country", () => {
  for (const bad of ["+1 234 567 890 123 456", "+81 12", "9812345678", "+1 111 111 1111", "+977 9999999999", "+81 1234567890", "abc"]) {
    assert.ok(errs({ whatsapp: bad, email: "" }).whatsapp, bad);
  }
  assert.equal(errs({ whatsapp: "+977 9812345678" }).whatsapp, undefined);
});

test("email must be well formed and not disposable", () => {
  for (const bad of ["ram", "ram@", "ram@x", "ram@@x.com", "ra m@x.com", "ram@x..com", ".ram@x.com", "a@b.c"]) {
    assert.ok(errs({ email: bad, whatsapp: "" }).email, bad);
  }
  assert.match(errs({ email: "x@mailinator.com", whatsapp: "" }).email, /permanent/);
});

test("name rejects digits, markup and links", () => {
  for (const bad of ["", "R", "Ram123", "<script>", "http://spam.com"]) assert.ok(errs({ name: bad }).name, bad);
  assert.equal(errs({ name: "सीता श्रेष्ठ" }).name, undefined);
  assert.equal(errs({ name: "Mary-Anne O'Neil" }).name, undefined);
});

test("details must be 10-1000 chars and not link spam", () => {
  assert.ok(errs({ details: "too short" }).details);
  assert.ok(errs({ details: "x".repeat(1001) }).details);
  assert.equal(errs({ details: "x".repeat(10) }).details, undefined);
  assert.ok(errs({ details: "buy http://a.com http://b.com http://c.com now please" }).details);
});

test("country and service must be from the allowed lists", () => {
  assert.ok(errs({ country: "Narnia" }).country);
  assert.ok(errs({ service: "hack" }).service);
});

test("non-string values never throw", () => {
  const { errors } = validateEnquiry({ ...valid, name: { a: 1 }, whatsapp: 5, email: [], details: null, utm: "x" });
  assert.ok(errors.name && errors.contact && errors.details);
});

test("consent must be exactly true", () => {
  assert.ok(errs({ consent: "true" }).consent);
  assert.ok(errs({ consent: false }).consent);
});

test("utm values are cleaned", () => {
  const { clean } = validateEnquiry({ ...valid, utm: { source: "face book<script>", campaign: "x".repeat(200) } });
  assert.equal(clean.utm.source, "facebookscript");
  assert.equal(clean.utm.campaign.length, 64);
});

test("honeypot", () => {
  assert.equal(isHoneypotFilled({ website: "http://spam" }), true);
  assert.equal(isHoneypotFilled({ website: "" }), false);
  assert.equal(isHoneypotFilled({}), false);
});
