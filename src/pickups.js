import * as THREE from 'three';
import { radialTexture, seededRandom, FIELDS } from './world.js';

export const PROBES = [
  { id: 'p1', name: 'Probe Wren-1', where: 'low orbit around Lumen', text: 'Log 1: Solar output steady. The light here is so bright that the hull sings as it warms. Whoever finds this: keep going outward.' },
  { id: 'p2', name: 'Probe Wren-2', where: 'deep in Ember\'s sky', text: 'Log 2: Heat shield at its limit. Below me the lava rivers move like slow red veins. I did not expect anything this beautiful to be this hot.' },
  { id: 'p3', name: 'Probe Wren-3', where: 'above Verdana\'s clouds', text: 'Log 3: Oceans, forests, storms. If there is a home in the Lumen system, it is here.' },
  { id: 'p4', name: 'Probe Wren-4', where: 'the Halo Field', text: 'Log 4: The asteroids here are full of old machine parts. Someone passed through this belt long before us.' },
  { id: 'p5', name: 'Probe Wren-5', where: 'inside Aurelia\'s rings', text: 'Log 5: Each ring is millions of ice grains, each one catching the light. From inside it looks like flying through a snowstorm made of stars.' },
  { id: 'p6', name: 'Probe Wren-6', where: 'beneath Maren\'s storms', text: 'Log 6: The clouds go on forever. Somewhere below, the ocean is said to be a hundred kilometres deep.' },
  { id: 'p7', name: 'Probe Wren-7', where: 'the dark between worlds', text: 'Log 7: Nothing out here but me and the stars. The quiet is not lonely. It is peaceful.' },
  { id: 'p8', name: 'Probe Wren-8', where: 'the edge of the Lumen system', text: 'Log 8: Beyond this point the drive cannot hold. But look at all those other stars. One day, an interstellar drive will reach them.' },
];

const DUST_VALUE = 3;

