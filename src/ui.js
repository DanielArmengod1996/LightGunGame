import { MAGAZINE_SIZE, STAGES } from './config.js';

const $ = (selector) => document.querySelector(selector);

export class Interface {
  constructor(state) {
    this.state = state;
    this.elements = {
      title: $('#title-screen'), loading: $('#loading-screen'), loadingStatus: $('#loading-status'),
      pause: $('#pause-screen'), end: $('#end-screen'), hud: $('#hud'), crosshair: $('#crosshair'),
      health: $('#health-value'), healthFill: $('#health-fill'), ammo: $('#ammo-value'),
      reload: $('#reload-meter i'), score: $('#score-value'), combo: $('#combo-value'),
      progress: $('#progress-value'), progressFill: $('#progress-fill'), marker: $('#progress-marker'),
      objective: $('#objective'), boss: $('#boss-panel'), bossFill: $('#boss-fill'), bossName: $('#boss-name'),
      stageCard: $('#stage-card'), stageKicker: $('#stage-kicker'), stageTitle: $('#stage-title'), callout: $('#callout'),
      damage: $('#damage-vignette'), flash: $('#muzzle-flash'), mute: $('#mute-button'),
      cover: $('#cover-shutter'), coverHint: $('#cover-hint'),
    };
    this.selectedDifficulty = 'operative';
    this.bindState();
  }

  bindControls(actions) {
    document.querySelectorAll('[data-difficulty]').forEach((button) => {
      button.addEventListener('click', () => {
        document.querySelectorAll('[data-difficulty]').forEach((item) => item.classList.remove('selected'));
        button.classList.add('selected');
        this.selectedDifficulty = button.dataset.difficulty;
      });
    });
    $('#start-button').addEventListener('click', () => actions.start(this.selectedDifficulty));
    $('#pause-button').addEventListener('click', (event) => { event.stopPropagation(); actions.pause(); });
    $('#resume-button').addEventListener('click', () => actions.resume());
    $('#restart-pause-button').addEventListener('click', () => actions.restart());
    $('#restart-button').addEventListener('click', () => actions.restart());
    $('#title-button').addEventListener('click', () => actions.title());
    this.elements.mute.addEventListener('click', (event) => { event.stopPropagation(); this.setMuted(actions.mute()); });
  }

  bindState() {
    this.state.addEventListener('health', () => this.updateHealth());
    this.state.addEventListener('ammo', () => this.updateAmmo());
    this.state.addEventListener('score', () => this.updateScore());
    this.state.addEventListener('combo', () => this.updateCombo());
    this.state.addEventListener('progress', () => this.updateProgress());
    this.state.addEventListener('boss', () => this.updateBoss());
    this.state.addEventListener('civilianHit', () => this.callout('CIVILIAN HIT!  -1000'));
    this.state.addEventListener('end', (event) => this.showEnd(event.detail.victory));
  }

  setLoading(progress, asset = '') {
    this.elements.loadingStatus.textContent = `${Math.round(progress * 100).toString().padStart(2, '0')}% // ${asset.toUpperCase()}`;
  }

  ready() {
    this.elements.loading.classList.remove('visible');
    this.elements.title.classList.add('visible');
  }

  showTitle() {
    this.hideAllOverlays();
    this.elements.title.classList.add('visible');
    this.elements.hud.classList.add('hidden');
    this.elements.crosshair.classList.remove('active');
  }

  showGame() {
    this.hideAllOverlays();
    this.elements.hud.classList.remove('hidden');
    this.elements.crosshair.classList.add('active');
    this.updateAll();
  }

  showPause() {
    this.elements.pause.classList.add('visible');
    this.elements.crosshair.classList.remove('active');
  }

  hidePause() {
    this.elements.pause.classList.remove('visible');
    this.elements.crosshair.classList.add('active');
  }

  showEnd(victory) {
    this.hideAllOverlays();
    const s = this.state;
    $('#end-kicker').textContent = victory ? 'FACILITY PURGED' : 'MISSION TERMINATED';
    $('#end-title').textContent = victory ? 'BREACH SEALED' : 'SIGNAL LOST';
    $('#end-message').textContent = victory ? 'The Hierophant is dead. Dawn reaches Facility 13.' : 'The facility remains compromised.';
    $('#result-score').textContent = s.score.toLocaleString();
    $('#result-accuracy').textContent = `${s.accuracy}%`;
    $('#result-headshots').textContent = s.headshots;
    $('#result-combo').textContent = `x${s.maxComboMultiplier.toFixed(1)}`;
    $('#result-civilians').textContent = `${s.civiliansSaved}/${s.civiliansTotal}`;
    $('#result-time').textContent = s.finalTimeBonus.toLocaleString();
    const grade = victory ? (s.score > 24000 && s.accuracy >= 70 ? 'S' : s.score > 17000 ? 'A' : s.score > 11000 ? 'B' : 'C') : 'D';
    $('#mission-grade').textContent = grade;
    this.elements.end.classList.add('visible');
    this.elements.crosshair.classList.remove('active');
  }

