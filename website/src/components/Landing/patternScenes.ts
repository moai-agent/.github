import { hardware } from "./hardware";
import { posterSize } from "./sceneArt";
import { type Choice, checks } from "./operationStories";
import { dot, light, maya, seconds, thread } from "./operationsScene";

type Pen = CanvasRenderingContext2D;
const blue = "#76bdff",
  green = "#86efb3",
  violet = "#c7acff",
  amber = "#ffb177";
const { sin, cos, PI } = Math;
const tau = 2 * PI;

function line(c: Pen, points: number[][], color: string, thickness = 1) {
  c.strokeStyle = color;
  c.lineWidth = thickness;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.stroke();
}

// A dependency lights up when its decision is available downstream.
function board(c: Pen, w: number, h: number, round: number, t: number, focus: number) {
  const pitch = w / 4;
  const x = (i: number) => (i + 0.5) * pitch;
  const wires = [
    [0, 2, 2],
    [1, 2, 3],
    [2, 3, 6],
  ];
  wires.forEach(([a, b, ready], index) => {
    const y = 139 + index * 13;
    const failed = index === 0 && (round === 4 || round === 5);
    const color = failed ? amber : round >= ready ? green : "#354967";
    c.save();
    if (round < ready) c.setLineDash([3, 5]);
    line(
      c,
      [
        [x(a), y - 9],
        [x(a) + 10, y],
        [x(b) - 10, y],
        [x(b), y + 9],
      ],
      color,
    );
    c.restore();
    if (round >= ready) {
      const px = x(a) + 10 + ((t + index * 0.35) % 1) * (x(b) - x(a) - 20);
      dot(c, px, y, 2, color);
      light(c, px, y, 9, color);
    }
  });
  hardware(c, w, h, round, t, focus);
}

// The two halves of each orbit correspond to the two peer checks.
// The report combines those results into six independently lit segments.
function orbits(c: Pen, w: number, h: number, round: number, t: number, focus: number) {
  const counts = checks[round];
  const radius = Math.min(w * 0.099, (h - 138) * 0.34);
  const y = (h + 122) / 2;
  const results = [...counts, counts.reduce((a, b) => a + b)];
  // Exchange paths join the two peers behind each comparison.
  for (const [i, [a, b]] of [
    [0, 1],
    [1, 2],
    [0, 2],
  ].entries()) {
    const from = ((a + 0.5) * w) / 4,
      to = ((b + 0.5) * w) / 4;
    const bend = (i === 2 ? 1.3 : -1.13) * radius;
    const blocked = i === 1 && (round === 3 || round === 4);
    for (let n = 0; n < 2; n++) {
      const mismatch = blocked && n === 0;
      const hue = mismatch ? amber : round === 0 || round === 5 ? "#394269" : green;
      const highlight = focus === (n ? b : a) + 2 || mismatch;
      c.beginPath();
      c.moveTo(from, y);
      const apex = y + bend * (1.35 + n * 0.16);
      c.bezierCurveTo(from, apex, to, apex, to, y);
      c.strokeStyle = hue + (highlight ? "df" : "65");
      c.lineWidth = highlight ? 1.45 : 0.85;
      c.stroke();
      if (round === 0 || round === 5 || round === 8) continue;
      const u = (t * 0.72 + 0.3 * i) % 1;
      const f = n ? 1 - u : u;
      const x = from + (to - from) * f * f * (3 - 2 * f);
      const py = y + 3 * f * (1 - f) * (apex - y);
      dot(c, x, py, 2.1, hue);
      light(c, x, py, 9, hue);
    }
  }
  results.forEach((count, i) => {
    c.save();
    if (focus >= 2 && focus !== i + 2) c.globalAlpha = 0.48;
    const x = ((i + 0.5) * w) / 4;
    const pieces = i === 3 ? 6 : 2;
    const failed = i === 1 && (round === 3 || round === 4);
    const color = failed ? amber : i === 3 ? violet : blue;
    dot(c, x, y, radius * 0.86, "#010712");
    light(c, x, y, radius * 1.12, failed ? "#713e20" : "#122c5c");
    for (let j = 0; j < 96; j++) {
      const a = (tau * j) / 96;
      const r = radius * (j % 8 ? 0.98 : 0.92);
      line(
        c,
        [
          [x + r * cos(a), y + r * sin(a)],
          [x + radius * cos(a), y + radius * sin(a)],
        ],
        j % 8 ? "#48607a" : blue,
      );
    }
    for (let j = 0; j < pieces; j++) {
      const a = -PI / 2 + (tau * j) / pieces;
      c.beginPath();
      c.arc(x, y, radius * 0.84, a + 0.055, a + tau / pieces - 0.055);
      c.lineWidth = 2;
      c.strokeStyle = j < count ? green : failed ? amber : "#324565";
      c.stroke();
    }
    // Each library has a different winding. Depth modulates the bead size.
    const winding = [3, 5, 4, 6][i];
    const size = radius * (focus === i + 2 ? 0.51 : 0.45);
    const tilt = 0.87 + 0.38 * sin(t * 0.9 + i);
    const spin = t * 0.58 + i;
    for (let strand = 0; strand < 13; strand++) {
      const offset = (tau * strand) / 13;
      c.beginPath();
      for (let j = 0; j <= 180; j++) {
        const v = (tau * j) / 180;
        const wave = v * winding + t * 0.58;
        const r = size * (1 + 0.35 * cos(wave) + 0.13 * sin(offset + wave));
        const a = v * (i === 3 ? 1 : 2) + spin;
        const depth = size * (0.54 * sin(wave) + 0.13 * cos(offset + wave));
        const px = x + r * cos(a);
        const py = y + r * sin(a) * cos(tilt) + depth * sin(tilt);
        c.lineTo(px, py);
      }
      c.strokeStyle = color + (strand % 4 ? "47" : "c0");
      c.lineWidth = strand % 4 ? 0.65 : 1;
      c.stroke();
    }
    for (let j = 0; j < 72; j++) {
      const v = (tau * j) / 72 + t * 0.3;
      const a = v * (i === 3 ? 1 : 2) + spin;
      const wave = v * winding + t * 0.58;
      const r = size * (1 + 0.35 * cos(wave));
      const px = x + r * cos(a),
        py = y + r * sin(a) * cos(tilt) + size * 0.54 * sin(wave) * sin(tilt);
      dot(c, px, py, 0.92 + 0.55 * sin(a), color);
    }
    if (failed || focus === i + 2) light(c, x, y, radius * 0.5, color);
    c.restore();
  });
}

