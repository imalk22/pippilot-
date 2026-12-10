/* ============================================================
   Advanced analysis: Ichimoku, Supertrend, Market Structure
   (BOS / CHoCH), Fibonacci, RSI divergence, Multi-timeframe,
   and the bot's 14-gate FINAL CHECK (confidence + grade).
   ============================================================ */

// ---------- extra indicators ----------
Ind.ichimoku = c => {
  const n = c.length, mid = (len, i) => { if (i < len - 1) return null; let h = -Infinity, l = Infinity; for (let j = i - len + 1; j <= i; j++) { h = Math.max(h, c[j].h); l = Math.min(l, c[j].l); } return (h + l) / 2; };
  const tenkan = [], kijun = [], rawA = [], rawB = [], a = new Array(n).fill(null), b = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    tenkan[i] = mid(9, i); kijun[i] = mid(26, i);
    rawA[i] = tenkan[i] != null && kijun[i] != null ? (tenkan[i] + kijun[i]) / 2 : null; rawB[i] = mid(52, i);
    if (i >= 26) { a[i] = rawA[i - 26]; b[i] = rawB[i - 26]; } // cloud is plotted 26 candles ahead
  }
  return { tenkan, kijun, a, b };
};
Ind.supertrend = (c, len = 10, mult = 3) => {
  const atr = Ind.atr(c, len), n = c.length, line = new Array(n).fill(null), dir = new Array(n).fill(0);
  let fub = null, flb = null, d = 1;
  for (let i = 0; i < n; i++) {
    if (atr[i] == null) continue;
    const hl2 = (c[i].h + c[i].l) / 2, ub = hl2 + mult * atr[i], lb = hl2 - mult * atr[i];
    const pc = i ? c[i - 1].c : c[i].c;
    fub = fub == null || ub < fub || pc > fub ? ub : fub;
    flb = flb == null || lb > flb || pc < flb ? lb : flb;
    if (d === 1 && c[i].c < flb) d = -1; else if (d === -1 && c[i].c > fub) d = 1;
    dir[i] = d; line[i] = d === 1 ? flb : fub;
  }
  return { line, dir };
};
/** Market structure: confirmed swings, break of structure (BOS), change of character (CHoCH), fib impulse */
Ind.structure = (c, k = 3) => {
  const n = c.length, piv = Ind.pivots(c, k);
  const bias = new Array(n).fill(null), event = new Array(n).fill(null), lastPH = new Array(n).fill(null), lastPL = new Array(n).fill(null);
  const fibLo = new Array(n).fill(null), fibHi = new Array(n).fill(null), fibDir = new Array(n).fill(null);
  let hi = null, lo = null, brokeH = false, brokeL = false, b = null, ph = 0, pl = 0, impLo = null, impHi = null;
  for (let i = 0; i < n; i++) {
    while (ph < piv.highs.length && piv.highs[ph].i + k <= i) { hi = piv.highs[ph++]; brokeH = false; }
    while (pl < piv.lows.length && piv.lows[pl].i + k <= i) { lo = piv.lows[pl++]; brokeL = false; }
    if (hi && !brokeH && c[i].c > hi.p) { event[i] = { dir: 'bull', type: b === 'bear' ? 'CHoCH' : 'BOS', level: hi.p }; b = 'bull'; brokeH = true; impLo = lo ? lo.p : c[i].l; impHi = c[i].h; }
    else if (lo && !brokeL && c[i].c < lo.p) { event[i] = { dir: 'bear', type: b === 'bull' ? 'CHoCH' : 'BOS', level: lo.p }; b = 'bear'; brokeL = true; impHi = hi ? hi.p : c[i].h; impLo = c[i].l; }
    if (b === 'bull' && impHi != null) impHi = Math.max(impHi, c[i].h);
    if (b === 'bear' && impLo != null) impLo = Math.min(impLo, c[i].l);
    bias[i] = b; lastPH[i] = hi; lastPL[i] = lo; fibLo[i] = impLo; fibHi[i] = impHi; fibDir[i] = b;
  }
  return { bias, event, lastPH, lastPL, fibLo, fibHi, fibDir };
};
/** Regular RSI divergence, active for 12 candles after it is confirmed */
Ind.divergence = (c, rsi, k = 3) => {
  const n = c.length, piv = Ind.pivots(c, k), div = new Array(n).fill(null);
  const mark = (from, d) => { for (let j = from; j < Math.min(n, from + 12); j++) div[j] = d; };
  for (let a = 1; a < piv.highs.length; a++) { const p = piv.highs[a], q = piv.highs[a - 1]; if (p.i - q.i < 60 && rsi[p.i] != null && rsi[q.i] != null && p.p > q.p && rsi[p.i] < rsi[q.i] - 2) mark(p.i + k, 'bear'); }
  for (let a = 1; a < piv.lows.length; a++) { const p = piv.lows[a], q = piv.lows[a - 1]; if (p.i - q.i < 60 && rsi[p.i] != null && rsi[q.i] != null && p.p < q.p && rsi[p.i] > rsi[q.i] + 2) mark(p.i + k, 'bull'); }
  return div;
};
/** Build higher-timeframe candles by grouping k base candles */
function aggregate(c, k) {
  const out = [];
  for (let s = 0; s + k <= c.length; s += k) { const g = c.slice(s, s + k); out.push({ t: g[0].t, o: g[0].o, h: Math.max(...g.map(x => x.h)), l: Math.min(...g.map(x => x.l)), c: g[k - 1].c, v: g.reduce((a, x) => a + x.v, 0) }); }
  return out;
}
const TFS = [{ name: 'H1', k: 4, fast: 20, slow: 50 }, { name: 'H4', k: 16, fast: 9, slow: 21 }];
function mtfTrend(c) {
  const res = {};
  for (const tf of TFS) {
    const agg = aggregate(c, tf.k), cl = agg.map(b => b.c), f = Ind.ema(cl, tf.fast), s = Ind.ema(cl, tf.slow);
    const tr = agg.map((b, j) => (s[j] == null || f[j] == null ? 0 : b.c > s[j] && f[j] > s[j] ? 1 : b.c < s[j] && f[j] < s[j] ? -1 : 0));
    // only use the last COMPLETED higher-timeframe candle → no peeking into the future
    res[tf.name] = c.map((_, i) => { const j = Math.floor((i + 1) / tf.k) - 1; return j >= 0 ? tr[j] : 0; });
  }
  return res;
}

