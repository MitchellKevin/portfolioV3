// The desk and everything on, under and beside it that isn't a project.
import * as THREE from "three";
import { C } from "./palette.js";
import {
  at, ball, black, box, chrome, cylinder, deform, glow, group, lathe, limb, paint, printed, ring, seeded, sheet, surface, tube,
} from "./kit.js";
import { draw, gameBox, wood } from "./textures.js";

export const TOP = 0.74; // height of the desktop
const cream = () => paint(C.white, 0.5);
const orange = () => paint(C.accent, 0.42);

function table() {
  const oak = printed(wood(...C.oak), 0.45);
  const legs = paint(C.black, 0.45);
  const g = group(at(box(3.0, 0.045, 0.9, 0.014, oak, 0.022), -0.02, TOP - 0.0225, -0.45));

  // Drawers on the left
  const drawer = paint(C.black, 0.5);
  g.add(at(box(0.46, 0.6, 0.74, 0.012, drawer), -1.24, 0.385, -0.49));
  [0.585, 0.43, 0.2].forEach((y, i) => {
    const h = i === 2 ? 0.27 : 0.14;
    g.add(at(box(0.43, h, 0.022, 0.008, paint("#322f2c", 0.5)), -1.24, y, -0.112));
    g.add(at(tube([[-0.055, 0, 0], [-0.05, 0, 0.022], [0.05, 0, 0.022], [0.055, 0, 0]], 0.0055, paint(C.brass, 0.3, { metalness: 0.85 })), -1.24, y + h / 2 - 0.045, -0.1));
  });
  for (const x of [-1.42, -1.06]) for (const z of [-0.78, -0.2]) {
    g.add(at(cylinder(0.02, 0.014, 0.09, legs), x, 0, z));
  }

  // Trestle on the right
  for (const x of [0.98, 1.36]) {
    for (const s of [-1, 1]) g.add(at(box(0.036, 0.72, 0.036, 0.007, legs), x, 0.35, -0.48 + s * 0.2, s * 0.24));
    g.add(at(box(0.026, 0.026, 0.42, 0.006, legs), x, 0.24, -0.48));
  }
  g.add(at(box(0.42, 0.036, 0.036, 0.007, legs), 1.17, 0.69, -0.48));

  // Computer case underneath
  const tower = group(at(box(0.21, 0.44, 0.44, 0.018, black()), 0, 0.235, 0));
  for (let i = 0; i < 9; i++) tower.add(at(box(0.15, 0.006, 0.006, 0.002, paint(C.dark, 0.5)), 0, 0.09 + i * 0.016, 0.221));
  tower.add(
    at(cylinder(0.011, 0.011, 0.006, glow("#7dffc4", 1.6)), 0, 0.41, 0.22, Math.PI / 2),
    at(box(0.15, 0.012, 0.004, 0.002, paint(C.dark, 0.5)), 0, 0.37, 0.221)
  );
  g.add(at(tower, 0.72, 0, -0.5, 0, -0.12));
  g.add(tube([[0.72, 0.4, -0.72], [0.55, 0.56, -0.8], [0.3, 0.46, -0.82], [0.2, 0.7, -0.84]], 0.006, black()));
  g.add(tube([[0.68, 0.3, -0.72], [0.2, 0.2, -0.82], [-0.5, 0.34, -0.84], [-0.85, 0.68, -0.84]], 0.006, black()));

  // Bin with paper balls
  const bin = lathe([[0.085, 0], [0.09, 0.004], [0.112, 0.25], [0.117, 0.252], [0.112, 0.244], [0.09, 0.02], [0, 0.02]], paint(C.white, 0.6), 40);
  const random = seeded(9);
  const crumple = (r) => deform(ball(r, paint(C.paper, 0.95), 16), (v) => v.multiplyScalar(0.82 + random() * 0.36));
  g.add(at(group(bin, at(crumple(0.05), 0.02, 0.22, 0.02), at(crumple(0.045), -0.045, 0.235, -0.02), at(crumple(0.04), 0.02, 0.26, -0.05)), 0.42, 0, -0.25));
  g.add(at(crumple(0.034), 0.62, 0.03, 0.08));
  return g;
}

/* ---------- Computer ---------- */

