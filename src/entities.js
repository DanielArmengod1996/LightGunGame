import * as THREE from 'three';
import { ENEMY_TYPES } from './config.js';

const invisibleMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOutBack = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);

export class Enemy {
  constructor(services, descriptor, targetPosition) {
    this.kind = 'enemy';
    this.services = services;
    this.scene = services.scene;
    this.state = services.state;
    this.audio = services.audio;
    this.definition = ENEMY_TYPES[descriptor.type];
    this.type = descriptor.type;
    this.isHostile = true;
    this.isBoss = Boolean(this.definition.boss);
    this.health = Math.round(this.definition.health * this.state.difficulty.enemyHealth);
    this.maxHealth = this.health;
    this.dead = false;
    this.finished = false;
    this.spawnTime = 0;
    this.spawnDuration = this.isBoss ? 1.7 : .72;
    this.hitFlash = 0;
    this.attackTimer = this.definition.cooldown * (.72 + Math.random() * .42);
    this.attackFlash = 0;
    this.deathTime = 0;
    this.phase = 0;
    this.phaseAnnounced = 0;
    this.targetPosition = targetPosition.clone();
    this.startPosition = this.spawnOrigin(targetPosition, descriptor.origin);
    this.group = new THREE.Group();
    this.group.position.copy(this.startPosition);
    this.group.userData.entityRoot = this;
    this.buildVisuals();
    this.scene.add(this.group);
    if (this.isBoss) this.state.setBossHealth(this.health, this.maxHealth);
    this.audio.monster();
  }

  spawnOrigin(target, origin) {
    const start = target.clone();
    if (origin === 'door') { start.y -= this.definition.height * .7; start.z -= 1.5; }
    if (origin === 'window') start.x += target.x >= this.services.camera.position.x ? 4.5 : -4.5;
    if (origin === 'corner') start.x += target.x >= this.services.camera.position.x ? 5.5 : -5.5;
    if (origin === 'vent') start.y -= 2.8;
    if (origin === 'balcony') start.y += 2.8;
    if (origin === 'behind') start.z -= 5.5;
    return start;
  }

  buildVisuals() {
    const d = this.definition;
    const material = new THREE.SpriteMaterial({
      map: this.services.assets.get(d.sprite), transparent: true, alphaTest: .16,
      depthWrite: false, color: 0xffffff,
    });
    this.sprite = new THREE.Sprite(material);
    this.sprite.center.set(.5, 0);
    this.sprite.scale.set(d.width, d.height, 1);
    this.sprite.position.y = 0;
    this.sprite.raycast = () => {};
    this.group.add(this.sprite);

    const assist = this.state.difficulty.aimAssist;
    this.body = new THREE.Mesh(new THREE.BoxGeometry(d.width * .58 * assist, d.height * .52 * assist, .85), invisibleMaterial.clone());
    this.body.position.y = d.height * .29;
    this.body.userData.target = this; this.body.userData.part = 'body';
    this.group.add(this.body);
    this.head = new THREE.Mesh(new THREE.BoxGeometry(d.width * .32 * assist, d.height * .19 * assist, .9), invisibleMaterial.clone());
    this.head.position.y = d.height * .73;
    this.head.userData.target = this; this.head.userData.part = 'head';
    this.group.add(this.head);

    if (this.isBoss) {
      this.core = new THREE.Mesh(new THREE.SphereGeometry(.52 * assist, 8, 6), invisibleMaterial.clone());
      this.core.position.y = d.height * .5;
      this.core.position.z = .2;
      this.core.userData.target = this; this.core.userData.part = 'core';
      this.group.add(this.core);
    }
  }

