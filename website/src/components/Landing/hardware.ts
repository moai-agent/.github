import { dot, light } from "./operationsScene";
import { parts, ceiling } from "./operationStories";

type Pen = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const ice = "#8acce9",
  blue = "#699cff",
  lilac = "#c1a6ff",
  mint = "#78f4be",
  amber = "#ffad60";

function metal(c: Pen, width: number, height: number, stops: string[]) {
  const fill = c.createLinearGradient(0, 0, width, height);
  stops.forEach((color, i) => fill.addColorStop(i / (stops.length - 1), color));
  return fill;
}
function panel(
  c: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string | CanvasGradient,
  edge = "#5685a9",
) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
  c.strokeStyle = edge;
  c.lineWidth = 0.75;
  c.strokeRect(x, y, w, h);
}
function fan(c: Pen, x: number, y: number, r: number, turn: number, tint: string) {
  c.save();
  c.translate(x, y);
  c.scale(r / 24, r / 24);
  dot(c, 0, 0, 24, "#020612");
  light(c, 0, 0, 34, tint);
  c.strokeStyle = tint;
  c.lineWidth = 1.2;
  c.beginPath();
  c.arc(0, 0, 21.8, 0, tau);
  c.stroke();
  c.rotate(turn);
  const blade = metal(c, 19, 0, ["#071328", "#173558", tint]);
  for (let j = 0; j < 9; j++) {
    c.rotate(tau / 9);
    c.beginPath();
    c.moveTo(3, -1);
    c.quadraticCurveTo(11, -14, 19.5, -6.5);
    c.quadraticCurveTo(22, 0, 19, 6);
    c.quadraticCurveTo(12, -2, 4, 3);
    c.closePath();
    c.fillStyle = blade;
    c.fill();
  }
  dot(c, 0, 0, 6, tint);
  dot(c, 0, 0, 5.3, "#0d1e38");
  dot(c, 0, 0, 2, "#688aaa");
  c.restore();
}
function graphics(c: Pen, t: number) {
  c.save();
  c.transform(0.96, -0.22, 0.05, 1, 0, 0);
  const body = metal(c, 0, 47, ["#294462", "#101d33"]);
  // Two visible planes of the cooler and its rear connector plate.
  c.fillStyle = "#283f5c";
  c.strokeStyle = ice;
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(-84, -23);
  c.lineTo(-68, -37);
  c.lineTo(83, -37);
  c.lineTo(83, 22);
  c.lineTo(69, 36);
  c.closePath();
  c.fill();
  c.stroke();
  for (let j = 0; j < 45; j++) {
    c.fillStyle = "#071423";
    c.fillRect(-62 + j * 3, -35, 1.7, 10);
  }
  panel(c, -85, -25, 155, 61, body);
  panel(c, -89, -29, 5, 73, "#56738c");
  for (let j = 0; j < 38; j++) {
    c.fillStyle = "#f4b878";
    c.fillRect(-60 + j * 2.6, 36, 1.6, 5);
  }
  for (let j = 0; j < 3; j++) fan(c, -58 + j * 50.5, 5, 24, t * 1.45 + j, j === 1 ? lilac : ice);
  for (const x of [-81, 66]) for (const y of [-21, 32]) dot(c, x, y, 1.2, "#c0d8ed");
  c.fillStyle = ice;
  c.fillRect(-78, 31, 139, 1.2);
  c.restore();
}
function platform(c: Pen) {
  c.save();
  c.transform(0.72, 0.4, -0.65, 0.53, 0, 0);
  panel(c, -60, -61, 120, 128, "#132945", ice);
  panel(c, -60, -66, 120, 128, "#09162a", ice);
  for (let j = 0; j < 11; j++) {
    c.strokeStyle = "#254970";
    c.lineWidth = 0.8;
    c.strokeRect(-49 + j * 2, -54 + j * 2, 66, 62);
    c.fillStyle = ice;
    c.fillRect(-45 + j * 6, -60, 3, 5);
    c.fillRect(-51 + j * 4, 53, 1.4, 6);
  }
  for (let j = 0; j < 9; j++) panel(c, -56, -54 + j * 8, 9, 5, "#3a5777");
  for (let j = 0; j < 4; j++) {
    panel(c, 27 + j * 7, -58, 4, 73, "#142849");
    if (j % 2 === 0) panel(c, 27 + j * 7, -59, 2, 71, j === 2 ? lilac : ice);
  }
  for (let j = 0; j < 3; j++) panel(c, -45, 22 + j * 11, 82 - j * 12, 4, "#1e3551", j ? blue : ice);
  panel(c, 26, 33, 23, 23, "#182c45");
  for (let i = 0; i < 5; i++) panel(c, 28 + i * 4, 34, 1.6, 19, "#507694");
  // Socket and brushed heat spreader.
  panel(c, -37, -47, 53, 53, "#020913");
  panel(c, -35, -46, 48, 48, "#2e4266");
  c.save();
  c.translate(-33, -46);
  panel(c, 0, 0, 44, 44, metal(c, 44, 44, ["#5284a9", "#cbebfe", "#587ebb"]), ice);
  c.fillStyle = "#13274a";
  c.font = "bold 12px monospace";
  c.fillText("CPU", 11, 26);
  c.restore();
  c.restore();
}
function tower(c: Pen, t: number, round: number) {
  const blocked = round === 4 || round === 5;
  const width = round >= 6 ? 96 : 85;
  const left = -64,
    right = left + width;
  c.save();
  c.transform(1, 0.11, 0, 1, 0, 1);
  panel(c, left, -55, width, 123, "#07111e", ice);
  c.save();
  c.translate(right, -55);
  c.transform(1, -0.64, 0, 1, 0, 0);
  panel(c, 0, 0, 35, 123, "#111d33");
  for (let j = 0; j < 3; j++) {
    c.save();
    c.translate(17.5, 22 + j * 39);
    c.scale(0.84, 1);
    fan(c, 0, 0, 19, t * 1.95, j === 1 ? lilac : ice);
    c.restore();
  }
  c.restore();
  c.save();
  c.translate(left, -55);
  c.transform(1, 0, 1, -0.64, 0, 0);
  panel(c, 0, 0, width, 35, "#26374f", ice);
  for (let j = 0; j < 10; j++) panel(c, 6, 4 + j * 2.8, width - 23, 1, "#091728", "#091728");
  dot(c, width - 7, 8, 2, ice);
  c.restore();
  panel(c, left + 5, -49, width - 12, 80, "#091625", "#2c476b");
  fan(c, left + 25, -25, 18, t, lilac);
  for (let j = 0; j < 4; j++) panel(c, left + 48 + j * 6, -44, 2, 33, j % 2 ? lilac : ice);
  panel(c, left + 3, 34, width - 6, 29, "#13213a");
  c.fillStyle = "#355577";
  for (let j = 0; j < 14; j++) c.fillRect(left + 9 + j * 4, 41, 1.6, 12);
  const hue = blocked ? amber : round >= 6 ? mint : blue;
  const card = 88;
  panel(c, left + 2, 1, card, 15, "#18263a", hue);
  c.fillStyle = hue;
  c.fillRect(left + 5, 4, card - 6, 2);
  c.fillStyle = "#050c17";
  for (let j = 0; j < 21; j++) c.fillRect(left + 7 + j * 3, 8, 2, 6);
  if (blocked) {
    c.fillStyle = amber;
    c.fillRect(right, 1, 5, 15);
    light(c, right, 9, 27, amber);
  }
  c.strokeStyle = hue;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(left + 3, 20);
  c.lineTo(left + 3, 26);
  c.moveTo(left + 3, 23);
  c.lineTo(right - 2, 23);
  c.moveTo(right - 2, 20);
  c.lineTo(right - 2, 26);
  c.stroke();
  c.restore();
}

