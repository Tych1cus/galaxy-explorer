import * as THREE from 'three';
import { planetShader, cloudShader, atmosphereShader, ringShader, sunShader, skyShader } from './shaders.js';

// 1 world unit = 1 km in the HUD.
export const SUN = { name: 'Lumen', radius: 8000 };
export const SYSTEM_EDGE = 270000;

export const PLANETS = [
  {
    id: 'ember', name: 'Ember', kind: 'Lava world', type: 2, radius: 1200, orbit: 30000, angle: 0.9, y: 600,
    freq: 2.4, sea: -0.34, caps: 0, spin: 0.004,
    colors: [[0.35, 0.05, 0.0], [0.6, 0.15, 0.02], [0.12, 0.08, 0.07], [0.16, 0.11, 0.09], [0.22, 0.17, 0.14], [0.35, 0.3, 0.28]],
    glow: [1.0, 0.3, 0.04],
    atmo: { color: [0.85, 0.45, 0.25], sunset: [0.8, 0.15, 0.05], thick: 0.11, density: 1.2 },
    clouds: null,
    text: 'The closest world to Lumen. Rivers of molten rock glow through a crust of black basalt, and its smoky orange sky never fully cools, even on the night side.',
  },
  {
    id: 'sabulon', name: 'Sabulon', kind: 'Desert world', type: 0, radius: 1800, orbit: 48000, angle: 2.6, y: -900,
    freq: 1.8, sea: -9, caps: 0.9, spin: 0.003,
    colors: [[0, 0, 0], [0, 0, 0], [0.55, 0.3, 0.15], [0.72, 0.45, 0.24], [0.6, 0.36, 0.2], [0.9, 0.78, 0.6]],
    glow: [0, 0, 0],
    atmo: { color: [0.95, 0.7, 0.45], sunset: [0.35, 0.55, 1.0], thick: 0.08, density: 1.0 },
    clouds: { cover: 0.42, freq: 2.0, color: [0.95, 0.85, 0.7], height: 0.03 },
    text: 'Endless dunes and wind-carved canyons. Fine dust hangs in the air, painting the day sky butterscotch. Strangely, its sunsets are blue.',
  },
  {
    id: 'verdana', name: 'Verdana', kind: 'Living world', type: 0, radius: 2600, orbit: 66000, angle: 4.4, y: 300,
    freq: 1.5, sea: 0.0, caps: 0.8, spin: 0.002,
    colors: [[0.02, 0.07, 0.22], [0.04, 0.28, 0.45], [0.75, 0.7, 0.5], [0.17, 0.4, 0.14], [0.33, 0.29, 0.2], [0.95, 0.95, 0.97]],
    glow: [0, 0, 0],
    atmo: { color: [0.35, 0.6, 1.0], sunset: [1.0, 0.45, 0.2], thick: 0.12, density: 2.2 },
    clouds: { cover: 0.12, freq: 2.6, color: [1, 1, 1], height: 0.028 },
    text: 'Blue oceans, green continents and swirling white clouds. Verdana is calm and full of life: a good place to begin a long journey.',
  },
  {
    id: 'maren', name: 'Maren', kind: 'Ocean world', type: 0, radius: 3000, orbit: 84000, angle: 0.2, y: -400,
    freq: 1.3, sea: 0.28, caps: 0.86, spin: 0.0025,
    colors: [[0.01, 0.04, 0.18], [0.03, 0.24, 0.4], [0.8, 0.76, 0.6], [0.2, 0.48, 0.25], [0.3, 0.4, 0.22], [0.9, 0.92, 0.95]],
    glow: [0, 0, 0],
    atmo: { color: [0.3, 0.62, 1.0], sunset: [1.0, 0.55, 0.35], thick: 0.14, density: 2.0 },
    clouds: { cover: -0.02, freq: 3.2, color: [1, 1, 1], height: 0.03 },
    text: 'A world almost entirely covered by a deep ocean, dotted with tiny islands. Great storm systems drift across it for months at a time.',
  },
  {
    id: 'aurelia', name: 'Aurelia', kind: 'Ringed gas giant', type: 1, radius: 9000, orbit: 150000, angle: 3.3, y: 2500,
    freq: 3.0, sea: 0, caps: 0, spin: 0.006,
    colors: [[0.86, 0.72, 0.52], [0.68, 0.44, 0.28], [0.96, 0.9, 0.78], [0.5, 0.33, 0.24], [0.8, 0.32, 0.18], [0, 0, 0]],
    glow: [0, 0, 0],
    atmo: { color: [0.95, 0.82, 0.62], sunset: [0.9, 0.4, 0.2], thick: 0.06, density: 1.8 },
    clouds: null,
    rings: { inner: 1.4, outer: 2.45, colA: [0.75, 0.66, 0.55], colB: [0.95, 0.9, 0.82], tilt: 0.42 },
    text: 'A giant of hydrogen and helium wrapped in golden bands, with a great crimson storm larger than Verdana. Its icy rings stretch over twenty thousand kilometres.',
  },
  {
    id: 'glacia', name: 'Glacia', kind: 'Ice world', type: 0, radius: 2200, orbit: 205000, angle: 5.5, y: -3000,
    freq: 1.7, sea: 0.05, caps: 0, spin: 0.0015,
    colors: [[0.45, 0.62, 0.75], [0.7, 0.85, 0.92], [0.85, 0.9, 0.95], [0.75, 0.82, 0.9], [0.55, 0.6, 0.7], [1, 1, 1]],
    glow: [0, 0, 0],
    atmo: { color: [0.55, 0.85, 0.95], sunset: [0.75, 0.5, 0.95], thick: 0.09, density: 1.7 },
    clouds: { cover: 0.3, freq: 2.2, color: [0.92, 0.97, 1.0], height: 0.025 },
    text: 'The outermost world of the Lumen system. Frozen seas crack into pale blue plates under a thin, glittering sky. Lumen is just a bright star from here.',
  },
];

