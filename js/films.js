/* ============================================================
   Strategy "films" — every strategy explained as a short
   animated chart: candles appear one by one, the tools draw
   themselves, the BUY happens, then the trade plays out.
   One short sentence per step. Tap "losing case" to see that
   a good setup can still lose (small, planned loss).
   ============================================================ */
const Films = (() => {
  // ---------- tiny indicator kit ----------
  const ema = (a, n) => { const k = 2 / (n + 1), o = [a[0]]; for (let i = 1; i < a.length; i++) o[i] = a[i] * k + o[i - 1] * (1 - k); return o; };
  const sma = (a, n) => a.map((_, i) => { const s = a.slice(Math.max(0, i - n + 1), i + 1); return s.reduce((x, y) => x + y, 0) / s.length; });
  const rsi = (a, n = 14) => { const o = a.map(() => 50); let g = 0, l = 0; for (let i = 1; i < a.length; i++) { const d = a[i] - a[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0); if (i <= n) { g += up / n; l += dn / n; } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; } if (i >= n) o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } return o; };
  const hh = (a, i, n) => Math.max(...a.slice(Math.max(0, i - n + 1), i + 1));
  const ll = (a, i, n) => Math.min(...a.slice(Math.max(0, i - n + 1), i + 1));
  const atrOf = (C) => { const tr = C.map((c, i) => i ? Math.max(c.h - c.l, Math.abs(c.h - C[i - 1].c), Math.abs(c.l - C[i - 1].c)) : c.h - c.l); const o = [tr[0]]; for (let i = 1; i < tr.length; i++) o[i] = (o[i - 1] * 13 + tr[i]) / 14; return o; };
  const bands = (a, n = 20, m = 2) => { const mid = sma(a, n); return { mid, up: a.map((_, i) => { const s = a.slice(Math.max(0, i - n + 1), i + 1), mu = mid[i]; return mu + m * Math.sqrt(s.reduce((x, y) => x + (y - mu) ** 2, 0) / s.length); }), lo: a.map((_, i) => { const s = a.slice(Math.max(0, i - n + 1), i + 1), mu = mid[i]; return mu - m * Math.sqrt(s.reduce((x, y) => x + (y - mu) ** 2, 0) / s.length); }) }; };
  const stoch = (C) => { const H = C.map(c => c.h), L = C.map(c => c.l); const raw = C.map((c, i) => { const a = hh(H, i, 14), b = ll(L, i, 14); return a === b ? 50 : ((c.c - b) / (a - b)) * 100; }); const k = sma(raw, 3); return { k, d: sma(k, 3) }; };
  const macd = a => { const m = ema(a, 12).map((v, i) => v - ema(a, 26)[i]); const s = ema(m, 9); return { m, s, h: m.map((v, i) => v - s[i]) }; };
  const supertrend = (C, n = 10, mult = 3) => { const at = atrOf(C), line = [], dir = []; let ub = 0, lb = 0; C.forEach((c, i) => { const mid = (c.h + c.l) / 2, u = mid + mult * at[i], l = mid - mult * at[i]; ub = i && (u < ub || C[i - 1].c > ub) ? u : i ? ub : u; lb = i && (l > lb || C[i - 1].c < lb) ? l : i ? lb : l; const d = !i ? -1 : dir[i - 1] === -1 ? (c.c > ub ? 1 : -1) : (c.c < lb ? -1 : 1); dir.push(d); line.push(d === 1 ? lb : ub); }); return { line, dir }; };
  const ichimoku = C => { const H = C.map(c => c.h), L = C.map(c => c.l); const t = C.map((_, i) => (hh(H, i, 9) + ll(L, i, 9)) / 2), k = C.map((_, i) => (hh(H, i, 26) + ll(L, i, 26)) / 2); const a = C.map((_, i) => i >= 26 ? (t[i - 26] + k[i - 26]) / 2 : null), b = C.map((_, i) => i >= 26 ? (hh(H, i - 26, 52) + ll(L, i - 26, 52)) / 2 : null); return { t, k, a, b }; };

  // ---------- price path builder ----------
  function build(seed, start, segs, over = {}) {
    const rng = mulberry32(seed), g = () => (rng() + rng() + rng() - 1.5) / 0.75;
    const c = [start];
    for (const [n, target, noise = 0.25, osc] of segs) {
      const c0 = c[c.length - 1];
      for (let k = 1; k <= n; k++) c.push(c0 + (target - c0) * (k / n) + (k < n ? noise * g() : 0) + (osc ? osc[0] * Math.sin((2 * Math.PI * k) / osc[1]) : 0));
    }
    const C = c.map((v, i) => { const o = i ? c[i - 1] : v; return { o, c: v, h: Math.max(o, v) + (0.04 + rng() * 0.22), l: Math.min(o, v) - (0.04 + rng() * 0.22) }; });
    for (const [i, x] of Object.entries(over)) { const j = +i < 0 ? C.length + +i : +i; Object.assign(C[j], x); if (x.o != null && j) C[j - 1].c = x.o; }
    return C;
  }
  const lastIdx = C => C.length - 1;
  const argmin = (C, a, b, f = c => c.l) => { let k = a; for (let i = a; i <= b; i++) if (f(C[i]) < f(C[k])) k = i; return k; };
  const argmax = (C, a, b, f = c => c.h) => { let k = a; for (let i = a; i <= b; i++) if (f(C[i]) > f(C[k])) k = i; return k; };
  const firstIdx = (a, b, test) => { for (let i = a; i <= b; i++) if (test(i)) return i; return -1; };

  // ---------- the 14 films ----------
  // each returns { C (candles up to entry), W (first visible), e (entry idx), sl, tp, steps:[{to, say, show:[el]}] }
  const G = 'var(--green)', R = 'var(--red)', A = 'var(--accent)', O = 'var(--orange)', P = 'var(--purple)', Y = 'var(--yellow)', T = 'var(--teal)';
  const F = {
    ema_cross() {
      const C = build(11, 92, [[100, 104, 0.22], [12, 100.6, 0.15], [12, 104, 0.15]]), c = C.map(x => x.c);
      const e9 = ema(c, 9), e21 = ema(c, 21), e50 = ema(c, 50);
      const e = firstIdx(105, lastIdx(C), i => e9[i - 1] <= e21[i - 1] && e9[i] > e21[i]);
      const dip = argmin(C, 100, e, x => x.c);
      return { C, W: 40, e, steps: [
        { to: 92, say: 'Price keeps climbing: an uptrend', show: [{ t: 'line', s: e50, col: P, w: 2.5, label: 'Big trend' }] },
        { to: 92, say: 'Add a fast line and a slow line', show: [{ t: 'line', s: e9, col: A, label: 'Fast 9' }, { t: 'line', s: e21, col: O, label: 'Slow 21' }] },
        { to: dip + 2, say: 'A dip: the fast line drops under the slow one' },
        { to: e, say: 'Fast crosses back ABOVE slow → BUY', show: [{ t: 'dot', i: e, y: e9[e], col: G }, { t: 'entry' }] },
        { to: e, say: 'Stop under the dip · Target = 2× the risk', show: [{ t: 'trade' }] },
      ] };
    },
    rsi_reversion() {
      const C = build(21, 100, [[75, 100, 0.18, [1.4, 18]], [6, 96.2, 0.12], [8, 97.6, 0.15]]), c = C.map(x => x.c), r = rsi(c);
      const low = argmin(C, 75, 82, x => x.c), e = firstIdx(low, lastIdx(C), i => r[i - 1] < 30 && r[i] >= 30);
      const top = Math.max(...C.slice(30, 75).map(x => x.h)), bot = Math.min(...C.slice(30, 75).map(x => x.l));
      return { C, W: 30, e, sub: true, tp: (top + bot) / 2, sl: Math.min(...C.slice(low - 3, e + 1).map(x => x.l)) - 0.6, steps: [
        { to: 74, say: 'Price moves sideways in a box', show: [{ t: 'zone', y1: bot, y2: top, col: T, label: 'Range', from: 30 }] },
        { to: 74, say: 'RSI meter: under 30 = stretched too far down', show: [{ t: 'sub', s: [{ s: r, col: P }], lv: [30, 70], rng: [0, 100] }] },
        { to: low, say: 'A sharp drop pushes RSI under 30', show: [{ t: 'subdot', i: low, y: r[low], col: R }] },
        { to: e, say: 'RSI climbs back over 30 → BUY', show: [{ t: 'subdot', i: e, y: r[e], col: G }, { t: 'entry' }] },
        { to: e, say: 'Target: the middle of the box', show: [{ t: 'trade' }] },
      ] };
    },
    macd_momentum() {
      const C = build(31, 94, [[60, 101, 0.22], [14, 98.6, 0.15], [12, 101.5, 0.15]]), c = C.map(x => x.c), M = macd(c);
      const e = firstIdx(76, lastIdx(C), i => M.m[i - 1] <= M.s[i - 1] && M.m[i] > M.s[i]);
      const dip = argmin(C, 60, e, x => x.c);
      return { C, W: 35, e, sub: true, steps: [
        { to: 58, say: 'Price climbs: an uptrend' },
        { to: 58, say: 'MACD = the speed of the move', show: [{ t: 'sub', s: [{ s: M.m, col: A }, { s: M.s, col: O }], hist: M.h, zero: true }] },
        { to: dip + 1, say: 'The move slows: MACD dips under its orange line' },
        { to: e, say: 'MACD crosses back above → speed is back → BUY', show: [{ t: 'subdot', i: e, y: M.m[e], col: G }, { t: 'entry' }] },
        { to: e, say: 'Stop under the dip · Target = 2× the risk', show: [{ t: 'trade' }] },
      ] };
    },
    bb_bounce() {
      const C = build(41, 100, [[75, 100, 0.15, [0.9, 16]], [3, 98.6, 0.05], [1, 99, 0]]), e = lastIdx(C);
      let c, B;
      for (let pass = 0; pass < 4; pass++) { // force: candle e-1 closes outside the lower band, candle e closes back inside
        c = C.map(x => x.c); B = bands(c);
        const p = C[e - 1], lo1 = B.lo[e - 1] - 0.35; p.c = lo1; p.l = Math.min(p.l, lo1 - 0.12); p.h = Math.max(p.o, p.c) + 0.08;
        const q = C[e]; q.o = lo1; q.c = B.lo[e] + 0.45; q.l = lo1 - 0.1; q.h = q.c + 0.08;
      }
      c = C.map(x => x.c); B = bands(c);
      return { C, W: 30, e, tp: B.mid[e], steps: [
        { to: 74, say: 'Two bands wrap around the price', show: [{ t: 'line', s: B.up, col: P, label: 'Upper' }, { t: 'line', s: B.mid, col: P, dash: 1, label: 'Middle' }, { t: 'line', s: B.lo, col: P, label: 'Lower' }] },
        { to: 74, say: 'Sideways: price bounces between them' },
        { to: e - 1, say: 'Price pokes OUTSIDE the lower band', show: [{ t: 'ring', i: e - 1, col: R }] },
        { to: e, say: 'Closes back inside → BUY', show: [{ t: 'ring', i: e, col: G }, { t: 'entry' }] },
        { to: e, say: 'Target: the middle band', show: [{ t: 'trade' }] },
      ] };
    },
    breakout() {
      const C = build(51, 96, [[30, 100, 0.2], [36, 100, 0.12, [0.8, 9]], [3, 102.2, 0.08]]), H = C.map(x => x.h);
      const don = C.map((_, i) => (i ? Math.max(...H.slice(Math.max(0, i - 20), i)) : H[0]));
      const e = firstIdx(66, lastIdx(C), i => C[i].c > don[i]);
      const top = Math.max(...H.slice(36, 66)), bot = Math.min(...C.slice(36, 66).map(x => x.l));
      return { C, W: 25, e, steps: [
        { to: 65, say: 'Price is stuck in a tight box', show: [{ t: 'zone', y1: bot, y2: top, col: T, label: 'Box', from: 36 }] },
        { to: 65, say: 'Top line = highest price of the last 20 candles', show: [{ t: 'line', s: don, col: O, label: '20-high' }] },
        { to: e, say: 'A candle CLOSES above the box → BUY', show: [{ t: 'ring', i: e, col: G }, { t: 'entry' }] },
        { to: e, say: 'Stop back inside the box · Target 2× risk', show: [{ t: 'trade' }] },
      ] };
    },
    sr_pa() {
      const C = build(61, 106, [[25, 100.1, 0.25], [12, 103.5, 0.25], [12, 100.2, 0.2], [10, 103, 0.25], [10, 100.6, 0.15], [1, 100.9, 0]], { '-1': { o: 100.5, c: 101.0, h: 101.1, l: 99.3 } });
      const e = lastIdx(C), t1 = argmin(C, 18, 28), t2 = argmin(C, 42, 52);
      return { C, W: 10, e, sl: 99.3 - 0.25, steps: [
        { to: t2 + 3, say: 'Price bounced off this level twice', show: [{ t: 'zone', y1: 99.8, y2: 100.4, col: G, label: 'Support (floor)', from: 10 }, { t: 'dot', i: t1, y: C[t1].l, col: G }, { t: 'dot', i: t2, y: C[t2].l, col: G }] },
        { to: e - 1, say: 'Now it comes back down to the floor' },
        { to: e, say: 'Long lower wick = buyers pushed back → BUY', show: [{ t: 'ring', i: e, col: G, label: 'Hammer' }, { t: 'entry' }] },
        { to: e, say: 'Stop just under the wick · Target 2× risk', show: [{ t: 'trade' }] },
      ] };
    },
    trend_pullback() {
      const C = build(71, 98, [[70, 108, 0.22], [9, 105.4, 0.12], [5, 106.6, 0.1]]), c = C.map(x => x.c), e21 = ema(c, 21), e50 = ema(c, 50);
      const touch = firstIdx(71, lastIdx(C), i => C[i].l <= e21[i]);
      const e = firstIdx(Math.max(touch, 72) + 1, lastIdx(C), i => C[i].c > C[i].o && C[i].c > C[i - 1].h);
      return { C, W: 30, e, steps: [
        { to: 70, say: 'A strong uptrend', show: [{ t: 'line', s: e21, col: A, w: 2.5, label: 'EMA 21' }, { t: 'line', s: e50, col: P, label: 'EMA 50' }] },
        { to: 70, say: "Don't chase! Wait for a dip" },
        { to: touch, say: 'Price dips back to the line', show: [{ t: 'ring', i: touch, col: Y }] },
        { to: e, say: 'A green candle bounces up → BUY', show: [{ t: 'ring', i: e, col: G }, { t: 'entry' }] },
        { to: e, say: 'Stop under the dip · Target 2× risk', show: [{ t: 'trade' }] },
      ] };
    },
    stoch_trend() {
      const C = build(81, 98, [[65, 108, 0.22], [9, 105.6, 0.12], [8, 107.5, 0.12]]), c = C.map(x => x.c), S = stoch(C), e50 = ema(c, 50);
      const e = firstIdx(68, lastIdx(C), i => S.k[i - 1] <= S.d[i - 1] && S.k[i] > S.d[i] && Math.min(...S.k.slice(i - 5, i)) < 25);
      const low = argmin(C, 65, e, x => x.c);
      return { C, W: 30, e, sub: true, steps: [
        { to: 64, say: 'Uptrend: price above the trend line', show: [{ t: 'line', s: e50, col: P, label: 'EMA 50' }] },
        { to: 64, say: 'Stochastic: is price near the top or bottom of its recent range?', show: [{ t: 'sub', s: [{ s: S.k, col: A }, { s: S.d, col: O }], lv: [20, 80], rng: [0, 100] }] },
        { to: low, say: 'The dip pushes it under 20 (cheap)' },
        { to: e, say: 'Blue crosses above orange → BUY', show: [{ t: 'subdot', i: e, y: S.k[e], col: G }, { t: 'entry' }] },
        { to: e, say: 'Stop under the dip · Target 2× risk', show: [{ t: 'trade' }] },
      ] };
    },
    ichimoku() {
      const C = build(91, 104, [[80, 96, 0.25], [30, 103.5, 0.25], [10, 101.8, 0.15], [10, 104.5, 0.15]]), I = ichimoku(C);
      const top = i => Math.max(I.a[i] ?? -1e9, I.b[i] ?? -1e9);
      let e = firstIdx(118, lastIdx(C), i => I.t[i - 1] <= I.k[i - 1] && I.t[i] > I.k[i] && C[i].c > top(i));
      if (e < 0) e = firstIdx(121, lastIdx(C), i => C[i].c > top(i) && I.t[i] > I.k[i] && C[i].c > C[i - 1].h);
      return { C, W: 70, e, steps: [
        { to: 105, say: 'The cloud shows the trend zone', show: [{ t: 'cloud', a: I.a, b: I.b }] },
        { to: 112, say: 'Price climbs ABOVE the cloud = uptrend' },
        { to: 120, say: 'Fast line & slow line', show: [{ t: 'line', s: I.t, col: A, label: 'Tenkan' }, { t: 'line', s: I.k, col: R, label: 'Kijun' }] },
        { to: e, say: 'Fast crosses above slow, above the cloud → BUY', show: [{ t: 'dot', i: e, y: I.t[e], col: G }, { t: 'entry' }] },
        { to: e, say: 'Stop below the dip · Target 2× risk', show: [{ t: 'trade' }] },
      ] };
    },
    supertrend() {
      const C = build(101, 104, [[55, 95, 0.25], [8, 95.6, 0.2], [10, 99.5, 0.2]]), S = supertrend(C);
      const e = firstIdx(56, lastIdx(C), i => S.dir[i - 1] === -1 && S.dir[i] === 1);
      return { C, W: 20, e, sl: S.line[e] - 0.1, steps: [
        { to: 54, say: 'The Supertrend line follows price', show: [{ t: 'st', s: S }] },
        { to: 54, say: 'Red line ABOVE price = downtrend. Stay out.' },
        { to: e, say: 'Price closes through it → line turns green → BUY', show: [{ t: 'ring', i: e, col: G }, { t: 'entry' }] },
        { to: e, say: 'Stop at the green line · Target 2× risk', show: [{ t: 'trade' }] },
      ] };
    },
    fib_pullback() {
      const C = build(111, 101, [[30, 100, 0.2], [12, 108, 0.18], [9, 104.4, 0.15], [1, 105.1, 0]], { '-1': { o: 104.3, c: 105.2, h: 105.3, l: 104.0 } });
      const a = argmin(C, 25, 31), b = argmax(C, 38, 46), lo = C[a].l, hi = C[b].h, lvl = f => hi - (hi - lo) * f;
      const e = lastIdx(C);
      return { C, W: 15, e, sl: lvl(0.786), steps: [
        { to: b, say: 'A strong move up: from A to B', show: [{ t: 'seg', pts: [[a, lo], [b, hi]], col: A, labels: ['A', 'B'] }] },
        { to: b + 1, say: 'Fibonacci levels measure the pullback', show: [{ t: 'h', y: lvl(0.382), col: Y, label: '38.2%', from: a }, { t: 'h', y: lvl(0.5), col: Y, label: '50%', from: a }, { t: 'h', y: lvl(0.618), col: Y, label: '61.8%', from: a }, { t: 'zone', y1: lvl(0.618), y2: lvl(0.382), col: Y, label: 'Golden zone', from: b }] },
        { to: e - 1, say: 'Price pulls back INTO the golden zone' },
        { to: e, say: 'A green candle in the zone → BUY', show: [{ t: 'ring', i: e, col: G }, { t: 'entry' }] },
        { to: e, say: 'Stop under the zone · Target 2× risk', show: [{ t: 'trade' }] },
      ] };
    },
    rsi_div() {
      const C = build(121, 104, [[30, 105, 0.25], [8, 99, 0.12], [8, 102.2, 0.18], [16, 98.7, 0.1], [3, 99.6, 0.08]]), c = C.map(x => x.c), r = rsi(c);
      const l1 = argmin(C, 34, 40), l2 = argmin(C, 50, 62);
      const e = firstIdx(l2 + 1, lastIdx(C), i => C[i].c > C[i].o && C[i].c > C[i - 1].h && r[i] > r[i - 1]);
      return { C, W: 18, e, sub: true, steps: [
        { to: l1 + 1, say: 'Big drop: price low #1, RSI low #1', show: [{ t: 'sub', s: [{ s: r, col: P }], lv: [30, 70], rng: [0, 100] }, { t: 'dot', i: l1, y: C[l1].l, col: R }, { t: 'subdot', i: l1, y: r[l1], col: R }] },
        { to: l2 + 1, say: 'Price makes a LOWER low…', show: [{ t: 'seg', pts: [[l1, C[l1].l], [l2, C[l2].l]], col: R }, { t: 'dot', i: l2, y: C[l2].l, col: R }] },
        { to: l2 + 1, say: '…but RSI makes a HIGHER low. Sellers are tired!', show: [{ t: 'subseg', pts: [[l1, r[l1]], [l2, r[l2]]], col: G }, { t: 'subdot', i: l2, y: r[l2], col: G }] },
        { to: e, say: 'Price turns up → BUY', show: [{ t: 'ring', i: e, col: G }, { t: 'entry' }] },
        { to: e, say: 'Stop under the low · Target 2× risk', show: [{ t: 'trade' }] },
      ] };
    },
    structure() {
      const pts = [[0, 108], [8, 104.2], [14, 106.2], [22, 102.4], [28, 104.4], [36, 101.2], [44, 105.3], [50, 103.4], [56, 106.2]];
      const segs = pts.slice(1).map((p, k) => [p[0] - pts[k][0], p[1], 0.12]);
      const C = build(131, 108, segs), lh = 28, hl = 50, chH = 104.4, bosH = Math.max(...C.slice(40, 46).map(x => x.h));
      const ch = firstIdx(37, 44, i => C[i].c > chH), e = firstIdx(hl + 1, lastIdx(C), i => C[i].c > bosH);
      const lab = (i, t, up) => ({ t: 'dot', i, y: up ? C[i].h : C[i].l, col: up ? R : R, label: t, up });
      return { C, W: 0, e, sl: C[hl].l - 0.25, steps: [
        { to: 36, say: 'Lower highs + lower lows = downtrend', show: [lab(8, 'LL'), lab(14, 'LH', 1), lab(22, 'LL'), lab(28, 'LH', 1), lab(36, 'LL')] },
        { to: ch, say: 'Price breaks the last high → CHoCH: trend may flip!', show: [{ t: 'h', y: chH, col: O, label: 'CHoCH', from: lh, to: ch }] },
        { to: hl + 1, say: 'Pullback makes a HIGHER low', show: [{ t: 'dot', i: hl, y: C[hl].l, col: G, label: 'HL' }] },
        { to: e, say: 'Breaks the new high → BOS confirms → BUY', show: [{ t: 'h', y: bosH, col: G, label: 'BOS', from: 44, to: e }, { t: 'entry' }] },
        { to: e, say: 'Stop under the higher low · Target 2× risk', show: [{ t: 'trade' }] },
      ] };
    },
    smart() {
      const C = build(141, 98, [[70, 108, 0.22], [9, 105.4, 0.12], [5, 106.8, 0.1]]), c = C.map(x => x.c), e21 = ema(c, 21);
      const touch = firstIdx(71, lastIdx(C), i => C[i].l <= e21[i]);
      const e = firstIdx(Math.max(touch, 72) + 1, lastIdx(C), i => C[i].c > C[i].o && C[i].c > C[i - 1].h);
      const items = ['Trend: up', 'Pullback strategy: BUY', 'Momentum: turning up', 'H1 & H4 trend: up', 'Room to target: yes', 'Final check: 84% · grade A'];
      const ck = n => ({ t: 'checks', id: 'ck', items, n });
      return { C, W: 30, e, steps: [
        { to: 70, say: 'The bot reads the chart every candle', show: [{ t: 'line', s: e21, col: A, label: 'EMA 21' }, ck(1)] },
        { to: touch, say: 'Each strategy votes', show: [ck(3)] },
        { to: e, say: 'Bigger timeframes and risk are checked', show: [ck(5)] },
        { to: e, say: 'Enough agree + final check passes → BUY', show: [ck(6), { t: 'entry' }] },
        { to: e, say: 'It sizes the trade: 1% risk, 2× target', show: [{ t: 'trade' }] },
      ] };
    },
  };

  // ---------- trade outcome tail ----------
  function prepare(id) {
    const f = F[id](); let { C, e } = f;
    if (e == null || e < 0) e = lastIdx(C);
    C = C.slice(0, e + 1);
    const at = atrOf(C)[e], entry = C[e].c;
    let sl = f.sl ?? Math.min(...C.slice(Math.max(0, e - 5), e + 1).map(x => x.l)) - 0.25 * at;
    if (sl >= entry - 0.3 * at) sl = entry - at;
    const risk = entry - sl, tp = f.tp && f.tp > entry + 0.5 * risk ? f.tp : entry + 2 * risk;
    const tail = win => {
      const rng = mulberry32(e * 7 + (win ? 1 : 2)), out = []; let p = entry;
      const path = win ? [entry - risk * 0.25, entry + risk * 0.1, entry - risk * 0.1, ...Array.from({ length: 9 }, (_, k) => entry + (tp - entry) * ((k + 1) / 8))] : [entry + risk * 0.35, entry + risk * 0.6, entry + risk * 0.3, entry - risk * 0.1, entry + risk * 0.05, entry - risk * 0.5, sl - risk * 0.05];
      for (const tgt of path) {
        const o = p, c = tgt + (rng() - 0.5) * risk * 0.15;
        const cand = { o, c, h: Math.max(o, c) + rng() * risk * 0.12, l: Math.min(o, c) - rng() * risk * 0.12 };
        if (win) cand.l = Math.max(cand.l, sl + risk * 0.3);
        out.push(cand); p = c;
        if (win ? cand.h >= tp : cand.l <= sl) { if (win) cand.h = Math.max(cand.h, tp + risk * 0.02); break; }
      }
      return out;
    };
    const rr = (tp - entry) / risk;
    return { ...f, C, e, entry, sl, tp, rr, win: C.concat(tail(true)), loss: C.concat(tail(false)) };
  }

  // ---------- renderer ----------
  function render(film, all, st) {
    const W = 640, mainH = film.sub ? 200 : 250, subTop = mainH + 22, subH = 68, H = film.sub ? subTop + subH + 6 : mainH + 10, padL = 8, padR = 74;
    const n = all.length - film.W, cw = (W - padL - padR) / n, x = i => padL + (i - film.W + 0.5) * cw;
    const vis = all.slice(film.W);
    let lo = Math.min(...vis.map(c => c.l), film.sl), hi = Math.max(...vis.map(c => c.h), film.tp);
    const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
    const y = v => 10 + (1 - (v - lo) / (hi - lo)) * (mainH - 14);
    const rev = Math.min(st.rev, all.length - 1);
    const els = st.els, op = el => Math.min(1, (st.now - el._t) / 450);
    let s = `<svg viewBox="0 0 ${W} ${H}" class="film-svg"><defs><clipPath id="fc${st.uid}"><rect x="0" y="0" width="${W - padR + 4}" height="${mainH}"/></clipPath></defs>`;
    for (const v of [0.25, 0.5, 0.75]) s += `<line x1="0" x2="${W - padR}" y1="${10 + v * (mainH - 14)}" y2="${10 + v * (mainH - 14)}" stroke="var(--border)"/>`;
    const poly = (arr, yy, from = film.W) => { const p = []; for (let i = Math.max(from, film.W); i <= rev; i++) if (arr[i] != null && isFinite(arr[i])) p.push(`${x(i).toFixed(1)},${yy(arr[i]).toFixed(1)}`); return p.join(' '); };
    const lbl = (tx, ty, text, col, anchor = 'start') => `<text x="${tx}" y="${ty}" fill="${col}" font-size="11" font-weight="700" text-anchor="${anchor}" paint-order="stroke" stroke="var(--bg)" stroke-width="3">${text}</text>`;
    // background elements first
    let back = '', front = '', sub = '';
    for (const el of els) {
      const o = op(el);
      if (el.t === 'zone') back += `<g opacity="${o}"><rect x="${x(el.from ?? film.W) - cw / 2}" y="${y(el.y2)}" width="${W - padR - x(el.from ?? film.W) + cw / 2}" height="${Math.max(2, y(el.y1) - y(el.y2))}" fill="${el.col}" opacity=".13" rx="4"/>${lbl(x(el.from ?? film.W), y(el.y2) - 4, el.label || '', el.col)}</g>`;
      if (el.t === 'cloud') { let p = ''; for (let i = film.W; i < rev; i++) { if (el.a[i] == null || el.a[i + 1] == null) continue; const up = el.a[i] >= el.b[i]; p += `<path d="M${x(i)},${y(el.a[i])} L${x(i + 1)},${y(el.a[i + 1])} L${x(i + 1)},${y(el.b[i + 1])} L${x(i)},${y(el.b[i])}Z" fill="${up ? G : R}" opacity=".18"/>`; } back += `<g opacity="${o}">${p}${lbl(x(film.W) + 4, y(el.a[film.W + 10] ?? lo) - 6, 'Cloud', T)}</g>`; }
      if (el.t === 'trade') {
        const x0 = x(film.e), x1 = W - padR;
        back += `<g opacity="${o}"><rect x="${x0}" y="${y(film.tp)}" width="${x1 - x0}" height="${y(film.entry) - y(film.tp)}" fill="${G}" opacity=".14"/><rect x="${x0}" y="${y(film.entry)}" width="${x1 - x0}" height="${y(film.sl) - y(film.entry)}" fill="${R}" opacity=".14"/>
          <line x1="${x0}" x2="${x1}" y1="${y(film.tp)}" y2="${y(film.tp)}" stroke="${G}" stroke-width="1.5" stroke-dasharray="5 4"/><line x1="${x0}" x2="${x1}" y1="${y(film.sl)}" y2="${y(film.sl)}" stroke="${R}" stroke-width="1.5" stroke-dasharray="5 4"/><line x1="${x0}" x2="${x1}" y1="${y(film.entry)}" y2="${y(film.entry)}" stroke="${A}" stroke-width="1.5"/>
          ${lbl(x1 + 6, y(film.tp) + 4, `Target +${film.rr.toFixed(1)}R`, G)}${lbl(x1 + 6, y(film.entry) + 4, 'Entry', A)}${lbl(x1 + 6, y(film.sl) + 4, 'Stop −1R', R)}</g>`;
      }
    }
    // candles
    let cs = '';
    for (let i = film.W; i <= rev; i++) {
      const c = all[i], up = c.c >= c.o, col = up ? G : R, bw = Math.max(1.5, cw * 0.66);
      const fresh = i === rev && st.growing ? Math.min(1, st.grow) : 1;
      const cc = c.o + (c.c - c.o) * fresh;
      cs += `<line x1="${x(i)}" x2="${x(i)}" y1="${y(fresh < 1 ? Math.max(c.o, cc) + (c.h - Math.max(c.o, c.c)) * fresh : c.h)}" y2="${y(fresh < 1 ? Math.min(c.o, cc) - (Math.min(c.o, c.c) - c.l) * fresh : c.l)}" stroke="${col}" stroke-width="1.1"/><rect x="${x(i) - bw / 2}" y="${y(Math.max(c.o, cc))}" width="${bw}" height="${Math.max(1, Math.abs(y(c.o) - y(cc)))}" fill="${col}" rx="1"/>`;
    }
    for (const el of els) {
      const o = op(el);
      if (el.t === 'line') { const pl = poly(el.s, y); const li = rev; front += `<g opacity="${o}"><polyline points="${pl}" fill="none" stroke="${el.col}" stroke-width="${el.w || 1.8}" ${el.dash ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round"/>${el.label ? lbl(x(li) + 6, y(el.s[li]) + 4, el.label, el.col) : ''}</g>`; }
      if (el.t === 'st') { let p = ''; for (let i = film.W + 1; i <= rev; i++) if (el.s.dir[i] === el.s.dir[i - 1]) p += `<line x1="${x(i - 1)}" x2="${x(i)}" y1="${y(el.s.line[i - 1])}" y2="${y(el.s.line[i])}" stroke="${el.s.dir[i] === 1 ? G : R}" stroke-width="2.6" stroke-linecap="round"/>`; front += `<g opacity="${o}">${p}</g>`; }
      if (el.t === 'h') { const x0 = x(el.from ?? film.W), x1 = el.to != null ? x(el.to) : W - padR; front += `<g opacity="${o}"><line x1="${x0}" x2="${x1}" y1="${y(el.y)}" y2="${y(el.y)}" stroke="${el.col}" stroke-width="1.4" stroke-dasharray="4 4"/>${lbl(el.to != null ? x0 : x1 + 6, y(el.y) - (el.to != null ? 5 : -4), el.label, el.col)}</g>`; }
      if (el.t === 'seg') front += `<g opacity="${o}"><line x1="${x(el.pts[0][0])}" y1="${y(el.pts[0][1])}" x2="${x(el.pts[1][0])}" y2="${y(el.pts[1][1])}" stroke="${el.col}" stroke-width="2.4" stroke-linecap="round"/>${(el.labels || []).map((t, k) => lbl(x(el.pts[k][0]), y(el.pts[k][1]) + (k ? -8 : 16), t, el.col, 'middle')).join('')}</g>`;
      if (el.t === 'dot') front += `<g opacity="${o}"><circle cx="${x(el.i)}" cy="${y(el.y)}" r="5" fill="${el.col}"/><circle cx="${x(el.i)}" cy="${y(el.y)}" r="5" fill="none" stroke="${el.col}" stroke-width="2"><animate attributeName="r" values="5;13;5" dur="1.8s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0;1" dur="1.8s" repeatCount="indefinite"/></circle>${el.label ? lbl(x(el.i), y(el.y) + (el.up ? -11 : 19), el.label, el.col, 'middle') : ''}</g>`;
      if (el.t === 'ring') { const c = all[el.i]; front += `<g opacity="${o}"><rect x="${x(el.i) - cw * 1.1}" y="${y(c.h) - 5}" width="${cw * 2.2}" height="${y(c.l) - y(c.h) + 10}" rx="${cw}" fill="none" stroke="${el.col}" stroke-width="2"><animate attributeName="stroke-opacity" values="1;.3;1" dur="1.4s" repeatCount="indefinite"/></rect>${el.label ? lbl(x(el.i), y(c.l) + 20, el.label, el.col, 'middle') : ''}</g>`; }
      if (el.t === 'entry') { const c = all[film.e]; front += `<g opacity="${o}"><path d="M${x(film.e)} ${y(c.l) + 8} l7 12 h-14z" fill="${G}"/>${lbl(x(film.e), y(c.l) + 34, 'BUY', G, 'middle')}</g>`; }
      if (el.t === 'checks') { front += `<g opacity="${o}" transform="translate(14,16)"><rect width="196" height="${el.items.length * 19 + 14}" rx="12" fill="var(--card-solid)" stroke="var(--border-hi)" opacity=".95"/>${el.items.map((t, k) => `<g opacity="${k < el.n ? 1 : 0.25}"><circle cx="16" cy="${17 + k * 19}" r="6.5" fill="${k < el.n ? (k === 5 ? Y : G) : 'var(--card-hi)'}"/>${k < el.n ? `<path d="M12.8 ${17 + k * 19} l2.2 2.3 l4-4.4" stroke="#fff" stroke-width="1.8" fill="none"/>` : ''}<text x="30" y="${21 + k * 19}" font-size="11.5" font-weight="600" fill="var(--text)">${t}</text></g>`).join('')}</g>`; }
      // sub pane
      if (el.t === 'sub') {
        const [a, b] = el.rng || (() => { const v = [...el.s.flatMap(q => q.s.slice(film.W)), ...(el.hist || []).slice(film.W)]; const m = Math.max(...v.map(Math.abs)); return [-m, m]; })();
        el._sy = v => subTop + (1 - (v - a) / (b - a)) * subH;
        const sy = el._sy;
        let g = `<rect x="0" y="${subTop}" width="${W - padR}" height="${subH}" rx="8" fill="var(--card-hi)" opacity=".5"/>`;
        for (const lv of el.lv || []) g += `<line x1="0" x2="${W - padR}" y1="${sy(lv)}" y2="${sy(lv)}" stroke="var(--text3)" stroke-dasharray="3 4"/>${lbl(W - padR + 6, sy(lv) + 4, lv, 'var(--text3)')}`;
        if (el.zero) g += `<line x1="0" x2="${W - padR}" y1="${sy(0)}" y2="${sy(0)}" stroke="var(--text3)"/>`;
        if (el.hist) for (let i = film.W; i <= rev; i++) g += `<rect x="${x(i) - cw * 0.3}" y="${Math.min(sy(0), sy(el.hist[i]))}" width="${cw * 0.6}" height="${Math.abs(sy(el.hist[i]) - sy(0))}" fill="${el.hist[i] >= 0 ? G : R}" opacity=".45"/>`;
        for (const q of el.s) g += `<polyline points="${poly(q.s, sy)}" fill="none" stroke="${q.col}" stroke-width="1.7"/>`;
        sub += `<g opacity="${o}">${g}</g>`;
        st.sy = sy;
      }
    }
    for (const el of els) {
      const o = op(el), sy = st.sy; if (!sy) continue;
      if (el.t === 'subdot') sub += `<g opacity="${o}"><circle cx="${x(el.i)}" cy="${sy(el.y)}" r="4.5" fill="${el.col}"/><circle cx="${x(el.i)}" cy="${sy(el.y)}" r="4.5" fill="none" stroke="${el.col}" stroke-width="2"><animate attributeName="r" values="4;11;4" dur="1.8s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0;1" dur="1.8s" repeatCount="indefinite"/></circle></g>`;
      if (el.t === 'subseg') sub += `<line opacity="${o}" x1="${x(el.pts[0][0])}" y1="${sy(el.pts[0][1])}" x2="${x(el.pts[1][0])}" y2="${sy(el.pts[1][1])}" stroke="${el.col}" stroke-width="2.4" stroke-linecap="round"/>`;
    }
    s += `<g clip-path="url(#fc${st.uid})">${back}${cs}</g>${front}${sub}`;
    if (st.done) { const win = st.variant === 'win'; s += `<g class="film-badge"><rect x="${W / 2 - 120}" y="${mainH / 2 - 26}" width="240" height="52" rx="26" fill="${win ? G : R}"/><text x="${W / 2}" y="${mainH / 2 + 7}" fill="#fff" font-size="19" font-weight="800" text-anchor="middle">${win ? `Target hit  +${film.rr.toFixed(1)}R` : 'Stop hit  −1R'}</text></g>`; }
    return s + '</svg>';
  }

  const cache = {};
  const get = id => (cache[id] ??= prepare(id));
  let uid = 0;

  /** static final frame (for cards) */
  function still(id) {
    const f = get(id), els = []; f.steps.forEach(s => (s.show || []).forEach(el => { const i = els.findIndex(z => el.id && z.id === el.id); i >= 0 ? (els[i] = el) : els.push(el); }));
    els.forEach(e => (e._t = -1e9));
    return render(f, f.win, { rev: f.win.length - 1, els, now: 0, uid: 'still' + id, variant: 'win' });
  }

  /** interactive player. returns cleanup */
  function play(el, id) {
    const f = get(id), me = ++uid;
    let variant = 'win', all = f.win, k = 0, rev = f.W + 6, els = [], playing = true, raf, lastStep = performance.now(), lastCandle = 0, grow = 1, done = false, waitUntil = 0;
    const steps = [...f.steps, { to: 'end', say: '' }];
    el.innerHTML = `<div class="film"><div class="film-stage"></div><div class="film-cap"><span class="film-n"></span><span class="film-say"></span></div>
      <div class="film-bar">${steps.map((_, i) => `<i data-k="${i}"></i>`).join('')}</div>
      <div class="film-ctl"><button class="icon-btn" data-a="prev" title="Back">${ICONS('arrowLeft')}</button><button class="icon-btn big" data-a="pp" title="Play / pause">${ICONS('pause')}</button><button class="icon-btn" data-a="next" title="Next">${ICONS('arrowRight')}</button><button class="icon-btn" data-a="re" title="Replay">${ICONS('reset')}</button>
      <div class="seg film-var"><button data-v="win" class="on">${ICONS('check', 'style="width:13px;vertical-align:-2px"')} Winning case</button><button data-v="loss">${ICONS('x', 'style="width:13px;vertical-align:-2px"')} Losing case</button></div></div></div>`;
    const stage = el.querySelector('.film-stage'), say = el.querySelector('.film-say'), num = el.querySelector('.film-n');
    const target = () => (steps[k].to === 'end' ? all.length - 1 : steps[k].to);
    const applyUpTo = kk => { els = []; for (let j = 0; j <= kk; j++) (steps[j].show || []).forEach(z => { const e2 = { ...z, _t: j === kk ? performance.now() : -1e9 }; const i = els.findIndex(q => z.id && q.id === z.id); i >= 0 ? (els[i] = e2) : els.push(e2); }); };
    const setStep = (kk, jump) => {
      k = Math.max(0, Math.min(steps.length - 1, kk)); done = false;
      if (jump) rev = k === 0 ? f.W + 6 : Math.min(steps[k - 1].to === 'end' ? all.length - 1 : steps[k - 1].to, target());
      applyUpTo(k); waitUntil = 0;
      const last = k === steps.length - 1;
      say.textContent = last ? (variant === 'win' ? '…and the trade plays out' : '…but this time the market turns against it') : steps[k].say;
      num.textContent = last ? '▶' : k + 1;
      say.parentElement.classList.remove('in'); void say.offsetWidth; say.parentElement.classList.add('in');
      el.querySelectorAll('.film-bar i').forEach((b, j) => b.className = j < k ? 'done' : j === k ? 'on' : '');
    };
    const finish = () => {
      done = true;
      say.textContent = variant === 'win' ? `Target hit: you win ${f.rr.toFixed(1)}× what you risked` : 'Stop hit: a small, planned loss. Normal! No strategy wins every time.';
      el.querySelector('.film-bar i:last-child').className = 'done';
    };
    const loop = now => {
      if (!el.isConnected) return;
      if (playing && !done) {
        const tgt = target();
        if (rev < tgt) { const spd = k === steps.length - 1 ? 150 : 60; grow = Math.min(1, (now - lastCandle) / spd); if (now - lastCandle > spd) { rev++; lastCandle = now; grow = 0; } }
        else if (!waitUntil) waitUntil = now + (k === steps.length - 1 ? 0 : 2300);
        else if (now >= waitUntil) { if (k < steps.length - 1) setStep(k + 1); else finish(); }
      }
      stage.innerHTML = render(f, all, { rev, els, now, uid: me, variant, done, growing: rev === target() ? false : true, grow });
      raf = requestAnimationFrame(loop);
    };
    el.querySelector('[data-a=pp]').onclick = e => { playing = !playing; e.currentTarget.innerHTML = ICONS(playing ? 'pause' : 'play'); };
    el.querySelector('[data-a=next]').onclick = () => { if (k < steps.length - 1) { rev = target(); setStep(k + 1); } else { rev = all.length - 1; finish(); } };
    el.querySelector('[data-a=prev]').onclick = () => setStep(k - 1, true);
    el.querySelector('[data-a=re]').onclick = () => { rev = f.W + 6; setStep(0, true); playing = true; el.querySelector('[data-a=pp]').innerHTML = ICONS('pause'); };
    el.querySelectorAll('.film-var button').forEach(b => (b.onclick = () => {
      variant = b.dataset.v; all = variant === 'win' ? f.win : f.loss;
      el.querySelectorAll('.film-var button').forEach(x => x.classList.toggle('on', x === b));
      rev = Math.min(rev, f.e); setStep(steps.length - 1); playing = true; el.querySelector('[data-a=pp]').innerHTML = ICONS('pause');
    }));
    el.querySelectorAll('.film-bar i').forEach(b => (b.onclick = () => setStep(+b.dataset.k, true)));
    setStep(0, true); raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }

  return { play, still, get, ids: Object.keys(F) };
})();