  update(dt, time) {
    if (this.finished) return;
    if (this.dead) { this.updateDeath(dt); return; }
    if (this.spawnTime < this.spawnDuration) {
      this.spawnTime += dt;
      const p = easeOutBack(clamp01(this.spawnTime / this.spawnDuration));
      this.group.position.lerpVectors(this.startPosition, this.targetPosition, p);
      this.sprite.material.opacity = clamp01(this.spawnTime / (this.spawnDuration * .4));
      return;
    }

    this.group.position.y = this.targetPosition.y + Math.sin(time * (this.isBoss ? 1.7 : 3.2) + this.targetPosition.x) * (this.isBoss ? .18 : .08);
    this.sprite.scale.x = this.definition.width * (1 + Math.sin(time * 4 + this.targetPosition.z) * .012);
    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      this.sprite.material.color.set(this.hitFlash > .045 ? 0xffd5ad : 0xffffff);
    } else if (this.attackFlash > 0) {
      this.attackFlash -= dt;
      this.sprite.material.color.set(this.attackFlash > .25 ? 0xff5b32 : 0xffffff);
    } else {
      this.sprite.material.color.set(0xffffff);
    }

    this.attackTimer -= dt;
    if (this.attackTimer < .55 && this.attackFlash <= 0) this.attackFlash = .55;
    if (this.attackTimer <= 0) this.attack();

    if (this.isBoss) {
      const ratio = this.health / this.maxHealth;
      this.phase = ratio < .33 ? 3 : ratio < .66 ? 2 : 1;
      if (this.phase > this.phaseAnnounced) {
        this.phaseAnnounced = this.phase;
        if (this.phase > 1) this.services.onBossPhase?.(this.phase);
      }
    }
  }

  attack() {
    const phaseFactor = this.isBoss ? 1 - (this.phase - 1) * .14 : 1;
    this.attackTimer = this.definition.cooldown * this.state.difficulty.enemyCadence * phaseFactor * (.82 + Math.random() * .38);
    this.attackFlash = .55;
    const damage = this.definition.damage * this.state.difficulty.enemyDamage * (this.isBoss && this.phase === 3 ? 1.18 : 1);
    // Enemies telegraph every attack but can miss; this keeps the arcade pressure
    // high without turning a dense multi-enemy wave into unavoidable damage.
    if (Math.random() <= this.state.difficulty.enemyAccuracy) {
      this.services.onPlayerDamage(damage, this.group.position, this.type);
    } else {
      this.services.burst(this.services.camera.position.clone().add(new THREE.Vector3((Math.random() - .5) * 2, (Math.random() - .5), -2)), 0xf09a35, 3);
    }
  }

  hit(part = 'body', multiplier = 1) {
    if (this.dead || this.spawnTime < this.spawnDuration * .35) return { accepted: false };
    const headshot = part === 'head' || part === 'core';
    const damage = (part === 'core' ? 125 : headshot ? 92 : 48) * multiplier;
    this.health -= damage;
    this.hitFlash = .11;
    this.group.position.z -= .08;
    this.state.registerHit({ points: headshot ? 24 : 10, headshot, hostile: true });
    this.audio.impact(headshot);
    this.services.burst(this.group.position.clone().add(new THREE.Vector3(0, this.definition.height * (headshot ? .74 : .38), .4)), headshot ? 0xffb11b : 0x8b1710, headshot ? 11 : 7);
    if (this.isBoss) this.state.setBossHealth(Math.max(0, this.health), this.maxHealth);
    if (this.health <= 0) this.die(headshot);
    return { accepted: true, headshot, hostile: true };
  }

  explosionDamage(amount) {
    if (this.dead) return;
    this.health -= amount;
    this.hitFlash = .18;
    if (this.health <= 0) this.die(false);
    if (this.isBoss) this.state.setBossHealth(Math.max(0, this.health), this.maxHealth);
  }

  die(headshot) {
    if (this.dead) return;
    this.dead = true;
    this.deathTime = 0;
    this.body.userData.target = null; this.head.userData.target = null;
    if (this.core) this.core.userData.target = null;
    this.state.registerKill(this.definition.points, headshot);
    this.services.burst(this.group.position.clone().add(new THREE.Vector3(0, this.definition.height * .45, 0)), 0x8e170c, this.isBoss ? 40 : 16);
    if (this.isBoss) { this.state.setBossHealth(0, this.maxHealth); this.audio.explosion(); this.services.onBossDeath?.(this); }
  }

  updateDeath(dt) {
    this.deathTime += dt;
    const speed = this.isBoss ? .35 : 1;
    this.sprite.material.opacity = Math.max(0, 1 - this.deathTime * speed * .55);
    this.group.rotation.z += dt * speed * (this.targetPosition.x > this.services.camera.position.x ? -1.15 : 1.15);
    this.group.position.y -= dt * speed * (1 + this.deathTime * 2.1);
    if (this.deathTime > (this.isBoss ? 3.4 : 1.35)) this.dispose();
  }

  dispose() {
    this.finished = true;
    this.scene.remove(this.group);
    this.sprite.material.dispose();
    [this.body, this.head, this.core].filter(Boolean).forEach((mesh) => { mesh.geometry.dispose(); mesh.material.dispose(); });
  }
}