const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const col = (a) => new THREE.Color(a[0], a[1], a[2]);

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export { seededRandom };

function shaderMat(def, uniforms, opts = {}) {
  return new THREE.ShaderMaterial({ vertexShader: def.vertexShader, fragmentShader: def.fragmentShader, uniforms, ...opts });
}

const premultiplied = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
};

export function createPlanet(def, index) {
  const group = new THREE.Group();
  group.position.set(Math.cos(def.angle) * def.orbit, def.y, Math.sin(def.angle) * def.orbit);
  group.rotation.z = 0.15 * Math.sin(index * 1.7);

  const R = def.radius;
  const seed = new THREE.Vector3(index * 17.3 + 3.1, index * 7.7 + 1.9, index * 3.3 + 5.2);

  const surface = new THREE.Mesh(
    new THREE.SphereGeometry(R, 192, 128),
    shaderMat(planetShader, {
      uSunDir: { value: new THREE.Vector3(1, 0, 0) },
      uCam: { value: new THREE.Vector3() },
      uR: { value: R },
      uType: { value: def.type },
      uSeed: { value: seed },
      uFreq: { value: def.freq },
      uSea: { value: def.sea },
      uCaps: { value: def.caps },
      uC0: { value: col(def.colors[0]) }, uC1: { value: col(def.colors[1]) }, uC2: { value: col(def.colors[2]) },
      uC3: { value: col(def.colors[3]) }, uC4: { value: col(def.colors[4]) }, uC5: { value: col(def.colors[5]) },
      uGlow: { value: col(def.glow) },
      uTime: { value: 0 },
    })
  );
  surface.renderOrder = 0;
  group.add(surface);

  let clouds = null;
  if (def.clouds) {
    clouds = new THREE.Mesh(
      new THREE.SphereGeometry(R * (1 + def.clouds.height), 160, 112),
      shaderMat(cloudShader, {
        uSunDir: { value: new THREE.Vector3(1, 0, 0) },
        uCam: { value: new THREE.Vector3() },
        uColor: { value: col(def.clouds.color) },
        uSeed: { value: seed.clone().multiplyScalar(1.37) },
        uCover: { value: def.clouds.cover },
        uFreq: { value: def.clouds.freq },
        uR: { value: R },
      }, { ...premultiplied, side: THREE.DoubleSide })
    );
    clouds.renderOrder = 1;
    group.add(clouds);
  }

  const Ra = R * (1 + def.atmo.thick);
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(Ra, 128, 96),
    shaderMat(atmosphereShader, {
      uSunDir: { value: new THREE.Vector3(1, 0, 0) },
      uCam: { value: new THREE.Vector3() },
      uColor: { value: col(def.atmo.color) },
      uSunset: { value: col(def.atmo.sunset) },
      uRp: { value: R },
      uRa: { value: Ra },
      uDensity: { value: def.atmo.density },
    }, { ...premultiplied, side: THREE.FrontSide })
  );
  atmosphere.renderOrder = 2;
  group.add(atmosphere);

  let rings = null;
  if (def.rings) {
    rings = new THREE.Mesh(
      new THREE.RingGeometry(R * def.rings.inner, R * def.rings.outer, 256, 4),
      shaderMat(ringShader, {
        uSunDir: { value: new THREE.Vector3(1, 0, 0) },
        uInner: { value: R * def.rings.inner },
        uOuter: { value: R * def.rings.outer },
        uRp: { value: R },
        uColA: { value: col(def.rings.colA) },
        uColB: { value: col(def.rings.colB) },
      }, { ...premultiplied, side: THREE.DoubleSide })
    );
    rings.rotation.x = -Math.PI / 2 + def.rings.tilt;
    rings.renderOrder = 1;
    group.add(rings);
  }

  return {
    def, group, surface, clouds, atmosphere, rings,
    radius: R, atmoRadius: Ra, atmoThick: Ra - R,
    position: group.position,
  };
}

