/* ============================================================
   Indicators · Strategies · Analysis · Backtesting
   ============================================================ */

// ---------------- Indicators ----------------
const Ind = {
  sma(src, n) {
    const out = new Array(src.length).fill(null); let s = 0;
    for (let i = 0; i < src.length; i++) { s += src[i]; if (i >= n) s -= src[i - n]; if (i >= n - 1) out[i] = s / n; }
    return out;
  },
  ema(src, n) {
    const out = new Array(src.length).fill(null); const k = 2 / (n + 1); let prev = null, s = 0;
    for (let i = 0; i < src.length; i++) {
      if (i < n) { s += src[i]; if (i === n - 1) { prev = s / n; out[i] = prev; } continue; }
      prev = src[i] * k + prev * (1 - k); out[i] = prev;
    }
    return out;
  },
  rsi(src, n = 14) {
    const out = new Array(src.length).fill(null); let g = 0, l = 0;
    for (let i = 1; i < src.length; i++) {
      const d = src[i] - src[i - 1];
      const up = Math.max(d, 0), dn = Math.max(-d, 0);
      if (i <= n) { g += up; l += dn; if (i === n) { g /= n; l /= n; out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } continue; }
      g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n;
      out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
    }
    return out;
  },
  macd(src, f = 12, s = 26, sig = 9) {
    const ef = Ind.ema(src, f), es = Ind.ema(src, s);
    const macd = src.map((_, i) => (ef[i] != null && es[i] != null ? ef[i] - es[i] : null));
    const start = macd.findIndex(v => v != null);
    const sigArr = new Array(src.length).fill(null);
    if (start >= 0) { const e = Ind.ema(macd.slice(start), sig); e.forEach((v, j) => (sigArr[start + j] = v)); }
    const hist = macd.map((v, i) => (v != null && sigArr[i] != null ? v - sigArr[i] : null));
    return { macd, signal: sigArr, hist };
  },
  bollinger(src, n = 20, mult = 2) {
    const mid = Ind.sma(src, n), up = [], lo = [], width = [];
    for (let i = 0; i < src.length; i++) {
      if (mid[i] == null) { up.push(null); lo.push(null); width.push(null); continue; }
      let v = 0; for (let j = i - n + 1; j <= i; j++) v += (src[j] - mid[i]) ** 2;
      const sd = Math.sqrt(v / n);
      up.push(mid[i] + mult * sd); lo.push(mid[i] - mult * sd); width.push((4 * sd) / mid[i]);
    }
    return { mid, up, lo, width };
  },
  atr(c, n = 14) {
    const tr = c.map((b, i) => (i === 0 ? b.h - b.l : Math.max(b.h - b.l, Math.abs(b.h - c[i - 1].c), Math.abs(b.l - c[i - 1].c))));
    const out = new Array(c.length).fill(null); let prev = null;
    for (let i = 0; i < c.length; i++) {
      if (i < n - 1) continue;
      if (i === n - 1) { prev = tr.slice(0, n).reduce((a, b) => a + b, 0) / n; out[i] = prev; continue; }
      prev = (prev * (n - 1) + tr[i]) / n; out[i] = prev;
    }
    return out;
  },
  adx(c, n = 14) {
    const len = c.length, adx = new Array(len).fill(null), pdi = new Array(len).fill(null), mdi = new Array(len).fill(null);
    let trS = 0, pS = 0, mS = 0, dxS = [], adxPrev = null;
    for (let i = 1; i < len; i++) {
      const up = c[i].h - c[i - 1].h, dn = c[i - 1].l - c[i].l;
      const pdm = up > dn && up > 0 ? up : 0, mdm = dn > up && dn > 0 ? dn : 0;
      const tr = Math.max(c[i].h - c[i].l, Math.abs(c[i].h - c[i - 1].c), Math.abs(c[i].l - c[i - 1].c));
      if (i <= n) { trS += tr; pS += pdm; mS += mdm; if (i < n) continue; }
      else { trS = trS - trS / n + tr; pS = pS - pS / n + pdm; mS = mS - mS / n + mdm; }
      const p = (100 * pS) / trS, m = (100 * mS) / trS;
      pdi[i] = p; mdi[i] = m;
      const dx = (100 * Math.abs(p - m)) / (p + m || 1);
      if (adxPrev == null) { dxS.push(dx); if (dxS.length === n) { adxPrev = dxS.reduce((a, b) => a + b, 0) / n; adx[i] = adxPrev; } }
      else { adxPrev = (adxPrev * (n - 1) + dx) / n; adx[i] = adxPrev; }
    }
    return { adx, pdi, mdi };
  },
  stoch(c, n = 14, d = 3) {
    const k = c.map((b, i) => {
      if (i < n - 1) return null;
      let hh = -Infinity, ll = Infinity;
      for (let j = i - n + 1; j <= i; j++) { hh = Math.max(hh, c[j].h); ll = Math.min(ll, c[j].l); }
      return hh === ll ? 50 : ((b.c - ll) / (hh - ll)) * 100;
    });
    const dd = k.map((_, i) => (i < n + d - 2 ? null : (k[i] + k[i - 1] + k[i - 2]) / 3));
    return { k, d: dd };
  },
  donchian(c, n = 20) {
    const hi = new Array(c.length).fill(null), lo = new Array(c.length).fill(null);
    for (let i = n; i < c.length; i++) { let h = -Infinity, l = Infinity; for (let j = i - n; j < i; j++) { h = Math.max(h, c[j].h); l = Math.min(l, c[j].l); } hi[i] = h; lo[i] = l; }
    return { hi, lo };
  },
  pivots(c, k = 3) {
    const highs = [], lows = [];
    for (let i = k; i < c.length - k; i++) {
      let isH = true, isL = true;
      for (let j = i - k; j <= i + k; j++) { if (j === i) continue; if (c[j].h >= c[i].h) isH = false; if (c[j].l <= c[i].l) isL = false; }
      if (isH) highs.push({ i, p: c[i].h }); if (isL) lows.push({ i, p: c[i].l });
    }
    return { highs, lows };
  },
  pattern(c, i) {
    if (i < 2) return null;
    const b = c[i], p = c[i - 1];
    const body = Math.abs(b.c - b.o), range = b.h - b.l || 1e-12;
    const upW = b.h - Math.max(b.o, b.c), loW = Math.min(b.o, b.c) - b.l;
    const pBody = Math.abs(p.c - p.o);
    if (p.c < p.o && b.c > b.o && b.c >= p.o && b.o <= p.c && body > pBody) return { name: 'Bullish Engulfing', side: 'buy' };
    if (p.c > p.o && b.c < b.o && b.c <= p.o && b.o >= p.c && body > pBody) return { name: 'Bearish Engulfing', side: 'sell' };
    if (loW >= 2 * body && upW <= body * 0.6 && body / range > 0.08) return { name: 'Hammer / Bullish Pin', side: 'buy' };
    if (upW >= 2 * body && loW <= body * 0.6 && body / range > 0.08) return { name: 'Shooting Star / Bearish Pin', side: 'sell' };
    if (body / range < 0.1) return { name: 'Doji (indecision)', side: null };
    return null;
  },
};

