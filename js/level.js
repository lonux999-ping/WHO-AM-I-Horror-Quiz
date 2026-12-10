// ============================================================================
// LEVEL: rumah tua, collision, waypoint/pathfinding, dan pencahayaan
// ----------------------------------------------------------------------------
// Denah dibuat dari grid 29 x 21 (1 sel = 1 meter).
//   #  dinding
//   .  lantai
// Pintu antar-ruangan hanyalah celah pada dinding (tanpa sel dinding).
// Grid dipakai untuk: collision pemain, line-of-sight hantu, dan pathfinding
// (BFS) hantu. Furnitur besar juga memblokir navigasi hantu.
// ============================================================================

import * as THREE from 'three';
import {
  makeWallpaperTexture,
  makeWoodFloorTexture,
  makeCeilingTexture,
  makeTileTexture,
  makeFurnitureWoodTexture,
  makeWindowTexture,
  makeMetalTexture,
} from './textures.js';

export const COLS = 29;
export const ROWS = 21;
export const CELL = 1;
const ORIGIN_X = (COLS - 1) / 2;
const ORIGIN_Z = (ROWS - 1) / 2;
const WALL_HEIGHT = 3;

/** Membangun grid denah rumah + daftar pintu (celah dinding). */
function buildGrid() {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  const doorways = [];
  const set = (x, z, value = 1) => {
    if (x >= 0 && x < COLS && z >= 0 && z < ROWS) grid[z][x] = value;
  };
  for (let x = 0; x < COLS; x++) {
    set(x, 0);
    set(x, ROWS - 1);
  }
  for (let z = 0; z < ROWS; z++) {
    set(0, z);
    set(COLS - 1, z);
  }
  const wallV = (x, z1, z2, gaps = []) => {
    for (let z = z1; z <= z2; z++) {
      if (gaps.includes(z)) {
        doorways.push({ x, z, orientation: 'v' });
      } else {
        set(x, z);
      }
    }
  };
  const wallH = (z, x1, x2, gaps = []) => {
    for (let x = x1; x <= x2; x++) {
      if (gaps.includes(x)) {
        doorways.push({ x, z, orientation: 'h' });
      } else {
        set(x, z);
      }
    }
  };

  // Dinding pemisah koridor tengah dengan kamar kiri/kanan.
  wallV(11, 1, 19, [4, 11, 17]);
  wallV(17, 1, 19, [4, 11, 17]);
  // Pembagi kamar sisi kiri (gudang / kamar tidur / ruang keluarga).
  wallH(6, 1, 10, [4]);
  wallH(14, 1, 10, [4]);
  // Pembagi kamar sisi kanan (kamar mandi / dapur / ruang makan).
  wallH(6, 18, 27, [24]);
  wallH(14, 18, 27, [24]);
  // Pembagi koridor: aula utara dan foyer selatan.
  wallH(10, 12, 16, [14]);

  return { grid, doorways };
}

