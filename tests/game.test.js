import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../khaya.js';

test('every case has exactly one thief, solvable within the questions allowed', () => {
  const thieves = new Set();
  for (let i = 1; i <= 60; i++) {
    const c = K.newCase(i); thieves.add(c.thief);
    assert.deepEqual(K.suspects(c.say), [c.thief]); assert.ok(c.quickest <= K.BUDGET - 2);
    for (const s of c.say) { assert.equal(K.holds(s, c), s.by !== c.thief); assert.ok(K.words(s).length > 5); }
    for (const id of K.IDS) for (const a of Object.keys(K.ASKS)) assert.equal(K.slot(c, id, a).by, id);
  }
  assert.equal(thieves.size, 5); assert.deepEqual(K.newCase(20261226), K.newCase(20261226));
});