// Cache indicator context per candle array + length
function buildCtx(candles) {
  const closes = candles.map(b => b.c);
  return {
    candles, closes,
    ema9: Ind.ema(closes, 9), ema21: Ind.ema(closes, 21), ema50: Ind.ema(closes, 50), ema200: Ind.ema(closes, 200),
    rsi: Ind.rsi(closes, 14), macd: Ind.macd(closes), bb: Ind.bollinger(closes), atr: Ind.atr(candles),
    adx: Ind.adx(candles), stoch: Ind.stoch(candles), don: Ind.donchian(candles),
  };
}
const crossUp = (a, b, i) => a[i - 1] != null && b[i - 1] != null && a[i - 1] <= b[i - 1] && a[i] > b[i];
const crossDn = (a, b, i) => a[i - 1] != null && b[i - 1] != null && a[i - 1] >= b[i - 1] && a[i] < b[i];
const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));
const chk = (label, pass, value = '') => ({ label, pass, value });

// ---------------- Strategies ----------------
const STRATEGIES = [
  {
    id: 'ema_cross', name: 'EMA Crossover', style: 'Trend following', level: 'Beginner', regime: 'trend', icon: 'wave',
    summary: 'When a fast moving average crosses a slow one, momentum has shifted. Only trade in the direction of the big trend (EMA 200).',
    rules: ['Plot EMA 9 (fast), EMA 21 (slow) and EMA 200 (trend filter).', 'BUY when EMA 9 crosses above EMA 21 AND price is above EMA 200.', 'SELL when EMA 9 crosses below EMA 21 AND price is below EMA 200.', 'Stop loss 1.5 × ATR away, take profit at 2 × risk.'],
    pros: 'Simple, catches big trends.', cons: 'Many false signals in sideways markets (whipsaws).',
    overlays: ['ema9', 'ema21', 'ema200'],
    evaluate(x, i) {
      const up = crossUp(x.ema9, x.ema21, i), dn = crossDn(x.ema9, x.ema21, i), c = x.closes[i];
      const above = c > x.ema200[i];
      const score = clamp(Math.sign(x.ema9[i] - x.ema21[i]) * 0.5 + Math.sign(c - x.ema200[i]) * 0.5);
      return {
        side: up && above ? 'buy' : dn && !above ? 'sell' : null, score,
        checks: [chk('EMA 9 crossed EMA 21 this candle', up || dn, up ? 'up ↑' : dn ? 'down ↓' : 'no cross'), chk('Price on the right side of EMA 200', (up && above) || (dn && !above) || (!up && !dn && null), above ? 'above' : 'below')],
      };
    },
  },
  {
    id: 'rsi_reversion', name: 'RSI Mean Reversion', style: 'Range / reversal', level: 'Beginner', regime: 'range', icon: 'gauge',
    summary: 'In a sideways market price swings back to the middle. RSI tells you when price has stretched too far (oversold < 30, overbought > 70).',
    rules: ['Confirm the market is ranging: ADX below 25.', 'BUY when RSI(14) climbs back above 30 from below.', 'SELL when RSI(14) drops back below 70 from above.', 'Stop 1.5 × ATR, target 2 × risk.'],
    pros: 'Great in quiet, sideways markets.', cons: 'Dangerous in strong trends — "oversold can stay oversold".',
    overlays: ['bb'], sub: 'rsi',
    evaluate(x, i) {
      const r = x.rsi[i], rp = x.rsi[i - 1], adx = x.adx.adx[i];
      const ranging = adx != null && adx < 25;
      const b = rp < 30 && r >= 30, s = rp > 70 && r <= 70;
      return {
        side: ranging && b ? 'buy' : ranging && s ? 'sell' : null,
        score: clamp((50 - r) / 25) * (ranging ? 1 : 0.4),
        checks: [chk('Market is ranging (ADX < 25)', ranging, adx?.toFixed(1)), chk('RSI exits oversold/overbought zone', b || s, r?.toFixed(1))],
      };
    },
  },
  {
    id: 'macd_momentum', name: 'MACD Momentum', style: 'Momentum', level: 'Intermediate', regime: 'trend', icon: 'chart',
    summary: 'MACD measures the gap between two EMAs. When the MACD line crosses its signal line, momentum is accelerating in that direction.',
    rules: ['BUY when MACD line crosses above the signal line AND price is above EMA 50.', 'SELL when MACD crosses below the signal line AND price is below EMA 50.', 'Stronger signals happen far from the zero line.', 'Stop 1.5 × ATR, target 2 × risk.'],
    pros: 'Filters noise, good with trends.', cons: 'Lags — signals come after the move started.',
    overlays: ['ema50'], sub: 'macd',
    evaluate(x, i) {
      const m = x.macd, up = crossUp(m.macd, m.signal, i), dn = crossDn(m.macd, m.signal, i);
      const c = x.closes[i], above = c > x.ema50[i];
      const h = m.hist[i] ?? 0;
      return {
        side: up && above ? 'buy' : dn && !above ? 'sell' : null,
        score: clamp(h / ((x.atr[i] || 1) * 0.25)),
        checks: [chk('MACD crossed signal line', up || dn, up ? 'bullish' : dn ? 'bearish' : '—'), chk('Price agrees with EMA 50', up ? above : dn ? !above : null, above ? 'above' : 'below')],
      };
    },
  },
  {
    id: 'bb_bounce', name: 'Bollinger Bounce', style: 'Range / reversal', level: 'Intermediate', regime: 'range', icon: 'layers',
    summary: 'Bollinger Bands wrap ~95% of price action. When price pokes outside and snaps back inside in a range, it often returns to the middle band.',
    rules: ['Market must be ranging (ADX < 25).', 'BUY when the previous candle closed below the lower band and this candle closes back inside.', 'SELL when the previous candle closed above the upper band and this candle closes back inside.', 'Target the middle band or 2 × risk.'],
    pros: 'Clear, visual entries.', cons: 'Band "walks" in trends kill this strategy.',
    overlays: ['bb'],
    evaluate(x, i) {
      const b = x.bb, c = x.closes, adx = x.adx.adx[i];
      const ranging = adx != null && adx < 25;
      const buy = c[i - 1] < b.lo[i - 1] && c[i] > b.lo[i];
      const sell = c[i - 1] > b.up[i - 1] && c[i] < b.up[i];
      const pos = b.up[i] != null ? (c[i] - b.mid[i]) / (b.up[i] - b.mid[i] || 1) : 0;
      return {
        side: ranging && buy ? 'buy' : ranging && sell ? 'sell' : null,
        score: clamp(-pos) * (ranging ? 1 : 0.3),
        checks: [chk('Market is ranging (ADX < 25)', ranging, adx?.toFixed(1)), chk('Re-entry inside the bands', buy || sell, `pos ${pos.toFixed(2)}`)],
      };
    },
  },
  {
    id: 'breakout', name: 'Donchian Breakout', style: 'Breakout', level: 'Beginner', regime: 'trend', icon: 'bolt',
    summary: 'The famous "Turtle Traders" idea: when price breaks the highest high of the last 20 candles, a new trend may be starting.',
    rules: ['Draw the highest high and lowest low of the previous 20 candles.', 'BUY when a candle closes above the 20-candle high.', 'SELL when a candle closes below the 20-candle low.', 'Need rising trend strength (ADX > 18) to avoid fake breakouts.'],
    pros: 'Catches explosive moves early.', cons: 'Low win rate — many false breakouts, few big winners.',
    overlays: ['don'],
    evaluate(x, i) {
      const c = x.closes[i], hi = x.don.hi[i], lo = x.don.lo[i], adx = x.adx.adx[i];
      const strong = adx != null && adx > 18;
      const b = hi != null && c > hi, s = lo != null && c < lo;
      const pos = hi != null ? ((c - lo) / (hi - lo || 1)) * 2 - 1 : 0;
      return {
        side: strong && b ? 'buy' : strong && s ? 'sell' : null, score: clamp(pos) * 0.8,
        checks: [chk('Close broke the 20-candle channel', b || s, b ? 'above high' : s ? 'below low' : 'inside'), chk('Trend strength rising (ADX > 18)', strong, adx?.toFixed(1))],
      };
    },
  },
  {
    id: 'sr_pa', name: 'Support/Resistance + Price Action', style: 'Price action', level: 'Intermediate', regime: 'any', icon: 'candles',
    summary: 'Professional discretionary style: wait for price to reach a key level, then wait for a candle pattern that shows buyers/sellers stepping in.',
    rules: ['Mark swing highs/lows where price reversed before — those are levels.', 'Wait for price to come back to a level (within 0.6 × ATR).', 'BUY at support only after a bullish pattern (engulfing / hammer).', 'SELL at resistance only after a bearish pattern (engulfing / shooting star). Stop goes beyond the level.'],
    pros: 'Precise entries, great risk:reward.', cons: 'Requires patience; levels are subjective.',
    overlays: ['levels'],
    evaluate(x, i) {
      const lv = x._levels || (x._levels = levelsAt(x.candles, x.atr, x.candles.length - 1));
      const atr = x.atr[i] || 0, b = x.candles[i];
      const pat = Ind.pattern(x.candles, i);
      const nearS = lv.supports.find(l => Math.abs(b.l - l.p) < atr * 0.6);
      const nearR = lv.resistances.find(l => Math.abs(b.h - l.p) < atr * 0.6);
      const buy = nearS && pat?.side === 'buy', sell = nearR && pat?.side === 'sell';
      return {
        side: buy ? 'buy' : sell ? 'sell' : null,
        score: buy ? 0.9 : sell ? -0.9 : nearS ? 0.3 : nearR ? -0.3 : 0,
        level: buy ? nearS.p : sell ? nearR.p : null,
        checks: [chk('Price is at a key level', !!(nearS || nearR), nearS ? 'support' : nearR ? 'resistance' : 'between'), chk('Confirmation candle pattern', !!(pat && pat.side), pat ? pat.name : 'none')],
      };
    },
  },
  {
    id: 'trend_pullback', name: 'Trend Pullback', style: 'Trend following', level: 'Intermediate', regime: 'trend', icon: 'arrowUp',
    summary: '"Buy the dip in an uptrend." Instead of chasing, wait for price to pull back to the moving-average zone, then join the trend.',
    rules: ['Trend is up when EMA 50 > EMA 200 (down when below).', 'Wait for price to touch the EMA 21 (the pullback).', 'RSI should cool down to 40–55 (not overbought).', 'Enter on a candle closing back in the trend direction.'],
    pros: 'Better prices than breakouts, high win rate in trends.', cons: 'Pullbacks can turn into reversals.',
    overlays: ['ema21', 'ema50', 'ema200'],
    evaluate(x, i) {
      const b = x.candles[i], up = x.ema50[i] > x.ema200[i], r = x.rsi[i];
      const touchUp = b.l <= x.ema21[i] && b.c > x.ema21[i], touchDn = b.h >= x.ema21[i] && b.c < x.ema21[i];
      const rsiUp = r >= 40 && r <= 58, rsiDn = r >= 42 && r <= 60;
      const buy = up && touchUp && rsiUp && b.c > b.o, sell = !up && touchDn && rsiDn && b.c < b.o;
      return {
        side: buy ? 'buy' : sell ? 'sell' : null, score: (up ? 0.5 : -0.5) + (buy ? 0.4 : sell ? -0.4 : 0),
        checks: [chk('Clear trend (EMA 50 vs EMA 200)', true, up ? 'uptrend' : 'downtrend'), chk('Pulled back to EMA 21', touchUp || touchDn, ''), chk('RSI cooled to 40–60', up ? rsiUp : rsiDn, r?.toFixed(1)), chk('Candle closes with the trend', up ? b.c > b.o : b.c < b.o, '')],
      };
    },
  },
  {
    id: 'stoch_trend', name: 'Stochastic + Trend', style: 'Swing', level: 'Intermediate', regime: 'trend', icon: 'spark',
    summary: 'Stochastic shows where the close sits in the recent range. Combine an oversold stochastic cross with an uptrend for timed swing entries.',
    rules: ['Trend filter: price above EMA 50 for buys, below for sells.', 'BUY when %K crosses above %D below 25.', 'SELL when %K crosses below %D above 75.', 'Stop 1.5 × ATR, target 2 × risk.'],
    pros: 'Good timing inside trends.', cons: 'Noisy on low timeframes.',
    overlays: ['ema50'], sub: 'stoch',
    evaluate(x, i) {
      const k = x.stoch.k, d = x.stoch.d, c = x.closes[i], up = c > x.ema50[i];
      const cu = crossUp(k, d, i) && k[i] < 25, cd = crossDn(k, d, i) && k[i] > 75;
      return {
        side: cu && up ? 'buy' : cd && !up ? 'sell' : null, score: clamp((50 - (k[i] ?? 50)) / 50) * 0.5 + (up ? 0.3 : -0.3),
        checks: [chk('%K/%D cross in extreme zone', cu || cd, k[i]?.toFixed(1)), chk('Trend agrees (EMA 50)', cu ? up : cd ? !up : null, up ? 'above' : 'below')],
      };
    },
  },
  {
    id: 'smart', name: 'Smart Confluence (Bot)', style: 'Multi-strategy AI-style', level: 'Bot', regime: 'any', icon: 'brain',
    summary: 'What the auto-bot uses: it detects the market regime, lets every strategy vote, weights the votes for the regime, and only trades when several agree.',
    rules: ['Detect regime: ADX > 23 = trending, else ranging.', 'Every strategy gives a score from -1 (sell) to +1 (buy).', 'Trend strategies count double in trends, reversal strategies count double in ranges.', 'Trade only when a strategy triggers AND the combined score agrees by ≥ 25%.'],
    pros: 'Fewer, higher-quality trades. Adapts to market conditions.', cons: 'Still not magic — no strategy wins every trade.',
    overlays: ['ema21', 'ema50', 'ema200'],
    evaluate(x, i) {
      const res = confluence(x, i);
      return { side: res.side, score: res.score / 100, checks: res.checks, votes: res.votes };
    },
  },
];
const STRAT = Object.fromEntries(STRATEGIES.map(s => [s.id, s]));

