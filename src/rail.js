import * as THREE from 'three';
import { STAGES } from './config.js';

export class RailController extends EventTarget {
  constructor(camera, state, encounters, environment) {
    super();
    this.camera = camera;
    this.state = state;
    this.encounters = encounters;
    this.environment = environment;
    this.stageIndex = 0;
    this.progress = 0;
    this.preTriggered = false;
    this.holding = false;
    this.holdCompleted = false;
    this.shake = 0;
    this.shakeStrength = 0;
    this.coverAmount = 0;
    this.coverTarget = 0;
    this.coverSide = 1;
    this.curve = null;
    this.basePosition = new THREE.Vector3();
  }

  reset() {
    this.stageIndex = 0; this.progress = 0; this.preTriggered = false; this.holding = false; this.holdCompleted = false;
    this.coverAmount = 0; this.coverTarget = 0;
    this.configureStage(0);
    this.updateCamera(0);
  }

  configureStage(index) {
    const stage = STAGES[index];
    if (!stage) return;
    this.stageIndex = index;
    this.progress = 0;
    this.preTriggered = false;
    this.holding = false;
    this.holdCompleted = false;
    this.coverSide = index % 2 === 0 ? -1 : 1;
    this.coverTarget = 0;
    const from = new THREE.Vector3(...stage.from);
    const mid = new THREE.Vector3(...stage.mid);
    const to = new THREE.Vector3(...stage.to);
    this.curve = new THREE.CatmullRomCurve3([from, mid, to], false, 'catmullrom', .35);
    this.environment.setStage(index);
    this.encounters.beginStage(index, stage);
    this.dispatchEvent(new CustomEvent('stage', { detail: { index, stage } }));
  }

  update(dt) {
    if (this.state.status !== 'playing') return;
    const stage = STAGES[this.stageIndex];
    if (!stage) return;

    if (!this.preTriggered && this.progress >= .18) {
      this.preTriggered = true;
      this.encounters.spawnPre(stage.pre ?? []);
    }

    if (!this.holding && !this.holdCompleted && this.progress >= stage.holdAt) {
      this.holding = true;
      this.progress = stage.holdAt;
      this.encounters.beginHold(stage.waves);
      this.dispatchEvent(new CustomEvent('hold', { detail: { stage } }));
    }

    if (this.holding) {
      if (this.encounters.holdClear) { this.holding = false; this.holdCompleted = true; }
    } else {
      const pace = this.encounters.hostileCount > 0 ? .42 : 1;
      this.progress = Math.min(1, this.progress + (dt / stage.duration) * pace);
    }

    if (this.progress >= 1) {
      if (this.stageIndex >= STAGES.length - 1) {
        if (this.encounters.hostileCount === 0) this.state.victory();
      } else {
        this.configureStage(this.stageIndex + 1);
      }
    }

    this.updateCamera(dt);
    this.state.setStage(this.stageIndex, this.progress);
  }

  updateCamera(dt) {
    if (!this.curve) return;
    const p = Math.min(.999, Math.max(0, this.progress));
    this.curve.getPointAt(p, this.basePosition);
    const tangent = this.curve.getTangentAt(p).normalize();
    this.coverAmount += (this.coverTarget - this.coverAmount) * (1 - Math.exp(-dt * 12));
    this.camera.position.copy(this.basePosition);
    if (this.coverAmount > .001) {
      const right = tangent.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
      this.camera.position.addScaledVector(right, this.coverSide * this.coverAmount * 2.8);
      this.camera.position.y -= this.coverAmount * 1.25;
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      const amount = this.shakeStrength * Math.min(1, this.shake * 10);
      this.camera.position.x += (Math.random() - .5) * amount;
      this.camera.position.y += (Math.random() - .5) * amount;
    }
    const target = this.basePosition.clone().addScaledVector(tangent, 18);
    target.y -= .15;
    this.camera.lookAt(target);
  }

  kick(strength = .18, duration = .12) {
    this.shakeStrength = Math.max(this.shakeStrength, strength);
    this.shake = Math.max(this.shake, duration);
  }

  canTakeCover() {
    const activeCombat = this.holding || this.encounters.hostileCount > 0;
    return this.state.status === 'playing' && activeCombat && !this.holdCompleted;
  }

  setCover(active) {
    this.coverTarget = active && this.canTakeCover() ? 1 : 0;
  }
}
