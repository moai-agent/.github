"use client";

import { useEffect, useRef, useState } from "react";
import DecryptText from "./DecryptText";
import TeamGraph from "./TeamGraph";

const FRONTIER_EXAMPLES = [
  { name: "Codex", model: "GPT-6.2 Sol" },
  { name: "Claude", model: "Claude Fable 5.2" },
  { name: "OpenCode", model: "GLM-5.3" },
  { name: "Duet", model: "Claude Opus 5.5" },
  { name: "Dots", model: "GPT-6 Astra" },
] as const;

function Layer({
  name,
  children,
}: {
  name: "Direction" | "Logistics" | "Operations";
  children: React.ReactNode;
}) {
  const id = name.toLowerCase();
  return (
    <section className="workflow-layer" aria-labelledby={id}>
      <h3 className="layer-title" id={id} tabIndex={-1}>
        {name}
      </h3>
      {children}
    </section>
  );
}

function Label({ text, animated }: { text: string; animated: boolean }) {
  return <>{animated ? <DecryptText key={text} text={text} decryptSpeed={30} /> : text}</>;
}

function Node({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`graph-node ${className}`}>{children}</div>;
}

export default function CoordinationDiagram() {
  const timeline = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [foreground, setForeground] = useState(true);
  const [exampleIndex, setExampleIndex] = useState(0);
  const example = FRONTIER_EXAMPLES[exampleIndex];
  const playing = visible && !reduced && foreground;

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(motion.matches);
      setForeground(!document.hidden);
    };
    sync();
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.05,
    });
    if (root.current) observer.observe(root.current);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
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
          Ahu separates coordination from execution. The Maya holds the shared plan, task ownership, and
          review history. Agents can use different harnesses and still follow the same patterns for delegating
          work, reporting progress, and requesting review.
        </p>
      </header>
      <figure className={`simple-graph ${playing ? "is-playing" : ""}`}>
        <Layer name="Direction">
          <Node className="human-node">
            <h3>human</h3>
            <p>Sets goals and reviews results</p>
          </Node>

          <div className="interface-row">
            <Node className="interface-node">
              <h3 className="harness-title">
                <span>
                  <Label text={example.name} animated={playing} />
                </span>
                <span className="harness-model">
                  <Label text={example.model} animated={playing} />
                </span>
              </h3>
              <p>Helps define goals and refine plans</p>
              <span className="mcp-link">MCP</span>
            </Node>
            <Node className="interface-node cli-node">
              <h3>ahu cli</h3>
              <p>Launches agents and tracks progress</p>
            </Node>
          </div>
          <div className="service-row">
            <Node className="service-node mcp-node">
              <h3>ahu mcp server</h3>
              <p>Connects harnesses to the Maya</p>
            </Node>
            <Node className="service-node maya-node">
              <h3>the maya</h3>
              <p>Tracks plans, tasks, and who owns them</p>
            </Node>
          </div>
        </Layer>

        <Layer name="Logistics">
          <TeamGraph timeline={timeline} />
        </Layer>
        <Layer name="Operations">
          <canvas
            ref={timeline}
            className="team-timeline"
            role="slider"
            tabIndex={0}
            aria-label="Team execution timeline"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
            aria-describedby="timeline-help"
          />
          <span className="sr-only" id="timeline-help">
            Blue trails show architects and workers. Green pulses carry messages. Purple diamonds mark tasks.
            A white pulse shows a human decision and a cross marks canceled work. Drag or use the arrow keys
            to move through the shared simulation. Press Space to pause or resume.
          </span>
        </Layer>
        <figcaption className="sr-only">
          The human sets goals through the CLI or a harness. Agents coordinate their work through the Maya as
          plans and tasks change.
        </figcaption>
      </figure>
    </section>
  );
}