const _tmp = new THREE.Vector3();
const _sun = new THREE.Vector3(0, 0, 0);

// Called every frame: hands each shader the camera and sun in its own local space.
export function updatePlanet(p, camera, time, dt) {
  p.surface.rotation.y += p.def.spin * dt;
  if (p.clouds) p.clouds.rotation.y += p.def.spin * 1.35 * dt;
  p.group.updateMatrixWorld();

  const setLocal = (mesh) => {
    const u = mesh.material.uniforms;
    if (u.uCam) u.uCam.value.copy(mesh.worldToLocal(_tmp.copy(camera.position)));
    if (u.uSunDir) u.uSunDir.value.copy(mesh.worldToLocal(_tmp.copy(_sun))).normalize();
  };
  setLocal(p.surface);
  p.surface.material.uniforms.uTime.value = time;
  if (p.clouds) setLocal(p.clouds);
  setLocal(p.atmosphere);
  if (p.rings) setLocal(p.rings);

  // Inside the shell we draw its far side, over everything nearby.
  const inside = camera.position.distanceTo(p.position) < p.atmoRadius;
  const m = p.atmosphere.material;
  const side = inside ? THREE.BackSide : THREE.FrontSide;
  if (m.side !== side) { m.side = side; m.depthTest = !inside; m.needsUpdate = true; }
}

export function createSun() {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(SUN.radius, 96, 64),
    shaderMat(sunShader, { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 } })
  );
  group.add(mesh);

  const glowTex = radialTexture([[0, 'rgba(255,240,210,1)'], [0.12, 'rgba(255,210,140,0.55)'], [0.35, 'rgba(255,150,60,0.14)'], [1, 'rgba(255,120,40,0)']]);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.setScalar(SUN.radius * 9);
  glow.renderOrder = 3;
  group.add(glow);

  const light = new THREE.PointLight(0xfff2dd, 3.0, 0, 0);
  group.add(light);

  return {
    group, mesh,
    update(camera, time) {
      mesh.material.uniforms.uCam.value.copy(camera.position);
      mesh.material.uniforms.uTime.value = time;
    },
  };
}

