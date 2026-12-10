// ============================================================================
// ENEMY: Pocong orisinal dengan state machine
//   PATROL -> INVESTIGATE -> CHASE -> SEARCH -> RETURN
// Deteksi memakai jarak, field-of-view, dan line-of-sight (grid raycast).
// Gerakan memakai pathfinding BFS sehingga tidak menembus dinding.
// ============================================================================

import * as THREE from 'three';
import { makeClothTexture, makeFaceTexture } from './textures.js';

export const ENEMY_STATE = {
  PATROL: 'PATROL',
  INVESTIGATE: 'INVESTIGATE',
  CHASE: 'CHASE',
  SEARCH: 'SEARCH',
  RETURN: 'RETURN',
};

const DETECT_RANGE = 14;
const FOV_HALF_ANGLE = Math.PI / 3; // 60 derajat (total 120)
const CATCH_DISTANCE = 1.15;

export class Enemy {
  constructor(scene, level, audio) {
    this.scene = scene;
    this.level = level;
    this.audio = audio;
    this.group = new THREE.Group();
    this.group.name = 'pocong';
    scene.add(this.group);

    this.position = new THREE.Vector3();
    this.state = ENEMY_STATE.PATROL;
    this.path = [];
    this.pathIndex = 0;
    this.goalKey = null;
    this.goalCell = null;
    this.huntTimer = 0;
    this.investigateTimer = 0;
    this.searchTimer = 0;
    this.loseSightTimer = 0;
    this.pauseTimer = 0;
    this.hopPhase = 0;
    this.lastHopIndex = 0;
    this.breathTimer = 0;
    this.noiseTimer = 0;
    this.active = true;
    this.lastKnown = new THREE.Vector3();
    this.stateTime = 0;
    this.directionYaw = 0;
    this.wasVisible = false;
    this.spottedCooldown = 0;

    this.buildModel();
  }

