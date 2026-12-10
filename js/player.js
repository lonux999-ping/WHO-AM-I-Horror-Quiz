// ============================================================================
// PLAYER: first-person controller (Pointer Lock, WASD, sprint, crouch,
// stamina, collision, head-bob, langkah kaki, dan mode bersembunyi).
// ============================================================================

import * as THREE from 'three';

export class Player {
  constructor(camera, level, audio, domElement) {
    this.camera = camera;
    this.level = level;
    this.audio = audio;
    this.dom = domElement;

    this.position = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.velocity = new THREE.Vector2();
    this.keys = new Set();

    this.walkSpeed = 2.9;
    this.runSpeed = 5.2;
    this.crouchSpeed = 1.5;
    this.standEye = 1.65;
    this.crouchEye = 1.05;
    this.eyeHeight = this.standEye;
    this.stamina = 100;
    this.maxStamina = 100;
    this.radius = 0.3;

    this.enabled = true;
    this.pointerLocked = false;
    this.onLockChange = null;
    this.sensitivity = 1.0;

    this.hidden = false;
    this.hideSpot = null;

    this.bobTime = 0;
    this.footTimer = 0;
    this.cameraShake = 0;
    this.reduceEffects = false;

    this.bindEvents();
  }

  bindEvents() {
    this.onKeyDown = (event) => {
      if (!this.enabled) return;
      this.keys.add(event.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
        event.preventDefault();
      }
    };
    this.onKeyUp = (event) => this.keys.delete(event.code);
    this.onMouseMove = (event) => {
      if (!this.pointerLocked || !this.enabled) return;
      const factor = 0.0022 * this.sensitivity;
      this.yaw -= event.movementX * factor;
      this.pitch -= event.movementY * factor;
      this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));
    };
    this.onPointerLockChange = () => {
      this.pointerLocked = document.pointerLockElement === this.dom;
      if (!this.pointerLocked) this.keys.clear();
      if (this.onLockChange) this.onLockChange(this.pointerLocked);
    };
    document.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.dom.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  lock() {
    if (document.pointerLockElement === this.dom) return;
    const promise = this.dom.requestPointerLock?.();
    if (promise && promise.catch) promise.catch(() => {});
  }

  unlock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  reset(cell, yaw = 0) {
    const p = this.level.cellToWorld(cell.x, cell.z);
    this.position.set(p.x, 0, p.z);
    this.yaw = yaw;
    this.pitch = 0;
    this.velocity.set(0, 0);
    this.stamina = this.maxStamina;
    this.eyeHeight = this.standEye;
    this.hidden = false;
    this.hideSpot = null;
    this.keys.clear();
    this.bobTime = 0;
    this.footTimer = 0;
    this.updateCamera(0);
  }

  get forward() {
    return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  get direction() {
    const dir = new THREE.Vector3(0, 0, -1);
    dir.applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
    return dir;
  }

  hide(spot) {
    if (this.hidden) return;
    this.hidden = true;
    this.hideSpot = spot;
    this.position.set(spot.camera.x, 0, spot.camera.z);
    this.yaw = spot.yaw;
    this.pitch = 0;
    this.velocity.set(0, 0);
    this.eyeHeight = 1.45;
    this.keys.clear();
    this.updateCamera(0);
  }

  unhide() {
    if (!this.hidden || !this.hideSpot) return;
    const spot = this.hideSpot;
    this.hidden = false;
    this.hideSpot = null;
    this.position.set(spot.position.x, 0, spot.position.z);
    this.eyeHeight = this.standEye;
    this.updateCamera(0);
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) this.keys.clear();
  }

  addShake(amount) {
    this.cameraShake = Math.min(1, this.cameraShake + amount);
  }

  update(dt) {
    if (!this.enabled) {
      this.updateCamera(dt);
      return;
    }
    if (this.hidden) {
      // Saat bersembunyi pemain hanya bisa menoleh, tidak berpindah tempat.
      this.velocity.set(0, 0);
      const targetEye = 1.45;
      this.eyeHeight += (targetEye - this.eyeHeight) * Math.min(1, dt * 8);
      this.updateCamera(dt);
      return;
    }

    const forward = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    const backward = this.keys.has('KeyS') || this.keys.has('ArrowDown');
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const crouch = this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC');
    const wantsRun = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    let ix = 0;
    let iz = 0;
    if (forward) iz += 1;
    if (backward) iz -= 1;
    if (right) ix += 1;
    if (left) ix -= 1;
    const moving = ix !== 0 || iz !== 0;
    if (moving) {
      const len = Math.hypot(ix, iz);
      ix /= len;
      iz /= len;
    }

    const running = wantsRun && !crouch && moving && this.stamina > 0;
    const speed = crouch ? this.crouchSpeed : running ? this.runSpeed : this.walkSpeed;

    // Arah dunia: forward (-sin yaw, -cos yaw), right (cos yaw, -sin yaw).
    const dirX = -Math.sin(this.yaw) * iz + Math.cos(this.yaw) * ix;
    const dirZ = -Math.cos(this.yaw) * iz - Math.sin(this.yaw) * ix;

    const accel = 1 - Math.exp(-14 * dt);
    this.velocity.x += (dirX * speed - this.velocity.x) * accel;
    this.velocity.y += (dirZ * speed - this.velocity.y) * accel;

    if (!moving) {
      const friction = 1 - Math.exp(-10 * dt);
      this.velocity.x -= this.velocity.x * friction;
      this.velocity.y -= this.velocity.y * friction;
    }

    // Stamina
    if (running && (Math.abs(this.velocity.x) + Math.abs(this.velocity.y)) > 0.5) {
      this.stamina = Math.max(0, this.stamina - 21 * dt);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + (moving ? 10 : 16) * dt);
    }

    // Collision per sumbu
    this.level.moveCircle(this.position, this.velocity.x * dt, this.velocity.y * dt, this.radius);

    // Batas rumah
    this.position.x = Math.max(-13.6, Math.min(13.6, this.position.x));
    this.position.z = Math.max(-9.6, Math.min(9.6, this.position.z));

    // Tinggi mata (jongkok halus)
    const targetEye = crouch ? this.crouchEye : this.standEye;
    this.eyeHeight += (targetEye - this.eyeHeight) * Math.min(1, dt * 10);

    // Head bob & langkah kaki
    const planarSpeed = Math.hypot(this.velocity.x, this.velocity.y);
    if (planarSpeed > 0.5) {
      this.bobTime += dt * (running ? 13 : crouch ? 6 : 9);
      this.footTimer -= dt;
      if (this.footTimer <= 0) {
        this.footTimer = running ? 0.31 : crouch ? 0.62 : 0.46;
        this.audio.playFootstep(running);
      }
    } else {
      this.bobTime += dt * 2;
      this.footTimer = 0;
    }

    this.updateCamera(dt, planarSpeed);
  }

  updateCamera(dt, planarSpeed = 0) {
    let bobY = 0;
    let bobX = 0;
    let roll = 0;
    if (!this.hidden && planarSpeed > 0.3 && !this.reduceEffects) {
      const amp = Math.min(1, planarSpeed / this.runSpeed);
      bobY = Math.sin(this.bobTime * 2) * 0.035 * amp;
      bobX = Math.cos(this.bobTime) * 0.022 * amp;
      roll = Math.sin(this.bobTime) * 0.006 * amp;
    }
    if (this.cameraShake > 0.001) {
      const shake = this.reduceEffects ? 0.2 : 1;
      bobX += (Math.random() - 0.5) * this.cameraShake * 0.08 * shake;
      bobY += (Math.random() - 0.5) * this.cameraShake * 0.08 * shake;
      roll += (Math.random() - 0.5) * this.cameraShake * 0.05 * shake;
      this.cameraShake = Math.max(0, this.cameraShake - (dt || 0.016) * 1.6);
    }
    this.camera.position.set(this.position.x + bobX, this.eyeHeight + bobY, this.position.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = roll;
  }

  dispose() {
    document.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
  }
}
