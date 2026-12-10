// ============================================================================
// UI: semua layar menu/HUD/panel soal. Hanya berisi tampilan & event DOM;
// logika permainan tetap berada di game.js (satu sumber kebenaran).
// ============================================================================

export class UI {
  constructor(game) {
    this.game = game;
    this.screens = [...document.querySelectorAll('.screen')];
    this.currentScreen = 'screen-title';
    this.returnScreen = 'screen-title';
    this.toastTimer = null;
    this.jumpscareTimer = null;
    this.lastQuestionOptions = [];

    this.el = {
      hud: document.getElementById('hud'),
      progressText: document.getElementById('progress-text'),
      progressPips: document.getElementById('progress-pips'),
      objectiveText: document.getElementById('objective-text'),
      staminaFill: document.getElementById('stamina-fill'),
      prompt: document.getElementById('interact-prompt'),
      promptText: document.getElementById('prompt-text'),
      huntVignette: document.getElementById('hunt-vignette'),
      hideOverlay: document.getElementById('hide-overlay'),
      questionPanel: document.getElementById('question-panel'),
      qIndex: document.getElementById('q-index'),
      qTimer: document.getElementById('q-timer'),
      qTimerFill: document.getElementById('q-timer-fill'),
      qText: document.getElementById('q-text'),
      qOptions: document.getElementById('q-options'),
      qClose: document.getElementById('q-close'),
      toast: document.getElementById('toast'),
      jumpscare: document.getElementById('jumpscare'),
      flash: document.getElementById('flash'),
      capturedCountdown: document.getElementById('captured-countdown'),
      winTime: document.getElementById('win-time'),
      winHunts: document.getElementById('win-hunts'),
      pauseConfirm: document.getElementById('pause-confirm'),
      fade: document.getElementById('fade'),
    };

    // Pips progres 10 slot.
    if (this.el.progressPips) {
      this.el.progressPips.innerHTML = '';
      for (let i = 0; i < 10; i++) {
        const pip = document.createElement('span');
        pip.className = 'pip';
        this.el.progressPips.appendChild(pip);
      }
    }

    this.bindEvents();
  }

  hideAllScreens() {
    this.screens.forEach((screen) => screen.classList.add('hidden'));
  }

  showScreen(id) {
    this.hideAllScreens();
    if (!id) return;
    const screen = document.getElementById(id);
    if (screen) screen.classList.remove('hidden');
    this.currentScreen = id;
  }

  // --------------------------------------------------------------------------
  // Event
  // --------------------------------------------------------------------------
  bindEvents() {
    const on = (id, event, handler) => {
      const element = document.getElementById(id);
      if (element) element.addEventListener(event, handler);
    };

    on('btn-start', 'click', () => this.game.beginStory());
    on('btn-howto', 'click', () => this.showHowTo('screen-title'));
    on('btn-settings-title', 'click', () => this.showSettings('screen-title'));
    on('btn-premise-next', 'click', () => this.game.startGameplay());
    on('btn-howto-back', 'click', () => this.showScreen(this.returnScreen));
    on('btn-settings-close', 'click', () => {
      this.saveSettingsInputs();
      this.showScreen(this.returnScreen);
    });
    on('btn-resume', 'click', () => this.game.resume());
    on('btn-pause-settings', 'click', () => this.showSettings('screen-pause'));
    on('btn-pause-howto', 'click', () => this.showHowTo('screen-pause'));
    on('btn-pause-menu', 'click', () => this.el.pauseConfirm.classList.toggle('hidden'));
    on('btn-confirm-yes', 'click', () => this.game.backToMenu());
    on('btn-confirm-no', 'click', () => this.el.pauseConfirm.classList.add('hidden'));
    on('btn-captured-restart', 'click', () => this.game.restartNow());
    on('btn-win-restart', 'click', () => this.game.restartFromWin());
    on('btn-win-menu', 'click', () => this.game.backToMenu());
    on('q-close', 'click', () => this.game.closeQuestion());

    // Slider pengaturan.
    for (const [id, key] of [
      ['set-master', 'master'], ['set-ambience', 'ambience'], ['set-sfx', 'sfx'],
      ['set-sensitivity', 'sensitivity'],
    ]) {
      const input = document.getElementById(id);
      const output = document.getElementById(`out-${key}`);
      if (input) {
        input.addEventListener('input', () => {
          if (output) output.textContent = key === 'sensitivity' ? Number(input.value).toFixed(2) : `${Math.round(Number(input.value) * 100)}%`;
          this.game.onSettingsInput();
        });
      }
    }
    on('set-reduced', 'change', () => this.game.onSettingsInput());
    on('set-quality', 'change', () => this.game.onSettingsInput());

    document.addEventListener('keydown', (event) => {
      if (event.code !== 'Escape') return;
      if (!this.el.questionPanel.classList.contains('hidden')) {
        this.game.closeQuestion();
      } else if (this.currentScreen === 'screen-settings' || this.currentScreen === 'screen-howto') {
        this.showScreen(this.returnScreen);
      }
    });
  }