// ---------- extend the indicator context ----------
(() => {
  const base = buildCtx;
  buildCtx = candles => {
    const x = base(candles);
    x.ichi = Ind.ichimoku(candles);
    x.st = Ind.supertrend(candles);
    x.struct = Ind.structure(candles);
    x.div = Ind.divergence(candles, x.rsi);
    x.mtf = mtfTrend(candles);
    return x;
  };
})();

// ---------- 5 new strategies ----------
const NEW_STRATS = [
  {
    id: 'ichimoku', name: 'Ichimoku Cloud', style: 'Trend following', level: 'Intermediate', regime: 'trend', icon: 'layers',
    summary: 'A complete Japanese trend system. The "cloud" shows the trend and future support/resistance; the Tenkan/Kijun cross times the entry.',
    rules: ['Price must be above the cloud for buys (below for sells).', 'The cloud must be bullish (Span A above Span B) for buys.', 'Enter when the Tenkan-sen (9) crosses the Kijun-sen (26) in the trend direction.', 'Stop 1.5 × ATR, target 2 × risk.'],
    pros: 'Very clear trend picture, few trades against the trend.', cons: 'Late entries; useless in flat markets (price inside the cloud).',
    overlays: ['ichi'],
    evaluate(x, i) {
      const I = x.ichi, c = x.closes[i], top = Math.max(I.a[i] ?? c, I.b[i] ?? c), bot = Math.min(I.a[i] ?? c, I.b[i] ?? c);
      const above = I.a[i] != null && c > top, below = I.a[i] != null && c < bot;
      const up = crossUp(I.tenkan, I.kijun, i), dn = crossDn(I.tenkan, I.kijun, i), green = I.a[i] > I.b[i];
      return {
        side: up && above && green ? 'buy' : dn && below && !green ? 'sell' : null,
        score: clamp((above ? 0.6 : below ? -0.6 : 0) + (I.tenkan[i] > I.kijun[i] ? 0.3 : -0.3)),
        checks: [chk('Price outside the cloud', above || below, above ? 'above' : below ? 'below' : 'inside'), chk('Tenkan/Kijun cross', up || dn, up ? 'bullish' : dn ? 'bearish' : '—'), chk('Cloud colour agrees', up ? green : dn ? !green : null, green ? 'green' : 'red')],
      };
    },
  },
  {
    id: 'supertrend', name: 'Supertrend Flip', style: 'Trend following', level: 'Beginner', regime: 'trend', icon: 'wave',
    summary: 'An ATR-based trailing line that sits under price in uptrends and above it in downtrends. When price closes through it, the trend has flipped.',
    rules: ['Supertrend settings: ATR 10, multiplier 3.', 'BUY when the line flips from above price to below price.', 'SELL when it flips from below to above.', 'Only take flips when ADX > 18 (there is a real trend).'],
    pros: 'Dead simple, doubles as a trailing stop.', cons: 'Whipsaws in ranges.',
    overlays: ['st'],
    evaluate(x, i) {
      const d = x.st.dir, up = d[i] === 1 && d[i - 1] === -1, dn = d[i] === -1 && d[i - 1] === 1, adx = x.adx.adx[i] ?? 0;
      return {
        side: up && adx > 18 ? 'buy' : dn && adx > 18 ? 'sell' : null, score: d[i] * 0.7,
        checks: [chk('Supertrend flipped', up || dn, up ? 'to bullish' : dn ? 'to bearish' : d[i] === 1 ? 'bullish' : 'bearish'), chk('Trend strength (ADX > 18)', adx > 18, adx.toFixed(1))],
      };
    },
  },
  {
    id: 'fib_pullback', name: 'Fibonacci Pullback', style: 'Trend following', level: 'Intermediate', regime: 'trend', icon: 'target',
    summary: 'After a strong move, price often retraces 38.2%–61.8% (the "golden zone") before continuing. Buy that dip in an uptrend, sell the rally in a downtrend.',
    rules: ['Market structure must be bullish (last break was upward) — or bearish for sells.', 'Draw Fibonacci from the swing low to the swing high of the impulse.', 'Wait for price to pull back into the 38.2%–61.8% zone.', 'Enter when a candle closes back in the trend direction. Stop beyond the 78.6% level.'],
    pros: 'Great risk:reward, buys at a discount.', cons: 'Deep pullbacks sometimes become full reversals.',
    overlays: ['fib', 'ema50'],
    evaluate(x, i) {
      const S = x.struct, d = S.fibDir[i], lo = S.fibLo[i], hi = S.fibHi[i], b = x.candles[i], atr = x.atr[i] || 0;
      if (!d || lo == null || hi == null || hi - lo < atr * 2) return { side: null, score: d === 'bull' ? 0.2 : d === 'bear' ? -0.2 : 0, checks: [chk('Clear impulse move to measure', false, '')] };
      const r = hi - lo;
      const inZone = d === 'bull' ? b.l <= hi - 0.382 * r && b.c >= hi - 0.786 * r : b.h >= lo + 0.382 * r && b.c <= lo + 0.786 * r;
      const conf = d === 'bull' ? b.c > b.o : b.c < b.o;
      const buy = d === 'bull' && inZone && conf, sell = d === 'bear' && inZone && conf;
      return {
        side: buy ? 'buy' : sell ? 'sell' : null, score: (d === 'bull' ? 0.35 : -0.35) + (buy ? 0.5 : sell ? -0.5 : 0),
        level: buy ? hi - 0.786 * r : sell ? lo + 0.786 * r : null,
        checks: [chk('Structure trend', true, d === 'bull' ? 'bullish' : 'bearish'), chk('Price in 38.2–61.8% golden zone', inZone, ''), chk('Candle closes with the trend', conf, '')],
      };
    },
  },
  {
    id: 'rsi_div', name: 'RSI Divergence', style: 'Reversal', level: 'Intermediate', regime: 'range', icon: 'gauge',
    summary: 'When price makes a new low but RSI makes a higher low, selling pressure is fading — a hidden warning that a reversal may come.',
    rules: ['Bullish divergence: price lower low, RSI higher low.', 'Bearish divergence: price higher high, RSI lower high.', 'Wait for a confirming candle in the new direction (no catching falling knives).', 'Stop beyond the swing that formed the divergence.'],
    pros: 'Spots exhaustion early.', cons: 'In strong trends divergence can repeat many times before price turns.',
    overlays: ['ema50'], sub: 'rsi',
    evaluate(x, i) {
      const d = x.div[i], b = x.candles[i], S = x.struct;
      const buy = d === 'bull' && b.c > b.o && x.rsi[i] > x.rsi[i - 1], sell = d === 'bear' && b.c < b.o && x.rsi[i] < x.rsi[i - 1];
      return {
        side: buy ? 'buy' : sell ? 'sell' : null, score: d === 'bull' ? 0.6 : d === 'bear' ? -0.6 : 0,
        level: buy ? S.lastPL[i]?.p : sell ? S.lastPH[i]?.p : null,
        checks: [chk('Divergence detected', !!d, d ? d + 'ish' : 'none'), chk('Confirmation candle + RSI turning', buy || sell, x.rsi[i]?.toFixed(1))],
      };
    },
  },
  {
    id: 'structure', name: 'Market Structure (BOS/CHoCH)', style: 'Smart-money / price action', level: 'Advanced', regime: 'any', icon: 'pin',
    summary: 'Reads swing highs and lows. A Change of Character (CHoCH) is the first break against the old trend; a Break of Structure (BOS) confirms the trend continues.',
    rules: ['Track confirmed swing highs and lows.', 'CHoCH: in a downtrend, a close above the last swing high → possible reversal up (mirror for sells).', 'BOS: in an uptrend, a close above the last swing high → continuation, if EMA 21 > EMA 50.', 'Stop below the last swing low (above the last swing high for sells).'],
    pros: 'Pure price, no lagging indicators.', cons: 'Swings are interpreted differently by different traders.',
    overlays: ['struct', 'ema21', 'ema50'],
    evaluate(x, i) {
      const S = x.struct, e = S.event[i], up = x.ema21[i] > x.ema50[i];
      const buy = e && e.dir === 'bull' && (e.type === 'CHoCH' || up), sell = e && e.dir === 'bear' && (e.type === 'CHoCH' || !up);
      return {
        side: buy ? 'buy' : sell ? 'sell' : null, score: (S.bias[i] === 'bull' ? 0.5 : S.bias[i] === 'bear' ? -0.5 : 0) + (buy ? 0.4 : sell ? -0.4 : 0),
        level: buy ? S.lastPL[i]?.p : sell ? S.lastPH[i]?.p : null,
        checks: [chk('Structure break this candle', !!e, e ? `${e.type} ${e.dir}` : 'none'), chk('Current bias', S.bias[i] ? true : null, S.bias[i] || '—')],
      };
    },
  },
];
STRATEGIES.splice(STRATEGIES.findIndex(s => s.id === 'smart'), 0, ...NEW_STRATS);
NEW_STRATS.forEach(s => (STRAT[s.id] = s));
STRAT.smart.rules[3] = 'Trade only when a strategy triggers AND the combined score agrees by ≥ 25%.';
STRAT.smart.rules.push('Then the FINAL CHECK runs 14 independent confirmations (multi-timeframe, structure, room to target…). Below your certainty threshold → the trade is skipped.');

