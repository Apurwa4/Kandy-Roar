"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Crown, Users } from "lucide-react";

type Member = { name: string; role: string; image?: string };
type Group = { title: string; members: Member[] };

const portrait = (name: string, role: string, image = `/images/team/${name.toLowerCase()}.png`): Member => ({ name, role, image });
const apurwaPortrait = "/images/team/apurwa-portrait.png";
const eb: Group[] = [
  { title: "Local Committee President", members: [{ name: "Lahiru", role: "LCP", image: "/images/team/lahiru-dinusha.png" }] },
  { title: "Local Committee Vice Presidents", members: [
    { name: "Shahnaas", role: "BD", image: "/images/team/shahnaas.png" },
    { name: "Sayuni", role: "EM", image: "/images/team/sayuni.png" },
    { name: "Pavithri", role: "FnL", image: "/images/team/pavithri.png" },
    { name: "Shahla", role: "iGT B2B & VD", image: "/images/team/shahla.png" },
    { name: "Binni", role: "iGT M & IR", image: "/images/team/binni.png" },
    { name: "Ihara", role: "iGV B2B", image: "/images/team/ihara.png" },
    { name: "Inuri", role: "iGV M & IR", image: "/images/team/inuri.png" },
    { name: "Nikila", role: "iGV VD", image: "/images/team/nikila.png" },
    { name: "Thushanth", role: "MKT", image: "/images/team/thushanth.png" },
    { name: "Zahra", role: "oGTa", image: "/images/team/zahra.png" },
    { name: "Jayani", role: "oGTe", image: "/images/team/jayani.png" },
    { name: "Devmi", role: "oGV B2B & B2C", image: "/images/team/devmi.png" },
    { name: "Yethmini", role: "oGV PS", image: "/images/team/yethmini.png" },
    { name: "Harindu", role: "PR", image: "/images/team/harindu.png" },
    { name: "Fathima", role: "TM", image: "/images/team/fathima.png" },
  ] },
];

const oc: Group[] = [
  { title: "Organizing Committee President", members: [portrait("Apurwa", "OCP", apurwaPortrait)] },
  { title: "Finance", members: [portrait("Apurwa", "OCVP Finance", apurwaPortrait)] },
  { title: "Delegate Experience", members: [portrait("Kavishka", "OCVP"), portrait("Roneth", "OCM"), portrait("Vidunika", "OCM"), portrait("Dilshini", "OCM")] },
  { title: "Marketing", members: [portrait("Hansani", "OCVP"), portrait("Hindujjah", "OCVP"), portrait("Kavithanjali", "OCM"), portrait("Dinuja", "OCM")] },
  { title: "External Relations", members: [portrait("Nethmi", "OCVP"), portrait("Sineka", "OCVP"), portrait("Dilshan", "OCM"), portrait("Shakthi", "OCM"), portrait("Tanya", "OCM")] },
  { title: "Events & Logistics", members: [portrait("Kavinethere", "OCVP"), portrait("Isuru", "OCVP"), portrait("Umindu", "OCM"), portrait("Avidu", "OCM"), portrait("Rusdi", "OCM")] },
];

function MemberCard({ member }: { member: Member }) {
  return (
    <article className="team-card group flex h-full w-full max-w-[220px] flex-col overflow-hidden rounded-t-[5.5rem] rounded-b-xl border border-[var(--ui-accent)]/30 text-center">
      <div className="team-portrait relative mx-3 mt-3 aspect-[4/5] overflow-hidden rounded-t-[5.5rem]">
        {!member.image ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[var(--ui-accent)]/50" aria-label={`Portrait of ${member.name} coming soon`}>
            <Users className="h-16 w-16" strokeWidth={1} aria-hidden="true" />
            <span className="text-[10px] uppercase tracking-widest">Portrait coming soon</span>
          </div>
        ) : (
          <Image src={member.image} alt={member.name} fill sizes="(max-width: 480px) 44vw, 220px" className="object-contain object-bottom transition-transform duration-500 motion-safe:group-hover:scale-[1.035]" />
        )}
      </div>
      <div className="relative min-h-24 flex-1 border-t border-[var(--ui-accent)]/25 bg-[var(--ui-card-base)]/90 px-3 py-4">
        <h5 className="font-heading text-base font-bold text-[var(--ui-text)]">{member.name}</h5>
        <p className="mt-1.5 text-[10px] font-medium leading-relaxed tracking-wider text-[var(--ui-detail)] sm:text-[11px]">{member.role}</p>
      </div>
    </article>
  );
}

