// ============================================================================
// INTERACTABLES: kertas soal 3D, pintu keluar + gembok, dan tempat sembunyi
// ============================================================================

import * as THREE from 'three';
import { makePaperTexture, makeMetalTexture } from './textures.js';

let sharedPaperTexture = null;
let sharedGlowTexture = null;

function getPaperTexture() {
  if (!sharedPaperTexture) sharedPaperTexture = makePaperTexture();
  return sharedPaperTexture;
}

function getGlowTexture() {
  if (sharedGlowTexture) return sharedGlowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  gradient.addColorStop(0, 'rgba(255,210,140,0.9)');
  gradient.addColorStop(0.35, 'rgba(220,150,70,0.35)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  sharedGlowTexture = new THREE.CanvasTexture(canvas);
  sharedGlowTexture.colorSpace = THREE.SRGBColorSpace;
  return sharedGlowTexture;
}

// ----------------------------------------------------------------------------
// Kertas soal 3D
// ----------------------------------------------------------------------------
export class Paper {
  constructor(scene, level, index) {
    this.scene = scene;
    this.level = level;
    this.index = index;
    this.done = false;
    this.enabled = true;
    this.question = null;
    this.phase = Math.random() * Math.PI * 2;

    this.group = new THREE.Group();
    this.group.name = `paper-${index}`;

    // Mesh kertas melengkung (plane dengan vertex dimodifikasi).
    const geo = new THREE.PlaneGeometry(0.5, 0.68, 10, 10);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const wave = Math.sin((x + 0.25) * 6.0) * 0.018 + Math.cos((y + 0.34) * 5.0) * 0.012;
      pos.setZ(i, wave);
    }
    geo.computeVertexNormals();
    this.material = new THREE.MeshBasicMaterial({
      map: getPaperTexture(),
      side: THREE.DoubleSide,
      color: 0xfff1cf,
    });
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.rotation.x = -Math.PI / 2 + 0.9;
    this.mesh.rotation.z = (Math.random() - 0.5) * 0.5;
    this.mesh.position.y = 0.66;
    this.group.add(this.mesh);

    // Penyangga kayu kecil agar kertas terlihat dari jarak jauh.
    this.stand = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.52, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.9 })
    );
    this.stand.position.y = 0.26;
    this.stand.castShadow = true;
    this.stand.receiveShadow = true;
    this.group.add(this.stand);

    // Lingkaran cahaya di lantai.
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.52, 0.6, 40),
      new THREE.MeshBasicMaterial({
        color: 0xc08a42, transparent: true, opacity: 0.55,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      })
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.02;
    this.group.add(this.ring);

    // Sprite glow lembut.
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: getGlowTexture(), color: 0xffc27a, transparent: true, opacity: 0.8,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.glow.scale.set(2.2, 2.2, 1);
    this.glow.position.y = 0.8;
    this.group.add(this.glow);

    // Berkas cahaya tipis.
    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.4, 1.7, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xd8a35a, transparent: true, opacity: 0.08,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      })
    );
    this.beam.position.y = 0.85;
    this.group.add(this.beam);

    scene.add(this.group);
    this.position = new THREE.Vector3();
  }

  placeAt(cell) {
    const p = this.level.cellToWorld(cell.x, cell.z);
    this.group.position.set(p.x, 0, p.z);
    this.position.set(p.x, 0.7, p.z);
  }

  setQuestion(question) {
    this.question = question;
    this.done = false;
    this.enabled = true;
    this.material.color.setHex(0xfff1cf);
    this.material.map = getPaperTexture();
    this.material.needsUpdate = true;
    this.group.visible = true;
    this.ring.visible = true;
    this.glow.visible = true;
    this.beam.visible = true;
  }

  complete() {
    this.done = true;
    this.enabled = false;
    this.material.color.setHex(0x5c5648);
    this.ring.visible = false;
    this.glow.visible = false;
    this.beam.visible = false;
    this.mesh.rotation.z += 0.15;
  }

  reset() {
    this.done = false;
    this.enabled = true;
    this.material.color.setHex(0xfff1cf);
    this.ring.visible = true;
    this.glow.visible = true;
    this.beam.visible = true;
  }

  update(time) {
    if (!this.enabled) return;
    const t = time + this.phase;
    this.ring.rotation.z = t * 0.25;
    this.ring.material.opacity = 0.4 + Math.sin(t * 1.7) * 0.15;
    this.glow.material.opacity = 0.65 + Math.sin(t * 2.2) * 0.15;
    this.mesh.position.y = 0.66 + Math.sin(t * 1.4) * 0.025;
    this.beam.material.opacity = 0.06 + Math.sin(t * 1.2) * 0.02;
  }
}

