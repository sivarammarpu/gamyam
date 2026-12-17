// The star that fills as a goal progresses, and the sky your goals build up.
const R = (cx, cy, r, inner = .52) => Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * inner : r;
  return `${(cx + q * Math.cos(a)).toFixed(2)},${(cy + q * Math.sin(a)).toFixed(2)}`;
}).join(' ');
const star = (cx, cy, r, attrs = '') => `<polygon points="${R(cx, cy, r)}" stroke-linejoin="round" ${attrs}/>`;

let uid = 0;
export function fillStar(p, size = 52, cls = '') {
  const id = 'c' + uid++, y = 46 - 42 * Math.min(1, p);
  return `<svg class="fstar ${cls}" width="${size}" height="${size}" viewBox="0 0 50 50" aria-hidden="true">
    <clipPath id="${id}"><rect class="lvl" x="0" y="${y.toFixed(1)}" width="50" height="50"/></clipPath>
    ${star(25, 26, 20, 'class="fs-bg" stroke-width="5"')}<g clip-path="url(#${id})">${star(25, 26, 20, 'class="fs-on" stroke-width="5"')}</g></svg>`;
}
export const tinyStar = (size = 16) => `<svg class="tstar" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${star(12, 12.8, 9, 'stroke-width="3" fill="currentColor" stroke="currentColor"')}</svg>`;

const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

export function dust(n = 46) {
  const r = rng(77);
  return `<div class="dots" aria-hidden="true">${Array.from({ length: n }, () => `<i style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 92).toFixed(1)}%;opacity:${(.15 + r() * .4).toFixed(2)};--d:${r() > .8 ? 3 : 2}px"></i>`).join('')}</div>`;
}

// Every goal keeps its place in the sky. Finished goals are lit, open ones are outlines.
export function constellation(goals, W = 340, H = 170) {
  const list = goals.slice(-40), r = rng(goals.length > 40 ? goals.length : 5), pts = [];
  for (const g of list) {
    let best, far = -1;
    for (let i = 0; i < 14; i++) {
      const p = { x: 26 + r() * (W - 52), y: 22 + r() * (H - 44) };
      const d = pts.length ? Math.min(...pts.map(q => Math.hypot(p.x - q.x, (p.y - q.y) * 1.3))) : 50 - Math.abs(p.x - W / 2) / 4;
      // Near enough to link up, far enough not to touch.
      const score = pts.length ? -Math.abs(d - Math.max(34, 92 - pts.length * 4)) : d;
      if (!best || score > far) { best = p; far = score; }
    }
    pts.push({ ...best, g });
  }
  const lit = pts.filter(p => p.g.earned);
  const lines = lit.slice(1).map((p, i) => {
    const q = lit.slice(0, i + 1).reduce((a, b) => Math.hypot(p.x - b.x, p.y - b.y) < Math.hypot(p.x - a.x, p.y - a.y) ? b : a);
    return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`;
  }).join('');
  const zoom = pts.length < 4 ? 1.9 : pts.length < 9 ? 1.45 : 1;
  const size = n => zoom * (n === 1 ? 6.5 : n === 3 ? 9.5 : 14);
  return `<svg class="cons" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your sky: ${lit.length} lit stars, ${pts.length - lit.length} still to light">
    <g class="links">${lines}</g>${pts.map(({ x, y, g }) => {
      const z = size(g.stars);
      const look = g.earned ? 'class="lit" stroke-width="3"' : g.status === 'done' ? 'class="plain" stroke-width="1.5"' : 'class="open" stroke-width="1.6"';
      return `<g data-act="goal" data-id="${g.id}"><circle cx="${x}" cy="${y}" r="20" fill="transparent"/>${star(x, y, z, look)}</g>`;
    }).join('')}</svg>`;
}
