import { MathUtils } from "three";
import type { Person, Work, teamScene } from "./teamScene";

type Scene = ReturnType<typeof teamScene>;
type Pen = CanvasRenderingContext2D;
const blue = "#40a5ff",
  green = "#48f5a3";
const smooth = MathUtils.smoothstep;
const tau = Math.PI * 2;

// Slot each worker next to its parent, leaving the middle for the architects.
// The same task keeps its slot for its entire lifetime, including a revision.
export function timelineFor(scene: Scene) {
  const { people, work, goal, exchanges } = scene;
  const architects = people.filter((p) => p.architect);
  const owners = new Map<Work, Person>([[goal, architects[0]]]);
  for (const agent of people) {
    if (!agent.architect) owners.set(agent.attention[0].task, agent);
  }
  const actor = (endpoint: Person | Work) => ("architect" in endpoint ? endpoint : owners.get(endpoint)!);
  const slots = new Map<Person, number>();
  const sides = [0, 0];
  architects.forEach((p, i) => slots.set(p, i - (architects.length - 1) / 2));
  for (const task of work.filter((t) => t.parent === goal)) {
    const family = [task, ...work.filter((child) => child.parent === task)];
    const side = sides[0] === sides[1] ? Number(task.point.x > 0) : Number(sides[0] > sides[1]);
    for (const item of family)
      slots.set(owners.get(item)!, (side ? 1 : -1) * (++sides[side] + (architects.length - 1) / 2));
  }
  const low = Math.min(...slots.values()),
    high = Math.max(...slots.values());
  const lane = (p: Person) => (slots.get(p)! - low + 0.5) / (high - low + 1);
  const tracks = people.map((agent, i) => {
    const task = agent.attention[0].task;
    const origin = exchanges.find((e) => e.to === task);
    const parent = agent.architect ? architects[0] : origin ? actor(origin.from) : owners.get(task.parent!)!;
    const at = agent.attention[0].at;
    const retired = Number.isFinite(task.retired);
    const end = retired ? task.retired : task.end;
    const begin = agent.architect ? 0 : task.born;
    const until = retired || agent.architect ? end : Math.min(end + 0.75, task.parent!.end);
    return { agent, task, parent, at, retired, end, begin, until, index: i };
  });
  const messages = exchanges.map((e) => ({ ...e, sender: actor(e.from), receiver: actor(e.to) }));
  return { scene, tracks, messages, lane };
}

type Timeline = ReturnType<typeof timelineFor>;
export const bounds = (w: number) => Math.min(32, w * 0.055);

