// The three project objects on the desk: fishbowl, globe and robot.
import * as THREE from "three";
import { C } from "./palette.js";
import gsap from "gsap";
import { at, ball, black, box, chrome, cylinder, deform, glow, group, lathe, limb, paint, printed, ring, seeded, sheet, surface, tube } from "./kit.js";
import { draw, earth, wood } from "./textures.js";

const { PI, sin, cos, max } = Math;

/* ---------- Visdeurbel: a fishbowl ---------- */

function fish(color, belly, stripes) {
  const L = 0.05;
  const skin = printed(draw(256, 128, (c) => {
    const s = c.createLinearGradient(0, 0, 0, 128);
    s.addColorStop(0, color);
    s.addColorStop(0.55, color);
    s.addColorStop(1, belly);
    c.fillStyle = s;
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = "rgba(20,25,20,.6)";
    if (stripes) for (let i = 0; i < 4; i++) c.fillRect(66 + i * 38, 0, 13, 84);
  }), 0.35);
  const body = surface((u, v) => {
    // v runs from nose to tail, u around the body from the belly up and down again
    const a = u * PI * 2, r = Math.pow(sin(PI * Math.pow(v, 0.62)), 0.8) * 0.0175;
    return [sin(a) * r * 0.55, -cos(a) * r, L * (0.5 - v)];
  }, 24, 24, skin);
  const uv = body.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), 1 - Math.abs(uv.getX(i) * 2 - 1));
  const finMat = paint(belly, 0.5, { side: THREE.DoubleSide });
  const tail = surface((u, v) => [0, (u - 0.5) * 0.034 * v * (1 + 0.25 * Math.abs(u - 0.5)), -v * 0.02 + Math.abs(u - 0.5) * -0.014 * v], 8, 5, finMat);
  const tailPivot = at(group(tail), 0, 0, -L / 2 + 0.002);
  const dorsal = surface((u, v) => [0, 0.013 + v * 0.012 * sin(PI * (0.2 + u * 0.7)), 0.012 - u * 0.026 - v * 0.004], 8, 3, finMat);
  const g = group(body, tailPivot, dorsal);
  for (const s of [-1, 1]) {
    g.add(at(ball(0.0034, paint("#fff", 0.2), 12), s * 0.0068, 0.004, 0.0165), at(ball(0.0021, black(), 10), s * 0.0092, 0.004, 0.0175));
    g.add(at(surface((u, v) => [s * v * 0.012, -v * 0.007, -u * 0.009 - v * 0.004], 4, 4, finMat), s * 0.007, -0.006, 0.006));
  }
  tailPivot.userData.dynamic = true;
  g.userData.tail = tailPivot;
  g.userData.dynamic = true;
  return g;
}

