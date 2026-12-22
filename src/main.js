import * as THREE from 'three';
import { PLANETS, SUN, SYSTEM_EDGE, FIELDS, BELT, createPlanet, updatePlanet, createSun, createSky, createBelt } from './world.js';
import { createShip } from './ship.js';
import { createPickups } from './pickups.js';
import { createAudio } from './audio.js';
import { createUI, fmtDist } from './ui.js';
import { RESOURCES, UPGRADES, SCAN, newState, loadState, saveState, clearState, stat, buy } from './state.js';

// ---------- Renderer, scene, camera ----------
const canvas = document.getElementById('game');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true });
} catch (err) {
  document.getElementById('webgl-error').classList.remove('hidden');
  document.getElementById('btn-start').classList.add('hidden');
  throw err;
}
const MAX_PIXEL_RATIO = Math.min(window.devicePixelRatio, 1.5);
let pixelRatio = MAX_PIXEL_RATIO;
renderer.setPixelRatio(pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.3, 2e7);
const BASE_FOV = 65;

scene.add(new THREE.AmbientLight(0x50607a, 0.5));
const sun = createSun();
scene.add(sun.group);
const sky = createSky();
scene.add(sky);
const planets = PLANETS.map((def, i) => {
  const p = createPlanet(def, i);
  scene.add(p.group);
  return p;
});
scene.add(createBelt());
const ship = createShip();
scene.add(ship.group);
const pickups = createPickups(scene, planets);
const audio = createAudio();

