// Exercise the actual Apps Script receiver with in-memory Google service doubles.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";

const source = fs.readFileSync(new URL("../google-apps-script/payment-collection.gs", import.meta.url), "utf8");
const secret = "synthetic-test-secret-0123456789abcdef";
const headers = ["Submission ID", "Submitted at", "Registration ID", "Full name", "Email", "Entity", "Faculty", "Front office", "Installment", "Amount (LKR)", "Payment status", "Receipt URL", "Receipt file ID", "Receipt SHA-256", "Refund policy version", "Policy acknowledged"];

function harness() {
  const rows = [headers];
  const files = new Map();
  let failWrite = false;
  let locked = false;
  const sheet = {
    getLastRow: () => rows.length,
    getRange: (row) => ({
      getValues: () => [headers],
      createTextFinder: (id) => ({ matchEntireCell: () => ({ findNext: () => rows.slice(row - 1).find((values) => values[0] === id) || null }) }),
    }),
    appendRow: (row) => { if (failWrite) { failWrite = false; throw new Error("Simulated interrupted write"); } rows.push(row); },
  };
  const properties = { PAYMENT_WEBHOOK_SECRET: secret, PAYMENT_SPREADSHEET_ID: "test-sheet", PAYMENT_RECEIPTS_FOLDER_ID: "test-private-folder" };
  const context = vm.createContext({
    console: { error() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (name) => properties[name] }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => sheet }), flush() {} },
    LockService: { getScriptLock: () => ({ waitLock() { locked = true; }, hasLock: () => locked, releaseLock() { locked = false; } }) },
    DriveApp: { getFolderById: () => ({
      getFilesByName: (name) => ({ hasNext: () => files.has(name), next: () => files.get(name) }),
      createFile: (blob) => { const file = { getId: () => "private-test-id", getUrl: () => "https://drive.google.com/file/d/private-test-id/view" }; files.set(blob.name, file); return file; },
    }) },
    Utilities: {
      base64Decode: (value) => Array.from(Buffer.from(value, "base64")),
      newBlob: (bytes, type, name) => ({ bytes, type, name }),
      DigestAlgorithm: { SHA_256: "sha256" }, Charset: { UTF_8: "utf8" },
      computeDigest: (algorithm, value) => Array.from(createHash(algorithm).update(typeof value === "string" ? value : Buffer.from(value)).digest()),
    },
    ContentService: { MimeType: { JSON: "application/json" }, createTextOutput: (value) => ({ setMimeType: () => JSON.parse(value) }) },
  });
  vm.runInContext(source, context);
  const call = (data) => context.doPost({ postData: { contents: JSON.stringify(data) } });
  return { call, rows, files, locked: () => locked, interruptWrite: () => { failWrite = true; } };
}

function payload() {
  const bytes = Buffer.from("%PDF-1.4\nSynthetic local test\n%%EOF");
  const receiptSha256 = createHash("sha256").update(bytes).digest("hex");
  const email = "test@example.invalid";
  return {
    secret, submissionId: "KRP-" + createHash("sha256").update(`KR7-0000\n${email}\n${receiptSha256}`).digest("hex").slice(0, 32),
    registrationId: "KR7-0000", submittedAt: new Date().toISOString(), fullName: "=FORMULA()", email,
    entity: "AIESEC in Kandy", faculty: "Science", frontOffice: "iGV", amount: 3000,
    currency: "LKR", policyAccepted: true, policyVersion: "Entity Refund Policy 26.27",
    receiptMimeType: "application/pdf", receiptBase64: bytes.toString("base64"), receiptSize: bytes.length, receiptSha256,
  };
}

test("Apps Script rejects unauthorized, invalid policy, changed amount, and fake receipt data", () => {
  const h = harness();
  for (const change of [{ secret: "wrong" }, { policyAccepted: false }, { amount: 1 }, { receiptBase64: Buffer.from("not a PDF").toString("base64"), receiptSize: 9 }, { receiptSha256: "0".repeat(64) }]) {
    assert.equal(h.call({ ...payload(), ...change }).success, false);
  }
  assert.equal(h.rows.length, 1);
  assert.equal(h.files.size, 0);
  assert.equal(h.locked(), false);
});

test("Apps Script records private receipt links and pending status, escapes formulas, and deduplicates", () => {
  const h = harness();
  const data = payload();
  assert.deepEqual(h.call(data), { success: true, submissionId: data.submissionId });
  assert.equal(h.rows.length, 2);
  assert.equal(h.rows[1][3], "'=FORMULA()");
  assert.equal(h.rows[1][9], 3000);
  assert.equal(h.rows[1][10], "Pending verification");
  assert.ok(h.rows[1][11].startsWith("https://drive.google.com/"));
  assert.equal(h.files.size, 1);
  h.call(data);
  assert.equal(h.rows.length, 2);
  assert.equal(h.files.size, 1);
  assert.equal(h.locked(), false);
});

test("Apps Script reuses an uploaded receipt after an interrupted sheet write", () => {
  const h = harness();
  const data = payload();
  h.interruptWrite();
  assert.equal(h.call(data).success, false);
  assert.equal(h.files.size, 1);
  assert.equal(h.rows.length, 1);
  assert.equal(h.call(data).success, true);
  assert.equal(h.files.size, 1);
  assert.equal(h.rows.length, 2);
  assert.equal(h.locked(), false);
});
