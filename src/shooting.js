import * as THREE from 'three';
import { MAGAZINE_SIZE } from './config.js';

// A crate is cover visually, but enemies often lean or rise from directly behind
// one. Raycasting returns the crate first even when the crosshair is centered on
// the enemy's overlapping hit zone, so prefer that hostile hit in this one case.
// Barrels keep normal depth priority because shooting them is an intentional tactic.
export function selectTargetIntersection(intersections) {
  const targetHits = intersections.filter(({ object }) => {
    const target = object.userData?.target;
    return target && !target.finished;
  });
  const nearest = targetHits[0];
  if (!nearest) return null;

  const nearestTarget = nearest.object.userData.target;
  if (nearestTarget.kind === 'prop' && nearestTarget.propType === 'crate') {
    return targetHits.find(({ object }) => object.userData.target.isHostile) ?? nearest;
  }
  return nearest;
}

export class ShootingSystem {
  constructor({ canvas, viewport, scene, camera, state, audio, ui, rail, environment, encounters }) {
    Object.assign(this, { canvas, viewport, scene, camera, state, audio, ui, rail, environment, encounters });
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(0, 0);
    this.clientPoint = { x: viewport.clientWidth / 2, y: viewport.clientHeight / 2 };
    this.reloadElapsed = 0;
    this.coverHeld = false;
    this.coverAvailable = false;
    this.muzzleLight = new THREE.PointLight(0xffc26b, 0, 8);
    this.camera.add(this.muzzleLight);
    this.muzzleLight.position.set(.35, -.35, -1);
    this.bind();
  }

  bind() {
    this.viewport.addEventListener('pointermove', (event) => this.move(event));
    this.canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      if (event.button === 0) this.shoot();
      if (event.button === 1) this.reload();
      if (event.button === 2) this.beginCoverReload();
    });
    window.addEventListener('pointerup', (event) => { if (event.button === 2) this.releaseCover(); });
    window.addEventListener('pointercancel', () => this.releaseCover());
    window.addEventListener('blur', () => this.releaseCover());
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    this.canvas.addEventListener('auxclick', (event) => event.preventDefault());
  }

  move(event) {
    const rect = this.viewport.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
    this.clientPoint = { x, y };
    this.pointer.set((x / rect.width) * 2 - 1, -(y / rect.height) * 2 + 1);
    this.ui.positionCrosshair(x, y);
  }

  shoot() {
    if (this.state.status !== 'playing' || this.state.reloading) return;
    // Once the reload is complete, firing automatically peeks out from cover so
    // the player can immediately engage enemies visible over the barricade.
    if (this.state.covered) {
      this.coverHeld = false;
      this.setCovered(false);
      this.ui.callout('PEEK FIRE');
    }
    if (this.state.ammo <= 0) { this.audio.empty(); this.ui.callout('EMPTY — RELOAD'); this.reload(); return; }
    this.state.registerShot(); this.audio.shot(); this.ui.muzzleFlash(); this.rail.kick(.2, .1);
    this.muzzleLight.intensity = 7;
    window.setTimeout(() => { this.muzzleLight.intensity = 0; }, 55);

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const intersections = this.raycaster.intersectObjects(this.scene.children, true);
    let accepted = false;
    const targetIntersection = selectTargetIntersection(intersections);
    if (targetIntersection) {
      const target = targetIntersection.object.userData.target;
      const result = target.hit(targetIntersection.object.userData.part ?? 'body');
      if (result?.accepted) {
        accepted = true; this.ui.hitMarker(result.headshot);
        if (result.headshot) this.ui.callout('HEADSHOT');
      }
    }

    if (!accepted) {
      const surface = intersections.find((hit) => hit.object.material?.opacity !== 0 && !hit.object.userData.target && hit.object.type !== 'Sprite');
      if (surface) {
        const normal = surface.face?.normal?.clone() ?? new THREE.Vector3(0, 0, 1);
        if (surface.object.matrixWorld) normal.transformDirection(surface.object.matrixWorld);
        this.environment.addImpact(surface.point, normal);
        this.encounters.burst(surface.point, 0xf2a443, 5, .8);
      }
      this.state.registerMiss();
    }

    if (this.state.ammo === 0) this.ui.callout('MAG EMPTY');
  }

  reload() {
    if (this.state.status !== 'playing' || this.state.reloading || this.state.ammo === MAGAZINE_SIZE) return;
    this.state.reloading = true; this.state.reloadProgress = 0; this.reloadElapsed = 0;
    this.audio.reload(); this.ui.callout('RELOADING');
  }

  beginCoverReload() {
    if (this.state.status !== 'playing') return;
    this.coverHeld = true;
    if (this.rail.canTakeCover()) this.setCovered(true);
    this.reload();
    this.ui.setCoverReloading(this.state.reloading);
  }

  releaseCover() {
    this.coverHeld = false;
    // A quick click still completes its reload safely behind cover.
    if (!this.state.reloading) this.setCovered(false);
  }

  setCovered(active) {
    const covered = Boolean(active && this.rail.canTakeCover());
    this.state.covered = covered;
    this.rail.setCover(covered);
    this.ui.setCovered(covered, this.rail.coverSide);
  }

  update(dt) {
    if (this.state.status !== 'playing') return;
    const available = this.rail.canTakeCover();
    if (available !== this.coverAvailable) {
      this.coverAvailable = available;
      this.ui.setCoverAvailable(available);
    }
    if (this.state.covered && !available) this.setCovered(false);
    if (!this.state.reloading) return;
    this.reloadElapsed += dt;
    const duration = this.state.difficulty.reloadTime;
    this.state.reloadProgress = Math.min(1, this.reloadElapsed / duration);
    this.ui.setReloading(this.state.reloadProgress);
    if (this.reloadElapsed >= duration) {
      this.state.reloading = false; this.state.reloadProgress = 0; this.state.ammo = MAGAZINE_SIZE;
      this.state.emit('ammo'); this.ui.setReloading(0);
      if (!this.coverHeld) this.setCovered(false);
      else this.ui.setCoverReloading(false);
    }
  }

  reset() {
    this.reloadElapsed = 0; this.coverHeld = false; this.coverAvailable = false;
    this.state.reloading = false; this.state.reloadProgress = 0; this.state.covered = false;
    this.rail.setCover(false); this.ui.setReloading(0); this.ui.setCovered(false); this.ui.setCoverAvailable(false);
  }
}