// one short line per strategy (cards)
const STRAT_IDEA = {
  ema_cross: 'Fast line crosses slow line → ride the trend', rsi_reversion: 'Price fell too far → expect a bounce back to the middle', macd_momentum: 'The trend speeds up again → join it',
  bb_bounce: 'Price pokes outside the band → snaps back inside', breakout: 'Price escapes the box → a new move starts', sr_pa: 'At the floor, a strong candle shows buyers',
  trend_pullback: 'Uptrend + small dip → buy the dip', stoch_trend: 'Uptrend + "cheap" signal → buy', ichimoku: 'Above the cloud + lines cross → buy',
  supertrend: 'Line flips from red to green → buy', fib_pullback: 'Dip into the golden zone → buy', rsi_div: 'Lower low in price, higher low in RSI → sellers tired',
  structure: 'Downtrend breaks, then a new high → trend flipped', smart: 'Every strategy votes + final check → the bot trades',
};

// ---------------- Strategies page (visual) ----------------
Views.strategies = el => {
  const lvlCol = l => (l === 'Beginner' ? 'green' : l === 'Bot' ? 'purple' : l === 'Advanced' ? 'orange' : 'blue');
  const groups = [['Follow the trend', s => s.regime === 'trend' && s.id !== 'smart'], ['Buy low in a sideways market', s => s.regime === 'range'], ['Read price itself', s => s.regime === 'any' && s.id !== 'smart'], ['The bot', s => s.id === 'smart']];
  el.innerHTML = `<section class="stagger"><span class="chip">${ICONS('play', 'style="width:14px;height:14px"')} Watch, don't read</span><h1 class="hero-title mt16">Strategies, <span class="grad">animated.</span></h1><p class="lead">Tap any card. A short movie shows exactly where the strategy buys, where the stop and target go, and how it can win — or lose.</p></section>
    ${groups.map(([g, fn]) => `<h3 class="mt32 strat-group">${g}</h3><div class="grid g3 mt12 stagger">${STRATEGIES.filter(fn).map(s => `<button class="card hover strat-card2" data-s="${s.id}"><div class="sc-thumb">${Films.still(s.id)}<span class="sc-play">${ICONS('play')}</span></div><div class="row between mt12"><h3>${s.name}</h3><span class="tag ${lvlCol(s.level)}">${s.level}</span></div><p>${STRAT_IDEA[s.id] || s.summary}</p></button>`).join('')}</div>`).join('')}`;
  $$('[data-s]', el).forEach(c => (c.onclick = () => strategyModal(c.dataset.s)));
};

