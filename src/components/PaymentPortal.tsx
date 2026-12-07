"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Check, CheckCircle2, ChevronDown, Copy, Download, FileText, Landmark, LoaderCircle, Phone, ReceiptText, Upload } from "lucide-react";
import { MAX_RECEIPT_BYTES, normalizeRegistrationId, PAYMENT, PAYMENT_ENTITY_OPTIONS, PAYMENT_FACULTY_OPTIONS, PAYMENT_FRONT_OFFICE_OPTIONS, RECEIPT_TYPES } from "@/lib/payment-config";

const inputClass = "mt-2 min-h-12 w-full rounded-xl border border-[var(--ui-form-border)] bg-white px-4 py-3 text-base text-[var(--ui-form-text)] outline-none focus:border-[var(--ui-strong)] focus:ring-2 focus:ring-[var(--ui-strong)]/20";

function Choice({ name, label, options }: { name: string; label: string; options: string[] }) {
  const [value, setValue] = useState("");
  return (
    <div>
      <label htmlFor={`payment-${name}`} className="text-sm font-semibold">{label} <span aria-hidden="true">*</span></label>
      <div className="relative">
        <select id={`payment-${name}`} name={name} required value={value} onChange={(event) => setValue(event.target.value)} className={`${inputClass} appearance-none pr-10`}>
          <option value="" disabled>Select {label.toLowerCase()}</option>
          {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-6 h-5 w-5" />
      </div>
      {value === "Other" && (
        <div className="mt-3">
          <label htmlFor={`payment-${name}-other`} className="text-sm font-semibold">Specify your {label.toLowerCase()} <span aria-hidden="true">*</span></label>
          <input id={`payment-${name}-other`} name={`${name}Other`} required maxLength={150} className={inputClass} />
        </div>
      )}
    </div>
  );
}

export default function PaymentPortal() {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ submissionId: string; storage: string } | null>(null);
  const [formKey, setFormKey] = useState(0);
  const feedbackRef = useRef<HTMLDivElement>(null);

  async function copyAccount() {
    try {
      await navigator.clipboard.writeText(PAYMENT.accountNumber);
      setCopied(true);
      setCopyError("");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError("Select and copy the account number above.");
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError("");
    const data = new FormData(event.currentTarget);
    const file = data.get("receipt");
    if (!(file instanceof File) || !file.size) return setError("Please attach your payment receipt.");
    if (file.size > MAX_RECEIPT_BYTES) return setError("Your receipt must be 3 MB or smaller.");
    if (!RECEIPT_TYPES.includes(file.type)) return setError("Please upload a JPG, PNG, or PDF receipt.");
    data.set("registrationId", normalizeRegistrationId(String(data.get("registrationId") || "")));
    setSubmitting(true);
    try {
      const response = await fetch("/api/payments", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Your receipt could not be submitted. Please try again.");
      setSuccess({ submissionId: result.submissionId, storage: result.storage });
      requestAnimationFrame(() => {
        feedbackRef.current?.focus();
        feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "We could not confirm your submission. Please retry using the same receipt.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section-shell" aria-labelledby="payment-heading">
      <div className="mx-auto mb-9 max-w-3xl space-y-4 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--ui-accent)]">Kandy Roar 7.0 · AIESEC in Kandy</p>
        <h1 id="payment-heading" className="section-title text-[var(--ui-heading)]">Prepare for the royal gathering</h1>
        <p className="text-base leading-relaxed text-[var(--ui-text)]/80">Make your first installment, keep your receipt, and share your payment details with the organizing committee.</p>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--ui-accent)]/30 bg-[var(--ui-panel)] p-6">
          <p className="text-sm font-semibold uppercase tracking-widest text-[var(--ui-accent)]">Estimated delegate contribution</p>
          <p className="mt-3 font-heading text-3xl font-bold text-[var(--ui-heading)]">LKR 5,000–7,000</p>
          <p className="mt-3 text-base leading-relaxed text-[var(--ui-text)]/75">The entity is covering a portion of your delegate fee, so your contribution is estimated at LKR 5,000–7,000. The final amount and remaining balance will be announced once the venue is confirmed.</p>
        </div>
        <div className="hero-registration-panel rounded-2xl p-6">
          <p className="text-sm font-semibold uppercase tracking-widest text-[var(--ui-accent)]">First installment</p>
          <p className="mt-3 font-heading text-3xl font-bold text-[var(--ui-heading)]">LKR {PAYMENT.firstInstallment.toLocaleString("en-US")}</p>
          <p className="mt-4 rounded-xl border border-[var(--ui-accent)]/40 bg-[var(--ui-canvas)]/40 p-3 text-base font-semibold leading-relaxed text-[var(--ui-heading)]">
            Payment deadline extended to <time dateTime={PAYMENT.firstInstallmentDeadline}>{PAYMENT.firstInstallmentDeadlineLabel}</time>.
          </p>
          <p className="mt-3 text-base leading-relaxed text-[var(--ui-text)]/75">This installment counts toward your portion of the delegate fee. Submit the receipt below after making the transfer.</p>
        </div>
      </div>

      <div className="grid items-start gap-7 lg:grid-cols-[0.85fr_1.15fr]">
        <aside className="min-w-0 space-y-6">
          <div className="rounded-2xl border border-[var(--ui-accent)]/30 bg-[var(--ui-panel)]/80 p-6 sm:p-7">
            <h2 className="flex items-center gap-3 font-heading text-xl font-bold text-[var(--ui-heading)]"><Landmark aria-hidden="true" className="h-6 w-6 shrink-0" />Bank transfer details</h2>
            <dl className="mt-6 space-y-5 text-base">
              {[["Account name", PAYMENT.accountName], ["Account number", PAYMENT.accountNumber], ["Bank", PAYMENT.bank], ["Branch", PAYMENT.branch]].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-[var(--ui-text)]/65">{label}</dt>
                  <dd className={`mt-1 break-words font-semibold text-[var(--ui-heading)] ${label === "Account number" ? "font-mono text-xl tracking-wide select-all" : ""}`}>{value}</dd>
                </div>
              ))}
            </dl>
            <button type="button" onClick={copyAccount} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--ui-accent)]/40 px-4 py-2 text-sm text-[var(--ui-heading)] hover:bg-[var(--ui-panel-hover)]">
              {copied ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}{copied ? "Account number copied" : "Copy account number"}
            </button>
            <p role="status" className="mt-2 text-sm text-[var(--ui-heading)]">{copyError}</p>
            <p className="mt-4 border-t border-[var(--ui-accent)]/20 pt-4 text-base leading-relaxed text-[var(--ui-text)]/80">Use <strong>ID_firstname</strong> as the payment remarks/reference when making your bank transfer. For example: <span className="break-all font-mono">KR7-1234_Kavishka</span>.</p>
          </div>

          <div className="rounded-2xl border border-[var(--ui-accent)]/30 bg-[var(--ui-panel)]/80 p-6 sm:p-7">
            <h2 className="flex items-center gap-3 font-heading text-xl font-bold text-[var(--ui-heading)]"><Phone aria-hidden="true" className="h-6 w-6 shrink-0" />Payment enquiries</h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--ui-text)]/80">For any payment-related questions, contact our Finance &amp; Legal team.</p>
            <div className="mt-5 space-y-4">
              {[
                { name: "Apurwa", role: "OCVP Finance", phone: "+94 76 845 0570", href: "tel:+94768450570" },
                { name: "Pavithri", role: "LCVP FnL", phone: "+94 71 243 8918", href: "tel:+94712438918" },
              ].map((contact) => (
                <div key={contact.href} className="rounded-xl border border-[var(--ui-accent)]/20 bg-[var(--ui-canvas)]/40 px-4 py-3">
                  <h3 className="text-base font-semibold text-[var(--ui-heading)]">{contact.name}</h3>
                  <p className="mt-1 text-sm text-[var(--ui-text)]/70">{contact.role}</p>
                  <a href={contact.href} className="mt-1 inline-flex min-h-11 items-center gap-2 text-base font-semibold text-[var(--ui-heading)] underline underline-offset-4 hover:text-white">
                    <Phone aria-hidden="true" className="h-4 w-4 shrink-0" />{contact.phone}
                  </a>
                </div>
              ))}
            </div>
          </div>

          <div id="refund-policy" className="rounded-2xl border border-[var(--ui-accent)]/30 bg-[var(--ui-panel)]/80 p-6 sm:p-7">
            <h2 className="flex items-center gap-3 font-heading text-xl font-bold text-[var(--ui-heading)]"><FileText aria-hidden="true" className="h-6 w-6 shrink-0" />Refund policy</h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--ui-text)]/80">Please read AIESEC in Kandy&apos;s Entity Refund Policy for term 26.27 before paying. See section 6, &ldquo;Entity Events,&rdquo; for the delegate fee refund provisions.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={`${PAYMENT.policyUrl}#page=18`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--ui-accent)]/40 px-4 py-2 text-sm font-semibold text-[var(--ui-heading)] hover:bg-[var(--ui-panel-hover)]"><FileText aria-hidden="true" className="h-4 w-4" />Read booklet</a>
              <a href={PAYMENT.policyUrl} download="Entity Refund Policy 26.27.pdf" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--ui-accent)]/40 px-4 py-2 text-sm font-semibold text-[var(--ui-heading)] hover:bg-[var(--ui-panel-hover)]"><Download aria-hidden="true" className="h-4 w-4" />Download PDF</a>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-[var(--ui-text)]/70">Questions about the policy? <a href="mailto:pavithrihaththotuwa@aiesec.net" className="break-all text-[var(--ui-heading)] underline underline-offset-4">Contact Pavithri, LCVP Finance &amp; Legal</a>.</p>
          </div>
          <p className="px-1 text-sm leading-relaxed text-[var(--ui-text)]/70">Can&apos;t find your registration ID? Check your registration confirmation, or contact <a href="mailto:kavishkaaushadi@aiesec.net" className="text-[var(--ui-heading)] underline underline-offset-4">Kavishka</a> or <a href="mailto:dilshibandara@aiesec.net" className="text-[var(--ui-heading)] underline underline-offset-4">Dilshini</a>.</p>
        </aside>

        <div className="min-w-0 rounded-2xl border border-[var(--ui-form-border)] bg-[var(--ui-form)] p-6 text-[var(--ui-form-text)] sm:p-8">
          {success ? (
            <div ref={feedbackRef} role="status" tabIndex={-1} className="space-y-5 rounded-xl outline-none">
              <CheckCircle2 aria-hidden="true" className="h-12 w-12 text-[#43662c]" />
              <h2 className="font-heading text-2xl font-bold text-[var(--ui-strong)]">{success.storage === "local" ? "Test receipt saved locally" : "Receipt submitted"}</h2>
              <p className="text-base leading-relaxed">{success.storage === "local" ? "This is a local test. Your details and receipt were saved on this computer and were not sent to Google Sheets." : "Your payment details and receipt have been submitted to the organizing committee for verification. This submission does not confirm that your payment has been approved."}</p>
              <div className="rounded-xl border border-[var(--ui-form-border)] bg-white p-4">
                <p className="text-sm font-semibold">Submission reference</p>
                <p className="mt-2 break-all font-mono text-sm text-[var(--ui-strong)]">{success.submissionId}</p>
                <p className="mt-3 text-sm">Status: {success.storage === "local" ? "Local test · pending verification" : "Pending verification"}</p>
              </div>
              <p className="text-sm leading-relaxed">Keep this reference and your original receipt for your records.</p>
              <Link href="/" className="gold-btn inline-flex min-h-12 items-center rounded-xl px-5 py-3">Back to Kandy Roar</Link>
              {success.storage === "local" && <button type="button" onClick={() => { setSuccess(null); setReceipt(null); setFormKey((key) => key + 1); }} className="block text-sm font-semibold text-[var(--ui-strong)] underline underline-offset-4">Test another submission</button>}
            </div>
          ) : (
            <>
              <h2 className="flex items-center gap-3 font-heading text-2xl font-bold text-[var(--ui-strong)]"><ReceiptText aria-hidden="true" className="h-6 w-6 shrink-0" />Submit your payment receipt</h2>
              <p className="mt-3 text-base leading-relaxed text-[var(--ui-muted)]">For registered delegates paying the LKR 3,000 first installment. All fields are required.</p>
              {process.env.NODE_ENV === "development" && <p className="mt-4 rounded-lg border border-[var(--ui-form-border)] bg-[var(--ui-note)] p-3 text-sm leading-relaxed">Local preview: submissions stay on this computer unless Google Sheets testing is explicitly enabled in the server configuration.</p>}
              <form key={formKey} onSubmit={submit} className="mt-6 space-y-5">
                <fieldset disabled={submitting} className="space-y-5 disabled:opacity-70">
                  <legend className="sr-only">Delegate and payment details</legend>
                  <div>
                    <label htmlFor="payment-registration-id" className="text-sm font-semibold">Registration ID <span aria-hidden="true">*</span></label>
                    <input id="payment-registration-id" name="registrationId" required maxLength={20} pattern="[Kk][Rr]7[\s\-]*[0-9]{4}" title="Enter your registration code, for example KR7-1234 or KR7 1234." placeholder="KR7-1234" aria-describedby="payment-id-help" className={`${inputClass} font-mono uppercase`} />
                    <p id="payment-id-help" className="mt-2 text-sm text-[var(--ui-muted)]">Use the code from your registration confirmation.</p>
                  </div>
                  <div>
                    <label htmlFor="payment-name" className="text-sm font-semibold">Full name <span aria-hidden="true">*</span></label>
                    <input id="payment-name" name="fullName" autoComplete="name" required maxLength={150} className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="payment-email" className="text-sm font-semibold">Email address <span aria-hidden="true">*</span></label>
                    <input id="payment-email" name="email" type="email" autoComplete="email" required maxLength={254} aria-describedby="payment-email-help" className={inputClass} />
                    <p id="payment-email-help" className="mt-2 text-sm text-[var(--ui-muted)]">Use the same email address you registered with.</p>
                  </div>
                  <Choice name="entity" label="AIESEC entity" options={PAYMENT_ENTITY_OPTIONS} />
                  <Choice name="faculty" label="Faculty" options={PAYMENT_FACULTY_OPTIONS} />
                  <Choice name="frontOffice" label="Front office" options={PAYMENT_FRONT_OFFICE_OPTIONS} />
                  <div>
                    <label htmlFor="payment-receipt" className="flex items-center gap-2 text-sm font-semibold"><Upload aria-hidden="true" className="h-4 w-4" />Payment receipt <span aria-hidden="true">*</span></label>
                    <input id="payment-receipt" name="receipt" type="file" accept="image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf" required aria-describedby="payment-receipt-help payment-receipt-remarks" className={`${inputClass} cursor-pointer px-3 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[var(--ui-strong)] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white`} onChange={(event) => {
                      const file = event.target.files?.[0] || null;
                      const message = file && (file.size > MAX_RECEIPT_BYTES ? "Your receipt must be 3 MB or smaller." : !RECEIPT_TYPES.includes(file.type) ? "Please upload a JPG, PNG, or PDF receipt." : "");
                      event.target.setCustomValidity(message || "");
                      setReceipt(file);
                      setError(message || "");
                    }} />
                    <p id="payment-receipt-help" className="mt-2 text-sm leading-relaxed text-[var(--ui-muted)]">JPG, PNG, or PDF · maximum 3 MB. Make sure the amount, date, and transaction reference are readable.</p>
                    <p id="payment-receipt-remarks" className="mt-3 rounded-lg border border-[var(--ui-form-border)] bg-[var(--ui-note)] p-3 text-sm leading-relaxed text-[var(--ui-strong)]"><strong>Payment remarks:</strong> Please enter your registration ID and first name as <strong>ID_firstname</strong> when making the bank transfer. For example: <span className="break-all font-mono">KR7-1234_Kavishka</span>.</p>
                    {receipt && <p className="mt-2 break-all text-sm font-semibold text-[var(--ui-strong)]">Selected: {receipt.name} ({(receipt.size / 1024).toFixed(0)} KB)</p>}
                  </div>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--ui-form-border)] bg-white p-4 text-sm leading-relaxed">
                    <input name="policyAccepted" type="checkbox" value="true" required className="mt-1 h-5 w-5 shrink-0 accent-[var(--ui-strong)]" />
                    <span>I have read the <a href={PAYMENT.policyUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--ui-strong)] underline underline-offset-4">Entity Refund Policy 26.27</a> and understand that my final contribution to the delegate fee is pending venue confirmation.</span>
                  </label>
                  <div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
                </fieldset>
                {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-4 text-sm leading-relaxed text-red-900"><AlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />{error}</p>}
                <button disabled={submitting} type="submit" className="gold-btn inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-xl px-5 py-4 text-base disabled:cursor-wait disabled:opacity-60">
                  {submitting ? <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin" /> : <Upload aria-hidden="true" className="h-5 w-5" />}{submitting ? "Submitting receipt…" : "Submit payment receipt"}
                </button>
                <p className="text-sm leading-relaxed text-[var(--ui-muted)]">Your details and receipt are collected for payment verification by the organizing committee. Payment approval follows a manual review.</p>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