export class Level {
  constructor(scene, { shadows = true, quality = 'high' } = {}) {
    this.scene = scene;
    this.quality = quality;
    const built = buildGrid();
    this.grid = built.grid;
    this.doorways = built.doorways;
    this.colliders = [];
    this.navBlocked = new Set();
    this.flickerLights = [];
    this.group = new THREE.Group();
    this.group.name = 'level';
    scene.add(this.group);

    // Lokasi wadah (lemari/laci/kardus/kabinet) tempat kertas disembunyikan.
    // Setiap sesi, 10 dari 16 wadah diisi kertas secara acak. yaw = arah bukaan.
    this.containerSpots = [
      { cell: { x: 7, z: 5 }, type: 'crate', yaw: Math.PI },
      { cell: { x: 1, z: 3 }, type: 'drawer', yaw: Math.PI / 2 },
      { cell: { x: 1, z: 8 }, type: 'wardrobe', yaw: Math.PI / 2 },
      { cell: { x: 8, z: 13 }, type: 'drawer', yaw: Math.PI },
      { cell: { x: 1, z: 17 }, type: 'cabinet', yaw: Math.PI / 2 },
      { cell: { x: 9, z: 19 }, type: 'crate', yaw: Math.PI },
      { cell: { x: 18, z: 4 }, type: 'cabinet', yaw: Math.PI / 2 },
      { cell: { x: 27, z: 3 }, type: 'crate', yaw: -Math.PI / 2 },
      { cell: { x: 18, z: 9 }, type: 'drawer', yaw: Math.PI / 2 },
      { cell: { x: 25, z: 13 }, type: 'crate', yaw: Math.PI },
      { cell: { x: 18, z: 16 }, type: 'cabinet', yaw: Math.PI / 2 },
      { cell: { x: 27, z: 15 }, type: 'drawer', yaw: -Math.PI / 2 },
      { cell: { x: 12, z: 19 }, type: 'drawer', yaw: Math.PI },
      { cell: { x: 16, z: 12 }, type: 'crate', yaw: -Math.PI / 2 },
      { cell: { x: 12, z: 2 }, type: 'cabinet', yaw: Math.PI / 2 },
      { cell: { x: 16, z: 9 }, type: 'wardrobe', yaw: -Math.PI / 2 },
    ];
    this.playerSpawnCell = { x: 14, z: 18 };
    this.enemySpawnCell = { x: 14, z: 3 };
    this.exitDoorCell = { x: 14, z: 20 };
    this.hideSpots = [];

    this.shadows = shadows;
    this.buildMaterials();
    this.buildShell();
    this.buildDoorFrames();
    this.buildWindows();
    this.buildFurniture();
    this.buildLights();
    this.buildDust();
  }

  // --------------------------------------------------------------------------
  // Konversi koordinat
  // --------------------------------------------------------------------------
  cellToWorld(cx, cz) {
    return { x: (cx - ORIGIN_X) * CELL, z: (cz - ORIGIN_Z) * CELL };
  }

  worldToCell(x, z) {
    return { x: Math.round(x / CELL + ORIGIN_X), z: Math.round(z / CELL + ORIGIN_Z) };
  }

  isInside(cx, cz) {
    return cx >= 0 && cx < COLS && cz >= 0 && cz < ROWS;
  }

  isWallCell(cx, cz) {
    if (!this.isInside(cx, cz)) return true;
    return this.grid[cz][cx] === 1;
  }

  isWalkable(cx, cz) {
    if (this.isWallCell(cx, cz)) return false;
    return !this.navBlocked.has(`${cx},${cz}`);
  }

  randomWalkableCell() {
    for (let attempt = 0; attempt < 400; attempt++) {
      const x = Math.floor(Math.random() * COLS);
      const z = Math.floor(Math.random() * ROWS);
      if (this.isWalkable(x, z)) return { x, z };
    }
    return { ...this.playerSpawnCell };
  }