// ----------------------------------------------------------------------------
// Pintu keluar + gembok 10 indikator
// ----------------------------------------------------------------------------
export class ExitDoor {
  constructor(scene, level) {
    this.scene = scene;
    this.level = level;
    const cell = level.exitDoorCell;
    const p = level.cellToWorld(cell.x, cell.z);
    // Bagian dalam dinding selatan ada di z = p.z - 0.5
    this.group = new THREE.Group();
    this.group.position.set(p.x, 0, p.z - 0.52);

    const metalTex = makeMetalTexture();
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x2b1c12, roughness: 0.85 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.9 });
    const metalMat = new THREE.MeshStandardMaterial({
      map: metalTex, color: 0x9a9488, metalness: 0.75, roughness: 0.45,
    });

    // Kusen pintu.
    const sideGeo = new THREE.BoxGeometry(0.18, 2.7, 0.22);
    for (const x of [-1.2, 1.2]) {
      const side = new THREE.Mesh(sideGeo, frameMat);
      side.position.set(x, 1.35, 0);
      side.castShadow = true;
      this.group.add(side);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 0.22), frameMat);
    top.position.set(0, 2.6, 0);
    this.group.add(top);

    // Daun pintu.
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.25, 2.55, 0.12), doorMat);
    door.position.set(0, 1.275, 0.06);
    door.castShadow = true;
    this.group.add(door);

    // Panel pintu.
    for (const [y, h] of [[0.75, 0.8], [1.75, 0.7]]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.7, h, 0.04), frameMat);
      panel.position.set(0, y, 0.14);
      this.group.add(panel);
    }

    // Rantai melintang.
    const linkGeo = new THREE.TorusGeometry(0.09, 0.028, 6, 12);
    for (let i = 0; i < 15; i++) {
      const link = new THREE.Mesh(linkGeo, metalMat);
      link.position.set(-0.95 + i * 0.135, 1.35 + Math.sin(i * 0.9) * 0.03, 0.18);
      link.rotation.z = i % 2 ? Math.PI / 2 : 0;
      link.rotation.y = i % 2 ? 0.4 : 0;
      link.castShadow = true;
      this.group.add(link);
    }

    // Gembok.
    const lockGroup = new THREE.Group();
    lockGroup.position.set(0, 1.0, 0.24);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.18), metalMat);
    body.castShadow = true;
    lockGroup.add(body);
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 8, 16, Math.PI), metalMat);
    shackle.position.y = 0.3;
    lockGroup.add(shackle);

    // Plat indikator 2 x 5.
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.42, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.7 })
    );
    plate.position.z = 0.105;
    lockGroup.add(plate);
    this.indicators = [];
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x3a0d0a, emissive: 0x8a1a12, emissiveIntensity: 0.5, roughness: 0.5,
      });
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), mat);
      dot.position.set(-0.12 + (i % 5) * 0.06, 0.085 - Math.floor(i / 5) * 0.09, 0.125);
      lockGroup.add(dot);
      this.indicators.push(dot);
    }
    this.group.add(lockGroup);
    this.lockGroup = lockGroup;
    this.lockMaterial = metalMat;

    // Tulisan EXIT redup.
    const signMat = new THREE.MeshStandardMaterial({
      color: 0x3a0a06, emissive: 0x9a1c10, emissiveIntensity: 0.9, roughness: 0.6,
    });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 0.04), signMat);
    sign.position.set(0, 2.25, 0.18);
    this.group.add(sign);

    scene.add(this.group);
    const inside = new THREE.Vector3(p.x, 1.0, p.z - 1.1);
    this.position = inside;
    this.radius = 2.6;
    this.enabled = true;
    this.setProgress(0);
  }

  setProgress(count) {
    this.indicators.forEach((dot, index) => {
      const lit = index < count;
      dot.material.emissive.setHex(lit ? 0x2f9a3a : 0x8a1a12);
      dot.material.color.setHex(lit ? 0x1d4a22 : 0x3a0d0a);
      dot.material.emissiveIntensity = lit ? 1.1 : 0.5;
    });
  }

  setUnlocked(unlocked) {
    this.indicators.forEach((dot) => {
      if (unlocked) {
        dot.material.emissive.setHex(0x2f9a3a);
        dot.material.emissiveIntensity = 1.4;
      }
    });
    this.lockMaterial.emissive?.setHex?.(unlocked ? 0x1c4a22 : 0x000000);
  }

  getPrompt(progress) {
    return progress >= 10 ? 'Buka gembok pintu keluar' : `Gembok terkunci (${progress}/10)`;
  }
}

// ----------------------------------------------------------------------------
// Tempat bersembunyi
// ----------------------------------------------------------------------------
export class HideSpot {
  constructor(scene, level, data, index) {
    this.level = level;
    this.data = data;
    this.index = index;
    this.position = data.position.clone();
    this.camera = data.camera.clone();
    this.yaw = data.yaw ?? 0;
    this.radius = data.radius ?? 1.7;
    this.enabled = true;
    this.occupant = null;
  }
}
