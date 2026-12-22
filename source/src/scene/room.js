// The shell of the room: floor, wall, window with a canal view, and what hangs on the wall.
import * as THREE from "three";
import { C } from "./palette.js";
import {
  at, ball, box, black, chrome, cylinder, glow, group, lathe, paint, printed, ring, seeded, sheet, surface, tube, useBakedLight,
} from "./kit.js";
import { dayAndNight, draw, facade, grain, rug, stickyNote, wood } from "./textures.js";
import { darkness, deskTime } from "./time.js";
import { christmasTree } from "./tree.js";

export const ROOM = { left: -2.35, right: 2.35, back: -0.95, front: 0.8, height: 2.12 };
const WINDOW = { x0: 0.7, x1: 1.6, y0: 1.17, y1: 1.86 };
const MOON = { x: 560, y: 150 }; // in the picture of the sky

const trim = () => paint(C.trim, 0.55);
const oak = () => printed(wood(...C.oak), 0.5);

// One flat wall with a real hole for the window.
function wallFace() {
  const span = (a, b, step) => {
    const n = Math.max(1, Math.round((b - a) / step));
    return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  };
  const { left, right, height, back } = ROOM, { x0, x1, y0, y1 } = WINDOW;
  const xs = [...new Set([...span(left, x0, 0.03), ...span(x0, x1, 0.03), ...span(x1, right, 0.03)])];
  const ys = [...new Set([...span(0, y0, 0.03), ...span(y0, y1, 0.03), ...span(y1, height, 0.03)])];
  const position = [], normal = [], uv = [], index = [];
  for (const y of ys) for (const x of xs) {
    position.push(x, y, back);
    normal.push(0, 0, 1);
    uv.push(x, y);
  }
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
    if (cx > x0 && cx < x1 && cy > y0 && cy < y1) continue;
    const a = j * xs.length + i, b = a + xs.length;
    index.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  const m = new THREE.Mesh(g, paint(C.wall, 0.85));
  m.material.bumpMap = grain(256, 7);
  m.material.bumpScale = 2.6;
  m.castShadow = m.receiveShadow = true;
  return m;
}

function shell() {
  const g = group(wallFace());
  const { left, right, back, front, height } = ROOM;
  const width = right - left, thick = 0.12;

  // Wall ends, back and cap
  const edge = paint(C.wall, 0.8);
  g.add(
    at(box(0.03, height, thick, 0.012, edge), left + 0.002, height / 2, back - thick / 2 + 0.006),
    at(box(0.03, height, thick, 0.012, edge), right - 0.002, height / 2, back - thick / 2 + 0.006),
    at(box(width + 0.09, 0.055, thick + 0.07, 0.016, trim()), 0, height + 0.02, back - thick / 2 + 0.01)
  );

  // Panelling along the bottom half
  const board = paint(C.panel, 0.7);
  const n = 40, w = width / n;
  for (let i = 0; i < n; i++) {
    g.add(at(box(w - 0.003, 0.92, 0.024, 0.007, board, 0.05), left + w * (i + 0.5), 0.52, back + 0.008));
  }
  g.add(
    at(box(width, 0.035, 0.05, 0.012, trim()), 0, 0.99, back + 0.024),
    at(box(width, 0.12, 0.04, 0.01, trim()), 0, 0.06, back + 0.026)
  );

  // Floorboards, each with its own tint
  const depth = front - back + 0.06, rows = 11, d = depth / rows;
  const random = seeded(8);
  for (let r = 0; r < rows; r++) {
    let x = left;
    while (x < right - 0.01) {
      let len = Math.min(0.6 + random() * 0.9, right - x);
      if (right - x - len < 0.3) len = right - x;
      const tint = paint(C.floor[Math.floor(random() * C.floor.length)], 0.5);
      g.add(at(box(len - 0.004, 0.03, d - 0.004, 0.004, tint, 0.045), x + len / 2, -0.015, back + d * (r + 0.5) - 0.03));
      x += len;
    }
  }
  g.add(at(box(width + 0.06, 0.1, depth + 0.06, 0.03, oak()), 0, -0.082, (back + front) / 2));
  return g;
}