function terminal() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 768;
  const c = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const script = [
    ["$", "whoami"],
    [">", "mitchell scholte"],
    [">", "makes playful things"],
    ["", ""],
    ["$", "ls ~/desk"],
    [">", "fishbowl/ globe/ robot/"],
    ["", ""],
    ["$", "npm run fun"],
    [">", "ready."],
  ];
  const length = script.reduce((n, [kind, text]) => n + (kind === "$" ? text.length + 6 : 5), 0);
  let last = "";

  return {
    texture,
    draw(t) {
      let left = Math.floor((t * 13) % (length + 70));
      const cursor = Math.floor(t * 2) % 2;
      const key = Math.min(left, length) + "/" + cursor;
      if (key === last) return;
      last = key;
      const bg = c.createRadialGradient(512, 384, 100, 512, 384, 720);
      bg.addColorStop(0, "#26292c");
      bg.addColorStop(1, "#0b0c0d");
      c.fillStyle = bg;
      c.fillRect(0, 0, 1024, 768);
      c.font = "600 53px ui-monospace, Menlo, Consolas, monospace";
      c.textBaseline = "top";
      c.shadowBlur = 14;
      let y = 60, x = 70;
      for (const [kind, text] of script) {
        if (left <= 0) break;
        x = 70;
        const shown = kind === "$" ? text.slice(0, left) : text;
        left -= kind === "$" ? text.length + 6 : 5;
        if (kind === "$") {
          c.fillStyle = c.shadowColor = "#ff6a3c";
          c.fillText("~ $", x, y);
          x += 118;
          c.fillStyle = c.shadowColor = "#ffffff";
        } else {
          c.fillStyle = c.shadowColor = "#c3c8cc";
        }
        c.fillText(shown, x, y);
        x += c.measureText(shown).width + 8;
        y += kind ? 74 : 40;
      }
      if (cursor) c.fillRect(x, y - 74, 28, 54);
      c.shadowBlur = 0;
      c.fillStyle = "rgba(0,0,0,.16)";
      for (let i = 0; i < 768; i += 5) c.fillRect(0, i, 1024, 2);
      // Faint reflection of the room in the glass
      const shine = c.createLinearGradient(0, 0, 760, 620);
      shine.addColorStop(0.15, "rgba(235,242,248,.13)");
      shine.addColorStop(0.5, "rgba(235,242,248,.03)");
      shine.addColorStop(0.505, "rgba(235,242,248,0)");
      c.fillStyle = shine;
      c.fillRect(0, 0, 1024, 768);
      texture.needsUpdate = true;
    },
  };
}

