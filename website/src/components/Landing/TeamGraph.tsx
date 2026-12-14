"use client";

import { useEffect, useRef } from "react";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { teamScene, type Person, type Work } from "./teamScene";

const blue = "#40a5ff";
const green = "#48f5a3";
const tau = 2 * Math.PI;
const ease = MathUtils.smoothstep;
type Point = { x: number; y: number };
type Dot = Point & { r: number };

function progressAt(task: Work, time: number) {
  if (Number.isFinite(task.retired)) {
    return .48 * ease(time, task.start, task.retired - 1.9);
  }
  return ease(time, task.start, task.end);
}

function mix(a: Point, b: Point, t: number) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function render(c: CanvasRenderingContext2D, planColor: string, scene: ReturnType<typeof teamScene>, time: number,
  width: number, height: number, camera: PerspectiveCamera, yaw: number, pitch: number) {
  const { goal, work, people, exchanges, duration } = scene;
  const unit = MathUtils.clamp(width / 820, .76, 1.25);
  const fade = ease(time, 0, .38) * (1 - ease(time, duration - 1.1, duration));
  const finish = ease(time, goal.end - 1.15, goal.end + .25);
  const dots = new Map<Work | Person, Dot>();
  const focus = new Map<Person, Work>();
  const growth = (task: Work) => ease(time, task.born, task.born + .46) *
    (1 - ease(time, task.retired, task.retired + .56));

  // Keep the hierarchy upright as the viewer orbits the team's workspace.
  camera.position.set(4 * Math.sin(yaw), 4 * Math.sin(pitch), 4 * Math.cos(yaw));
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  function project(point: Vector3) {
    const v = point.clone().project(camera);
    return { x: width / 2 + v.x * Math.min(width * .36, height * .59), y: height * (.5 + v.y * .48) };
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
    const appear = ease(time, assignment.at, assignment.at + .16);
    const leave = Math.min(end + .8, retired);
    const presence = agent.architect ? 1 : appear * (1 - ease(time, leave, leave + .2));
    if (!presence) continue;
    const r = unit * (agent.architect ? 6.9 : 3.45 * presence);
    const offset = (task: Work, angle: number) => {
      const target = dots.get(task)!;
      const distance = target.r + r + unit * (agent.architect ? 33 : 22);
      return { x: target.x + Math.cos(angle) * distance, y: target.y + Math.sin(angle) * distance };
    };
    let point = { x: width * (.5 + agent.side * .37), y: height * (agent.architect ? .12 : .72) };
    for (const action of agent.attention) {
      if (time < action.at) break;
      const { task, at, angle } = action;
      const target = offset(task, angle);
      const arrived = agent.architect ? ease(time, at, at + .43) : 1;
      point = mix(point, target, arrived);
      if (arrived > .7) focus.set(agent, task);
      else focus.delete(agent);
    }
    // Resolve overlaps in screen space so dragging never hides the work.
    const obstacles = [...dots.values()].filter(dot => dot.r > 0);
    for (let pass = 0; pass < 3; pass++) {
      for (const other of obstacles) {
        const dx = point.x - other.x, dy = point.y - other.y;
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
    gradient.addColorStop(.36, color + "4d");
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
    c.globalAlpha = fade * (.55 + progress * .4);
    c.shadowBlur = finish * 14;
    c.shadowColor = planColor;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.bezierCurveTo(a.x, a.y + (b.y - a.y) * .45, b.x, b.y - (b.y - a.y) * .45, b.x, b.y);
    c.stroke();
    if (retiring) c.setLineDash([]);
    c.shadowBlur = 0;
  }
  // A quiet blue pool of light holds on the node receiving attention.
  for (const [agent, task] of focus) {
    const a = dots.get(agent)!, b = dots.get(task)!;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const spread = b.r + 7 * unit;
    const dx = Math.sin(angle) * spread, dy = Math.cos(angle) * spread;
    const beam = c.createLinearGradient(a.x, a.y, b.x, b.y);
    beam.addColorStop(0, blue + "99");
    beam.addColorStop(1, blue + "00");
    c.fillStyle = beam;
    c.globalAlpha = fade * .68;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x + dx, b.y - dy);
    c.lineTo(b.x - dx, b.y + dy);
    c.fill();
  }
  for (const { from, to, start, end, curve } of exchanges) {
    if (time < start || time > end) continue;
    const a = dots.get(from), b = dots.get(to);
    if (!a || !b) continue;
    const mid = mix(a, b, .5);
    mid.x -= (b.y - a.y) * curve;
    mid.y += (b.x - a.x) * curve;
    const t = (time - start) / (end - start);
    const pos = (u: number) => mix(mix(a, mid, u), mix(mid, b, u), u);
    c.strokeStyle = green;
    c.lineWidth = 1;
    c.globalAlpha = fade * .48 * Math.sin(Math.PI * t);
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.quadraticCurveTo(mid.x, mid.y, b.x, b.y);
    c.stroke();
    for (let i = 6; i >= 0; i--) {
      const p = pos(Math.max(0, t - i * .022));
      disc(p, (2.5 - .28 * i) * unit, green, 1 - i / 7);
    }
    glow(pos(t), 11 * unit, green, .68);
  }
  c.restore();

  for (const task of work) {
    const p = dots.get(task)!;
    if (!p.r) continue;
    const progress = progressAt(task, time);
    const done = ease(time, task.end - .15, task.end + .16);
    const growing = Math.sin(Math.PI * growth(task));
    const revision = ease(time, task.born, task.born + .46);
    if (task.born > 2 && revision < 1) {
      disc(p, unit * 3, planColor);
      glow(p, 22 * unit, planColor, .7);
    }
    glow(p, p.r * (3.4 + finish * 3), planColor, .17 + .4 * done + .36 * finish + .3 * growing);
    disc(p, p.r, planColor, .17 + .83 * done);
    c.strokeStyle = planColor;
    c.globalAlpha = fade * (.76 + .24 * done);
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(p.x, p.y, p.r, 0, tau);
    c.stroke();
    if (progress > 0 && done < 1) {
      c.globalAlpha = fade;
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(p.x, p.y, p.r, -tau / 4, tau * (progress - .25));
      c.stroke();
    }
  }
  for (const p of docked) {
    glow(p, p.r * 4.2, blue, .5);
    disc(p, p.r, blue);
  }
}

export default function TeamGraph() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext("2d");
    if (!context) return;
    const planColor = getComputedStyle(canvas).getPropertyValue("--plan").trim();
    const camera = new PerspectiveCamera(28, 1, .1, 20);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let scene = teamScene(true);
    let age = reduced.matches ? 3 : .35;
    let elapsed = 0, previous = 0, frame = 0, yaw = 0, pitch = 0;
    let visible = false;
    let drag: { x: number; y: number; id: number } | undefined;
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    function draw(now: number) {
      frame = 0;
      if (!visible || document.hidden) return;
      const dt = .8 * Math.min(.05, (now - previous) / 1000);
      previous = now;
      if (!reduced.matches && !drag) {
        elapsed += dt;
        age += dt;
        if (age >= scene.duration) {
          scene = teamScene();
          age = 0;
        }
        schedule();
      }
      render(context!, planColor, scene, age, canvas.clientWidth, canvas.clientHeight, camera,
        yaw + .14 * Math.sin(elapsed * .32), pitch + .05 * Math.sin(elapsed * .43));
    }
    const resize = new ResizeObserver(() => {
      const scale = Math.min(2, devicePixelRatio);
      canvas.width = canvas.clientWidth * scale;
      canvas.height = canvas.clientHeight * scale;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      schedule();
    });
    const view = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); });
    const controller = new AbortController();
    const options = { signal: controller.signal };
    canvas.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    }, options);
    canvas.addEventListener("pointermove", e => {
      if (drag?.id !== e.pointerId) return;
      yaw = MathUtils.clamp(yaw + (e.clientX - drag.x) / canvas.clientWidth * 3, -.8, .8);
      pitch = MathUtils.clamp(pitch + (e.clientY - drag.y) / canvas.clientHeight, -.33, .33);
      drag.x = e.clientX;
      drag.y = e.clientY;
      schedule();
    }, options);
    canvas.addEventListener("lostpointercapture", () => { drag = undefined; schedule(); }, options);
    document.addEventListener("visibilitychange", schedule, options);
    reduced.addEventListener("change", schedule, options);
    resize.observe(canvas);
    view.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
      resize.disconnect();
      view.disconnect();
    };
  }, []);

  return <canvas className="team-graph" ref={ref} role="img"
    aria-label="A team works toward a purple goal. Larger blue architects coordinate smaller workers. Blue light shows attention, green pulses show MCP and ACP exchanges, and purple tasks fill as work finishes. A blocker can change the plan." />;
}