  readSettingsInputs() {
    return {
      master: Number(document.getElementById('set-master')?.value ?? 0.8),
      ambience: Number(document.getElementById('set-ambience')?.value ?? 0.65),
      sfx: Number(document.getElementById('set-sfx')?.value ?? 0.9),
      sensitivity: Number(document.getElementById('set-sensitivity')?.value ?? 1),
      reduceEffects: Boolean(document.getElementById('set-reduced')?.checked),
      quality: document.getElementById('set-quality')?.value ?? 'high',
    };
  }

  saveSettingsInputs() {
    this.game.applySettings(this.readSettingsInputs());
  }

  syncSettings(settings) {
    const set = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.value = value;
    };
    set('set-master', settings.master);
    set('set-ambience', settings.ambience);
    set('set-sfx', settings.sfx);
    set('set-sensitivity', settings.sensitivity);
    set('set-quality', settings.quality);
    const reduced = document.getElementById('set-reduced');
    if (reduced) reduced.checked = settings.reduceEffects;
    const out = {
      master: `${Math.round(settings.master * 100)}%`,
      ambience: `${Math.round(settings.ambience * 100)}%`,
      sfx: `${Math.round(settings.sfx * 100)}%`,
      sensitivity: Number(settings.sensitivity).toFixed(2),
    };
    for (const [key, value] of Object.entries(out)) {
      const el = document.getElementById(`out-${key}`);
      if (el) el.textContent = value;
    }
  }

  // --------------------------------------------------------------------------
  // Navigasi layar
  // --------------------------------------------------------------------------
  showTitle() {
    this.showScreen('screen-title');
    this.hideHUD();
  }

  showPremise() {
    this.showScreen('screen-premise');
    this.hideHUD();
  }

  showHowTo(returnScreen) {
    this.returnScreen = returnScreen;
    this.showScreen('screen-howto');
  }

  showSettings(returnScreen) {
    this.returnScreen = returnScreen;
    this.syncSettings(this.game.settings);
    this.showScreen('screen-settings');
  }

  showPause() {
    this.el.pauseConfirm.classList.add('hidden');
    this.showScreen('screen-pause');
  }

  hidePause() {
    this.showScreen(null);
  }

  // --------------------------------------------------------------------------
  // HUD
  // --------------------------------------------------------------------------
  showHUD() {
    this.showScreen(null);
    this.el.hud.classList.remove('hidden');
  }

  hideHUD() {
    this.el.hud.classList.add('hidden');
    this.hidePrompt();
    this.setHunt(false);
    this.showHideOverlay(false);
  }

  setProgress(count, total = 10) {
    if (this.el.progressText) this.el.progressText.textContent = `${count}/${total}`;
    if (this.el.progressPips) {
      [...this.el.progressPips.children].forEach((pip, index) => {
        pip.classList.toggle('filled', index < count);
      });
    }
  }

  setStamina(value) {
    if (this.el.staminaFill) this.el.staminaFill.style.width = `${Math.max(0, Math.min(100, value))}%`;
  }

  setObjective(text) {
    if (this.el.objectiveText) this.el.objectiveText.textContent = text;
  }

  showPrompt(text) {
    if (!this.el.prompt) return;
    this.el.promptText.textContent = text;
    this.el.prompt.classList.remove('hidden');
  }

  hidePrompt() {
    if (this.el.prompt) this.el.prompt.classList.add('hidden');
  }

  setHunt(active) {
    if (this.el.huntVignette) this.el.huntVignette.classList.toggle('hidden', !active);
  }

  showHideOverlay(show) {
    if (this.el.hideOverlay) this.el.hideOverlay.classList.toggle('hidden', !show);
  }

  // --------------------------------------------------------------------------
  // Panel soal
  // --------------------------------------------------------------------------
  openQuestion(question, number, total, remaining, totalTime) {
    this.el.qIndex.textContent = `SOAL ${number}/${total}`;
    this.el.qText.textContent = question.question;
    this.el.qOptions.innerHTML = '';
    this.lastQuestionOptions = question.options;
    question.options.forEach((option, index) => {
      const button = document.createElement('button');
      button.className = 'option-btn';
      button.innerHTML = `<span class="option-letter">${String.fromCharCode(65 + index)}</span><span>${option}</span>`;
      button.addEventListener('click', () => this.game.answerQuestion(index), { once: true });
      this.el.qOptions.appendChild(button);
    });
    this.el.questionPanel.classList.remove('hidden');
    this.updateQuestionTimer(remaining, totalTime);
  }

  updateQuestionTimer(remaining, total) {
    if (!this.el.qTimer) return;
    this.el.qTimer.textContent = Math.max(0, Math.ceil(remaining));
    this.el.qTimer.classList.toggle('danger', remaining <= 5);
    const ratio = Math.max(0, Math.min(1, remaining / total));
    this.el.qTimerFill.style.width = `${ratio * 100}%`;
    this.el.qTimerFill.classList.toggle('danger', remaining <= 5);
  }

  lockQuestionOptions() {
    [...this.el.qOptions.querySelectorAll('button')].forEach((button) => { button.disabled = true; });
  }

  closeQuestion() {
    this.el.questionPanel.classList.add('hidden');
  }

  // --------------------------------------------------------------------------
  // Feedback
  // --------------------------------------------------------------------------
  toast(text, type = 'info', duration = 1800) {
    if (!this.el.toast) return;
    clearTimeout(this.toastTimer);
    this.el.toast.textContent = text;
    this.el.toast.className = `toast ${type}`;
    this.el.toast.classList.remove('hidden');
    this.toastTimer = setTimeout(() => {
      this.el.toast.classList.add('hidden');
    }, duration);
  }

  // --------------------------------------------------------------------------
  // Jumpscare & layar akhir
  // --------------------------------------------------------------------------
  playJumpscare(reduced = false) {
    return new Promise((resolve) => {
      this.el.jumpscare.classList.toggle('reduced', reduced);
      this.el.jumpscare.classList.remove('hidden');
      this.el.jumpscare.classList.add('active');
      this.el.flash.classList.remove('hidden');
      this.el.flash.classList.add('active');
      const duration = reduced ? 900 : 1400;
      clearTimeout(this.jumpscareTimer);
      this.jumpscareTimer = setTimeout(() => {
        this.el.jumpscare.classList.remove('active');
        this.el.jumpscare.classList.add('hidden');
        this.el.flash.classList.remove('active');
        this.el.flash.classList.add('hidden');
        resolve();
      }, duration);
    });
  }

  showCaptured() {
    this.hideHUD();
    this.showScreen('screen-captured');
  }

  setCapturedCountdown(seconds) {
    if (this.el.capturedCountdown) this.el.capturedCountdown.textContent = String(Math.max(0, Math.ceil(seconds)));
  }

  showWin(stats) {
    this.hideHUD();
    if (this.el.winTime) this.el.winTime.textContent = stats.time;
    if (this.el.winHunts) this.el.winHunts.textContent = String(stats.hunts);
    this.showScreen('screen-win');
  }

  fadeTo(black, duration = 400) {
    if (!this.el.fade) return;
    this.el.fade.style.transitionDuration = `${duration}ms`;
    this.el.fade.classList.toggle('visible', black);
  }
}
