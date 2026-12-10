// ============================================================================
// GAME: orkestrasi state permainan (satu sumber kebenaran), loop, interaksi,
// soal, perburuan, jumpscare, restart, dan pengaturan.
// ============================================================================

import * as THREE from 'three';
import { Level } from './level.js';
import { Player } from './player.js';
import { Enemy, ENEMY_STATE } from './enemy.js';
import { UI } from './ui.js';
import { AudioManager } from './audio.js';
import { pickSessionQuestions, shuffleArray } from './questions.js';
import { Paper, ExitDoor, HideSpot, Container } from './interactables.js';

const SETTINGS_KEY = 'whoami-settings-v1';
const TOTAL_QUESTIONS = 10;
const ANSWER_TIME = 18;
const HUNT_DURATION = 25;
const CAPTURED_RESTART_DELAY = 7;

const DEFAULT_SETTINGS = {
  master: 0.8,
  ambience: 0.65,
  sfx: 0.9,
  sensitivity: 1,
  reduceEffects: false,
  quality: 'high',
};

export class Game {
  constructor(container) {
    this.container = container;
    this.clock = new THREE.Clock();
    this.phase = 'title';
    this.progress = 0;
    this.questions = [];
    this.papers = [];
    this.containers = [];
    this.hideSpots = [];
    this.activePaper = null;
    this.questionTimer = 0;
    this.hunts = 0;
    this.playTime = 0;
    this.huntRemaining = 0;
    this.capturedCountdown = 0;
    this.hiding = false;
    this.focused = null;
    this.time = 0;
    this.settings = this.loadSettings();
    this.audio = new AudioManager();
    this.audio.setVolumes({
      master: this.settings.master,
      ambience: this.settings.ambience,
      sfx: this.settings.sfx,
    });
  }

