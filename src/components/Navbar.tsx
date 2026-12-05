"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ScrollText, ShoppingBag, Menu, X, FileCheck2, Users, ReceiptText } from "lucide-react";

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[var(--ui-header)]/90 backdrop-blur-md border-b border-[var(--ui-accent)]/25 shadow-xl transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo & Brand using the full official Kandy Roar logo */}
          <div
            onClick={() => scrollToSection("hero")}
            className="flex min-w-0 items-center gap-2.5 cursor-pointer group"
          >
            <div className="relative w-12 sm:w-20 h-10 sm:h-12 shrink-0 group-hover:scale-105 transition-transform">
                <Image
                  src="/images/kandy-roar-logo-transparent.png"
                  alt="Kandy Roar Official Logo"
                  fill
                  sizes="(min-width: 640px) 80px, 48px"
                  className="object-contain"
                  priority
                />
            </div>
            <div className="flex min-w-0 flex-col">
              <div className="flex items-center gap-2">
                <span className="font-heading font-bold tracking-wide text-sm sm:text-xl text-[var(--ui-text)] group-hover:text-[var(--ui-heading)] transition-colors">
                  KANDY ROAR <span className="text-[var(--ui-accent)]">7.0</span>
                </span>
              </div>
              <span className="hidden xl:block text-[10px] text-[var(--ui-accent)]/80 tracking-wide uppercase font-medium">
                AIESEC in Kandy • LEADERSHIP DEVELOPMENT SEMINAR
              </span>
              <span className="text-[9px] sm:text-[10px] text-[var(--ui-accent)]/80 uppercase tracking-wide xl:hidden">AIESEC in Kandy · LDS</span>
            </div>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden xl:flex items-center gap-5">
            <Link href="/payments" className="flex items-center gap-2 text-sm font-medium text-[var(--ui-heading)] transition-colors hover:text-[var(--ui-accent)]">
              <ReceiptText aria-hidden="true" className="h-4 w-4 text-[var(--ui-accent)]" />
              <span>Payments</span>
            </Link>
            <button
              onClick={() => scrollToSection("conference-team")}
              className="text-sm font-medium text-[var(--ui-text)]/85 hover:text-[var(--ui-accent)] transition-colors flex items-center gap-2"
            >
              <Users className="w-4 h-4 text-[var(--ui-accent)]" />
              <span>Conference Team</span>
            </button>
            <button
              onClick={() => scrollToSection("proclamation")}
              className="text-sm font-medium text-[var(--ui-text)]/85 hover:text-[var(--ui-accent)] transition-colors flex items-center gap-2"
            >
              <ScrollText className="w-4 h-4 text-[var(--ui-accent)]" />
              <span>Royal Decree</span>
            </button>

            <button
              onClick={() => scrollToSection("registration")}
              className="text-sm font-medium text-[var(--ui-text)]/85 hover:text-[var(--ui-accent)] transition-colors flex items-center gap-2"
            >
              <FileCheck2 className="w-4 h-4 text-[var(--ui-accent)]" />
              <span>Royal Registry</span>
            </button>

            {/* Shop Nav Item with Coming Soon Badge */}
            <button
              type="button"
              disabled
              title="Royal Shop — coming soon"
              className="relative px-3.5 py-1.5 rounded-lg bg-[var(--ui-panel-raised)]/70 border border-[var(--ui-accent)]/30 text-sm font-medium text-[var(--ui-heading)] flex items-center gap-2 cursor-not-allowed"
            >
              <ShoppingBag className="w-4 h-4 text-[var(--ui-accent)]" />
              <span>Royal Shop</span>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--ui-accent)] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--ui-detail)]"></span>
              </span>
              <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-[var(--ui-accent)] text-[var(--ui-panel)] font-mono">
                Merch Soon
              </span>
            </button>

            {/* Register CTA */}
            <button
              onClick={() => scrollToSection("registration")}
              className="gold-btn px-6 py-2.5 rounded-full text-xs sm:text-sm uppercase tracking-wider font-bold flex items-center gap-2"
            >
              <ScrollText className="w-4 h-4" />
              <span>Register Now</span>
            </button>
          </nav>

          {/* Mobile Menu Button */}
          <div className="flex xl:hidden shrink-0 items-center gap-2">
            <button
              type="button"
              disabled
              title="Royal Shop — coming soon"
              className="p-2 rounded-lg bg-[var(--ui-panel-raised)] text-[var(--ui-heading)] border border-[var(--ui-accent)]/30 text-xs flex items-center gap-1.5 cursor-not-allowed"
            >
              <ShoppingBag className="w-4 h-4 text-[var(--ui-accent)]" />
              <span className="text-[10px] uppercase font-bold">Shop</span>
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              className="p-2 rounded-lg bg-[var(--ui-panel)] text-[var(--ui-heading)] border border-[var(--ui-accent)]/30 focus:outline-none"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div id="mobile-navigation" className="xl:hidden bg-[var(--ui-drawer)] border-b border-[var(--ui-accent)]/30 px-4 pt-3 pb-6 space-y-3 shadow-2xl">
          <Link href="/payments" onClick={() => setMobileMenuOpen(false)} className="flex w-full items-center gap-2.5 rounded-md border border-[var(--ui-accent)]/30 px-3 py-2.5 text-left text-sm text-[var(--ui-heading)] hover:bg-[var(--ui-panel-raised)]">
            <ReceiptText aria-hidden="true" className="h-4 w-4 text-[var(--ui-accent)]" />
            <span>Payment details & receipt</span>
          </Link>
          <button
            onClick={() => scrollToSection("conference-team")}
            className="w-full text-left py-2.5 px-3 rounded-md text-[var(--ui-text)] hover:bg-[var(--ui-panel-raised)] flex items-center gap-2.5 text-sm"
          >
            <Users className="w-4 h-4 text-[var(--ui-accent)]" />
            <span>Conference Team</span>
          </button>
          <button
            onClick={() => scrollToSection("proclamation")}
            className="w-full text-left py-2.5 px-3 rounded-md text-[var(--ui-text)] hover:bg-[var(--ui-panel-raised)] flex items-center gap-2.5 text-sm"
          >
            <ScrollText className="w-4 h-4 text-[var(--ui-accent)]" />
            <span>Royal Decree & Proclamation</span>
          </button>
          <button
            onClick={() => scrollToSection("registration")}
            className="w-full text-left py-2.5 px-3 rounded-md text-[var(--ui-text)] hover:bg-[var(--ui-panel-raised)] flex items-center gap-2.5 text-sm"
          >
            <FileCheck2 className="w-4 h-4 text-[var(--ui-accent)]" />
            <span>Royal Registry Form</span>
          </button>
          <button
            type="button"
            disabled
            title="Royal Shop — coming soon"
            className="w-full text-left py-2.5 px-3 rounded-md bg-[var(--ui-panel-raised)]/80 text-[var(--ui-heading)] border border-[var(--ui-accent)]/30 flex items-center justify-between text-sm cursor-not-allowed"
          >
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[var(--ui-accent)]" />
              <span>Royal Shop & Merch</span>
            </div>
            <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-[var(--ui-accent)] text-[var(--ui-panel)]">
              Coming Soon
            </span>
          </button>
          <button
            onClick={() => scrollToSection("registration")}
            className="w-full gold-btn py-3 rounded-xl text-center text-xs uppercase font-bold tracking-widest shadow-lg mt-2"
          >
            Answer The Call • Register
          </button>
        </div>
      )}
    </header>
  );
}
