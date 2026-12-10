// ============================================================================
// INTERACTABLES: kertas soal 3D, pintu keluar + gembok, dan tempat sembunyi
// ============================================================================

import * as THREE from 'three';
import { makePaperTexture, makeMetalTexture } from './textures.js';

let sharedPaperTexture = null;

function getPaperTexture() {
  if (!sharedPaperTexture) sharedPaperTexture = makePaperTexture();
  return sharedPaperTexture;
}

// ----------------------------------------------------------------------------
// Kertas soal 3D
// Kertas sengaja TIDAK diberi glow / highlight. Ia hanya terlihat saat wadah
// (lemari, laci, kardus, kabinet) tempatnya disembunyikan dibuka pemain.
// ----------------------------------------------------------------------------
export class Paper {
  constructor(scene, level, index) {
    this.scene = scene;
    this.level = level;
    this.index = index;
    this.done = false;
    this.enabled = true;
    this.question = null;
    this.container = null;

    this.group = new THREE.Group();
    this.group.name = `paper-${index}`;

    // Mesh kertas melengkung (plane dengan vertex dimodifikasi).
    const geo = new THREE.PlaneGeometry(0.36, 0.5, 8, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const wave = Math.sin((x + 0.18) * 8.0) * 0.014 + Math.cos((y + 0.25) * 6.0) * 0.01;
      pos.setZ(i, wave);
    }
    geo.computeVertexNormals();
    this.material = new THREE.MeshStandardMaterial({
      map: getPaperTexture(),
      side: THREE.DoubleSide,
      roughness: 1,
      color: 0xd6ccb2,
    });
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.rotation.x = -Math.PI / 2 + 0.12;
    this.mesh.rotation.z = (Math.random() - 0.5) * 0.5;
    this.mesh.position.y = 0.012;
    this.group.add(this.mesh);
    this.group.visible = false;
  }

  /** Menempelkan kertas ke dalam wadah (anchor bisa ikut bergerak). */
  attachTo(anchor, container) {
    this.group.removeFromParent();
    anchor.add(this.group);
    this.group.position.set(0, 0, 0);
    this.group.visible = true;
    this.container = container;
  }

  detach() {
    this.group.removeFromParent();
    this.group.visible = false;
    this.container = null;
  }

  setQuestion(question) {
    this.question = question;
    this.done = false;
    this.enabled = true;
    this.material.color.setHex(0xd6ccb2);
  }

  complete() {
    this.done = true;
    this.enabled = false;
    this.material.color.setHex(0x6d6555);
    this.mesh.rotation.z += 0.2;
  }

  reset() {
    this.done = false;
    this.enabled = true;
    this.material.color.setHex(0xd6ccb2);
  }
}

// ----------------------------------------------------------------------------
// Wadah penyimpan kertas: lemari, laci, kardus, dan kabinet.
// Pemain harus membuka wadah (E) untuk menemukan kertas di dalamnya.
// Tidak ada glow/highlight yang membocorkan lokasi kertas.
// ----------------------------------------------------------------------------
const CONTAINER_LABELS = {
  wardrobe: 'lemari',
  drawer: 'laci',
  crate: 'kardus',
  cabinet: 'lemari kecil',
};