function fishbowl() {
  const R = 0.165;
  const g = new THREE.Group();
  g.add(cylinder(0.125, 0.135, 0.022, printed(wood(...C.oak, 8), 0.45), 0.006, 56));
  const bowl = at(new THREE.Group(), 0, 0.02 + R * 0.9, 0);

  // Gravel, plants and a tiny lock gate for the fish to ring at
  const random = seeded(77);
  const pebbles = ["#f0d9ae", "#e0b983", "#ffffff", "#ff8a5c", "#cfa06d"];
  const sand = Array.from({ length: 14 }, (_, i) => {
    const y = -R * 0.95 + ((R * 0.95 - 0.093) * i) / 13;
    return [Math.sqrt(max(0, (R * 0.95) ** 2 - y * y)), y];
  });
  bowl.add(lathe([...sand, [0.09, -0.089], [0.04, -0.086], [0, -0.087]], paint("#ecd0a0", 0.95), 56));
  for (let i = 0; i < 80; i++) {
    const a = random() * PI * 2, r = Math.sqrt(random()) * 0.105;
    const stone = ball(0.005 + random() * 0.006, paint(pebbles[i % 5], 0.6), 8);
    stone.scale.y = 0.7;
    bowl.add(at(stone, cos(a) * r, -0.086, sin(a) * r));
  }
  const weed = paint("#3f9d5c", 0.6, { side: THREE.DoubleSide });
  const weeds = [];
  for (let i = 0; i < 8; i++) {
    const a = 2.2 + i * 0.5, r = 0.055 + (i % 3) * 0.016, h = 0.085 + random() * 0.075, bend = random() * 0.02;
    const blade = surface((u, v) => [(u - 0.5) * 0.013 * (1 - v * v) + sin(v * 5 + i) * 0.007 * v, v * h, bend * v], 3, 14, weed);
    const pivot = at(group(blade), cos(a) * r, -0.09, -Math.abs(sin(a)) * r);
    pivot.userData.dynamic = true;
    weeds.push(pivot);
    bowl.add(pivot);
  }
  const post = paint("#7a4a2b", 0.7);
  const gate = group(
    at(box(0.009, 0.07, 0.012, 0.002, post), -0.028, 0.03, 0), at(box(0.009, 0.07, 0.012, 0.002, post), 0.028, 0.03, 0),
    at(box(0.075, 0.009, 0.014, 0.002, post), 0, 0.066, 0),
    at(cylinder(0.004, 0.011, 0.012, paint("#ffc23d", 0.25, { metalness: 0.7 }), 0.002, 20), 0, 0.044, 0)
  );
  bowl.add(at(gate, 0.045, -0.095, -0.04, 0, -0.3));

  const swimmers = [
    fish("#ff5a1f", "#ffd9a0"), fish("#e0a12c", "#ff6a3c", true), fish("#3d7fb8", "#d9f0f5"),
  ].map((f, i) => {
    f.scale.setScalar([1.75, 1.55, 1.3][i]);
    bowl.add(f);
    return { f, r: [0.082, 0.07, 0.092][i], y: [0.012, -0.036, 0.042][i], speed: [0.55, -0.7, 0.8][i], phase: i * 2.1 };
  });

  // Water and glass
  const water = new THREE.MeshPhysicalMaterial({
    color: "#7fe3e6", roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 0.5,
  });
  water.name = "water";
  const level = 0.072;
  const pool = lathe(Array.from({ length: 25 }, (_, i) => {
    const y = -R * 0.965 + ((level + R * 0.965) * i) / 24;
    return [Math.sqrt(max(0, (R * 0.965) ** 2 - y * y)), y];
  }).concat([[0, level]]), water, 64);
  pool.castShadow = false;
  pool.renderOrder = 1;
  bowl.add(pool);

  const glass = new THREE.MeshPhysicalMaterial({
    color: "#ffffff", roughness: 0.02, transparent: true, opacity: 0.07, envMapIntensity: 1.5, depthWrite: false,
  });
  const top = 0.125;
  const shell = lathe(Array.from({ length: 33 }, (_, i) => {
    const y = -R + ((top + R) * i) / 32;
    return [Math.sqrt(max(0, R * R - y * y)), y];
  }), glass, 72);
  shell.castShadow = false;
  shell.renderOrder = 2;
  const lip = at(ring(Math.sqrt(R * R - top * top), 0.0055, new THREE.MeshPhysicalMaterial({
    color: "#e9fffb", roughness: 0.03, transparent: true, opacity: 0.5, envMapIntensity: 2,
  })), 0, top, 0, PI / 2);
  bowl.add(shell, lip);

  // Bright curved reflections, which is what makes glass look like glass
  const shine = new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.62, depthWrite: false });
  const gleam = (from, to, low, high, width) => {
    const patch = surface((u, v) => {
      const polar = low + (high - low) * v, a = from + (to - from) * u;
      const taper = 1 - width * Math.pow(Math.abs(v - 0.5) * 2, 3), mid = (from + to) / 2;
      const turn = mid + (a - mid) * taper, r = R * 1.004;
      return [r * sin(polar) * sin(turn), r * cos(polar), r * sin(polar) * cos(turn)];
    }, 8, 18, shine);
    patch.castShadow = false;
    patch.renderOrder = 3;
    bowl.add(patch);
  };
  gleam(-0.98, -0.8, 0.95, 1.75, 0.9);
  gleam(-0.68, -0.62, 0.98, 1.32, 0.9);
  gleam(0.98, 1.04, 1.5, 2.1, 0.9);

  const bubbles = Array.from({ length: 9 }, (_, i) => {
    const b = ball(0.0025 + (i % 3) * 0.0012, paint("#ffffff", 0.1), 10);
    b.userData.dynamic = true;
    b.castShadow = false;
    bowl.add(b);
    return b;
  });
  g.add(bowl);

  const hurry = { value: 1 };
  let clock = 0;
  g.userData.tick = (t, dt) => {
    clock += dt * hurry.value;
    for (const { f, r, y, speed, phase } of swimmers) {
      const a = clock * speed + phase, dir = Math.sign(speed);
      f.position.set(cos(a) * r, y + sin(clock * 0.9 + phase) * 0.012, sin(a) * r);
      f.rotation.set(0, -a + (dir > 0 ? 0 : PI), sin(clock * 2) * 0.05);
      f.userData.tail.rotation.y = sin(clock * 9 + phase) * 0.5;
    }
    weeds.forEach((w, i) => { w.rotation.z = sin(t * 0.9 + i * 0.7) * 0.09; });
    bubbles.forEach((b, i) => {
      const k = (t * 0.22 + i / 9) % 1;
      b.position.set(-0.07 + sin(k * 14 + i) * 0.006 + (i % 3) * 0.008, -0.08 + k * 0.15, 0.03 + (i % 2) * 0.012);
    });
  };
  g.userData.hover = (on) => gsap.to(hurry, { value: on ? 3.2 : 1, duration: 0.5 });
  return g;
}

