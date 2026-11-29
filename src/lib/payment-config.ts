export const PAYMENT = {
  firstInstallment: 3000,
  firstInstallmentDeadline: "2026-12-06T23:59:00+05:30",
  firstInstallmentDeadlineLabel: "6 December 2026 at 11:59 PM",
  estimatedMinimum: 5000,
  estimatedMaximum: 7000,
  accountName: "P D HATHTHOTUWA",
  accountNumber: "013020458964",
  bank: "Hatton National Bank",
  branch: "Galle",
  policyUrl: "/documents/entity-refund-policy-26-27.pdf",
  policyVersion: "Entity Refund Policy 26.27",
} as const;

// Below Vercel's request-body limit, including the multipart form fields.
export const MAX_RECEIPT_BYTES = 3 * 1024 * 1024;
export const RECEIPT_TYPES = ["image/jpeg", "image/png", "application/pdf"];

export const PAYMENT_ENTITY_OPTIONS = [
  "AIESEC in Kandy", "AIESEC in Jaffna", "AIESEC in Vavuniya", "Other",
];
export const PAYMENT_FACULTY_OPTIONS = [
  "Engineering", "Science", "Arts", "Medicine", "Management", "Agriculture",
  "Veterinary Sciences", "Allied Health Sciences", "Dental Sciences", "Other",
];
export const PAYMENT_FRONT_OFFICE_OPTIONS = [
  "iGV", "oGV", "iGTa/e", "oGTa/e", "None / External",
];

export function normalizeRegistrationId(value: string) {
  return value.trim().toUpperCase().replace(/^KR7[\s-]*(\d{4})$/, "KR7-$1");
}
