"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useSiteTheme } from "@/lib/use-site-theme";

// Deterministic positions avoid hydration differences. Mobile uses fewer flakes.
const flakes = Array.from({ length: 36 }, (_, index) => ({
  left: `${(index * 37 + 3) % 100}%`,
  size: `${3 + index % 5}px`,
  duration: `${13 + index % 9 * 2}s`,
  delay: `${-index * 2.3}s`,
  drift: `${index % 2 ? -34 : 42}px`,
}));

export default function WinterAtmosphere() {
  const { theme } = useSiteTheme();
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => sceneRef.current?.classList.toggle("winter-paused", document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, [theme]);

  if (theme !== "christmas") return null;

  return (
    <div ref={sceneRef} aria-hidden="true" className="winter-scene">
      <div className="winter-landscape" />
      <div className="winter-glow winter-glow-one" />
      <div className="winter-glow winter-glow-two" />
      {flakes.map((flake, index) => (
        <span key={index} className={`winter-snowflake ${index > 17 ? "winter-snowflake-extra" : ""}`} style={{
          left: flake.left,
          "--snow-size": flake.size,
          "--snow-duration": flake.duration,
          "--snow-delay": flake.delay,
          "--snow-drift": flake.drift,
        } as CSSProperties} />
      ))}
    </div>
  );
}
