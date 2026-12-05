import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import PaymentPortal from "@/components/PaymentPortal";
import Footer from "@/components/Footer";
import ThemeSwitch from "@/components/ThemeSwitch";

export const metadata: Metadata = {
  title: "Delegate payments | Kandy Roar 7.0",
  description: "View Kandy Roar 7.0 delegate fees, bank details and the refund policy, and submit your first-installment receipt.",
};

export default function PaymentsPage() {
  return (
    <div className="site-surface relative min-h-screen bg-[var(--ui-canvas)] text-[var(--ui-text)]">
      <header className="border-b border-[var(--ui-accent)]/25 bg-[var(--ui-header)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <Link href="/" aria-label="Kandy Roar 7.0 home" className="flex items-center gap-3">
            <Image src="/images/kandy-roar-logo-transparent.png" alt="Kandy Roar 7.0" width={100} height={53} priority className="h-auto w-24" />
            <span className="font-heading font-bold text-[var(--ui-heading)]">Delegate payments</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <ThemeSwitch compact />
            <Link href="/" className="rounded-lg border border-[var(--ui-accent)]/30 px-4 py-2 text-sm text-[var(--ui-heading)] hover:bg-[var(--ui-panel-raised)]">Back to home</Link>
          </div>
        </div>
      </header>
      <main><PaymentPortal /></main>
      <Footer />
    </div>
  );
}