function confluence(x, i) {
  const adx = x.adx.adx[i] ?? 0, trending = adx > 23;
  let sum = 0, wsum = 0, trig = null;
  const votes = [];
  for (const s of STRATEGIES) {
    if (s.id === 'smart') continue;
    const r = s.evaluate(x, i);
    const w = s.regime === 'any' ? 1.2 : (s.regime === 'trend') === trending ? 2 : 0.6;
    sum += r.score * w; wsum += w;
    votes.push({ id: s.id, name: s.name, score: r.score, side: r.side, w });
    if (r.side && (!trig || w > trig.w)) trig = { side: r.side, w, name: s.name };
  }
  const score = Math.round((sum / wsum) * 100);
  const agrees = trig && ((trig.side === 'buy' && score >= 25) || (trig.side === 'sell' && score <= -25));
  return {
    score, votes, trending, side: agrees ? trig.side : null,
    checks: [
      chk(`Regime detected: ${trending ? 'TRENDING' : 'RANGING'}`, true, `ADX ${adx.toFixed(1)}`),
      chk('At least one strategy triggered', !!trig, trig ? trig.name : 'none'),
      chk('Confluence score agrees (≥ 25)', !!agrees, `${score > 0 ? '+' : ''}${score}`),
    ],
  };
}

function levelsAt(c, atr, i, look = 300) {
  const from = Math.max(0, i - look);
  const slice = c.slice(from, i + 1);
  const pv = Ind.pivots(slice, 3);
  const a = atr[i] || (slice[slice.length - 1].c * 0.002);
  const pts = [...pv.highs.map(p => p.p), ...pv.lows.map(p => p.p)].sort((x, y) => x - y);
  const clusters = [];
  for (const p of pts) {
    const cl = clusters.find(k => Math.abs(k.p - p) < a * 0.6);
    if (cl) { cl.p = (cl.p * cl.n + p) / (cl.n + 1); cl.n++; } else clusters.push({ p, n: 1 });
  }
  const price = c[i].c;
  const strong = clusters.filter(k => k.n >= 2);
  return {
    supports: strong.filter(k => k.p < price).sort((x, y) => y.p - x.p).slice(0, 3),
    resistances: strong.filter(k => k.p > price).sort((x, y) => x.p - y.p).slice(0, 3),
  };
}