  hideAllOverlays() {
    [this.elements.title, this.elements.pause, this.elements.end, this.elements.loading].forEach((element) => element.classList.remove('visible'));
  }

  stage(index) {
    const stage = STAGES[index];
    this.elements.stageKicker.textContent = `SECTOR ${(index + 1).toString().padStart(2, '0')} / ${STAGES.length.toString().padStart(2, '0')}`;
    this.elements.stageTitle.textContent = stage.title;
    this.elements.objective.textContent = stage.objective;
    this.elements.stageCard.classList.remove('show');
    void this.elements.stageCard.offsetWidth;
    this.elements.stageCard.classList.add('show');
  }

  callout(text) {
    this.elements.callout.textContent = text;
    this.elements.callout.classList.remove('show');
    void this.elements.callout.offsetWidth;
    this.elements.callout.classList.add('show');
  }

  positionCrosshair(x, y) {
    this.elements.crosshair.style.left = `${x}px`;
    this.elements.crosshair.style.top = `${y}px`;
  }

  hitMarker(headshot = false) {
    this.elements.crosshair.classList.remove('hit', 'headshot');
    void this.elements.crosshair.offsetWidth;
    this.elements.crosshair.classList.add('hit');
    if (headshot) this.elements.crosshair.classList.add('headshot');
    window.setTimeout(() => this.elements.crosshair.classList.remove('hit', 'headshot'), 150);
  }

  muzzleFlash() { this.animateClass(this.elements.flash, 'fire', 110); }
  damageFlash() { this.animateClass(this.elements.damage, 'hit', 390); }

  setReloading(progress) {
    this.elements.reload.style.width = `${Math.min(1, progress) * 100}%`;
    this.elements.crosshair.classList.toggle('reloading', progress > 0 && progress < 1);
  }

  setCoverAvailable(available) {
    this.elements.coverHint.classList.toggle('hidden', !available);
  }

  setCovered(active, side = 1) {
    this.elements.cover.classList.toggle('active', active);
    this.elements.cover.classList.toggle('right', side > 0);
    this.elements.coverHint.classList.toggle('engaged', active);
    this.elements.coverHint.innerHTML = active ? '<b>COVERED</b> · RELOADING' : '<b>RMB</b> COVER + RELOAD';
    this.elements.crosshair.classList.toggle('covered', active);
  }

  setCoverReloading(reloading) {
    if (!this.elements.cover.classList.contains('active')) return;
    this.elements.coverHint.innerHTML = reloading
      ? '<b>COVERED</b> · RELOADING'
      : '<b>READY</b> · RELEASE RMB OR LEFT-CLICK TO FIRE';
  }

  coverImpact() { this.animateClass(this.elements.cover, 'impact', 190); }

  setMuted(muted) {
    this.elements.mute.textContent = muted ? '×' : '♪';
    this.elements.mute.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
  }

  updateAll() { this.updateHealth(); this.updateAmmo(); this.updateScore(); this.updateCombo(); this.updateProgress(); this.updateBoss(); }
  updateHealth() { this.elements.health.textContent = Math.ceil(this.state.health); this.elements.healthFill.style.width = `${this.state.health}%`; }
  updateAmmo() { this.elements.ammo.textContent = this.state.ammo; this.elements.ammo.classList.toggle('empty', this.state.ammo === 0); }
  updateScore() { this.elements.score.textContent = Math.round(this.state.score).toString().padStart(7, '0'); }
  updateCombo() { this.elements.combo.textContent = `CHAIN x${this.state.comboMultiplier.toFixed(1)}`; }
  updateProgress() {
    const percent = Math.floor(this.state.missionProgress * 100);
    this.elements.progress.textContent = `${percent.toString().padStart(2, '0')}%`;
    this.elements.progressFill.style.width = `${percent}%`;
    this.elements.marker.style.left = `${percent}%`;
  }
  updateBoss() {
    const visible = this.state.bossMaxHealth > 0 && this.state.bossHealth > 0;
    this.elements.boss.classList.toggle('hidden', !visible);
    if (visible) this.elements.bossFill.style.width = `${(this.state.bossHealth / this.state.bossMaxHealth) * 100}%`;
  }

  animateClass(element, name, duration) {
    element.classList.remove(name); void element.offsetWidth; element.classList.add(name);
    window.setTimeout(() => element.classList.remove(name), duration);
  }
}
