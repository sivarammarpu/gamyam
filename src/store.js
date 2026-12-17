// App state and the rules for stars, ranks and streaks. No DOM code in here.
import { PEOPLE, PROOFS } from './data.js';

export const DAY = 864e5;
const KEY = 'gamyam.v1';
const blank = { me: null, goals: [], joined: [], friends: [], reviewed: {}, days: [] };
let s = blank;
try { s = { ...blank, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* start fresh */ }

export const state = () => s;
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked */ } };
export const reset = () => { s = { ...structuredClone(blank) }; save(); };

export const midnight = (t = Date.now()) => new Date(t).setHours(0, 0, 0, 0);
export const isoDay = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const addDays = (t, n) => { const d = new Date(midnight(t)); d.setDate(d.getDate() + n); return d.getTime(); };
export const inDays = n => addDays(Date.now(), n);
export const daysBetween = (a, b) => Math.round((midnight(b) - midnight(a)) / DAY);

// Up to a week: 1 star. Up to a month: 3. Longer: 10.
export const starsFor = days => days <= 7 ? 1 : days <= 30 ? 3 : 10;
export const isEarly = g => midnight(g.finished) < midnight(g.due);
export const NEED = 3;

export function addGoal({ title, target, unit, due, from }) {
  const g = { id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), title, target, unit, done: 0,
    start: Date.now(), due, stars: starsFor(daysBetween(Date.now(), due)), status: 'active', from: from || null };
  s.goals.push(g);
  save();
  return g;
}
export const goal = id => s.goals.find(g => g.id === id);
export function removeGoal(id) {
  const g = goal(id);
  s.goals = s.goals.filter(x => x.id !== id);
  if (g?.from) s.joined = s.joined.filter(x => x !== g.from);
  save();
}
export function setDone(g, n) {
  const next = Math.max(0, Math.min(g.target, n));
  if (next > g.done) { const d = isoDay(Date.now()); if (!s.days.includes(d)) s.days.push(d); }
  g.done = next;
  save();
}
export function join(f) {
  if (s.joined.includes(f.id)) return null;
  s.joined.push(f.id);
  return addGoal({ title: f.title, target: f.target, unit: f.unit, due: inDays(f.days), from: f.id });
}
export function finishWithoutProof(g) { g.status = 'done'; g.finished = Date.now(); g.earned = 0; save(); }
export function submitProof(g, proof) {
  const now = Date.now();
  Object.assign(g, { status: 'review', finished: now, proof });
  // Sample members answer after a few seconds. A backend would supply these instead.
  const pool = PEOPLE.filter(p => p.all > 2).sort(() => Math.random() - .5).slice(0, NEED);
  g.approvals = pool.map((p, i) => ({ by: p.id, at: now + 3500 + i * 3500 }));
  save();
}
export const approved = g => (g.approvals || []).filter(a => a.at <= Date.now());
// Moves goals with enough approvals to done, and returns the ones that just landed.
export function settle() {
  const landed = s.goals.filter(g => g.status === 'review' && approved(g).length >= NEED);
  return landed.map(g => {
    const before = myRank('world', 'all');
    g.status = 'done';
    g.awarded = Date.now();
    g.bonus = isEarly(g) ? 1 : 0;
    g.earned = g.stars + g.bonus;
    save();
    return { g, before, after: myRank('world', 'all') };
  });
}

export function review(id, ok) { s.reviewed[id] = ok; save(); }
export const openProofs = () => PROOFS.filter(p => !(p.id in s.reviewed));
export function toggleFriend(id) { s.friends = s.friends.includes(id) ? s.friends.filter(x => x !== id) : [...s.friends, id]; save(); }

const extra = id => PROOFS.reduce((n, p) => n + (p.by === id && s.reviewed[p.id] ? starsFor(p.days) + (p.took < p.days ? 1 : 0) : 0), 0);
export const myStars = span => s.goals.reduce((n, g) => n + (g.earned && (span !== 'week' || g.awarded > Date.now() - 7 * DAY) ? g.earned : 0), 0);

export function board(scope, span) {
  const key = span === 'week' ? 'week' : 'all';
  let list = PEOPLE.map(p => ({ ...p, stars: p[key] + extra(p.id) }));
  if (scope === 'country') list = list.filter(p => p.country === s.me.country);
  if (scope === 'friends') list = list.filter(p => s.friends.includes(p.id));
  list.push({ id: 'me', me: true, name: s.me.name, country: s.me.country, stars: myStars(span) });
  list.sort((a, b) => b.stars - a.stars || !!b.me - !!a.me);
  list.forEach(p => { p.rank = 1 + list.filter(q => q.stars > p.stars).length; });
  return list;
}
export const myRank = (scope, span) => board(scope, span).find(p => p.me).rank;

export function streak() {
  let t = Date.now(), n = 0;
  if (!s.days.includes(isoDay(t))) t = addDays(t, -1);
  while (s.days.includes(isoDay(t))) { n++; t = addDays(t, -1); }
  return n;
}

// Proof photos live in IndexedDB because localStorage is too small for them.
const db = () => new Promise((ok, no) => { const r = indexedDB.open('gamyam', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const r = f(d.transaction('photos', mode).objectStore('photos')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
export const putPhoto = (id, data) => tx('readwrite', o => o.put(data, id));
export const getPhoto = id => tx('readonly', o => o.get(id)).catch(() => null);
export const dropPhoto = id => tx('readwrite', o => o.delete(id)).catch(() => {});
export const clearPhotos = () => tx('readwrite', o => o.clear()).catch(() => {});
