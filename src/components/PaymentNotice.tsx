import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { PAYMENT } from "@/lib/payment-config";

export default function PaymentNotice() {
  return (
    <section id="payments" aria-labelledby="payment-notice-heading" className="section-shell">
      <div className="hero-registration-panel rounded-3xl p-6 sm:p-9">
        <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div className="space-y-3">
            <p className="text-sm font-semibold uppercase tracking-widest text-[var(--ui-accent)]">Already registered?</p>
            <h2 id="payment-notice-heading" className="font-heading text-2xl font-bold text-[var(--ui-heading)] sm:text-3xl">Your next step: delegate payment</h2>
            <p className="max-w-2xl text-base leading-relaxed text-[var(--ui-text)]/80">
              First installment: <strong className="text-[var(--ui-heading)]">LKR {PAYMENT.firstInstallment.toLocaleString("en-US")}</strong>.
              {" "}The entity is covering a portion of your delegate fee, so your contribution is estimated at LKR 5,000–7,000, pending venue confirmation.
              View the bank details and refund policy, then submit your receipt.
            </p>
            <p className="text-base font-semibold leading-relaxed text-[var(--ui-heading)]">
              First installment deadline extended to <time dateTime={PAYMENT.firstInstallmentDeadline}>{PAYMENT.firstInstallmentDeadlineLabel}</time>.
            </p>
          </div>
          <Link href="/payments" className="gold-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-3 text-base">
            <ReceiptText aria-hidden="true" className="h-5 w-5" /> Payment details & receipt
          </Link>
        </div>
      </div>
    </section>
  );
}