function glow(c: Pen, x: number, y: number, r: number, color: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(0.32, color + "55");
  g.addColorStop(1, color + "00");
  c.globalAlpha = alpha;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function dot(c: Pen, x: number, y: number, r: number, color: string, alpha = 1) {
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}
function gem(c: Pen, x: number, y: number, r: number, color: string, filled: boolean, alpha: number) {
  c.globalAlpha = alpha;
  c.lineWidth = 1.35;
  c.strokeStyle = color;
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.closePath();
  c.fillStyle = filled ? color : "#030613";
  c.fill();
  c.stroke();
}

export function renderTimeline(
  c: Pen,
  trace: Timeline,
  time: number,
  w: number,
  h: number,
  purple: string,
  inspect: boolean,
) {
  const { scene, tracks, messages, lane } = trace;
  const pad = bounds(w),
    span = w - 2 * pad;
  const unit = MathUtils.clamp(w / 840, 0.74, 1.18);
  const x = (t: number) => pad + (span * t) / scene.duration;
  const y = (p: Person) => 18 + lane(p) * (h - 36);
  const goalX = x(scene.goal.end);
  const play = x(time);
  const heads: { y: number; r: number }[] = [];
  const finish = smooth(time, scene.goal.end - 0.65, scene.goal.end + 0.2);
  c.clearRect(0, 0, w, h);
  c.save();
  c.globalAlpha = 1;
  c.lineCap = "round";

  // The unplayed score is just visible so a new goal has a shape from frame one.
  const wash = c.createLinearGradient(play - 75, 0, play + 34, 0);
  wash.addColorStop(0, "#16376400");
  wash.addColorStop(0.67, "#3870b025");
  wash.addColorStop(1, "#16376400");
  c.fillStyle = wash;
  c.fillRect(0, 10, w, h - 20);
  const ticks = Math.max(1, Math.floor(span / 18));
  for (let row = 0; row < tracks.length; row++) {
    for (let j = 0; j <= ticks; j++) {
      dot(c, pad + (span * j) / ticks, y(tracks[row].agent), 0.8, blue, 0.16);
    }
  }

  // The clock keeps running during the completion glow. Clip the trails,
  // including their wide round caps, to the center of the goal.
  c.save();
  c.beginPath();
  c.rect(0, 0, goalX, h);
  c.clip();
  for (const { agent, task, parent, at, retired, end, begin, until, index } of tracks) {
    const lead = agent.architect;
    const size = unit * (lead ? 4.5 : 2.55);
    const left = x(begin),
      right = x(until);
    const level = y(agent);
    const trackY = (t: number) => {
      const fork = lead ? (index ? smooth(t, 0, 0.62) : 1) : smooth(t, begin, at + 0.22);
      const join = retired || index === 0 ? 0 : smooth(t, lead ? end - 0.75 : end, until);
      return y(parent) + (level - y(parent)) * fork * (1 - join);
    };
    if (time >= begin && time < until) heads.push({ y: trackY(time), r: (lead ? 5.9 : 3.7) * unit });
    const path = new Path2D();
    const n = Math.ceil((right - left) / 1.8);
    for (let k = 0; k <= n; k++) {
      const t = begin + ((until - begin) * k) / n;
      path.lineTo(x(t), trackY(t));
    }
    c.lineWidth = lead ? 1.65 : 1;
    c.strokeStyle = blue;
    c.globalAlpha = 0.17;
    c.stroke(path);
    if (time < begin) continue;
    c.save();
    c.beginPath();
    c.rect(0, 0, play, h);
    c.clip();
    c.globalCompositeOperation = "lighter";
    for (const [thickness, opacity] of [
      [5, 0.045],
      [2.5, 0.09],
      [1, 0.32],
      [0.36, 0.65],
    ]) {
      c.lineWidth = Math.max(0.85, size * thickness);
      c.globalAlpha = opacity;
      c.stroke(path);
    }
    // Oscillations grow during active work. A quiet track means waiting.
    const from = lead ? begin : task.start;
    const to = retired ? end - 0.6 : end;
    const width = x(to) - x(from);
    if (width > 0 && time >= from) {
      const bands = lead ? 5 : 4;
      for (let k = 0; k < bands; k++) {
        c.beginPath();
        const steps = Math.ceil(width / 1.6);
        for (let j = 0; j <= steps; j++) {
          const u = j / steps,
            t = from + (to - from) * u;
          const energy = lead ? 0.38 + 0.62 * Math.pow(Math.sin(t * 1.75 + index * 4), 4) : 0.86;
          const envelope = Math.sin(Math.PI * u) * energy * unit * (lead ? 13 : 10);
          const amplitude = Math.sin(u * tau * (lead ? 8 : 2) + k * 0.7 + index) * envelope;
          c.lineTo(x(t), trackY(t) + amplitude);
        }
        c.lineWidth = 0.9;
        c.globalAlpha = 0.34;
        c.strokeStyle = blue;
        c.stroke();
      }
    }
    c.restore();
    if (!lead && time >= task.start) gem(c, x(task.start), level, 3.1 * unit, purple, false, 0.98);
    if (time >= end && !lead) {
      if (retired) {
        c.strokeStyle = purple;
        c.globalAlpha = 0.95;
        c.lineWidth = 1.6;
        c.beginPath();
        for (const d of [-1, 1]) {
          c.moveTo(right - 4, level - d * 4);
          c.lineTo(right + 4, level + d * 4);
        }
        c.stroke();
      } else {
        glow(c, x(end), level, 17 * unit, purple, 0.46);
        gem(c, x(end), level, 4.4 * unit, purple, true, 1);
      }
    }
  }

  // Communication is projected onto the same time axis as execution.
  for (const { sender, receiver, start, end } of messages) {
    if (time < start) continue;
    const a = y(sender),
      b = y(receiver);
    const same = sender === receiver;
    const phase = Math.min(1, (time - start) / (end - start));
    const py = (u: number) => (same ? a - unit * 13 * Math.sin(Math.PI * u) : a + (b - a) * smooth(u, 0, 1));
    const px = (u: number) => x(start + (end - start) * u);
    const tail = 1 - smooth(time, end, end + 1);
    c.beginPath();
    for (let j = 0; j <= 32; j++) {
      const u = (j / 32) * phase;
      c.lineTo(px(u), py(u));
    }
    c.lineWidth = 1.1;
    c.strokeStyle = green;
    c.globalAlpha = (same ? 0.3 : 0.41) + tail * 0.43;
    c.stroke();
    if (phase < 1) {
      for (let j = 6; j >= 0; j--) {
        const u = Math.max(0, phase - j * 0.023);
        dot(c, px(u), py(u), (2.8 - j * 0.36) * unit, green, 1 - j / 7);
      }
      glow(c, px(phase), py(phase), 14 * unit, green, 0.66);
    } else dot(c, px(1), b, 1.9 * unit, green, 0.5 + tail * 0.5);
  }

  const decision = scene.decision;
  if (decision && time >= decision.start) {
    const { agent, start, end } = decision;
    const f = Math.min(1, (time - start) / (end - start));
    const mid = x((start + end) / 2);
    const white = "#eff6ff";
    const py = (u: number) => y(agent) + (9 - y(agent)) * Math.pow(Math.sin(Math.PI * u), 2);
    c.beginPath();
    for (let j = 0; j <= 48; j++) {
      const u = (f * j) / 48;
      c.lineTo(x(start + (end - start) * u), py(u));
    }
    c.globalAlpha = 0.6;
    c.strokeStyle = white;
    c.lineWidth = 1.15;
    c.stroke();
    if (f < 1) {
      const yy = py(f);
      glow(c, play, yy, 20, white, 0.7);
      dot(c, play, yy, 3.6, white);
    }
    if (f >= 0.5) dot(c, mid, 9, 4, white, 0.92);
  }
  c.restore();
  c.globalAlpha = inspect ? 0.88 : 0.32;
  c.strokeStyle = inspect ? purple : blue;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(play, 9);
  c.lineTo(play, h - 9);
  c.stroke();
  for (const head of heads) {
    glow(c, play, head.y, head.r * 4.8, blue, 0.74);
    dot(c, play, head.y, head.r, blue);
  }
  const leadY = y(tracks[0].agent);
  gem(c, pad, leadY, 6 * unit, purple, true, 1);
  glow(c, goalX, leadY, unit * (17 + finish * 24), purple, 0.14 + 0.65 * finish);
  gem(c, goalX, leadY, unit * 8, purple, finish > 0.6, 0.45 + finish * 0.55);
  c.restore();
}
