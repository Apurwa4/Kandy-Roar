import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import PaymentPortal from "@/components/PaymentPortal";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Delegate payments | Kandy Roar 7.0",
  description: "View Kandy Roar 7.0 delegate fees, bank details and the refund policy, and submit your first-installment receipt.",
};

export default function PaymentsPage() {
  return (
    <div className="min-h-screen bg-[#110609] text-[#f6eedb]">
      <header className="border-b border-[#d4af37]/25 bg-[#16060c]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <Link href="/" aria-label="Kandy Roar 7.0 home" className="flex items-center gap-3">
            <Image src="/images/kandy-roar-logo-transparent.png" alt="Kandy Roar 7.0" width={100} height={53} priority className="h-auto w-24" />
            <span className="font-heading font-bold text-[#fae19c]">Delegate payments</span>
          </Link>
          <Link href="/" className="rounded-lg border border-[#d4af37]/30 px-4 py-2 text-sm text-[#fae19c] hover:bg-[#3a0610]">Back to home</Link>
        </div>
      </header>
      <main><PaymentPortal /></main>
      <Footer />
    </div>
  );
}
