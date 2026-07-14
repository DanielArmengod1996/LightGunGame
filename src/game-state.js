import { DIFFICULTIES, MAGAZINE_SIZE, STAGES, TARGET_MISSION_SECONDS } from './config.js';

export class GameState extends EventTarget {
  constructor() {
    super();
    this.difficultyKey = 'operative';
    this.status = 'loading';
    this.resetRun();
  }

  get difficulty() { return DIFFICULTIES[this.difficultyKey]; }
  get accuracy() { return this.shots ? Math.round((this.hits / this.shots) * 100) : 100; }

  setDifficulty(key) {
    if (DIFFICULTIES[key]) this.difficultyKey = key;
  }

  resetRun() {
    this.health = 100;
    this.ammo = MAGAZINE_SIZE;
    this.reloading = false;
    this.covered = false;
    this.reloadProgress = 0;
    this.score = 0;
    this.combo = 0;
    this.comboMultiplier = 1;
    this.maxComboMultiplier = 1;
    this.comboTimer = 0;
    this.shots = 0;
    this.hits = 0;
    this.headshots = 0;
    this.kills = 0;
    this.civiliansSaved = 0;
    this.civiliansTotal = 0;
    this.civiliansHit = 0;
    this.bonusTime = 0;
    this.elapsed = 0;
    this.stageIndex = 0;
    this.stageProgress = 0;
    this.missionProgress = 0;
    this.bossHealth = 0;
    this.bossMaxHealth = 0;
    this.finalTimeBonus = 0;
  }

  start() {
    this.resetRun();
    this.status = 'playing';
    this.emit('start');
  }

  update(dt) {
    if (this.status !== 'playing') return;
    this.elapsed += dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.breakCombo();
    }
  }

  registerShot() {
    this.shots += 1;
    this.ammo = Math.max(0, this.ammo - 1);
    this.emit('ammo');
  }

  registerHit({ points = 0, headshot = false, hostile = true } = {}) {
    this.hits += 1;
    if (!hostile) return;
    this.combo += 1;
    this.comboTimer = 3.2;
    this.comboMultiplier = Math.min(5, 1 + Math.floor(this.combo / 4) * .5);
    this.maxComboMultiplier = Math.max(this.maxComboMultiplier, this.comboMultiplier);
    if (headshot) this.headshots += 1;
    if (points) this.addScore(points * (headshot ? 1.5 : 1));
    this.emit('combo');
  }

  registerMiss() {
    this.breakCombo();
    this.emit('miss');
  }

  registerKill(basePoints, headshot = false) {
    this.kills += 1;
    const killValue = basePoints * (headshot ? 1.35 : 1) * this.comboMultiplier * this.difficulty.score;
    this.addScore(killValue);
  }

  hurt(amount) {
    if (this.status !== 'playing') return;
    this.health = Math.max(0, this.health - amount);
    this.breakCombo();
    this.emit('health');
    if (this.health <= 0) this.gameOver();
  }

  heal(amount) {
    this.health = Math.min(100, this.health + amount);
    this.emit('health');
  }

  harmCivilian() {
    this.civiliansHit += 1;
    this.score = Math.max(0, this.score - 1000);
    this.hurt(12);
    this.emit('civilianHit');
  }

  saveCivilian() {
    this.civiliansSaved += 1;
    this.addScore(500);
  }

  addScore(value) {
    this.score = Math.max(0, Math.round(this.score + value));
    this.emit('score');
  }

  addTimeBonus(seconds) {
    this.bonusTime += seconds;
    this.addScore(seconds * 100);
  }

  breakCombo() {
    this.combo = 0;
    this.comboMultiplier = 1;
    this.comboTimer = 0;
    this.emit('combo');
  }

  setStage(index, localProgress) {
    this.stageIndex = index;
    this.stageProgress = localProgress;
    this.missionProgress = Math.min(1, (index + localProgress) / STAGES.length);
    this.emit('progress');
  }

  setBossHealth(current, max) {
    this.bossHealth = current;
    this.bossMaxHealth = max;
    this.emit('boss');
  }

  pause() {
    if (this.status !== 'playing') return;
    this.status = 'paused';
    this.emit('pause');
  }

  resume() {
    if (this.status !== 'paused') return;
    this.status = 'playing';
    this.emit('resume');
  }

  gameOver() {
    if (this.status === 'gameover') return;
    this.status = 'gameover';
    this.finalTimeBonus = 0;
    this.emit('end', { victory: false });
  }

  victory() {
    if (this.status !== 'playing') return;
    this.status = 'victory';
    const effectiveTime = Math.max(0, this.elapsed - this.bonusTime);
    this.finalTimeBonus = Math.max(0, Math.round((TARGET_MISSION_SECONDS - effectiveTime) * 35));
    this.score += this.finalTimeBonus + Math.round(this.accuracy * 30);
    this.emit('score');
    this.emit('end', { victory: true });
  }

  emit(name, detail = {}) {
    this.dispatchEvent(new CustomEvent(name, { detail }));
  }
}