export function createSky() {
  const group = new THREE.Group();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(3e6, 64, 48),
    shaderMat(skyShader, {}, { side: THREE.BackSide, depthWrite: false })
  );
  sky.renderOrder = -2;
  group.add(sky);

  const rand = seededRandom(1234);
  const makeStars = (count, size, bright) => {
    const pos = new Float32Array(count * 3);
    const colr = new Float32Array(count * 3);
    const bandAxis = new THREE.Vector3(0.25, 1.0, 0.15).normalize();
    for (let i = 0; i < count; i++) {
      let d;
      // Many stars crowd towards the galactic band.
      for (;;) {
        d = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1);
        if (d.lengthSq() > 1 || d.lengthSq() < 0.01) continue;
        d.normalize();
        const band = Math.exp(-Math.pow(d.dot(bandAxis) * 3, 2));
        if (rand() < 0.35 + band * 0.65) break;
      }
      d.multiplyScalar(2e6);
      pos.set([d.x, d.y, d.z], i * 3);
      const t = rand();
      const c = t < 0.15 ? [1.0, 0.75, 0.55] : t < 0.3 ? [0.7, 0.8, 1.0] : [1.0, 0.97, 0.92];
      const b = bright * (0.35 + rand() * 0.65);
      colr.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, depthWrite: false }));
    pts.renderOrder = -1;
    return pts;
  };
  group.add(makeStars(9000, 1.3, 0.9));
  group.add(makeStars(900, 2.4, 1.0));
  return group;
}

// The asteroid belt: a thin ring of rocks plus three denser fields.
export const BELT = { inner: 100000, outer: 112000, height: 1500 };
export const FIELDS = [0.8, 2.9, 5.0].map((a, i) => ({
  name: ['Cinder Field', 'Halo Field', 'Quarry Field'][i],
  center: new THREE.Vector3(Math.cos(a) * 106000, (i - 1) * 500, Math.sin(a) * 106000),
  radius: 4500,
}));

export function createBelt() {
  const rand = seededRandom(98765);
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + 0.28 * Math.sin(v.x * 3.1 + 1.3) * Math.cos(v.y * 2.7) + 0.15 * Math.sin(v.z * 5.3 + v.x * 2.0);
    v.multiplyScalar(k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a7d70, roughness: 0.95, metalness: 0.05, flatShading: true });

  const ringCount = 3500, fieldCount = 700;
  const total = ringCount + fieldCount * FIELDS.length;
  const mesh = new THREE.InstancedMesh(geo, mat, total);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3();
  const tint = new THREE.Color();
  let n = 0;
  const place = (pt, size) => {
    q.setFromEuler(new THREE.Euler(rand() * 6.3, rand() * 6.3, rand() * 6.3));
    s.set(size * (0.7 + rand() * 0.6), size * (0.7 + rand() * 0.6), size * (0.7 + rand() * 0.6));
    m.compose(pt, q, s);
    mesh.setMatrixAt(n, m);
    tint.setHSL(0.06 + rand() * 0.05, 0.15 + rand() * 0.2, 0.35 + rand() * 0.3);
    mesh.setColorAt(n, tint);
    n++;
  };
  for (let i = 0; i < ringCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = BELT.inner + rand() * (BELT.outer - BELT.inner);
    pos.set(Math.cos(a) * r, (rand() - 0.5) * BELT.height, Math.sin(a) * r);
    place(pos, 12 + Math.pow(rand(), 4) * 160);
  }
  for (const f of FIELDS) {
    for (let i = 0; i < fieldCount; i++) {
      const d = new THREE.Vector3(rand() * 2 - 1, (rand() * 2 - 1) * 0.4, rand() * 2 - 1);
      pos.copy(f.center).addScaledVector(d, f.radius * Math.cbrt(rand()));
      place(pos, 6 + Math.pow(rand(), 3) * 140);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  return mesh;
}

export function radialTexture(stops, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, s] of stops) grad.addColorStop(o, s);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