// Streaks of space dust around the camera that show how fast you're moving.
const STREAKS = 240, BOX = 320;
const streakOffsets = Array.from({ length: STREAKS }, () => new THREE.Vector3((Math.random() * 2 - 1) * BOX, (Math.random() * 2 - 1) * BOX, (Math.random() * 2 - 1) * BOX));
const streakGeo = new THREE.BufferGeometry();
streakGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(STREAKS * 6), 3));
const streakMat = new THREE.LineBasicMaterial({ color: 0xa9c4ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
const streaks = new THREE.LineSegments(streakGeo, streakMat);
streaks.frustumCulled = false;
streaks.renderOrder = 4;
scene.add(streaks);

// ---------- State ----------
const saved = loadState();
const state = saved || newState();
const shipPos = new THREE.Vector3();
const shipQuat = new THREE.Quaternion();
const camQuat = new THREE.Quaternion();
let speed = 0, throttle = 0.25, warpOn = false, fuel = state.fuel ?? 100;
let running = false, levelTimer = 0, time = 0, saveTimer = 0;
const msgCooldown = {};

const byId = Object.fromEntries(planets.map((p) => [p.def.id, p]));
const _m = new THREE.Matrix4();

function placeAtStart() {
  const home = byId.verdana;
  const toSun = home.position.clone().negate().normalize();
  const side = new THREE.Vector3(0, 1, 0).cross(toSun).normalize();
  shipPos.copy(home.position).addScaledVector(toSun, home.radius * 0.9).addScaledVector(side, home.radius * 2.1).add(new THREE.Vector3(0, home.radius * 0.35, 0));
  shipQuat.setFromRotationMatrix(_m.lookAt(shipPos, home.position, new THREE.Vector3(0, 1, 0)));
  speed = 0;
}
function isValid() {
  return [...shipPos.toArray(), ...shipQuat.toArray()].every(Number.isFinite);
}
if (state.ship) {
  shipPos.fromArray(state.ship.p);
  shipQuat.fromArray(state.ship.q).normalize();
}
if (!state.ship || !isValid()) placeAtStart();
camQuat.copy(shipQuat);
fuel = Math.min(fuel, stat(state, 'fuel'));
pickups.syncFound(state);

// ---------- UI ----------
const ui = createUI({
  onTab: () => ui.renderPanel(state),
  onClose: () => ui.closePanel(),
  onBuy: (key) => {
    if (buy(state, key)) {
      ui.toast(`${UPGRADES[key].name} upgraded to level ${state.up[key]}`);
      audio.chime('probe');
      if (key === 'fuel') fuel = Math.min(stat(state, 'fuel'), fuel + 40);
      ui.setResources(state);
      saveState(state);
    }
    ui.renderPanel(state);
  },
  onReset: () => {
    if (confirm('Start a new journey? This erases your progress.')) { clearState(); location.reload(); }
  },
});
ui.setResources(state);

const btnStart = document.getElementById('btn-start');
const btnNew = document.getElementById('btn-new');
if (saved) {
  btnStart.textContent = 'Continue your journey';
  btnNew.classList.remove('hidden');
}
btnStart.addEventListener('click', startGame);
btnNew.addEventListener('click', () => {
  if (confirm('Start a new journey? This erases your progress.')) { clearState(); location.reload(); }
});

function startGame() {
  document.getElementById('title').classList.add('hidden');
  ui.showHud(true);
  audio.start();
  running = true;
  if (!saved) {
    setTimeout(() => ui.toast('Move the mouse to steer · W to speed up'), 600);
    setTimeout(() => ui.toast('Fly into Verdana\'s blue sky to survey it'), 4200);
  }
}

// ---------- Input ----------
const keys = new Set();
const mouse = { x: 0, y: 0 };
window.addEventListener('keydown', (e) => {
  if (!running) return;
  keys.add(e.code);
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (e.repeat) return;
  const panel = ui.panelOpen();
  if (e.code === 'Escape' && panel) ui.closePanel();
  else if (e.code === 'KeyU') togglePanel('upgrades');
  else if (e.code === 'KeyL') togglePanel('logbook');
  else if (e.code === 'KeyH' || e.code === 'F1') { e.preventDefault(); togglePanel('help'); }
  else if (e.code === 'KeyM') ui.toast(audio.toggleMute() ? 'Sound off' : 'Sound on');
  else if (panel) return;
  else if (e.code === 'Space') toggleWarp();
  else if (e.code === 'KeyX') throttle = 0;
  else if (e.code === 'KeyC') levelTimer = 1.5;
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
window.addEventListener('mousemove', (e) => {
  const r = Math.min(window.innerWidth, window.innerHeight) * 0.5;
  mouse.x = THREE.MathUtils.clamp((e.clientX - window.innerWidth / 2) / r, -1, 1);
  mouse.y = THREE.MathUtils.clamp((e.clientY - window.innerHeight / 2) / r, -1, 1);
});
document.addEventListener('mouseleave', () => { mouse.x = 0; mouse.y = 0; });
window.addEventListener('wheel', (e) => {
  if (!running || ui.panelOpen()) return;
  throttle = THREE.MathUtils.clamp(throttle - Math.sign(e.deltaY) * 0.08, 0, 1);
}, { passive: true });

function togglePanel(tab) {
  if (ui.panelOpen() && ui.tab === tab) ui.closePanel();
  else ui.openPanel(tab, state);
}

function say(key, text, wait = 4) {
  if ((msgCooldown[key] || 0) > time) return;
  msgCooldown[key] = time + wait;
  ui.toast(text);
}

// ---------- Surroundings ----------
function surroundings() {
  let nearest = null, nearestDist = Infinity, clearance = Infinity;
  for (const p of planets) {
    const d = shipPos.distanceTo(p.position);
    const surf = d - p.radius;
    if (surf < nearestDist) { nearestDist = surf; nearest = p; }
    clearance = Math.min(clearance, d - p.atmoRadius);
  }
  const sunDist = shipPos.length();
  clearance = Math.min(clearance, sunDist - SUN.radius * 1.4);
  const d = shipPos.distanceTo(nearest.position);
  const inAtmo = d < nearest.atmoRadius;
  const depth = inAtmo ? THREE.MathUtils.clamp(1 - (d - nearest.radius) / nearest.atmoThick, 0, 1) : 0;
  return { nearest, dist: d, alt: d - nearest.radius, inAtmo, depth, clearance, sunDist };
}

function toggleWarp() {
  if (warpOn) { warpOn = false; ui.toast('Warp off'); return; }
  const env = surroundings();
  if (env.inAtmo) return say('warp', 'Warp only works in open space. Climb out of the atmosphere first.');
  if (env.clearance < 1500) return say('warp', `Too close to ${env.clearance === env.sunDist - SUN.radius * 1.4 ? 'Lumen' : env.nearest.def.name} to warp`);
  if (fuel < 5) return say('warp', 'Not enough fuel to warp. Fuel refills while you cruise.');
  warpOn = true;
  ui.toast('Warp on · Space to stop');
}

// ---------- Flight ----------
const FWD = new THREE.Vector3(0, 0, -1);
const fwd = new THREE.Vector3(), up = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const qStep = new THREE.Quaternion(), qTmp = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YXZ');
const vel = new THREE.Vector3();
let mode = 'cruise', heat = 0;

function stickValue(v) {
  const dz = 0.07;
  const a = Math.abs(v);
  if (a < dz) return 0;
  return Math.sign(v) * Math.pow((a - dz) / (1 - dz), 1.4);
}

// Rolls the ship (keeping its heading) so "up" matches a reference direction.
function levelTowards(refUp, rate) {
  fwd.copy(FWD).applyQuaternion(shipQuat);
  const right = tmp.crossVectors(fwd, refUp);
  if (right.lengthSq() < 1e-4) return;
  right.normalize();
  const upv = tmp2.crossVectors(right, fwd).normalize();
  _m.makeBasis(right, upv, fwd.clone().negate());
  qTmp.setFromRotationMatrix(_m);
  shipQuat.slerp(qTmp, Math.min(1, rate));
}

function updateFlight(dt, env) {
  const cruise = stat(state, 'engine');
  const fuelMax = stat(state, 'fuel');
  const warpFactor = stat(state, 'warp');

  // Steering
  const sx = THREE.MathUtils.clamp(stickValue(mouse.x) + (keys.has('ArrowRight') ? 0.6 : 0) - (keys.has('ArrowLeft') ? 0.6 : 0), -1, 1);
  const sy = THREE.MathUtils.clamp(stickValue(mouse.y) + (keys.has('ArrowDown') ? 0.6 : 0) - (keys.has('ArrowUp') ? 0.6 : 0), -1, 1);
  const rollIn = (keys.has('KeyA') ? 1 : 0) - (keys.has('KeyD') ? 1 : 0);
  const agility = warpOn ? 0.3 : 1.0;
  euler.set(-sy * 1.1 * agility * dt, -sx * 0.95 * agility * dt, (rollIn * 1.7 - sx * 0.45) * agility * dt);
  qStep.setFromEuler(euler);
  shipQuat.multiply(qStep).normalize();

  // Levelling: on request (C), and gently on its own inside an atmosphere.
  const refUp = env.dist < env.nearest.atmoRadius * 2 ? tmp2.copy(shipPos).sub(env.nearest.position).normalize().clone() : new THREE.Vector3(0, 1, 0);
  if (levelTimer > 0) { levelTimer -= dt; levelTowards(refUp, dt * 3); }
  else if (env.inAtmo && rollIn === 0 && Math.abs(sx) < 0.15) levelTowards(refUp, dt * 0.6);

  // Throttle
  if (keys.has('KeyW')) throttle = Math.min(1, throttle + dt * 0.6);
  if (keys.has('KeyS')) throttle = Math.max(0, throttle - dt * 0.6);

  // Warp switches itself off near worlds, in atmospheres, or without fuel.
  if (warpOn) {
    if (env.inAtmo || env.clearance < 250) { warpOn = false; say('warp-off', `Dropping out of warp near ${env.nearest.def.name}`, 3); }
    else if (fuel <= 0) { warpOn = false; say('warp-off', 'Out of fuel: warp off. Fuel refills while you cruise.', 3); }
  }
  const wantBoost = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && fuel > 0;
  mode = warpOn ? 'warp' : wantBoost ? 'boost' : 'cruise';

  let target = mode === 'warp'
    ? Math.min(cruise * warpFactor, Math.max(cruise * 3, env.clearance * 0.75))
    : mode === 'boost' ? cruise * 3 : throttle * cruise;
  if (env.inAtmo) target = Math.min(target, cruise * (1.8 - 1.1 * env.depth));
  const rate = target < speed ? (mode === 'warp' ? 4 : 2.5) : (mode === 'warp' ? 1.2 : 1.8);
  speed += (target - speed) * (1 - Math.exp(-dt * rate));

  // Fuel
  if (mode === 'warp') fuel -= 3 * dt;
  else if (mode === 'boost') fuel -= 6 * dt;
  else fuel += (env.sunDist < 40000 ? 12 : 4) * dt;
  fuel = THREE.MathUtils.clamp(fuel, 0, fuelMax);

  // Move
  fwd.copy(FWD).applyQuaternion(shipQuat);
  vel.copy(fwd).multiplyScalar(speed);
  shipPos.addScaledVector(vel, dt);

  // How deep the heat shield lets you go, and a soft floor above the ground.
  const p = env.nearest;
  const allowed = stat(state, 'shield');
  const floorAlt = p.atmoThick * (1 - allowed) + p.radius * 0.003;
  const d = shipPos.distanceTo(p.position);
  if (d < p.radius + floorAlt) {
    up.copy(shipPos).sub(p.position).normalize();
    shipPos.copy(p.position).addScaledVector(up, p.radius + floorAlt);
    pullUp(up, dt);
    if (allowed < 1) say('floor', 'Heat shield limit. Upgrade the shield to fly deeper.');
    else say('floor', 'Too low! Pulling up.');
  }
  heat = env.inAtmo ? THREE.MathUtils.clamp(env.depth * speed / (cruise * 1.2), 0, 1) : 0;

  // The sun and the edge of the system push back gently.
  const sd = shipPos.length();
  if (sd < SUN.radius * 1.25) {
    up.copy(shipPos).normalize();
    shipPos.copy(up).multiplyScalar(SUN.radius * 1.25);
    pullUp(up, dt);
    say('sun', 'Too hot! Lumen pushes you away.');
  }
  if (sd > SYSTEM_EDGE) {
    up.copy(shipPos).normalize().negate();
    shipPos.copy(up).multiplyScalar(-SYSTEM_EDGE);
    pullUp(up, dt * 0.6);
    if (warpOn) warpOn = false;
    say('edge', 'This is the edge of the Lumen system. An interstellar drive could take you farther, one day.', 6);
  }

  ship.setEngine(mode === 'cruise' ? throttle : 1, mode, time);
  ship.setHeat(heat * 0.9);
  audio.engine(mode === 'cruise' ? throttle : 1, mode);
  return { cruise, fuelMax };
}

// Turns the nose away from a surface whose outward direction is 'out'.
function pullUp(out, dt) {
  fwd.copy(FWD).applyQuaternion(shipQuat);
  const into = fwd.dot(out);
  if (into >= 0.05) return;
  const axis = tmp.crossVectors(fwd, out);
  if (axis.lengthSq() < 1e-6) axis.set(1, 0, 0).applyQuaternion(shipQuat);
  axis.normalize();
  qTmp.setFromAxisAngle(axis, Math.min(Math.acos(THREE.MathUtils.clamp(into, -1, 1)) - Math.PI / 2 + 0.08, dt * 2.2));
  shipQuat.premultiply(qTmp).normalize();
}

// ---------- Discoveries and pickups ----------
function checkDiscovery(env) {
  if (!env.inAtmo) return;
  const id = env.nearest.def.id;
  if (state.discovered[id]) return;
  state.discovered[id] = Date.now();
  state.res.data += 1;
  state.res.dust += 30;
  state.totals.data += 1;
  ui.toast(`New world surveyed: ${env.nearest.def.name}`, true);
  ui.toast('+1 Survey data · +30 Stardust · see your Logbook (L)');
  audio.chime('probe');
  ui.setResources(state);
  saveState(state);
}

function collect(got) {
  for (const it of got) {
    if (it.type === 'probe') {
      const def = it.probe.def;
      state.probes[def.id] = Date.now();
      state.res.data += 1;
      state.totals.data += 1;
      ui.toast(`Found ${def.name}!`, true);
      ui.toast('+1 Survey data · its log is in your Logbook (L)');
      audio.chime('probe');
      saveState(state);
    } else {
      state.res[it.type] += it.value;
      state.totals[it.type] += it.value;
      ui.floatText(`+${it.value} ${RESOURCES[it.type].name}`, RESOURCES[it.type].color);
      audio.chime(it.type);
    }
  }
  if (got.length) ui.setResources(state);
}

// ---------- Camera ----------
const camOffset = new THREE.Vector3();
const camTilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.07, 0, 0));
function updateCamera(dt, env) {
  camQuat.slerp(shipQuat, 1 - Math.exp(-dt * (mode === 'warp' ? 7 : 5)));
  const sp = THREE.MathUtils.clamp(speed / 400, 0, 1);
  camOffset.set(0, 3.3, 13.5 + sp * 3).applyQuaternion(camQuat);
  camera.position.copy(shipPos).add(camOffset);
  if (heat > 0.2) {
    const k = (heat - 0.2) * 0.12;
    camera.position.x += (Math.random() - 0.5) * k;
    camera.position.y += (Math.random() - 0.5) * k;
  }
  camera.quaternion.copy(camQuat).multiply(camTilt);
  const warpK = mode === 'warp' ? THREE.MathUtils.clamp(speed / 3000, 0, 1) : 0;
  const fov = BASE_FOV + sp * 6 + warpK * 14;
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 3));
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
}

