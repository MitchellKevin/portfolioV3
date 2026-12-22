// Small building blocks every object in the scene is made from.
import * as THREE from "three";
import { C } from "./palette.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

/* ---------- Materials ---------- */

// Multiplies the soft ambient light by the shading that bake.js stores per vertex.
export function useBakedLight(material) {
  material.userData.baked = true;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 gi;\nvarying vec3 vGi;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGi = gi;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGi;")
      .replace(
        "#include <aomap_fragment>",
        `float open = clamp(dot(vGi, vec3(0.333)), 0.0, 1.0);
         reflectedLight.indirectDiffuse *= vGi;
         reflectedLight.indirectSpecular *= open;
         reflectedLight.directDiffuse *= mix(0.55, 1.0, open);`
      );
  };
  return material;
}

const cache = new Map();

// Same colour and options always return the same material, so objects can be merged later.
export function paint(color, roughness = 0.6, options = {}) {
  const key = JSON.stringify([color, roughness, options]);
  if (!cache.has(key)) {
    cache.set(key, useBakedLight(new THREE.MeshStandardMaterial({ color, roughness, ...options })));
  }
  return cache.get(key);
}

export function printed(map, roughness = 0.7, options = {}) {
  return useBakedLight(new THREE.MeshStandardMaterial({ map, roughness, ...options }));
}

export const chrome = () => paint("#d9dcdc", 0.22, { metalness: 1 });
export const black = () => paint(C.black, 0.5);
export const glow = (color, strength = 1) =>
  paint(color, 0.5, { emissive: color, emissiveIntensity: strength });

/* ---------- Placement ---------- */

export function at(object, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  object.position.set(x, y, z);
  object.rotation.set(rx, ry, rz);
  return object;
}

export function group(...children) {
  const g = new THREE.Group();
  g.add(...children);
  return g;
}

function mesh(geometry, material) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/* ---------- Shapes ---------- */

// Grid lines along one side of a rounded box: dense in the corners, evenly spaced between.
function gridLines(half, radius, step) {
  const inner = half - radius;
  const bends = radius < 0.006 ? 1 : radius < 0.014 ? 2 : 3;
  const corner = Array.from({ length: bends }, (_, i) => radius * Math.tan(((i + 1) / bends) * (Math.PI / 4)));
  const count = Math.max(1, Math.round((inner * 2) / step));
  const lines = corner.map((c) => -inner - c).reverse();
  for (let i = 0; i <= count; i++) lines.push(-inner + (inner * 2 * i) / count);
  return lines.concat(corner.map((c) => inner + c));
}

