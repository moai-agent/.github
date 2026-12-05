"use client";

import { useEffect, useRef, useState } from "react";
import DecryptText from "./DecryptText";

const ROUNDS = [
  [
    { agent: "@alexbot", harness: "Codex v0.172.0", model: "GPT-6.2 Astra", task: "Implement search", id: "019a0000-0000-7000-8000-000000000001" },
    { agent: "@mayabot", harness: "Claude Code v2.1.332", model: "Claude Opus 5.5", task: "Review changes", id: "019a0000-0001-7000-8000-000000000002" },
    { agent: "@sambot", harness: "Antigravity v1.5.19", model: "Gemini 4 Neon", task: "Investigate latency", id: "019a0000-0002-7000-8000-000000000003" },
  ],
  [
    { agent: "@jordanbot", harness: "Claude Code v2.1.332", model: "Claude Opus 5.5", task: "Improve navigation", id: "019a0000-0003-7000-8000-000000000004" },
    { agent: "@rileybot", harness: "Antigravity v1.5.19", model: "Gemini 4 Neon", task: "Check accessibility", id: "019a0000-0004-7000-8000-000000000005" },
    { agent: "@caseybot", harness: "Codex v0.172.0", model: "GPT-6.2 Astra", task: "Explore caching", id: "019a0000-0005-7000-8000-000000000006" },
  ],
  [
    { agent: "@taylorbot", harness: "Antigravity v1.5.19", model: "Gemini 4 Neon", task: "Add pagination", id: "019a0000-0006-7000-8000-000000000007" },
    { agent: "@jamiebot", harness: "Codex v0.172.0", model: "GPT-6.2 Astra", task: "Verify behavior", id: "019a0000-0007-7000-8000-000000000008" },
    { agent: "@morganbot", harness: "Claude Code v2.1.332", model: "Claude Opus 5.5", task: "Compare approaches", id: "019a0000-0008-7000-8000-000000000009" },
  ],
];

const REPO_PATH = "~/github.com/user/repo";
const shortTaskId = (id: string) => `...${id.slice(-4)}`;

const PLUGINS = [
  { id: "plugin-codex", name: "Codex", detail: "Harness plugin" },
  { id: "plugin-claude", name: "Claude Code", detail: "Harness plugin" },
  { id: "plugin-antigravity", name: "Antigravity", detail: "Harness plugin" },
  { id: "plugin-github", name: "GitHub", detail: "Workflow plugin" },
  { id: "plugin-otel", name: "OTel", detail: "Telemetry plugin" },
];

const JOB_TITLES = [
  "Product Manager", "Product Designer", "Product Analyst",
  "Account Executive", "Sales Engineer", "Sales Development Rep",
  "Software Engineer", "Platform Engineer", "QA Engineer",
  "Growth Marketer", "Content Strategist", "Product Marketer",
  "Operations Manager", "Business Operations Analyst", "Revenue Operations Manager",
];

function nextRoles(previous: string[]) {
  const available = JOB_TITLES.filter(title => !previous.includes(title));
  return Array.from({ length: 3 }, () => available.splice(Math.floor(Math.random() * available.length), 1)[0]);
}

type Point = { x: number; y: number };
type GraphNode = Point & { id: string; kind: "server" | "core" | "plugin" | "client" | "task"; agent?: number };
type Edge = { from: string; to: string; kind: "mcp" | "runtime" };
const EDGES: Edge[] = [
  { from: "coordinator", to: "core", kind: "runtime" },
  { from: "server", to: "core", kind: "runtime" },
  ...PLUGINS.map(plugin => ({ from: "core", to: plugin.id, kind: "runtime" as const })),
  ...[0, 1, 2].flatMap(i => [
    { from: `agent-${i}`, to: "server", kind: "mcp" as const },
    { from: `agent-${i}`, to: `task-${i}`, kind: "runtime" as const },
  ]),
];

function nodes(mobile: boolean): GraphNode[] {
  const positions = mobile
    ? [[400, 430], [240, 430], [80, 430], [110, 1240], [110, 1500], [110, 1760], [370, 1240], [370, 1500], [370, 1760]]
    : [[550, 330], [330, 330], [110, 330], [810, 100], [810, 330], [810, 560], [1060, 100], [1060, 330], [1060, 560]];
  const ids = ["server", "core", "coordinator", "agent-0", "agent-1", "agent-2", "task-0", "task-1", "task-2"];
  const main: GraphNode[] = ids.map((id, i) => ({
    id, x: positions[i][0], y: positions[i][1],
    kind: i === 0 ? "server" : i === 1 ? "core" : i < 6 ? "client" : "task",
    agent: i >= 3 && i < 6 ? i - 3 : i >= 6 && i < 9 ? i - 6 : undefined,
  }));
  const pluginPositions = mobile
    ? [[110, 650], [370, 650], [110, 830], [370, 830], [110, 1010]]
    : [[120, 830], [350, 830], [580, 830], [810, 830], [1040, 830]];
  return [...main, ...PLUGINS.map((plugin, i): GraphNode => ({ id: plugin.id, kind: "plugin", x: pluginPositions[i][0], y: pluginPositions[i][1] }))];
}