// ---------- THE FINAL CHECK ----------
/**
 * 14 independent confirmations the bot runs on a trade idea before it is allowed to trade.
 * Returns confidence 0–100, a grade and which gates failed. Critical gate failure = rejected.
 */
function deepCheck(x, i, side, meta, opts = {}) {
  const { rr = 2, positions = null, mode = meta.crypto ? 'crypto' : 'forex' } = opts;
  const dir = side === 'buy' ? 1 : -1, b = x.candles[i], c = b.c, atr = x.atr[i] || c * 0.001;
  const G = [];
  const gate = (id, label, pass, weight, critical, detail = '') => G.push({ id, label, pass, weight, critical, value: detail });
  const agree = v => (v === dir ? true : v === -dir ? false : null);

  const conf = confluence(x, i);
  gate('confluence', 'Strategies agree (confluence ≥ 25)', conf.score * dir >= 25 ? true : conf.score * dir >= 0 ? null : false, 2, false, `${conf.score > 0 ? '+' : ''}${conf.score}`);
  const m15 = x.ema21[i] > x.ema50[i] && c > x.ema50[i] ? 1 : x.ema21[i] < x.ema50[i] && c < x.ema50[i] ? -1 : 0;
  gate('m15', 'M15 trend agrees', agree(m15), 1, false, ['down', 'flat', 'up'][m15 + 1]);
  const h1 = x.mtf.H1[i], h4 = x.mtf.H4[i];
  gate('h1', 'H1 trend agrees (higher timeframe)', agree(h1), 2, h1 === -dir, ['down', 'flat', 'up'][h1 + 1]);
  gate('h4', 'H4 trend agrees (big picture)', agree(h4), 2, h4 === -dir, ['down', 'flat', 'up'][h4 + 1]);
  const sb = x.struct.bias[i] === 'bull' ? 1 : x.struct.bias[i] === 'bear' ? -1 : 0;
  gate('structure', 'Market structure agrees (last BOS)', agree(sb), 1.5, false, x.struct.bias[i] || '—');
  const rsi = x.rsi[i], hist = x.macd.hist[i] ?? 0;
  const mom = (rsi - 50) * dir > 0 && hist * dir > 0;
  gate('momentum', 'Momentum agrees (RSI side + MACD)', mom ? true : (rsi - 50) * dir > 0 || hist * dir > 0 ? null : false, 1, false, `RSI ${rsi.toFixed(0)}`);
  const stretch = ((c - x.ema21[i]) * dir) / atr;
  const over = (dir === 1 ? rsi > 74 : rsi < 26) || stretch > 2.5;
  gate('extended', 'Not over-extended (not chasing)', !over, 1.5, over, `${stretch.toFixed(1)} ATR from EMA21`);
  const lv = levelsAt(x.candles, x.atr, i), opp = dir === 1 ? lv.resistances[0] : lv.supports[0];
  const room = opp ? (Math.abs(opp.p - c) / (atr * 1.5)) : 99;
  gate('room', 'Room to target (no wall in the way)', room >= 1.2, 1.5, room < 0.6, opp ? `${room.toFixed(1)}R to ${dir === 1 ? 'resistance' : 'support'}` : 'clear');
  const hist200 = x.atr.slice(Math.max(0, i - 200), i + 1).filter(v => v != null).sort((p, q) => p - q);
  const pct = hist200.length ? (hist200.findIndex(v => v >= atr) / hist200.length) * 100 : 50;
  gate('volatility', 'Volatility is normal (not dead / not crazy)', pct >= 12 && pct <= 92, 1, false, `${pct.toFixed(0)}th pct`);
  const dv = x.div[i];
  gate('divergence', 'No divergence warning against the trade', dv !== (dir === 1 ? 'bear' : 'bull'), 1, false, dv || 'none');
  const body = Math.abs(b.c - b.o) / ((b.h - b.l) || 1e-12);
  gate('candle', 'Signal candle is strong & closes our way', (b.c - b.o) * dir > 0 && body >= 0.4 ? true : (b.c - b.o) * dir > 0 ? null : false, 1, false, `body ${(body * 100).toFixed(0)}%`);
  if (mode === 'crypto') gate('session', 'Liquid market hours', true, 0.5, false, '24/7 market');
  else { const h = new Date(b.t).getUTCHours(); gate('session', 'Liquid session (London / New York)', h >= 7 && h < 20, 0.5, false, `${h}:00 UTC`); }
  const plan = tradePlan(meta, side, c, atr, 10000, 1, rr);
  gate('rr', `Reward:risk at least 1:${rr}`, rr >= 1.5, 1, rr < 1, `1:${rr}`);
  if (positions) {
    let worst = 0;
    if (meta.crypto) worst = positions.filter(p => Feed.get(p.sym).meta.crypto && p.side === side).length + 1;
    else {
      const exp = {}; const addE = (sym, sd) => { const base = sym.slice(0, 3), quote = sym.slice(3), d = sd === 'buy' ? 1 : -1; exp[base] = (exp[base] || 0) + d; exp[quote] = (exp[quote] || 0) - d; };
      positions.forEach(p => addE(p.sym, p.side)); addE(meta.sym, side);
      worst = Math.max(...Object.values(exp).map(Math.abs));
    }
    gate('exposure', 'Not doubling the same bet (correlation)', worst <= 2, 1, worst > 2, `max exposure ${worst}`);
  }
  const tot = G.reduce((a, g) => a + g.weight, 0), got = G.reduce((a, g) => a + g.weight * (g.pass === true ? 1 : g.pass === null ? 0.5 : 0), 0);
  let confidence = Math.round((got / tot) * 100);
  const criticalFail = G.filter(g => g.critical && g.pass === false);
  if (criticalFail.length) confidence = Math.min(confidence, 49);
  const grade = confidence >= 90 ? 'A+' : confidence >= 80 ? 'A' : confidence >= 70 ? 'B' : confidence >= 60 ? 'C' : 'D';
  return {
    gates: G.map(g => ({ label: g.label + (g.critical && g.pass === false ? ' ⛔' : ''), pass: g.pass, value: g.value, critical: g.critical })),
    confidence, grade, rejected: criticalFail.length > 0,
    failed: G.filter(g => g.pass === false).map(g => g.label.split(' (')[0]),
    passed: G.filter(g => g.pass === true).length, total: G.length, plan,
  };
}
