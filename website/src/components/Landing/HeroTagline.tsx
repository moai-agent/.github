"use client";

import { useEffect, useState } from "react";
import DecryptText from "./DecryptText";
import { agentUris } from "./agentUris";

const AGENT_URIS = Object.values(agentUris);

// Proposed Maya resources.
const MAYA_URIS = [
  "wimse://ahu/maya/goals/search-latency",
  "wimse://ahu/maya/plans/search-latency/v2",
  "wimse://ahu/maya/tasks/test-cold-cache",
];

const HERO_URIS = [...AGENT_URIS, ...MAYA_URIS];

export default function HeroTagline() {
  const [step, setStep] = useState(0);
  const group = step % 2 === 0 ? AGENT_URIS : MAYA_URIS;
  const uri = group[Math.floor(step / 2) % group.length];

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    function sync() {
      window.clearInterval(timer);
      if (!motion.matches) {
        timer = window.setInterval(() => setStep(i => i + 1), 5200);
      }
    }
    sync();
    motion.addEventListener("change", sync);
    return () => {
      window.clearInterval(timer);
      motion.removeEventListener("change", sync);
    };
  }, []);

  return (
    <p className="hero-line">
      Agent logistics across frontier models and harnesses.
      <span className="sr-only"> {HERO_URIS.join(", ")}</span>
      <span aria-hidden="true">
        <DecryptText key={uri} text={uri} decryptSpeed={75} className="hero-uri" />
      </span>
    </p>
  );
}
