const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, text) => {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  if (text != null) el.textContent = text;
  return el;
};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
const replay = (el, cls) => { el.classList.remove(cls); el.getBoundingClientRect(); el.classList.add(cls); };
const house = $('#house'), cord = $('#cord');

/* ---------- switches: the board and the walls are the same circuit ---------- */

let audio;
function click(on) {
  try {
    audio ??= new AudioContext();
    const n = audio.sampleRate * 0.028, buf = audio.createBuffer(1, n, audio.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 9;
    const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    f.type = 'bandpass'; f.frequency.value = on ? 1900 : 1250; g.gain.value = 0.5;
    src.buffer = buf; src.connect(f).connect(g).connect(audio.destination); src.start();
  } catch { /* no sound, no problem */ }
}

const rooms = $$('.room[data-tape]').map((el) => ({ el, name: el.dataset.tape, on: false, touched: false, sw: [] }));

function makeSwitch(room) {
  const b = document.createElement('button');
  b.className = 'sw'; b.type = 'button';
  b.setAttribute('role', 'switch');
  b.setAttribute('aria-label', `${room.name} power`);
  b.addEventListener('click', () => { room.touched = true; click(!room.on); power(room, !room.on, true); });
  room.sw.push(b);
  return b;
}
function power(room, on, byHand) {
  room.on = on;
  room.sw.forEach((b) => b.setAttribute('aria-checked', on));
  room.el.classList.toggle('off', !on);
  room.el.classList.remove('start');
  if (!on) return;
  if (!calm) replay(room.el, 'start');
  if (room.zap) replay(room.zap, 'go');
  if (byHand && navigator.vibrate) navigator.vibrate(8);
}
for (const room of rooms) {
  const li = document.createElement('li'), tape = document.createElement('a');
  tape.className = 'tape'; tape.href = `#${room.el.id}`; tape.textContent = room.name;
  li.append(makeSwitch(room), tape);
  $('#board').append(li);
  const plate = document.createElement('div'); plate.className = 'wallsw'; plate.append(makeSwitch(room));
  const dark = document.createElement('div'); dark.className = 'dark';
  room.el.append(dark, plate);
  power(room, false);
}
// Walk into a room and the light comes on, unless you've already used that switch yourself.
const seen = new IntersectionObserver((es) => es.forEach((e) => {
  const room = rooms.find((r) => r.el === e.target);
  if (e.isIntersecting && !room.touched && !room.on) power(room, true);
}), { rootMargin: '-38% 0px -38% 0px' });
rooms.forEach((r) => seen.observe(r.el));

/* ---------- the cord: measured off the real page, so it always reaches ---------- */

function rounded(pts, r) {
  let d = `M${pts[0]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, p, b] = [pts[i - 1], pts[i], pts[i + 1]];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const k = Math.min(r, la / 2, lb / 2);
    const at = (q, l) => [p[0] + ((q[0] - p[0]) / (l || 1)) * k, p[1] + ((q[1] - p[1]) / (l || 1)) * k].map((v) => v.toFixed(1));
    d += `L${at(a, la)}Q${p.map((v) => v.toFixed(1))} ${at(b, lb)}`;
  }
  return d + `L${pts.at(-1).map((v) => v.toFixed(1))}`;
}
function layCord() {
  const h = house.getBoundingClientRect(), W = h.width, small = W <= 820;
  const box = (el) => { const b = el.getBoundingClientRect(); return { l: b.left - h.left, r: b.right - h.left, t: b.top - h.top, b: b.bottom - h.top, w: b.width, h: b.height }; };
  // The oil paint starts just behind each appliance's feet, whatever size it came out.
  $$('.room[data-side]').forEach((el) => {
    const a = box($('.thing .art', el)), rb = box(el);
    el.style.setProperty('--floor', `${Math.round(rb.b - a.t - a.h * (el.dataset.line ?? 0.9))}px`);
  });
  const gutter = small ? 17 : Math.max(26, Math.min(W * 0.028, 60));
  const edge = (side) => (small || side !== 'left' ? W - gutter : gutter);
  const out = box($('[data-out]')), start = [small ? out.r - 70 : out.l + out.w * 0.5, out.b - 10];
  let floor = box($('#top')).b - (small ? 15 : 30);
  let at = [start, [start[0], floor]];
  const parts = [];
  for (const room of rooms) {
    const side = room.el.dataset.side, x = edge(side), left = !small && side === 'left';
    const a = box($('.thing .art', room.el)), rb = box(room.el);
    const y1 = a.t + a.h * 0.56, y2 = y1 + (small ? 30 : 46), inX = left ? a.l + a.w * 0.34 : a.r - a.w * 0.3;
    const go = [...at, [x, floor], [x, y1], [inX, y1]];
    parts.push([room, go]);
    floor = rb.b - (small ? 15 : 30);
    at = [[inX, y2], [x + (left ? -1 : 1) * 0, y2], [x, floor]];
  }
  const plug = box($('#plug')), px = plug.l + plug.w / 2, over = plug.t - (small ? 40 : 90), x = edge('right');
  const tail = [...at, [x, floor], [x, over], [px, over], [px, plug.t + 6]];
  const r = small ? 15 : 44;
  const ds = [...parts.map(([, p]) => rounded(p, r)), rounded(tail, r)];
  cord.replaceChildren(
    svg('path', { class: 'out', d: ds.join('') }), svg('path', { class: 'in', d: ds.join('') }), svg('path', { class: 'hi', d: ds.join('') }),
    ...parts.map(([room], i) => {
      const z = svg('path', { class: 'zap', d: ds[i] });
      room.zap = z;
      return z;
    }),
  );
  parts.forEach(([room]) => room.zap.style.setProperty('--len', -room.zap.getTotalLength()));
}
let queued;
const relay = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(layCord); };
new ResizeObserver(relay).observe(house);
document.fonts?.ready.then(relay);
layCord();

const tappable = (g, label, fn) => {
  g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0'); g.setAttribute('aria-label', label);
  g.addEventListener('click', fn);
  g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
};

/* ---------- wisp ---------- */
{
  const albums = [['Goa', '#f2a03d', 48], ['Bills', '#7fb8a4', 17], ['Dog', '#e4735b', 126], ['Notes', '#8f9bd8', 63]];
  const say = $('#wispOut'), folders = $('#folders'), fly = $('#fly'), wire = $('.wire');
  let copied = 0, busy = false;
  const folder = (i, name, color) => {
    const g = svg('g', { class: 'o', transform: `translate(${218 + (i % 4) * 52} 98)` });
    g.append(svg('path', { d: 'M0 6a4 4 0 0 1 4-4h11l5 6h18a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4z', fill: color, 'stroke-width': 3 }));
    const t = svg('text', { x: 21, y: 55, 'text-anchor': 'middle', class: 't xs', style: 'stroke:none;fill:#1d1b16' }, name);
    g.append(t); return g;
  };
  ['100APPLE', '101APPLE'].forEach((n, i) => { const f = folder(i, n, '#e6e2d4'); f.setAttribute('transform', `translate(${236 + i * 92} 104)`); f.classList.add('before'); folders.append(f); });
  albums.forEach(([name, color, n], i) => {
    const g = svg('g', { transform: `translate(${48 + (i % 2) * 46} ${74 + Math.floor(i / 2) * 82})` });
    g.append(svg('rect', { width: 42, height: 46, rx: 7, fill: color, stroke: '#1d1b16', 'stroke-width': 3 }), svg('text', { x: 0, y: 64, class: 't xs', style: 'fill:#1d1b16' }, name), svg('rect', { x: -3, y: -5, width: 48, height: 78, fill: 'transparent' }));
    tappable(g, `Copy the album ${name}`, async () => {
      if (busy || g.classList.contains('did')) return;
      busy = true; g.classList.add('did');
      if (!copied) $$('.before', folders).forEach((f) => f.remove());
      say.textContent = `Copying ${name}…`;
      const len = wire.getTotalLength(), dur = calm ? 0 : 900;
      if (dur) await Promise.all([0, 1, 2, 3].map(async (k) => {
        await wait(k * 130);
        const p = svg('rect', { width: 20, height: 16, x: -10, y: -8, rx: 3, fill: color, stroke: '#1d1b16', 'stroke-width': 3 });
        fly.append(p);
        await new Promise((done) => { const t0 = performance.now(); (function step(t) { const q = Math.max(0, Math.min(1, (t - t0) / dur)), e = q * q * (3 - 2 * q), a = wire.getPointAtLength(len * e); p.setAttribute('transform', `translate(${a.x} ${a.y})`); q < 1 ? requestAnimationFrame(step) : done(); })(t0); });
        p.remove();
      }));
      folders.append(folder(copied++, name, color));
      say.textContent = copied === albums.length ? 'Four albums, four folders, right names. That’s the whole app.' : `A folder called ${name}, ${n} photos in it.`;
      busy = false;
    });
    $('#albums').append(g);
  });
}

/* ---------- meow ---------- */
{
  const branches = [['SBIN0000691', 'State Bank of India'], ['HDFC0000060', 'HDFC Bank'], ['ICIC0000104', 'ICICI Bank']];
  let calls = 0, purse = 10, spin = 0;
  const out = $('#meowOut'), eyes = $('#eyes'), pupils = $('#pupils'), btn = $('#call'), disc = $('#disc');
  const blink = () => { eyes.classList.add('shut'); setTimeout(() => eyes.classList.remove('shut'), 130); };
  btn.addEventListener('click', () => {
    if (purse <= 0) {
      purse = 10; $('#purse').textContent = '₹10.00 left'; btn.textContent = 'Look up a bank branch';
      out.textContent = 'Topped up. The cat did not get up.'; return;
    }
    const b = branches[calls % 3];
    calls++; purse -= 0.5;
    $('#digits').textContent = String(calls).padStart(5, '0');
    $('#purse').textContent = `₹${purse.toFixed(2)} left`;
    out.textContent = `200 OK. ${b[0]} is ${b[1]}. −₹0.50`;
    if (purse <= 0) { btn.textContent = 'Top up ₹10'; out.textContent = '402. The money ran out, so the meter stopped.'; }
    blink();
    if (!calm) { const from = spin, t0 = performance.now(); spin += 1; (function turn(t) { const q = Math.max(0, Math.min(1, (t - t0) / 700)); disc.setAttribute('x', 172 + (((from + q) * 104) % 104)); if (q < 1 && spin === from + 1) requestAnimationFrame(turn); })(t0); }
  });
  addEventListener('pointermove', (e) => {
    const b = eyes.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return;
    const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), l = Math.hypot(dx, dy) || 1, m = Math.min(1, l / 160);
    pupils.setAttribute('transform', `translate(${(dx / l) * 5 * m} ${(dy / l) * 2.5 * m})`);
  }, { passive: true });
  if (!calm) setInterval(blink, 5200);
}

/* ---------- payxmint ---------- */
{
  const orders = [{ id: 1041, amt: 349, note: 'K7QX' }, { id: 1042, amt: 120, note: 'M2RD' }, { id: 1043, amt: 349, note: 'T9BN' }];
  const turn = [2, 1, 0], list = $('#orders'), out = $('#payOut'), btn = $('#pay');
  let n = 0;
  const grill = $('#grill');
  for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) grill.append(svg('circle', { cx: 55 + x * 15, cy: 172 + y * 15, r: 3.6 }));
  const reset = () => {
    n = 0; list.replaceChildren(...orders.map((o) => { const li = document.createElement('li'); li.innerHTML = `<span>#${o.id}</span><span>₹${o.amt}</span><small>note ${o.note}</small>`; return (o.li = li); }));
    $('#boxTop').textContent = 'waiting'; $('#boxAmt').textContent = '₹ –'; btn.textContent = 'Send a payment'; out.textContent = 'Two of these orders cost the same.';
  };
  btn.addEventListener('click', () => {
    if (n === 3) return reset();
    const o = orders[turn[n++]];
    $('#boxTop').textContent = 'received'; $('#boxAmt').textContent = `₹ ${o.amt}`;
    replay($('#waves'), 'go');
    o.li.classList.add('paid'); $('small', o.li).textContent = `paid, note ${o.note} matched`;
    out.textContent = o.id === 1043 ? '₹349 with the note T9BN. That’s #1043, not #1041.' : n === 3 ? 'The other ₹349 finds its own order. All three settled.' : `Only one order for ₹${o.amt}, and the note agrees.`;
    if (n === 3) btn.textContent = 'Start the day again';
  });
  reset();
}

