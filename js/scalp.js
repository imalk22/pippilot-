/* ============================================================
   Scalping mode (forex · best with MT5 connected)
   - Uses 1-minute (or 5-minute) candles from MT5
   - Fast rule: short trend = EMA 9 vs EMA 21; enter on a pullback
     bounce off EMA 9 or a 5-candle breakout; small stop, quick target
   - Gold-only option; up to 3 trades open, max 1 new per candle
   - Replaces the slow 14-gate check while it is on, so it trades
     far more often — and loses more often too. Demo first.
   ============================================================ */
const Scalp = {
  get cfg() { return (Store.data.forex.scalp ??= { on: false, tf: 'M1', gold: true, rr: 1.2, max: 3 }); },
  lastBar: {},

  ema(a, n) { const k = 2 / (n + 1), o = []; let e = a[0]; for (let i = 0; i < a.length; i++) { e = i ? a[i] * k + e * (1 - k) : a[0]; o.push(e); } return o; },
  rsi(a, n = 7) {
    const o = Array(a.length).fill(50); let g = 0, l = 0;
    for (let i = 1; i < a.length; i++) {
      const d = a[i] - a[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
      if (i <= n) { g += up / n; l += dn / n; } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; }
      if (i >= n) o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
    }
    return o;
  },
  atr(cs, n = 14) {
    const s = cs.slice(-n - 1); let a = 0;
    for (let i = 1; i < s.length; i++) a += Math.max(s[i].h - s[i].l, Math.abs(s[i].h - s[i - 1].c), Math.abs(s[i].l - s[i - 1].c));
    return a / (s.length - 1);
  },

  /** fast scalping signal on the last closed candle */
  signal(cs) {
    if (cs.length < 60) return null;
    const c = cs.map(b => b.c), e9 = this.ema(c, 9), e21 = this.ema(c, 21), r = this.rsi(c, 7), i = cs.length - 1, b = cs[i], pb = cs[i - 1];
    const up = e9[i] > e21[i] && e21[i] > e21[i - 3], dn = e9[i] < e21[i] && e21[i] < e21[i - 3];
    const hi5 = Math.max(...cs.slice(i - 5, i).map(x => x.h)), lo5 = Math.min(...cs.slice(i - 5, i).map(x => x.l));
    const bounceUp = (pb.l <= e9[i - 1] || b.l <= e9[i]) && b.c > e9[i] && b.c > b.o;
    const bounceDn = (pb.h >= e9[i - 1] || b.h >= e9[i]) && b.c < e9[i] && b.c < b.o;
    const breakUp = b.c > hi5 && b.c > b.o, breakDn = b.c < lo5 && b.c < b.o;
    let side = null, why = '';
    if (up && (bounceUp || breakUp) && r[i] < 80) { side = 'buy'; why = bounceUp ? 'pullback bounce off EMA 9' : '5-candle breakout'; }
    else if (dn && (bounceDn || breakDn) && r[i] > 20) { side = 'sell'; why = bounceDn ? 'pullback rejection at EMA 9' : '5-candle breakdown'; }
    if (!side) return null;
    const chk = (label, pass, value) => ({ label, pass, value });
    return {
      side, why, atr: this.atr(cs), checks: [
        chk('Short trend (EMA 9 vs EMA 21)', true, side === 'buy' ? 'up' : 'down'),
        chk(side === 'buy' ? 'Bounce or breakout up' : 'Rejection or breakdown', true, why),
        chk('RSI(7) not stretched', true, r[i].toFixed(0)),
      ],
    };
  },

  scan(mk) {
    const S = Store.data.forex, cfg = this.cfg, sym = mk.meta.sym;
    if (cfg.gold && sym !== 'XAUUSD') return;
    const cs = mk.closed(), bar = cs[cs.length - 1];
    if (!bar || this.lastBar[sym] === bar.t) return; // one new trade per candle per market
    if (S.ideal.positions.length >= Math.min(cfg.max, S.settings.maxOpen)) return;
    const sg = this.signal(cs);
    if (!sg) return;
    this.lastBar[sym] = bar.t;
    const st = S.settings, rr = st.rr;
    st.rr = cfg.rr; // quick target for scalps
    try { Bot.open('forex', sym, sg.side, sg.atr, { auto: true, strategy: `Scalp ${mk.tf || cfg.tf}`, checks: sg.checks, confidence: 60, grade: 'Scalp' }); }
    finally { st.rr = rr; }
  },

  async apply() {
    Store.save();
    if (typeof MT5 !== 'undefined' && MT5.connected) {
      await MT5.startPrices();
      toast(this.cfg.on ? `Scalping on — using ${this.cfg.tf} candles from MT5` : 'Scalping off — back to M15 candles', 'check', 'green');
    } else if (this.cfg.on) toast('Scalping on. Connect MT5 to use real 1-minute candles (simulated prices stay M15).', 'info', 'orange');
    App.route();
  },

  panel() {
    const c = this.cfg, seg = (id, opts, cur) => `<div class="seg" id="${id}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    return `<div class="card mt24" id="scalp-card"><div class="card-h"><div class="ico orange">${ICONS('bolt')}</div><h3>Scalping mode</h3><span class="right tag ${c.on ? 'green' : ''}">${c.on ? 'ON' : 'OFF'}</span></div>
      <p class="muted" style="font-size:13.5px">Short, fast trades on small candles: trend of EMA 9 vs EMA 21, enter on a pullback bounce or breakout, small stop, quick target. Trades <b>much more often</b> than the normal bot — and loses more often too. Use a <b>demo</b> account.</p>
      <div class="grid g4 mt16">
        <div class="field"><label>Scalping</label>${seg('sc-on', [[1, 'On'], [0, 'Off']], c.on ? 1 : 0)}</div>
        <div class="field"><label>Candles</label>${seg('sc-tf', [['M1', '1 min'], ['M5', '5 min']], c.tf)}</div>
        <div class="field"><label>Markets</label>${seg('sc-gold', [[1, 'Gold only'], [0, 'All']], c.gold ? 1 : 0)}</div>
        <div class="field"><label>Target</label>${seg('sc-rr', [[1, '1R'], [1.2, '1.2R'], [1.5, '1.5R']], c.rr)}</div>
      </div>
      <div class="tiny mt12">Stop = 1.5 × the recent candle range · up to ${c.max} trades open · 1 new trade per candle. The MT5 bridge still enforces its limits (lot size, risk %, open trades, daily loss stop).</div></div>`;
  },
  wire(el) {
    const on = (id, fn) => $$(`#${id} button`, el).forEach(b => (b.onclick = () => { fn(b.dataset.v); this.apply(); }));
    on('sc-on', v => { this.cfg.on = v === '1'; if (this.cfg.on) Store.data.forex.settings.auto = true; });
    on('sc-tf', v => { this.cfg.tf = v; });
    on('sc-gold', v => { this.cfg.gold = v === '1'; });
    on('sc-rr', v => { this.cfg.rr = +v; });
  },
};

(() => {
  // while scalping is on, the bot uses the fast rule instead of the slow full check
  const scan = Bot.scan.bind(Bot);
  Bot.scan = (mode, mk) => (mode === 'forex' && Scalp.cfg.on ? Scalp.scan(mk) : scan(mode, mk));
  const base = Views.bot;
  Views.bot = (el, args) => {
    base(el, args);
    if (App.mode !== 'forex') return;
    const after = $('#mt5', el) || $('.card.mt24', el);
    (after || el.firstElementChild).insertAdjacentHTML('afterend', Scalp.panel());
    Scalp.wire(el);
  };
})();
