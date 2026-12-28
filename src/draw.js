// Drawings: the cleaner designs, and the cut-away home with smoke in it.
const KRAFT = '#c39a6b', KRAFT_DARK = '#a37c50', CASE = '#e9edee', CASE_DARK = '#c3cccf', TAPE = '#8b979c';

function face(ctx, m, fn) { ctx.save(); ctx.transform(...m); fn(); ctx.restore(); }

function filterFace(ctx, dirty, shade = 0) {
  const mix = (a, b) => Math.round(a + (b - a) * dirty);
  ctx.fillStyle = `rgb(${mix(250, 82) - shade},${mix(251, 70) - shade},${mix(248, 60) - shade})`;
  ctx.fillRect(0, 0, 1, 1);
  ctx.strokeStyle = dirty > 0.5 ? 'rgba(20,12,8,.45)' : 'rgba(90,115,125,.38)';
  ctx.lineWidth = 0.014;
  for (let i = 1; i < 12; i++) { ctx.beginPath(); ctx.moveTo(i / 12, 0.05); ctx.lineTo(i / 12, 0.95); ctx.stroke(); }
  ctx.strokeStyle = KRAFT; ctx.lineWidth = 0.05; ctx.strokeRect(0.025, 0.025, 0.95, 0.95);
}

function fanFace(ctx, spin, ring) {
  ctx.fillStyle = CASE; ctx.fillRect(0, 0, 1, 1);
  ctx.fillStyle = '#5d6b70'; ctx.beginPath(); ctx.arc(0.5, 0.5, 0.42, 0, 7); ctx.fill();
  ctx.fillStyle = '#dbe3e5';
  for (let i = 0; i < 5; i++) {
    ctx.save(); ctx.translate(0.5, 0.5); ctx.rotate(spin + (i * Math.PI * 2) / 5);
    ctx.beginPath(); ctx.moveTo(0.04, -0.03); ctx.quadraticCurveTo(0.24, -0.2, 0.39, -0.1); ctx.quadraticCurveTo(0.36, 0.08, 0.05, 0.05); ctx.fill(); ctx.restore();
  }
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 0.012;
  for (const r of [0.16, 0.25, 0.34]) { ctx.beginPath(); ctx.arc(0.5, 0.5, r, 0, 7); ctx.stroke(); }
  ctx.fillStyle = CASE_DARK; ctx.beginPath(); ctx.arc(0.5, 0.5, 0.075, 0, 7); ctx.fill();
  if (ring) {
    ctx.fillStyle = KRAFT; ctx.beginPath(); ctx.rect(0, 0, 1, 1); ctx.moveTo(0.92, 0.5); ctx.arc(0.5, 0.5, 0.42, 0, Math.PI * 2); ctx.closePath(); ctx.fill('evenodd');
    ctx.strokeStyle = TAPE; ctx.lineWidth = 0.035; ctx.strokeRect(0.018, 0.018, 0.964, 0.964);
  } else { ctx.strokeStyle = CASE_DARK; ctx.lineWidth = 0.03; ctx.strokeRect(0.015, 0.015, 0.97, 0.97); }
}

/** Draw one design standing on the floor at (x, y). s is the 20 inch edge in pixels. */
export function drawBuild(ctx, id, x, y, s, { dirty = 0, spin = 0 } = {}) {
  const side = (x0, depth, top = y - s) => [depth * 0.86, -depth * 0.42, 0, s, x0, top];
  const lid = (x0, depth, top = y - s) => [s, 0, depth * 0.86, -depth * 0.42, x0, top];
  const solid = (c) => () => { ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); };
  const left = x - s / 2;
  if (id === 'store') {
    const w = s * 0.62, l = x - w / 2, h = s * 1.15;
    face(ctx, [s * 0.25, -s * 0.12, 0, h, l + w, y - h], solid('#c9d2d4'));
    face(ctx, [w, 0, s * 0.25, -s * 0.12, l, y - h], solid('#f6f8f8'));
    face(ctx, [w, 0, 0, h, l, y - h], () => { solid('#e4eaeb')(); ctx.fillStyle = '#87959a'; for (let i = 0; i < 9; i++) ctx.fillRect(0.15, 0.32 + i * 0.065, 0.7, 0.025); });
    return;
  }
  if (id === 'box') {
    face(ctx, side(left + s, s), () => filterFace(ctx, dirty, 22));
    face(ctx, [s, 0, 0, s, left, y - s], () => filterFace(ctx, dirty));
    const t = s * 0.2;
    face(ctx, [s * 0.86, -s * 0.42, 0, t, left + s, y - s - t], solid(CASE_DARK));
    face(ctx, [s, 0, 0, t, left, y - s - t], solid(CASE));
    face(ctx, lid(left, s, y - s - t), () => fanFace(ctx, spin, true));
    return;
  }
  if (id === 'wedge') {
    const d = s * 1.05, tipX = left + s * 0.5 + d * 0.86, tipY = -d * 0.42;
    ctx.fillStyle = KRAFT_DARK; ctx.beginPath(); ctx.moveTo(left, y - s); ctx.lineTo(left + s, y - s); ctx.lineTo(tipX, y - s + tipY); ctx.fill();
    face(ctx, [tipX - (left + s), tipY, 0, s, left + s, y - s], () => filterFace(ctx, dirty, 18));
    face(ctx, [s, 0, 0, s, left, y - s], () => fanFace(ctx, spin, true));
    return;
  }
  const fanD = s * 0.24, filt = id === 'thick' ? s * 0.24 : s * 0.09;
  const g = Math.round(248 - 170 * dirty);
  face(ctx, side(left + s + fanD * 0.86, filt, y - s - fanD * 0.42), solid(`rgb(${g},${g - 4 * dirty * 2},${g - 12 * dirty})`));
  face(ctx, lid(left + fanD * 0.86, filt, y - s - fanD * 0.42), solid(KRAFT));
  face(ctx, side(left + s, fanD), solid(CASE_DARK));
  face(ctx, lid(left, fanD), solid('#f6f8f8'));
  face(ctx, [s, 0, 0, s, left, y - s], () => fanFace(ctx, spin, id === 'ring'));
}