// ---------------- Risk / sizing ----------------
const COSTS = {
  forex: { EURUSD: 1.0, GBPUSD: 1.4, USDJPY: 1.2, AUDUSD: 1.3, USDCAD: 1.6, XAUUSD: 3.0 },
  commissionPerLot: 7, cryptoFee: 0.0005, cryptoSlip: 0.0002,
};
function tradePlan(meta, side, entry, atr, balance, riskPct, rr, level = null) {
  const dir = side === 'buy' ? 1 : -1;
  let slDist = atr * 1.5;
  if (level != null) slDist = Math.max(atr * 0.8, Math.abs(entry - level) + atr * 0.4);
  const sl = entry - dir * slDist, tp = entry + dir * slDist * rr;
  const riskUsd = balance * (riskPct / 100);
  let size, sizeLabel;
  if (meta.crypto) {
    size = Math.min(riskUsd / slDist, (balance * 3) / entry);
    sizeLabel = `${size.toPrecision(4)} ${meta.sym.replace('USDT', '')}`;
  } else {
    const slPips = slDist / meta.pip;
    size = Math.max(0.01, Math.floor((riskUsd / (slPips * meta.pipValue)) * 100) / 100);
    sizeLabel = `${size.toFixed(2)} lots`;
  }
  return { side, entry, sl, tp, slDist, rr, riskUsd, size, sizeLabel, slPips: meta.crypto ? null : slDist / meta.pip };
}
function pnlOf(meta, side, entry, exit, size) {
  const dir = side === 'buy' ? 1 : -1;
  if (meta.crypto) return (exit - entry) * dir * size;
  return ((exit - entry) * dir / meta.pip) * meta.pipValue * size;
}
/** Apply realistic execution costs: spread + slippage + commission */
function realFill(meta, side, price, rand = Math.random) {
  const dir = side === 'buy' ? 1 : -1;
  if (meta.crypto) return price * (1 + dir * (COSTS.cryptoSlip * (0.5 + rand())));
  const spread = (COSTS.forex[meta.sym] || 1.5) * meta.pip;
  const slip = rand() * 0.6 * meta.pip;
  return price + dir * (spread / 2 + slip);
}
function commissionOf(meta, entry, size) {
  if (meta.crypto) return entry * size * COSTS.cryptoFee * 2;
  return COSTS.commissionPerLot * size;
}