function windowWithView() {
  const { x0, x1, y0, y1 } = WINDOW, z = ROOM.back;
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const g = new THREE.Group();
  const bar = (bw, bh, x, y, dz = 0, deep = 0.07) => g.add(at(box(bw, bh, deep, 0.01, trim(), 0.05), x, y, z + dz));

  bar(w + 0.12, 0.065, cx, y1 + 0.025, 0.012);
  bar(0.065, h + 0.02, x0 - 0.025, cy, 0.012);
  bar(0.065, h + 0.02, x1 + 0.025, cy, 0.012);
  bar(w + 0.2, 0.04, cx, y0 - 0.02, 0.05, 0.17);
  bar(0.028, h, cx, cy, -0.03, 0.035);
  bar(w, 0.028, cx, y0 + h * 0.62, -0.03, 0.035);
  for (const x of [x0 + 0.015, x1 - 0.015]) bar(0.03, h, x, cy, -0.03, 0.035);
  for (const y of [y0 + 0.015, y1 - 0.015]) bar(w, 0.03, cx, y, -0.03, 0.035);

  // Outside: sky, canal houses, water and a small boat
  const outside = new THREE.Group(), pictures = [];
  const lit = (day, night) => {
    const map = dayAndNight(day, night);
    pictures.push(map);
    return new THREE.MeshBasicMaterial({ map, toneMapped: false });
  };
  const sky = (top, bottom, extra) => draw(1024, 566, (c, w, h) => {
    const s = c.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, top);
    s.addColorStop(0.75, bottom);
    c.fillStyle = s;
    c.fillRect(0, 0, w, h);
    extra?.(c);
  });
  const starsAndMoon = (c) => {
    const random = seeded(12);
    for (let i = 0; i < 150; i++) {
      c.fillStyle = `rgba(255,250,235,${0.35 + random() * 0.6})`;
      const size = 1.2 + random() * 1.8;
      c.fillRect(random() * 1024, random() * 330, size, size);
    }
    const s = c.createRadialGradient(MOON.x, MOON.y, 10, MOON.x, MOON.y, 80);
    s.addColorStop(0, "rgba(255,244,214,.55)");
    s.addColorStop(1, "rgba(255,244,214,0)");
    c.fillStyle = s;
    c.fillRect(MOON.x - 80, MOON.y - 80, 160, 160);
    c.fillStyle = "#fff3d2";
    c.beginPath();
    c.arc(MOON.x, MOON.y, 19, 0, 7);
    c.fill();
    c.fillStyle = "rgba(214,196,158,.55)";
    for (const [mx, my, r] of [[-6, -4, 4.5], [6, 5, 3.5], [3, -9, 2.5], [-5, 8, 2.5]]) {
      c.beginPath();
      c.arc(MOON.x + mx, MOON.y + my, r, 0, 7);
      c.fill();
    }
  };
  outside.add(at(sheet(1.9, 1.05, lit(sky("#b9c3c8", "#f6e6d2"), sky("#0b1226", "#39406a", starsAndMoon))), cx, cy, z - 0.62));

  const houses = [
    ["#7d5a4a", 0.24, 0.5, "step"], ["#35332f", 0.2, 0.6, "bell"], ["#c0a184", 0.23, 0.46, "point"],
    ["#573f36", 0.21, 0.57, "step"], ["#ddd3c6", 0.22, 0.48, "bell"], ["#8a7565", 0.24, 0.58, "point"],
  ];
  let x = cx - 0.68;
  houses.forEach(([color, hw, hh, top], i) => {
    const s = new THREE.Shape();
    const roof = hw * 0.6;
    s.moveTo(-hw / 2, 0).lineTo(hw / 2, 0).lineTo(hw / 2, hh);
    if (top === "step") {
      for (let k = 1; k <= 4; k++) {
        const e = (hw / 2) * (1 - k / 5);
        s.lineTo(e, hh + ((k - 1) * roof) / 4).lineTo(e, hh + (k * roof) / 4);
      }
      for (let k = 4; k >= 1; k--) {
        const e = (hw / 2) * (1 - k / 5);
        s.lineTo(-e, hh + (k * roof) / 4).lineTo(-e, hh + ((k - 1) * roof) / 4);
      }
    } else if (top === "bell") {
      s.bezierCurveTo(hw * 0.2, hh + 0.02, hw * 0.24, hh + roof, 0, hh + roof);
      s.bezierCurveTo(-hw * 0.24, hh + roof, -hw * 0.2, hh + 0.02, -hw / 2, hh);
    } else {
      s.lineTo(0, hh + roof);
    }
    s.lineTo(-hw / 2, hh).lineTo(-hw / 2, 0);
    const geo = new THREE.ShapeGeometry(s, 16);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / hw + 0.5, p.getY(k) / (hh + roof));
    const house = new THREE.Mesh(geo, lit(facade(color, i + 5), facade(color, i + 5, true)));
    outside.add(at(house, x + hw / 2, y0 - 0.12, z - 0.5 + (i % 2) * 0.012));
    x += hw + 0.004;
  });
  const water = (color, light, shade, night) => draw(256, 64, (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 256, 64);
    const random = seeded(4);
    for (let i = 0; i < 70; i++) {
      c.fillStyle = random() > 0.5 ? light : shade;
      c.fillRect(random() * 256, random() * 64, 10 + random() * 30, 2);
    }
    // The lit windows shimmer in the water
    for (let i = 0; night && i < 90; i++) {
      c.fillStyle = `rgba(255,190,96,${0.2 + random() * 0.5})`;
      c.fillRect(20 + Math.floor(random() * 15) * 15 + random() * 3, random() * 52, 5 + random() * 5, 1.5);
    }
  });
  const canal = lit(water("#6f7b7e", "rgba(255,255,255,.32)", "rgba(30,36,40,.28)"), water("#141b30", "rgba(120,140,190,.3)", "rgba(4,7,18,.4)", true));
  outside.add(at(sheet(1.9, 0.36, canal), cx, y0 - 0.05, z - 0.4, -0.5));
  const own = (color) => useBakedLight(new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
  const hull = own(C.accent), cabin = own(C.white), lantern = own("#ffce7a");
  lantern.emissive.set("#ffb648");
  const boat = group(
    at(box(0.24, 0.045, 0.05, 0.018, hull), 0, 0, 0),
    at(box(0.1, 0.045, 0.04, 0.008, cabin), -0.03, 0.04, 0),
    at(ball(0.011, lantern, 12), 0.035, 0.05, 0.012)
  );
  boat.name = "boat";
  boat.userData.dynamic = true;
  boat.scale.setScalar(0.62);
  outside.add(at(boat, cx - 0.2, y0 + 0.06, z - 0.33));
  outside.traverse((o) => {
    o.castShadow = false;
    o.userData.noBake = true;
  });

  // Little cactus on the sill
  const pot = group(
    cylinder(0.042, 0.032, 0.06, paint(C.white, 0.6)),
    at(ball(0.036, paint("#3d8b57", 0.7), 20), 0, 0.085, 0),
    at(ball(0.019, paint("#3d8b57", 0.7), 16), 0.03, 0.115, 0),
    at(ball(0.009, paint("#ff8fb0", 0.6), 12), 0, 0.123, 0)
  );
  pot.children[1].scale.set(1, 1.25, 1);
  g.add(outside, at(pot, x0 + 0.1, y0, z + 0.075));

  let shown = null;
  g.userData.show = (dark) => {
    if (shown !== null && Math.abs(dark - shown) < 0.01) return;
    shown = dark;
    pictures.forEach((picture) => picture.show(dark));
    hull.color.set(C.accent).multiplyScalar(1 - dark * 0.72);
    cabin.color.set(C.white).multiplyScalar(1 - dark * 0.72);
    lantern.emissiveIntensity = dark * 3;
  };
  return g;
}