export class Civilian {
  constructor(services, descriptor, targetPosition) {
    this.kind = 'civilian'; this.services = services; this.state = services.state; this.scene = services.scene;
    this.dead = false; this.finished = false; this.age = 0; this.duration = 7.5;
    this.group = new THREE.Group(); this.group.position.copy(targetPosition);
    this.startX = targetPosition.x; this.direction = targetPosition.x >= services.camera.position.x ? -1 : 1;
    this.friendly = Boolean(descriptor.friendly);
    const material = new THREE.SpriteMaterial({ map: services.assets.get(this.friendly ? 'friendly' : 'civilian'), transparent: true, alphaTest: .1, depthWrite: false });
    this.sprite = new THREE.Sprite(material); this.sprite.center.set(.5, 0); this.sprite.scale.set(2.2, 3.8, 1); this.sprite.raycast = () => {}; this.group.add(this.sprite);
    this.body = new THREE.Mesh(new THREE.BoxGeometry(1.2 * this.state.difficulty.aimAssist, 3.1, .7), invisibleMaterial.clone());
    this.body.position.y = 1.55; this.body.userData.target = this; this.body.userData.part = 'body'; this.group.add(this.body);
    this.scene.add(this.group); this.state.civiliansTotal += 1; this.services.ui.callout(this.friendly ? 'SECURITY SURVIVOR — HOLD FIRE' : 'CIVILIAN — HOLD FIRE');
  }

  update(dt, time) {
    if (this.finished) return;
    this.age += dt;
    if (this.dead) {
      this.sprite.material.opacity = Math.max(0, 1 - this.age * 1.3);
      this.group.rotation.z += dt * 1.8;
      if (this.age > 1) this.dispose();
      return;
    }
    this.group.position.x = this.startX + this.direction * this.age * 1.8;
    this.sprite.position.y = Math.abs(Math.sin(time * 7)) * .08;
    if (this.age >= this.duration) { this.state.saveCivilian(); this.services.ui.callout('SURVIVOR SECURED  +500'); this.dispose(); }
  }

  hit() {
    if (this.dead) return { accepted: false };
    this.state.registerHit({ hostile: false });
    this.state.harmCivilian(); this.services.audio.civilian();
    this.dead = true; this.age = 0; this.body.userData.target = null;
    this.services.burst(this.group.position.clone().add(new THREE.Vector3(0, 2, 0)), 0xa51d12, 8);
    return { accepted: true, headshot: false, hostile: false };
  }

  explosionDamage() { if (!this.dead) this.hit(); }
  dispose() { this.finished = true; this.scene.remove(this.group); this.sprite.material.dispose(); this.body.geometry.dispose(); this.body.material.dispose(); }
}

export class DestructibleProp {
  constructor(services, descriptor, targetPosition) {
    this.kind = 'prop'; this.services = services; this.scene = services.scene; this.state = services.state;
    this.propType = descriptor.prop; this.dead = false; this.finished = false; this.health = this.propType === 'barrel' ? 34 : 65; this.age = 0;
    const isBarrel = this.propType === 'barrel';
    const geometry = isBarrel ? new THREE.CylinderGeometry(.65, .65, 1.9, 9) : new THREE.BoxGeometry(2.2, 2, 2.2);
    const material = new THREE.MeshLambertMaterial({ color: isBarrel ? 0x9d2d18 : 0x6c5137, emissive: isBarrel ? 0x2c0601 : 0x000000 });
    this.mesh = new THREE.Mesh(geometry, material); this.mesh.position.copy(targetPosition); this.mesh.position.y += isBarrel ? .95 : 1;
    this.mesh.userData.target = this; this.mesh.userData.part = 'body'; this.scene.add(this.mesh);
  }