function arena(c: Pen, w: number, h: number, choice: Choice, t: number, focus: number) {
  const { width, height, top } = posterSize(w, h);
  for (const [i, id] of ["A", "B"].entries()) {
    const left = w * (0.25 + 0.5 * i) - width / 2;
    const hot = focus === 2 + i;
    c.save();
    c.translate(left, top);
    c.beginPath();
    c.rect(0, 0, width, height);
    c.clip();
    for (let n = 0; n < 25; n++) {
      const x = width * (0.5 + 0.49 * sin(n * 72.6)),
        y = height * (0.28 + 0.25 * cos(n * 9.32));
      if (y > 0.18 * height && (i || x < width * 0.52))
        dot(c, x, y, 0.63 + 0.42 * cos(t * 4 + n), "#e1eeffbb");
    }
    if (i) {
      const x = width * (0.95 - 0.83 * ((t / 3) % 1)),
        y = height * (0.04 + 0.45 * ((t / 3) % 1));
      const tail = c.createLinearGradient(x, y, x + width * 0.12, y - height * 0.065);
      tail.addColorStop(0, "#fff");
      tail.addColorStop(1, "#fff0");
      c.strokeStyle = tail;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + width * 0.12, y - height * 0.065);
      c.stroke();
    } else {
      const r = Math.min(width * 0.257, height * 0.398);
      light(
        c,
        width * 0.822 - r * 0.76,
        height * 0.592 - r * 0.65,
        r * (0.22 + 0.07 * cos(t * 3)),
        "#ffffce",
      );
    }
    c.strokeStyle = choice === id ? green : hot ? blue : "#85afdf60";
    c.lineWidth = choice === id ? 5 : hot ? 3 : 2;
    c.strokeRect(0, 0, width, height);
    c.restore();
  }
}

export function drawPattern(
  c: Pen,
  w: number,
  h: number,
  time: number,
  focus: number,
  scene: number,
  round: number,
  choice: Choice,
) {
  const t = time / seconds;
  thread(c, { x: w / 2, y: 0 }, { x: w / 2, y: 32 }, t % 1, focus === 0 || focus === 1);
  const count = scene === 3 ? 2 : 4;
  for (let i = 0; i < count; i++) {
    const outer = scene !== 3 && (i === 0 || i === 3);
    const y =
      scene === 1
        ? 132
        : scene === 2
          ? (h + 122) / 2 - Math.min(w * 0.099, (h - 138) * 0.34)
          : posterSize(w, h).top;
    thread(
      c,
      { x: w / 2 + (i - (count - 1) / 2) * (scene === 3 ? 56 : 26), y: outer ? 70 : 86 },
      { x: ((i + 0.5) * w) / count, y },
      (t + i * 0.22) % 1,
      focus === 1 || focus === i + 2,
      outer,
    );
  }
  if (scene === 1) board(c, w, h, round, t, focus);
  if (scene === 2) orbits(c, w, h, round, t, focus);
  if (scene === 3) arena(c, w, h, choice, t, focus);
  maya(c, w / 2, 62, time, focus === 1);
}
