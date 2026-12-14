import { flight, lisbon } from "./sceneArt";
import { agentUris } from "./agentUris";

// Illustrative trip quotes in USD. Keep the best compatible option in each lane.
export const limit = 1800;
export const reserve = 300;
export const retained = (trials: number[], index: number) => Math.min(...trials.slice(0, index + 1));
const planners = [
  {
    tree: "0004",
    task: "Flights",
    harness: "Codex",
    agent: "luna-codex-worker",
    uri: agentUris.luna,
    trials: [820, 765, 710, 745, 655, 580],
    label: "Round trip",
    options: [
      "Weekend return",
      "Evening outbound",
      "Midweek return",
      "Flexible fare",
      "Morning return",
      "Nonstop midweek",
    ],
  },
  {
    tree: "0005",
    task: "Hotels",
    harness: "Claude Code",
    agent: "haiku-claude-worker",
    uri: agentUris.haiku,
    trials: [840, 752, 796, 672, 632, 660, 596, 560],
    label: "4 nights",
    options: [
      "Waterfront",
      "Baixa",
      "River view",
      "Chiado",
      "Alfama",
      "Suite upgrade",
      "Graça",
      "Príncipe Real",
    ],
  },
  {
    tree: "0006",
    task: "Sightseeing",
    harness: "OpenCode",
    agent: "qwen-opencode-worker",
    uri: agentUris.qwen,
    trials: [290, 250, 212, 241, 190, 178, 160],
    label: "3 outings",
    options: [
      "Private tours",
      "Small groups",
      "Museum pass",
      "Private guide",
      "Shared day trip",
      "Walking tour",
      "Belém, Alfama and Sintra",
    ],
  },
];
export const rounds = Math.max(...planners.map((w) => w.trials.length));
const totals = Array.from({ length: rounds }, (_, k) =>
  planners.reduce((sum, worker) => sum + retained(worker.trials, k), reserve),
);
export const workers = [
  ...planners,
  {
    tree: "0007",
    task: "Budget",
    harness: "Codex",
    agent: "astra-codex-worker",
    uri: agentUris.astra,
    trials: totals,
    label: "Trip total",
    options: [],
  },
];
export const seconds = 2.8;
export const cycle = (rounds + 1) * seconds;

const blue = "#76bdff",
  green = "#86efb3",
  purple = "#c7acff",
  amber = "#ffb177";
const { sin, cos, PI } = Math;
const tau = PI * 2;
type Pen = CanvasRenderingContext2D;
type Point = { x: number; y: number };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function dot(c: Pen, x: number, y: number, radius: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, radius, 0, tau);
  c.fill();
}

export function light(c: Pen, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color + "b0");
  g.addColorStop(0.23, color + "46");
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

// Height shows savings relative to each worker's own starting quote.
function point(i: number, trial: number, w: number, h: number) {
  const { trials } = workers[i];
  const f = trial / (trials.length - 1);
  const savings = 1 - trials[trial] / trials[0];
  return { x: ((i + 0.115 + 0.51 * f) * w) / workers.length, y: h - 32 - savings * (h - 150) * 2.03 };
}

// Separate contour fields taper to black at the edges of each worker's lane.
export function terrain(c: Pen, w: number, h: number) {
  lisbon(c, w, h);
  const lane = w / workers.length;
  workers.forEach(({ trials }, i) => {
    const summit = point(i, trials.length - 1, w, h);
    const left = lane * (i + 0.06);
    const span = lane * 0.88;
    const samples = Math.ceil(span / 1.6);
    for (let row = 0; row < 68; row++) {
      const z = row / 67;
      const ridge = new Path2D();
      for (let j = 0; j <= samples; j++) {
        const u = j / samples;
        const x = left + span * u;
        const offset = (x - summit.x) / span + 0.14 * z + 0.04 * sin(7 * z + 3 * i);
        const scale = offset < 0 ? 0.44 : 0.25;
        const height = (h - summit.y) * Math.exp(-((offset / (scale + 0.13 * z)) ** 2));
        const wave =
          9 * sin(15 * u + 8 * z + 5 * i) +
          5 * cos(32 * u - z * 13) +
          2 * sin(62 * u + z * 22) +
          1.2 * cos(101 * u + 14 * z);
        const taper = Math.min(1, u * 5, (1 - u) * 5);
        const y = h - 3 - taper * (height + wave) * (1 - z) ** 1.35;
        ridge.lineTo(x, y);
        if (j % 4 === 0 && row % 2 === 0) {
          dot(c, x, y, 0.72, `rgba(132,193,255,${0.67 * (1 - z)})`);
        }
      }
      if (!row) {
        c.fillStyle = "#010711";
        const face = new Path2D(ridge);
        face.lineTo(left + span, h);
        face.lineTo(left, h);
        face.closePath();
        c.fill(face);
      }
      c.lineWidth = row % 6 ? 0.55 : 0.95;
      c.strokeStyle = `rgba(95,157,255,${(row % 6 ? 0.27 : 0.52) * (1 - z)})`;
      c.stroke(ridge);
    }
  });
}