/* ---------- Hackathon: a globe with a satellite ---------- */

function globe(land) {
  const R = 0.165, brass = paint(C.brass, 0.25, { metalness: 0.9 });
  const g = group(
    cylinder(0.075, 0.115, 0.03, printed(wood(...C.blackWood, 14), 0.4), 0.01, 56),
    at(lathe([[0.034, 0], [0.03, 0.006], [0.013, 0.02], [0.011, 0.045], [0.018, 0.055], [0.011, 0.065], [0.009, 0.08]], brass), 0, 0.028, 0)
  );
  const centre = at(new THREE.Group(), 0, 0.108 + R + 0.012, 0);
  const tilt = at(new THREE.Group(), 0, 0, 0, 0, 0, -0.41);
  const ball3d = ball(R, printed(earth(land), 0.4), 64);
  ball3d.userData.dynamic = true;
  ball3d.rotation.y = -1.85;
  tilt.add(ball3d, at(ring(R + 0.012, 0.0055, brass, PI), 0, 0, 0, 0, 0, -PI / 2));
  for (const s of [-1, 1]) tilt.add(at(cylinder(0.007, 0.007, 0.024, brass), 0, s * R + (s > 0 ? -0.004 : -0.02), 0));
  centre.add(tilt);

  // NEBULA-Xplorer in orbit
  const orbit = at(new THREE.Group(), 0, 0, 0, 0.42, 0, 0.2);
  const line = ring(R + 0.072, 0.0011, glow("#ff6a3c", 1));
  line.castShadow = false;
  orbit.add(at(line, 0, 0, 0, PI / 2));
  const cells = printed(draw(128, 64, (c) => {
    c.fillStyle = "#16315f";
    c.fillRect(0, 0, 128, 64);
    c.strokeStyle = "#8fb4e8";
    c.lineWidth = 2;
    for (let x = 0; x <= 128; x += 16) c.strokeRect(x, -2, 16, 34), c.strokeRect(x, 32, 16, 34);
  }), 0.3, { metalness: 0.3, side: THREE.DoubleSide });
  const gold = paint("#e6b04a", 0.3, { metalness: 0.75 });
  const craft = group(
    box(0.026, 0.026, 0.036, 0.003, gold), at(cylinder(0.012, 0.012, 0.016, black()), 0, 0, 0.018, PI / 2),
    at(cylinder(0.0014, 0.0014, 0.03, chrome()), 0, 0.012, -0.008), at(ball(0.0035, glow(C.accent, 2), 10), 0, 0.044, -0.008)
  );
  for (const s of [-1, 1]) {
    craft.add(at(sheet(0.054, 0.026, cells), s * 0.047, 0, 0), at(cylinder(0.0014, 0.0014, 0.01, chrome()), s * 0.012, 0, 0, 0, 0, (-s * PI) / 2));
  }
  const arm = group(at(craft, R + 0.072, 0, 0, 0, 0, 0.3));
  arm.userData.dynamic = true;
  orbit.add(arm);
  centre.add(orbit);
  g.add(centre);

  const speed = { value: 1 };
  g.userData.tick = (t, dt) => {
    ball3d.rotation.y += dt * 0.16 * speed.value;
    arm.rotation.y += dt * 0.5 * speed.value;
  };
  g.userData.hover = (on) => gsap.to(speed, { value: on ? 5 : 1, duration: 0.6 });
  return g;
}