export default function ConferenceTeam() {
  const [committee, setCommittee] = useState<"EB" | "OC">("EB");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <section id="conference-team" aria-labelledby="team-heading" className="section-shell relative">
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-[var(--ui-accent)]/40 bg-[var(--ui-panel-raised)] px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[var(--ui-heading)]"><Crown size={15} /> The Royal Council</span>
        <h2 id="team-heading" className="section-title mt-5">Conference <span className="gold-text">Team</span></h2>
        <p className="section-description mt-4 text-[var(--ui-text)]/75">The people bringing the kingdom to life. Meet the leaders and organizers behind Kandy Roar 7.0.</p>
      </div>
      <div role="tablist" aria-label="Conference committees" className="mx-auto mb-5 flex max-w-sm rounded-full border border-[var(--ui-accent)]/35 bg-[var(--ui-panel)] p-1.5">
        {(["EB", "OC"] as const).map((tab, index) => (
          <button key={tab} ref={el => { tabs.current[index] = el; }} id={`team-tab-${tab}`} role="tab" aria-selected={committee === tab} aria-controls={`team-panel-${tab}`} tabIndex={committee === tab ? 0 : -1}
            onClick={() => setCommittee(tab)} onKeyDown={event => {
              if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
                event.preventDefault();
                const next = event.key === "Home" ? 0 : event.key === "End" ? 1 : 1 - index;
                setCommittee(next === 0 ? "EB" : "OC"); tabs.current[next]?.focus();
              }
            }} className={`flex flex-1 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold tracking-widest transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ui-heading)] ${committee === tab ? "gold-btn" : "text-[var(--ui-heading)]/70 hover:text-[var(--ui-heading)]"}`}>
            {tab === "EB" ? <Crown size={16} /> : <Users size={16} />}{tab === "EB" ? "FACI's" : tab}
          </button>
        ))}
      </div>
      {(["EB", "OC"] as const).map(panel => (
      <div key={panel} id={`team-panel-${panel}`} role="tabpanel" aria-labelledby={`team-tab-${panel}`} hidden={committee !== panel} tabIndex={0} className="focus-visible:outline-[var(--ui-accent)]">
        <h3 className="text-center font-heading text-xl text-[var(--ui-heading)]">{panel === "EB" ? "FACI's" : "Organizing Committee"}</h3>
        {(panel === "EB" ? eb : oc).map(group => (
          <div key={group.title} className="mt-12 sm:mt-16">
            <div className="mb-7 flex items-center justify-center gap-4 text-center">
              <span aria-hidden="true" className="h-px w-8 bg-[var(--ui-accent)]/40 sm:w-16" />
              <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ui-detail)] sm:text-sm">{group.title}</h4>
              <span aria-hidden="true" className="h-px w-8 bg-[var(--ui-accent)]/40 sm:w-16" />
            </div>
            <div className={`flex flex-wrap justify-center gap-x-4 gap-y-6 sm:gap-x-6 ${group.members.length === 5 ? "lg:mx-auto lg:max-w-[708px]" : ""}`}>
              {group.members.map(member => (
                <div
                  key={member.name}
                  className={`flex justify-center ${
                    group.members.length <= 2
                      ? "w-full max-w-[220px]"
                      : group.members.length === 5
                        ? "w-[calc(50%-0.5rem)] sm:w-[calc(33.333%-1rem)]"
                        : "w-[calc(50%-0.5rem)] sm:w-[calc(33.333%-1rem)] lg:w-[calc(25%-1.125rem)]"
                  }`}
                >
                  <MemberCard member={member} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      ))}
    </section>
  );
}
