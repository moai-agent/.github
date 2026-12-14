"use client";

import { useEffect, useRef, useState } from "react";
import DecryptText from "./DecryptText";
import Operations from "./Operations";
import TeamGraph from "./TeamGraph";

const HARNESSES = [
  { name: "Claude Code", color: "violet" },
  { name: "Codex", color: "blue" },
  { name: "ChatGPT Dot", color: "cyan" },
  { name: "Duet", color: "amber" },
] as const;

const HARNESS_EXAMPLES = [
  [
    { version: "v2.1.332", model: "Claude Opus 5.5" },
    { version: "v0.172.0", model: "GPT-6.2 Astra" },
    { version: "desktop app", model: "GPT-6.2 Astra" },
    { version: "desktop app", model: "Gemini 4 Neon" },
  ],
  [
    { version: "v2.1.332", model: "Claude Sonnet 4.5" },
    { version: "v0.172.0", model: "GPT-6.1 Codex" },
    { version: "desktop app", model: "GPT-5.4" },
    { version: "desktop app", model: "Gemini 4 Neon" },
  ],
  [
    { version: "v2.1.332", model: "Claude Opus 5.5" },
    { version: "v0.172.0", model: "GPT-6.2 Astra" },
    { version: "desktop app", model: "GPT-5.4" },
    { version: "desktop app", model: "Gemini 4 Flash" },
  ],
] as const;

const FRONTIER_EXAMPLES = HARNESS_EXAMPLES.flatMap((round) => round.map((example, index) => ({
  ...example,
  name: HARNESSES[index].name,
  color: HARNESSES[index].color,
})));

function Layer({ name, children }: {
  name: "Direction" | "Logistics" | "Operations";
  children: React.ReactNode;
}) {
  const id = name.toLowerCase();
  return (
    <section className="workflow-layer" aria-labelledby={id}>
      <h3 className="layer-title" id={id} tabIndex={-1}>{name}</h3>
      {children}
    </section>
  );
}


function MayaPlan({ playing }: { playing: boolean }) {
  return (
    <>
      <Layer name="Logistics">
        <Node className="maya-node"><span className="node-symbol maya-symbol">✦</span><div><h3>Maya</h3><p>Tracks plans, tasks, and who owns them</p></div></Node>
        <TeamGraph />
      </Layer>
      <Layer name="Operations">
        <Operations playing={playing} />
        <a className="return-direction" href="#direction">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M10 18V2m-7 7 7-7 7 7" />
          </svg>
          Back to Direction
        </a>
      </Layer>
    </>
  );
}


function Label({ text, animated }: { text: string; animated: boolean }) {
  return <>{animated ? <DecryptText key={text} text={text} decryptSpeed={30} /> : text}</>;
}

function Node({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`graph-node ${className}`}>{children}</div>;
}



export default function CoordinationDiagram() {
  const root = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [foreground, setForeground] = useState(true);
  const [exampleIndex, setExampleIndex] = useState(0);
  const example = FRONTIER_EXAMPLES[exampleIndex];
  const playing = visible && !reduced && foreground;

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { setReduced(motion.matches); setForeground(!document.hidden); };
    sync(); motion.addEventListener("change", sync); document.addEventListener("visibilitychange", sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.05 });
    if (root.current) observer.observe(root.current);
    return () => { observer.disconnect(); motion.removeEventListener("change", sync); document.removeEventListener("visibilitychange", sync); };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setExampleIndex((value) => (value + 1) % FRONTIER_EXAMPLES.length), 7000);
    return () => clearInterval(timer);
  }, [playing]);

  return (
    <section ref={root} id="how-it-works" className="coordination" aria-labelledby="coordination-heading">
      <header className="coordination-heading">
        <h2 id="coordination-heading">Coordination across harnesses</h2>
        <p className="coordination-intro">
          Ahu separates coordination from execution. The Maya holds the shared
          plan, task ownership, and review history. Agents can use different
          harnesses and still follow the same patterns for delegating work,
          reporting progress, and requesting review.
        </p>
      </header>
      <figure className={`simple-graph ${playing ? "is-playing" : ""}`}>
        <Layer name="Direction">
          <Node className="human-node"><span className="node-symbol human-symbol">●</span><div><h3>human</h3><p>Sets goals and reviews results</p></div></Node>

          <div className="interface-row">
            <Node className="interface-node cli-node">
              <h3>ahu cli</h3>
              <p>Launches agents and tracks progress</p>
            </Node>
            <Node className="interface-node">
              <h3><Label text={example.name} animated={playing} /></h3>
              <p className="interface-details">
                <span><Label text={example.version} animated={playing} /></span>
                <span><Label text={example.model} animated={playing} /></span>
              </p>
              <span className="mcp-link">MCP</span>
            </Node>
          </div>
          <Node className="service-node mcp-node"><span className="node-symbol">⬡</span><div><h3>ahu mcp server</h3><p>Connects harnesses to the Maya</p></div></Node>
        </Layer>

        <MayaPlan playing={playing} />
        <figcaption className="sr-only">Explore four simulated workflows. Inspect an agent or the Maya for details. The architect coordinates the workers and reviews their results.</figcaption>
      </figure>
    </section>
  );
}
