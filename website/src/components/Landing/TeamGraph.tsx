"use client";

import { useEffect, useRef, type RefObject } from "react";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { teamScene, type Person, type Work } from "./teamScene";

import { bounds, timelineFor, renderTimeline } from "./teamTimeline";

const blue = "#40a5ff";
const green = "#48f5a3";
const tau = 2 * Math.PI;
const ease = MathUtils.smoothstep;
type Point = { x: number; y: number };
type Dot = Point & { r: number };

function progressAt(task: Work, time: number) {
  if (Number.isFinite(task.retired)) {
    return 0.48 * ease(time, task.start, task.retired - 1.9);
  }
  return ease(time, task.start, task.end);
}

function mix(a: Point, b: Point, t: number) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function render(
  c: CanvasRenderingContext2D,
  planColor: string,
  scene: ReturnType<typeof teamScene>,
  time: number,
  width: number,
  height: number,
  camera: PerspectiveCamera,
  yaw: number,
  pitch: number,
) {
  const { goal, work, people, exchanges, duration } = scene;
  const unit = MathUtils.clamp(width / 820, 0.76, 1.25);
  const fade = ease(time, 0, 0.38) * (1 - ease(time, duration - 1.1, duration));
  const finish = ease(time, goal.end - 1.15, goal.end + 0.25);
  const dots = new Map<Work | Person, Dot>();
  const focus = new Map<Person, Work>();
  const growth = (task: Work) =>
    ease(time, task.born, task.born + 0.46) * (1 - ease(time, task.retired, task.retired + 0.56));

  // Keep the hierarchy upright as the viewer orbits the team's workspace.
  camera.position.set(4 * Math.sin(yaw), 4 * Math.sin(pitch), 4 * Math.cos(yaw));
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  function project(point: Vector3) {
    const v = point.clone().project(camera);
    return { x: width / 2 + v.x * Math.min(width * 0.36, height * 0.59), y: height * (0.5 + v.y * 0.48) };
  }
  for (const task of work) {
    const point = project(task.point);
    const parent = task.parent && dots.get(task.parent);
    const t = growth(task);
    const p = parent ? mix(parent, point, t) : point;
    dots.set(task, { ...p, r: (parent ? 5.3 : 10.5) * unit * t });
  }

  const docked: Dot[] = [];
  for (const agent of people) {
    const assignment = agent.attention[0];
    const { end, retired } = assignment.task;
    const appear = ease(time, assignment.at, assignment.at + 0.16);
    const leave = Math.min(end + 0.8, retired);
    const presence = agent.architect ? 1 : appear * (1 - ease(time, leave, leave + 0.2));
    if (!presence) continue;
    const r = unit * (agent.architect ? 6.9 : 3.45 * presence);
    const offset = (task: Work, angle: number) => {
      const target = dots.get(task)!;
      const distance = target.r + r + unit * (agent.architect ? 33 : 22);
      return { x: target.x + Math.cos(angle) * distance, y: target.y + Math.sin(angle) * distance };
    };
    let point = { x: width * (0.5 + agent.side * 0.37), y: height * (agent.architect ? 0.12 : 0.72) };
    for (const action of agent.attention) {
      if (time < action.at) break;
      const { task, at, angle } = action;
      const target = offset(task, angle);
      const arrived = agent.architect ? ease(time, at, at + 0.43) : 1;
      point = mix(point, target, arrived);
      if (arrived > 0.7) focus.set(agent, task);
      else focus.delete(agent);
    }
    // Resolve overlaps in screen space so dragging never hides the work.
    const obstacles = [...dots.values()].filter((dot) => dot.r > 0);
    for (let pass = 0; pass < 3; pass++) {
      for (const other of obstacles) {
        const dx = point.x - other.x,
          dy = point.y - other.y;
        const gap = r + other.r + 9 * unit;
        if (Math.hypot(dx, dy) < gap) {
          const angle = Math.atan2(dy, dx);
          point.x = other.x + gap * Math.cos(angle);
          point.y = other.y + gap * Math.sin(angle);
        }
      }
      point.x = MathUtils.clamp(point.x, 14, width - 14);
      point.y = MathUtils.clamp(point.y, 14, height - 14);
    }
    const dot = { ...point, r };
    docked.push(dot);
    dots.set(agent, dot);
  }

  c.clearRect(0, 0, width, height);
  c.lineCap = "round";
  function glow(p: Point, radius: number, color: string, alpha: number) {
    const gradient = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(0.36, color + "4d");
    gradient.addColorStop(1, color + "00");
    c.fillStyle = gradient;
    c.globalAlpha = fade * alpha;
    c.fillRect(p.x - radius, p.y - radius, 2 * radius, 2 * radius);
  }
  function disc(p: Point, r: number, color: string, alpha = 1) {
    c.globalAlpha = fade * alpha;
    c.fillStyle = color;
    c.beginPath();
    c.arc(p.x, p.y, r, 0, tau);
    c.fill();
  }

  // All paths share a cutout mask, including lines crossing unrelated nodes.
  c.save();
  c.beginPath();
  c.rect(0, 0, width, height);
  for (const { x, y, r } of dots.values()) {
    if (!r) continue;
    c.moveTo(x + r + 2, y);
    c.arc(x, y, r + 2, 0, tau);
  }
  c.clip("evenodd");
  for (const task of work) {
    if (!task.parent || !growth(task)) continue;
    const a = dots.get(task.parent)!;
    const b = dots.get(task)!;
    const progress = progressAt(task, time);
    const retiring = time > task.retired - 1.1;
    if (retiring) {
      c.setLineDash([4, 6]);
      c.lineDashOffset = (time - task.retired) * 22;
    }
    c.strokeStyle = planColor;
    c.lineWidth = 1.25 + finish;
    c.globalAlpha = fade * (0.55 + progress * 0.4);
    c.shadowBlur = finish * 14;
    c.shadowColor = planColor;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.bezierCurveTo(a.x, a.y + (b.y - a.y) * 0.45, b.x, b.y - (b.y - a.y) * 0.45, b.x, b.y);
    c.stroke();
    if (retiring) c.setLineDash([]);
    c.shadowBlur = 0;
  }
  // A quiet blue pool of light holds on the node receiving attention.
  for (const [agent, task] of focus) {
    const a = dots.get(agent)!,
      b = dots.get(task)!;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const spread = b.r + 7 * unit;
    const dx = Math.sin(angle) * spread,
      dy = Math.cos(angle) * spread;
    const beam = c.createLinearGradient(a.x, a.y, b.x, b.y);
    beam.addColorStop(0, blue + "99");
    beam.addColorStop(1, blue + "00");
    c.fillStyle = beam;
    c.globalAlpha = fade * 0.68;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x + dx, b.y - dy);
    c.lineTo(b.x - dx, b.y + dy);
    c.fill();
  }
  for (const { from, to, start, end, curve } of exchanges) {
    if (time < start || time > end) continue;
    const a = dots.get(from),
      b = dots.get(to);
    if (!a || !b) continue;
    const mid = mix(a, b, 0.5);
    mid.x -= (b.y - a.y) * curve;
    mid.y += (b.x - a.x) * curve;
    const t = (time - start) / (end - start);
    const pos = (u: number) => mix(mix(a, mid, u), mix(mid, b, u), u);
    c.strokeStyle = green;
    c.lineWidth = 1;
    c.globalAlpha = fade * 0.48 * Math.sin(Math.PI * t);
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.quadraticCurveTo(mid.x, mid.y, b.x, b.y);
    c.stroke();
    for (let i = 6; i >= 0; i--) {
      const p = pos(Math.max(0, t - i * 0.022));
      disc(p, (2.5 - 0.28 * i) * unit, green, 1 - i / 7);
    }
    glow(pos(t), 11 * unit, green, 0.68);
  }
  c.restore();

  for (const task of work) {
    const p = dots.get(task)!;
    if (!p.r) continue;
    const progress = progressAt(task, time);
    const done = ease(time, task.end - 0.15, task.end + 0.16);
    const growing = Math.sin(Math.PI * growth(task));
    const revision = ease(time, task.born, task.born + 0.46);
    if (task.born > 2 && revision < 1) {
      disc(p, unit * 3, planColor);
      glow(p, 22 * unit, planColor, 0.7);
    }
    glow(p, p.r * (3.4 + finish * 3), planColor, 0.17 + 0.4 * done + 0.36 * finish + 0.3 * growing);
    disc(p, p.r, planColor, 0.17 + 0.83 * done);
    c.strokeStyle = planColor;
    c.globalAlpha = fade * (0.76 + 0.24 * done);
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(p.x, p.y, p.r, 0, tau);
    c.stroke();
    if (progress > 0 && done < 1) {
      c.globalAlpha = fade;
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(p.x, p.y, p.r, -tau / 4, tau * (progress - 0.25));
      c.stroke();
    }
  }
  if (scene.decision) {
    const { agent, start, end } = scene.decision;
    const u = (time - start) / (end - start);
    if (u > 0 && u < 1) {
      const p = dots.get(agent)!;
      const signal = { x: p.x, y: p.y - (p.r + 22 * unit) * Math.sin(Math.PI * u) };
      glow(signal, 18 * unit, "#eff6ff", 0.7);
      disc(signal, 3.5 * unit, "#eff6ff");
    }
  }
  for (const p of docked) {
    glow(p, p.r * 4.2, blue, 0.5);
    disc(p, p.r, blue);
  }
}