function updateStreaks(dt) {
  streaks.position.copy(camera.position);
  const arr = streakGeo.attributes.position.array;
  const len = Math.min(speed * 0.05, 140) + 0.5;
  const dir = tmp.copy(vel).normalize();
  for (let i = 0; i < STREAKS; i++) {
    const o = streakOffsets[i];
    o.addScaledVector(vel, -dt);
    for (const ax of ['x', 'y', 'z']) {
      if (o[ax] > BOX) o[ax] -= BOX * 2;
      else if (o[ax] < -BOX) o[ax] += BOX * 2;
    }
    arr[i * 6] = o.x; arr[i * 6 + 1] = o.y; arr[i * 6 + 2] = o.z;
    arr[i * 6 + 3] = o.x - dir.x * len; arr[i * 6 + 4] = o.y - dir.y * len; arr[i * 6 + 5] = o.z - dir.z * len;
  }
  streakGeo.attributes.position.needsUpdate = true;
  streakMat.opacity = THREE.MathUtils.clamp((speed - 20) / 400, 0, 0.55);
}

// ---------- HUD ----------
const camSpace = new THREE.Vector3();
function screenPoint(world, allowEdge) {
  camSpace.copy(world).applyMatrix4(camera.matrixWorldInverse);
  const w = window.innerWidth, h = window.innerHeight;
  if (camSpace.z < 0) {
    const ndc = tmp.copy(world).project(camera);
    const x = (ndc.x * 0.5 + 0.5) * w, y = (-ndc.y * 0.5 + 0.5) * h;
    if (x > 30 && x < w - 30 && y > 30 && y < h - 30) return { x, y, edge: false };
  }
  if (!allowEdge) return null;
  let dx = camSpace.x, dy = -camSpace.y;
  const l = Math.hypot(dx, dy) || 1;
  dx /= l; dy /= l;
  const rx = w / 2 - 80, ry = h / 2 - 60;
  const k = Math.min(rx / Math.abs(dx || 1e-6), ry / Math.abs(dy || 1e-6));
  return { x: w / 2 + dx * k, y: h / 2 + dy * k, edge: true };
}