// ---------------------------------------------------------------- the home
const W = 1100, H = 600;
const ROOM = { x: 180, y: 86, w: 740, h: 418 };
const FLOOR = ROOM.y + ROOM.h;
const CLEANER = { x: 338, s: 88 };
const HALL = { x: 14, y: ROOM.y, w: 152, h: ROOM.h };

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export class Scene {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.room = []; this.hall = []; this.out = []; this.spin = 0; this.door = 0; this.time = 0;
    for (let i = 0; i < 150; i++) this.out.push(this.speck({ x: 940, y: 0, w: 160, h: FLOOR }, 1));
    for (let i = 0; i < 90; i++) this.out.push(this.speck({ x: 0, y: 0, w: 1100, h: 84 }, 1));
    this.resize();
  }
  speck(b, a = 0) { return { x: b.x + rnd() * b.w, y: b.y + rnd() * b.h, vx: (rnd() - 0.5) * 9, vy: (rnd() - 0.5) * 7, r: 1.1 + rnd() * 2.1, a, k: rnd() * 6.28, b }; }
  resize() {
    const r = this.canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    if (!r.width) return;
    this.canvas.width = Math.round(r.width * d); this.canvas.height = Math.round(r.height * d);
    const aspect = r.width / r.height;
    // Keep the whole room in view; crop hallway and sky first on narrow screens.
    const viewW = Math.max(800, Math.min(W, H * aspect)), scale = Math.max(this.canvas.width / viewW, this.canvas.height / H);
    this.view = { scale, ox: this.canvas.width / 2 - (viewW < 1000 ? 555 : 550) * scale, oy: this.canvas.height - H * scale };
  }
  step(dt, s) {
    this.time += dt;
    this.spin += dt * (s.on ? 15 : 0);
    this.door += ((s.open ? 1 : 0) - this.door) * Math.min(1, dt * 6);
    const pull = s.on ? Math.min(1, s.effective / 160) : 0;
    const want = Math.round(Math.min(480, s.level * 6.2)), wantHall = Math.round(Math.min(110, s.homeLevel * 1.7));
    this.adjust(this.room, want, ROOM, dt, pull);
    this.adjust(this.hall, wantHall, HALL, dt, 0);
    for (const p of this.out) this.move(p, dt, 26);
  }
  adjust(list, want, b, dt, pull) {
    let live = 0; for (const p of list) if (!p.gone) live++;
    for (; live < want; live++) list.push(this.speck(b));
    if (live > want) {
      const near = list.filter((p) => !p.gone).map((p) => [Math.hypot(p.x - CLEANER.x, p.y - FLOOR + 45) + rnd() * 160, p]).sort((a, c) => a[0] - c[0]);
      for (let i = 0; i < live - want; i++) near[i][1].gone = true;
    }
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i]; this.move(p, dt, 5);
      if (pull || p.gone) {
        const dx = CLEANER.x + 70 - p.x, dy = FLOOR - 48 - p.y, d = Math.hypot(dx, dy) + 1;
        const f = (p.gone ? 260 : 26 * pull) * Math.min(1, 130 / d + 0.12);
        if (b === ROOM) { p.x += (dx / d) * f * dt; p.y += (dy / d) * f * dt; if (p.gone && d < 34) p.a = 0; }
      }
      p.a += p.gone ? -dt * 1.1 : dt * 1.4; p.a = Math.min(1, p.a);
      if (p.gone && p.a <= 0) list.splice(i, 1);
    }
  }
  move(p, dt, wind) {
    p.x += (p.vx + Math.sin(this.time * 0.7 + p.k) * 9 - (wind > 10 ? wind : 0)) * dt;
    p.y += (p.vy + Math.cos(this.time * 0.6 + p.k) * 7) * dt;
    const { x, y, w, h } = p.b;
    if (p.x < x) p.x += w; if (p.x > x + w) p.x -= w; if (p.y < y) p.y += h; if (p.y > y + h) p.y -= h;
  }
  draw(s) {
    const { ctx } = this, v = this.view; if (!v) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(v.scale, 0, 0, v.scale, v.ox, v.oy);
    const smoky = Math.min(1, s.outdoor / 90);
    const mix = (a, b) => a.map((q, i) => Math.round(q + (b[i] - q) * smoky)).join(',');
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR);
    sky.addColorStop(0, `rgb(${mix([128, 176, 201], [122, 58, 30])})`); sky.addColorStop(0.55, `rgb(${mix([178, 209, 220], [201, 104, 40])})`); sky.addColorStop(1, `rgb(${mix([222, 234, 235], [236, 160, 72])})`);
    ctx.fillStyle = sky; ctx.fillRect(-900, -900, 2900, 900 + FLOOR);
    // hills and one palm outside
    ctx.fillStyle = `rgba(${mix([92, 120, 104], [84, 44, 28])},.75)`;
    ctx.beginPath(); ctx.moveTo(900, FLOOR); ctx.quadraticCurveTo(1010, 330, 1120, 385); ctx.quadraticCurveTo(1300, 300, 2000, 420); ctx.lineTo(2000, FLOOR); ctx.fill();
    ctx.strokeStyle = ctx.fillStyle = `rgb(${mix([62, 84, 72], [54, 28, 20])})`; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(1034, FLOOR); ctx.quadraticCurveTo(1022, 330, 1038, 214); ctx.stroke(); ctx.lineWidth = 5;
    for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.33; ctx.beginPath(); ctx.moveTo(1038, 214); ctx.quadraticCurveTo(1038 + Math.cos(a) * 34, 214 + Math.sin(a) * 40, 1038 + Math.cos(a) * 62, 222 + Math.sin(a) * 26 + 16); ctx.stroke(); }
    this.specks(this.out, '92,48,24', 0.5 * smoky);
    // ground, roof, walls
    ctx.fillStyle = '#4a342a'; ctx.fillRect(-900, FLOOR, 2900, 500);
    ctx.fillStyle = '#6f5a4e'; ctx.fillRect(-900, FLOOR, 1834, 13);
    ctx.fillStyle = '#e8ece9'; ctx.fillRect(-900, ROOM.y - 15, 1834, FLOOR - ROOM.y + 15);
    ctx.fillStyle = '#59463c'; ctx.beginPath(); ctx.moveTo(-900, ROOM.y - 15); ctx.lineTo(960, ROOM.y - 15); ctx.lineTo(948, ROOM.y - 33); ctx.lineTo(-900, ROOM.y - 33); ctx.fill();
    // hallway
    ctx.fillStyle = '#cfd8d6'; ctx.fillRect(-900, ROOM.y, 1066, ROOM.h);
    ctx.fillStyle = '#b3bfbd'; ctx.fillRect(40, 190, 74, FLOOR - 190); ctx.fillStyle = '#a3b0ae'; ctx.beginPath(); ctx.arc(102, 356, 5, 0, 7); ctx.fill();
    // room
    const wall = ctx.createLinearGradient(0, ROOM.y, 0, FLOOR); wall.addColorStop(0, '#dfecec'); wall.addColorStop(1, '#f1f6f4');
    ctx.fillStyle = wall; ctx.fillRect(ROOM.x, ROOM.y, ROOM.w, ROOM.h);
    ctx.fillStyle = '#9fb7b4'; ctx.fillRect(ROOM.x, FLOOR - 11, ROOM.w, 11);
    this.furniture(ctx, sky);
    // door
    const open = this.door; ctx.fillStyle = '#cfd8d6'; ctx.fillRect(166, 236, 14, (FLOOR - 236) * (open > 0.02 ? 1 : 0));
    ctx.fillStyle = '#2f6f73'; ctx.beginPath(); ctx.moveTo(180, 236); ctx.lineTo(180 - 14 - 78 * open, 236 + 20 * open); ctx.lineTo(180 - 14 - 78 * open, FLOOR + 0 * open); ctx.lineTo(180, FLOOR); ctx.fill();
    ctx.fillStyle = '#f0d9a8'; ctx.beginPath(); ctx.arc(173 - 70 * open, 378, 4, 0, 7); ctx.fill();
    // cleaner and its clean air
    if (s.on && s.effective > 30) {
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      const up = s.build === 'box' || s.build === 'store';
      for (let i = 0; i < 5; i++) {
        const q = (this.time * 0.55 + i / 5) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.85 * Math.sin(q * Math.PI)})`; ctx.beginPath();
        if (up) { const x = CLEANER.x + 12 + (i - 2) * 17, y = FLOOR - 122 - q * 190; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (i - 2) * 9, y - 22, x + (i - 2) * 16, y - 44); }
        else { const x = CLEANER.x - 52 - q * 84, y = FLOOR - 18 - i * 16; ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 14, y - 3, x - 28, y - 9 * q - 4); }
        ctx.stroke();
      }
    }
    drawBuild(ctx, s.build, CLEANER.x, FLOOR - 2, CLEANER.s, { dirty: s.choked ? 1 : 0, spin: this.spin });
    // haze, then specks
    const haze = (c) => 0.72 * (1 - Math.exp(-c / 46));
    ctx.fillStyle = `rgba(190,112,48,${haze(s.homeLevel)})`; ctx.fillRect(-900, ROOM.y, 1066, ROOM.h);
    ctx.fillStyle = `rgba(190,112,48,${haze(s.level)})`; ctx.fillRect(ROOM.x, ROOM.y, ROOM.w, ROOM.h);
    this.specks(this.hall, '74,38,18', 0.75); this.specks(this.room, '74,38,18', 0.75);
  }
  specks(list, rgb, alpha) {
    const { ctx } = this;
    for (const p of list) { if (p.a <= 0) continue; ctx.fillStyle = `rgba(${rgb},${(alpha * p.a).toFixed(3)})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  }
  furniture(ctx, sky) {
    // window onto the smoke
    ctx.fillStyle = '#fbfdfc'; ctx.fillRect(560, 138, 176, 138); ctx.fillStyle = sky; ctx.fillRect(570, 148, 156, 118);
    ctx.fillStyle = '#fbfdfc'; ctx.fillRect(645, 148, 7, 118); ctx.fillRect(552, 276, 192, 9);
    // bed with someone asleep in it
    ctx.fillStyle = '#7d5f49'; ctx.fillRect(884, 372, 14, FLOOR - 383); ctx.fillRect(574, 440, 12, FLOOR - 451);
    ctx.fillStyle = '#8c6c54'; ctx.fillRect(580, 458, 310, 22);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(584, 426, 300, 34, 9); ctx.fill();
    ctx.fillStyle = '#dbe7ea'; ctx.beginPath(); ctx.roundRect(806, 402, 74, 28, 12); ctx.fill();
    ctx.fillStyle = '#b9bfc2'; ctx.beginPath(); ctx.arc(838, 394, 20, 0, 7); ctx.arc(860, 399, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#c98f6c'; ctx.beginPath(); ctx.arc(830, 399, 16, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6d4330'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(822, 398, 4, 0.2, 2.9); ctx.stroke();
    ctx.fillStyle = '#2f7d80'; ctx.beginPath(); ctx.moveTo(582, 440); ctx.quadraticCurveTo(600, 412, 660, 408); ctx.quadraticCurveTo(740, 392, 812, 408); ctx.quadraticCurveTo(822, 424, 812, 446); ctx.lineTo(582, 452); ctx.fill();
    ctx.fillStyle = '#e7f1f0'; ctx.beginPath(); ctx.moveTo(796, 405); ctx.quadraticCurveTo(818, 404, 820, 424); ctx.quadraticCurveTo(820, 440, 812, 446); ctx.lineTo(792, 447); ctx.quadraticCurveTo(802, 424, 796, 405); ctx.fill();
    // shelf and lamp
    ctx.fillStyle = '#8c6c54'; ctx.fillRect(476, 424, 70, 8); ctx.fillRect(482, 432, 6, FLOOR - 443); ctx.fillRect(534, 432, 6, FLOOR - 443);
    ctx.fillStyle = '#5f7477'; ctx.fillRect(508, 392, 6, 32); ctx.fillStyle = '#f4dfae'; ctx.beginPath(); ctx.moveTo(494, 394); ctx.lineTo(528, 394); ctx.lineTo(520, 364); ctx.lineTo(502, 364); ctx.fill();
  }
}
