// Mitchell on his chair. Types, follows what you point at, and turns around when clicked.
import * as THREE from "three";
import { C } from "./palette.js";
import gsap from "gsap";
import { at, ball, black, box, cylinder, deform, group, lathe, limb, paint, surface, tube, useBakedLight } from "./kit.js";
import { faceTexture } from "./textures.js";

const SEAT = 0.47;
const { PI, sin, cos, abs, min, max } = Math;

/* ---------- Head ---------- */

// Point on the egg-shaped head. theta runs from the crown to the chin, phi = 0 is the face.
function headPoint(theta, phi, out = 0) {
  const y = cos(theta), r = sin(theta);
  const narrow = y < 0 ? 1 - 0.3 * Math.pow(-y, 1.7) : 1;
  return [
    r * sin(phi) * (0.226 * narrow + out),
    y * ((y > 0 ? 0.268 : 0.285) + out),
    r * cos(phi) * (0.216 * narrow + out) + (y < 0 ? 0.022 * y * y : 0),
  ];
}

const smooth = (a, b, x) => {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function hair() {
  const spikes = 17; // around the whole head
  const jitter = [0.1, -0.05, 0.14, -0.1, 0.02, 0.12, -0.06, 0.08, -0.12, 0.05, 0.1, -0.08, 0.13, 0, -0.1, 0.09, -0.04];
  const spike = (phi) => {
    const s = ((phi + PI) / (PI * 2)) * spikes;
    const i = Math.floor(s) % spikes, f = s - Math.floor(s);
    return { tip: 1 - abs(2 * f - 1), size: 1 + jitter[i] * 2.2, wave: cos((f - 0.5) * 2 * PI) };
  };
  const lowest = (phi) => {
    const a = abs(phi), { tip, size } = spike(phi);
    // Fringe above the eyes, long locks beside the face, short at the neck
    const side = smooth(0.95, 1.2, a), back = smooth(1.5, 2.2, a);
    const base = 1.08 + side * 0.5 + back * 0.36;
    return base + tip * size * (0.37 - side * 0.1 - back * 0.06);
  };
  const rows = 46;
  const material = paint("#432516", 0.4);
  return surface((u, v) => {
    const phi = u * PI * 2 - PI, end = lowest(phi), { wave } = spike(phi);
    const j = Math.round(v * rows);
    if (j > rows - 4) {
      // Last rows fold back to the head, which gives the hair its thickness
      const k = (j - (rows - 4)) / 4;
      return headPoint(end - 0.02 * k, phi, 0.034 * (1 - k) + 0.002);
    }
    const t = j / (rows - 4);
    const theta = end * t;
    const body = 0.026 + 0.016 * sin(PI * min(1, t * 0.85));
    const groove = wave * 0.0075 * smooth(0.45, 0.95, t) + 0.0011 * sin(phi * 43 + 2 * sin(phi * 3)) * smooth(0.15, 0.6, t);
    return headPoint(theta, phi, body + groove);
  }, 408, rows, material, true);
}

function head() {
  const skin = paint("#fbd3b4", 0.5);
  const skull = surface((u, v) => headPoint(v * PI, u * PI * 2 - PI), 72, 48, skin, true);
  const open = faceTexture(false), closed = faceTexture(true);
  const material = useBakedLight(new THREE.MeshStandardMaterial({
    map: open, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2,
  }));
  const face = surface((u, v) => headPoint(0.75 + v * 2.1, (u - 0.5) * 2.7, 0.0015), 60, 50, material);
  const p = face.geometry.attributes.position, uv = face.geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.46 + 0.5, (p.getY(i) + 0.285) / 0.56);
  face.castShadow = false;

  // He sits facing a wall, so his baked face is dark. Lift it for when he turns around.
  for (const part of [skull, face]) part.userData.lift = 0.72;
  const g = group(skull, hair(), face);
  g.userData.blink = (shut) => { material.map = shut ? closed : open; };
  return g;
}

/* ---------- Chair ---------- */

