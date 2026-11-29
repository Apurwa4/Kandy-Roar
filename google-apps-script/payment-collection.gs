// Use a NEW, separate Apps Script project for payment collection.
// Do not replace the registration project's doPost or confirmation-email functions.
// Configure PAYMENT_WEBHOOK_SECRET in Project Settings > Script properties.
// Optional: set PAYMENT_SPREADSHEET_ID and PAYMENT_RECEIPTS_FOLDER_ID to reuse
// existing resources. Otherwise setupPaymentCollection creates them once.

const PAYMENT_HEADERS = [
  "Submission ID", "Submitted at", "Registration ID", "Full name", "Email",
  "Entity", "Faculty", "Front office", "Installment", "Amount (LKR)",
  "Payment status", "Receipt URL", "Receipt file ID", "Receipt SHA-256",
  "Refund policy version", "Policy acknowledged",
];
const PAYMENT_SHEET_NAME = "Payment Responses";

function setupPaymentCollection() {
  const properties = PropertiesService.getScriptProperties();
  const secret = properties.getProperty("PAYMENT_WEBHOOK_SECRET") || "";
  if (secret.length < 32) throw new Error("Set PAYMENT_WEBHOOK_SECRET to a random secret of at least 32 characters in Script properties first.");

  let spreadsheetId = properties.getProperty("PAYMENT_SPREADSHEET_ID");
  if (!spreadsheetId) {
    spreadsheetId = SpreadsheetApp.create("Kandy Roar 7.0 — Delegate Payments").getId();
    properties.setProperty("PAYMENT_SPREADSHEET_ID", spreadsheetId);
  }
  let folderId = properties.getProperty("PAYMENT_RECEIPTS_FOLDER_ID");
  if (!folderId) {
    folderId = DriveApp.createFolder("Kandy Roar 7.0 — Payment Receipts").getId();
    properties.setProperty("PAYMENT_RECEIPTS_FOLDER_ID", folderId);
  }
  const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  const sheet = spreadsheet.getSheetByName(PAYMENT_SHEET_NAME) || spreadsheet.insertSheet(PAYMENT_SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(PAYMENT_HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, PAYMENT_HEADERS.length).setFontWeight("bold");
  }
  paymentCheckHeaders(sheet);
  const folder = DriveApp.getFolderById(folderId);
  // Never enable public/link sharing. Use a new private folder or a folder whose
  // existing sharing is limited to the organizing committee.
  SpreadsheetApp.flush();
  console.log("Payment response sheet: " + spreadsheet.getUrl());
  console.log("Receipt folder: " + folder.getUrl());
  console.log("Ready. Deploy this project as a web app executing as you.");
}

function doGet() {
  return paymentJson({ success: false, error: "Payment records are private." });
}