function frame(texture, w, h, material, mat = 0.03, gloss = 0.35) {
  const g = group(
    at(box(w + 0.05, h + 0.05, 0.028, 0.006, material, 0.05), 0, 0, 0.014),
    at(sheet(w, h, paint(C.paper, 0.9)), 0, 0, 0.0288),
    at(sheet(w - mat * 2, h - mat * 2, printed(texture, gloss)), 0, 0, 0.0295)
  );
  return g;
}

function corkboard(art) {
  const cork = draw(256, 256, (c) => {
    c.fillStyle = "#b5a89c";
    c.fillRect(0, 0, 256, 256);
    const random = seeded(21);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = random() > 0.5 ? "rgba(70,58,48,.2)" : "rgba(240,230,220,.22)";
      c.fillRect(random() * 256, random() * 256, 2 + random() * 3, 2);
    }
  });
  const rail = oak();
  const w = 0.74, h = 0.56;
  const g = group(at(sheet(w, h, printed(cork, 0.95)), 0, 0, 0.012));
  for (const s of [-1, 1]) {
    g.add(at(box(w + 0.05, 0.03, 0.032, 0.007, rail), 0, (s * h) / 2, 0.016));
    g.add(at(box(0.03, h + 0.03, 0.032, 0.007, rail), (s * w) / 2, 0, 0.016));
  }
  const pin = (x, y, color) => g.add(at(ball(0.009, paint(color, 0.35), 14), x, y, 0.026));
  const note = (x, y, tilt, color, lines) => {
    g.add(at(sheet(0.115, 0.115, printed(stickyNote(color, lines), 0.9), 0.03), x, y, 0.016, 0, 0, tilt));
  };
  g.add(at(sheet(0.27, 0.41, printed(art.sketch, 0.9), 0.02), -0.2, 0.02, 0.016, 0, 0, 0.05));
  pin(-0.21, 0.205, C.accent);
  note(0.05, 0.16, -0.07, "#ffffff", ["ship it", "today"]);
  note(0.21, 0.13, 0.06, "#e3dbd2", ["feed", "the fish"]);
  note(0.06, 0.0, 0.05, "#d3c6ba", ["git push", "(not -f)"]);
  note(0.23, -0.03, -0.05, "#ffffff", ["2nd place!", "SRON"]);
  note(0.12, -0.17, 0.03, "#efe9e2", ["coffee?"]);
  return g;
}