// ---------------- Full analysis (for the step-by-step pipeline) ----------------
function analyze(candles, meta, opts = {}) {
  const { balance = 10000, riskPct = 1, rr = 2, minConf = 75 } = opts;
  const x = buildCtx(candles);
  const i = candles.length - 1, b = candles[i], c = b.c;
  const atr = x.atr[i], adx = x.adx.adx[i], pdi = x.adx.pdi[i], mdi = x.adx.mdi[i];
  const slope = (x.ema50[i] - x.ema50[i - 10]) / atr;
  const trending = adx > 23;
  const dirUp = x.ema50[i] > x.ema200[i];
  const regimeLabel = trending ? (dirUp && pdi > mdi ? 'Strong Uptrend' : !dirUp && mdi > pdi ? 'Strong Downtrend' : 'Choppy Trend') : adx < 18 ? 'Quiet Range' : 'Range / Weak Trend';

  const lv = levelsAt(candles, x.atr, i);
  x._levels = lv;
  const pats = [];
  for (let j = i; j > i - 4; j--) { const p = Ind.pattern(candles, j); if (p) pats.push({ ...p, ago: i - j }); }

  const conf = confluence(x, i);
  const trigSide = conf.side;
  // Suggested idea even without trigger: lean of the score
  const lean = conf.score >= 25 ? 'buy' : conf.score <= -25 ? 'sell' : null;
  const candidate = trigSide || lean;
  const deep = candidate ? deepCheck(x, i, candidate, meta, { rr }) : null;
  const passes = deep && !deep.rejected && deep.confidence >= minConf;
  const smartSide = trigSide && passes ? trigSide : null;
  const rejectedSide = trigSide && !passes ? trigSide : null;
  const sideForPlan = candidate;
  const level = sideForPlan === 'buy' ? lv.supports[0]?.p : sideForPlan === 'sell' ? lv.resistances[0]?.p : null;
  const plan = sideForPlan ? tradePlan(meta, sideForPlan, c, atr, balance, riskPct, rr, level && Math.abs(c - level) < atr * 2.5 ? level : null) : null;

  const rsi = x.rsi[i], m = x.macd, st = x.stoch.k[i];
  const report = {
    x, i, price: c, atr, atrPct: (atr / c) * 100,
    regime: { label: regimeLabel, adx, trending, slope, dirUp, pdi, mdi },
    trend: {
      checks: [
        chk('Price above EMA 200 (long-term bull)', c > x.ema200[i], fmtPrice(meta, x.ema200[i])),
        chk('EMA 50 above EMA 200 (golden alignment)', x.ema50[i] > x.ema200[i], ''),
        chk('EMA 9 above EMA 21 (short-term momentum)', x.ema9[i] > x.ema21[i], ''),
        chk(`ADX ${adx.toFixed(1)} → ${trending ? 'trend is strong' : 'no strong trend'}`, trending ? true : null, trending ? 'trend' : 'range'),
      ],
    },
    momentum: {
      rsi, macd: m.macd[i], signal: m.signal[i], hist: m.hist[i], stoch: st,
      checks: [
        chk(`RSI ${rsi.toFixed(1)} — ${rsi > 70 ? 'overbought' : rsi < 30 ? 'oversold' : rsi > 50 ? 'bullish side' : 'bearish side'}`, rsi > 50 && rsi < 70 ? true : rsi < 50 && rsi > 30 ? false : null, ''),
        chk(`MACD ${m.hist[i] > 0 ? 'above' : 'below'} signal (${m.hist[i] > 0 ? 'bullish' : 'bearish'})`, m.hist[i] > 0, ''),
        chk(`Stochastic ${st.toFixed(0)} — ${st > 80 ? 'overbought' : st < 20 ? 'oversold' : 'neutral'}`, st < 20 ? true : st > 80 ? false : null, ''),
      ],
    },
    volatility: { atr, bbw: x.bb.width[i], desc: (atr / c) * 100 > meta.vol * 100 * 1.4 ? 'High — use smaller size' : (atr / c) * 100 < meta.vol * 100 * 0.8 ? 'Low — breakout may be coming' : 'Normal' },
    levels: lv, patterns: pats, votes: conf.votes, score: conf.score, conf, deep, minConf,
    mtf: { M15: x.ema21[i] > x.ema50[i] && c > x.ema50[i] ? 1 : x.ema21[i] < x.ema50[i] && c < x.ema50[i] ? -1 : 0, H1: x.mtf.H1[i], H4: x.mtf.H4[i] },
    structure: { bias: x.struct.bias[i], lastPH: x.struct.lastPH[i], lastPL: x.struct.lastPL[i], div: x.div[i], ichi: c > Math.max(x.ichi.a[i] ?? c, x.ichi.b[i] ?? c) ? 'above' : c < Math.min(x.ichi.a[i] ?? c, x.ichi.b[i] ?? c) ? 'below' : 'inside', st: x.st.dir[i] },
    decision: {
      side: smartSide, lean, plan, rejectedSide,
      confidence: deep ? deep.confidence : 0, grade: deep ? deep.grade : '—',
      text: smartSide
        ? `${smartSide.toUpperCase()} — trade approved. A strategy triggered, confluence agrees (${conf.score}) and the final check scored ${deep.confidence}% (grade ${deep.grade}) ≥ your ${minConf}% threshold.`
        : rejectedSide ? `${rejectedSide.toUpperCase()} signal REJECTED by the final check: ${deep.confidence}% (grade ${deep.grade}) is below ${minConf}%${deep.failed.length ? ` — failed: ${deep.failed.slice(0, 3).join(', ')}` : ''}. Skipping is a win: it protects your capital.`
        : lean ? `Leaning ${lean.toUpperCase()} (${conf.score}), but no strategy has triggered an entry yet. Patience — wait for the trigger.`
        : `No edge right now (score ${conf.score}). Professional traders sit on their hands here.`,
    },
  };
  return report;
}

