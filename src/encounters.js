import * as THREE from 'three';
import { Enemy, Civilian, DestructibleProp, BonusTarget, Pickup } from './entities.js';

export class EncounterController {
  constructor({ scene, camera, assets, state, audio, ui }) {
    Object.assign(this, { scene, camera, assets, state, audio, ui });
    this.targets = [];
    this.effects = [];
    this.stage = null;
    this.stageIndex = 0;
    this.pending = [];
    this.holdWaves = [];
    this.holdClock = 0;
    this.inHold = false;
    this.allHoldEventsSpawned = false;
    this.services = {
      scene, camera, assets, state, audio, ui,
      burst: (position, color, count) => this.burst(position, color, count),
      explode: (position, radius, damage) => this.explode(position, radius, damage),
      spawnPickup: (position) => this.spawnPickup(position),
      onPlayerDamage: (damage, position, type) => this.onPlayerDamage(damage, position, type),
      onBossPhase: (phase) => this.onBossPhase(phase),
      onBossDeath: () => { this.ui.callout('HIEROPHANT CORE COLLAPSE'); },
    };
  }

  setRail(rail) { this.rail = rail; }
  get hostileCount() { return this.targets.filter((target) => target.isHostile && !target.dead && !target.finished).length; }
  get holdClear() { return this.inHold && this.allHoldEventsSpawned && this.hostileCount === 0 && this.holdClock > 1; }

  reset() {
    this.targets.forEach((target) => target.dispose?.());
    this.effects.forEach((effect) => this.disposeEffect(effect));
    this.targets = []; this.effects = []; this.pending = []; this.holdWaves = [];
    this.inHold = false; this.allHoldEventsSpawned = false; this.holdClock = 0;
  }

  beginStage(index, stage) {
    this.stageIndex = index; this.stage = stage; this.inHold = false; this.pending = [];
    if (index > 0) this.audio.door();
  }

  spawnPre(events) {
    events.forEach((event) => this.pending.push({ ...event, due: event.delay ?? 0 }));
  }

  beginHold(events) {
    this.inHold = true; this.holdClock = 0; this.allHoldEventsSpawned = false;
    this.holdWaves = events.map((event) => ({ ...event, spawned: false }));
    const hiddenPosition = this.worldPosition({ x: this.stageIndex % 2 ? -8.5 : 8.5, y: 3.6, distance: 38 });
    this.targets.push(new BonusTarget(this.services, hiddenPosition));
    this.ui.callout(this.stage.finalBoss ? 'FINAL EXTERMINATION' : this.stage.miniboss ? 'MINIBOSS DETECTED' : 'HOSTILE WAVE');
    this.audio.alarm();
  }

  update(dt, time) {
    if (this.state.status !== 'playing') return;
    this.pending.forEach((event) => { event.due -= dt; });
    const due = this.pending.filter((event) => event.due <= 0);
    this.pending = this.pending.filter((event) => event.due > 0);
    due.forEach((event) => this.spawnEvent(event));

    if (this.inHold) {
      this.holdClock += dt;
      this.holdWaves.forEach((event) => {
        if (!event.spawned && this.holdClock >= (event.delay ?? 0)) { event.spawned = true; this.spawnEvent(event); }
      });
      this.allHoldEventsSpawned = this.holdWaves.every((event) => event.spawned);
    }

    this.targets.forEach((target) => target.update(dt, time));
    this.targets = this.targets.filter((target) => !target.finished);
    this.effects.forEach((effect) => this.updateEffect(effect, dt));
    this.effects = this.effects.filter((effect) => effect.life > 0);
  }

  spawnEvent(event) {
    if (event.enemies) event.enemies.forEach((descriptor) => this.spawnEnemy(descriptor));
    if (event.civilian) this.spawnCivilian(event);
    if (event.friendly) this.spawnCivilian(event);
    if (event.prop) this.spawnProp(event);
  }