  // --------------------------------------------------------------------------
  // Inisialisasi
  // --------------------------------------------------------------------------
  init() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = this.settings.quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setPixelRatio(this.pixelRatioFor(this.settings.quality));
    this.container.appendChild(this.renderer.domElement);
    this.renderer.domElement.id = 'game-canvas';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050505);
    this.scene.fog = new THREE.FogExp2(0x050505, 0.035);

    this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 90);

    this.level = new Level(this.scene, {
      shadows: this.settings.quality !== 'low',
      quality: this.settings.quality,
    });
    this.exitDoor = new ExitDoor(this.scene, this.level);
    this.hideSpots = this.level.hideSpots.map((data, index) => new HideSpot(this.scene, this.level, data, index));
    this.containers = this.level.containerSpots.map((spot) => new Container(this.scene, this.level, spot));

    for (let i = 0; i < TOTAL_QUESTIONS; i++) {
      this.papers.push(new Paper(this.scene, this.level, i));
    }

    this.player = new Player(this.camera, this.level, this.audio, this.renderer.domElement);
    this.player.sensitivity = this.settings.sensitivity;
    this.player.reduceEffects = this.settings.reduceEffects;
    this.enemy = new Enemy(this.scene, this.level, this.audio);
    this.ui = new UI(this);

    this.player.onLockChange = (locked) => this.onPointerLockChange(locked);
    this.player.reset(this.level.playerSpawnCell, 0);
    this.enemy.reset(this.level.enemySpawnCell);
    this.enemy.active = false;
    this.enemy.group.visible = false;

    this.bindGlobalEvents();
    this.ui.showTitle();
    this.renderer.setAnimationLoop(() => this.tick());
  }

  pixelRatioFor(quality) {
    const dpr = window.devicePixelRatio || 1;
    if (quality === 'low') return 1;
    if (quality === 'medium') return Math.min(dpr, 1.25);
    return Math.min(dpr, 1.75);
  }

  loadSettings() {
    const settings = { ...DEFAULT_SETTINGS };
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        for (const key of Object.keys(DEFAULT_SETTINGS)) {
          if (parsed[key] !== undefined) settings[key] = parsed[key];
        }
        if (parsed.audio) {
          settings.master = parsed.audio.master ?? settings.master;
          settings.ambience = parsed.audio.ambience ?? settings.ambience;
          settings.sfx = parsed.audio.sfx ?? settings.sfx;
        }
      }
    } catch (error) {
      // localStorage bisa diblokir
    }
    return settings;
  }

  saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        ...this.settings,
        audio: {
          master: this.settings.master,
          ambience: this.settings.ambience,
          sfx: this.settings.sfx,
        },
      }));
    } catch (error) {
      // abaikan
    }
  }

  onSettingsInput() {
    const values = this.ui.readSettingsInputs();
    this.applySettings(values);
  }

  applySettings(values) {
    this.settings = { ...this.settings, ...values };
    this.audio.setVolumes({
      master: this.settings.master,
      ambience: this.settings.ambience,
      sfx: this.settings.sfx,
    });
    if (this.player) {
      this.player.sensitivity = this.settings.sensitivity;
      this.player.reduceEffects = this.settings.reduceEffects;
    }
    this.applyQuality(this.settings.quality);
    this.saveSettings();
  }

  applyQuality(quality) {
    if (!this.renderer || quality === this.appliedQuality) return;
    this.appliedQuality = quality;
    this.renderer.setPixelRatio(this.pixelRatioFor(quality));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    const shadows = quality !== 'low';
    if (this.renderer.shadowMap.enabled !== shadows) {
      this.renderer.shadowMap.enabled = shadows;
      if (this.level?.moon) this.level.moon.castShadow = shadows;
      this.scene.traverse((object) => {
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => { material.needsUpdate = true; });
        }
      });
    }
  }

  bindGlobalEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.phase === 'playing') this.pause();
    });

    this.renderer.domElement.addEventListener('click', () => {
      if (this.phase === 'playing' && !this.player.pointerLocked) this.player.lock();
    });

    document.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      if (this.phase === 'playing' && event.code === 'KeyE') {
        this.interact();
      } else if (this.phase === 'question') {
        if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(event.code)) {
          const index = Number(event.code.slice(-1)) - 1;
          this.answerQuestion(index);
        } else if (event.code === 'Escape') {
          this.closeQuestion();
        }
      }
    });
  }

  onPointerLockChange(locked) {
    if (!locked && this.phase === 'playing') {
      this.pause();
    }
  }

  // --------------------------------------------------------------------------
  // Alur permainan
  // --------------------------------------------------------------------------
  beginStory() {
    this.audio.init();
    this.phase = 'premise';
    this.ui.showPremise();
  }

  startGameplay() {
    this.audio.init();
    this.audio.startAmbient();
    this.resetSession();
    this.phase = 'playing';
    this.ui.showHUD();
    this.player.setEnabled(true);
    this.player.lock();
  }

  resetSession() {
    this.progress = 0;
    this.hunts = 0;
    this.playTime = 0;
    this.huntRemaining = 0;
    this.hiding = false;
    this.activePaper = null;
    this.questionTimer = 0;
    this.questions = pickSessionQuestions(TOTAL_QUESTIONS);

    // Sembunyikan 10 kertas secara acak di dalam 10 dari 16 wadah.
    for (const container of this.containers) {
      container.forceClose();
      container.clearPaper();
    }
    for (const spot of this.hideSpots) spot.setDoor(false);
    this.ui.showHideOverlay(false);

    const shuffledContainers = shuffleArray(this.containers);
    this.papers.forEach((paper, index) => {
      paper.reset();
      paper.setQuestion(this.questions[index]);
      shuffledContainers[index].setPaper(paper);
    });

    this.exitDoor.setProgress(0);
    this.exitDoor.setUnlocked(false);
    this.player.reset(this.level.playerSpawnCell, 0);
    this.player.setEnabled(true);
    this.enemy.reset(this.level.enemySpawnCell);
    this.ui.closeQuestion();
    this.ui.setHunt(false);
    this.ui.setProgress(0);
    this.ui.setStamina(100);
    this.updateObjective();
  }

  updateObjective() {
    let text;
    if (this.progress >= TOTAL_QUESTIONS) {
      text = 'Semua gembok terbuka. Kembali ke pintu keluar dan tekan E.';
    } else if (this.huntRemaining > 0) {
      text = 'Pocong memburumu! Lari, putus pandangannya, atau bersembunyi.';
    } else {
      text = `Temukan kertas soal dan jawab dengan benar (${this.progress}/${TOTAL_QUESTIONS}).`;
    }
    this.ui.setObjective(text);
  }

  pause() {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.player.setEnabled(false);
    this.player.unlock();
    this.ui.showPause();
  }

  resume() {
    if (this.phase !== 'paused') return;
    this.ui.hidePause();
    this.phase = 'playing';
    this.player.setEnabled(true);
    this.player.lock();
  }

  backToMenu() {
    this.phase = 'title';
    this.player.unlock();
    this.player.setEnabled(false);
    this.enemy.active = false;
    this.enemy.group.visible = false;
    this.audio.stopAmbient();
    this.ui.closeQuestion();
    this.ui.hidePause();
    this.ui.hideHUD();
    this.ui.setHunt(false);
    this.ui.showTitle();
  }

  // --------------------------------------------------------------------------
  // Interaksi
  // --------------------------------------------------------------------------
  findFocus() {
    if (this.phase !== 'playing') return null;
    const eye = this.player.camera.position;
    const direction = this.player.direction;
    const candidates = [];

    if (this.player.hidden && this.player.hideSpot) {
      const spot = this.player.hideSpot;
      candidates.push({
        kind: 'hide-exit', spot, position: spot.position, radius: 2.2, threshold: -0.2,
        prompt: spot.data.exitLabel ?? 'Keluar dari lemari',
      });
    } else {
      for (const container of this.containers) {
        candidates.push({
          kind: 'container', container, position: container.position,
          radius: container.radius, threshold: 0.15, prompt: container.getPrompt(),
        });
      }
      candidates.push({
        kind: 'door', position: this.exitDoor.position, radius: 2.8, threshold: 0.35,
        prompt: this.progress >= TOTAL_QUESTIONS
          ? 'Buka gembok pintu keluar'
          : `Gembok terkunci (${this.progress}/${TOTAL_QUESTIONS})`,
      });
      if (!this.hiding) {
        for (const spot of this.hideSpots) {
          candidates.push({
            kind: 'hide', spot, position: spot.position, radius: 1.9, threshold: 0.1,
            prompt: spot.data.label ?? 'Bersembunyi',
          });
        }
      }
    }

    let best = null;
    let bestScore = -Infinity;
    for (const candidate of candidates) {
      const dx = candidate.position.x - eye.x;
      const dy = (candidate.position.y ?? 0.8) - eye.y;
      const dz = candidate.position.z - eye.z;
      const distance = Math.hypot(dx, dz, dy);
      if (distance > candidate.radius) continue;
      const dot = (dx * direction.x + dy * direction.y + dz * direction.z) / Math.max(0.001, distance);
      if (dot < candidate.threshold) continue;
      const score = dot * 2 - distance * 0.08;
      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    }
    return best;
  }

  interact() {
    const focus = this.focused;
    if (!focus) return;
    if (focus.kind === 'container') this.interactContainer(focus.container);
    else if (focus.kind === 'door') this.tryExitDoor();
    else if (focus.kind === 'hide') this.hideIn(focus.spot);
    else if (focus.kind === 'hide-exit') this.unhide();
  }

  interactContainer(container) {
    if (!container.open) {
      container.toggle();
      if (container.type === 'crate') this.audio.playHide();
      else this.audio.playDoor();
      if (container.paper) {
        this.ui.toast('Ada kertas tua di dalam...', 'info', 1500);
      } else {
        this.ui.toast(`Tidak ada apa-apa di ${container.label}.`, 'info', 1500);
      }
    } else if (container.paper && container.paper.enabled && !container.paper.done) {
      this.openQuestion(container.paper);
    } else {
      container.toggle();
      if (container.type === 'crate') this.audio.playHide();
      else this.audio.playDoor();
    }
  }

  hideIn(spot) {
    if (this.player.hidden) return;
    this.hiding = true;
    this.player.hide(spot);
    spot.setDoor(true);
    this.audio.playHide();
    this.ui.showHideOverlay(true);
    this.ui.toast('Kamu bersembunyi di lemari. Pocong tidak bisa melihatmu. Tekan E untuk keluar.', 'info', 2600);
  }

  unhide() {
    if (!this.player.hidden) return;
    const spot = this.player.hideSpot;
    this.player.unhide();
    if (spot) spot.setDoor(false);
    this.hiding = false;
    this.ui.showHideOverlay(false);
    this.audio.playHide();
  }

  tryExitDoor() {
    if (this.progress < TOTAL_QUESTIONS) {
      this.audio.playKnock(0.05);
      this.ui.toast(`Gembok masih terkunci. ${this.progress}/${TOTAL_QUESTIONS} jawaban benar.`, 'wrong');
      return;
    }
    this.winGame();
  }

  winGame() {
    if (this.phase === 'win') return;
    this.phase = 'win';
    this.player.setEnabled(false);
    this.player.unlock();
    this.audio.playDoor();
    this.audio.playWin();
    this.ui.setHunt(false);
    this.enemy.active = false;
    const minutes = Math.floor(this.playTime / 60);
    const seconds = Math.floor(this.playTime % 60);
    this.ui.showWin({
      time: `${minutes}:${String(seconds).padStart(2, '0')}`,
      hunts: this.hunts,
    });
  }

  // --------------------------------------------------------------------------
  // Soal
  // --------------------------------------------------------------------------
  openQuestion(paper) {
    if (this.phase !== 'playing' || !paper || paper.done) return;
    this.phase = 'question';
    this.activePaper = paper;
    this.questionTimer = ANSWER_TIME;
    this.player.setEnabled(false);
    this.player.unlock();
    this.audio.playPaper();
    this.ui.openQuestion(paper.question, paper.index + 1, TOTAL_QUESTIONS, ANSWER_TIME, ANSWER_TIME);
  }

  closeQuestion() {
    if (this.phase !== 'question') return;
    this.ui.closeQuestion();
    this.activePaper = null;
    this.phase = 'playing';
    this.player.setEnabled(true);
    this.player.lock();
  }

  answerQuestion(index) {
    if (this.phase !== 'question' || !this.activePaper) return;
    const paper = this.activePaper;
    if (!Number.isInteger(index) || index < 0 || index >= paper.question.options.length) return;
    const correct = index === paper.question.correctIndex;
    this.ui.lockQuestionOptions();
    this.ui.closeQuestion();
    this.activePaper = null;
    this.phase = 'playing';
    this.player.setEnabled(true);

    if (correct) {
      paper.complete();
      this.progress++;
      this.exitDoor.setProgress(this.progress);
      this.ui.setProgress(this.progress);
      this.audio.playCorrect();
      this.ui.toast(this.progress >= TOTAL_QUESTIONS ? 'BENAR! Semua gembok terbuka.' : 'BENAR! Satu gembok terbuka.', 'correct', 2200);
      if (this.progress >= TOTAL_QUESTIONS) {
        this.ui.toast('Pintu keluar terbuka. Kembali ke foyer!', 'correct', 3200);
      }
    } else {
      this.audio.playWrong();
      this.ui.toast('SALAH! Sesuatu mendengarmu...', 'wrong', 2600);
      this.triggerHunt();
    }
    this.updateObjective();
    this.player.lock();
  }

  questionTimeout() {
    if (this.phase !== 'question' || !this.activePaper) return;
    this.ui.lockQuestionOptions();
    this.ui.closeQuestion();
    this.activePaper = null;
    this.phase = 'playing';
    this.player.setEnabled(true);
    this.audio.playWrong();
    this.ui.toast('WAKTU HABIS! Sesuatu mendengarmu...', 'wrong', 2600);
    this.triggerHunt();
    this.updateObjective();
    this.player.lock();
  }

  triggerHunt() {
    this.hunts++;
    this.huntRemaining = HUNT_DURATION;
    this.enemy.setHunt(HUNT_DURATION + 2, this.player.position);
    this.audio.playHuntStart();
    this.ui.setHunt(true);
    this.player.addShake(0.5);
    this.updateObjective();
  }

  // --------------------------------------------------------------------------
  // Tertangkap & restart
  // --------------------------------------------------------------------------
  async handleCaught() {
    if (['jumpscare', 'captured', 'win'].includes(this.phase)) return;
    this.phase = 'jumpscare';
    this.player.setEnabled(false);
    this.player.unlock();
    this.audio.playJumpscare();
    this.ui.setHunt(false);
    this.enemy.active = false;
    this.positionEnemyForJumpscare();
    await this.ui.playJumpscare(this.settings.reduceEffects);
    if (this.phase !== 'jumpscare') return;
    this.phase = 'captured';
    this.capturedCountdown = CAPTURED_RESTART_DELAY;
    this.ui.showCaptured();
    this.ui.setCapturedCountdown(this.capturedCountdown);
  }

  positionEnemyForJumpscare() {
    const dir = this.player.direction;
    const groundDir = new THREE.Vector3(dir.x, 0, dir.z);
    if (groundDir.lengthSq() < 0.001) groundDir.set(0, 0, -1);
    groundDir.normalize();
    const pos = this.player.position.clone().add(groundDir.multiplyScalar(1.25));
    this.enemy.group.position.set(pos.x, 0, pos.z);
    this.enemy.directionYaw = Math.atan2(
      this.player.position.x - pos.x,
      this.player.position.z - pos.z
    );
    this.enemy.group.rotation.y = this.enemy.directionYaw;
    this.enemy.group.visible = true;
    this.enemy.model.position.y = 0;
    this.enemy.model.rotation.set(0, 0, 0);
  }

  restartNow() {
    this.ui.fadeTo(false);
    this.resetSession();
    this.phase = 'playing';
    this.ui.showHUD();
    this.player.setEnabled(true);
    this.player.lock();
    this.ui.toast('Kamu terbangun lagi di rumah yang sama... klik layar bila kursor muncul.', 'info', 3200);
  }

  restartFromWin() {
    this.audio.startAmbient();
    this.restartNow();
  }

  // --------------------------------------------------------------------------
  // Loop
  // --------------------------------------------------------------------------
  tick() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.time += dt;

    if (this.phase === 'playing') {
      this.updatePlaying(dt);
    } else if (this.phase === 'question') {
      this.updateQuestion(dt);
    } else if (this.phase === 'captured') {
      this.updateCaptured(dt);
    }

    this.level.update(dt, this.time);
    for (const container of this.containers) container.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  updatePlaying(dt) {
    this.playTime += dt;
    this.player.update(dt);
    this.enemy.update(dt, this.player);
    this.audio.update(dt, {
      enemyDistance: this.enemy.distanceTo(this.player.position),
      hunting: this.huntRemaining > 0 || this.enemy.state === ENEMY_STATE.CHASE,
      hidden: this.player.hidden,
    });

    this.ui.setStamina(this.player.stamina);

    if (this.huntRemaining > 0) {
      this.huntRemaining -= dt;
      if (this.huntRemaining <= 0) {
        this.huntRemaining = 0;
        this.ui.setHunt(false);
        this.ui.toast('Pocong kehilangan jejakmu... untuk sekarang.', 'info', 2400);
        this.updateObjective();
      }
    }

    if (this.enemy.isCatching(this.player)) {
      this.handleCaught();
      return;
    }

    this.focused = this.findFocus();
    if (this.focused) this.ui.showPrompt(this.focused.prompt);
    else this.ui.hidePrompt();
  }

  updateQuestion(dt) {
    this.questionTimer -= dt;
    this.ui.updateQuestionTimer(this.questionTimer, ANSWER_TIME);
    if (this.questionTimer <= 0) this.questionTimeout();
  }

  updateCaptured(dt) {
    this.capturedCountdown -= dt;
    this.ui.setCapturedCountdown(this.capturedCountdown);
    if (this.capturedCountdown <= 0) this.restartNow();
  }
}
