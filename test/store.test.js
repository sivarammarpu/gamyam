import test from 'node:test';
import assert from 'node:assert/strict';
import * as db from '../src/store.js';

const make = (days, o = {}) => db.addGoal({ title: 'Read', target: 5, unit: 'books', due: db.inDays(days), ...o });
const approve = g => { g.approvals.forEach(a => { a.at = Date.now() - 1; }); return db.settle(); };
test.beforeEach(() => { db.reset(); db.state().me = { name: 'A', country: 'IN' }; });

test('stars depend on the length of the goal', () => {
  assert.deepEqual([1, 7, 8, 30, 31, 90].map(db.starsFor), [1, 1, 3, 3, 10, 10]);
});
test('progress stays between zero and the target', () => {
  const g = make(7); db.setDone(g, 99); assert.equal(g.done, 5); db.setDone(g, -4); assert.equal(g.done, 0);
});
test('stars count only after three approvals', () => {
  const g = make(30); db.submitProof(g, { note: 'done' });
  assert.equal(db.settle().length, 0); assert.equal(db.myStars('all'), 0);
  const [x] = approve(g);
  assert.equal(g.earned, 4); assert.equal(db.myStars('all'), 4); assert.ok(x.after < x.before);
});
test('no early star on the last day', () => { const g = make(0); db.submitProof(g, {}); approve(g); assert.equal(g.earned, 1); });
test('finishing without proof earns nothing', () => { const g = make(90); db.finishWithoutProof(g); assert.equal(db.myStars('all'), 0); });
test('a goal can be joined once, and again after deleting it', () => {
  const f = { id: 'f1', title: 'Run', target: 3, unit: 'km', days: 7 };
  const g = db.join(f); assert.equal(db.join(f), null); db.removeGoal(g.id); assert.ok(db.join(f));
});
test('equal stars share a rank', () => {
  const b = db.board('world', 'week'); const zeros = b.filter(p => p.stars === 0);
  assert.ok(zeros.length > 1); assert.equal(new Set(zeros.map(p => p.rank)).size, 1);
});
test('streak counts days in a row', () => {
  const s = db.state(); for (const i of [0, -1, -2, -4]) s.days.push(db.isoDay(db.inDays(i)));
  assert.equal(db.streak(), 3);
});