function chair() {
  const base = new THREE.Group(), seat = new THREE.Group();
  const metal = paint(C.black, 0.4), leather = paint(C.taupe, 0.55);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2 + 0.3, leg = new THREE.Group();
    leg.add(tube([[0, 0.125, 0], [0, 0.115, 0.1], [0, 0.082, 0.27]], 0.0135, metal));
    leg.add(at(cylinder(0.008, 0.008, 0.04, metal), 0, 0.052, 0.268));
    for (const s of [-1, 1]) leg.add(at(cylinder(0.029, 0.029, 0.016, black(), 0.005), s * 0.014 - 0.008, 0.03, 0.272, 0, 0, -PI / 2));
    leg.rotation.y = a;
    base.add(leg);
  }
  base.add(at(cylinder(0.03, 0.034, 0.07, black()), 0, 0.1, 0), at(cylinder(0.017, 0.017, 0.24, metal), 0, 0.16, 0));

  seat.add(at(box(0.2, 0.024, 0.2, 0.008, black()), 0, SEAT - 0.075, 0));
  // Cushions, with stitched channels pressed into them
  const cushion = deform(box(0.43, 0.07, 0.41, 0.03, leather, 0.012), (v) => {
    const top = smooth(-0.01, 0.03, v.y);
    v.y += top * (0.012 * (v.x / 0.2) ** 2 - 0.007 * Math.pow(abs(cos((v.z / 0.41) * PI * 4)), 14));
  });
  seat.add(at(cushion, 0, SEAT - 0.032, 0.015));

  const back = deform(box(0.42, 0.37, 0.058, 0.026, leather, 0.011), (v) => {
    // Pressed-in seams, fading out before the outer edge
    const inside = smooth(0.18, 0.13, abs(v.y)) * smooth(0.21, 0.18, abs(v.x));
    const channel = Math.pow(abs(cos((v.y / 0.37) * PI * 4)), 14) * 0.009 * inside;
    v.z += v.z > 0 ? -channel : channel;
    v.z += 1.15 * v.x * v.x;
  });
  seat.add(at(back, 0, SEAT + 0.215, -0.222, -0.14));

  for (const s of [-1, 1]) {
    // One chrome tube runs from under the seat, past the armrest, up the backrest
    seat.add(tube([
      [s * 0.1, SEAT - 0.07, 0.05], [s * 0.215, SEAT - 0.068, 0.05], [s * 0.247, SEAT - 0.02, 0.08], [s * 0.25, SEAT + 0.12, 0.08],
      [s * 0.25, SEAT + 0.15, 0.03], [s * 0.25, SEAT + 0.15, -0.1], [s * 0.225, SEAT + 0.155, -0.165],
    ], 0.0095, metal));
    seat.add(at(box(0.042, 0.022, 0.2, 0.01, leather), s * 0.25, SEAT + 0.165, -0.035));
  }
  return { base, seat };
}

/* ---------- Body ---------- */

const UPPER = 0.185, LOWER = 0.175;

function arm(side, shirt) {
  const upper = limb(0.047, 0.04, UPPER, shirt), lower = limb(0.04, 0.033, LOWER, shirt);
  const hand = ball(0.054, shirt, 28);
  const g = group(upper, lower, hand);
  g.children.forEach((part) => { part.userData.dynamic = part.userData.noBake = true; });
  const S = new THREE.Vector3(side * 0.112, SEAT + 0.275, 0.01), H = new THREE.Vector3();
  const E = new THREE.Vector3(), dir = new THREE.Vector3(), pole = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

  // Bends the elbow so the hand ends up at the target
  g.userData.reach = (target) => {
    H.copy(target);
    dir.subVectors(H, S);
    const d = min(dir.length(), UPPER + LOWER - 0.002);
    dir.normalize();
    H.copy(S).addScaledVector(dir, d);
    const along = (UPPER * UPPER - LOWER * LOWER + d * d) / (2 * d);
    const bend = Math.sqrt(max(0, UPPER * UPPER - along * along));
    pole.set(side * 0.9, -1, -0.2).addScaledVector(dir, -pole.dot(dir)).normalize();
    E.copy(S).addScaledVector(dir, along).addScaledVector(pole, bend);
    upper.position.copy(S);
    upper.quaternion.setFromUnitVectors(UP, dir.subVectors(E, S).normalize());
    lower.position.copy(E);
    lower.quaternion.setFromUnitVectors(UP, dir.subVectors(H, E).normalize());
    hand.position.copy(H).addScaledVector(dir, 0.03);
  };
  return g;
}

