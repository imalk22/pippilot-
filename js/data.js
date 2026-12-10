/* ============================================================
   Market data engine
   - Realistic simulated feeds (regime switching + volatility clustering)
   - Optional LIVE crypto prices from Binance public API (no key needed)
   ============================================================ */

const MARKETS = {
  forex: [
    { sym: 'EURUSD', name: 'Euro / US Dollar', base: 1.0850, vol: 0.00055, pip: 0.0001, digits: 5, pipValue: 10 },
    { sym: 'GBPUSD', name: 'British Pound / US Dollar', base: 1.2700, vol: 0.00065, pip: 0.0001, digits: 5, pipValue: 10 },
    { sym: 'USDJPY', name: 'US Dollar / Japanese Yen', base: 150.20, vol: 0.00055, pip: 0.01, digits: 3, pipValue: 6.7 },
    { sym: 'AUDUSD', name: 'Australian Dollar / US Dollar', base: 0.6620, vol: 0.0006, pip: 0.0001, digits: 5, pipValue: 10 },
    { sym: 'USDCAD', name: 'US Dollar / Canadian Dollar', base: 1.3600, vol: 0.0005, pip: 0.0001, digits: 5, pipValue: 7.3 },
    { sym: 'XAUUSD', name: 'Gold / US Dollar', base: 2650.0, vol: 0.0011, pip: 0.1, digits: 2, pipValue: 10 },
  ],
  crypto: [
    { sym: 'BTCUSDT', name: 'Bitcoin', base: 97000, vol: 0.0028, digits: 2, crypto: true },
    { sym: 'ETHUSDT', name: 'Ethereum', base: 3600, vol: 0.0035, digits: 2, crypto: true },
    { sym: 'SOLUSDT', name: 'Solana', base: 220, vol: 0.0048, digits: 3, crypto: true },
    { sym: 'BNBUSDT', name: 'BNB', base: 700, vol: 0.003, digits: 2, crypto: true },
    { sym: 'XRPUSDT', name: 'XRP', base: 2.3, vol: 0.0045, digits: 4, crypto: true },
  ],
};
const TF_MIN = 15; // every candle = 15 minutes

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function gauss(rand) { let u = 0, v = 0; while (u === 0) u = rand(); while (v === 0) v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

/** Price process with trending / ranging regimes so strategies have real structure to find */
class PriceProcess {
  constructor(meta, seed) {
    this.meta = meta;
    this.rand = mulberry32(seed);
    this.price = meta.base * (0.97 + this.rand() * 0.06);
    this.anchor = this.price;
    this.volMult = 1;
    this.newRegime();
  }
  newRegime() {
    const r = this.rand();
    this.regime = r < 0.33 ? 'up' : r < 0.66 ? 'down' : 'range';
    this.regimeLeft = 40 + Math.floor(this.rand() * 140);
    this.drift = (0.07 + this.rand() * 0.17) * (this.regime === 'up' ? 1 : this.regime === 'down' ? -1 : 0);
    this.anchor = this.price;
  }
  /** one micro-step; returns new price */
  step(frac = 1) {
    const m = this.meta;
    const vol = m.vol * this.volMult * Math.sqrt(frac);
    let ret = gauss(this.rand) * vol + this.drift * m.vol * frac;
    if (this.regime === 'range') ret += ((this.anchor - this.price) / this.price) * 0.06 * frac; // mean reversion
    ret += ((m.base - this.price) / m.base) * 0.004 * frac; // keep near base long-term
    this.price *= 1 + ret;
    // volatility clustering
    this.volMult = Math.max(0.5, Math.min(2.6, this.volMult * 0.985 + 0.015 + Math.abs(gauss(this.rand)) * 0.035 * frac - 0.02 * frac));
    return this.price;
  }
  bar(t) {
    const o = this.price;
    let h = o, l = o;
    const n = 6;
    for (let i = 0; i < n; i++) { const p = this.step(1 / n); h = Math.max(h, p); l = Math.min(l, p); }
    const c = this.price;
    if (--this.regimeLeft <= 0) this.newRegime();
    const v = Math.round(500 + this.rand() * 1500 * this.volMult);
    return { t, o, h, l, c, v };
  }
}

/** Generate a history of N candles (deterministic per seed) */
function generateCandles(meta, n = 500, seed = null, endTime = Date.now()) {
  const proc = new PriceProcess(meta, seed == null ? hashStr(meta.sym + 'v2') : (seed ^ hashStr(meta.sym)) >>> 0);
  const step = TF_MIN * 60000;
  const start = Math.floor(endTime / step) * step - (n - 1) * step;
  const out = [];
  for (let i = 0; i < n; i++) out.push(proc.bar(start + i * step));
  return { candles: out, proc };
}

/** A live, ticking market. Emits 'tick' (price moved) and 'candle' (a candle closed). */
class Market {
  constructor(meta) {
    this.meta = meta;
    const g = generateCandles(meta, 1000);
    this.candles = g.candles;
    this.proc = g.proc;
    this.proc.price = this.last.c;
    this.sub = 0;
    this.subPerBar = 8;
    this.listeners = [];
    this.live = false;
    this.open24 = this.candles[Math.max(0, this.candles.length - 96)].o;
  }
  get last() { return this.candles[this.candles.length - 1]; }
  get price() { return this.last.c; }
  get change() { return (this.price - this.open24) / this.open24 * 100; }
  on(fn) { this.listeners.push(fn); return () => (this.listeners = this.listeners.filter(f => f !== fn)); }
  emit(type) { this.listeners.forEach(f => f(type, this)); }

  /** simulated micro-tick: grows the forming candle, closes it every subPerBar ticks */
  tick() {
    if (this.live) return;
    if (this.sub === 0) {
      const t = this.last.t + TF_MIN * 60000;
      const p = this.last.c;
      this.candles.push({ t, o: p, h: p, l: p, c: p, v: 0, forming: true });
      if (this.candles.length > 1500) this.candles.shift();
    }
    const p = this.proc.step(1 / this.subPerBar);
    const b = this.last;
    b.c = p; b.h = Math.max(b.h, p); b.l = Math.min(b.l, p); b.v += Math.round(50 + this.proc.rand() * 200);
    this.sub++;
    this.emit('tick');
    if (this.sub >= this.subPerBar) {
      this.sub = 0;
      delete b.forming;
      if (--this.proc.regimeLeft <= 0) this.proc.newRegime();
      this.emit('candle');
    }
  }

  /** closed candles only (what a bot should analyse) */
  closed() { return this.last.forming ? this.candles.slice(0, -1) : this.candles; }

  // ---------- Binance live feed (crypto only) ----------
  async goLive() {
    if (!this.meta.crypto) return false;
    try {
      const r = await fetch(`https://api.binance.com/api/v3/klines?symbol=${this.meta.sym}&interval=15m&limit=1000`);
      if (!r.ok) throw new Error('http ' + r.status);
      const rows = await r.json();
      this.candles = rows.map(k => ({ t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5] }));
      this.candles[this.candles.length - 1].forming = true;
      this.open24 = this.candles[Math.max(0, this.candles.length - 96)].o;
      this.live = true;
      this.emit('candle');
      this.poll = setInterval(() => this.pollLive(), 4000);
      return true;
    } catch (e) {
      console.warn('Live feed failed, staying on simulation', e);
      return false;
    }
  }
  stopLive() {
    clearInterval(this.poll);
    if (!this.live) return;
    this.live = false;
    const g = generateCandles(this.meta, 500, null);
    // keep real history; continue simulation from the last real price
    this.candles.forEach(c => delete c.forming);
    this.proc = g.proc; this.proc.price = this.last.c; this.meta.base = this.last.c;
    this.sub = 0;
  }
  async pollLive() {
    try {
      const r = await fetch(`https://api.binance.com/api/v3/klines?symbol=${this.meta.sym}&interval=15m&limit=2`);
      const rows = await r.json();
      let closed = false;
      for (const k of rows) {
        const c = { t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5] };
        const i = this.candles.findIndex(x => x.t === c.t);
        if (i >= 0) Object.assign(this.candles[i], c);
        else { this.candles.forEach(x => { if (x.forming) { delete x.forming; closed = true; } }); this.candles.push(c); }
      }
      this.last.forming = true;
      this.emit('tick');
      if (closed) this.emit('candle');
    } catch (e) { /* network hiccup: ignore */ }
  }
}