// Shows the visitor's real time.
function clock() {
  const dial = draw(512, 512, (c) => {
    c.fillStyle = C.paper;
    c.fillRect(0, 0, 512, 512);
    c.translate(256, 256);
    c.fillStyle = C.black;
    for (let i = 0; i < 60; i++) {
      c.save();
      c.rotate((i / 60) * Math.PI * 2);
      if (i % 5 === 0) c.fillRect(-7, -226, 14, 46);
      else c.fillRect(-2, -226, 4, 18);
      c.restore();
    }
  });
  const face = new THREE.Mesh(new THREE.RingGeometry(0.0001, 0.145, 48, 10), printed(dial, 0.5));
  face.receiveShadow = true;
  const hand = (w, l, material, z) => {
    const pivot = group(at(box(w, l, 0.004, 0.0015, material), 0, l / 2 - 0.02, 0));
    pivot.userData.dynamic = true;
    return at(pivot, 0, 0, z);
  };
  const hours = hand(0.012, 0.095, black(), 0.022);
  const minutes = hand(0.009, 0.135, black(), 0.027);
  const seconds = hand(0.004, 0.145, paint(C.accent, 0.4), 0.032);
  const g = group(
    at(ring(0.152, 0.014, oak()), 0, 0, 0.018),
    at(face, 0, 0, 0.015), hours, minutes, seconds,
    at(cylinder(0.009, 0.009, 0.012, black()), 0, 0, 0.026, Math.PI / 2)
  );
  g.userData.tick = () => {
    const now = deskTime();
    const s = now.getUTCSeconds(), m = now.getUTCMinutes() + s / 60, h = now.getUTCHours() + m / 60;
    seconds.rotation.z = (-s / 60) * Math.PI * 2;
    minutes.rotation.z = (-m / 60) * Math.PI * 2;
    hours.rotation.z = (-h / 12) * Math.PI * 2;
  };
  return g;
}

