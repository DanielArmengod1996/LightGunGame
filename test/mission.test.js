import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { STAGES, TOTAL_TRAVEL_DURATION } from '../src/config.js';

test('mission has a complete five-to-ten-minute route', () => {
  assert.equal(STAGES.length, 9);
  const combatHoldFloor = STAGES.reduce((total, stage) => total + Math.max(...stage.waves.map((wave) => wave.delay ?? 0)), 0);
  const minimumSeconds = TOTAL_TRAVEL_DURATION + combatHoldFloor;
  assert.ok(minimumSeconds >= 300, `minimum scripted duration was ${minimumSeconds}s`);
  assert.ok(minimumSeconds <= 600, `minimum scripted duration was ${minimumSeconds}s`);
  assert.deepEqual(STAGES.map((stage) => stage.environment), [
    'exterior', 'checkpoint', 'labs', 'waste', 'tunnels', 'reactor', 'elevator', 'temple', 'boss',
  ]);
});

test('encounter plan covers enemy origins, civilians, props, miniboss, and final boss', () => {
  const allEvents = STAGES.flatMap((stage) => [...(stage.pre ?? []), ...stage.waves]);
  const enemies = allEvents.flatMap((event) => event.enemies ?? []);
  const origins = new Set(enemies.map((enemy) => enemy.origin));
  for (const origin of ['door', 'window', 'corner', 'vent', 'balcony', 'behind']) assert.ok(origins.has(origin), `missing ${origin}`);
  assert.ok(allEvents.some((event) => event.civilian));
  assert.ok(allEvents.some((event) => event.friendly));
  assert.ok(allEvents.some((event) => event.prop === 'barrel'));
  assert.ok(allEvents.some((event) => event.prop === 'crate'));
  assert.ok(enemies.some((enemy) => enemy.type === 'brute'));
  assert.ok(enemies.some((enemy) => enemy.type === 'archon'));
  assert.equal(STAGES.at(-1).finalBoss, true);
});

test('required local runtime assets are present', () => {
  for (const file of [
    'public/assets/sprites/stalker.png',
    'public/assets/sprites/spitter.png',
    'public/assets/sprites/brute.png',
    'public/assets/sprites/archon.png',
    'public/assets/textures/cc0-scifi/floor_ship.png',
    'public/assets/textures/cc0-scifi/wall_ship_0.png',
  ]) assert.ok(existsSync(file), `missing ${file}`);
});