  // --------------------------------------------------------------------------
  // Material
  // --------------------------------------------------------------------------
  buildMaterials() {
    this.materials = {
      wall: new THREE.MeshStandardMaterial({
        map: makeWallpaperTexture(), roughness: 0.95, metalness: 0.0, color: 0x8d8574,
      }),
      floor: new THREE.MeshStandardMaterial({
        map: makeWoodFloorTexture(), roughness: 0.9, metalness: 0.0, color: 0x9a8c7c,
      }),
      ceiling: new THREE.MeshStandardMaterial({
        map: makeCeilingTexture(), roughness: 1, color: 0x7c786e,
      }),
      tile: new THREE.MeshStandardMaterial({
        map: makeTileTexture(), roughness: 0.8, color: 0x8f9a90,
      }),
      wood: new THREE.MeshStandardMaterial({
        map: makeFurnitureWoodTexture(), roughness: 0.85, color: 0x9c8874,
      }),
      darkWood: new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.9 }),
      fabric: new THREE.MeshStandardMaterial({ color: 0x3d3830, roughness: 1 }),
      dirtyFabric: new THREE.MeshStandardMaterial({ color: 0x4b4436, roughness: 1 }),
      metal: new THREE.MeshStandardMaterial({
        map: makeMetalTexture(), roughness: 0.55, metalness: 0.7, color: 0x9a9088,
      }),
      window: new THREE.MeshStandardMaterial({
        map: makeWindowTexture(), emissive: 0x39464c, emissiveIntensity: 0.55, roughness: 0.4,
      }),
      black: new THREE.MeshStandardMaterial({ color: 0x0b0a09, roughness: 1 }),
      porcelain: new THREE.MeshStandardMaterial({ color: 0x9a9c94, roughness: 0.35 }),
      paperProp: new THREE.MeshStandardMaterial({ color: 0xbdb391, roughness: 1, side: THREE.DoubleSide }),
    };
  }

  addCollider(minX, maxX, minZ, maxZ) {
    this.colliders.push({ minX, maxX, minZ, maxZ });
  }

  /** Menandai sel yang tertutup furnitur agar tidak dilewati hantu. */
  blockNav(minX, maxX, minZ, maxZ) {
    const c1 = this.worldToCell(minX, minZ);
    const c2 = this.worldToCell(maxX, maxZ);
    for (let z = Math.min(c1.z, c2.z); z <= Math.max(c1.z, c2.z); z++) {
      for (let x = Math.min(c1.x, c2.x); x <= Math.max(c1.x, c2.x); x++) {
        const p = this.cellToWorld(x, z);
        if (p.x >= minX - 0.1 && p.x <= maxX + 0.1 && p.z >= minZ - 0.1 && p.z <= maxZ + 0.1) {
          this.navBlocked.add(`${x},${z}`);
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // Bangunan utama
  // --------------------------------------------------------------------------
  buildShell() {
    const width = COLS * CELL;
    const depth = ROWS * CELL;

    // Lantai kayu
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), this.materials.floor);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.group.add(floor);

    // Lantai ubin untuk kamar mandi (area kanan-atas)
    const bathCenter = this.cellToWorld(22.5, 3);
    const bathFloor = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), this.materials.tile);
    bathFloor.rotation.x = -Math.PI / 2;
    bathFloor.position.set(bathCenter.x, 0.012, bathCenter.z);
    bathFloor.receiveShadow = true;
    this.group.add(bathFloor);

    // Plafon
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), this.materials.ceiling);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = WALL_HEIGHT;
    ceiling.receiveShadow = true;
    this.group.add(ceiling);

    // Dinding memakai InstancedMesh (satu draw call untuk semua sel dinding).
    const wallCells = [];
    for (let z = 0; z < ROWS; z++) {
      for (let x = 0; x < COLS; x++) {
        if (this.grid[z][x] === 1) wallCells.push({ x, z });
      }
    }
    const wallGeo = new THREE.BoxGeometry(CELL, WALL_HEIGHT, CELL);
    const walls = new THREE.InstancedMesh(wallGeo, this.materials.wall, wallCells.length);
    walls.castShadow = true;
    walls.receiveShadow = true;
    const dummy = new THREE.Object3D();
    wallCells.forEach((cell, index) => {
      const p = this.cellToWorld(cell.x, cell.z);
      dummy.position.set(p.x, WALL_HEIGHT / 2, p.z);
      dummy.updateMatrix();
      walls.setMatrixAt(index, dummy.matrix);
      this.addCollider(p.x - 0.5, p.x + 0.5, p.z - 0.5, p.z + 0.5);
    });
    walls.instanceMatrix.needsUpdate = true;
    this.group.add(walls);

    // Papan skirting gelap di tepi bawah dinding (detail visual murah).
    const skirtMat = this.materials.darkWood;
    for (let z = 1; z < ROWS - 1; z++) {
      for (let x = 1; x < COLS - 1; x++) {
        if (this.grid[z][x] === 1) continue;
        const p = this.cellToWorld(x, z);
        const neighbors = [
          [0, -1, 1.0, 0.06], [0, 1, 1.0, 0.06], [-1, 0, 0.06, 1.0], [1, 0, 0.06, 1.0],
        ];
        for (const [dx, dz, w, d] of neighbors) {
          if (this.isWallCell(x + dx, z + dz)) {
            const skirt = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), skirtMat);
            skirt.position.set(p.x + dx * 0.47, 0.09, p.z + dz * 0.47);
            skirt.receiveShadow = true;
            this.group.add(skirt);
          }
        }
      }
    }
  }

  buildDoorFrames() {
    for (const door of this.doorways) {
      const p = this.cellToWorld(door.x, door.z);
      const vertical = door.orientation === 'v'; // celah pada dinding vertikal
      const frameMat = this.materials.darkWood;
      if (vertical) {
        for (const dz of [-0.5, 0.5]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.35, 0.12), frameMat);
          post.position.set(p.x, 1.175, p.z + dz);
          post.castShadow = true;
          this.group.add(post);
        }
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.15, 1.0), frameMat);
        lintel.position.set(p.x, 2.35, p.z);
        this.group.add(lintel);
      } else {
        for (const dx of [-0.5, 0.5]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.35, 0.12), frameMat);
          post.position.set(p.x + dx, 1.175, p.z);
          post.castShadow = true;
          this.group.add(post);
        }
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.15, 0.12), frameMat);
        lintel.position.set(p.x, 2.35, p.z);
        this.group.add(lintel);
      }
    }
  }

  buildWindows() {
    // [sel x, sel z, sisi dinding]
    const windows = [
      { x: 5, z: 0, side: 'north' }, { x: 23, z: 0, side: 'north' },
      { x: 5, z: 20, side: 'south' }, { x: 23, z: 20, side: 'south' },
      { x: 0, z: 8, side: 'west' }, { x: 28, z: 8, side: 'east' },
      { x: 28, z: 16, side: 'east' },
    ];
    const geo = new THREE.PlaneGeometry(1.5, 1.5);
    for (const win of windows) {
      const p = this.cellToWorld(win.x, win.z);
      const mesh = new THREE.Mesh(geo, this.materials.window);
      let x = p.x;
      let z = p.z;
      let rotY = 0;
      if (win.side === 'north') { z = p.z + 0.52; rotY = 0; }
      if (win.side === 'south') { z = p.z - 0.52; rotY = Math.PI; }
      if (win.side === 'west') { x = p.x + 0.52; rotY = Math.PI / 2; }
      if (win.side === 'east') { x = p.x - 0.52; rotY = -Math.PI / 2; }
      mesh.position.set(x, 1.7, z);
      mesh.rotation.y = rotY;
      this.group.add(mesh);
      // Papan penutup jendela
      for (let i = 0; i < 2; i++) {
        const board = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.08), this.materials.darkWood);
        board.position.copy(mesh.position);
        board.position.y = 1.35 + i * 0.7;
        board.rotation.y = rotY;
        board.translateZ(0.04);
        board.rotation.z = (Math.random() - 0.5) * 0.2;
        this.group.add(board);
      }
    }
  }

  // --------------------------------------------------------------------------
  // Furnitur
  // --------------------------------------------------------------------------
  addBox(cx, cz, w, d, h, material, { collide = true, y = 0, castShadow = true } = {}) {
    const p = this.cellToWorld(cx, cz);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(p.x, y + h / 2, p.z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    if (collide) {
      this.addCollider(p.x - w / 2, p.x + w / 2, p.z - d / 2, p.z + d / 2);
      this.blockNav(p.x - w / 2, p.x + w / 2, p.z - d / 2, p.z + d / 2);
    }
    return mesh;
  }

  addTable(cx, cz, w, d, h = 0.8) {
    const p = this.cellToWorld(cx, cz);
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, d), this.materials.wood);
    top.position.set(p.x, h, p.z);
    top.castShadow = true;
    top.receiveShadow = true;
    this.group.add(top);
    const legGeo = new THREE.BoxGeometry(0.1, h, 0.1);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, this.materials.darkWood);
        leg.position.set(p.x + sx * (w / 2 - 0.12), h / 2, p.z + sz * (d / 2 - 0.12));
        leg.castShadow = true;
        this.group.add(leg);
      }
    }
    this.addCollider(p.x - w / 2, p.x + w / 2, p.z - d / 2, p.z + d / 2);
    this.blockNav(p.x - w / 2, p.x + w / 2, p.z - d / 2, p.z + d / 2);
    return top;
  }

  addChair(cx, cz) {
    const p = this.cellToWorld(cx, cz);
    const chair = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.55), this.materials.wood);
    seat.position.y = 0.48;
    chair.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.07), this.materials.wood);
    back.position.set(0, 0.8, -0.24);
    chair.add(back);
    const legGeo = new THREE.BoxGeometry(0.06, 0.48, 0.06);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, this.materials.darkWood);
        leg.position.set(sx * 0.22, 0.24, sz * 0.22);
        chair.add(leg);
      }
    }
    chair.position.set(p.x, 0, p.z);
    chair.rotation.y = Math.random() * Math.PI;
    chair.traverse((child) => { child.castShadow = true; child.receiveShadow = true; });
    this.group.add(chair);
    this.addCollider(p.x - 0.32, p.x + 0.32, p.z - 0.32, p.z + 0.32);
  }

  addWardrobe(cx, cz, { width = 1.3, depth = 1.1, height = 2.2, opening = 'west' } = {}) {
    const p = this.cellToWorld(cx, cz);
    const group = new THREE.Group();
    group.position.set(p.x, 0, p.z);
    const mat = this.materials.wood;
    const panels = [];
    // Panel belakang, samping, atas, bawah, pintu setengah terbuka.
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, height, depth), mat);
    back.position.set(width / 2, height / 2, 0);
    panels.push(back);
    for (const sz of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.08), mat);
      side.position.set(0, height / 2, sz * depth / 2);
      panels.push(side);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, depth), mat);
    top.position.set(0, height, 0);
    panels.push(top);
    const bottom = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, depth), mat);
    bottom.position.set(0, 0.04, 0);
    panels.push(bottom);
    // Pintu kiri (setengah terbuka; bisa ditutup saat pemain bersembunyi)
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.06, height - 0.1, depth - 0.05), mat);
    door.position.set(-width / 2 + 0.1, height / 2, 0);
    door.rotation.y = 0.55;
    panels.push(door);
    // Gantungan baju
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, depth - 0.2, 6), this.materials.metal);
    rod.rotation.x = Math.PI / 2;
    rod.position.set(0, height - 0.25, 0);
    panels.push(rod);
    panels.forEach((mesh) => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    });
    this.group.add(group);
    this.addCollider(p.x - width / 2, p.x + width / 2, p.z - depth / 2, p.z + depth / 2);
    this.blockNav(p.x - width / 2, p.x + width / 2, p.z - depth / 2, p.z + depth / 2);
    // Titik interaksi di depan pintu (sisi barat), kamera di dalam lemari.
    const interact = new THREE.Vector3(p.x - width / 2 - 0.55, 1.2, p.z);
    const camera = new THREE.Vector3(p.x - 0.15, 1.45, p.z);
    this.hideSpots.push({
      type: 'hide',
      label: 'Masuk ke lemari',
      exitLabel: 'Keluar dari lemari',
      position: interact,
      camera,
      yaw: Math.PI / 2,
      radius: 1.6,
      enabled: true,
      door,
      doorOpen: 0.55,
      doorClosed: 0.06,
    });
    return group;
  }

  buildFurniture() {
    const m = this.materials;
    // ---------------- Ruang keluarga (kiri bawah) ----------------
    // Sofa menghadap utara, di dekat dinding selatan.
    this.addBox(3.4, 18.6, 3.2, 1.0, 0.55, m.fabric);
    this.addBox(3.4, 19.05, 3.2, 0.26, 0.95, m.fabric, { collide: false });
    this.addBox(1.9, 18.6, 0.26, 1.0, 0.8, m.fabric, { collide: false });
    this.addBox(4.9, 18.6, 0.26, 1.0, 0.8, m.fabric, { collide: false });
    this.addTable(3.4, 15.6, 1.7, 1.0, 0.5);
    this.addBox(9.2, 15.5, 0.9, 1.6, 0.9, m.wood); // lemari TV
    this.addBox(9.2, 15.5, 0.08, 1.1, 0.7, m.black, { collide: false, y: 0.95 }); // TV
    this.addBox(7.5, 19.2, 1.8, 0.7, 0.5, m.darkWood); // bangku lorong
    this.addBox(3.4, 17.1, 2.6, 1.7, 0.025, m.dirtyFabric, { collide: false, y: 0.02, castShadow: false }); // karpet

    // ---------------- Kamar tidur (kiri tengah) ----------------
    this.addBox(3.2, 9.2, 2.3, 2.9, 0.5, m.darkWood); // ranjang
    this.addBox(3.2, 9.2, 2.1, 2.7, 0.25, m.dirtyFabric, { collide: false, y: 0.5 }); // kasur
    this.addBox(3.2, 8.2, 1.9, 0.55, 0.18, m.fabric, { collide: false, y: 0.78 }); // bantal
    this.addBox(5.1, 8.3, 0.7, 0.7, 0.55, m.wood); // meja samping
    this.addWardrobe(9.0, 7.9, { opening: 'west' });
    this.addBox(7.0, 12.4, 1.6, 0.8, 1.1, m.wood); // lemari rendah

    // ---------------- Dapur (kanan tengah) ----------------
    this.addBox(22.0, 7.7, 7.6, 0.75, 0.9, m.wood); // counter utara
    this.addBox(26.3, 10.0, 0.8, 3.6, 0.9, m.wood); // counter timur
    this.addBox(19.2, 7.7, 0.8, 0.75, 0.9, m.porcelain); // wastafel
    this.addTable(22.5, 11.4, 1.8, 1.1, 0.82);
    this.addBox(26.4, 12.4, 0.9, 0.9, 1.9, m.metal); // kulkas
    this.addChair(21.4, 11.4);
    this.addChair(23.6, 11.4);

    // ---------------- Kamar mandi (kanan atas) ----------------
    this.addBox(25.0, 2.4, 1.9, 2.7, 0.6, m.porcelain); // bak mandi
    this.addBox(25.0, 2.4, 1.5, 2.3, 0.1, m.black, { collide: false, y: 0.6 }); // air gelap
    this.addBox(19.4, 1.7, 1.3, 0.6, 0.9, m.porcelain); // wastafel
    this.addBox(19.4, 1.35, 1.2, 0.05, 0.9, m.metal, { collide: false, y: 1.0 }); // cermin
    this.addBox(22.6, 4.6, 0.8, 0.5, 0.4, m.porcelain); // toilet
    this.addBox(22.6, 4.35, 0.6, 0.2, 0.5, m.porcelain, { collide: false, y: 0.4 });

    // ---------------- Ruang makan (kanan bawah) ----------------
    this.addTable(23.8, 17.2, 4.0, 1.3, 0.8);
    for (const x of [22.4, 24.0, 25.6]) {
      this.addChair(x, 16.2);
      this.addChair(x, 18.2);
    }
    this.addBox(20.0, 18.8, 1.4, 0.5, 1.7, m.wood); // bufet

    // ---------------- Gudang (kiri atas) ----------------
    this.addBox(2.4, 1.6, 3.0, 0.55, 2.0, m.wood); // rak
    this.addBox(2.4, 1.6, 3.0, 0.45, 0.06, m.darkWood, { collide: false, y: 0.7 });
    this.addBox(2.4, 1.6, 3.0, 0.45, 0.06, m.darkWood, { collide: false, y: 1.4 });
    this.addBox(6.2, 2.2, 1.0, 1.0, 0.8, m.wood); // kardus
    this.addBox(7.4, 1.6, 0.8, 0.8, 0.6, m.wood);
    this.addBox(9.2, 4.6, 1.0, 1.7, 2.0, m.wood); // lemari penyimpanan
    // Lemari kedua sebagai tempat sembunyi
    this.addWardrobe(9.0, 2.5, { width: 1.1, depth: 1.0, height: 2.0 });

    // ---------------- Aula utara / koridor ----------------
    this.addBox(14.0, 2.2, 1.8, 0.8, 0.8, m.wood); // meja belajar
    this.addBox(14.0, 2.6, 0.6, 0.4, 0.5, m.darkWood, { collide: false, y: 0.8 }); // kursi
    this.addBox(12.4, 6.4, 0.8, 2.0, 2.1, m.wood); // rak buku
    this.addBox(12.4, 6.4, 0.7, 1.8, 0.05, m.darkWood, { collide: false, y: 1.0 });
    this.addBox(12.4, 6.4, 0.7, 1.8, 0.05, m.darkWood, { collide: false, y: 1.6 });

    // ---------------- Foyer ----------------
    this.addBox(12.4, 14.2, 0.9, 1.5, 0.85, m.wood); // meja konsol
    this.addBox(16.2, 18.4, 0.5, 0.5, 1.9, m.darkWood); // rak mantel
    // Jam dinding rusak
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 16), m.darkWood);
    const clockPos = this.cellToWorld(16.2, 13.0);
    clock.position.set(clockPos.x, 2.1, clockPos.z);
    clock.rotation.x = Math.PI / 2;
    this.group.add(clock);

    // Pintu-pintu kayu yang setengah terbuka di beberapa ruangan
    this.addDoorProp(11, 4, 'v');
    this.addDoorProp(17, 11, 'v');
    this.addDoorProp(4, 14, 'h');
  }

  addDoorProp(cx, cz, orientation) {
    const p = this.cellToWorld(cx, cz);
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(orientation === 'v' ? 0.08 : 0.92, 2.2, orientation === 'v' ? 0.92 : 0.08),
      this.materials.wood
    );
    door.castShadow = true;
    door.position.set(p.x + (orientation === 'v' ? -0.25 : -0.45), 1.1, p.z + (orientation === 'v' ? -0.45 : -0.25));
    door.rotation.y = orientation === 'v' ? 0.7 : 0.2;
    this.group.add(door);
  }

  // --------------------------------------------------------------------------
  // Cahaya
  // --------------------------------------------------------------------------
  buildLights() {
    this.scene.add(new THREE.HemisphereLight(0x2c3036, 0x0a0806, 0.7));
    this.scene.add(new THREE.AmbientLight(0x1a1712, 0.95));

    // Cahaya bulan dari jendela (satu-satunya cahaya yang membayangi).
    const moon = new THREE.DirectionalLight(0x6f8291, 0.55);
    moon.position.set(-14, 16, -10);
    moon.target.position.set(0, 0, 0);
    if (this.shadows) {
      moon.castShadow = true;
      moon.shadow.mapSize.set(this.quality === 'low' ? 512 : this.quality === 'medium' ? 1024 : 2048, this.quality === 'low' ? 512 : this.quality === 'medium' ? 1024 : 2048);
      moon.shadow.camera.left = -20;
      moon.shadow.camera.right = 20;
      moon.shadow.camera.top = 20;
      moon.shadow.camera.bottom = -20;
      moon.shadow.camera.near = 1;
      moon.shadow.camera.far = 50;
      moon.shadow.bias = -0.0008;
    }
    this.scene.add(moon);
    this.scene.add(moon.target);
    this.moon = moon;

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffdda0, emissive: 0xffbb55, emissiveIntensity: 1.4, roughness: 0.5,
    });
    const bulbGeo = new THREE.SphereGeometry(0.06, 8, 6);
    const wireGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.45, 4);
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0a });

    const lights = [
      { x: 5, z: 17.5, color: 0xffb466, intensity: 16, flicker: 0.5, base: 16 },
      { x: 5, z: 10, color: 0xffc07a, intensity: 11, flicker: 0.8, base: 11 },
      { x: 22, z: 10, color: 0xffd39a, intensity: 13, flicker: 0.35, base: 13 },
      { x: 22.5, z: 3, color: 0xbfe0d6, intensity: 9, flicker: 0.9, base: 9 },
      { x: 22, z: 17, color: 0xffb066, intensity: 12, flicker: 0.45, base: 12 },
      { x: 5, z: 3, color: 0xffcf8a, intensity: 8, flicker: 0.7, base: 8 },
      { x: 14, z: 5, color: 0xffc98a, intensity: 10, flicker: 0.3, base: 10 },
      { x: 14, z: 16, color: 0xffb87a, intensity: 12, flicker: 0.5, base: 12 },
      { x: 16, z: 12.5, color: 0xffb070, intensity: 6, flicker: 0.85, base: 6 },
    ];

    for (const config of lights) {
      const p = this.cellToWorld(config.x, config.z);
      const light = new THREE.PointLight(config.color, config.intensity, 11, 2);
      light.position.set(p.x, 2.62, p.z);
      this.scene.add(light);
      this.flickerLights.push({
        light, base: config.base, flicker: config.flicker, phase: Math.random() * 100,
      });
      // Kabel + bohlam
      const wire = new THREE.Mesh(wireGeo, wireMat);
      wire.position.set(p.x, 2.82, p.z);
      this.group.add(wire);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(p.x, 2.58, p.z);
      this.group.add(bulb);
    }

    // Sedikit cahaya merah di dekat pintu keluar agar mudah ditemukan kembali.
    const exitPos = this.cellToWorld(this.exitDoorCell.x, this.exitDoorCell.z);
    const exitLight = new THREE.PointLight(0x8a2018, 4, 6, 2);
    exitLight.position.set(exitPos.x, 2.0, exitPos.z - 1.5);
    this.scene.add(exitLight);
  }

  buildDust() {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * (COLS - 2);
      positions[i * 3 + 1] = Math.random() * 2.8 + 0.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * (ROWS - 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0x9a8f77, size: 0.025, transparent: true, opacity: 0.5, depthWrite: false,
    });
    this.dust = new THREE.Points(geo, mat);
    this.group.add(this.dust);
  }

  // --------------------------------------------------------------------------
  // Collision & navigasi
  // --------------------------------------------------------------------------
  collidesAt(x, z, radius) {
    for (const box of this.colliders) {
      if (x + radius > box.minX && x - radius < box.maxX && z + radius > box.minZ && z - radius < box.maxZ) {
        return true;
      }
    }
    return false;
  }

  /** Menggeser posisi (Vector3) dengan collision per-sumbu. */
  moveCircle(position, dx, dz, radius = 0.3) {
    const nextX = position.x + dx;
    if (!this.collidesAt(nextX, position.z, radius)) position.x = nextX;
    const nextZ = position.z + dz;
    if (!this.collidesAt(position.x, nextZ, radius)) position.z = nextZ;
  }

  /** Line-of-sight memakai sampling grid dinding. */
  hasLineOfSight(ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.001) return true;
    const steps = Math.ceil(distance / 0.18);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = ax + dx * t;
      const z = az + dz * t;
      const cell = this.worldToCell(x, z);
      if (this.isWallCell(cell.x, cell.z)) return false;
    }
    return true;
  }

  /** BFS pada grid. Mengembalikan array {x,z} dari start ke goal (termasuk start). */
  findPath(start, goal) {
    if (!this.isWalkable(start.x, start.z) || !this.isWalkable(goal.x, goal.z)) return [];
    const key = (x, z) => z * COLS + x;
    const startKey = key(start.x, start.z);
    const goalKey = key(goal.x, goal.z);
    if (startKey === goalKey) return [{ ...start }];
    const queue = [{ ...start }];
    const visited = new Set([startKey]);
    const prev = new Map();
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let found = false;
    while (queue.length) {
      const cur = queue.shift();
      for (const [dx, dz] of dirs) {
        const nx = cur.x + dx;
        const nz = cur.z + dz;
        const nk = key(nx, nz);
        if (visited.has(nk) || !this.isWalkable(nx, nz)) continue;
        visited.add(nk);
        prev.set(nk, { x: cur.x, z: cur.z });
        if (nk === goalKey) { found = true; break; }
        queue.push({ x: nx, z: nz });
      }
      if (found) break;
    }
    if (!found) return [];
    const path = [];
    let node = { ...goal };
    while (node) {
      path.push(node);
      const k = key(node.x, node.z);
      if (k === startKey) break;
      node = prev.get(k);
    }
    return path.reverse();
  }

  // --------------------------------------------------------------------------
  update(dt, time) {
    for (const entry of this.flickerLights) {
      const { light, base, flicker, phase } = entry;
      const n = Math.sin(time * 13 + phase) * Math.sin(time * 7.3 + phase * 1.7);
      const dip = Math.random() < 0.004 * flicker ? 0.25 : 1;
      light.intensity = Math.max(0.4, base * (1 - flicker * 0.35 * (0.5 + 0.5 * n)) * dip);
    }
    if (this.dust) {
      this.dust.rotation.y += dt * 0.008;
      this.dust.position.y = Math.sin(time * 0.2) * 0.05;
    }
  }
}