function sticker(text, bg, fg, w, h) {
  const map = draw(256, Math.round((256 * h) / w), (c, cw, ch) => {
    c.fillStyle = "#fff";
    c.beginPath();
    c.roundRect(0, 0, cw, ch, 26);
    c.fill();
    c.fillStyle = bg;
    c.beginPath();
    c.roundRect(10, 10, cw - 20, ch - 20, 18);
    c.fill();
    c.fillStyle = fg;
    c.font = `900 ${ch * 0.46}px Archivo, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, cw / 2, ch / 2 + 4, cw - 44);
  });
  return sheet(w, h, printed(map, 0.4, { alphaTest: 0.5 }));
}

function computer() {
  const g = new THREE.Group();
  const shade = paint("#d9d5d0", 0.55), dark = paint(C.mid, 0.7);

  // Base unit
  g.add(at(box(0.56, 0.1, 0.42, 0.016, cream(), 0.03), 0, 0.058, 0));
  for (const x of [-0.22, 0.22]) for (const z of [-0.15, 0.15]) g.add(at(cylinder(0.018, 0.018, 0.01, black()), x, 0, z));
  g.add(at(box(0.17, 0.05, 0.006, 0.003, shade), 0.15, 0.064, 0.21), at(box(0.13, 0.007, 0.004, 0.002, black()), 0.15, 0.07, 0.214));
  g.add(at(box(0.022, 0.01, 0.006, 0.003, orange()), 0.21, 0.052, 0.214));
  for (let i = 0; i < 9; i++) g.add(at(box(0.004, 0.055, 0.004, 0.0015, dark), -0.23 + i * 0.012, 0.06, 0.21));
  g.add(at(ball(0.005, glow("#7dffc4", 2), 12), -0.085, 0.04, 0.211));
  g.add(at(sticker("HELLO", C.black, "#fff", 0.062, 0.028), -0.045, 0.073, 0.2112, 0, 0, 0.06));

  // Monitor: neck, deep back, front bezel, inset glass
  g.add(at(cylinder(0.1, 0.13, 0.035, shade), 0, 0.108, -0.01));
  const m = new THREE.Group();
  const back = deform(box(0.5, 0.42, 0.34, 0.05, cream(), 0.05), (v) => {
    const t = Math.max(0, 0.17 - v.z) / 0.34;
    v.x *= 1 - 0.32 * t;
    v.y *= 1 - 0.3 * t;
  });
  m.add(at(back, 0, 0, -0.17));
  for (let i = 0; i < 9; i++) m.add(at(box(0.25, 0.005, 0.012, 0.002, dark), 0, 0.196 - i * 0.0045, -0.09 - i * 0.022));

  const W = 0.56, H = 0.46, sw = 0.45, sh = 0.3375, sy = 0.028;
  const side = (W - sw) / 2, topBar = H / 2 - (sy + sh / 2), low = H / 2 + (sy - sh / 2);
  const rim = (w, h, x, y) => m.add(at(box(w, h, 0.075, 0.016, cream(), 0.03), x, y, 0.02));
  rim(W, topBar, 0, H / 2 - topBar / 2);
  rim(W, low, 0, -H / 2 + low / 2);
  rim(side + 0.004, H, -W / 2 + side / 2, 0);
  rim(side + 0.004, H, W / 2 - side / 2, 0);
  // Dark inner lip around the glass
  const lip = paint(C.black, 0.6);
  for (const s of [-1, 1]) {
    m.add(at(box(sw + 0.012, 0.012, 0.03, 0.005, lip), 0, sy + (s * sh) / 2, 0.036));
    m.add(at(box(0.012, sh + 0.012, 0.03, 0.005, lip), (s * sw) / 2, sy, 0.036));
  }

  const term = terminal();
  const glass = new THREE.PlaneGeometry(sw, sh, 24, 18);
  const p = glass.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / sw, y = p.getY(i) / sh;
    p.setZ(i, 0.022 * (1 - (x * x + y * y) * 2));
  }
  glass.computeVertexNormals();
  const screen = new THREE.Mesh(glass, new THREE.MeshBasicMaterial({ map: term.texture, toneMapped: false }));
  screen.name = "screen";
  screen.userData.dynamic = true;
  m.add(at(screen, 0, sy, 0.028));

  const by = -H / 2 + low / 2 - 0.002;
  m.add(at(cylinder(0.012, 0.012, 0.012, orange()), 0.225, by, 0.054, Math.PI / 2));
  m.add(at(cylinder(0.009, 0.009, 0.01, shade), 0.19, by, 0.054, Math.PI / 2), at(cylinder(0.009, 0.009, 0.01, shade), 0.163, by, 0.054, Math.PI / 2));
  m.add(at(sticker("MS-04", C.black, "#ffffff", 0.07, 0.024), -0.205, by, 0.0585));
  g.add(at(m, 0, 0.365, 0, -0.05));

  g.userData.tick = (t) => term.draw(t);
  return g;
}

function keyboard() {
  const g = group(at(box(0.42, 0.022, 0.15, 0.009, cream(), 0.03), 0, 0.016, 0, 0.06));
  const rows = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
    [1.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.2],
    [2.3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.7],
    [1.4, 1.2, 1.2, 6.2, 1.2, 1.2, 1.6],
  ];
  const unit = 0.0283;
  rows.forEach((row, r) => {
    let x = -(row.reduce((a, b) => a + b, 0) * unit) / 2;
    row.forEach((size, i) => {
      const accent = (r === 0 && i === 0) || (r === 2 && i === row.length - 1);
      const tone = accent ? C.black : size > 1.1 && size < 4 ? C.light : C.paper;
      g.add(at(box(size * unit - 0.004, 0.013, 0.0215, 0.0035, paint(tone, 0.55), 0.05), x + (size * unit) / 2, 0.0335 - (r - 2) * 0.0016, -0.052 + r * 0.026, 0.06));
      x += size * unit;
    });
  });
  return g;
}

/* ---------- Things lying around ---------- */

function lamp() {
  const g = group(cylinder(0.085, 0.09, 0.022, paint(C.white, 0.42), 0.008));
  const a = [0, 0.02, 0], b = [-0.13, 0.36, 0.0], c = [0.17, 0.6, 0.06];
  const arm = (p, q, side) => tube([[p[0], p[1], p[2] + side], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + side], [q[0], q[1], q[2] + side]], 0.0065, chrome());
  g.add(arm(a, b, 0.012), arm(a, b, -0.012), arm(b, c, 0.012), arm(b, c, -0.012));
  for (const j of [a, b, c]) g.add(at(cylinder(0.017, 0.017, 0.05, black()), j[0], j[1], j[2] - 0.025, Math.PI / 2));
  const shade = lathe([[0.03, 0.12], [0.033, 0.115], [0.04, 0.06], [0.1, -0.045], [0.104, -0.05], [0.1, -0.046], [0.036, 0.055], [0, 0.06]].reverse(), paint(C.white, 0.42, { side: THREE.DoubleSide }));
  const bulb = ball(0.032, glow("#ffe2a8", 2.4), 20);
  bulb.castShadow = false;
  const head = group(shade, at(cylinder(0.03, 0.03, 0.04, black()), 0, 0.1, 0), at(bulb, 0, 0.005, 0));
  g.add(at(head, c[0] + 0.035, c[1] - 0.045, c[2] + 0.02, 0.18, 0, 0.42));
  return g;
}

function mug() {
  const glaze = paint(C.white, 0.28);
  const g = group(
    lathe([[0, 0], [0.034, 0], [0.04, 0.006], [0.042, 0.05], [0.042, 0.092], [0.0395, 0.095], [0.037, 0.092], [0.036, 0.012], [0, 0.01]], glaze),
    at(cylinder(0.0365, 0.0365, 0.004, paint("#3b2114", 0.25)), 0, 0.076, 0),
    at(ring(0.024, 0.0062, glaze, Math.PI), 0.04, 0.05, 0, 0, 0, -Math.PI / 2)
  );
  g.add(at(cylinder(0.055, 0.055, 0.006, printed(wood(...C.oak, 6), 0.7)), 0, -0.004, 0));
  return g;
}

function photoCamera() {
  const skin = paint(C.black, 0.75), metal = paint(C.dark, 0.35, { metalness: 0.4 });
  const glass = paint("#23395a", 0.06, { metalness: 0.5 });
  return group(
    at(box(0.15, 0.085, 0.05, 0.011, skin, 0.03), 0, 0.0445, 0),
    at(box(0.032, 0.08, 0.03, 0.011, skin), -0.058, 0.0435, 0.03),
    at(deform(box(0.05, 0.032, 0.045, 0.01, skin), (v) => { if (v.y > 0) v.x *= 0.72; }), 0.006, 0.098, 0),
    at(cylinder(0.012, 0.012, 0.012, metal), 0.052, 0.086, 0), at(cylinder(0.008, 0.008, 0.008, orange()), -0.055, 0.086, 0.012),
    at(cylinder(0.037, 0.037, 0.03, metal), 0.012, 0.045, 0.022, Math.PI / 2),
    at(cylinder(0.034, 0.035, 0.05, skin), 0.012, 0.045, 0.045, Math.PI / 2),
    at(ring(0.0345, 0.0022, orange()), 0.012, 0.045, 0.062),
    at(ring(0.03, 0.0045, metal), 0.012, 0.045, 0.095),
    at(ball(0.0275, glass, 24), 0.012, 0.045, 0.074)
  );
}

function headphones() {
  const g = new THREE.Group();
  const arc = [];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * (i / 14);
    arc.push([Math.cos(a) * 0.082, 0.05 + Math.sin(a) * 0.1, 0]);
  }
  g.add(tube(arc, 0.0085, black()));
  for (const s of [-1, 1]) {
    g.add(at(cylinder(0.041, 0.038, 0.02, cream()), s * 0.087, 0.045, 0, 0, 0, (-s * Math.PI) / 2));
    g.add(at(cylinder(0.038, 0.041, 0.022, black(), 0.009), s * 0.066, 0.045, 0, 0, 0, (-s * Math.PI) / 2));
  }
  return g;
}

function books(list) {
  const g = new THREE.Group();
  let y = 0;
  for (const [w, h, d, color, turn] of list) {
    const b = group(
      at(box(w, h * 0.16, d, 0.002, paint(color, 0.6)), 0, h * 0.08, 0),
      at(box(w, h * 0.16, d, 0.002, paint(color, 0.6)), 0, h * 0.92, 0),
      at(box(w - 0.012, h * 0.7, d - 0.014, 0.001, paint(C.paper, 0.95)), 0.002, h / 2, 0),
      at(box(w, h, 0.006, 0.002, paint(color, 0.6)), 0, h / 2, d / 2 - 0.003),
      at(box(w * 0.5, h * 0.22, 0.002, 0.0008, paint(C.paper, 0.7)), 0, h / 2, d / 2 + 0.0004)
    );
    g.add(at(b, 0, y, 0, 0, turn));
    y += h;
  }
  return g;
}

function pencils() {
  const g = group(lathe([[0, 0], [0.036, 0], [0.04, 0.004], [0.04, 0.098], [0.0375, 0.1], [0.036, 0.096], [0.036, 0.008], [0, 0.006]], paint(C.white, 0.45)));
  const colors = [C.black, C.mid, C.white, C.dark, C.accent, C.light];
  colors.forEach((color, i) => {
    const a = (i / 6) * Math.PI * 2;
    const p = group(
      cylinder(0.0044, 0.0044, 0.135, paint(color, 0.45), 0.001, 8),
      at(cylinder(0.0014, 0.0044, 0.014, paint("#d9d3ca", 0.8), 0.0004, 8), 0, 0.135, 0),
      at(cylinder(0.0003, 0.0014, 0.005, paint(color, 0.5), 0.0001, 8), 0, 0.149, 0)
    );
    g.add(at(p, Math.cos(a) * 0.012, 0.012 - (i % 3) * 0.008, Math.sin(a) * 0.012, Math.sin(a) * 0.17, 0, -Math.cos(a) * 0.17));
  });
  return g;
}

function chips() {
  const g = new THREE.Group();
  const random = seeded(17);
  const stack = (x, z, n, color) => {
    for (let i = 0; i < n; i++) {
      const dx = (random() - 0.5) * 0.003, y = i * 0.0062, turn = random() * 3;
      const chip = group(cylinder(0.0225, 0.0225, 0.0058, paint(color, 0.45), 0.0014, 32));
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        chip.add(at(box(0.0075, 0.006, 0.004, 0.0008, cream()), Math.sin(a) * 0.0211, 0.0029, Math.cos(a) * 0.0211, 0, a));
      }
      g.add(at(chip, x + dx, y, z, 0, turn));
    }
  };
  stack(0, 0, 8, C.black);
  stack(0.052, 0.012, 5, C.mid);
  stack(0.022, 0.05, 3, C.accent);
  return g;
}

/* ---------- Shelf unit on the left ---------- */

function shelfUnit() {
  const side = printed(wood(...C.blackWood, 12), 0.5);
  const W = 0.56, D = 0.3, H = 1.36;
  const g = new THREE.Group();
  for (const s of [-1, 1]) g.add(at(box(0.026, H, D, 0.006, side, 0.03), (s * (W - 0.026)) / 2, H / 2, 0));
  const levels = [0.07, 0.42, 0.75, 1.06, H - 0.013];
  const shelf = printed(wood(...C.oak, 12), 0.5);
  for (const y of levels) g.add(at(box(W - 0.05, 0.026, D, 0.006, shelf, 0.03), 0, y, 0));
  g.add(at(box(W - 0.05, H - 0.08, 0.01, 0.003, paint(C.dark, 0.7), 0.04), 0, H / 2 + 0.03, -D / 2 + 0.008));

  const random = seeded(31);
  const colors = [C.white, C.light, C.taupe, C.paper, C.dark, C.light, C.mid, C.black];
  const row = (y, from, to, max) => {
    let x = from;
    while (x < to - 0.014) {
      const w = 0.018 + random() * 0.022, h = max * (0.72 + random() * 0.28), d = 0.17 + random() * 0.04;
      const color = colors[Math.floor(random() * colors.length)];
      const book = group(at(box(w - 0.0015, h, d, 0.003, paint(color, 0.6), 0.05), 0, h / 2, 0));
      for (const band of [0.16, 0.84]) book.add(at(box(w - 0.001, 0.006, 0.004, 0.0008, paint(C.mid, 0.5)), 0, h * band, d / 2 - 0.0008));
      g.add(at(book, x + w / 2, y + 0.013, 0.02 + (random() - 0.5) * 0.02));
      x += w;
    }
  };
  // Bottom: storage box. Then games, books, trophy
  g.add(at(box(0.46, 0.24, 0.24, 0.016, paint(C.taupe, 0.85), 0.03), 0, 0.205, 0.01));
  g.add(at(box(0.1, 0.045, 0.006, 0.003, cream()), 0, 0.23, 0.131));

  const games = [[C.white, 0.062], [C.taupe, 0.05], [C.light, 0.045]];
  let y = levels[1] + 0.013;
  games.forEach(([color, h], i) => {
    const wide = 0.44 - i * 0.03;
    g.add(at(box(wide, h, 0.24, 0.005, paint(color, 0.5), 0.04), 0, y + h / 2, 0.01, 0, (i - 1) * 0.05));
    y += h + 0.001;
  });
  const label = gameBox();
  g.add(at(sheet(0.4, 0.056, printed(label, 0.5)), 0, levels[1] + 0.044, 0.137, 0, -0.05));

  row(levels[2], -0.24, 0.09, 0.24);
  g.add(at(chips(), 0.15, levels[2] + 0.013, 0.05));
  row(levels[3], -0.03, 0.24, 0.23);

  // Silver cup for the second place
  const silver = paint("#dfe3e4", 0.2, { metalness: 0.95 });
  const cup = group(
    at(box(0.075, 0.035, 0.075, 0.005, black()), 0, 0.0175, 0),
    at(lathe([[0, 0], [0.026, 0], [0.026, 0.006], [0.008, 0.016], [0.007, 0.036], [0.018, 0.046], [0.036, 0.074], [0.041, 0.118], [0.0385, 0.118], [0.033, 0.078], [0, 0.058]], silver), 0, 0.035, 0),
    at(ring(0.018, 0.0035, silver, Math.PI * 1.1), 0.04, 0.125, 0, 0, 0, -Math.PI * 0.55),
    at(ring(0.018, 0.0035, silver, Math.PI * 1.1), -0.04, 0.125, 0, 0, 0, Math.PI * 0.45),
    at(sticker("2", C.black, "#fff", 0.03, 0.022), 0, 0.0175, 0.0382)
  );
  g.add(at(cup, -0.15, levels[3] + 0.013, 0.04));

  // On top: trailing plant and headphones
  const pot = group(cylinder(0.075, 0.056, 0.11, paint(C.white, 0.65), 0.008), at(cylinder(0.068, 0.068, 0.008, paint(C.soil, 1)), 0, 0.1, 0));
  const greens = [paint("#4c9a5b", 0.5, { side: THREE.DoubleSide }), paint("#6bb36a", 0.5, { side: THREE.DoubleSide })];
  const vines = [[0.02, 0.12, 0.33], [0.1, 0.06, 0.45], [-0.08, 0.13, 0.26], [0.13, -0.02, 0.2], [-0.12, 0.05, 0.4], [-0.02, -0.08, 0.05], [0.07, 0.12, 0.17]];
  for (const [vx, z, drop] of vines) {
    const vz = drop > 0.1 ? Math.max(z, 0.16) : z; // long vines hang in front of the shelves
    const pts = [[vx * 0.2, 0.1, vz * 0.2], [vx * 0.6, 0.16, vz * 0.6], [vx, 0.1, vz], [vx * 1.12, 0.1 - drop * 0.5, vz * 1.12], [vx * 1.05, 0.1 - drop, vz * 1.1]];
    pot.add(tube(pts, 0.0026, greens[0]));
    const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)));
    const n = Math.round(6 + drop * 24);
    for (let i = 1; i <= n; i++) {
      const q = curve.getPoint(i / n), size = 0.026 + random() * 0.014, a = Math.atan2(vx, vz) + (i % 2 ? 1 : -1) * (0.5 + random() * 0.5);
      const leaf = surface((u, v) => {
        const s = (u - 0.5) * 2, w = size * 0.8 * Math.sqrt(Math.sin(Math.PI * Math.pow(v, 0.7)) + 0.001);
        return [s * w, Math.abs(s) * w * 0.3 - v * v * size * 0.5, v * size * 1.6];
      }, 4, 6, greens[i % 2]);
      leaf.rotation.order = "YXZ";
      pot.add(at(leaf, q.x, q.y, q.z, 0.3 + random() * 0.7, a));
    }
  }
  g.add(at(pot, -0.13, H, 0.01));
  g.add(at(headphones(), 0.14, H, 0.02, 0, 0.35));
  return g;
}

export function buildDesk() {
  const g = group(table());
  const pc = at(computer(), 0.27, TOP, -0.52, 0, -0.2);
  g.add(pc);
  g.add(at(keyboard(), -0.15, TOP, -0.2, 0, -0.7));

  const mouse = deform(ball(0.034, cream(), 28), (v) => { v.y = Math.max(0, v.y) * 0.75; v.z *= 1.5; v.x *= 0.92; });
  g.add(at(mouse, 0.2, TOP + 0.001, -0.15, 0, -0.5));
  g.add(at(box(0.006, 0.006, 0.02, 0.0028, orange()), 0.188, TOP + 0.024, -0.171, 0.3, -0.5));

  g.add(at(lamp(), -0.94, TOP, -0.74));
  g.add(at(mug(), 0.6, TOP + 0.005, -0.17, 0, 0.5));
  g.add(at(books([[0.2, 0.034, 0.15, C.dark, 0.08], [0.19, 0.026, 0.14, C.white, -0.12], [0.175, 0.03, 0.13, C.mid, 0.1]]), 0.66, TOP, -0.71));
  g.add(at(photoCamera(), 0.665, TOP + 0.09, -0.71, 0, -0.2));
  g.add(at(pencils(), -0.72, TOP, -0.74));
  g.add(at(shelfUnit(), -1.98, 0, -0.75));

  // Open notebook with a pencil
  const page = draw(512, 360, (c) => {
    c.fillStyle = C.paper;
    c.fillRect(0, 0, 512, 360);
    c.fillStyle = "#c4c6c8";
    for (let x = 14; x < 512; x += 20) for (let y = 14; y < 360; y += 20) c.fillRect(x, y, 2, 2);
    c.strokeStyle = C.black;
    c.lineWidth = 3;
    c.strokeRect(36, 50, 180, 110);
    c.beginPath();
    c.arc(126, 105, 32, 0, 7);
    c.moveTo(36, 200); c.lineTo(200, 200);
    c.moveTo(36, 222); c.lineTo(170, 222);
    c.moveTo(300, 60); c.lineTo(470, 60);
    c.moveTo(300, 84); c.lineTo(430, 84);
    c.stroke();
    c.strokeStyle = C.accent;
    c.strokeRect(300, 130, 170, 160);
    c.fillStyle = "rgba(0,0,0,.12)";
    c.fillRect(252, 0, 8, 360);
  });
  const notebook = group(
    at(box(0.26, 0.012, 0.18, 0.004, paint(C.black, 0.7), 0.03), 0, 0.006, 0),
    at(box(0.25, 0.006, 0.172, 0.002, paint(C.paper, 0.9), 0.03), 0, 0.0135, 0),
    at(sheet(0.246, 0.168, printed(page, 0.9)), 0, 0.0171, 0, -Math.PI / 2),
    at(cylinder(0.0042, 0.0042, 0.13, paint(C.accent, 0.45), 0.001, 8), 0.02, 0.0215, 0.055, 0, 0.5, -Math.PI / 2)
  );
  g.add(at(notebook, -0.93, TOP, -0.24, 0, 0.16));

  g.userData.tick = (t) => pc.userData.tick(t);
  return g;
}
