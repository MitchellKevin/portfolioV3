// The Christmas tree, with a few presents under it.
import * as THREE from "three";
import { at, ball, box, cylinder, group, lathe, paint, ring, seeded, surface, useBakedLight } from "./kit.js";
import { C } from "./palette.js";

const { PI, cos, sin, abs, min } = Math;
const BOTTOM = 0.44, TOP = 1.27; // heights of the first and the last ring of branches

// The middle line of a branch: out, then down, with the tip lifted a little. v runs from trunk to tip.
const bend = (v, length, drop) => [-drop * (0.2 * v + 0.92 * v * v - 0.12 * v ** 7), v * length];

// One fir branch: a long leaf that folds down on both sides, with needles along its edges
function branch(length, drop, width, material) {
  const rows = 26;
  return surface((u, v) => {
    const s = (u - 0.5) * 2, needle = Math.round(v * rows) % 2 ? 1 : 0.72;
    const w = width * (0.5 + 0.5 * sin(PI * min(1, v * 0.8 + 0.12))) * (1 - v ** 6) * (1 - (1 - needle) * abs(s));
    const [y, z] = bend(v, length, drop);
    return [s * w, y - abs(s) ** 1.5 * w * 0.6 + 0.003 * sin(v * 40) * (1 - abs(s)), z + abs(s) * w * 0.25 * v];
  }, 8, rows, material);
}

// A five-pointed star with a raised middle
function star(size) {
  const rim = Array.from({ length: 10 }, (_, i) => {
    const a = PI / 2 + (i * PI) / 5, r = i % 2 ? size * 0.44 : size;
    return [cos(a) * r, sin(a) * r, 0];
  });
  const points = [];
  rim.forEach((p, i) => {
    const next = rim[(i + 1) % 10];
    points.push(...p, ...next, 0, 0, size * 0.3, ...next, ...p, 0, 0, -size * 0.3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((points.length / 3) * 2), 2));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, paint("#e2ab4b", 0.3, { metalness: 0.55, emissive: "#c9822a", emissiveIntensity: 0.45 }));
  mesh.castShadow = true;
  return mesh;
}

function present(w, h, d, paper, ribbon) {
  const wrap = paint(paper, 0.55), band = paint(ribbon, 0.4), t = 0.026;
  const g = group(
    at(box(w, h, d, 0.006, wrap), 0, h / 2, 0),
    at(box(t, h + 0.004, d + 0.004, 0.002, band), 0, h / 2, 0),
    at(box(w + 0.004, h + 0.004, t, 0.002, band), 0, h / 2, 0),
    at(ball(0.012, band, 14), 0, h + 0.012, 0)
  );
  for (const side of [-1, 1]) {
    const loop = at(ring(0.024, 0.0065, band), side * 0.026, h + 0.02, 0, 0, 0.5 * side, 0.35 * side);
    loop.scale.set(1.25, 0.8, 1.6);
    g.add(loop);
  }
  return g;
}

export function christmasTree() {
  const g = new THREE.Group();
  const random = seeded(24);

  // White pot, soil and trunk, and a dark core so you can't look through the branches
  g.add(
    cylinder(0.145, 0.11, 0.22, paint(C.white, 0.5), 0.016),
    at(ring(0.137, 0.01, paint(C.white, 0.5)), 0, 0.218, 0, PI / 2),
    at(cylinder(0.13, 0.13, 0.01, paint(C.soil, 1)), 0, 0.206, 0),
    at(cylinder(0.022, 0.032, 0.3, paint("#6b4630", 0.9)), 0, 0.2, 0),
    lathe([[0, 0.36], [0.17, 0.33], [0.1, 0.7], [0.05, 1.02], [0.012, TOP + 0.03], [0, TOP + 0.03]], paint("#123624", 0.95), 28)
  );

  // Rings of hanging branches that overlap, smaller towards the top
  const greens = ["#1f6340", "#2b7a4f", "#24704a"].map((c) => paint(c, 0.75, { side: THREE.DoubleSide }));
  const twigs = [], rings = 12;
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1), y = BOTTOM + (TOP - BOTTOM) * t ** 0.94;
    const size = 0.31 - 0.245 * t ** 0.9, count = Math.round(7 + 27 * size);
    for (let j = 0; j < count; j++) {
      const length = size * (0.92 + random() * 0.16), drop = 0.055 + length * 0.42;
      const twig = branch(length, drop, 0.03 + size * 0.23, greens[(i + j) % 3]);
      twig.rotation.order = "YXZ";
      g.add(at(twig, 0, y + (random() - 0.5) * 0.02, 0, (random() - 0.5) * 0.12, ((j + (i % 2) * 0.5) / count) * PI * 2 + (random() - 0.5) * 0.14, (random() - 0.5) * 0.3));
      twigs.push({ twig, length, drop, t });
    }
  }
  // A point on a branch, lifted above it a little
  const on = ({ twig, length, drop }, v, up = 0) => {
    const [y, z] = bend(v, length, drop);
    return new THREE.Vector3(0, y + up, z).applyEuler(twig.rotation).add(twig.position);
  };

  // Lights on every other branch. Two groups take turns twinkling.
  const lights = ["#ffbf52", "#ffdf98"].map((color) => useBakedLight(new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.8 })));
  twigs.forEach((twig, i) => {
    if (i % 2) return;
    const p = on(twig, 0.62 + random() * 0.22, 0.008);
    const bulb = at(ball(0.0095, lights[(i / 2) % 2], 10), p.x, p.y, p.z);
    bulb.castShadow = false;
    g.add(bulb);
  });

  // Baubles hang from the tips of some other branches, bigger at the bottom
  const colors = [paint(C.accent, 0.22), paint(C.brass, 0.25, { metalness: 0.75 }), paint(C.white, 0.25)];
  const cap = paint(C.brass, 0.35, { metalness: 0.8 });
  twigs.forEach((twig, i) => {
    if (i % 4 !== 1 || twig.t > 0.95) return;
    const p = on(twig, 0.93), size = 0.03 - twig.t * 0.012, k = (i - 1) / 4;
    g.add(at(ball(size, colors[(k + Math.floor(k / 5)) % 3], 22), p.x, p.y - size - 0.006, p.z), at(cylinder(0.006, 0.006, 0.01, cap, 0.001, 10), p.x, p.y - 0.01, p.z));
  });

  g.add(at(star(0.074), 0, TOP + 0.07, 0, 0, 0.12));

  g.add(
    at(present(0.23, 0.15, 0.18, C.accent, C.white), -0.2, 0, 0.44, 0, 0.28),
    at(present(0.15, 0.2, 0.15, C.white, C.accent), 0.09, 0, 0.36, 0, -0.35),
    at(present(0.13, 0.085, 0.11, "#b98b5e", C.black), -0.18, 0.15, 0.43, 0, -0.3)
  );

  g.userData.tick = (t) => lights.forEach((light, i) => { light.emissiveIntensity = 1.35 + 0.85 * sin(t * 1.8 + i * PI); });
  return g;
}