function Label({ text, animated }: { text: string; animated: boolean }) {
  return <><span className="sr-only">{text}</span><span aria-hidden="true">{animated ? <DecryptText key={text} text={text} decryptSpeed={30} /> : text}</span></>;
}

export default function CoordinationDiagram() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [round, setRound] = useState(0);
  const [taskRound, setTaskRound] = useState(0);
  const [roles, setRoles] = useState(["Product Manager", "Sales Engineer", "Operations Manager"]);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [mobile, setMobile] = useState(false);
  const [foreground, setForeground] = useState(true);
  const playing = visible && !reduced && foreground;
  const graph = nodes(mobile);
  const width = mobile ? 480 : 1200;
  const height = mobile ? 1960 : 1000;
  const coordinator = ROUNDS[round][1];

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = matchMedia("(max-width: 760px)");
    const sync = () => { setReduced(motion.matches); setMobile(narrow.matches); setForeground(!document.hidden); };
    sync();
    motion.addEventListener("change", sync);
    narrow.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.05 });
    if (root.current) observer.observe(root.current);
    return () => { observer.disconnect(); motion.removeEventListener("change", sync); narrow.removeEventListener("change", sync); document.removeEventListener("visibilitychange", sync); };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setRound(value => (value + 1) % ROUNDS.length);
      setRoles(previous => nextRoles(previous));
    }, 12000);
    return () => clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setTaskRound(value => (value + 1) % ROUNDS.length), 5000);
    return () => clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    const element = canvas.current;
    const wrapper = stage.current;
    if (!element || !wrapper) return;
    const ctx = element.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let w = 0, h = 0;
    const points = nodes(mobile);
    const byId = new Map(points.map(node => [node.id, node]));
    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h);
      const sx = w / width, sy = h / height;
      const at = (node: Point) => ({ x: node.x * sx, y: node.y * sy });
      // A restrained grid reinforces the orthogonal routing.
      ctx.fillStyle = "rgba(154,167,171,0.12)";
      for (let x = 24; x < w; x += 48) {
        for (let y = 24; y < h; y += 48) ctx.fillRect(x, y, 1, 1);
      }
      for (let index = 0; index < EDGES.length; index++) {
        const edge = EDGES[index];
        const from = at(byId.get(edge.from)!);
        const to = at(byId.get(edge.to)!);
        let channel = (from.x + to.x) / 2;
        if (edge.from.startsWith("agent-") && edge.to === "server") channel = (mobile ? 35 : 680) * sx;
        if (from.x === to.x) channel = from.x + 48 * sx;
        const path = edge.to.startsWith("plugin-")
          ? (mobile
            ? [from, { x: 25 * sx, y: from.y }, { x: 25 * sx, y: to.y }, to]
            : [from, { x: 270 * sx, y: from.y }, { x: 270 * sx, y: 730 * sy }, { x: to.x, y: 730 * sy }, to])
          : [from, { x: channel, y: from.y }, { x: channel, y: to.y }, to];
        const lengths = path.slice(1).map((p, i) => Math.hypot(p.x - path[i].x, p.y - path[i].y));
        const total = lengths.reduce((sum, length) => sum + length, 0);
        const point = (t: number) => {
          let remaining = t * total;
          for (let i = 0; i < lengths.length; i++) {
            if (remaining <= lengths[i] && lengths[i] > 0) {
              const fraction = remaining / lengths[i];
              return { x: path[i].x + (path[i+1].x-path[i].x)*fraction, y: path[i].y + (path[i+1].y-path[i].y)*fraction };
            }
            remaining -= lengths[i];
          }
          return to;
        };
        ctx.strokeStyle = edge.kind === "mcp" ? "rgba(140,190,237,0.5)" : "rgba(220,228,231,0.3)";
        ctx.lineWidth = edge.kind === "mcp" ? 1.2 : 0.8;
        ctx.beginPath(); ctx.moveTo(from.x, from.y);
        path.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
        ctx.stroke();
        if (playing) {
          const count = edge.kind === "mcp" ? 3 : 1;
          for (let particle = 0; particle < count; particle++) {
            const reverse = edge.kind === "mcp" && particle === 1;
            const t = (time / 4400 + index * .137 + particle / count) % 1;
            for (let tail = 7; tail >= 0; tail--) {
              const progress = Math.max(0, t - tail * .008);
              const p = point(reverse ? 1 - progress : progress);
              const opacity = (1 - tail / 8) * .95;
              ctx.fillStyle = edge.kind === "mcp" && !reverse ? `rgba(140,190,237,${opacity})` : `rgba(235,242,245,${opacity})`;
              const size = tail === 0 ? 4 : 2;
              ctx.fillRect(p.x - size/2, p.y - size/2, size, size);
            }
          }
        }
      }
      for (const node of points) {
        const p = at(node);
        const infrastructure = ["server", "core", "plugin"].includes(node.kind);
        const radius = node.kind === "server" ? 24 : infrastructure ? 18 : node.kind === "task" ? 5 : 9;
        const outline = (r: number) => {
          ctx.beginPath();
          if (infrastructure) {
            for (let side = 0; side < 6; side++) {
              const angle = side * Math.PI / 3 - Math.PI / 6;
              const x = p.x + Math.cos(angle) * r, y = p.y + Math.sin(angle) * r;
              if (side === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.closePath();
          } else if (node.kind === "client") {
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          } else ctx.rect(p.x - r, p.y - r, r * 2, r * 2);
        };
        const blue = node.kind === "server" || node.kind === "client";
        const color = blue ? "140,190,237" : "220,230,233";
        const glow = ctx.createRadialGradient(p.x, p.y, radius / 2, p.x, p.y, radius * 3);
        glow.addColorStop(0, `rgba(${color},0.14)`); glow.addColorStop(1, `rgba(${color},0)`);
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, radius*3, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = "#000"; ctx.strokeStyle = `rgba(${color},0.85)`; ctx.lineWidth = 1.2;
        outline(radius); ctx.fill(); ctx.stroke();
        ctx.fillStyle = `rgba(${color},0.95)`; ctx.beginPath(); ctx.arc(p.x, p.y, node.kind === "server" ? 5 : 2, 0, Math.PI*2); ctx.fill();
        if (node.kind === "server") {
          ctx.strokeStyle = `rgba(${color},0.22)`; ctx.lineWidth = 0.7;
          outline(radius + 7); ctx.stroke();
        }
      }
      if (playing) frame = requestAnimationFrame(draw);
    };
    const resize = () => {
      const bounds = wrapper.getBoundingClientRect(); w = bounds.width; h = bounds.height;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      element.width = Math.round(w*dpr); element.height = Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      cancelAnimationFrame(frame); draw(performance.now());
    };
    const observer = new ResizeObserver(resize); observer.observe(wrapper); resize();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [playing, mobile, width, height]);

  return (
    <section ref={root} id="how-it-works" className="coordination" aria-labelledby="coordination-heading">
      <header className="coordination-heading">
        <h2 id="coordination-heading">Native harnesses. A shared protocol.</h2>
      </header>
      <figure className="coordination-figure">
        <div className="protocol-network" ref={stage}>
          <canvas ref={canvas} aria-hidden="true" />
          {graph.map(node => {
            const assignment = node.agent !== undefined ? ROUNDS[node.kind === "task" ? taskRound : round][node.agent] : undefined;
            const plugin = PLUGINS.find(item => item.id === node.id);
            return <div key={node.id} className={`network-label node-${node.kind}`} style={{ left: `${node.x/width*100}%`, top: `${node.y/height*100}%` }}>
              {node.id === "server" ? <><h3>ahu server</h3><p>MCP</p></>
              : node.id === "core" ? <><h3>ahu cli</h3><p>OTEL</p></>
              : node.id === "coordinator" ? <><h3>ahu coordinator</h3><p className="network-harness"><Label text={coordinator.harness} animated={playing} /></p><p className="network-model"><Label text={coordinator.model} animated={playing} /></p><p className="network-repo-path">{REPO_PATH}</p></>
              : plugin ? <><h3>{plugin.name}</h3><p>{plugin.detail}</p></>
              : node.kind === "client" ? <><h3><Label text={assignment!.agent} animated={playing} /></h3><p className="network-harness"><Label text={assignment!.harness} animated={playing} /></p><p className="network-model"><Label text={assignment!.model} animated={playing} /></p><p className="network-role"><Label text={roles[node.agent!]} animated={playing} /></p></>
              : <><h3><Label text={assignment!.task} animated={playing} /></h3><p className="network-repo-path">{REPO_PATH}/</p><p className="network-worktree"><Label text={`.ahu/worktrees/${shortTaskId(assignment!.id)}`} animated={playing} /></p></>}
            </div>;
          })}
        </div>
      </figure>
    </section>
  );
}