// ---------------- Backtester ----------------
function backtest(candles, meta, stratId, opts = {}) {
  const { balance = 10000, riskPct = 1, rr = 2, real = true, seed = 7, minConf = 0, calib = false } = opts;
  const rand = mulberry32(seed);
  const x = buildCtx(candles);
  const strat = STRAT[stratId];
  let bal = balance, peak = balance, maxDD = 0, pos = null, skipped = 0;
  const trades = [], equity = [{ i: 0, v: balance }];
  for (let i = 210; i < candles.length; i++) {
    const b = candles[i];
    if (pos) {
      const hitSL = pos.side === 'buy' ? b.l <= pos.sl : b.h >= pos.sl;
      const hitTP = pos.side === 'buy' ? b.h >= pos.tp : b.l <= pos.tp;
      if (hitSL || hitTP) {
        const exit = hitSL ? pos.sl : pos.tp; // conservative: SL wins ties
        let pnl = pnlOf(meta, pos.side, pos.entry, exit, pos.size);
        if (real) pnl -= commissionOf(meta, pos.entry, pos.size);
        bal += pnl;
        trades.push({ ...pos, exit, exitI: i, pnl, win: pnl > 0, r: pnl / pos.riskUsd });
        pos = null;
        peak = Math.max(peak, bal); maxDD = Math.max(maxDD, (peak - bal) / peak);
        equity.push({ i, v: bal });
      }
    }
    if (!pos && i < candles.length - 1) {
      if (strat.id === 'sr_pa' || strat.id === 'smart') x._levels = levelsAt(candles, x.atr, i);
      const r = strat.evaluate(x, i);
      if (r.side) {
        const deep = minConf > 0 || calib ? deepCheck(x, i, r.side, meta, { rr }) : null;
        if (minConf > 0 && (deep.rejected || deep.confidence < minConf)) { skipped++; continue; }
        const plan = tradePlan(meta, r.side, b.c, x.atr[i], bal, riskPct, rr, r.level);
        if (real) plan.entry = realFill(meta, r.side, b.c, rand); // same chart levels, worse fill
        pos = { ...plan, entryI: i, checks: r.checks, conf: deep?.confidence, grade: deep?.grade };
      }
    }
  }
  const wins = trades.filter(t => t.win), losses = trades.filter(t => !t.win);
  const gw = wins.reduce((a, t) => a + t.pnl, 0), gl = Math.abs(losses.reduce((a, t) => a + t.pnl, 0));
  return {
    trades, equity, final: bal, net: bal - balance, netPct: ((bal - balance) / balance) * 100,
    winRate: trades.length ? (wins.length / trades.length) * 100 : 0,
    pf: gl ? gw / gl : gw ? Infinity : 0, maxDD: maxDD * 100,
    avgR: trades.length ? trades.reduce((a, t) => a + t.r, 0) / trades.length : 0,
    n: trades.length, skipped,
    calib: calib ? [[0, 50, 'Rejected (< 50%)'], [50, 65, '50–64%'], [65, 75, '65–74%'], [75, 85, '75–84%'], [85, 101, '85%+']].map(([lo, hi, label]) => {
      const t = trades.filter(z => z.conf != null && z.conf >= lo && z.conf < hi);
      return { label, n: t.length, wr: t.length ? (t.filter(z => z.win).length / t.length) * 100 : null, avgR: t.length ? t.reduce((a, z) => a + z.r, 0) / t.length : null };
    }) : null,
  };
}