  // --------------------------------------------------------------------------
  // Model prosedural
  // --------------------------------------------------------------------------
  buildModel() {
    const clothTex = makeClothTexture();
    const clothMat = new THREE.MeshStandardMaterial({
      map: clothTex, color: 0xb8b2a2, roughness: 1, metalness: 0,
      emissive: 0x14120e, emissiveIntensity: 0.35,
    });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x51452f, roughness: 1 });
    const faceMat = new THREE.MeshStandardMaterial({
      map: makeFaceTexture(), roughness: 1, emissive: 0x201c16, emissiveIntensity: 0.5,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x070605, roughness: 1 });

    this.model = new THREE.Group();
    this.group.add(this.model);

    // Tubuh terbungkus kafan (kerucut terbalik).
    const bodyGeo = new THREE.CylinderGeometry(0.3, 0.52, 1.55, 10, 4);
    const positions = bodyGeo.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      const z = positions.getZ(i);
      const wobble = Math.sin(y * 8 + x * 10) * 0.02 + Math.cos(y * 6 + z * 8) * 0.02;
      positions.setX(i, x + wobble);
      positions.setZ(i, z + wobble);
    }
    bodyGeo.computeVertexNormals();
    const body = new THREE.Mesh(bodyGeo, clothMat);
    body.position.y = 0.95;
    body.castShadow = true;
    this.model.add(body);

    // Kepala terbungkus kain.
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), clothMat);
    head.position.y = 1.93;
    head.scale.set(1, 1.12, 0.98);
    head.castShadow = true;
    this.model.add(head);

    // Wajah pucat (menghadap +z).
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.46), faceMat);
    face.position.set(0, 1.94, 0.305);
    this.model.add(face);

    // Mata hitam cekung.
    for (const x of [-0.09, 0.09]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), darkMat);
      eye.position.set(x, 2.0, 0.325);
      this.model.add(eye);
    }
    // Mulut.
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), darkMat);
    mouth.position.set(0, 1.83, 0.325);
    mouth.scale.set(1, 1.8, 0.4);
    this.model.add(mouth);

    // Lengan terikat.
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.55, 4, 8), clothMat);
      arm.position.set(side * 0.4, 1.2, 0.02);
      arm.rotation.z = side * 0.18;
      arm.castShadow = true;
      this.model.add(arm);
    }

    // Ikatan kain.
    for (const [y, radius] of [[0.55, 0.48], [1.1, 0.4], [1.55, 0.34]]) {
      const rope = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.028, 6, 16), ropeMat);
      rope.position.y = y;
      rope.rotation.x = Math.PI / 2;
      this.model.add(rope);
    }

    // Ujung kafan menjuntai.
    for (let i = 0; i < 5; i++) {
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(0.12, 0.4 + Math.random() * 0.3),
        new THREE.MeshStandardMaterial({
          map: clothTex, color: 0xa8a292, roughness: 1,
          side: THREE.DoubleSide, transparent: true, opacity: 0.95,
        })
      );
      const angle = (i / 5) * Math.PI * 2;
      strip.position.set(Math.cos(angle) * 0.34, 0.28, Math.sin(angle) * 0.34);
      strip.rotation.y = -angle;
      strip.rotation.x = 0.2;
      this.model.add(strip);
    }

    // Bayangan gelap di bawah pocong.
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 20),
      new THREE.MeshBasicMaterial({
        color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    this.group.add(shadow);
    this.groundShadow = shadow;

    this.group.visible = false;
  }

  // --------------------------------------------------------------------------
  // Utilitas
  // --------------------------------------------------------------------------
  currentCell() {
    return this.level.worldToCell(this.position.x, this.position.z);
  }

  distanceTo(point) {
    return Math.hypot(point.x - this.position.x, point.z - this.position.z);
  }

  forwardVector() {
    return new THREE.Vector3(Math.sin(this.directionYaw), 0, Math.cos(this.directionYaw));
  }

  canSeePlayer(player) {
    if (player.hidden) return false;
    const dx = player.position.x - this.position.x;
    const dz = player.position.z - this.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance > DETECT_RANGE) return false;
    const forward = this.forwardVector();
    const dot = (dx * forward.x + dz * forward.z) / Math.max(0.001, distance);
    if (Math.acos(Math.max(-1, Math.min(1, dot))) > FOV_HALF_ANGLE) return false;
    return this.level.hasLineOfSight(this.position.x, this.position.z, player.position.x, player.position.z);
  }

  setGoal(cell) {
    const key = `${cell.x},${cell.z}`;
    if (this.goalKey === key) return;
    this.goalKey = key;
    this.goalCell = { ...cell };
    const start = this.currentCell();
    this.path = this.level.findPath(start, cell);
    this.pathIndex = this.path.length > 1 ? 1 : 0;
  }

  pickRandomPatrolGoal() {
    const anchor = this.currentCell();
    for (let attempt = 0; attempt < 30; attempt++) {
      const candidate = this.level.randomWalkableCell();
      const distance = Math.hypot(candidate.x - anchor.x, candidate.z - anchor.z);
      if (distance > 3 && distance < 18) {
        this.setGoal(candidate);
        return;
      }
    }
    this.setGoal(this.level.randomWalkableCell());
  }

  enterState(state) {
    this.state = state;
    this.stateTime = 0;
  }

  setHunt(duration, playerPosition) {
    this.huntTimer = duration;
    this.lastKnown.copy(playerPosition);
    this.loseSightTimer = 0;
    this.enterState(ENEMY_STATE.CHASE);
    const cell = this.level.worldToCell(playerPosition.x, playerPosition.z);
    if (this.level.isWalkable(cell.x, cell.z)) this.setGoal(cell);
  }

  hearNoise(position, strength = 1) {
    if (this.state === ENEMY_STATE.CHASE) {
      this.lastKnown.copy(position);
      return;
    }
    if (strength < 0.5) return;
    this.lastKnown.copy(position);
    this.investigateTimer = 9;
    this.enterState(ENEMY_STATE.INVESTIGATE);
    const cell = this.level.worldToCell(position.x, position.z);
    if (this.level.isWalkable(cell.x, cell.z)) this.setGoal(cell);
  }

  reset(cell) {
    const p = this.level.cellToWorld(cell.x, cell.z);
    this.position.set(p.x, 0, p.z);
    this.group.position.copy(this.position);
    this.group.visible = true;
    this.state = ENEMY_STATE.PATROL;
    this.path = [];
    this.pathIndex = 0;
    this.goalKey = null;
    this.goalCell = null;
    this.huntTimer = 0;
    this.investigateTimer = 0;
    this.searchTimer = 0;
    this.loseSightTimer = 0;
    this.pauseTimer = 1.5;
    this.hopPhase = 0;
    this.lastHopIndex = 0;
    this.breathTimer = 0;
    this.noiseTimer = 0;
    this.active = true;
    this.directionYaw = Math.random() * Math.PI * 2;
    this.model.position.y = 0;
    this.model.rotation.z = 0;
    this.group.rotation.y = this.directionYaw;
    this.wasVisible = false;
  }

  // --------------------------------------------------------------------------
  // Pergerakan
  // --------------------------------------------------------------------------
  followPath(dt, speed) {
    if (!this.path.length || this.pathIndex >= this.path.length) return false;
    const target = this.path[this.pathIndex];
    const targetPos = this.level.cellToWorld(target.x, target.z);
    const dx = targetPos.x - this.position.x;
    const dz = targetPos.z - this.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.12) {
      this.pathIndex++;
      return this.pathIndex < this.path.length;
    }
    const step = Math.min(distance, speed * dt);
    const nx = this.position.x + (dx / distance) * step;
    const nz = this.position.z + (dz / distance) * step;
    this.position.x = nx;
    this.position.z = nz;
    // Arah hadap
    const targetYaw = Math.atan2(dx, dz);
    let diff = targetYaw - this.directionYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.directionYaw += diff * Math.min(1, dt * 6);
    return true;
  }

  animateHop(dt, speed, player) {
    // Gerakan pocong: lompatan pendek dengan tubuh terikat.
    const hopRate = 1.6 + speed * 0.55;
    this.hopPhase += dt * hopRate;
    const hopIndex = Math.floor(this.hopPhase);
    const phase = this.hopPhase - hopIndex;
    const lift = Math.abs(Math.sin(phase * Math.PI)) * 0.24;
    this.model.position.y = lift;
    this.model.rotation.z = Math.sin(phase * Math.PI * 2) * 0.055;
    this.model.rotation.x = -0.05 + Math.sin(phase * Math.PI) * 0.06;
    this.group.rotation.y = this.directionYaw;
    this.groundShadow.material.opacity = 0.45 - lift * 0.8;
    this.groundShadow.scale.setScalar(1 - lift * 0.6);
    if (hopIndex !== this.lastHopIndex) {
      this.lastHopIndex = hopIndex;
      if (player) {
        this.audio.playEnemyHop(this.position, player.camera.position, player.yaw, this.state === ENEMY_STATE.CHASE ? 1.4 : 1);
      }
    }
  }

  // --------------------------------------------------------------------------
  // Update state machine
  // --------------------------------------------------------------------------
  update(dt, player) {
    if (!this.active) return;
    this.stateTime += dt;
    this.spottedCooldown = Math.max(0, this.spottedCooldown - dt);
    if (this.huntTimer > 0) this.huntTimer -= dt;

    const seesPlayer = this.canSeePlayer(player);
    if (seesPlayer) {
      this.lastKnown.copy(player.position);
      this.loseSightTimer = 0;
      if (this.state !== ENEMY_STATE.CHASE) {
        this.enterState(ENEMY_STATE.CHASE);
        if (this.spottedCooldown <= 0) {
          this.spottedCooldown = 4;
          this.audio.playHuntStart();
        }
      }
    }

    // Mendengar langkah lari / suara di dekatnya.
    this.noiseTimer -= dt;
    if (this.noiseTimer <= 0) {
      this.noiseTimer = 0.5;
      const dist = this.distanceTo(player.position);
      const running = Math.hypot(player.velocity.x, player.velocity.y) > 3.6;
      if (!player.hidden && running && dist < 11 && this.state !== ENEMY_STATE.CHASE) {
        this.hearNoise(player.position, 1);
      }
    }

    switch (this.state) {
      case ENEMY_STATE.PATROL: {
        if (this.pauseTimer > 0) {
          this.pauseTimer -= dt;
          break;
        }
        if (!this.path.length || this.pathIndex >= this.path.length) {
          this.pickRandomPatrolGoal();
          this.pauseTimer = 0.5 + Math.random() * 2.2;
          break;
        }
        this.followPath(dt, 1.0);
        break;
      }
      case ENEMY_STATE.INVESTIGATE: {
        this.investigateTimer -= dt;
        this.followPath(dt, 1.55);
        if (this.investigateTimer <= 0 || this.pathIndex >= this.path.length) {
          this.searchTimer = 6;
          this.enterState(ENEMY_STATE.SEARCH);
        }
        break;
      }
      case ENEMY_STATE.CHASE: {
        if (seesPlayer) {
          const cell = this.level.worldToCell(player.position.x, player.position.z);
          if (this.level.isWalkable(cell.x, cell.z)) this.setGoal(cell);
        } else if (this.huntTimer > 0) {
          // Petunjuk lokasi terakhir; tidak mengetahui posisi secara permanen.
          // Saat pemain bersembunyi di lemari, pocong tidak bisa mendengar posisinya.
          const dist = this.distanceTo(player.position);
          if (!player.hidden && dist < 6.5) {
            this.lastKnown.copy(player.position);
            const cell = this.level.worldToCell(player.position.x, player.position.z);
            if (this.level.isWalkable(cell.x, cell.z)) this.setGoal(cell);
          }
          this.loseSightTimer += dt;
        } else {
          this.loseSightTimer += dt;
        }

        if (this.loseSightTimer > 5 && !seesPlayer) {
          this.searchTimer = 9;
          this.enterState(ENEMY_STATE.SEARCH);
          this.pickSearchGoal();
          break;
        }
        this.followPath(dt, this.huntTimer > 0 ? 3.35 : 3.15);
        if (this.pathIndex >= this.path.length && !seesPlayer) {
          if (this.huntTimer > 0) {
            // Sampai di lokasi terakhir; coba lagi menuju posisi terakhir.
            const cell = this.level.worldToCell(this.lastKnown.x, this.lastKnown.z);
            this.goalKey = null;
            if (this.level.isWalkable(cell.x, cell.z)) this.setGoal(cell);
            else {
              this.searchTimer = 8;
              this.enterState(ENEMY_STATE.SEARCH);
              this.pickSearchGoal();
            }
          } else {
            this.searchTimer = 7;
            this.enterState(ENEMY_STATE.SEARCH);
            this.pickSearchGoal();
          }
        }
        this.breathTimer -= dt;
        if (this.breathTimer <= 0) {
          this.breathTimer = 1.8 + Math.random();
          this.audio.playEnemyBreath(this.position, player.camera.position, player.yaw);
        }
        break;
      }
      case ENEMY_STATE.SEARCH: {
        this.searchTimer -= dt;
        if (this.pauseTimer > 0) {
          this.pauseTimer -= dt;
          break;
        }
        if (!this.path.length || this.pathIndex >= this.path.length) {
          this.pickSearchGoal();
          this.pauseTimer = 0.6 + Math.random() * 1.4;
        } else {
          this.followPath(dt, 1.5);
        }
        if (this.searchTimer <= 0) {
          this.enterState(ENEMY_STATE.RETURN);
          this.goalKey = null;
          this.pickRandomPatrolGoal();
        }
        break;
      }
      case ENEMY_STATE.RETURN: {
        if (!this.path.length || this.pathIndex >= this.path.length) {
          this.enterState(ENEMY_STATE.PATROL);
          this.pauseTimer = 1 + Math.random() * 2;
          break;
        }
        this.followPath(dt, 1.2);
        break;
      }
      default:
        break;
    }

    const speed = this.state === ENEMY_STATE.CHASE ? 3.2 : this.state === ENEMY_STATE.PATROL ? 1.0 : 1.5;
    const moving = this.pathIndex < this.path.length;
    this.animateHop(dt, moving ? speed : 0, player);
    this.group.position.set(this.position.x, 0, this.position.z);
  }

  pickSearchGoal() {
    const base = this.level.worldToCell(this.lastKnown.x, this.lastKnown.z);
    for (let attempt = 0; attempt < 20; attempt++) {
      const x = base.x + Math.round((Math.random() - 0.5) * 8);
      const z = base.z + Math.round((Math.random() - 0.5) * 8);
      if (this.level.isWalkable(x, z)) {
        this.setGoal({ x, z });
        return;
      }
    }
    this.setGoal(this.level.randomWalkableCell());
  }

  isCatching(player) {
    if (player.hidden) return false;
    return this.distanceTo(player.position) < CATCH_DISTANCE;
  }
}