export class Container {
  constructor(scene, level, spot) {
    this.scene = scene;
    this.level = level;
    this.type = spot.type;
    this.label = CONTAINER_LABELS[spot.type] ?? 'wadah';
    this.open = false;
    this.openAmount = 0;
    this.paper = null;

    const p = level.cellToWorld(spot.cell.x, spot.cell.z);
    const forward = new THREE.Vector3(Math.sin(spot.yaw), 0, Math.cos(spot.yaw));
    // Wadah ditempel pada permukaan dinding: separuh badannya "masuk" ke dinding
    // (yang sudah tidak bisa dilewati), separuh terlihat dari dalam ruangan.
    this.group = new THREE.Group();
    this.group.name = `container-${spot.type}-${spot.cell.x}-${spot.cell.z}`;
    this.group.position.set(p.x - forward.x * 0.5, 0, p.z - forward.z * 0.5);
    this.group.rotation.y = spot.yaw;

    this.position = new THREE.Vector3(
      p.x + forward.x * 0.42,
      0.9,
      p.z + forward.z * 0.42
    );
    this.radius = 2.1;

    this.build(level.materials);
    scene.add(this.group);

    const dims = { wardrobe: [1.1, 0.6], drawer: [0.8, 0.55], crate: [0.65, 0.5], cabinet: [0.9, 0.5] }[this.type];
    const [width, depth] = dims;
    const swapped = Math.abs(Math.sin(spot.yaw)) > 0.5;
    const halfX = (swapped ? depth : width) / 2;
    const halfZ = (swapped ? width : depth) / 2;
    const cx = this.group.position.x;
    const cz = this.group.position.z;
    level.addCollider(cx - halfX, cx + halfX, cz - halfZ, cz + halfZ);
    level.blockNav(cx - halfX, cx + halfX, cz - halfZ, cz + halfZ);
  }

  box(material, w, h, d, x, y, z, parent = this.group) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  build(materials) {
    const wood = materials.wood;
    const dark = materials.darkWood;
    const metal = materials.metal;

    if (this.type === 'wardrobe') {
      this.box(wood, 1.1, 1.9, 0.06, 0, 0.95, -0.22);
      this.box(wood, 0.06, 1.9, 0.5, -0.52, 0.95, 0);
      this.box(wood, 0.06, 1.9, 0.5, 0.52, 0.95, 0);
      this.box(wood, 1.1, 0.06, 0.5, 0, 1.9, 0);
      this.box(wood, 1.1, 0.06, 0.5, 0, 0.03, 0);
      this.box(dark, 1.0, 0.04, 0.42, 0, 1.0, 0);
      this.doorL = new THREE.Group();
      this.doorL.position.set(-0.52, 0.95, 0.26);
      this.group.add(this.doorL);
      this.box(wood, 0.52, 1.8, 0.05, 0.26, 0, 0, this.doorL);
      this.box(metal, 0.03, 0.14, 0.04, 0.48, 0, 0.04, this.doorL);
      this.doorR = new THREE.Group();
      this.doorR.position.set(0.52, 0.95, 0.26);
      this.group.add(this.doorR);
      this.box(wood, 0.52, 1.8, 0.05, -0.26, 0, 0, this.doorR);
      this.box(metal, 0.03, 0.14, 0.04, -0.48, 0, 0.04, this.doorR);
      this.paperAnchor = new THREE.Group();
      this.paperAnchor.position.set(0, 1.03, 0.1);
      this.group.add(this.paperAnchor);
    }

    if (this.type === 'drawer') {
      this.box(wood, 0.8, 0.05, 0.5, 0, 0.9, 0);
      this.box(wood, 0.8, 0.05, 0.5, 0, 0.02, 0);
      this.box(wood, 0.05, 0.9, 0.5, -0.375, 0.45, 0);
      this.box(wood, 0.05, 0.9, 0.5, 0.375, 0.45, 0);
      this.box(wood, 0.8, 0.9, 0.05, 0, 0.45, -0.22);
      // Laci bawah (statis)
      this.box(wood, 0.7, 0.22, 0.04, 0, 0.26, 0.25);
      this.box(metal, 0.18, 0.03, 0.03, 0, 0.26, 0.28);
      // Laci atas (dapat ditarik)
      this.drawer = new THREE.Group();
      this.drawer.position.set(0, 0.62, 0);
      this.group.add(this.drawer);
      this.box(wood, 0.72, 0.24, 0.04, 0, 0, 0.25, this.drawer);
      this.box(wood, 0.05, 0.2, 0.44, -0.34, -0.02, 0.02, this.drawer);
      this.box(wood, 0.05, 0.2, 0.44, 0.34, -0.02, 0.02, this.drawer);
      this.box(wood, 0.66, 0.03, 0.44, 0, -0.1, 0.02, this.drawer);
      this.box(metal, 0.18, 0.03, 0.03, 0, 0, 0.29, this.drawer);
      this.paperAnchor = new THREE.Group();
      this.paperAnchor.position.set(0, -0.06, 0.02);
      this.drawer.add(this.paperAnchor);
    }

    if (this.type === 'crate') {
      const cardboard = new THREE.MeshStandardMaterial({ color: 0x7a5a36, roughness: 1 });
      this.box(cardboard, 0.65, 0.5, 0.05, 0, 0.25, -0.22);
      this.box(cardboard, 0.65, 0.5, 0.05, 0, 0.25, 0.22);
      this.box(cardboard, 0.05, 0.5, 0.44, -0.32, 0.25, 0);
      this.box(cardboard, 0.05, 0.5, 0.44, 0.32, 0.25, 0);
      this.box(cardboard, 0.65, 0.05, 0.44, 0, 0.03, 0);
      this.lid = new THREE.Group();
      this.lid.position.set(0, 0.5, -0.22);
      this.group.add(this.lid);
      this.box(cardboard, 0.65, 0.04, 0.46, 0, 0, 0.23, this.lid);
      this.box(dark, 0.5, 0.02, 0.02, 0, 0.02, 0.3, this.lid);
      this.paperAnchor = new THREE.Group();
      this.paperAnchor.position.set(0, 0.2, 0);
      this.group.add(this.paperAnchor);
    }

    if (this.type === 'cabinet') {
      this.box(wood, 0.9, 1.3, 0.05, 0, 0.65, -0.2);
      this.box(wood, 0.05, 1.3, 0.45, -0.43, 0.65, 0);
      this.box(wood, 0.05, 1.3, 0.45, 0.43, 0.65, 0);
      this.box(wood, 0.9, 0.05, 0.45, 0, 1.3, 0);
      this.box(wood, 0.9, 0.05, 0.45, 0, 0.03, 0);
      this.box(dark, 0.82, 0.04, 0.38, 0, 0.7, 0);
      this.cabinetDoor = new THREE.Group();
      this.cabinetDoor.position.set(-0.43, 0.65, 0.23);
      this.group.add(this.cabinetDoor);
      this.box(wood, 0.86, 1.2, 0.04, 0.43, 0, 0, this.cabinetDoor);
      this.box(metal, 0.03, 0.12, 0.03, 0.8, 0, 0.03, this.cabinetDoor);
      this.paperAnchor = new THREE.Group();
      this.paperAnchor.position.set(0, 0.73, 0.1);
      this.group.add(this.paperAnchor);
    }
  }