/* ---------- printfast ---------- */
{
  const files = ['Lab record.pdf', 'Assignment 3.docx', 'Hall ticket.pdf', 'Notes (final).pdf'];
  const btn = $('#print'), sheet = $('#sheet'); let n = 0;
  btn.addEventListener('click', async () => {
    btn.disabled = true; n++;
    const code = String(1000 + Math.floor(Math.random() * 9000));
    $('#sheetName').textContent = files[n % files.length]; $('#code').textContent = code; $('#lcd').textContent = 'printing';
    replay(sheet, 'feed'); await wait(1500);
    $('#lcd').textContent = 'ready'; btn.disabled = false; btn.textContent = 'Print another';
    $('#printOut').textContent = `Tell them ${code.split('').join(' ')} at the counter. The code works once.`;
  });
}

/* ---------- coursera ---------- */
{
  const items = [['Welcome back', 6], ['What is a cloud?', 14], ['Reading: clouds', 20], ['Clouds, continued', 18], ['Recap of clouds', 9], ['Graded quiz', 45]];
  const g = $('#lessons'), btn = $('#finish'), out = $('#tvOut'), pct = $('#pct'); let done = false;
  const rows = items.map(([name, min], i) => {
    const y = 126 + i * 24, r = svg('g');
    const tick = svg('path', { d: `M105 ${y + 8}l4 5 8-10`, fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', visibility: 'hidden' });
    const boxEl = svg('rect', { x: 102, y, width: 17, height: 17, rx: 4, fill: '#fff', stroke: '#1d1b16', 'stroke-width': 2.5 });
    r.append(boxEl, tick, svg('text', { x: 128, y: y + 14, class: 't s' }, name), svg('text', { x: 298, y: y + 14, 'text-anchor': 'end', class: 't xs' }, `${min} min`));
    g.append(r); return { tick, boxEl };
  });
  const mark = (r, on) => { r.tick.setAttribute('visibility', on ? 'visible' : 'hidden'); r.boxEl.setAttribute('fill', on ? '#463f77' : '#fff'); };
  btn.addEventListener('click', async () => {
    if (done) { rows.forEach((r) => mark(r, false)); pct.textContent = '0%'; done = false; btn.textContent = 'Complete materials'; out.textContent = '1 h 52 min left.'; return; }
    btn.disabled = true;
    for (let i = 0; i < 5; i++) { mark(rows[i], true); pct.textContent = `${Math.round(((i + 1) / 6) * 100)}%`; await wait(150); }
    btn.disabled = false; done = true; btn.textContent = 'Undo that';
    out.textContent = '67 minutes of lessons in under a second. Nobody learned about clouds.';
  });
}