function doPost(event) {
  let lock;
  try {
    const properties = PropertiesService.getScriptProperties();
    const secret = properties.getProperty("PAYMENT_WEBHOOK_SECRET") || "";
    const spreadsheetId = properties.getProperty("PAYMENT_SPREADSHEET_ID");
    const folderId = properties.getProperty("PAYMENT_RECEIPTS_FOLDER_ID");
    if (secret.length < 32 || !spreadsheetId || !folderId) throw new Error("Payment collection not configured.");
    if (!event || !event.postData || event.postData.contents.length > 4300000) throw new Error("Invalid request.");
    const data = JSON.parse(event.postData.contents);
    if (typeof data.secret !== "string" || data.secret !== secret) return paymentJson({ success: false, error: "Unauthorized." });
    paymentValidate(data);

    lock = LockService.getScriptLock();
    lock.waitLock(20000);
    const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(PAYMENT_SHEET_NAME);
    if (!sheet) throw new Error("Run setupPaymentCollection first.");
    paymentCheckHeaders(sheet);

    // Durable idempotency: retries after a timeout return the original submission.
    if (sheet.getLastRow() > 1) {
      const existing = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1)
        .createTextFinder(data.submissionId).matchEntireCell(true).findNext();
      if (existing) return paymentJson({ success: true, submissionId: data.submissionId });
    }

    const bytes = Utilities.base64Decode(data.receiptBase64);
    if (bytes.length < 1 || bytes.length > 3 * 1024 * 1024 || bytes.length !== data.receiptSize) throw new Error("Invalid receipt size.");
    const prefix = bytes.slice(0, 8).map(function (byte) { return (byte + 256) % 256; });
    const signatures = {
      "image/png": [137, 80, 78, 71, 13, 10, 26, 10],
      "image/jpeg": [255, 216, 255],
      "application/pdf": [37, 80, 68, 70, 45],
    };
    if (!signatures[data.receiptMimeType].every(function (byte, index) { return prefix[index] === byte; })) throw new Error("Invalid receipt contents.");
    const digest = paymentHex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes));
    if (digest !== data.receiptSha256) throw new Error("Receipt checksum mismatch.");
    const expectedId = "KRP-" + paymentHex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
      data.registrationId + "\n" + data.email.toLowerCase() + "\n" + digest, Utilities.Charset.UTF_8)).slice(0, 32);
    if (data.submissionId !== expectedId) throw new Error("Invalid submission reference.");

    const folder = DriveApp.getFolderById(folderId);
    const extension = { "image/png": "png", "image/jpeg": "jpg", "application/pdf": "pdf" }[data.receiptMimeType];
    const filename = data.registrationId + "-" + data.submissionId + "." + extension;
    // Reuse a file created before an interrupted sheet write. Never trash a receipt
    // on an ambiguous failure: the sheet row might already have been committed.
    const files = folder.getFilesByName(filename);
    const file = files.hasNext() ? files.next() : folder.createFile(Utilities.newBlob(bytes, data.receiptMimeType, filename));
    sheet.appendRow([
      data.submissionId, data.submittedAt, data.registrationId,
      paymentSafeCell(data.fullName), paymentSafeCell(data.email),
      paymentSafeCell(data.entity), paymentSafeCell(data.faculty), paymentSafeCell(data.frontOffice),
      "First installment", 3000, "Pending verification", file.getUrl(), file.getId(),
      digest, "Entity Refund Policy 26.27", "Yes",
    ]);
    SpreadsheetApp.flush();
    // Delegate details and private Drive links are never returned to the website.
    return paymentJson({ success: true, submissionId: data.submissionId });
  } catch (_) {
    console.error("Payment collection request could not be confirmed.");
    return paymentJson({ success: false, error: "Payment submission could not be confirmed. Retry with the same receipt." });
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}

function paymentValidate(data) {
  if (!/^KRP-[a-f0-9]{32}$/.test(data.submissionId || "") || !/^KR7-\d{4}$/.test(data.registrationId || "")) throw new Error("Invalid reference.");
  ["fullName", "email", "entity", "faculty", "frontOffice"].forEach(function (field) {
    if (typeof data[field] !== "string" || !data[field].trim() || data[field].length > (field === "email" ? 254 : 150) || /[\x00-\x1f\x7f]/.test(data[field])) throw new Error("Invalid delegate field.");
  });
  if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(data.email)) throw new Error("Invalid email.");
  if (!/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(data.submittedAt || "") || isNaN(Date.parse(data.submittedAt))) throw new Error("Invalid timestamp.");
  if (data.amount !== 3000 || data.currency !== "LKR" || data.policyAccepted !== true || data.policyVersion !== "Entity Refund Policy 26.27") throw new Error("Invalid installment or policy acknowledgment.");
  if (["image/jpeg", "image/png", "application/pdf"].indexOf(data.receiptMimeType) === -1) throw new Error("Invalid receipt type.");
  if (!/^[a-f0-9]{64}$/.test(data.receiptSha256 || "") || typeof data.receiptBase64 !== "string" || data.receiptBase64.length > 4194304) throw new Error("Invalid receipt.");
}

function paymentCheckHeaders(sheet) {
  const headers = sheet.getRange(1, 1, 1, PAYMENT_HEADERS.length).getValues()[0];
  if (!PAYMENT_HEADERS.every(function (header, index) { return headers[index] === header; })) throw new Error("Payment Responses headers do not match. Keep the original column order.");
}

function paymentHex(bytes) {
  return bytes.map(function (byte) { return ("0" + ((byte + 256) % 256).toString(16)).slice(-2); }).join("");
}

function paymentSafeCell(value) {
  // Prevent user-supplied text from becoming a spreadsheet formula.
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function paymentJson(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