/** Feed manager: keeps every market of the active universe ticking */
const Feed = {
  markets: {},
  speed: 1,
  timer: null,
  get(sym) {
    if (!this.markets[sym]) {
      const meta = [...MARKETS.forex, ...MARKETS.crypto].find(m => m.sym === sym);
      this.markets[sym] = new Market({ ...meta });
    }
    return this.markets[sym];
  },
  universe(mode) { return MARKETS[mode].map(m => this.get(m.sym)); },
  start() {
    clearInterval(this.timer);
    const ms = Math.max(60, 900 / this.speed);
    this.timer = setInterval(() => {
      for (const m of Object.values(this.markets)) m.tick();
    }, ms);
  },
  setSpeed(s) { this.speed = s; this.start(); },
};

function fmtPrice(meta, p) { return p == null || isNaN(p) ? '—' : p.toLocaleString('en-US', { minimumFractionDigits: meta.digits, maximumFractionDigits: meta.digits }); }
function fmtMoney(v, sign = false) {
  const s = Math.abs(v).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2, minimumFractionDigits: 2 });
  return (v < 0 ? '-' : sign && v > 0 ? '+' : '') + s;
}
function fmtPct(v, sign = true) { return (sign && v > 0 ? '+' : '') + v.toFixed(2) + '%'; }