export function thread(c: Pen, from: Point, to: Point, t: number, active: boolean, outer = false) {
  const mid = outer ? from.y + 14 : mix(from.y, to.y, 0.47);
  c.beginPath();
  c.moveTo(from.x, from.y);
  c.bezierCurveTo(from.x, mid, to.x, mid, to.x, to.y);
  c.lineWidth = active ? 1.35 : 0.9;
  c.strokeStyle = active ? green + "cc" : green + "65";
  c.stroke();
  // A result travels up to the Maya. The next assignment travels back.
  for (let j = 0; j < 12; j++) {
    const p = t - j * 0.009;
    if (p < 0 || p > 1) continue;
    const f = 1 - Math.abs(1 - p * 2);
    const x = mix(to.x, from.x, f * f * (3 - 2 * f));
    const y = to.y * (1 - f) ** 3 + 3 * mid * f * (1 - f) + from.y * f ** 3;
    if (!j) light(c, x, y, 10, green);
    dot(c, x, y, (active ? 2.7 : 2) * (1 - j / 12), green);
  }
}

export function maya(c: Pen, x: number, y: number, time: number, active: boolean) {
  const radius = active ? 50 : 43;
  light(c, x, y, 75, "#6333ad");
  for (let band = 0; band < 14; band++) {
    const offset = (tau * band) / 14;
    c.beginPath();
    for (let i = 0; i <= 96; i++) {
      const a = (tau * i) / 96;
      const phase = 3 * a + time * 0.8 + offset;
      const r = radius + (active ? 10 : 7) * sin(phase);
      const px = x + r * cos(a),
        py = y + r * 0.63 * sin(a) + 6 * cos(phase);
      c.lineTo(px, py);
    }
    c.lineWidth = 0.65;
    c.strokeStyle = active ? "#d7baff88" : "#bd91ff66";
    c.stroke();
  }
  for (let i = 0; i < 90; i++) {
    const a = (tau * i) / 90 + time * 0.37;
    const r = radius + 8 * sin(3 * a + time * 0.8);
    dot(c, x + r * cos(a), y + r * 0.63 * sin(a), i % 9 ? 0.8 : 1.6, purple);
  }
}

export function draw(c: Pen, w: number, h: number, time: number, focus: number, moving: boolean) {
  const turn = Math.min(time / seconds, rounds);
  const origin = { x: w / 2, y: 62 };
  flight(c, w, h, turn / rounds);
  const shared = focus === 0 || focus === 1;
  thread(c, { x: w / 2, y: 0 }, { x: w / 2, y: 33 }, moving ? turn % 1 : -1, shared);
  workers.forEach(({ trials }, i) => {
    c.save();
    const active = focus === i + 2;
    if (focus >= 2 && !active) c.globalAlpha = 0.35;
    const last = Math.min(Math.floor(turn), trials.length - 1);
    const phase = turn % 1;
    const at = (k: number) => point(i, k, w, h);
    let best = 0;
    let head = at(0);
    for (let k = 1; k <= last; k++) {
      const a = at(best),
        b = at(k);
      const failed = trials[k] >= trials[best];
      const color = failed ? amber : blue;
      const progress = k === Math.floor(turn) ? clamp(phase * 3) : 1;
      const end = { x: mix(a.x, b.x, progress), y: mix(a.y, b.y, progress) };
      c.setLineDash(failed ? [2, 3] : []);
      c.strokeStyle = color;
      c.lineWidth = failed ? 1.3 : active ? 2.6 : 1.8;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(end.x, end.y);
      c.stroke();
      c.setLineDash([]);
      dot(c, a.x, a.y, 2.7, blue);
      if ((active || focus === 1) && failed) light(c, end.x, end.y, 12, amber);
      dot(c, end.x, end.y, active || focus === 1 ? 3.4 : 2.6, color);
      const back = failed && k === Math.floor(turn) ? clamp((phase - 0.66) * 3) : 0;
      head = { x: mix(end.x, a.x, back), y: mix(end.y, a.y, back) };
      if (!failed) best = k;
    }
    const outer = i === 0 || i === workers.length - 1;
    const port = { x: origin.x + (i - (workers.length - 1) / 2) * 26, y: origin.y + (outer ? 8 : 24) };
    const pulse = !moving
      ? -1
      : focus === 1
        ? (time / seconds + 0.23 * i) % 1
        : turn < trials.length
          ? (phase - 0.32) * 1.55
          : shared || active
            ? (time / seconds) % 1
            : -1;
    thread(c, port, head, pulse, shared || active, outer);
    light(c, head.x, head.y, active ? 34 : 22, blue);
    dot(c, head.x, head.y, active ? 6 : 4.5, blue);
    c.restore();
  });
  maya(c, origin.x, origin.y, time, focus === 1);
}