function strategyModal(id) {
  const s = STRAT[id], meta = MARKETS[App.mode][0];
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal film-modal"><div class="row between"><div class="row"><div class="ico">${ICONS(s.icon)}</div><div><h2 style="font-size:22px;letter-spacing:-.5px">${s.name}</h2><div class="tiny">${STRAT_IDEA[id] || s.style}</div></div></div><button class="icon-btn" id="x">${ICONS('x')}</button></div>
    <div id="film" class="mt16"></div>
    <div class="grid g3 mt16 sc-facts"><div><span>${ICONS(s.regime === 'range' ? 'swap' : s.regime === 'trend' ? 'arrowUp' : 'candles')}</span><b>${s.regime === 'trend' ? 'Trending markets' : s.regime === 'range' ? 'Sideways markets' : 'Any market'}</b></div><div><span class="g">${ICONS('check')}</span><b>${s.pros}</b></div><div><span class="r">${ICONS('warn')}</span><b>${s.cons}</b></div></div>
    <details class="mt16 sc-more"><summary>${ICONS('list', 'style="width:15px;vertical-align:-3px"')} Exact bot rules & test results</summary><ol class="rules mt12">${s.rules.map(r => `<li>${r}</li>`).join('')}</ol><div class="tiny mt8">Shown as a SELL? The rules are mirrored: everything upside down.</div><div class="chart-wrap mt12" style="height:${s.sub ? 340 : 280}px" id="sc"></div><div id="sbt" class="mt12"></div></details>
    <div class="row mt16" style="justify-content:flex-end"><button class="btn" id="bt">${ICONS('flask')} Backtest</button><button class="btn primary" id="use">${ICONS('bot')} Use in my bot</button></div></div>`;
  document.body.appendChild(bg);
  const stop = Films.play($('#film', bg), id);
  let ch = null;
  $('details', bg).addEventListener('toggle', e => {
    if (!e.target.open || ch) return;
    const { candles } = generateCandles(meta, 1500, 4242);
    ch = new CandleChart($('#sc', bg), { overlays: s.overlays, sub: s.sub, count: 160, static: true }); ch.setData(candles, meta);
    const real = backtest(candles, meta, id, { real: true });
    ch.markers = real.trades.map(t => ({ t: candles[t.entryI].t, side: t.side, label: t.win ? '✓' : '✗' })); ch.draw();
    $('#sbt', bg).innerHTML = `<div class="calc-out"><div><span class="tiny">Trades</span><b>${real.n}</b></div><div><span class="tiny">Win rate</span><b>${real.winRate.toFixed(0)}%</b></div><div><span class="tiny">Result (real-like)</span><b class="${real.net >= 0 ? 'up' : 'down'}">${fmtPct(real.netPct)}</b></div></div><p class="tiny mt8">1,500 simulated candles · 1% risk · ✓/✗ = winning/losing entries. Past results ≠ future results.</p>`;
  });
  const close = () => { stop(); ch && ch.destroy(); bg.remove(); };
  bg.onclick = e => { if (e.target === bg) close(); };
  $('#x', bg).onclick = close;
  $('#use', bg).onclick = () => { App.S.settings.strategy = id; Store.save(); toast(`Bot now uses ${s.name}`, 'bot', 'accent'); close(); };
  $('#bt', bg).onclick = () => { close(); location.hash = 'backtest/' + id; };
}