// True if a closer planet blocks the line of sight to 'target'.
function hiddenBehindPlanet(target, self) {
  const dir = tmp2.copy(target).sub(camera.position);
  const len = dir.length();
  dir.divideScalar(len);
  for (const p of planets) {
    if (p === self) continue;
    const oc = camSpace.copy(p.position).sub(camera.position);
    const t = oc.dot(dir);
    if (t <= 0 || t >= len) continue;
    if (oc.lengthSq() - t * t < p.radius * p.radius) return true;
  }
  return false;
}

function updateHud(env, flight) {
  const marks = [];
  for (const p of planets) {
    const d = shipPos.distanceTo(p.position);
    if (d < p.atmoRadius * 1.02 || hiddenBehindPlanet(p.position, p)) continue;
    const s = screenPoint(p.position, true);
    if (!s) continue;
    const known = state.discovered[p.def.id];
    marks.push({ key: `pl-${p.def.id}`, cls: 'planet', ...s, label: p.def.name, sub: s.edge ? '' : `${known ? '' : 'not surveyed · '}${fmtDist(d - p.radius)}` });
  }
  {
    const s = screenPoint(new THREE.Vector3(0, 0, 0), true);
    if (s) marks.push({ key: 'sun', cls: 'planet', ...s, label: 'Lumen', sub: s.edge ? '' : fmtDist(env.sunDist - SUN.radius) });
  }
  const scanLvl = state.up.scanner - 1;
  for (const pr of pickups.probes) {
    if (pr.found) continue;
    const d = shipPos.distanceTo(pr.pos);
    if (d > SCAN.probeRange[scanLvl]) continue;
    const s = screenPoint(pr.pos, true);
    if (s) marks.push({ key: `pr-${pr.def.id}`, cls: 'probe', ...s, label: 'Probe signal', sub: fmtDist(d) });
  }
  const range = SCAN.markRange[scanLvl];
  const near = [];
  for (const it of pickups.items) {
    if (!it.active || it.type === 'dust') continue;
    const d = shipPos.distanceTo(it.sprite.position);
    if (d < range) near.push([d, it]);
  }
  near.sort((a, b) => a[0] - b[0]);
  near.slice(0, 10).forEach(([d, it], i) => {
    const s = screenPoint(it.sprite.position, false);
    if (s) marks.push({ key: `it-${i}`, cls: 'item', ...s, sub: fmtDist(d) });
  });
  ui.setMarkers(marks);

  // Where am I?
  const p = env.nearest;
  if (env.inAtmo) {
    const limit = stat(state, 'shield');
    ui.setLocation(`In ${p.def.name}'s sky`, `Altitude ${Math.round(env.alt)} km · ${Math.round(env.depth * 100)}% deep${limit < 1 ? ` · shield allows ${Math.round(limit * 100)}%` : ''}`);
  } else if (env.dist < p.atmoRadius * 3) {
    ui.setLocation(`Near ${p.def.name}`, `${p.def.kind} · ${fmtDist(env.alt)} above the surface`);
  } else {
    const field = FIELDS.find((f) => shipPos.distanceTo(f.center) < f.radius * 1.2);
    const r = Math.hypot(shipPos.x, shipPos.z);
    if (field) ui.setLocation(field.name, 'Asteroid field · look for tech parts');
    else if (r > BELT.inner - 2000 && r < BELT.outer + 2000 && Math.abs(shipPos.y) < BELT.height * 2) ui.setLocation('The Lumen Belt', 'Asteroid belt');
    else if (env.sunDist < 40000) ui.setLocation('Near Lumen', 'Solar charging: fuel refills faster here');
    else ui.setLocation('Open space', `${fmtDist(env.sunDist)} from Lumen`);
  }

  ui.setFlight({ speed, mode, throttle, fuel, fuelMax: flight.fuelMax });
  ui.setStick(mouse.x, mouse.y);
}

