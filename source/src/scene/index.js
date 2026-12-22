// Puts the room together, lights it, frames it on the page and handles the pointer.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { bakeLight, mergeStatic } from "./bake.js";
import { buildDesk, TOP } from "./desk.js";
import { buildMitchell } from "./mitchell.js";
import { buildProjects } from "./projects.js";
import { buildRoom, ROOM } from "./room.js";
import { draw, photo } from "./textures.js";
import { darkness } from "./time.js";

const FOV = 17;

// What has to stay in view
const VIEW = new THREE.Box3(new THREE.Vector3(-2.38, -0.13, -1), new THREE.Vector3(2.38, 2.17, 0.83));

function dropShadow() {
  const map = draw(512, 256, (c) => {
    c.filter = "blur(26px)";
    c.fillStyle = "rgba(74,58,44,.5)";
    c.fillRect(58, 62, 396, 132);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(5.7, 3.1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, -0.135, 0.02);
  return m;
}

const mix = (a, b, k) => a + (b - a) * k;
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// One canvas covers the window and draws up to three things, depending on the scroll position:
//   the room in `hero`, with the camera diving into the computer while `dive` scrolls by
//   each project object by itself, inside its own element from `stages`
//   the way back out of the computer while `out` scrolls by, ending in `frame`
export async function createScene({ canvas, hero, stage, dive, out, frame, stages, onHover, onSelect, still }) {
  const [land, sketch, studio, ibm, amazon] = await Promise.all([
    fetch("/data/land.json").then((r) => r.json()),
    ...["sketch", "misc-studio", "cert-ibm", "cert-amazon"].map((name) => photo(`/images/${name}.webp`)),
    document.fonts.load("900 40px Archivo"),
  ]);

  const small = window.matchMedia("(max-width: 700px)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.66;
  pmrem.dispose();

  const world = new THREE.Group();
  const room = buildRoom({ sketch, studio, ibm, amazon });
  const desk = buildDesk();
  const mitchell = buildMitchell();
  const projects = buildProjects(land, TOP);
  world.add(room, desk, mitchell, ...Object.values(projects));
  scene.add(world, dropShadow());

  // Remember where the objects are before their still parts are merged into the room
  world.updateMatrixWorld(true);
  const targets = {};
  for (const [id, object] of Object.entries({ ...projects, mitchell, studio: room.getObjectByName("studio") })) {
    const bounds = new THREE.Box3().setFromObject(object);
    targets[id] = { object, bounds, centre: bounds.getCenter(new THREE.Vector3()) };
  }
  const screen = world.getObjectByName("screen");
  const ticking = [room, desk, mitchell, ...Object.values(projects)];
  ticking.forEach((o) => o.userData.tick?.(0.001, 0));

  mergeStatic(world);
  // Every project gets its own layer, so the camera can look at just that one
  const ids = Object.keys(projects);
  ids.forEach((id, i) => projects[id].traverse((o) => o.layers.enable(i + 1)));
  bakeLight(renderer, world, { samples: small ? 96 : 224, size: small ? 1024 : 2048 });

  /* ---------- Lights ---------- */

  const sun = new THREE.DirectionalLight("#fff6ea", 2.1);
  sun.position.set(-2.6, 4.2, 3.6);
  sun.target.position.set(0, 0.7, -0.3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 2.2, bottom: -2, near: 1, far: 10 });
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  const fill = new THREE.DirectionalLight("#cfe6ff", 0.55);
  fill.position.set(4, 2, 3);
  const lampLight = new THREE.PointLight("#ffc27a", 0.42, 1.3, 1.8);
  lampLight.position.set(-0.76, TOP + 0.48, -0.62);
  const screenLight = new THREE.PointLight("#f2f0ec", 0.22, 1, 1.8);
  screenLight.position.set(0.17, TOP + 0.38, -0.28);
  // Only used when an object is shown by itself on a dark page: draws a bright edge around it
  const rim = new THREE.DirectionalLight("#dfeaff", 0);
  scene.add(sun, sun.target, fill, lampLight, screenLight, rim, rim.target);
  for (const light of [sun, fill, rim]) light.layers.enableAll();

  // At night the room is lit by its lamps. An object shown by itself always gets daylight.
  function lightFor(dark) {
    sun.intensity = mix(2.1, 1.05, dark);
    fill.intensity = mix(0.55, 0.3, dark);
    scene.environmentIntensity = mix(0.66, 0.4, dark);
    lampLight.intensity = mix(0.42, 1.5, dark);
    screenLight.intensity = mix(0.22, 0.6, dark);
  }

  /* ---------- The room, framed on the page ---------- */

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.3, 60);
  const lens = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)); // height in view at 1 metre
  const focus = new THREE.Vector3(0, 0.95, -0.3), aim = new THREE.Vector3(), corner = new THREE.Vector3();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let distance = 10, width = 1, height = 1, offset = { x: 0, y: 0 };

  function placeCamera(target, yaw, pitch, d) {
    camera.position.set(
      target.x + Math.sin(yaw) * Math.cos(pitch) * d,
      target.y + Math.sin(pitch) * d,
      target.z + Math.cos(yaw) * Math.cos(pitch) * d
    );
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  function extent() {
    const e = { x0: 9, x1: -9, y0: 9, y1: -9 };
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? VIEW.max.x : VIEW.min.x, i & 2 ? VIEW.max.y : VIEW.min.y, i & 4 ? VIEW.max.z : VIEW.min.z);
      // The front corners only exist at floor level
      if (i & 2 && i & 4) continue;
      corner.project(camera);
      e.x0 = Math.min(e.x0, corner.x); e.x1 = Math.max(e.x1, corner.x);
      e.y0 = Math.min(e.y0, corner.y); e.y1 = Math.max(e.y1, corner.y);
    }
    return e;
  }

  const YAW = 0.15, PITCH = 0.17;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const box = stage.getBoundingClientRect(), own = hero.getBoundingClientRect();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    let e;
    for (let i = 0; i < 6; i++) {
      placeCamera(focus, YAW, PITCH, distance);
      e = extent();
      distance *= Math.max(((e.x1 - e.x0) / 2) * width / box.width, ((e.y1 - e.y0) / 2) * height / box.height);
    }
    placeCamera(focus, YAW, PITCH, distance);
    e = extent();
    // Shift the picture so the room sits in the middle of the free space on the page
    offset.x = (((e.x0 + e.x1) / 2 + 1) / 2) * width - (box.left - own.left + box.width / 2);
    offset.y = ((1 - (e.y0 + e.y1) / 2) / 2) * height - (box.top - own.top + box.height / 2);
  }

  /* ---------- Diving into the computer ---------- */

  // The middle of the glass, and the direction it faces
  screen.geometry.computeBoundingBox();
  const glass = screen.geometry.boundingBox.getSize(new THREE.Vector3());
  const glassCentre = screen.getWorldPosition(new THREE.Vector3());
  const facing = screen.getWorldDirection(new THREE.Vector3());
  const glassYaw = Math.atan2(facing.x, facing.z), glassPitch = Math.asin(facing.y);
  // How close to be for the glass to fill the view completely
  const closeUp = (aspect) => (0.95 * Math.min(glass.y, glass.x / aspect)) / lens;

  // 0 at the start of a tall element, 1 when its sticky part reaches the end
  function progress(element) {
    const travel = element.offsetHeight - element.firstElementChild.offsetHeight;
    return travel > 4 ? clamp(-element.getBoundingClientRect().top / travel) : null;
  }

  function drawRoom(p) {
    const near = closeUp(width / height), top = hero.getBoundingClientRect().top;
    const d = Math.exp(mix(Math.log(distance), Math.log(near), smooth(0.02, 0.9, p)));
    const k = (distance - d) / (distance - near); // moves in a straight line
    aim.lerpVectors(focus, glassCentre, k);
    const free = 1 - k;
    camera.aspect = width / height;
    camera.setViewOffset(width, height, offset.x * free, (offset.y - top) * free, width, height);
    placeCamera(aim, mix(YAW + pointer.sx * 0.1, glassYaw, k), mix(PITCH - pointer.sy * 0.035, glassPitch, k), d);
    renderer.setViewport(0, 0, width, height);
    renderer.setScissor(0, 0, width, height);
    renderer.render(scene, camera);
  }

  // The view starts as the whole window and shrinks into `frame`, like a photo.
  // On a phone the text comes below the photo, so there it has to be ready sooner.
  const isPhone = window.matchMedia("(max-width: 700px)");
  const portrait = new THREE.Vector3(-0.47, 0.93, 0.13);
  function drawFrame(q) {
    const from = out.firstElementChild.getBoundingClientRect(), to = frame.getBoundingClientRect();
    const k = isPhone.matches ? smooth(0.05, 0.3, q) : smooth(0.12, 0.72, q);
    const x = mix(0, to.left, k), y = mix(from.top, to.top, k), w = mix(width, to.width, k), h = mix(from.height, to.height, k);
    const aspect = w / h, near = closeUp(aspect), far = Math.max(1.5, 1.2 / aspect) / lens;
    const d = Math.exp(mix(Math.log(near), Math.log(far), smooth(0.04, isPhone.matches ? 0.5 : 0.8, q)));
    const m = (d - near) / (far - near);
    aim.lerpVectors(glassCentre, portrait, m);
    camera.clearViewOffset();
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    placeCamera(aim, mix(glassYaw, 0.1 + pointer.sx * 0.08, m), mix(glassPitch, 0.1 - pointer.sy * 0.03, m), d);
    renderer.setViewport(x, height - y - h, w, h);
    renderer.setScissor(x, height - y - h, w, h);
    renderer.render(scene, camera);
  }

  /* ---------- One object by itself ---------- */

  const solo = new THREE.PerspectiveCamera(20, 1, 0.1, 20);
  const soloLens = 2 * Math.tan(THREE.MathUtils.degToRad(10));
  const views = stages.map((element) => {
    const { bounds, centre } = targets[element.dataset.object];
    const size = bounds.getSize(new THREE.Vector3());
    return { element, id: element.dataset.object, centre, size: Math.max(size.y, Math.hypot(size.x, size.z) * 0.92), layer: ids.indexOf(element.dataset.object) + 1 };
  });

  function drawObject({ centre, size, layer }, box) {
    const passed = (height / 2 - (box.top + box.height / 2)) / height; // -1 below, 0 centred, 1 above
    const yaw = 0.25 + passed * 1.1 + pointer.sx * 0.25, pitch = 0.16 - pointer.sy * 0.08;
    const d = (size * 1.22 * Math.max(1, box.height / box.width)) / soloLens;
    solo.aspect = box.width / box.height;
    solo.layers.set(layer);
    solo.updateProjectionMatrix();
    solo.position.set(centre.x + Math.sin(yaw) * Math.cos(pitch) * d, centre.y + Math.sin(pitch) * d, centre.z + Math.cos(yaw) * Math.cos(pitch) * d);
    solo.lookAt(centre);
    rim.position.set(centre.x - Math.cos(yaw) * 1.4 - Math.sin(yaw), centre.y + 1.1, centre.z + Math.sin(yaw) * 1.4 - Math.cos(yaw));
    rim.target.position.copy(centre);
    rim.intensity = 3.2;
    renderer.setViewport(box.left, height - box.bottom, box.width, box.height);
    renderer.setScissor(box.left, height - box.bottom, box.width, box.height);
    renderer.render(scene, solo);
    rim.intensity = 0;
  }

  /* ---------- Pointer ---------- */

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), hit = new THREE.Vector3();
  let hovered = null, atDesk = true;

  function pick(event) {
    if (!atDesk || event.target.closest?.("a, button")) return null;
    mouse.set((event.clientX / width) * 2 - 1, 1 - (event.clientY / height) * 2);
    ray.setFromCamera(mouse, camera);
    let best = null, nearest = Infinity;
    for (const [id, target] of Object.entries(targets)) {
      if (!ray.ray.intersectBox(target.bounds, hit)) continue;
      const d = hit.distanceTo(camera.position);
      if (d < nearest) [best, nearest] = [id, d];
    }
    return best;
  }

  function hover(id) {
    if (id === hovered) return;
    if (hovered) targets[hovered].object.userData.hover?.(false);
    hovered = id;
    if (id) targets[id].object.userData.hover?.(true);
    hero.style.cursor = id ? "pointer" : "";
    if (!mitchell.userData.isBusy()) mitchell.userData.lookAt(id && id !== "mitchell" ? targets[id].centre : null);
    onHover?.(id);
  }

  const select = (id) => {
    if (id === "mitchell") mitchell.userData.greet(camera.position);
    else if (id) onSelect?.(id);
  };
  window.addEventListener("pointermove", (e) => {
    pointer.x = (e.clientX / width) * 2 - 1;
    pointer.y = 1 - (e.clientY / height) * 2;
  });
  hero.addEventListener("pointermove", (e) => hover(pick(e)));
  hero.addEventListener("pointerleave", () => hover(null));
  hero.addEventListener("click", (e) => select(pick(e)));
  for (const { element, id } of views) {
    const move = targets[id].object.userData.hover;
    element.addEventListener("pointerenter", () => move(true));
    element.addEventListener("pointerleave", () => move(false));
  }

  /* ---------- Loop ---------- */

  const anchor = new THREE.Vector3();
  // Where in the hero the top of an object is, for the HTML labels
  function labelPosition(id) {
    const { bounds, centre } = targets[id];
    anchor.set(centre.x, bounds.max.y + 0.03, centre.z).project(camera);
    return { x: ((anchor.x + 1) / 2) * width, y: ((1 - anchor.y) / 2) * height - hero.getBoundingClientRect().top };
  }

  const listeners = new Set();
  const clock = new THREE.Timer();
  const inRoom = [room, desk, mitchell];
  let time = 0, blank = false;

  function render(now) {
    clock.update(now);
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;
    if (!still) {
      const ease = 1 - Math.exp(-dt * 3.5);
      pointer.sx += (pointer.x - pointer.sx) * ease;
      pointer.sy += (pointer.y - pointer.sy) * ease;
    }

    // What is in view? The dark covers hide the room at the ends of both camera moves.
    const p = progress(dive) ?? 0, q = progress(out) ?? 1;
    const outBox = out.firstElementChild.getBoundingClientRect();
    const showRoom = hero.getBoundingClientRect().bottom > 0 && p < 0.97;
    const showFrame = !showRoom && outBox.top < height && outBox.bottom > 0 && q > 0;
    const shown = views.map((view) => [view, view.element.getBoundingClientRect()]).filter(([, box]) => box.top < height && box.bottom > 0 && box.width);
    if (atDesk !== (showRoom && p < 0.04)) {
      atDesk = !atDesk;
      if (!atDesk) hover(null);
    }

    if (!showRoom && !showFrame && !shown.length && blank) return;
    blank = !showRoom && !showFrame && !shown.length;

    if (showRoom || showFrame) {
      mitchell.userData.turn(showFrame ? clamp((q - (isPhone.matches ? 0.1 : 0.3)) / 0.45) : 0, 0.1);
      inRoom.forEach((o) => o.userData.tick?.(time, still ? 1 : dt));
    }
    for (const id of ids) if (showRoom || showFrame || shown.some(([view]) => view.id === id)) projects[id].userData.tick(time, dt);

    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    lightFor(darkness());
    if (showRoom) drawRoom(p);
    if (showFrame) drawFrame(q);
    lightFor(0);
    for (const [view, box] of shown) drawObject(view, box);
    if (showRoom) listeners.forEach((fn) => fn());
  }

  renderer.autoClear = false;
  const redraw = () => render(performance.now());
  const observer = new ResizeObserver(() => { resize(); blank = false; if (still) redraw(); });
  [stage, canvas].forEach((element) => observer.observe(element));
  resize();
  if (still) {
    time = 6;
    redraw();
    window.addEventListener("scroll", redraw, { passive: true });
  } else {
    renderer.setAnimationLoop(render);
  }

  return { labelPosition, hover, select, onFrame: (fn) => listeners.add(fn), renderer, camera, scene };
}
