// Run the real receipt route offline, with temporary private storage and no network.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
const { NextRequest } = require("next/server");
const compile = (file) => ts.transpileModule(fs.readFileSync(new URL(file, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
function evaluate(source, customRequire, globals = {}) {
  const exports = {};
  const context = vm.createContext({ exports, module: { exports }, require: customRequire, Buffer, File, URL, AbortSignal, console: { error() {} }, ...globals });
  vm.runInContext(source, context);
  return context.module.exports;
}
const config = evaluate(compile("../src/lib/payment-config.ts"), require);
const routeSource = compile("../src/app/api/payments/route.ts");
const fixture = fs.readFileSync(new URL("../public/images/kandy-roar-logo-transparent.png", import.meta.url));
function data(changes = {}, receipt = new File([fixture], "sample.png", { type: "image/png" })) {
  const form = new FormData();
  for (const [name, value] of Object.entries({ registrationId: "kr7 0000", fullName: "Offline Receipt Test", email: "offline@example.invalid", entity: "Other", entityOther: "Test entity", faculty: "Science", frontOffice: "iGV", policyAccepted: "true", ...changes })) {
    if (value !== null) form.set(name, value);
  }
  if (receipt) form.set("receipt", receipt);
  return form;
}
function harness(env = {}, fetch = () => { throw new Error("Unexpected network request"); }) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "kandy-roar-receipts-"));
  const route = evaluate(routeSource, (name) => name === "@/lib/payment-config" ? config : require(name), {
    process: { env: { NODE_ENV: "development", ...env }, cwd: () => directory }, fetch,
  });
  const post = (form) => route.POST(new NextRequest("http://localhost/api/payments", { method: "POST", body: form }));
  return { route, directory, post, cleanup: () => fs.rmSync(directory, { recursive: true, force: true }) };
}

test("receipt form saves privately, normalizes details, and safely repeats submissions offline", async () => {
  const h = harness();
  try {
    const response = await h.post(data());
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.storage, "local");
    assert.ok(!JSON.stringify(result).includes("offline@example.invalid"));
    const recordPath = path.join(h.directory, "data", "payments", `${result.submissionId}.json`);
    const original = fs.readFileSync(recordPath, "utf8");
    const record = JSON.parse(original);
    assert.equal(record.registrationId, "KR7-0000");
    assert.equal(record.entity, "Test entity");
    assert.equal(record.amount, 3000);
    assert.equal(record.paymentStatus, "Pending verification");
    assert.equal(record.policyAccepted, true);
    const receiptPath = path.join(h.directory, "data", "payments", "receipts", record.receiptName);
    assert.deepEqual(fs.readFileSync(receiptPath), fixture);
    assert.equal(fs.statSync(receiptPath).mode & 0o777, 0o600);
    for (const retry of await Promise.all([h.post(data()), h.post(data())])) assert.deepEqual(await retry.json(), result);
    assert.equal(fs.readFileSync(recordPath, "utf8"), original);
    assert.equal((await h.route.GET()).status, 403);
  } finally { h.cleanup(); }
});

test("receipt form rejects missing details, unacknowledged policy, and invalid uploads", async () => {
  const h = harness();
  try {
    for (const form of [
      data({ registrationId: "invalid" }), data({ fullName: " " }), data({ email: "invalid" }),
      data({ entityOther: "" }), data({ frontOffice: "invalid" }), data({ policyAccepted: null }),
      data({}, null), data({}, new File(["not a PNG"], "fake.png", { type: "image/png" })),
      data({}, new File(["<svg/>"], "image.svg", { type: "image/svg+xml" })), data({ website: "spam" }),
    ]) assert.equal((await h.post(form)).status, 400);
    const oversized = data({}, new File([Buffer.alloc(config.MAX_RECEIPT_BYTES + 1)], "big.png", { type: "image/png" }));
    assert.equal((await h.post(oversized)).status, 413);
    assert.equal(fs.existsSync(path.join(h.directory, "data")), false);
  } finally { h.cleanup(); }
});

test("production refuses local-only saves when Google storage is not configured", async () => {
  const h = harness({ NODE_ENV: "production", PAYMENT_STORAGE: "local" });
  try {
    assert.equal((await h.post(data())).status, 503);
    assert.equal(fs.existsSync(path.join(h.directory, "data")), false);
    assert.equal((await (await h.route.GET()).json()).storage, undefined);
  } finally { h.cleanup(); }
});

test("Google response must confirm the exact submission before showing success", async () => {
  let outgoing;
  let confirm = false;
  const h = harness({ PAYMENT_STORAGE: "google", PAYMENT_GOOGLE_SHEETS_WEBHOOK_URL: "https://script.google.com/macros/s/test/exec", PAYMENT_WEBHOOK_SECRET: "offline-test-secret" }, async (_, options) => {
    outgoing = JSON.parse(options.body);
    return Response.json({ success: true, submissionId: confirm ? outgoing.submissionId : "wrong-reference" });
  });
  try {
    assert.equal((await h.post(data())).status, 502);
    assert.equal(outgoing.secret, "offline-test-secret");
    assert.deepEqual(Buffer.from(outgoing.receiptBase64, "base64"), fixture);
    confirm = true;
    const response = await h.post(data());
    assert.equal(response.status, 200);
    assert.equal((await response.json()).storage, "google");
    assert.equal(fs.existsSync(path.join(h.directory, "data")), false);
  } finally { h.cleanup(); }
});