// ---------- Main loop ----------
const timer = new THREE.Timer();
let lastEnv = surroundings();
let flight = { cruise: stat(state, 'engine'), fuelMax: stat(state, 'fuel') };

function frame() {
  requestAnimationFrame(frame);
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.05);
  time += dt;

  const paused = !running || ui.panelOpen();
  if (!paused) {
    state.playTime += dt;
    flight = updateFlight(dt, lastEnv);
    lastEnv = surroundings();
    checkDiscovery(lastEnv);
    collect(pickups.update(dt, time, shipPos, speed, SCAN.magnet[state.up.scanner - 1], state));
    saveTimer += dt;
    if (saveTimer > 5) { saveTimer = 0; persist(); }
  } else if (!running) {
    // Title screen: drift slowly so the view is alive.
    fwd.copy(FWD).applyQuaternion(shipQuat);
    shipPos.addScaledVector(fwd, dt * 6);
    ship.setEngine(0.2, 'cruise', time);
  }

  ship.group.position.copy(shipPos);
  ship.group.quaternion.copy(shipQuat);
  updateCamera(dt, lastEnv);
  sky.position.copy(camera.position);
  updateStreaks(paused ? 0 : dt);
  sun.update(camera, time);
  for (const p of planets) updatePlanet(p, camera, time, paused ? 0 : dt);
  if (running) updateHud(lastEnv, flight);

  adaptQuality(dt);  // before rendering: changing the size clears the canvas
  renderer.render(scene, camera);
}

// Lowers the resolution on slower computers (and raises it again when there's room) to keep flying smooth.
let perfTime = 0, perfFrames = 0;
function adaptQuality(dt) {
  perfTime += dt; perfFrames++;
  if (perfTime < 2) return;
  const fps = perfFrames / perfTime;
  perfTime = 0; perfFrames = 0;
  let next = pixelRatio;
  if (fps < 40 && pixelRatio > 0.5) next = Math.max(0.5, pixelRatio - 0.15);
  else if (fps > 57 && pixelRatio < MAX_PIXEL_RATIO) next = Math.min(MAX_PIXEL_RATIO, pixelRatio + 0.1);
  if (next !== pixelRatio) { pixelRatio = next; renderer.setPixelRatio(pixelRatio); }
}

function persist() {
  if (!isValid()) return;
  state.ship = { p: shipPos.toArray(), q: shipQuat.toArray() };
  state.fuel = fuel;
  saveState(state);
}
window.addEventListener('beforeunload', () => { if (running) persist(); });
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// For automated checks in a browser.
window.__game = { THREE, scene, pickups, state, shipPos, shipQuat, planets, camera, setSpeed: (v) => { speed = v; }, get speed() { return speed; } };

frame();
