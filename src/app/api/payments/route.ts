import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { MAX_RECEIPT_BYTES, normalizeRegistrationId, PAYMENT, PAYMENT_ENTITY_OPTIONS, PAYMENT_FACULTY_OPTIONS, PAYMENT_FRONT_OFFICE_OPTIONS, RECEIPT_TYPES } from "@/lib/payment-config";

export const maxDuration = 60;

function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function invalid(error: string, status = 400) {
  return reply({ success: false, error }, status);
}

function isLocalStorage() {
  return process.env.NODE_ENV === "development" && process.env.VERCEL !== "1" &&
    (!process.env.PAYMENT_STORAGE || process.env.PAYMENT_STORAGE === "local");
}

export async function GET() {
  return reply({
    success: false,
    error: "Payment records and receipts are private to the organizing committee.",
    ...(process.env.NODE_ENV === "development" ? { storage: isLocalStorage() ? "local" : "google" } : {}),
  }, 403);
}

function receiptExtension(bytes: Buffer, mimeType: string) {
  if (mimeType === "application/pdf" && bytes.subarray(0, 5).toString("ascii") === "%PDF-") return "pdf";
  if (mimeType === "image/png" && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (mimeType === "image/jpeg" && bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "jpg";
  return null;
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== request.headers.get("host")) return invalid("Please submit from the Kandy Roar website.", 403);
    } catch {
      return invalid("Invalid request origin.", 403);
    }
  }

  const local = isLocalStorage();
  const webhookUrl = process.env.PAYMENT_GOOGLE_SHEETS_WEBHOOK_URL?.trim();
  const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
  if (!local && (process.env.PAYMENT_STORAGE !== "google" || !webhookUrl || !webhookSecret)) {
    return invalid("Payment receipt submissions are not available yet. Please contact the organizing committee.", 503);
  }
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) return invalid("Please submit the payment form with a receipt.");
  if (Number(request.headers.get("content-length")) > MAX_RECEIPT_BYTES + 64 * 1024) return invalid("The receipt must be 3 MB or smaller.", 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return invalid("The uploaded form could not be read. Please try again.");
  }
  if (form.get("website")) return invalid("Submission could not be accepted.", 400);

  const fields: Record<string, string> = {};
  for (const name of ["registrationId", "fullName", "email", "entity", "faculty", "frontOffice"]) {
    const value = form.get(name);
    if (typeof value !== "string" || !value.trim() || value.length > (name === "email" ? 254 : 150) || /[\x00-\x1f\x7f]/.test(value)) {
      return invalid(`Please provide a valid ${name === "registrationId" ? "registration ID" : name === "fullName" ? "full name" : name === "frontOffice" ? "front office" : name}.`);
    }
    fields[name] = value.trim();
  }
  fields.registrationId = normalizeRegistrationId(fields.registrationId);
  if (!/^KR7-\d{4}$/.test(fields.registrationId)) return invalid("Enter your registration ID in the format KR7-1234.");
  if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(fields.email)) return invalid("Please provide a valid email address.");
  fields.email = fields.email.toLowerCase();

  for (const [name, options] of [["entity", PAYMENT_ENTITY_OPTIONS], ["faculty", PAYMENT_FACULTY_OPTIONS], ["frontOffice", PAYMENT_FRONT_OFFICE_OPTIONS]] as const) {
    if (!options.includes(fields[name])) return invalid(`Please select a valid ${name}.`);
    if (fields[name] === "Other") {
      const other = form.get(`${name}Other`);
      if (typeof other !== "string" || !other.trim() || other.length > 150 || /[\x00-\x1f\x7f]/.test(other)) return invalid(`Please specify your ${name}.`);
      fields[name] = other.trim();
    }
  }
  if (form.get("policyAccepted") !== "true") return invalid("Please read and acknowledge the refund policy before submitting.");

  const receipt = form.get("receipt");
  if (!(receipt instanceof File) || receipt.size === 0) return invalid("Please attach your payment receipt.");
  if (receipt.size > MAX_RECEIPT_BYTES) return invalid("Your receipt must be 3 MB or smaller.", 413);
  if (!RECEIPT_TYPES.includes(receipt.type)) return invalid("Please upload a JPG, PNG, or PDF receipt.");

  try {
    const bytes = Buffer.from(await receipt.arrayBuffer());
    const extension = receiptExtension(bytes, receipt.type);
    if (!extension) return invalid("The receipt contents do not match its file type. Please upload a valid JPG, PNG, or PDF.");
    const receiptSha256 = createHash("sha256").update(bytes).digest("hex");
    // The same registration, email and receipt produce the same reference on retries.
    const submissionId = "KRP-" + createHash("sha256").update(`${fields.registrationId}\n${fields.email}\n${receiptSha256}`).digest("hex").slice(0, 32);
    const record = {
      submissionId,
      submittedAt: new Date().toISOString(),
      ...fields,
      installment: "First installment",
      amount: PAYMENT.firstInstallment,
      currency: "LKR",
      paymentStatus: "Pending verification",
      policyVersion: PAYMENT.policyVersion,
      policyAccepted: true,
      receiptName: `${fields.registrationId}-${submissionId}.${extension}`,
      receiptMimeType: receipt.type,
      receiptSize: bytes.length,
      receiptSha256,
    };

    if (local) {
      // Development only. These folders are ignored by Git and never publicly served.
      const directory = path.join(process.cwd(), "data", "payments");
      const receiptsDirectory = path.join(directory, "receipts");
      fs.mkdirSync(receiptsDirectory, { recursive: true, mode: 0o700 });
      const recordPath = path.join(directory, `${submissionId}.json`);
      if (!fs.existsSync(recordPath)) {
        fs.writeFileSync(path.join(receiptsDirectory, record.receiptName), bytes, { mode: 0o600 });
        const temporaryPath = `${recordPath}.tmp`;
        fs.writeFileSync(temporaryPath, JSON.stringify({ ...record, storage: "local" }, null, 2), { mode: 0o600 });
        fs.renameSync(temporaryPath, recordPath);
      }
      return reply({ success: true, submissionId, storage: "local" });
    }

    try {
      const endpoint = new URL(webhookUrl!);
      if (endpoint.protocol !== "https:" || endpoint.hostname !== "script.google.com" || !/^\/macros\/s\/[^/]+\/exec$/.test(endpoint.pathname)) {
        throw new Error("Invalid Apps Script endpoint configuration.");
      }
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ ...record, secret: webhookSecret, receiptBase64: bytes.toString("base64") }),
        redirect: "follow",
        signal: AbortSignal.timeout(25_000),
      });
      const result = await response.json();
      if (!response.ok || result.success !== true || result.submissionId !== submissionId) throw new Error("Payment save not confirmed.");
      return reply({ success: true, submissionId, storage: "google" });
    } catch {
      // Do not log bank receipts, delegate details, or webhook credentials.
      console.error("Google Sheets payment save was not confirmed.");
      return invalid("We could not confirm your receipt was saved. Please retry with the same registration ID, email, and receipt; a repeated submission will not create a duplicate.", 502);
    }
  } catch {
    console.error("Payment receipt could not be saved.");
    return invalid("Your receipt could not be saved. Please try again or contact the organizing committee.", 500);
  }
}