function stringLights() {
  const g = new THREE.Group();
  const pins = [-2.2, -1.35, -0.45, 0.45, 1.3, 2.2];
  const colors = ["#ffe3b0", "#fff0d2"];
  const y = ROOM.height - 0.06, z = ROOM.back + 0.035;
  let k = 0;
  for (let i = 0; i < pins.length - 1; i++) {
    const points = [];
    for (let j = 0; j <= 8; j++) {
      const t = j / 8;
      points.push([pins[i] + (pins[i + 1] - pins[i]) * t, y - 0.1 * 4 * t * (1 - t), z]);
    }
    g.add(tube(points, 0.0035, black()));
    g.add(at(ball(0.009, paint(C.brass, 0.35, { metalness: 0.8 }), 10), pins[i], y, z));
    for (let j = 1; j < 8; j++) {
      const [bx, by] = points[j];
      const bulb = ball(0.0165, glow(colors[k % colors.length], 1.5), 14);
      bulb.scale.y = 1.35;
      bulb.castShadow = false;
      g.add(at(cylinder(0.008, 0.008, 0.016, black(), 0.002, 12), bx, by - 0.018, z), at(bulb, bx, by - 0.036, z));
      k++;
    }
  }
  g.add(at(ball(0.009, paint(C.brass, 0.35, { metalness: 0.8 }), 10), pins.at(-1), y, z));

  // A soft pool of light on the wall behind every bulb
  const halo = draw(64, 64, (c) => {
    const s = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    s.addColorStop(0, "rgba(255,238,205,.75)");
    s.addColorStop(1, "rgba(255,238,205,0)");
    c.fillStyle = s;
    c.fillRect(0, 0, 64, 64);
  });
  const light = new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false });
  for (const bulb of g.children.filter((o) => o.material.emissiveIntensity > 1)) {
    const pool = at(sheet(0.17, 0.17, light), bulb.position.x, bulb.position.y, ROOM.back + 0.004);
    pool.castShadow = false;
    pool.userData.noBake = true;
    g.add(pool);
  }
  return g;
}

function floorPlant() {
  const g = group(
    cylinder(0.15, 0.11, 0.26, paint(C.black, 0.6), 0.02),
    at(ring(0.137, 0.013, paint(C.black, 0.6)), 0, 0.258, 0, Math.PI / 2),
    at(cylinder(0.13, 0.13, 0.012, paint(C.soil, 1)), 0, 0.243, 0)
  );
  const greens = ["#2f7d4f", "#3a8f5a", "#256b43"];
  const random = seeded(5);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4 + random() * 0.4, up = 0.42 + (i / 13) * 0.78 + random() * 0.08;
    const reach = 0.12 + random() * 0.16;
    const dir = [Math.cos(a), Math.sin(a) * 0.7];
    const tip = [dir[0] * reach, up, dir[1] * reach];
    g.add(tube([[dir[0] * 0.02, 0.24, dir[1] * 0.02], [dir[0] * reach * 0.35, up * 0.7, dir[1] * reach * 0.35], tip], 0.007, paint("#4f8a4a", 0.7)));
    const L = 0.27 + random() * 0.1, W = 0.085 + random() * 0.025;
    const leaf = surface((u, v) => {
      const width = Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.97 + 0.03)), 0.75) * W;
      const s = (u - 0.5) * 2;
      const x = s * width;
      return [x, Math.abs(s) * width * 0.42 + Math.sin(v * 2.1) * L * 0.34 - v * v * L * 0.42 + Math.sin(v * 22) * 0.0025 * Math.abs(s), v * L];
    }, 12, 24, paint(greens[i % 3], 0.42, { side: THREE.DoubleSide }));
    leaf.rotation.order = "YXZ";
    g.add(at(leaf, ...tip, -0.35 + random() * 0.4, Math.atan2(dir[0], dir[1])));
  }
  return g;
}