/* ---------- The Agentic Office: one of its robots ---------- */

// Dot-matrix face, like on the-agentic-office.com
function robotFace(mood) {
  return draw(520, 400, (c, w, h) => {
    c.fillStyle = "#0b0c0e";
    c.fillRect(0, 0, w, h);
    const step = 13, on = (x, y) => {
      const side = Math.abs(x - w / 2);
      if (mood === "blink") { if (side > 62 && side < 128 && Math.abs(y - 172) < 8) return true; }
      else if (mood === "happy") { const e = Math.abs(side - 95); if (e < 46 && Math.abs(y - (142 + e * e * 0.028)) < 15) return true; }
      else if (Math.hypot((side - 95) / 34, Math.max(0, Math.abs(y - 165) - 36) / 34) < 1) return true;
      const smile = mood === "happy" ? 74 : 48;
      return side < smile && Math.abs(y - (300 - (side * side) / (smile * 2.6))) < 9;
    };
    for (let y = step; y < h; y += step) for (let x = step / 2; x < w; x += step) {
      c.fillStyle = on(x, y) ? "#ffdca4" : "#24262a";
      c.fillRect(x - 4.5, y - 4.5, 9, 9);
    }
  });
}

function robot() {
  const orange = paint("#e0752a", 0.34), dark = paint("#3b3a3a", 0.45), joint = paint("#191a1c", 0.4);
  const steel = paint("#c3c8cf", 0.3, { metalness: 0.7 }), warm = glow("#ffd699", 1.5);
  const g = new THREE.Group();
  const move = new THREE.Group();
  move.userData.dynamic = true;

  // Legs and feet
  for (const s of [-1, 1]) {
    const x = s * 0.031;
    const foot = deform(box(0.044, 0.024, 0.07, 0.011, orange, 0.02), (v) => { if (v.y > 0) v.z = v.z * 0.8 - 0.004; });
    move.add(
      at(foot, x, 0.012, 0.007), at(box(0.046, 0.007, 0.072, 0.003, joint, 0.03), x, 0.0035, 0.007),
      at(ball(0.014, joint, 18), x, 0.031, 0), at(limb(0.0165, 0.0195, 0.034, orange), x, 0.048, 0),
      at(ball(0.0165, joint, 18), x, 0.099, 0.003), at(cylinder(0.0115, 0.0115, 0.05, steel, 0.003, 24), x, 0.106, 0)
    );
  }
  // Body: a dark chest with a glowing core, between big orange shoulders
  const chest = deform(box(0.104, 0.1, 0.07, 0.03, dark, 0.012), (v) => {
    v.x *= 0.82 + (v.y + 0.05) * 2.4;
    if (v.z > 0) v.z += 0.006 * cos(v.x * 24);
  });
  const upper = at(new THREE.Group(), 0, 0.166, 0);
  upper.add(
    at(box(0.082, 0.036, 0.058, 0.016, joint), 0, 0.006, 0), at(chest, 0, 0.066, 0),
    at(cylinder(0.019, 0.019, 0.006, joint), 0, 0.066, 0.0365, PI / 2),
    at(ring(0.0145, 0.002, warm), 0, 0.066, 0.0432), at(cylinder(0.006, 0.006, 0.003, warm, 0.001, 20), 0, 0.066, 0.0425, PI / 2),
    at(cylinder(0.019, 0.019, 0.026, joint, 0.003), 0, 0.11, 0), at(ring(0.0205, 0.0022, steel), 0, 0.121, 0, PI / 2)
  );
  // Head: a rounded screen with ears that light up
  const head = at(new THREE.Group(), 0, 0.182, 0);
  const faces = { open: robotFace("open"), blink: robotFace("blink"), happy: robotFace("happy") };
  const screen = printed(faces.open, 0.25, { emissive: "#ffffff", emissiveMap: faces.open, emissiveIntensity: 0.95 });
  const face = surface((u, v) => {
    // A rounded rectangle, bulging out a little
    const a = u * PI * 2, k = v, p = 0.36, ca = cos(a), sa = sin(a);
    const x = Math.sign(ca) * Math.abs(ca) ** p * 0.0485 * k, y = Math.sign(sa) * Math.abs(sa) ** p * 0.0365 * k;
    return [x, y, 0.0525 + 0.0035 * (1 - k * k)];
  }, 72, 8, screen, true);
  const p3 = face.geometry.attributes.position, uv = face.geometry.attributes.uv;
  for (let i = 0; i < p3.count; i++) uv.setXY(i, p3.getX(i) / 0.1 + 0.5, p3.getY(i) / 0.077 + 0.5);
  face.castShadow = false;
  head.add(
    box(0.128, 0.104, 0.092, 0.037, orange, 0.012), at(box(0.108, 0.084, 0.02, 0.0095, joint, 0.02), 0, 0, 0.0415), face,
    at(cylinder(0.0022, 0.0022, 0.03, steel, 0.0005, 12), 0.02, 0.048, -0.008), at(ball(0.0065, warm, 18), 0.02, 0.082, -0.008)
  );
  for (const s of [-1, 1]) {
    head.add(at(cylinder(0.021, 0.021, 0.014, steel, 0.004), s * 0.06, 0, 0, 0, 0, (-s * PI) / 2), at(ring(0.0165, 0.0022, warm), s * 0.0752, 0, 0, 0, PI / 2));
  }
  upper.add(head);
  // Arms
  const arms = [-1, 1].map((s) => {
    const shoulder = at(new THREE.Group(), s * 0.068, 0.096, 0);
    const elbow = at(new THREE.Group(), 0, -0.056, 0);
    const pad = ball(0.027, orange, 28);
    pad.scale.set(0.95, 1.1, 0.98);
    elbow.add(at(ball(0.0125, joint, 16)), at(limb(0.0135, 0.0165, 0.034, orange), 0, -0.016, 0, PI), at(ball(0.0135, joint, 16), 0, -0.066, 0));
    for (const k of [-1, 0, 1]) elbow.add(at(limb(0.0045, 0.0036, 0.013, steel), k * 0.0078, -0.073, 0.002, PI, 0, k * 0.2));
    shoulder.add(pad, at(cylinder(0.0095, 0.0095, 0.05, steel, 0.002, 20), 0, -0.054, 0), elbow);
    upper.add(shoulder);
    return { s, shoulder, elbow };
  });
  move.add(upper);
  for (const part of [upper, head, ...arms.flatMap((a) => [a.shoulder, a.elbow])]) part.userData.dynamic = true;
  g.add(move);

  const party = { value: 0 };
  g.userData.tick = (t) => {
    const p = party.value, beat = t * 7;
    move.position.y = Math.abs(sin(beat)) * 0.012 * p;
    upper.rotation.set(0, sin(beat * 0.5) * 0.22 * p, sin(beat) * 0.07 * p);
    head.rotation.set(sin(t * 0.8) * 0.05, sin(t * 0.55) * 0.3 * (1 - p), sin(beat) * 0.12 * p);
    for (const { s, shoulder, elbow } of arms) {
      const wave = s > 0 ? 1 : 0; // one hand up even when nothing is happening
      const idleZ = wave ? 2.45 + sin(t * 4) * 0.06 : -0.16;
      const danceZ = s * (1.9 + sin(beat + s) * 0.6);
      shoulder.rotation.set(0, 0, idleZ * (1 - p) + danceZ * p);
      elbow.rotation.set(-0.25 * (1 - p), 0, wave ? sin(t * 4) * 0.35 * (1 - p) + 0.25 : -0.12 + sin(beat) * 0.4 * p);
    }
    screen.map = screen.emissiveMap = p > 0.5 ? faces.happy : (t % 3.7) < 0.12 ? faces.blink : faces.open;
  };
  g.userData.hover = (on) => gsap.to(party, { value: on ? 1 : 0, duration: 0.4 });
  return g;
}

export function buildProjects(land, top) {
  const objects = {
    visdeurbel: at(fishbowl(), -1.3, top, -0.56),
    hackathon: at(globe(land), 1.2, top, -0.6),
    office: at(robot(), 0.86, top, -0.32, 0, -0.12),
  };
  objects.office.scale.setScalar(1.12);
  for (const [id, object] of Object.entries(objects)) {
    object.userData.id = id;
    object.userData.dynamic = true; // stays separate from the room, so it can be shown on its own
  }
  return objects;
}
