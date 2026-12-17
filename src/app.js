import { App as Native } from '@capacitor/app';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { icon } from './icons.js';
import { COUNTRIES, countryName, flag, PEOPLE, FEED } from './data.js';
import * as db from './store.js';
import { fillStar, tinyStar, dust, constellation } from './sky.js';

const $ = s => document.querySelector(s);
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const n = (k, one, many = one + 's') => `${k.toLocaleString('en')} ${k === 1 ? one : many}`;
const person = id => PEOPLE.find(p => p.id === id);
const initials = s => s.trim().split(/\s+/).slice(0, 2).map(w => [...w][0]).join('').toUpperCase();
const tint = id => ['#DCE3FF', '#FFE9B8', '#CDEFE2', '#FFD9E2', '#E6DBFB', '#CFEBF7'][[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 6];
const avatar = (p, size = 42) => `<span class="av" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .36)}px;background:${p.me ? 'var(--star)' : tint(p.id)}" aria-hidden="true">${esc(initials(p.name))}</span>`;
const stars = k => `<span class="stars">${tinyStar()}<b>${k.toLocaleString('en')}</b><span class="sr"> stars</span></span>`;
const buzz = kind => { if (Capacitor.isNativePlatform()) (kind === 'win' ? Haptics.notification({ type: NotificationType.Success }) : Haptics.impact({ style: ImpactStyle.Light })).catch(() => {}); };

const ui = { tab: 'home', grid: 'goals', scope: 'world', span: 'all', sheet: null, party: [], draft: null, country: guessCountry() };
const S = () => db.state();

function guessCountry() {
  const c = (navigator.language.split('-')[1] || 'IN').toUpperCase();
  return COUNTRIES.some(x => x[0] === c) ? c : 'IN';
}
function due(g) {
  const d = db.daysBetween(Date.now(), g.due);
  if (d < 0) return `<span class="late">${n(-d, 'day')} late</span>`;
  return d === 0 ? '<span class="late">Today</span>' : `<span>${n(d, 'day')} left</span>`;
}
const date = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const SAMPLE = '<p class="note">Sample people</p>';
const worthOf = p => db.starsFor(p.days) + (p.took < p.days ? 1 : 0);

/* ---------- screens ---------- */

const top = (left, right = '') => `<header class="topbar"><h1>${left}</h1><span class="right">${right}</span></header>`;
const empty = (title, btn = '') => `<div class="empty">${fillStar(0, 88)}<h2>${title}</h2>${btn}</div>`;
// Each goal gets a steady colour for its post and its grid tile.
const INKS = ['#1B2A9B', '#8A1F5C', '#0B6157', '#A33A16', '#4B2A8C', '#14577F'];
const shade = title => INKS[[...title].reduce((a, c) => a + c.codePointAt(0), 0) % INKS.length];
const pic = (title, p, sub) => `<div class="media" style="background:${shade(title)}">${fillStar(p, 150)}<h3>${esc(title)}</h3><p>${sub}</p></div>`;
const poster = (who, right) => `<button class="who" data-act="person" data-id="${who.id}">${avatar(who, 34)}<strong>${who.name}</strong> ${flag(who.country)}<span class="right">${right}</span></button>`;
const countries = sel => COUNTRIES.map(([c, t]) => `<option value="${c}"${c === sel ? ' selected' : ''}>${flag(c)} ${t}</option>`).join('');

function welcome() {
  return `<section class="welcome"><div>${fillStar(.62, 96)}<h1>Gamyam</h1><p>Finish goals. Earn stars.</p></div>
    <form data-form="welcome"><label>Name<input name="name" required maxlength="24" autocomplete="given-name"></label>
      <label>Country<select name="country">${countries(ui.country)}</select></label><button class="btn">Start</button></form></section>`;
}

function story(g) {
  const p = g.done / g.target, deg = g.status === 'review' ? 360 : Math.round(p * 360);
  return `<li><button class="story" data-act="goal" data-id="${g.id}" aria-label="${esc(g.title)}, ${g.done} of ${g.target}"><span class="ring" style="--p:${deg}deg"><span class="disc" style="background:${shade(g.title)}">${fillStar(p, 38)}</span></span><span class="cap">${esc(g.title)}</span></button></li>`;
}

function homeView() {
  const mine = S().goals.filter(g => g.status !== 'done').sort((a, b) => a.due - b.due), st = db.streak();
  return top('Gamyam', st ? `<span class="streak" aria-label="${n(st, 'day')} streak">${icon('flame', 24)}${st}</span>` : '')
    + `<ul class="stories"><li><button class="story" data-act="new"><span class="ring none"><span class="disc add">${icon('plus', 28)}</span></span><span class="cap">New goal</span></button></li>${mine.map(story).join('')}</ul>
    ${FEED.map(f => { const on = S().joined.includes(f.id); return `<article>${poster(person(f.by), stars(db.starsFor(f.days)))}${pic(f.title, f.done / f.target, `${f.done}/${f.target} ${f.unit}`)}
      <div class="under"><span><strong>${f.joined + on} joined</strong><span class="meta">${n(f.days, 'day')}</span></span><button class="btn small ${on ? 'quiet' : ''}" data-act="join" data-id="${f.id}" ${on ? 'disabled' : ''}>${on ? 'Joined' : 'Join'}</button></div></article>`; }).join('')}${SAMPLE}`;
}

function proofsView() {
  const proofs = db.openProofs();
  return top('Proofs') + (proofs.length ? proofs.map(p => { const who = person(p.by); return `<article>${poster(who, stars(worthOf(p)))}${pic(p.title, 1, `${p.took} of ${n(p.days, 'day')}`)}
      <p class="caption"><strong>${who.name}</strong> ${p.note}</p><div class="pair"><button class="btn quiet" data-act="review" data-id="${p.id}" data-ok="">Reject</button><button class="btn" data-act="review" data-id="${p.id}" data-ok="1">Approve</button></div></article>`; }).join('') + SAMPLE : empty('All checked'));
}

function ranksView() {
  const list = db.board(ui.scope, ui.span), me = list.find(p => p.me), alone = list.length === 1;
  const to = p => `data-act="${p.me ? 'tab' : 'person'}" data-id="${p.me ? 'you' : p.id}"`, name = p => p.me ? 'You' : esc(p.name);
  const row = p => `<li><button class="rank ${p.me ? 'me' : ''}" ${to(p)}><span class="no">${p.rank}</span>${avatar(p, 44)}<strong class="text">${name(p)} ${flag(p.country)}</strong>${stars(p.stars)}</button></li>`;
  const pod = (p, size) => p ? `<button class="pod" ${to(p)}><span class="ring" style="--p:360deg">${avatar(p, size)}</span><span class="place">${p.rank}</span><strong>${name(p)} ${flag(p.country)}</strong>${stars(p.stars)}</button>` : '<span></span>';
  return `<div class="head">${top('Leaderboard', `<button class="span" data-act="set" data-key="span" data-id="${ui.span === 'all' ? 'week' : 'all'}" aria-label="Showing ${ui.span === 'all' ? 'all time' : 'the last 7 days'}. Switch.">${ui.span === 'all' ? 'All time' : '7 days'}</button>`)}
    <div class="tabs" role="group">${[['world', 'World'], ['country', countryName(S().me.country)], ['friends', 'Friends']].map(([v, l]) => `<button data-act="set" data-key="scope" data-id="${v}" aria-pressed="${ui.scope === v}">${l}</button>`).join('')}</div></div>`
    + (alone ? empty(ui.scope === 'friends' ? 'No friends added yet' : 'You are the first here', ui.scope === 'friends' ? '<button class="btn" data-act="set" data-key="scope" data-id="world">Find people</button>' : '')
      : `<div class="podium">${pod(list[1], 72)}${pod(list[0], 96)}${pod(list[2], 72)}</div><ol class="ranklist" start="4">${list.slice(3).map(row).join('')}</ol>${SAMPLE}${list.indexOf(me) > 2 ? `<ul class="mybar" id="mybar">${row(me)}</ul>` : ''}`);
}

function youView() {
  const s = S(), gs = [...s.goals].reverse(), num = (v, l) => `<span><b>${v}</b>${l}</span>`;
  return top(esc(s.me.name), `<button class="icon" data-act="ask-reset" aria-label="Erase all data">${icon('trash-2', 23)}</button>`)
    + `<div class="prof"><div class="ptop"><span class="ring" style="--p:360deg">${avatar({ me: true, name: s.me.name }, 82)}</span><p class="nums">${num(db.myStars('all'), 'stars')}${num(s.goals.filter(g => g.status === 'done').length, 'finished')}${num(db.streak(), 'streak')}</p></div>
      <p class="bio">${flag(s.me.country)} ${countryName(s.me.country)} <b>#${db.myRank('country', 'all')}</b><span>World <b>#${db.myRank('world', 'all')}</b></span></p>
      <div class="pair"><button class="btn quiet" data-act="edit">Edit profile</button><button class="btn quiet" data-act="share">Share</button></div></div>
    <div class="tabs" role="group"><button data-act="set" data-key="grid" data-id="goals" aria-pressed="${ui.grid === 'goals'}" aria-label="Goals">${icon('grid-3x3', 24)}</button><button data-act="set" data-key="grid" data-id="sky" aria-pressed="${ui.grid === 'sky'}" aria-label="My sky">${icon('star', 24)}</button></div>
    ${!gs.length ? empty('No goals yet', '<button class="btn" data-act="new">Add goal</button>') : ui.grid === 'sky' ? `<div class="banner">${dust()}${constellation(s.goals)}</div>`
      : `<ul class="grid">${gs.map(g => `<li><button data-act="goal" data-id="${g.id}" style="background:${shade(g.title)}">${fillStar(g.status === 'done' ? +!!g.earned : g.done / g.target, 50)}<span>${esc(g.title)}</span></button></li>`).join('')}</ul>`}`;
}

/* ---------- sheets ---------- */

const bar = (right = '', ic = 'x') => `<div class="sbar"><button class="icon" data-act="close" aria-label="Close">${icon(ic, 24)}</button>${right}</div>`;
const SPANS = [[7, '1 week'], [30, '1 month'], [90, '3 months']];
const days = () => db.daysBetween(Date.now(), new Date(ui.draft.due + 'T00:00').getTime());
const sheets = {
  new() {
    const d = ui.draft, k = days(), preset = SPANS.some(x => x[0] === k);
    return `<form data-form="goal" class="compose">${bar('<button class="btn small">Add</button>')}
      <input class="big" name="title" required maxlength="70" value="${esc(d.title)}" placeholder="What's your goal?" aria-label="Goal">
      <div class="two"><input name="target" type="number" inputmode="numeric" min="1" max="100000" step="1" required value="${esc(d.target)}" placeholder="10" aria-label="How many"><input name="unit" required maxlength="16" value="${esc(d.unit)}" placeholder="books" aria-label="Of what"></div>
      <div class="chips">${SPANS.map(([v, t]) => `<button type="button" data-act="span" data-id="${v}" aria-pressed="${k === v}">${t}</button>`).join('')}
        <label class="cal ${preset ? '' : 'on'}">${icon('calendar', 20)}${preset ? '' : date(new Date(d.due + 'T00:00'))}<input name="due" type="date" aria-label="Pick a deadline" required min="${db.isoDay(db.inDays(1))}" value="${d.due}"></label></div>
      <p class="meta">${stars(db.starsFor(k))}<span>+1 if early</span></p></form>`;
  },
  goal(id) {
    const g = db.goal(id); if (!g) return '';
    const p = g.done / g.target, del = `<button class="icon" data-act="ask-delete" data-id="${id}" aria-label="Delete goal">${icon('trash-2', 21)}</button>`;
    const hd = bar(del) + `<div class="mid">${fillStar(g.status === 'done' ? +!!g.earned : p, 132)}<h2>${esc(g.title)}</h2>`;
    const proof = g.proof ? `${g.proof.photo ? `<img class="pic" data-photo="${g.id}" alt="Your proof photo">` : ''}${g.proof.note ? `<p class="said">${esc(g.proof.note)}</p>` : ''}` : '';
    if (g.status === 'review') {
      const ok = db.approved(g);
      return hd + `<p class="meta">${ok.length}/${db.NEED} approved</p><ul class="voters">${Array.from({ length: db.NEED }, (_, i) => ok[i] ? `<li class="yes">${avatar(person(ok[i].by), 48)}</li>` : '<li><span class="av blank" style="width:48px;height:48px"></span></li>').join('')}</ul></div>${proof}<p class="note">Sample members approve this preview.</p>`;
    }
    if (g.status === 'done') return hd + `<p class="meta">${g.earned ? stars(g.earned) : 'No proof, no stars'}<span>${date(g.finished)}</span></p></div>${proof}${g.earned ? `<button class="btn" data-act="share" data-id="${id}">Share</button>` : ''}`;
    return hd + `<p class="meta">${stars(g.stars)}${due(g)}</p></div>
      <div class="stepper"><button class="round" data-act="step" data-id="${id}" data-by="-1" aria-label="Take 1 away" ${g.done ? '' : 'disabled'}>${icon('minus', 24)}</button>
      <form data-form="exact" data-id="${id}"><input name="done" type="number" inputmode="numeric" min="0" max="${g.target}" value="${g.done}" aria-label="Done so far"><span class="meta mid">/ ${g.target} ${esc(g.unit)}</span></form>
      <button class="round" data-act="step" data-id="${id}" data-by="1" aria-label="Add 1" ${p < 1 ? '' : 'disabled'}>${icon('plus', 24)}</button></div>
      ${p < 1 ? '' : `<button class="btn star" data-act="proof" data-id="${id}">Finish</button>`}`;
  },
  proof(id) {
    const g = db.goal(id);
    return `<form data-form="proof" data-id="${id}">${bar('<button class="btn small">Send</button>')}
      <textarea class="big" name="note" rows="3" maxlength="300" placeholder="How did you finish it?" aria-label="Proof note"></textarea>
      <label class="photo" id="photo">${icon('camera', 28)}<span class="sr">Add a photo</span><input type="file" accept="image/*" class="sr"></label>
      <p class="err" id="err" role="alert"></p>
      <p class="note">${db.NEED} approvals = ${n(g.stars + (Date.now() < g.due ? 1 : 0), 'star')}</p>
      <button type="button" class="btn quiet" data-act="noproof" data-id="${id}">Skip proof, no stars</button></form>`;
  },
  person(id) {
    const p = db.board('world', 'all').find(x => x.id === id), on = S().friends.includes(id), gs = FEED.filter(f => f.by === id);
    return bar(`<button class="btn small ${on ? 'quiet' : ''}" data-act="friend" data-id="${id}">${on ? 'Friends' : 'Add friend'}</button>`) + `<div class="mid">${avatar(p, 88)}<h2>${p.name} ${flag(p.country)}</h2>
      <p class="nums"><span><b>${p.stars}</b>stars</span><span><b>#${p.rank}</b>world</span></p></div>
      ${gs.map(f => `<div class="row">${fillStar(f.done / f.target, 44)}<span class="text"><strong>${f.title}</strong><span class="meta">${f.done}/${f.target} ${f.unit}</span></span></div>`).join('')}`;
  },
  edit() {
    const m = S().me;
    return `<form data-form="edit">${bar('<button class="btn small">Save</button>')}<label>Name<input name="name" required maxlength="24" value="${esc(m.name)}"></label>
      <label>Country<select name="country">${countries(m.country)}</select></label></form>`;
  },
  'ask-delete'(id) { const g = db.goal(id); return `<h2>Delete goal?</h2><p class="lead">${g.earned ? `You lose its ${n(g.earned, 'star')}.` : esc(g.title)}</p><button class="btn red" data-act="delete" data-id="${id}">Delete</button><button class="btn quiet" data-act="close">Cancel</button>`; },
  'ask-reset'() { return '<h2>Erase everything?</h2><p class="lead">Goals, stars and photos. This cannot be undone.</p><button class="btn red" data-act="reset">Erase</button><button class="btn quiet" data-act="close">Cancel</button>'; },
};

/* ---------- drawing ---------- */

const TABS = [['home', 'Home', 'house'], ['proofs', 'Proofs', 'circle-check'], ['new', 'New goal', 'square-plus'], ['ranks', 'Leaderboard', 'trophy'], ['you', 'Profile']];
const darkMode = matchMedia('(prefers-color-scheme: dark)');
function draw() {
  const on = !!S().me;
  document.body.classList.toggle('out', !on);
  $('#view').innerHTML = on ? { home: homeView, proofs: proofsView, ranks: ranksView, you: youView }[ui.tab]() : welcome();
  $('#nav').innerHTML = on ? TABS.map(([id, l, ic]) => `<button data-act="${id === 'new' ? 'new' : 'tab'}" data-id="${id}" aria-label="${l}" ${ui.tab === id ? 'aria-current="page"' : ''}>${ic ? icon(ic, 27) : avatar({ me: true, name: S().me.name }, 29)}${id === 'proofs' && db.openProofs().length ? '<i class="dot"></i>' : ''}</button>`).join('') : '';
  bars();
  watchMe();
}
function bars() { // dark status icons on light pages, white on dark
  if (Capacitor.isNativePlatform()) SystemBars.setStyle({ style: darkMode.matches ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
}
darkMode.addEventListener('change', draw);
let seen;
function watchMe() { // hide the pinned row while your real row is on screen
  seen?.disconnect();
  const pin = $('#mybar'), row = $('.ranklist .me');
  if (pin && row) { seen = new IntersectionObserver(([e]) => pin.classList.toggle('off', e.isIntersecting), { rootMargin: '0px 0px -60px' }); seen.observe(row); }
}
let opener;
function sheet(name, id, fresh = true) {
  if (fresh && !ui.sheet) opener = document.activeElement;
  if (fresh) $('#toast').className = '';
  ui.sheet = [name, id];
  const top = $('#sheet .panel')?.scrollTop || 0;
  $('#sheet').innerHTML = `<div class="scrim" data-act="close"></div><div class="panel ${name.startsWith('ask') || name === 'goal' || name === 'person' ? 'half' : ''}${fresh ? ' rise' : ''}" role="dialog" aria-modal="true" tabindex="-1">${sheets[name](id)}</div>`;
  const panel = $('#sheet .panel');
  if (fresh) (name === 'new' ? panel.querySelector('.big') : panel).focus({ preventScroll: true }); else panel.scrollTop = top;
  for (const img of panel.querySelectorAll('[data-photo]')) db.getPhoto(img.dataset.photo).then(d => d ? img.src = d : img.remove());
}
function close() { ui.sheet = null; ui.photo = null; $('#sheet').innerHTML = ''; if (opener?.isConnected) opener.focus({ preventScroll: true }); }
let toastTimer;
function toast(t) { clearTimeout(toastTimer); const el = $('#toast'); el.textContent = t; el.className = 'show' + (ui.sheet ? ' up' : ''); toastTimer = setTimeout(() => { el.className = ''; }, 3200); }

function party() {
  const x = ui.party[0];
  if (!x) { $('#party').innerHTML = ''; return; }
  const { g, before, after } = x;
  $('#party').innerHTML = `<div class="party" role="dialog" aria-modal="true" aria-label="Goal finished"><div class="mid">${fillStar(1, 200, 'grow')}<h1>+${g.earned}</h1><p>${esc(g.title)}</p>
    <p class="move">${after < before ? `<s>#${before}</s>${icon('arrow-right', 22)}` : ''}<b>#${after}</b></p></div>
    <div><button class="btn" data-act="party-done">Done</button><button class="btn quiet" data-act="share" data-id="${g.id}">Share</button></div></div>`;
  buzz('win');
  $('#party button').focus({ preventScroll: true });
}

async function share(id) {
  const g = id && db.goal(id), k = db.myStars('all');
  const text = g ? `I finished "${g.title}" and earned ${n(g.earned, 'star')} on Gamyam.` : `I have ${n(k, 'star')} on Gamyam, world rank ${db.myRank('world', 'all')}.`;
  try {
    if (Capacitor.isNativePlatform() || navigator.share) await Share.share({ text });
    else { await navigator.clipboard.writeText(text); toast('Copied'); }
  } catch { /* the person closed the share menu */ }
}

function shrink(file) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { const k = Math.min(1, 1080 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', .8)); };
    img.onerror = () => { URL.revokeObjectURL(url); no(); };
    img.src = url;
  });
}

/* ---------- actions ---------- */

function step(id, by) { const g = db.goal(id); db.setDone(g, g.done + by); buzz(); return g; }
function keepDraft() { const f = $('[data-form="goal"]'); if (f) ui.draft = Object.fromEntries(new FormData(f)); }

const act = {
  tab: id => { ui.tab = id; draw(); scrollTo(0, 0); },
  set: (id, d) => { ui[d.key] = id; draw(); scrollTo(0, 0); },
  new: () => { ui.draft = { title: '', target: '', unit: '', due: db.isoDay(db.inDays(7)) }; sheet('new'); },
  span: id => { keepDraft(); ui.draft.due = db.isoDay(db.inDays(+id)); sheet('new', null, false); },
  goal: id => sheet('goal', id),
  person: id => sheet('person', id),
  edit: () => sheet('edit'),
  'ask-delete': id => sheet('ask-delete', id),
  'ask-reset': () => sheet('ask-reset'),
  step: (id, d) => { const g = step(id, +d.by); if (g.done === g.target) buzz('win'); sheet('goal', id, false); draw(); },
  proof: id => { ui.photo = null; sheet('proof', id); },
  noproof: id => { db.finishWithoutProof(db.goal(id)); close(); draw(); toast('Finished'); },
  delete: id => { db.removeGoal(id); db.dropPhoto(id); close(); draw(); toast('Deleted'); },
  reset: () => { db.reset(); db.clearPhotos(); ui.tab = 'home'; close(); draw(); },
  join: id => { const f = FEED.find(x => x.id === id); if (db.join(f)) { buzz(); draw(); toast('Added to your goals'); } },
  friend: id => { db.toggleFriend(id); sheet('person', id, false); draw(); },
  review: (id, d) => { db.review(id, !!d.ok); draw(); toast(d.ok ? 'Approved' : 'Rejected'); },
  share: id => share(id),
  close,
  'party-done': () => { ui.party.shift(); if (!ui.party.length) { ui.tab = 'you'; close(); draw(); scrollTo(0, 0); } party(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) act[b.dataset.act]?.(b.dataset.id, b.dataset); });

const forms = {
  welcome: d => { if (!d.name.trim()) return; S().me = { name: d.name.trim(), country: d.country }; db.save(); draw(); scrollTo(0, 0); },
  edit: d => { if (!d.name.trim()) return; S().me = { name: d.name.trim(), country: d.country }; db.save(); close(); draw(); toast('Saved'); },
  goal: d => {
    if (!d.title.trim() || !d.unit.trim()) return;
    db.addGoal({ title: d.title.trim(), target: Math.round(+d.target), unit: d.unit.trim(), due: new Date(d.due + 'T00:00').getTime() });
    close(); ui.tab = 'home'; draw(); scrollTo(0, 0); toast('Added');
  },
  exact: (d, id) => { db.setDone(db.goal(id), Math.round(+d.done) || 0); sheet('goal', id, false); draw(); },
  proof: async (d, id) => {
    if (!ui.photo && !d.note.trim()) { $('#err').textContent = 'Add a photo or write what you did.'; return; }
    let photo = !!ui.photo;
    if (photo) try { await db.putPhoto(id, ui.photo); } catch { photo = false; }
    db.submitProof(db.goal(id), { note: d.note.trim(), photo });
    ui.photo = null; sheet('goal', id, false); $('#sheet .panel').scrollTop = 0; draw();
  },
};
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; forms[f.dataset.form]?.(Object.fromEntries(new FormData(f)), f.dataset.id); });
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.name === 'due') { keepDraft(); sheet('new', null, false); }
  if (t.name === 'done') t.form.requestSubmit();
  if (t.type === 'file' && t.files[0]) {
    try { ui.photo = await shrink(t.files[0]); } catch { $('#err').textContent = 'That file could not be read as a photo. Choose another one.'; return; }
    const box = $('#photo'); box.querySelectorAll('img,svg,span').forEach(x => x.remove());
    box.insertAdjacentHTML('afterbegin', `<img src="${ui.photo}" alt="Chosen photo">`); $('#err').textContent = '';
  }
});

function back() {
  if (ui.party.length) act['party-done']();
  else if (ui.sheet) close();
  else if (S().me && ui.tab !== 'home') act.tab('home');
  else return false;
  return true;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') back(); });
if (Capacitor.isNativePlatform()) Native.addListener('backButton', () => { if (!back()) Native.exitApp(); });

let votes = '';
setInterval(() => {
  const open = S().goals.filter(g => g.status === 'review');
  const now = open.map(g => g.id + db.approved(g).length).join();
  if (now === votes) return;
  votes = now;
  const landed = db.settle();
  if (ui.tab === 'home' || landed.length) draw();
  if (ui.sheet?.[0] === 'goal') sheet('goal', ui.sheet[1], false);
  if (landed.length) { const quiet = !ui.party.length; ui.party.push(...landed); if (quiet) party(); }
}, 500);

draw();