  worldPosition(descriptor) {
    const camera = this.rail?.basePosition ?? this.camera.position;
    return new THREE.Vector3(
      camera.x + descriptor.x,
      camera.y - 3 + (descriptor.y ?? 0),
      camera.z - descriptor.distance,
    );
  }

  spawnEnemy(descriptor) {
    const enemy = new Enemy(this.services, descriptor, this.worldPosition(descriptor));
    this.targets.push(enemy);
    if (enemy.isBoss) { this.ui.callout('THE IRON HIEROPHANT'); this.audio.boss(); }
  }

  spawnCivilian(descriptor) { this.targets.push(new Civilian(this.services, descriptor, this.worldPosition(descriptor))); }
  spawnProp(descriptor) { this.targets.push(new DestructibleProp(this.services, descriptor, this.worldPosition(descriptor))); }
  spawnPickup(position) {
    const roll = Math.random();
    const kind = this.state.health < 55 && roll < .55 ? 'health' : roll < .78 ? 'time' : 'ammo';
    this.targets.push(new Pickup(this.services, kind, position));
  }

  onPlayerDamage(damage, position, type) {
    if (this.state.covered) {
      this.audio.impact(false);
      this.ui.coverImpact();
      this.rail?.kick(.12, .08);
      return;
    }
    this.state.hurt(damage);
    this.audio.hurt(); this.ui.damageFlash(); this.rail?.kick(type === 'archon' ? .72 : .36, .28);
    this.burst(this.camera.position.clone().add(new THREE.Vector3(0, 0, -1.8)), 0xf23b18, 7);
  }

  onBossPhase(phase) {
    this.ui.callout(phase === 2 ? 'BOSS CORE EXPOSED' : 'HIEROPHANT ENRAGED');
    this.audio.boss(); this.rail?.kick(.7, .5);
    const additions = phase === 2
      ? [{ type: 'stalker', x: -7, y: 0, distance: 18, origin: 'corner' }, { type: 'stalker', x: 7, y: 0, distance: 18, origin: 'corner' }]
      : [{ type: 'spitter', x: -6, y: 2, distance: 25, origin: 'balcony' }, { type: 'spitter', x: 6, y: 2, distance: 25, origin: 'balcony' }];
    additions.forEach((descriptor) => this.spawnEnemy(descriptor));
  }

  explode(position, radius, damage) {
    this.burst(position, 0xff5a17, 32, 2.8);
    this.targets.forEach((target) => {
      const object = target.group ?? target.mesh ?? target.sprite;
      if (!object?.position || target.finished) return;
      const distance = object.position.distanceTo(position);
      if (distance <= radius) target.explosionDamage?.(damage * (1 - distance / radius * .55));
    });
    this.rail?.kick(.9, .55);
  }

  burst(position, color = 0xff4c18, count = 10, speed = 1.5) {
    const group = new THREE.Group(); group.position.copy(position);
    const material = new THREE.MeshBasicMaterial({ color, transparent: true });
    const particles = [];
    for (let i = 0; i < Math.min(count, 42); i += 1) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(.06 + Math.random() * .08, .06 + Math.random() * .08, .06), material);
      const velocity = new THREE.Vector3((Math.random() - .5) * speed, (Math.random() * .8 + .2) * speed, (Math.random() - .5) * speed);
      particles.push({ mesh, velocity }); group.add(mesh);
    }
    this.scene.add(group); this.effects.push({ group, material, particles, life: .65, maxLife: .65 });
  }

  updateEffect(effect, dt) {
    effect.life -= dt;
    effect.particles.forEach((particle) => {
      particle.velocity.y -= dt * 2.8;
      particle.mesh.position.addScaledVector(particle.velocity, dt);
    });
    effect.material.opacity = Math.max(0, effect.life / effect.maxLife);
    if (effect.life <= 0) this.disposeEffect(effect);
  }

  disposeEffect(effect) {
    if (!effect.group.parent) return;
    this.scene.remove(effect.group);
    effect.particles.forEach(({ mesh }) => mesh.geometry.dispose());
    effect.material.dispose();
  }
}
