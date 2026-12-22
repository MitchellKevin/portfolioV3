// Soft light for the whole room, calculated once while loading.
//
// The room is photographed from many directions. A point that a direction can't see is
// in shadow from that side, and picks up some colour from whatever is in the way.
// Averaged, that gives soft contact shadows and colour bleed, stored per vertex as `gi`.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// The nearest part that moves by itself. Everything else belongs to the room.
function movingPart(object, root) {
  for (let o = object; o && o !== root; o = o.parent) if (o.userData.dynamic) return o;
  return root;
}

// Joins shapes that always move together, one mesh per material. Far fewer draw calls.
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  root.traverse((o) => {
    const owner = o.isMesh && movingPart(o, root);
    if (!owner || owner === o) return;
    const key = [owner.uuid, o.material.uuid, o.castShadow, o.renderOrder, o.userData.lift].join();
    if (!groups.has(key)) groups.set(key, { owner, meshes: [] });
    groups.get(key).meshes.push(o);
  });
  const toOwner = new THREE.Matrix4();
  for (const { owner, meshes } of groups.values()) {
    toOwner.copy(owner.matrixWorld).invert();
    const parts = meshes.map((m) => m.geometry.clone().applyMatrix4(m.matrixWorld).applyMatrix4(toOwner));
    const [first] = meshes;
    const joined = new THREE.Mesh(mergeGeometries(parts), first.material);
    Object.assign(joined, { castShadow: first.castShadow, receiveShadow: true, renderOrder: first.renderOrder });
    joined.userData.noBake = first.userData.noBake;
    joined.userData.lift = first.userData.lift;
    meshes.forEach((m) => m.removeFromParent());
    owner.add(joined);
  }
}

export function bakeLight(renderer, root, { samples = 192, size = 2048 } = {}) {
  root.updateMatrixWorld(true);
  const receivers = [], bounds = new THREE.Box3(), occluders = new THREE.Scene();
  let total = 0;

  root.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material.userData.baked) {
      o.geometry = o.geometry.clone();
      receivers.push(o);
      total += o.geometry.attributes.position.count;
    }
    if (o.userData.noBake || o.material.transparent || o.material.transmission) return;
    const stand = new THREE.Mesh(
      o.geometry,
      new THREE.MeshBasicMaterial({
        color: o.material.color,
        side: THREE.DoubleSide,
      })
    );
    stand.matrixAutoUpdate = false;
    stand.matrixWorldAutoUpdate = false;
    stand.matrix.copy(o.matrixWorld);
    stand.matrixWorld.copy(o.matrixWorld);
    occluders.add(stand);
    bounds.expandByObject(o);
  });

  // Every vertex becomes one pixel in these two textures.
  const width = Math.ceil(Math.sqrt(total));
  const positions = new Float32Array(width * width * 4);
  const normals = new Float32Array(width * width * 4);
  const v = new THREE.Vector3(), normalMatrix = new THREE.Matrix3();
  let k = 0;
  for (const { geometry, matrixWorld } of receivers) {
    const p = geometry.attributes.position, n = geometry.attributes.normal;
    normalMatrix.getNormalMatrix(matrixWorld);
    for (let i = 0; i < p.count; i++, k += 4) {
      v.fromBufferAttribute(p, i).applyMatrix4(matrixWorld).toArray(positions, k);
      v.fromBufferAttribute(n, i).applyMatrix3(normalMatrix).normalize().toArray(normals, k);
    }
  }
  const dataTexture = (data) => {
    const t = new THREE.DataTexture(data, width, width, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  };

  const view = new THREE.WebGLRenderTarget(size, size, {
    depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType),
  });
  const sum = new THREE.WebGLRenderTarget(width, width, {
    type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
  });

  const sphere = bounds.getBoundingSphere(new THREE.Sphere());
  const R = sphere.radius;
  const camera = new THREE.OrthographicCamera(-R, R, R, -R, 0, R * 2);
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    uniforms: {
      tPosition: { value: dataTexture(positions) },
      tNormal: { value: dataTexture(normals) },
      tDepth: { value: view.depthTexture },
      tColor: { value: view.texture },
      toView: { value: new THREE.Matrix4() },
      direction: { value: new THREE.Vector3() },
      sky: { value: 1 },
      weight: { value: 8 / samples },
      bias: { value: 0.004 / (R * 2) },
    },
    vertexShader: `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      precision highp float;
      uniform sampler2D tPosition, tNormal, tDepth, tColor;
      uniform mat4 toView;
      uniform vec3 direction;
      uniform float sky, weight, bias;
      out vec4 result;
      void main() {
        ivec2 pixel = ivec2(gl_FragCoord.xy);
        vec3 n = texelFetch(tNormal, pixel, 0).xyz;
        float facing = dot(n, direction);
        if (facing <= 0.0) { result = vec4(0.0); return; }
        vec3 p = texelFetch(tPosition, pixel, 0).xyz + n * 0.007 + direction * 0.003;
        vec3 q = (toView * vec4(p, 1.0)).xyz * 0.5 + 0.5;
        float blocked = step(texture(tDepth, q.xy).r, q.z - bias);
        vec3 light = mix(vec3(sky), texture(tColor, q.xy).rgb * sky * 0.5, blocked);
        result = vec4(light, sky) * facing * weight;
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene().add(quad);

  const oldTarget = renderer.getRenderTarget(), oldClear = renderer.autoClear;
  const shadows = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(sum);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();

  const d = material.uniforms.direction.value;
  for (let i = 0; i < samples; i++) {
    // Evenly spread directions, mostly from above
    const y = 1 - (1.45 * (i + 0.5)) / samples;
    const a = i * Math.PI * (3 - Math.sqrt(5)), s = Math.sqrt(1 - y * y);
    d.set(Math.cos(a) * s, y, Math.sin(a) * s);
    material.uniforms.sky.value = (0.55 + 0.45 * Math.max(0, y)) * (1 + 0.35 * d.z);

    camera.position.copy(sphere.center).addScaledVector(d, R);
    camera.up.set(0, Math.abs(y) > 0.95 ? 0 : 1, Math.abs(y) > 0.95 ? 1 : 0);
    camera.lookAt(sphere.center);
    camera.updateMatrixWorld();
    material.uniforms.toView.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);

    renderer.autoClear = true;
    renderer.setRenderTarget(view);
    renderer.render(occluders, camera);
    renderer.autoClear = false;
    renderer.setRenderTarget(sum);
    renderer.render(quadScene, camera);
  }

  const raw = new Uint16Array(width * width * 4);
  renderer.readRenderTargetPixels(sum, 0, 0, width, width, raw);
  renderer.autoClear = oldClear;
  renderer.shadowMap.enabled = shadows;
  renderer.setRenderTarget(oldTarget);

  const read = THREE.DataUtils.fromHalfFloat;
  k = 0;
  for (const { geometry, userData: { lift = 0 } } of receivers) {
    const count = geometry.attributes.position.count;
    const gi = new Float32Array(count * 3);
    for (let i = 0; i < count; i++, k += 4) {
      const all = Math.max(read(raw[k + 3]), 0.001);
      for (let c = 0; c < 3; c++) gi[i * 3 + c] = (read(raw[k + c]) / all) * (1 - lift) + lift;
    }
    geometry.setAttribute("gi", new THREE.BufferAttribute(gi, 3));
  }

  occluders.children.forEach((o) => o.material.dispose());
  [view, sum, material, quad.geometry].forEach((o) => o.dispose());
  return total;
}