  update(dt) {
    if (!this.dead) return;
    this.age += dt;
    this.mesh.scale.multiplyScalar(Math.max(.84, 1 - dt * 1.5));
    this.mesh.material.opacity = Math.max(0, 1 - this.age * 2); this.mesh.material.transparent = true;
    if (this.age > .52) this.dispose();
  }

  hit() {
    if (this.dead) return { accepted: false };
    this.state.registerHit({ hostile: false });
    this.health -= 48; this.mesh.material.emissive.setHex(0x7a260e);
    if (this.health <= 0) this.destroy();
    return { accepted: true, headshot: false, hostile: false };
  }

  explosionDamage(amount) { if (!this.dead && amount > 20) this.destroy(); }

  destroy() {
    if (this.dead) return; this.dead = true; this.mesh.userData.target = null;
    if (this.propType === 'barrel') {
      this.services.audio.explosion(); this.services.explode(this.mesh.position.clone(), 9.5, 135); this.state.addScore(220);
    } else {
      this.services.burst(this.mesh.position.clone(), 0xa06b34, 14); this.services.spawnPickup(this.mesh.position.clone()); this.state.addScore(140);
    }
  }

  dispose() { this.finished = true; this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

export class BonusTarget {
  constructor(services, targetPosition) {
    this.kind = 'bonus'; this.services = services; this.state = services.state; this.scene = services.scene;
    this.finished = false; this.dead = false; this.age = 0;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: services.assets.get('target'), transparent: true, alphaTest: .1, depthWrite: false }));
    this.sprite.scale.set(1.1, 1.1, 1); this.sprite.position.copy(targetPosition); this.sprite.userData.target = this; this.sprite.userData.part = 'target'; this.scene.add(this.sprite);
  }
  update(dt, time) { this.age += dt; this.sprite.material.rotation += dt; this.sprite.material.opacity = .72 + Math.sin(time * 6) * .25; if (this.age > 11) this.dispose(); }
  hit() { if (this.dead) return { accepted: false }; this.dead = true; this.state.registerHit({ hostile: false }); this.state.addScore(900); this.state.addTimeBonus(3); this.services.audio.pickup(); this.services.ui.callout('HIDDEN SIGIL  +900  TIME +3'); this.dispose(); return { accepted: true, headshot: false, hostile: false }; }
  dispose() { if (this.finished) return; this.finished = true; this.scene.remove(this.sprite); this.sprite.material.dispose(); }
}

export class Pickup {
  constructor(services, kind, position) {
    this.kind = 'pickup'; this.pickupType = kind; this.services = services; this.state = services.state; this.scene = services.scene;
    this.finished = false; this.age = 0; this.baseY = position.y + 1.2;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: services.assets.get(kind), transparent: true, alphaTest: .1, depthWrite: false }));
    this.sprite.position.copy(position); this.sprite.position.y = this.baseY; this.sprite.scale.set(1.2, 1.2, 1); this.sprite.userData.target = this; this.sprite.userData.part = 'pickup'; this.scene.add(this.sprite);
  }
  update(dt, time) { this.age += dt; this.sprite.position.y = this.baseY + Math.sin(time * 4) * .18; this.sprite.material.rotation += dt; if (this.age > 10) this.dispose(); }
  hit() {
    if (this.finished) return { accepted: false }; this.state.registerHit({ hostile: false });
    if (this.pickupType === 'health') this.state.heal(28);
    if (this.pickupType === 'ammo') { this.state.ammo = 8; this.state.emit('ammo'); }
    if (this.pickupType === 'time') this.state.addTimeBonus(8);
    this.state.addScore(300); this.services.audio.pickup(); this.services.ui.callout(`${this.pickupType.toUpperCase()} BONUS  +300`); this.dispose();
    return { accepted: true, headshot: false, hostile: false };
  }
  dispose() { if (this.finished) return; this.finished = true; this.scene.remove(this.sprite); this.sprite.material.dispose(); }
}
