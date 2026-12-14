// Procedural artwork. Static layers are rasterized only on resize.
type Pen = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
const tau = PI * 2;
function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function wash(c: Pen, x: number, y: number, radius: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
function disc(c: Pen, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}

export function lisbon(c: Pen, w: number, h: number) {
  const rnd = random(391);
  const shore = h * 0.68;
  const sky = c.createLinearGradient(0, 0, 0, h);
  for (const [y, color] of [
    [0, "#000000"],
    [0.27, "#040815"],
    [0.54, "#142148"],
    [0.68, "#744267"],
    [0.69, "#122036"],
    [1, "#000000"],
  ] as const)
    sky.addColorStop(y, color);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  wash(c, w * 0.79, shore, w * 0.26, "#ff956750");
  for (let n = 0; n < w * 0.42; n++) {
    c.fillStyle = "rgba(210,233,255," + rnd() * 0.64 + ")";
    c.fillRect(rnd() * w, rnd() * shore, 1, 1);
  }
  const sun = Math.min(w * 0.047, h * 0.105);
  wash(c, w * 0.79, shore - sun, 3 * sun, "#ff9c6a77");
  disc(c, w * 0.79, shore - sun, sun, "#ffb890");
  // Hills and stepped rooflines looking across the Tagus.
  for (let layer = 0; layer < 3; layer++) {
    for (let x = 0; x < w;) {
      const u = x / w,
        width = 2 + rnd() * 6;
      const hill = 0.5 + 0.33 * cos(11 * u + layer * 0.39) + 0.17 * cos(23 * u - layer * 0.5);
      const roof = shore - (h * 0.13 * hill + rnd() * 10) * (1 - 0.23 * layer);
      c.fillStyle = ["#51395b", "#20213f", "#090f22"][layer];
      c.fillRect(x, roof, width + 1, shore - roof);
      if (rnd() < 0.33) c.fillRect(x, roof - 3, 1, 4);
      if (layer === 2 && rnd() < 0.65) {
        c.fillStyle = "#ffc493ac";
        c.fillRect(x + 1, roof + 2, 1, 1);
      }
      x += width;
    }
  }
  // Suspension spans, two braced towers, and the deck.
  const deck = shore - h * 0.087,
    span = w * 0.245,
    top = deck - h * 0.13;
  c.strokeStyle = "#10152b";
  c.lineWidth = 1.3;
  for (let i = -1; i <= 1; i++) {
    const start = w * 0.13 + i * span;
    c.beginPath();
    c.moveTo(start, top);
    c.quadraticCurveTo(start + span / 2, deck + h * 0.097, start + span, top);
    c.stroke();
    for (let j = 1; j < 27; j++) {
      const f = j / 27;
      c.fillStyle = "#191932c9";
      const y = top + 2 * f * (1 - f) * (deck + h * 0.097 - top);
      c.fillRect(start + span * f, y, 0.75, deck - y);
    }
  }
  for (const x of [w * 0.13, w * 0.375]) {
    const d = Math.min(5, w * 0.007);
    c.fillStyle = "#090f23";
    for (const f of [-1, 1]) c.fillRect(x + d * f - 1, top - 4, 2, shore - top + 4);
    for (let k = 0; k < 7; k++) {
      const y = top + (k * (shore - top)) / 7;
      c.beginPath();
      c.moveTo(x - d, y);
      c.lineTo(x + d, y);
      c.lineTo(x - d, y + (shore - top) / 7);
      c.stroke();
    }
    disc(c, x, top - 4, 1.45, "#ff9b82");
  }
  c.fillStyle = "#0c1022";
  c.fillRect(0, deck, w * 0.615, 3);
  for (let i = 0; i < 650; i++) {
    const x = rnd(),
      y = rnd();
    c.fillStyle = Math.abs(x - 0.79) < 0.04 ? "#ffc49466" : "#709de342";
    c.fillRect(x * w, shore + y * h * 0.17, rnd() * 11, 0.65);
  }
  const fade = c.createLinearGradient(0, 0, w, 0);
  fade.addColorStop(0, "#000");
  fade.addColorStop(0.12, "#0000");
  fade.addColorStop(0.88, "#0000");
  fade.addColorStop(1, "#000");
  c.fillStyle = fade;
  c.fillRect(0, 0, w, h);
}

export function flight(c: Pen, w: number, h: number, progress: number) {
  const rise = h * 0.46 - 110;
  const y = (f: number) => h * 0.46 - rise * sin(f * PI);
  c.save();
  c.strokeStyle = "#ffd8b791";
  c.lineWidth = 1;
  c.setLineDash([2, 5]);
  c.beginPath();
  for (let j = 0; j <= 100; j++) c.lineTo((0.05 + (0.9 * j) / 100) * w, y(j / 100));
  c.stroke();
  c.setLineDash([]);
  c.translate((0.05 + 0.9 * progress) * w, y(progress));
  c.rotate(Math.atan2(-rise * PI * cos(progress * PI), 0.9 * w));
  c.scale(0.8, 0.8);
  c.fillStyle = "#ffebca";
  c.fill(
    new Path2D(
      "M12 0 Q11 -2 5 -2 L2 -2 -4 -11 -6 -11 -3 -2 -9 -1 -12 -5 -13 -5 -12 0 -13 5 -12 5 -9 1 -3 2 -6 11 -4 11 2 2 5 2 Q11 2 12 0",
    ),
  );
  c.restore();
}

export function posterSize(w: number, h: number) {
  const width = Math.min(w * 0.477, (h - 160) * 1.96);
  const height = Math.min(h - 160, width * 1.02);
  return { width, height, top: (h + 76 - height) / 2 };
}

export function posters(c: Pen, w: number, h: number) {
  const { width, height, top } = posterSize(w, h);
  for (const i of [0, 1]) {
    const rnd = random(748 + i);
    c.save();
    c.translate(w * (0.25 + i * 0.5) - width / 2, top);
    c.beginPath();
    c.rect(0, 0, width, height);
    c.clip();
    const g = c.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, i ? "#090d28" : "#001226");
    g.addColorStop(0.7, i ? "#693d80" : "#0b3346");
    g.addColorStop(1, i ? "#ffc087" : "#135766");
    c.fillStyle = g;
    c.fillRect(0, 0, width, height);
    const r = Math.min(width * 0.257, height * 0.398),
      x = width * 0.822,
      y = height * 0.592;
    const small = width < 280;
    if (i) {
      wash(c, width * 0.6, height * 0.78, width * 0.42, "#fa977860");
      wash(c, width * 0.74, height * 0.28, width * 0.29, "#703fdc65");
      for (let n = 0; n < width * 22; n++) {
        const a = rnd(),
          b = rnd() + rnd() + rnd() - 1.5;
        c.fillStyle = "rgba(255,199,231," + rnd() * 0.22 + ")";
        c.fillRect((a + 0.17 * b) * width, (0.81 - a * 0.92 + 0.21 * b) * height, 1, 1);
      }
    } else {
      wash(c, x, y, r * 1.95, "#70ecebba");
      wash(c, x - r * 0.76, y - r * 0.64, r * 0.56, "#fff9c2");
    }
    for (let j = 0; j < width * 1.55; j++) {
      const sx = rnd() * width,
        sy = rnd() * height;
      disc(c, sx, sy, 0.15 + rnd() * 0.65, "#e9faffab");
      if (j % 47 === 0) wash(c, sx, sy, 4, "#d7f2ffbb");
    }
    if (!i) {
      for (let j = 0; j < 3800; j++) {
        const a = rnd() * tau,
          len = r * (1 + Math.pow(rnd(), 5) * 0.53);
        c.strokeStyle = "rgba(194,255,252," + rnd() * 0.18 + ")";
        c.lineWidth = 0.45;
        c.beginPath();
        c.moveTo(x + cos(a) * r, y + sin(a) * r);
        c.lineTo(x + cos(a) * len, y + sin(a) * len);
        c.stroke();
      }
      disc(c, x, y, r + 1, "#dcffff");
      disc(c, x, y, r, "#01111a");
      c.save();
      c.beginPath();
      c.arc(x, y, r - 1, 0, tau);
      c.clip();
      wash(c, x + r * 0.72, y + r * 0.86, r * 1.4, "#255365");
      for (let n = 0; n < width * 26; n++) {
        const a = rnd() * tau,
          len = Math.sqrt(rnd()) * r;
        disc(c, x + cos(a) * len, y + sin(a) * len, rnd() * 0.65, "#a3bed01a");
      }
      c.restore();
      c.strokeStyle = "#a2efff73";
      c.lineWidth = 0.65;
      c.beginPath();
      c.ellipse(x, y, r * 1.58, r * 0.23, -0.52, 0, Math.PI * 0.92);
      c.stroke();
      disc(c, x - r * 1.19, y + r * 0.876, 1.9, "#fff8ce");
      wash(c, x - r * 0.76, y - r * 0.65, r * 0.28, "#fffcd3");
    } else {
      for (let j = 0; j < 4; j++) {
        c.beginPath();
        c.moveTo(0, height);
        for (let k = 0; k <= width; k++) {
          const u = k / width;
          c.lineTo(
            k,
            height * (0.78 + 0.05 * j + 0.06 * sin(9 * u + j * 3) + 0.02 * cos(28 * u + j) + rnd() * 0.016),
          );
        }
        c.lineTo(width, height);
        c.fillStyle = ["#473158", "#311f42", "#15152e", "#070a17"][j];
        c.fill();
      }
      const d = Math.min(width * 0.066, height * 0.105);
      c.save();
      c.translate(width * 0.76, height * 0.854);
      c.fillStyle = "#070b19";
      c.fillRect(-d, -0.3 * d, 2 * d, 2.5 * d);
      disc(c, 0, -0.3 * d, d, "#070b19");
      c.strokeStyle = "#584365";
      c.lineWidth = 0.9;
      c.beginPath();
      c.arc(0, -0.3 * d, d * 0.94, PI, 2 * PI);
      c.stroke();
      c.fillRect(-d * 1.15, -d * 0.28, d * 2.3, d * 0.19);
      for (let j = -2; j <= 2; j++) {
        c.fillStyle = j === -1 ? "#ffbf83" : "#232035";
        c.fillRect(j * d * 0.36, d * 0.23, d * 0.13, d * 0.17);
      }
      c.translate(0, -d * 0.45);
      c.rotate(-0.78);
      c.fillStyle = "#060b1c";
      c.fillRect(0, -d * 0.2, d * 1.83, d * 0.4);
      c.fillRect(d * 1.64, -d * 0.28, d * 0.23, d * 0.56);
      c.restore();
      for (let j = 0; j < 105; j++) {
        const x = rnd() * width;
        const base = height * (0.96 + 0.033 * sin((x / width) * 17));
        const len = rnd() * height * 0.12;
        c.beginPath();
        c.moveTo(x, base - len);
        c.lineTo(x - len * 0.2, height);
        c.lineTo(x + len * 0.2, height);
        c.fillStyle = "#060a19";
        c.fill();
      }
    }
    // Typeset the two homepages independently of the surrounding diagram.
    const cream = "#fff5e4",
      header = height * 0.108;
    c.fillStyle = cream;
    c.textAlign = "left";
    c.textBaseline = "middle";
    const pad = width * 0.06;
    c.save();
    c.translate(pad + width * 0.014, header);
    for (let ray = 0; ray < 4; ray++) {
      c.rotate(PI / 4);
      c.fillRect(-width * 0.018, -0.65, width * 0.036, 1.3);
    }
    c.restore();
    c.font = "bold " + Math.max(7, width * 0.026) + "px Helvetica";
    c.fillText("Northlight", pad + width * 0.046, header);
    c.textAlign = "right";
    if (!small) {
      c.font = Math.max(8, width * 0.021) + "px Helvetica";
      c.fillText(i ? "Visit     Exhibits     Tickets" : "Explore     Events     Visit", width - pad, header);
    } else {
      c.fillRect(width - pad - 12, header - 2, 12, 1);
      c.fillRect(width - pad - 12, header + 2, 12, 1);
    }
    if (i) {
      c.textAlign = "center";
      c.font = "italic " + Math.min(width * 0.147, height * 0.248) + "px Georgia";
      c.fillText("After dark", width / 2, height * 0.422);
      c.font = "bold " + Math.max(7, width * 0.022) + "px Helvetica";
      const text = "Plan your visit",
        cw = c.measureText(text).width + width * 0.068,
        ch = Math.max(15, height * 0.096);
      c.strokeStyle = "#fff2e5bb";
      c.lineWidth = 0.95;
      c.beginPath();
      c.roundRect((width - cw) / 2, height * 0.613 - ch / 2, cw, ch, ch / 2);
      c.stroke();
      c.fillText(text, width / 2, height * 0.613);
    } else {
      c.textAlign = "left";
      const size = Math.min(width * 0.141, height * 0.228);
      c.font = "bold " + size + "px Helvetica";
      c.fillText("Look", pad, height * 0.394);
      c.fillText("closer.", pad, height * 0.394 + size * 0.94);
      c.font = "bold " + Math.max(7, width * 0.022) + "px Helvetica";
      const label = small ? "Explore" : "Explore the sky";
      c.fillStyle = "#bff7f6";
      c.fillText(label, pad, height * 0.858);
      const end = pad + c.measureText(label).width;
      c.strokeStyle = "#bff7f6";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(end + 5, height * 0.858);
      c.lineTo(end + 16, height * 0.858);
      c.lineTo(end + 13, height * 0.858 - 3);
      c.moveTo(end + 16, height * 0.858);
      c.lineTo(end + 13, height * 0.858 + 3);
      c.stroke();
    }
    c.restore();
  }
}
