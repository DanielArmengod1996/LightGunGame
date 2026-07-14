import test from 'node:test';
import assert from 'node:assert/strict';
import { RailController } from '../src/rail.js';

const makeRail = () => new RailController(
  { position: { copy() {} } },
  { status: 'playing', setStage() {} },
  { hostileCount: 1, beginStage() {} },
  { setStage() {} },
);

test('cover is available during a moving firefight or an active combat hold', () => {
  const rail = makeRail();
  assert.equal(rail.canTakeCover(), true);
  rail.encounters.hostileCount = 0;
  assert.equal(rail.canTakeCover(), false);
  rail.holding = true;
  assert.equal(rail.canTakeCover(), true);
  rail.holdCompleted = true;
  assert.equal(rail.canTakeCover(), false);
});

test('cover request sets and clears the camera cover target', () => {
  const rail = makeRail();
  rail.holding = true;
  rail.setCover(true);
  assert.equal(rail.coverTarget, 1);
  rail.setCover(false);
  assert.equal(rail.coverTarget, 0);
});
