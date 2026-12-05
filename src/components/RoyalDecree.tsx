"use client";

import React from "react";
import KingdomArtwork from "@/components/KingdomArtwork";
import { Shield, Award, Users, Compass, Music } from "lucide-react";

export default function RoyalDecree() {
  const pillars = [
    {
      icon: Users,
      title: "Interactive Sessions",
      subtitle: "Learn, Share & Lead",
      description:
        "Build your leadership skills through hands-on activities, meaningful discussions, and shared learning with fellow delegates.",
    },
    {
      icon: Award,
      title: "Nova 26'",
      subtitle: "The Award Ceremony",
      description:
        "Celebrate achievements, recognize dedication, and honour the people who make AIESEC in Kandy shine.",
    },
    {
      icon: Compass,
      title: "OBT",
      subtitle: "Outbound Training",
      description:
        "Step outdoors for team challenges that build trust, strengthen collaboration, and put your leadership into action.",
    },
    {
      icon: Music,
      title: "DJ Party",
      subtitle: "Music, Dance & Celebration",
      description:
        "Celebrate together, hit the dance floor, and make unforgettable memories with fellow delegates at the DJ party.",
    },
  ];

  return (
    <section id="proclamation" className="section-shell relative">
      <div data-reveal className="page-reveal mb-8 flex flex-col-reverse items-center justify-between gap-5 md:flex-row md:gap-8">
        <div className="space-y-3 text-center md:max-w-3xl md:text-left">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--ui-panel-raised)] border border-[var(--ui-accent)]/40 text-xs font-bold text-[var(--ui-heading)] uppercase tracking-wider">
          <Shield className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
          <span>The Royal Experience</span>
        </div>
        <h2 className="section-title text-[var(--ui-white-heading)]">
          The Pillars of <span className="gold-text">Kandy Roar 7.0</span>
        </h2>
        <p className="section-description text-[var(--ui-text)]/75 max-w-2xl mx-auto">
          An immersive two-day residential seminar rooted in Kandyan heritage, designed to ignite
          your leadership journey.
        </p>
        </div>
        <KingdomArtwork kind="dancer" className="h-40 w-40 md:h-48 md:w-48" sizes="(min-width: 768px) 192px, 160px" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {pillars.map((p, idx) => {
          const IconComponent = p.icon;
          return (
            <div
              key={idx}
              data-reveal
              className="page-reveal crimson-card crimson-card-hover rounded-2xl p-6 flex flex-col justify-between group"
            >
              <div>
                <div className="mb-4 p-3 rounded-2xl bg-[var(--ui-panel-raised)] border border-[var(--ui-accent)]/30 inline-block group-hover:scale-110 transition-transform">
                  <IconComponent className="w-7 h-7 text-[var(--ui-accent)]" />
                </div>
                <h3 className="font-heading font-black text-lg text-[var(--ui-white-heading)] group-hover:text-[var(--ui-heading)] transition-colors">
                  {p.title}
                </h3>
                <div className="text-xs text-[var(--ui-accent)] font-semibold mt-0.5 mb-2.5">
                  {p.subtitle}
                </div>
                <p className="text-sm text-[var(--ui-text)]/75 leading-relaxed">
                  {p.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-[var(--ui-accent)]/20">
                <span className="text-[10px] text-[var(--ui-accent)]">The Kandyan Kingdom</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