  setPaper(paper) {
    this.clearPaper();
    this.paper = paper;
    paper.attachTo(this.paperAnchor, this);
  }

  clearPaper() {
    if (this.paper) this.paper.detach();
    this.paper = null;
  }

  toggle() {
    this.open = !this.open;
  }

  forceClose() {
    this.open = false;
    this.openAmount = 0;
    this.applyOpen();
  }

  getPrompt() {
    if (!this.open) return `Buka ${this.label}`;
    if (this.paper && this.paper.enabled && !this.paper.done) return 'Baca soal';
    return `Tutup ${this.label}`;
  }

  applyOpen() {
    const a = this.openAmount;
    if (this.doorL) {
      this.doorL.rotation.y = a * 1.35;
      this.doorR.rotation.y = -a * 1.35;
    }
    if (this.drawer) this.drawer.position.z = a * 0.34;
    if (this.lid) this.lid.rotation.x = -a * 1.5;
    if (this.cabinetDoor) this.cabinetDoor.rotation.y = -a * 1.4;
  }

  update(dt) {
    const target = this.open ? 1 : 0;
    const diff = target - this.openAmount;
    if (Math.abs(diff) > 0.0001) {
      this.openAmount += Math.sign(diff) * Math.min(Math.abs(diff), dt * 3.5);
      this.applyOpen();
    }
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
    this.door = data.door ?? null;
    this.doorOpen = data.doorOpen ?? 0.55;
    this.doorClosed = data.doorClosed ?? 0.06;
  }

  setDoor(closed) {
    if (this.door) this.door.rotation.y = closed ? this.doorClosed : this.doorOpen;
  }
}
