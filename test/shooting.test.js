import test from 'node:test';
import assert from 'node:assert/strict';
import { selectTargetIntersection } from '../src/shooting.js';

const hit = (target, part = 'body') => ({ object: { userData: { target, part } } });

test('hostile hit zones remain selectable behind a foreground crate', () => {
  const crate = { kind: 'prop', propType: 'crate', finished: false };
  const enemy = { kind: 'enemy', isHostile: true, finished: false };
  const selected = selectTargetIntersection([hit(crate), hit(enemy, 'head')]);
  assert.equal(selected.object.userData.target, enemy);
  assert.equal(selected.object.userData.part, 'head');
});

test('explosive barrels retain normal foreground priority', () => {
  const barrel = { kind: 'prop', propType: 'barrel', finished: false };
  const enemy = { kind: 'enemy', isHostile: true, finished: false };
  const selected = selectTargetIntersection([hit(barrel), hit(enemy)]);
  assert.equal(selected.object.userData.target, barrel);
});

test('finished targets are ignored', () => {
  const finishedCrate = { kind: 'prop', propType: 'crate', finished: true };
  const enemy = { kind: 'enemy', isHostile: true, finished: false };
  const selected = selectTargetIntersection([hit(finishedCrate), hit(enemy)]);
  assert.equal(selected.object.userData.target, enemy);
});
