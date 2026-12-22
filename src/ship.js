import * as THREE from 'three';
import { radialTexture } from './world.js';

// A small explorer ship built from simple shapes. It points down -Z.
export function createShip() {
  const group = new THREE.Group();
  // The ship is drawn after atmospheres (see main.js), so its materials are in the transparent pass.
  const mat = (o) => new THREE.MeshStandardMaterial({ transparent: true, opacity: 1, ...o });
  const hull = mat({ color: 0xd9dde4, metalness: 0.55, roughness: 0.35 });
  const dark = mat({ color: 0x2a2f3a, metalness: 0.6, roughness: 0.5 });
  const accent = mat({ color: 0xff8a3d, metalness: 0.3, roughness: 0.4, emissive: 0x401800 });
  const glass = mat({ color: 0x66ccff, metalness: 0.9, roughness: 0.08, emissive: 0x0a3550, opacity: 0.9 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 5.2, 16), hull);
  body.rotation.x = Math.PI / 2;
  group.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.2, 16), hull);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -3.7;
  group.add(nose);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass);
  canopy.scale.set(1, 0.8, 2.2);
  canopy.position.set(0, 0.45, -1.6);
  group.add(canopy);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0); wingShape.lineTo(3.8, -0.3); wingShape.lineTo(3.8, 0.6); wingShape.lineTo(0, 2.6); wingShape.lineTo(0, 0);
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.14, bevelEnabled: false });
  for (const side of [1, -1]) {
    const w = new THREE.Mesh(wingGeo, hull);
    w.rotation.x = -Math.PI / 2;
    w.scale.x = side;
    w.position.set(side * 0.6, -0.1, 1.9);
    group.add(w);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 1.2), accent);
    tip.position.set(side * 4.35, 0.1, 1.75);
    group.add(tip);
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 2.4, 12), dark);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(side * 1.5, -0.15, 1.9);
    group.add(pod);
  }
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.3, 1.6), accent);
  fin.position.set(0, 0.85, 2.0);
  group.add(fin);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 0.6, 16, 1, true), dark);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.z = 2.85;
  group.add(nozzle);

  const flameTex = radialTexture([[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(140,210,255,0.9)'], [0.5, 'rgba(60,120,255,0.3)'], [1, 'rgba(40,80,255,0)']]);
  const flames = [];
  for (const [x, y, z, s] of [[0, 0, 3.3, 1.6], [1.5, -0.15, 3.2, 0.9], [-1.5, -0.15, 3.2, 0.9]]) {
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    f.position.set(x, y, z);
    f.userData.base = s;
    f.renderOrder = 11;
    group.add(f);
    flames.push(f);
  }

  const heatTex = radialTexture([[0, 'rgba(255,200,120,0.9)'], [0.4, 'rgba(255,90,30,0.4)'], [1, 'rgba(255,40,0,0)']]);
  const heat = new THREE.Sprite(new THREE.SpriteMaterial({ map: heatTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  heat.position.set(0, 0, -3.8);
  heat.scale.setScalar(6);
  heat.renderOrder = 12;
  group.add(heat);

  group.traverse((o) => { if (o.isMesh) o.renderOrder = 10; });

  return {
    group,
    setEngine(power, mode, time) {
      const flick = 0.9 + 0.1 * Math.sin(time * 40) + 0.05 * Math.sin(time * 67);
      const warpBoost = mode === 'warp' ? 2.2 : mode === 'boost' ? 1.5 : 1;
      for (const f of flames) {
        const s = f.userData.base * (0.35 + power * 0.9) * warpBoost * flick;
        f.scale.set(s, s, s);
        f.material.color.setRGB(mode === 'warp' ? 0.75 : 1, mode === 'warp' ? 0.85 : 1, 1);
      }
    },
    setHeat(h) {
      heat.material.opacity = h;
      heat.scale.setScalar(5 + h * 5);
    },
  };
}