export function createPickups(scene, planets) {
  const rand = seededRandom(4242);
  const tex = {
    dust: radialTexture([[0, 'rgba(255,250,220,1)'], [0.25, 'rgba(255,215,120,0.8)'], [1, 'rgba(255,170,60,0)']], 64),
    gas: radialTexture([[0, 'rgba(230,255,255,1)'], [0.3, 'rgba(110,220,255,0.75)'], [1, 'rgba(40,140,255,0)']], 64),
    tech: radialTexture([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(190,150,255,0.85)'], [1, 'rgba(120,70,255,0)']], 64),
    probe: radialTexture([[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(140,255,180,0.8)'], [1, 'rgba(40,255,120,0)']], 64),
  };
  const mats = {};
  for (const k of Object.keys(tex)) {
    mats[k] = new THREE.SpriteMaterial({ map: tex[k], blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  }
  const sizes = { dust: 9, gas: 16, tech: 18 };
  const respawn = { dust: 180, gas: 150, tech: 240 };

  const items = [];
  const add = (type, pos, value = 1, extra = {}) => {
    const s = new THREE.Sprite(mats[type]);
    s.position.copy(pos);
    s.scale.setScalar(sizes[type]);
    s.renderOrder = 5;
    scene.add(s);
    items.push({ type, sprite: s, home: pos.clone(), value, active: true, respawnAt: 0, phase: rand() * 6.28, ...extra });
  };
  const randDir = () => {
    for (;;) {
      const d = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1);
      const l = d.lengthSq();
      if (l > 0.01 && l <= 1) return d.normalize();
    }
  };
  const dustCluster = (center, spread = 260, count = 10) => {
    for (let i = 0; i < count; i++) add('dust', center.clone().addScaledVector(randDir(), spread * Math.cbrt(rand())), DUST_VALUE);
  };

  for (const p of planets) {
    // Stardust drifts in loose clouds around every world.
    for (let i = 0; i < 6; i++) {
      const d = randDir(); d.y *= 0.4; d.normalize();
      dustCluster(p.position.clone().addScaledVector(d, p.atmoRadius * (1.25 + rand() * 1.8)));
    }
    // Sky gas floats inside each atmosphere. The deepest pockets need a better heat shield.
    for (let i = 0; i < 16; i++) {
      const depth = 0.05 + (i / 15) * 0.92;
      const alt = p.atmoThick * (1 - depth) + p.radius * 0.004;
      add('gas', p.position.clone().addScaledVector(randDir(), p.radius + alt), depth > 0.6 ? 2 : 1, { planet: p.def.id, depth });
    }
  }
  for (let i = 0; i < 34; i++) {
    const a = rand() * Math.PI * 2;
    const r = 15000 + rand() * 225000;
    dustCluster(new THREE.Vector3(Math.cos(a) * r, (rand() - 0.5) * 6000, Math.sin(a) * r), 400, 12);
  }
  for (const f of FIELDS) {
    dustCluster(f.center, f.radius * 0.8, 24);
    for (let i = 0; i < 16; i++) add('tech', f.center.clone().addScaledVector(randDir(), f.radius * (0.15 + 0.85 * Math.cbrt(rand()))), 1);
  }
  const aurelia = planets.find((p) => p.def.id === 'aurelia');
  if (aurelia && aurelia.rings) {
    aurelia.group.updateMatrixWorld(true);
    const def = aurelia.def.rings;
    for (let i = 0; i < 16; i++) {
      const a = rand() * Math.PI * 2;
      const r = aurelia.radius * (def.inner + 0.1 + rand() * (def.outer - def.inner - 0.2));
      const local = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, (rand() - 0.5) * 60);
      add('tech', aurelia.rings.localToWorld(local), 2);
    }
  }

  // Probes: one-time finds that give survey data and a log entry.
  const byId = Object.fromEntries(planets.map((p) => [p.def.id, p]));
  const abovePlanet = (id, depth, dir) => {
    const p = byId[id];
    return p.position.clone().addScaledVector(dir.normalize(), p.radius + p.atmoThick * (1 - depth) + p.radius * 0.004);
  };
  const probePos = {
    p1: new THREE.Vector3(9000, 2500, 11000),
    p2: abovePlanet('ember', 0.8, new THREE.Vector3(0.3, 0.5, -0.8)),
    p3: abovePlanet('verdana', 0.25, new THREE.Vector3(-0.4, 0.6, 0.7)),
    p4: FIELDS[1].center.clone().add(new THREE.Vector3(900, 300, -1200)),
    p5: null,
    p6: abovePlanet('maren', 0.7, new THREE.Vector3(0.8, -0.2, 0.5)),
    p7: new THREE.Vector3(-120000, 9000, 60000),
    p8: new THREE.Vector3(150000, -6000, -205000),
  };
  if (aurelia && aurelia.rings) {
    const r = aurelia.radius * 1.95;
    probePos.p5 = aurelia.rings.localToWorld(new THREE.Vector3(Math.cos(1.1) * r, Math.sin(1.1) * r, 0));
  } else {
    probePos.p5 = new THREE.Vector3(140000, 4000, 0);
  }
  const probeGeo = new THREE.OctahedronGeometry(4, 0);
  const probeMat = new THREE.MeshStandardMaterial({ color: 0x9effc4, emissive: 0x1d6b3d, metalness: 0.7, roughness: 0.3, flatShading: true, transparent: true });
  const probes = PROBES.map((def) => {
    const pos = probePos[def.id];
    const mesh = new THREE.Mesh(probeGeo, probeMat);
    mesh.position.copy(pos);
    mesh.renderOrder = 6;
    const beacon = new THREE.Sprite(mats.probe);
    beacon.scale.setScalar(70);
    beacon.renderOrder = 6;
    mesh.add(beacon);
    scene.add(mesh);
    return { def, mesh, beacon, pos, found: false };
  });

  const toShip = new THREE.Vector3();
  return {
    items, probes,
    syncFound(state) {
      for (const pr of probes) {
        pr.found = !!state.probes[pr.def.id];
        pr.mesh.visible = !pr.found;
      }
    },
    // Moves pickups, pulls nearby ones in, and returns what was collected this frame.
    update(dt, time, shipPos, speed, magnet, state) {
      const got = [];
      const pull = magnet + speed * 0.12;
      for (const it of items) {
        if (!it.active) {
          if (time >= it.respawnAt) { it.active = true; it.sprite.visible = true; it.sprite.position.copy(it.home); }
          continue;
        }
        const s = it.sprite;
        toShip.subVectors(shipPos, s.position);
        const d = toShip.length();
        if (d < pull) {
          const step = Math.min(d, (speed + 120) * 1.6 * dt + 4);
          s.position.addScaledVector(toShip, step / Math.max(d, 1e-3));
          if (d < 7) {
            it.active = false;
            s.visible = false;
            it.respawnAt = time + respawn[it.type];
            got.push(it);
          }
        } else if (d < 3000) {
          const tw = 0.8 + 0.25 * Math.sin(time * 3 + it.phase);
          s.scale.setScalar(sizes[it.type] * tw);
        }
      }
      for (const pr of probes) {
        if (pr.found) continue;
        pr.mesh.rotation.y += dt * 0.8;
        pr.mesh.rotation.x += dt * 0.3;
        pr.beacon.material.opacity = 0.55 + 0.45 * Math.sin(time * 2.5);
        if (shipPos.distanceTo(pr.pos) < 60 + magnet * 0.5) {
          pr.found = true;
          pr.mesh.visible = false;
          got.push({ type: 'probe', probe: pr });
        }
      }
      return got;
    },
  };
}