export function buildMitchell() {
  const shirt = paint("#f53c0d", 0.55), trousers = paint("#3b4252", 0.55), shoes = paint("#171a1f", 0.3);
  const { base, seat } = chair();

  const torso = lathe([
    [0, 0], [0.12, 0], [0.146, 0.012], [0.153, 0.04], [0.149, 0.1], [0.138, 0.17], [0.125, 0.235],
    [0.108, 0.285], [0.082, 0.322], [0.056, 0.342], [0.05, 0.356], [0, 0.356],
  ], shirt, 56);
  torso.scale.z = 0.84;
  const hips = ball(0.15, trousers, 36);
  hips.scale.set(1, 0.62, 0.9);

  const skull = head();
  const neck = group(at(skull, 0, 0.262, 0.012));
  const upperBody = group(at(torso, 0, SEAT + 0.055, 0), at(neck, 0, SEAT + 0.375, 0));
  const legs = group(at(hips, 0, SEAT + 0.07, 0));
  for (const s of [-1, 1]) {
    legs.add(at(limb(0.074, 0.058, 0.21, trousers), s * 0.078, SEAT + 0.075, 0.03, PI / 2 + 0.06, 0, 0));
    legs.add(at(limb(0.056, 0.043, 0.25, trousers), s * 0.078, SEAT + 0.055, 0.245, PI - 0.12, 0, 0));
    const shoe = deform(ball(0.062, shoes, 28), (v) => { v.z *= 1.45; v.y = max(v.y, -0.024) * 0.85; });
    legs.add(at(shoe, s * 0.078, SEAT - 0.235, 0.3, 0.14));
  }

  const left = arm(1, shirt), right = arm(-1, shirt);
  const body = group(seat, legs, upperBody, left, right);
  body.userData.dynamic = true;
  neck.userData.dynamic = upperBody.userData.dynamic = true;
  body.rotation.y = 2.33;

  const root = group(base, body);
  root.position.set(-0.47, 0.015, 0.13);
  root.name = "mitchell";

  /* ---------- Behaviour ---------- */

  const rest = { left: new THREE.Vector3(0.09, SEAT + 0.318, 0.345), right: new THREE.Vector3(-0.09, SEAT + 0.318, 0.345) };
  const hands = { left: rest.left.clone(), right: rest.right.clone() };
  const look = { yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0 };
  const state = { typing: 1, wave: 0, turned: 0 };
  const home = body.rotation.y;
  const local = new THREE.Vector3(), work = new THREE.Vector3();
  let nextBlink = 2, busy = false;

  left.userData.reach(hands.left);
  right.userData.reach(hands.right);

  root.userData.lookAt = (worldPoint) => {
    if (!worldPoint) {
      look.targetYaw = look.targetPitch = 0;
      return;
    }
    body.worldToLocal(local.copy(worldPoint)).sub(work.set(0, SEAT + 0.63, 0));
    look.targetYaw = max(-1.35, min(1.35, Math.atan2(local.x, local.z)));
    look.targetPitch = max(-0.35, min(0.45, -Math.atan2(local.y, Math.hypot(local.x, local.z))));
  };

  // Turns to face the visitor, waves, and goes back to work.
  root.userData.greet = (cameraPosition) => {
    if (busy) return;
    busy = true;
    const facing = Math.atan2(cameraPosition.x - root.position.x, cameraPosition.z - root.position.z);
    look.targetYaw = look.targetPitch = 0;
    gsap.timeline({ onComplete: () => { busy = false; } })
      .to(state, { typing: 0, duration: 0.25 })
      .to(body.rotation, { y: facing, duration: 1.1, ease: "back.inOut(1.3)" }, 0.05)
      .to(state, { wave: 1, duration: 0.4, ease: "power2.out" }, 0.95)
      .to(state, { wave: 0, duration: 0.4, ease: "power2.inOut" }, 3)
      .to(body.rotation, { y: home, duration: 1.1, ease: "back.inOut(1.2)" }, 3.2)
      .to(state, { typing: 1, duration: 0.3 }, 4.2);
  };
  root.userData.isBusy = () => busy;

  // Turned towards `yaw` by hand instead: 0 is working, 1 is facing you and waving.
  let turn = 0, turnTo = 0;
  root.userData.turn = (amount, yaw) => {
    if (busy || (amount === 0 && turn === 0)) return;
    turn = amount;
    turnTo = yaw;
    body.rotation.y = home + (turnTo - home) * smooth(0, 1, turn);
    state.typing = 1 - smooth(0, 0.3, turn);
    look.targetYaw = look.targetPitch = 0;
  };

  root.userData.tick = (t, dt) => {
    const ease = 1 - Math.exp(-dt * 6);
    if (!busy) state.wave += ((turn > 0.85 ? 1 : 0) - state.wave) * ease;
    look.yaw += (look.targetYaw - look.yaw) * ease;
    look.pitch += (look.targetPitch - look.pitch) * ease;
    neck.rotation.set(look.pitch + sin(t * 1.3) * 0.012, look.yaw, sin(t * 0.7) * 0.012);
    upperBody.position.y = sin(t * 1.9) * 0.0025;

    // Typing comes in bursts, with short pauses to think
    const burst = smooth(-0.35, 0, sin(t * 0.9) + sin(t * 0.37) * 0.5) * state.typing;
    for (const [name, limbGroup, phase, s] of [["left", left, 0, 1], ["right", right, 1.7, -1]]) {
      const target = work.copy(rest[name]);
      target.y += max(0, sin(t * 17 + phase * 3)) * 0.016 * burst;
      target.x += sin(t * 6.1 + phase) * 0.016 * burst;
      if (name === "right" && state.wave > 0) {
        local.set(-0.27 + sin(t * 11) * 0.055, SEAT + 0.53, 0.1);
        target.lerp(local, state.wave);
      } else if (state.typing < 1) {
        local.set(s * 0.1, SEAT + 0.15, 0.2);
        target.lerp(local, 1 - state.typing);
      }
      limbGroup.userData.reach(target);
    }

    if (t > nextBlink) {
      const shut = t < nextBlink + 0.12;
      skull.userData.blink(shut);
      if (!shut) nextBlink = t + 1.5 + Math.random() * 4;
    }
  };
  return root;
}