export default function TeamGraph({ timeline }: { timeline: RefObject<HTMLCanvasElement | null> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext("2d");
    const strip = timeline.current!;
    const pen = strip.getContext("2d");
    if (!context || !pen) return;
    const planColor = getComputedStyle(canvas).getPropertyValue("--plan").trim();
    const camera = new PerspectiveCamera(28, 1, 0.1, 20);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let scene = teamScene(true);
    let trace = timelineFor(scene);
    let age = reduced.matches || document.hidden ? scene.duration * 0.64 : 0.35;
    let scrub: number | null = null;
    let paused = false;
    let percent = -1;
    let elapsed = 0,
      previous = 0,
      frame = 0,
      yaw = 0,
      pitch = 0;
    const visible = new Set<Element>();
    let drag: { x: number; y: number; id: number } | undefined;
    // Keep the endpoint frames legible when the user scrubs to either limit.
    const first = 0.18;
    const last = () => scene.goal.end + 0.55;
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    function draw(now: number) {
      frame = 0;
      if (!visible.size) return;
      const dt = 0.8 * Math.min(0.05, (now - previous) / 1000);
      previous = now;
      if (!document.hidden && !reduced.matches && !drag && scrub === null && !paused) {
        elapsed += dt;
        age += dt;
        if (age >= scene.duration) {
          scene = teamScene();
          trace = timelineFor(scene);
          age = 0;
        }
        schedule();
      }
      if (visible.has(canvas))
        render(
          context!,
          planColor,
          scene,
          age,
          canvas.clientWidth,
          canvas.clientHeight,
          camera,
          yaw + 0.14 * Math.sin(elapsed * 0.32),
          pitch + 0.05 * Math.sin(elapsed * 0.43),
        );
      if (visible.has(strip)) {
        renderTimeline(
          pen!,
          trace,
          age,
          strip.clientWidth,
          strip.clientHeight,
          planColor,
          scrub !== null || paused,
        );
      }
      const next = Math.round(MathUtils.clamp((age - first) / (last() - first), 0, 1) * 100);
      if (next !== percent) {
        percent = next;
        strip.setAttribute("aria-valuenow", String(next));
        strip.setAttribute("aria-valuetext", next + "% through the current goal");
      }
    }
    const resize = new ResizeObserver(() => {
      const scale = Math.min(2, devicePixelRatio);
      for (const surface of [canvas, strip]) {
        surface.width = surface.clientWidth * scale;
        surface.height = surface.clientHeight * scale;
        surface.getContext("2d")!.setTransform(scale, 0, 0, scale, 0, 0);
      }
      schedule();
    });
    const view = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      schedule();
    });
    const controller = new AbortController();
    const options = { signal: controller.signal };
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        canvas.setPointerCapture(e.pointerId);
        drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
      },
      options,
    );
    canvas.addEventListener(
      "pointermove",
      (e) => {
        if (drag?.id !== e.pointerId) return;
        yaw = MathUtils.clamp(yaw + ((e.clientX - drag.x) / canvas.clientWidth) * 3, -0.8, 0.8);
        pitch = MathUtils.clamp(pitch + (e.clientY - drag.y) / canvas.clientHeight, -0.33, 0.33);
        drag.x = e.clientX;
        drag.y = e.clientY;
        schedule();
      },
      options,
    );
    canvas.addEventListener(
      "lostpointercapture",
      () => {
        drag = undefined;
        schedule();
      },
      options,
    );
    function seek(event: PointerEvent) {
      const rect = strip.getBoundingClientRect();
      const pad = bounds(rect.width);
      age = MathUtils.clamp(
        ((event.clientX - rect.left - pad) / (rect.width - 2 * pad)) * scene.duration,
        first,
        last(),
      );
      schedule();
    }
    strip.addEventListener(
      "pointerdown",
      (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        scrub = e.pointerId;
        strip.setPointerCapture(e.pointerId);
        seek(e);
      },
      options,
    );
    strip.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerId === scrub) seek(e);
      },
      options,
    );
    strip.addEventListener(
      "lostpointercapture",
      () => {
        scrub = null;
        schedule();
      },
      options,
    );
    strip.addEventListener(
      "keydown",
      (e) => {
        if (e.key === " ") {
          if (!e.repeat) paused = !paused;
        } else {
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") age -= 0.35;
          else if (e.key === "ArrowRight" || e.key === "ArrowUp") age += 0.35;
          else if (e.key === "Home") age = first;
          else if (e.key === "End") age = last();
          else return;
          paused = true;
          age = MathUtils.clamp(age, first, last());
        }
        e.preventDefault();
        schedule();
      },
      options,
    );
    document.addEventListener("visibilitychange", schedule, options);
    reduced.addEventListener("change", schedule, options);
    resize.observe(strip);
    view.observe(strip);
    resize.observe(canvas);
    view.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
      resize.disconnect();
      view.disconnect();
    };
  }, [timeline]);

  return (
    <canvas
      className="team-graph"
      ref={ref}
      role="img"
      aria-label="A team works toward a purple goal. Larger blue architects coordinate smaller workers. Blue light shows attention, green pulses show MCP and ACP exchanges, and purple tasks fill as work finishes. A blocker can change the plan."
    />
  );
}