function racket() {
  const frameMat = paint(C.white, 0.35);
  const oval = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    oval.push([Math.cos(a) * 0.125, 0.545 + Math.sin(a) * 0.165, 0]);
  }
  const g = group(
    tube(oval, 0.0105, frameMat, true, 90),
    tube([[-0.06, 0.4, 0], [-0.022, 0.31, 0], [-0.008, 0.24, 0]], 0.008, frameMat),
    tube([[0.06, 0.4, 0], [0.022, 0.31, 0], [0.008, 0.24, 0]], 0.008, frameMat),
    cylinder(0.0155, 0.018, 0.25, black())
  );
  const string = paint(C.white, 0.6);
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.0155, h = Math.sqrt(1 - (x / 0.125) ** 2) * 0.165;
    g.add(at(cylinder(0.0011, 0.0011, h * 2, string, 0.0002, 6), x, 0.545 - h, 0));
  }
  for (let i = -9; i <= 9; i++) {
    const y = i * 0.0165, w = Math.sqrt(1 - (y / 0.165) ** 2) * 0.125;
    g.add(at(cylinder(0.0011, 0.0011, w * 2, string, 0.0002, 6), w, 0.545 + y, 0, 0, 0, Math.PI / 2));
  }
  return g;
}

// Set this to false after Christmas to get the big plant back.
const CHRISTMAS = true;

export function buildRoom(art) {
  const view = windowWithView();
  const g = group(shell(), view, stringLights());
  const z = ROOM.back + 0.004;

  const poster = at(frame(art.studio, 0.5, 0.46, oak(), 0.03, 1), -0.6, 1.61, z);
  poster.name = "studio";
  g.add(poster);
  g.add(at(frame(art.ibm, 0.36, 0.28, oak(), 0.022), -1.2, 1.735, z));
  g.add(at(frame(art.amazon, 0.36, 0.28, oak(), 0.022), -1.2, 1.375, z));
  g.add(at(corkboard(art), 0.14, 1.63, z));
  const wallClock = at(clock(), 1.98, 1.58, z);
  g.add(wallClock);

  // Round rug
  const pile = cylinder(0.64, 0.64, 0.014, paint(C.white, 1), 0.006, 96);
  const top = new THREE.RingGeometry(0.001, 0.636, 96, 24);
  const woven = printed(rug(), 1);
  const disc = new THREE.Mesh(top, woven);
  disc.receiveShadow = true;
  g.add(at(pile, -0.42, 0, 0.13), at(disc, -0.42, 0.0148, 0.13, -Math.PI / 2));

  const green = CHRISTMAS ? christmasTree() : floorPlant();
  g.add(at(green, CHRISTMAS ? 1.96 : 2.02, 0, -0.52));
  g.add(at(racket(), CHRISTMAS ? 1.55 : 1.64, 0.012, -0.62, -0.36, 0, -0.05));
  const tennis = group(ball(0.034, paint("#d6e84a", 0.95), 24));
  tennis.add(at(ring(0.0342, 0.0016, paint(C.paper, 0.6)), 0, 0, 0, 0.6, 0.5));
  g.add(at(tennis, 1.5, 0.034, 0.2), at(tennis.clone(), 1.66, 0.034, 0.36, 1.2, 0.4));

  g.userData.tick = (t) => {
    wallClock.userData.tick();
    view.userData.show(darkness());
    green.userData.tick?.(t);
    const boat = g.getObjectByName("boat");
    if (boat) {
      boat.position.x = 0.4 + (((t + 32) * 0.02) % 1.5); // drifts in and out behind the frame
      boat.position.y = WINDOW.y0 + 0.06 + Math.sin(t * 1.4) * 0.003;
    }
  };
  return g;
}
