/* Seeded item generators: N (speed math), S (series), A (abstract figures). */
const GEN = (() => {
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const shuf = (r, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const fmt = n => Number.isInteger(n) ? n.toLocaleString('en-US') : String(+n.toFixed(4));
  const frac = (n, d) => { const g = gcd(n, d); n /= g; d /= g; if (d === 1) return String(n); if (n > d) { const w = Math.floor(n / d); return w + ' ' + (n % d) + '/' + d; } return n + '/' + d; };

  // build a 4-option MC from a correct value and candidate distractors (values), formatted by f
  function mc(r, correct, cands, f, stem, exp) {
    const key = x => f(x);
    const seen = new Set([key(correct)]); const opts = [correct];
    for (const c of cands) { if (opts.length >= 4) break; if (c === undefined || c === null || Number.isNaN(c)) continue; const k = key(c); if (!seen.has(k)) { seen.add(k); opts.push(c); } }
    let bump = 1; while (opts.length < 4) { const c = typeof correct === 'number' ? correct + bump * (bump % 2 ? 1 : -1) * Math.max(1, Math.round(Math.abs(correct) * 0.05)) : correct + bump; const k = key(c); if (!seen.has(k)) { seen.add(k); opts.push(c); } bump++; }
    const order = shuf(r, [0, 1, 2, 3]);
    return { type: 'mc', stem, opts: order.map(i => f(opts[i])), ans: order.indexOf(0), exp };
  }

  // ---------- N: speed math ----------
  function genN(r) {
    const t = ri(r, 0, 7);
    if (t === 0) {
      const p = pick(r, [5, 10, 12.5, 15, 20, 25, 30, 40, 60, 75]);
      let base, v; do { base = ri(r, 5, 120) * 4; v = p * base / 100; } while (!Number.isInteger(v));
      const st = Math.max(1, Math.round(v * 0.1));
      return mc(r, v, [v + st, v - st, p * base / 10, v + 2 * st, v - 2 * st], fmt, `What is ${p}% of ${fmt(base)}?`, `${p}% of ${fmt(base)} = ${p}/100 x ${fmt(base)} = ${fmt(v)}.`);
    }
    if (t === 1) {
      const d = pick(r, [4, 5, 8, 16, 20, 25, 40]); let n; do { n = ri(r, 1, d - 1); } while (gcd(n, d) !== 1);
      const v = n / d; const f = x => String(+x.toFixed(4));
      return mc(r, v, [(n + 1) / d, (n - 1 || n + 2) / d, v * 10, n / (d + 1), v / 10], f, `Write ${n}/${d} as a decimal.`, `${n} / ${d} = ${f(v)}.`);
    }
    if (t === 2) {
      const a = ri(r, 13, 98), b = ri(r, 3, 9), v = a * b;
      return mc(r, v, [v + 10, v - 10, v + b, v - b, v + 1], fmt, `${a} x ${b} =`, `${a} x ${b} = ${a - a % 10} x ${b} + ${a % 10} x ${b} = ${fmt(v)}.`);
    }
    if (t === 3) {
      const n = ri(r, 11, 25), v = n * n;
      return mc(r, v, [(n + 1) * (n + 1), (n - 1) * (n - 1), v + 10, v - 10], fmt, `${n}^2 =`, `${n} x ${n} = ${fmt(v)}. Memorize the squares from 11 to 25.`);
    }
    if (t === 4) {
      const b = ri(r, 3, 9), q = ri(r, 12, 99), a = b * q;
      return mc(r, q, [q + 1, q - 1, q + 10, q - 10], fmt, `${fmt(a)} / ${b} =`, `${b} x ${q} = ${fmt(a)}, so the answer is ${q}.`);
    }
    if (t === 5) {
      const ds = [2, 3, 4, 5, 6, 8]; let b = pick(r, ds), d = pick(r, ds); if (b === d) d = b === 8 ? 3 : b * 2 > 8 ? 3 : b * 2;
      const a = ri(r, 1, b - 1), c = ri(r, 1, d - 1); const L = b * d / gcd(b, d); const N = a * L / b + c * L / d;
      const key = (n, dd) => n / dd;
      const cands = [[a + c, b + d], [N + 1, L], [N - 1, L], [a * c, b * d], [N, L * 2]];
      const opts = [[N, L]]; const seen = new Set([key(N, L)]);
      for (const [n2, d2] of cands) { if (opts.length >= 4) break; if (n2 <= 0) continue; const k = key(n2, d2); if (!seen.has(k)) { seen.add(k); opts.push([n2, d2]); } }
      const order = shuf(r, opts.map((_, i) => i));
      return { type: 'mc', stem: `${a}/${b} + ${c}/${d} =`, opts: order.map(i => frac(...opts[i])), ans: order.indexOf(0), exp: `Common denominator ${L}: ${a * L / b}/${L} + ${c * L / d}/${L} = ${frac(N, L)}. Adding tops and bottoms (${a + c}/${b + d}) is the classic trap.` };
    }
    if (t === 6) {
      const a = ri(r, 2, 20), b = ri(r, 2, 9), c = ri(r, 2, 9), d = ri(r, 1, 15); const v = a + b * c - d;
      return mc(r, v, [(a + b) * c - d, a + b * (c - d), a + b * c + d, v + 1], fmt, `${a} + ${b} x ${c} - ${d} =`, `Multiply first: ${b} x ${c} = ${b * c}; then ${a} + ${b * c} - ${d} = ${v}.`);
    }
    const p = pick(r, [10, 20, 25, 40, 50]); const up = r() < 0.6; let old, nw; do { old = ri(r, 4, 60) * 10; nw = up ? old * (100 + p) / 100 : old * (100 - p) / 100; } while (!Number.isInteger(nw));
    const wrong = Math.round(Math.abs(nw - old) / nw * 1000) / 10; const lab = x => `${fmt(x)}% ${up ? 'increase' : 'decrease'}`;
    const cands = [wrong, p === 50 ? 40 : p + 10, p === 10 ? 15 : p - 5, p * 2];
    return mc(r, p, cands, lab, `A price changes from ₱${fmt(old)} to ₱${fmt(nw)}. What is the percent change?`, `Change = ₱${fmt(Math.abs(nw - old))}; divide by the ORIGINAL price: ${fmt(Math.abs(nw - old))} / ${fmt(old)} = ${p}%.`);
  }

  // ---------- S: number and letter series ----------
  function genS(r) {
    const t = ri(r, 0, 7);
    let terms, next, exp, f = fmt, show = 5;
    if (t === 0) { const a = ri(r, 1, 30), d = ri(r, 2, 12) * (r() < 0.25 ? -1 : 1); const a0 = d < 0 ? a + 60 : a; terms = [0, 1, 2, 3, 4].map(k => a0 + k * d); next = a0 + 5 * d; exp = `Add ${d} each time.`; }
    else if (t === 1) { const a = ri(r, 1, 5), q = pick(r, [2, 3]); terms = [0, 1, 2, 3, 4].map(k => a * q ** k); next = a * q ** 5; exp = `Multiply by ${q} each time.`; }
    else if (t === 2) { const a = ri(r, 1, 10), d0 = ri(r, 1, 5), dd = ri(r, 1, 3); terms = [a]; for (let k = 0; k < 4; k++) terms.push(terms[k] + d0 + k * dd); next = terms[4] + d0 + 4 * dd; exp = `The differences grow by ${dd}: +${d0}, +${d0 + dd}, +${d0 + 2 * dd}, +${d0 + 3 * dd}, so next is +${d0 + 4 * dd}.`; }
    else if (t === 3) { const x = ri(r, 1, 10), dx = ri(r, 2, 5), y = ri(r, 25, 45), dy = ri(r, 1, 4); terms = [x, y, x + dx, y - dy, x + 2 * dx, y - 2 * dy]; next = x + 3 * dx; show = 6; exp = `Two series alternate: ${x}, ${x + dx}, ${x + 2 * dx} (+${dx}) and ${y}, ${y - dy}, ${y - 2 * dy} (-${dy}). Next comes the first series: ${next}.`; }
    else if (t === 4) { const k = ri(r, 1, 6), c = pick(r, [-1, 0, 1, 2]); terms = [0, 1, 2, 3, 4].map(i => (k + i) ** 2 + c); next = (k + 5) ** 2 + c; exp = `Squares ${c === 0 ? '' : (c > 0 ? 'plus ' + c : 'minus ' + (-c))}: ${(k) ** 2}${c ? (c > 0 ? '+' + c : c) : ''}, ${(k + 1) ** 2}${c ? (c > 0 ? '+' + c : c) : ''}, ... so next is ${k + 5}^2${c ? (c > 0 ? ' + ' + c : ' - ' + (-c)) : ''} = ${next}.`; }
    else if (t === 5) { const a = ri(r, 1, 5), b = ri(r, 1, 6); terms = [a, b]; for (let i = 2; i < 5; i++) terms.push(terms[i - 1] + terms[i - 2]); next = terms[3] + terms[4]; exp = `Each term is the sum of the two before it: ${terms[3]} + ${terms[4]} = ${next}.`; }
    else if (t === 6) { const a = ri(r, 2, 6), m = pick(r, [2, 3]), add = pick(r, [1, -1, 2]); terms = [a]; for (let i = 0; i < 4; i++) terms.push(terms[i] * m + add); next = terms[4] * m + add; exp = `Multiply by ${m}, then ${add > 0 ? 'add ' + add : 'subtract ' + (-add)}: ${terms[4]} x ${m} ${add > 0 ? '+ ' + add : '- ' + (-add)} = ${next}.`; }
    else {
      const inc = r() < 0.5; const s = ri(r, 0, inc ? 4 : 8); const step = ri(r, 2, 4); const pos = [s];
      for (let i = 1; i < 6; i++) pos.push(pos[i - 1] + (inc ? i + 1 : step));
      if (pos[5] > 25) { pos.length = 0; pos.push(0, 2, 5, 9, 14, 20); }
      const L = i => String.fromCharCode(65 + i);
      terms = pos.slice(0, 5); next = pos[5]; f = L;
      const d = pos[5] - pos[4];
      const cands = [pos[5] - 1, pos[5] + 1, pos[4] + (pos[4] - pos[3]), pos[5] - 2, pos[5] + 2].filter(x => x >= 0 && x < 26);
      const item = mc(r, next, cands, L, `What letter comes next?  ${terms.map(L).join(', ')}, ____`, inc ? `The gaps grow by one: ${terms.slice(1).map((x, i) => '+' + (x - terms[i])).join(', ')}, so next is +${d}: ${L(next)}.` : `Move forward ${step} letters each time: ${L(next)}.`);
      return item;
    }
    const last = terms[terms.length - 1], prev = terms[terms.length - 2];
    const cands = [next + 1, next - 1, last + (last - prev), next + 2, next - 2, next * 2];
    return mc(r, next, cands, f, `What number comes next?  ${terms.slice(0, show).map(fmt).join(', ')}, ____`, exp);
  }

  // ---------- A: abstract figures ----------
  // panel spec: {n: sides (0 = circle), f: 0 none/1 grey/2 black, a: arrow angle or null, c: corner 0..3 or null, d: dots}
  const CORNER = ['top left', 'top right', 'bottom right', 'bottom left'];
  const FILL = ['white', 'grey', 'black'];
  const NAME = { 0: 'circle', 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon' };
  const k = p => JSON.stringify(p);

  function series(r, forced) {
    let rules = forced || shuf(r, ['rot', 'sides', 'dots', 'corner', 'fill']).slice(0, ri(r, 1, 2) === 1 && r() < 0.35 ? 1 : 2);
    if (!forced && rules.includes('rot') && rules.includes('fill')) rules = ['rot', 'corner'];
    if (!forced && rules.includes('rot') && rules.includes('sides')) rules = ['rot', 'dots'];
    const P = {}; const desc = [];
    const base = { n: pick(r, [0, 4, 5, 6]), f: 0, a: null, c: null, d: 0 };
    if (rules.includes('rot')) { P.rs = pick(r, [45, 90, -45, -90, 135]); base.a = pick(r, [0, 45, 90, 180, 270]); base.n = pick(r, [0, 4]); desc.push(`the arrow turns ${Math.abs(P.rs)}° ${P.rs > 0 ? 'clockwise' : 'counterclockwise'} each step`); }
    if (rules.includes('sides')) { P.sd = r() < 0.7 ? 1 : -1; base.n = P.sd > 0 ? 3 : 8; desc.push(`the shape ${P.sd > 0 ? 'gains' : 'loses'} one side each step`); }
    if (rules.includes('dots')) { P.dd = r() < 0.7 ? 1 : -1; base.d = P.dd > 0 ? 1 : 6; desc.push(`${P.dd > 0 ? 'one dot is added' : 'one dot is removed'} each step`); }
    if (rules.includes('corner')) { P.cd = pick(r, [1, -1]); base.c = ri(r, 0, 3); desc.push(`the small square moves one corner ${P.cd > 0 ? 'clockwise' : 'counterclockwise'} each step`); }
    if (rules.includes('fill')) { P.fm = pick(r, ['cycle', 'alt']); base.f = 0; desc.push(P.fm === 'cycle' ? 'the shading repeats white, grey, black' : 'the shading alternates white and black'); }
    if (!rules.includes('dots') && r() < 0.4) base.d = ri(r, 1, 3);
    const at = t => {
      const p = { ...base };
      if (P.rs !== undefined) p.a = ((base.a + P.rs * t) % 360 + 360) % 360;
      if (P.sd !== undefined) p.n = base.n + P.sd * t;
      if (P.dd !== undefined) p.d = base.d + P.dd * t;
      if (P.cd !== undefined) p.c = ((base.c + P.cd * t) % 4 + 4) % 4;
      if (P.fm) p.f = P.fm === 'cycle' ? t % 3 : (t % 2) * 2;
      return p;
    };
    const ans = at(4); const wrong = [];
    for (const rule of rules) {
      if (rule === 'rot') { wrong.push({ ...ans, a: (ans.a + 90) % 360 }, { ...ans, a: (ans.a + 180) % 360 }, { ...ans, a: at(3).a }); }
      if (rule === 'sides') { wrong.push({ ...ans, n: ans.n + 1 }, { ...ans, n: ans.n - 1 }); }
      if (rule === 'dots') { wrong.push({ ...ans, d: ans.d + 1 }, { ...ans, d: Math.max(0, ans.d - 1) }); }
      if (rule === 'corner') { wrong.push({ ...ans, c: (ans.c + 2) % 4 }, { ...ans, c: at(3).c }); }
      if (rule === 'fill') { wrong.push({ ...ans, f: (ans.f + 1) % 3 }, { ...ans, f: (ans.f + 2) % 3 }); }
    }
    // combos: two features wrong
    if (wrong.length > 1) wrong.push({ ...wrong[0], ...Object.fromEntries(Object.entries(wrong[wrong.length - 1]).filter(([kk, v]) => v !== ans[kk])) });
    return finish(r, { kind: 'series', panels: [0, 1, 2, 3].map(at) }, ans, wrong, 'Which figure comes next in the series?', `Rule: ${desc.join(', and ')}.`);
  }

  function finish(r, fig, ans, wrong, stem, exp, nOpts = 4) {
    const seen = new Set([k(ans)]); const opts = [ans];
    for (const w of shuf(r, wrong)) { if (opts.length >= nOpts) break; if (w.n !== 0 && (w.n < 3 || w.n > 8)) continue; if (w.d < 0 || w.d > 7) continue; if (!seen.has(k(w))) { seen.add(k(w)); opts.push(w); } }
    let guard = 0; while (opts.length < nOpts && guard++ < 50) { const w = { ...ans, d: (ans.d || 0) + ri(r, 1, 3), c: ans.c === null ? null : ri(r, 0, 3) }; if (!seen.has(k(w))) { seen.add(k(w)); opts.push(w); } }
    const order = shuf(r, opts.map((_, i) => i));
    return { type: 'fig', stem, fig, optFigs: order.map(i => opts[i]), opts: order.map((_, i) => 'ABCDE'[i]), ans: order.indexOf(0), exp };
  }

  function oddMirror(r) {
    const angs = shuf(r, [0, 45, 90, 135, 180, 225, 270, 315]).slice(0, 5);
    const odd = ri(r, 0, 4);
    const figs = angs.map((g, i) => ({ glyph: 1, g, m: i === odd ? 1 : 0 }));
    return { type: 'fig', stem: 'Which figure is different from the other four?', fig: null, optFigs: figs, opts: figs.map((_, i) => 'ABCDE'[i]), ans: odd, exp: `Four figures are the same flag turned to different angles. Figure ${'ABCDE'[odd]} is its mirror image, which no turn can produce.` };
  }

  function oddCount(r) {
    const odd = ri(r, 0, 4); const used = new Set();
    const figs = [0, 1, 2, 3, 4].map(i => { let n; do { n = ri(r, 3, 7); } while (used.has(n) && used.size < 5); used.add(n); const d = i === odd ? (n + pick(r, [1, -1])) : n; return { n, f: pick(r, [0, 1]), a: null, c: null, d }; });
    return { type: 'fig', stem: 'Which figure is different from the other four?', fig: null, optFigs: figs, opts: figs.map((_, i) => 'ABCDE'[i]), ans: odd, exp: `In four figures, the number of dots equals the number of sides of the shape. Figure ${'ABCDE'[odd]} breaks that rule.` };
  }

  function matrix(r) {
    const S = shuf(r, [0, 3, 4, 5]).slice(0, 3);
    if (r() < 0.5) {
      const cell = (i, j) => ({ n: S[(i + j) % 3], f: 0, a: null, c: null, d: j + 1 });
      const ans = cell(2, 2); const grid = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) grid.push(i === 2 && j === 2 ? null : cell(i, j));
      const wrong = [{ ...ans, d: 2 }, { ...ans, n: S[(4 + 1) % 3] }, { ...ans, n: S[(4 + 2) % 3] }, { ...ans, n: S[(4 + 2) % 3], d: 1 }, { ...ans, d: 4 }];
      return finish(r, { kind: 'grid', cells: grid }, ans, wrong, 'Which figure completes the grid?', `Each row and column contains each shape once, and the number of dots equals the column number (1, 2, 3). The missing figure is a ${NAME[ans.n]} with 3 dots.`);
    }
    const F = shuf(r, [0, 1, 2]); const n = pick(r, [0, 4, 6]);
    const cell = (i, j) => ({ n, f: F[(i + 2 * j) % 3], a: null, c: j, d: 0 });
    const ans = cell(2, 2); const grid = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) grid.push(i === 2 && j === 2 ? null : cell(i, j));
    const wrong = [{ ...ans, f: (ans.f + 1) % 3 }, { ...ans, f: (ans.f + 2) % 3 }, { ...ans, c: 3 }, { ...ans, c: 1, f: (ans.f + 1) % 3 }];
    return finish(r, { kind: 'grid', cells: grid }, ans, wrong, 'Which figure completes the grid?', `Each row uses every shading (white, grey, black) once, and in each column the small square sits in the same corner. The missing figure is ${FILL[ans.f]} with the square in the ${CORNER[2]} corner.`);
  }

  function analogy(r) {
    const T = pick(r, ['rot', 'side', 'fill', 'corner', 'dots']);
    const mk = () => ({ n: pick(r, [0, 3, 4, 5, 6]), f: 0, a: T === 'rot' ? pick(r, [0, 90, 180, 270]) : null, c: T === 'corner' ? ri(r, 0, 3) : null, d: ri(r, 1, 3) });
    const A = mk(); let C; do { C = mk(); } while (C.n === A.n);
    if (T === 'side') { if (A.n === 0) A.n = 4; if (C.n === 0) C.n = 5; if (C.n === A.n) C.n = A.n === 5 ? 3 : 5; }
    const tf = p => { const q = { ...p }; if (T === 'rot') q.a = (q.a + 90) % 360; if (T === 'side') q.n = q.n + 1; if (T === 'fill') q.f = q.f === 0 ? 2 : 0; if (T === 'corner') q.c = (q.c + 2) % 4; if (T === 'dots') q.d = q.d + 2; return q; };
    const ans = tf(C);
    const wrong = [C, { ...ans, d: ans.d + 1 }, { ...ans, n: A.n === ans.n ? (ans.n === 4 ? 5 : 4) : A.n }];
    if (T === 'rot') wrong.push({ ...C, a: (C.a + 270) % 360 }, { ...C, a: (C.a + 180) % 360 });
    if (T === 'fill') wrong.push({ ...ans, f: 1 });
    if (T === 'corner') wrong.push({ ...C, c: (C.c + 1) % 4 });
    const words = { rot: 'the arrow turns 90° clockwise', side: 'the shape gains one side', fill: 'the white shape becomes black (or the black one white)', corner: 'the small square jumps to the opposite corner', dots: 'two dots are added' };
    return finish(r, { kind: 'analogy', panels: [A, tf(A), C] }, ans, wrong, 'Figure 1 is to figure 2 as figure 3 is to which figure?', `From figure 1 to figure 2, ${words[T]}. Do the same to figure 3.`);
  }

  function genA(r) {
    const t = r();
    if (t < 0.45) return series(r);
    if (t < 0.60) return oddMirror(r);
    if (t < 0.70) return oddCount(r);
    if (t < 0.85) return matrix(r);
    return analogy(r);
  }

  // ---------- harder figures (H): 3-by-3 cell patterns, groups, three-rule series ----------
  // a cell pattern is 9 values in reading order: 0 white, 1 black, 2 crossed
  const ROT = [6, 3, 0, 7, 4, 1, 8, 5, 2], MIR = [2, 1, 0, 5, 4, 3, 8, 7, 6];
  const rot9 = g => ROT.map(i => g[i]);
  const mir9 = g => MIR.map(i => g[i]);
  const inv9 = g => g.map(v => v === 1 ? 0 : v === 0 ? 1 : v);
  const shift9 = g => [g[8], ...g.slice(0, 8)];
  const syms = g => { const out = []; let a = g; for (let i = 0; i < 4; i++) { out.push(a, mir9(a)); a = rot9(a); } return out; };
  function randCells(r, black, crossed = 0) {
    for (let guard = 0; guard < 200; guard++) {
      const g = Array(9).fill(0); const idx = shuf(r, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
      idx.slice(0, black).forEach(i => g[i] = 1); idx.slice(black, black + crossed).forEach(i => g[i] = 2);
      if (new Set(syms(g).map(x => x.join(''))).size === 8) return g; // no symmetry, so every turn and flip looks different
    }
    return [1, 1, 0, 1, 0, 0, 0, 0, 2];
  }
  const C = g => ({ cells: g });
  function finishH(r, fig, ans, wrong, stem, exp, nOpts = 4) {
    const seen = new Set([k(ans)]); const opts = [ans];
    for (const w of shuf(r, wrong)) { if (opts.length >= nOpts) break; if (!seen.has(k(w))) { seen.add(k(w)); opts.push(w); } }
    let guard = 0; while (opts.length < nOpts && guard++ < 50) { const g = ans.cells.slice(); const i = ri(r, 0, 8); g[i] = g[i] === 1 ? 0 : 1; const w = C(g); if (!seen.has(k(w))) { seen.add(k(w)); opts.push(w); } }
    const order = shuf(r, opts.map((_, i) => i));
    return { type: 'fig', stem, fig, optFigs: order.map(i => opts[i]), opts: order.map((_, i) => 'ABCDE'[i]), ans: order.indexOf(0), exp };
  }
  function cellSeries(r) {
    const rule = pick(r, ['rot', 'shift', 'rotinv', 'mirinv']);
    const g0 = randCells(r, ri(r, 3, 4), rule === 'shift' ? 0 : ri(r, 0, 1));
    const step = { rot: rot9, shift: shift9, rotinv: g => inv9(rot9(g)), mirinv: g => inv9(mir9(g)) }[rule];
    const P = [g0]; for (let t = 1; t <= 4; t++) P.push(step(P[t - 1]));
    const ans = P[4];
    const wrong = [rot9(ans), mir9(ans), inv9(ans), P[3], rot9(rot9(ans)), inv9(P[3]), shift9(ans)].map(C);
    const words = { rot: 'the whole pattern turns 90° clockwise each step', shift: 'every cell moves one place forward in reading order (the last cell wraps to the first) each step', rotinv: 'the pattern turns 90° clockwise and black and white swap each step', mirinv: 'the pattern flips left to right and black and white swap each step' };
    return finishH(r, { kind: 'series', panels: P.slice(0, 4).map(C) }, C(ans), wrong, 'Which figure comes next in the series?', `Rule: ${words[rule]}.`);
  }
  function cellAnalogy(r) {
    const T = pick(r, ['rot', 'rot2', 'mir', 'inv', 'rotinv', 'mirrot']);
    const f = { rot: rot9, rot2: g => rot9(rot9(g)), mir: mir9, inv: inv9, rotinv: g => inv9(rot9(g)), mirrot: g => rot9(mir9(g)) }[T];
    const A = randCells(r, ri(r, 3, 5), ri(r, 0, 1)); let Cc; do { Cc = randCells(r, ri(r, 3, 5), ri(r, 0, 1)); } while (Cc.join('') === A.join(''));
    const ans = f(Cc);
    const wrong = [Cc, rot9(Cc), mir9(Cc), inv9(Cc), rot9(rot9(Cc)), inv9(rot9(Cc)), rot9(mir9(Cc)), mir9(ans)].map(C);
    const words = { rot: 'the pattern turns 90° clockwise', rot2: 'the pattern turns 180°', mir: 'the pattern flips left to right', inv: 'black and white cells swap', rotinv: 'the pattern turns 90° clockwise and black and white swap', mirrot: 'the pattern flips left to right and then turns 90° clockwise' };
    return finishH(r, { kind: 'analogy', panels: [C(A), C(f(A)), C(Cc)] }, C(ans), wrong, 'Figure 1 is to figure 2 as figure 3 is to which figure?', `From figure 1 to figure 2, ${words[T]}. Do the same to figure 3.`);
  }
  function cellOdd(r) {
    const g = randCells(r, ri(r, 4, 5), ri(r, 0, 1)); const odd = ri(r, 0, 4);
    const four = shuf(r, [0, 1, 2, 3]); let q = 0;
    const figs = [0, 1, 2, 3, 4].map(i => { const t = i === odd ? ri(r, 0, 3) : four[q++]; let a = i === odd ? mir9(g) : g; for (let j = 0; j < t; j++) a = rot9(a); return C(a); });
    return { type: 'fig', stem: 'Which figure is different from the other four?', fig: null, optFigs: figs, opts: figs.map((_, i) => 'ABCDE'[i]), ans: odd, exp: `Four figures are the same pattern turned to different positions. Figure ${'ABCDE'[odd]} is its mirror image, which no turn can produce.` };
  }
  function cellGroups(r) {
    // group 1: b1 black cells and one crossed cell; group 2: b2 black cells and no crossed cell
    const b1 = ri(r, 2, 3), b2 = b1 + 2;
    const g1 = [0, 1, 2, 3].map(() => C(randCells(r, b1, 1))), g2 = [0, 1, 2, 3].map(() => C(randCells(r, b2, 0)));
    const ans = pick(r, [C(randCells(r, b1, 0)), C(randCells(r, b2, 1)), C(randCells(r, b1 + 1, 0))]);
    const others = [C(randCells(r, b1, 1)), C(randCells(r, b2, 0)), pick(r, [C(randCells(r, b1, 1)), C(randCells(r, b2, 0))])];
    for (let guard = 0; guard < 20 && new Set([ans, ...others].map(k)).size < 4; guard++) others[ri(r, 0, 2)] = pick(r, [C(randCells(r, b1, 1)), C(randCells(r, b2, 0))]);
    const opts = [ans, ...others]; const order = shuf(r, [0, 1, 2, 3]);
    return { type: 'fig', stem: 'Which figure belongs in neither group?', fig: { kind: 'groups', g1, g2 }, optFigs: order.map(i => opts[i]), opts: order.map((_, i) => 'ABCD'[i]), ans: order.indexOf(0),
      exp: `Group 1 figures have ${b1} black cells and one crossed cell. Group 2 figures have ${b2} black cells and no crossed cell. Check both features: the answer fails at least one rule of each group.` };
  }
  function genH(r) {
    const t = r();
    if (t < 0.22) return cellSeries(r);
    if (t < 0.44) return cellAnalogy(r);
    if (t < 0.60) return cellOdd(r);
    if (t < 0.80) return cellGroups(r);
    return series(r, pick(r, [['rot', 'corner', 'dots'], ['sides', 'corner', 'fill'], ['rot', 'corner', 'fill']]));
  }

  // ---------- SVG ----------
  function svgPanel(p, size = 90) {
    let s = `<svg viewBox="0 0 90 90" width="${size}" height="${size}" class="fig" aria-hidden="true"><rect x="1.5" y="1.5" width="87" height="87" rx="6" class="fb"/>`;
    if (!p) return s + `<text x="45" y="56" text-anchor="middle" class="fq">?</text></svg>`;
    if (p.cells) {
      for (let i = 0; i < 9; i++) { const x = 12 + (i % 3) * 22, y = 12 + Math.floor(i / 3) * 22, v = p.cells[i];
        s += `<rect x="${x}" y="${y}" width="22" height="22" class="fs${v === 1 ? ' fk' : ''}" stroke-width="1.5"/>`;
        if (v === 2) s += `<line x1="${x + 4}" y1="${y + 4}" x2="${x + 18}" y2="${y + 18}" class="fs" stroke-width="1.5"/><line x1="${x + 18}" y1="${y + 4}" x2="${x + 4}" y2="${y + 18}" class="fs" stroke-width="1.5"/>`; }
      return s + '</svg>';
    }
    if (p.glyph) {
      const tr = `translate(45 45) rotate(${p.g})${p.m ? ' scale(-1 1)' : ''}`;
      return s + `<g transform="${tr}"><line x1="0" y1="-24" x2="0" y2="24" class="fs"/><path d="M0 -24 L18 -15 L0 -6 Z" class="fk"/><line x1="-9" y1="24" x2="3" y2="24" class="fs"/><circle cx="6" cy="14" r="3" class="fk"/></g></svg>`;
    }
    const cx = 45, cy = 42, R = 24;
    const fillCls = ['fn', 'fg', 'fk'][p.f || 0];
    if (p.n === 0) s += `<circle cx="${cx}" cy="${cy}" r="${R}" class="fs ${fillCls}"/>`;
    else { const pts = []; for (let i = 0; i < p.n; i++) { const th = -Math.PI / 2 + i * 2 * Math.PI / p.n; pts.push((cx + R * Math.cos(th)).toFixed(1) + ',' + (cy + R * Math.sin(th)).toFixed(1)); } s += `<polygon points="${pts.join(' ')}" class="fs ${fillCls}"/>`; }
    if (p.a !== null && p.a !== undefined) {
      const th = p.a * Math.PI / 180, L = 17; const x = cx + L * Math.sin(th), y = cy - L * Math.cos(th);
      const hx = (dx, dy) => (x + dx * Math.cos(th) - dy * Math.sin(th)).toFixed(1) + ',' + (y + dx * Math.sin(th) + dy * Math.cos(th)).toFixed(1);
      s += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="fs" stroke-width="3"/><polygon points="${hx(0, -4)} ${hx(-5, 5)} ${hx(5, 5)}" class="fk"/>`;
    }
    if (p.c !== null && p.c !== undefined) { const pos = [[6, 6], [77, 6], [77, 77], [6, 77]][p.c]; s += `<rect x="${pos[0]}" y="${pos[1]}" width="7" height="7" class="fk"/>`; }
    if (p.d) { const sp = 9, x0 = 45 - (p.d - 1) * sp / 2; for (let i = 0; i < p.d; i++) s += `<circle cx="${(x0 + i * sp).toFixed(1)}" cy="80" r="3" class="fk"/>`; }
    return s + '</svg>';
  }
  function figHTML(fig) {
    if (!fig) return '';
    if (fig.kind === 'series') return `<div class="frow">${fig.panels.map(p => svgPanel(p, 72)).join('')}${svgPanel(null, 72)}</div>`;
    if (fig.kind === 'analogy') return `<div class="frow">${svgPanel(fig.panels[0], 72)}<span class="fsep">is to</span>${svgPanel(fig.panels[1], 72)}<span class="fsep">as</span>${svgPanel(fig.panels[2], 72)}<span class="fsep">is to</span>${svgPanel(null, 72)}</div>`;
    if (fig.kind === 'grid') return `<div class="fgrid">${fig.cells.map(c => svgPanel(c, 64)).join('')}</div>`;
    if (fig.kind === 'groups') return `<div class="fgroups"><div><b>Group 1</b><div class="fg4">${fig.g1.map(c => svgPanel(c, 60)).join('')}</div></div><div><b>Group 2</b><div class="fg4">${fig.g2.map(c => svgPanel(c, 60)).join('')}</div></div></div>`;
    return '';
  }

  const KINDS = { N: genN, S: genS, A: genA, H: genH };
  function item(kind, seed, i) {
    const r = mulberry32(seed * 7919 + i * 104729 + 13);
    const it = KINDS[kind](r);
    it.id = `G:${kind}:${seed}:${i}`; it.gen = kind; it.section = kind === 'A' || kind === 'H' ? 'abstract' : 'numerical';
    return it;
  }
  function batch(kind, count, seed) { const out = []; for (let i = 0; i < count; i++) out.push(item(kind, seed, i)); return out; }
  return { item, batch, svgPanel, figHTML, mulberry32 };
})();
if (typeof module !== 'undefined') module.exports = GEN;