function quote(c: Pen, round: number, focus: number) {
  // Every arc is proportional to a committed cost. The gap is unspent budget.
  let start = -tau / 4,
    total = 0;
  for (let i = 0; i < 100; i++) {
    c.rotate(tau / 100);
    c.fillStyle = i % 5 ? "#254161" : "#6e93b9";
    c.fillRect(0, -75, 1, i % 5 ? 3 : 6);
  }
  parts.forEach((part, i) => {
    const ready = round >= part.ready;
    if (ready) total += part.cost;
    const end = start + (tau * part.cost) / ceiling;
    const emphasis = focus === i + 2;
    c.save();
    if (focus >= 2 && focus < 5 && !emphasis) c.globalAlpha = 0.35;
    c.beginPath();
    c.arc(0, 0, 59, start + 0.025, end - 0.025);
    c.strokeStyle = ready ? [ice, lilac, mint][i] : "#22334a";
    c.lineWidth = emphasis ? 15 : 10;
    c.stroke();
    c.restore();
    start = end;
  });
  const part = parts[focus - 2];
  c.textAlign = "center";
  c.fillStyle = "#e7f4ff";
  c.font = "bold 30px monospace";
  c.fillText(Math.round(((part ? part.cost : total) / ceiling) * 100) + "%", 0, 6);
  c.font = "12px monospace";
  c.fillStyle = ice;
  c.fillText(part ? ["GPU", "Platform", "Case"][focus - 2] : "of $2,500", 0, 24);
}

export function hardware(c: Pen, w: number, h: number, round: number, t: number, focus: number) {
  const pitch = w / 4;
  const s = Math.min(pitch / 198, (h - 192) / 169);
  const y = h - 87 * s - 6;
  for (let i = 0; i < 4; i++) {
    const x = pitch * (i + 0.5),
      selected = focus === i + 2;
    const blocked = i === 2 && (round === 4 || round === 5);
    const hue = blocked ? amber : round >= [2, 3, 6, 7][i] ? mint : blue;
    c.save();
    c.translate(x, y);
    if (focus >= 2 && !selected && i !== 3) c.globalAlpha = 0.46;
    const top = 132 - y;
    const bottom = -[39, 49, 64, 74][i] * s;
    for (let j = -1; j <= 1; j++) {
      const bend = (i % 2 ? -1 : 1) * Math.min(s * (13 + j * 3), Math.max(0, (bottom - top - 48) / 2));
      c.strokeStyle = j === 0 ? hue + "b0" : hue + "4d";
      c.lineWidth = j ? 0.7 : 1;
      c.beginPath();
      c.moveTo(j * 4, top);
      const neck = top + Math.min(48, Math.max(44, (bottom - top) * 0.4));
      c.lineTo(j * 4, neck);
      c.lineTo(j * 4 + bend, neck + Math.abs(bend));
      c.lineTo(j * 4 + bend, bottom - Math.abs(bend));
      c.lineTo(j * 4, bottom);
      c.stroke();
    }
    dot(c, 0, top, 3, hue);
    light(c, 0, 0, 100 * s, selected ? "#174979" : "#0b2036");
    c.scale(s, s);
    if (i === 0) graphics(c, t);
    if (i === 1) platform(c);
    if (i === 2) tower(c, t, round);
    if (i === 3) quote(c, round, focus);
    c.restore();
  }
}