// Box with rounded edges and enough points on its faces to hold baked shading.
export function box(w, h, d, radius, material, step = 0.06) {
  const half = [w / 2, h / 2, d / 2];
  const r = Math.min(radius, half[0] * 0.98, half[1] * 0.98, half[2] * 0.98);
  const lines = half.map((s) => gridLines(s, r, step));
  const position = [], normal = [], uv = [], index = [];
  const p = [0, 0, 0], n = [0, 0, 0];

  for (const [axis, u, v] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) {
    for (const side of [-1, 1]) {
      const start = position.length / 3;
      for (const b of lines[v]) {
        for (const a of lines[u]) {
          p[axis] = side * half[axis];
          p[u] = a;
          p[v] = b;
          let length = 0;
          for (let i = 0; i < 3; i++) {
            const limit = half[i] - r;
            const inside = Math.max(-limit, Math.min(limit, p[i]));
            n[i] = p[i] - inside;
            p[i] = inside;
            length += n[i] * n[i];
          }
          length = Math.sqrt(length);
          for (let i = 0; i < 3; i++) n[i] /= length;
          position.push(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r);
          normal.push(...n);
          // Texture coordinates are in metres, so wood grain has the same scale everywhere.
          if (axis === 2) uv.push(a, b);
          else uv.push(b, a);
        }
      }
      const cols = lines[u].length, rows = lines[v].length;
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const a = start + j * cols + i, b = a + 1, c = a + cols, e = c + 1;
          if (side > 0) index.push(a, b, e, a, e, c);
          else index.push(a, e, b, a, c, e);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return mesh(g, material);
}

// Spins a list of [radius, height] points around the y axis.
export function lathe(points, material, segments = 48) {
  const path = points.map(([x, y]) => new THREE.Vector2(Math.max(x, 0), y));
  return mesh(new THREE.LatheGeometry(path, segments), material);
}

// Cylinder or cone with softened edges. Its origin is the centre of the bottom.
export function cylinder(top, bottom, height, material, bevel = 0.006, segments = 40) {
  const b = Math.min(bevel, height / 2.1, Math.max(top, 0.002), Math.max(bottom, 0.002));
  const points = [];
  for (let i = 0; i <= 3; i++) points.push([((bottom - b) * i) / 3, 0]);
  for (let i = 1; i <= 3; i++) {
    const a = (i / 3) * (Math.PI / 2);
    points.push([bottom - b + Math.sin(a) * b, b - Math.cos(a) * b]);
  }
  const rings = Math.max(1, Math.min(12, Math.round(height / 0.05)));
  for (let i = 1; i <= rings; i++) {
    const t = i / rings;
    points.push([bottom + (top - bottom) * t, b + (height - 2 * b) * t]);
  }
  for (let i = 1; i <= 3; i++) {
    const a = (i / 3) * (Math.PI / 2);
    points.push([top - b + Math.cos(a) * b, height - b + Math.sin(a) * b]);
  }
  for (let i = 2; i >= 0; i--) points.push([((top - b) * i) / 3, height]);
  return lathe(points, material, segments);
}

export function ball(radius, material, detail = 32) {
  return mesh(new THREE.SphereGeometry(radius, detail, Math.round(detail * 0.7)), material);
}

export function tube(points, radius, material, closed = false, segments = points.length * 10) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed);
  return mesh(new THREE.TubeGeometry(curve, segments, radius, 12, closed), material);
}

export function ring(radius, thickness, material, arc = Math.PI * 2) {
  return mesh(new THREE.TorusGeometry(radius, thickness, 14, 72, arc), material);
}

// Tapered limb with round ends that runs up from its origin.
export function limb(start, end, length, material) {
  const points = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    points.push([Math.sin(a) * start, -Math.cos(a) * start]);
  }
  for (let i = 1; i < 6; i++) points.push([start + (end - start) * (i / 6), (length * i) / 6]);
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    points.push([Math.cos(a) * end, length + Math.sin(a) * end]);
  }
  return lathe(points, material, 28);
}

// Flat picture facing +z, with the texture filling it exactly.
export function sheet(w, h, material, curl = 0) {
  const g = new THREE.PlaneGeometry(w, h, 10, 10);
  if (curl) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const low = Math.max(0, 0.5 - p.getY(i) / h);
      p.setZ(i, curl * low * low);
    }
    g.computeVertexNormals();
  }
  return mesh(g, material);
}

// Pushes every point of a mesh through `move(position)` and recalculates its normals.
export function deform(target, move) {
  let g = target.geometry;
  g.deleteAttribute("normal");
  g.deleteAttribute("uv");
  g = mergeVertices(g, 1e-5);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    move(v.fromBufferAttribute(p, i));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(p.count * 2), 2));
  target.geometry = g;
  return target;
}

// Surface from a function (u, v) -> [x, y, z], used for leaves, hair and fins.
export function surface(fn, cols, rows, material, wrap = false) {
  const position = [], uv = [], index = [];
  const stride = wrap ? cols : cols + 1;
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i < stride; i++) {
      position.push(...fn(i / cols, j / rows));
      uv.push(i / cols, j / rows);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * stride + i, b = j * stride + ((i + 1) % stride);
      index.push(a, a + stride, b, b, a + stride, b + stride);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return mesh(g, material);
}

// Repeatable "random" numbers, so the room looks the same on every visit.
export function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}
