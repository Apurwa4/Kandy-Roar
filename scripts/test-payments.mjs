// Integration checks for a running LOCAL payment receiver. No Google requests.
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const base = new URL(process.env.PAYMENT_TEST_URL || "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname), "Tests must target localhost.");
const email = `payment-test-${randomUUID()}@example.invalid`;
const fixture = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a7XcAAAAASUVORK5CYII=", "base64");
const checksum = createHash("sha256").update(fixture).digest("hex");
const reference = "KRP-" + createHash("sha256").update(`KR7-0000\n${email}\n${checksum}`).digest("hex").slice(0, 32);
const directory = path.join(process.cwd(), "data", "payments");
const recordFile = path.join(directory, `${reference}.json`);
const receiptFile = path.join(directory, "receipts", `KR7-0000-${reference}.png`);
let ownsTestRecord = false;

function form(overrides = {}, receipt = new File([fixture], "test-receipt.png", { type: "image/png" })) {
  const data = new FormData();
  const fields = {
    registrationId: "kr7 0000", fullName: "LOCAL PAYMENT TEST", email,
    entity: "Other", entityOther: "Local test entity", faculty: "Other",
    facultyOther: "Local test faculty", frontOffice: "None / External",
    policyAccepted: "true", website: "", ...overrides,
  };
  for (const [name, value] of Object.entries(fields)) if (value !== null) data.set(name, value);
  if (receipt) data.set("receipt", receipt);
  return data;
}

async function post(data) {
  const response = await fetch(new URL("/api/payments", base), { method: "POST", body: data });
  return { status: response.status, json: await response.json() };
}

try {
  const page = await fetch(new URL("/payments", base));
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.ok(html.includes("Local preview:"), "Use a development server with local payment storage.");
  for (const text of ["LKR 5,000", "7,000", "LKR 3,000", "013020458964", "P D HATHTHOTUWA", "Hatton National Bank", "Galle", "payment-receipt", "Entity Refund Policy 26.27"]) assert.ok(html.includes(text), `Payment page missing ${text}`);
  const home = await fetch(base).then((response) => response.text());
  assert.ok(home.includes('href="/payments"'));
  const policy = await fetch(new URL("/documents/entity-refund-policy-26-27.pdf", base));
  assert.equal(policy.status, 200);
  assert.equal(Buffer.from(await policy.arrayBuffer()).subarray(0, 5).toString(), "%PDF-");
  // Development-only mode metadata allows this check without writing anything.
  const access = await fetch(new URL("/api/payments", base));
  assert.equal(access.status, 403);
  assert.equal((await access.json()).storage, "local", "Switch PAYMENT_STORAGE to local and restart the dev server before running these tests.");

  for (const [description, data, expectedStatus] of [
    ["bad registration ID", form({ registrationId: "KR7-wrong" }), 400],
    ["missing name", form({ fullName: " " }), 400],
    ["invalid email", form({ email: "not-an-email" }), 400],
    ["missing other entity", form({ entityOther: "" }), 400],
    ["invalid front office", form({ frontOffice: "Unknown" }), 400],
    ["unacknowledged policy", form({ policyAccepted: null }), 400],
    ["missing receipt", form({}, null), 400],
    ["spoofed PNG", form({}, new File(["This is not a PNG"], "fake.png", { type: "image/png" })), 400],
    ["unsupported file", form({}, new File(["<svg/>"], "test.svg", { type: "image/svg+xml" })), 400],
    ["oversized receipt", form({}, new File([Buffer.alloc(3 * 1024 * 1024 + 1)], "large.png", { type: "image/png" })), 413],
    ["honeypot", form({ website: "https://example.invalid" }), 400],
  ]) {
    const result = await post(data);
    assert.equal(result.status, expectedStatus, description);
    assert.equal(result.json.success, false, description);
    console.log(`PASS: ${description}`);
  }
  const foreignOrigin = await fetch(new URL("/api/payments", base), { method: "POST", headers: { Origin: "https://unrelated.example" }, body: form() });
  assert.equal(foreignOrigin.status, 403);

  const successful = await post(form());
  assert.equal(successful.status, 200);
  assert.equal(successful.json.storage, "local", "Receiver must be in local mode.");
  ownsTestRecord = true;
  assert.deepEqual(successful.json, { success: true, submissionId: reference, storage: "local" });
  const record = JSON.parse(await fs.readFile(recordFile, "utf8"));
  assert.equal(record.registrationId, "KR7-0000");
  assert.equal(record.entity, "Local test entity");
  assert.equal(record.faculty, "Local test faculty");
  assert.equal(record.paymentStatus, "Pending verification");
  assert.equal(record.policyAccepted, true);
  assert.equal(record.amount, 3000);
  assert.deepEqual(await fs.readFile(receiptFile), fixture);
  assert.equal((await fs.stat(receiptFile)).mode & 0o777, 0o600);
  const before = await fs.readFile(recordFile, "utf8");
  const retries = await Promise.all([post(form()), post(form()), post(form())]);
  for (const retry of retries) assert.deepEqual(retry.json, successful.json);
  assert.equal(await fs.readFile(recordFile, "utf8"), before, "Retry must not overwrite the original submission.");
  assert.equal((await fetch(new URL(`/data/payments/${reference}.json`, base))).status, 404);
  console.log("PASS: page, homepage link, original policy PDF, private records, receipt upload, normalization, Other options, and concurrent duplicate retries");
} finally {
  if (ownsTestRecord) {
    await fs.unlink(recordFile);
    await fs.unlink(receiptFile);
    console.log("Removed this run's synthetic payment record and receipt.");
  }
}
