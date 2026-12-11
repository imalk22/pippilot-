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
  get cfg() {
    const c = (Store.data.forex.scalp ??= { on: false, tf: 'M1', gold: true, rr: 1.2, max: 3 });
    c.exits ??= { on: true, take: 0.5, lock: true, maxMin: 20 }; // quick exits for every bot trade on MT5
    // filters tested on real MT5 gold data (Dec 2026): trend filter + pause after a loss
    // turned the plain rule from −10.5R into +6.2R over the same 37 hours
    c.trend ??= true;   // only trade in the direction of the 15-minute trend
    c.cool ??= 15;      // minutes to pause a market after a losing trade (0 = off)
    c.hours ??= false;  // true = only London & New York hours (07:00–20:00 UTC)
    return c;
  },
  lastBar: {}, peak: {}, closing: new Set(), htfCache: {}, skipT: {},

  /** 15-minute trend: +1 up, −1 down, 0 unclear (EMA 50 vs EMA 200, price on the right side) */
  htfTrend(cs) {
    if (!cs || cs.length < 210) return 0;
    const c = cs.map(b => b.c), f = this.ema(c, 50), s = this.ema(c, 200), i = c.length - 1;
    if (f[i] > s[i] && c[i] > f[i]) return 1;
    if (f[i] < s[i] && c[i] < f[i]) return -1;
    return 0;
  },
  /** M15 candles for the trend: straight from MT5 when connected (cached 60 s), else the market's own candles */
  async trendOf(mk) {
    const sym = mk.meta.sym, now = Date.now(), hit = this.htfCache[sym];
    if (mk.liveSrc !== 'mt5' || (mk.tf || 'M15') === 'M15') return this.htfTrend(mk.closed());
    if (hit && now - hit.t < 60000) return hit.v;
    try {
      const r = await MT5.call(`/rates?symbol=${sym}&count=400&tf=M15`);
      const v = this.htfTrend(r.candles.slice(0, -1)); // closed candles only
      this.htfCache[sym] = { t: now, v }; return v;
    } catch { return hit?.v ?? 0; }
  },
  lastLossT(sym) {
    const h = Store.data.forex.ideal.history.find(x => x.sym === sym);
    return h && h.pnl < 0 ? h.closeT : 0;
  },

  /** Quick exits — runs every 3 s on the live MT5 positions.
   *  Takes a small profit early, protects a profit that is fading, and never holds too long. */
  async checkExits() {
    const ex = this.cfg.exits;
    if (!ex.on || !MT5.connected || MT5.cfg.mode === 'off') return;
    for (const p of MT5.positions) {
      const t = p.ticket, risk = Math.abs(p.price_open - p.sl);
      if (this.closing.has(t) || !risk) continue;
      const R = ((p.price - p.price_open) * (p.side === 'buy' ? 1 : -1)) / risk;
      const peak = (this.peak[t] = Math.max(this.peak[t] ?? R, R));
      const mins = p.age_min ?? (Date.now() - p.time) / 60000; // age from the bridge (MT5 times are server time)
      let why = null;
      if (R >= ex.take && p.profit > 0) why = `Quick profit +${R.toFixed(2)}R`;
      // lock only a real profit: it must have reached +0.6R, and we exit while still ≥ +0.2R
      // (the old +0.3R / +0.1R rule closed trades for pennies on normal gold noise)
      else if (ex.lock && peak >= 0.6 && R <= 0.2 && p.profit > 0) why = 'Profit was fading — locked it in';
      else if (mins >= ex.maxMin) why = `Time limit (${ex.maxMin} min)`;
      if (!why) continue;
      this.closing.add(t);
      try {
        await MT5.call('/close', { ticket: t });
        toast(`${p.symbol} closed on MT5 · ${why} · ${p.profit >= 0 ? '+' : ''}$${p.profit.toFixed(2)}`, p.profit >= 0 ? 'check' : 'warn', p.profit >= 0 ? 'green' : 'orange');
        // close the matching practice trade too (no "close on MT5?" question — already done)
        const id = Object.keys(MT5.cfg.map).find(k => MT5.cfg.map[k] === t);
        if (id) { delete MT5.cfg.map[id]; Bot.closeById('forex', id); }
        Bot.log('forex', { kind: 'close', sym: p.symbol, side: p.side, pnl: p.profit, text: `MT5 #${t} closed: ${why} · ${p.profit >= 0 ? '+' : ''}$${p.profit.toFixed(2)}` });
        Store.save(); MT5.histT = 0; // reload MT5 history on the next refresh
      } catch (e) { toast('MT5 close failed: ' + e.message, 'warn', 'red'); }
      finally { setTimeout(() => this.closing.delete(t), 15000); delete this.peak[t]; }
    }
  },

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

  async scan(mk) {
    const S = Store.data.forex, cfg = this.cfg, sym = mk.meta.sym;
    if (cfg.gold && sym !== 'XAUUSD') return;
    const cs = mk.closed(), bar = cs[cs.length - 1];
    if (!bar || this.lastBar[sym] === bar.t) return; // one new trade per candle per market
    if (S.ideal.positions.length >= Math.min(cfg.max, S.settings.maxOpen)) return;
    const sg = this.signal(cs);
    if (!sg) return;
    this.lastBar[sym] = bar.t;
    const skip = text => { const k = sym + text.slice(0, 12); if (Date.now() - (this.skipT[k] || 0) < 600000) return; this.skipT[k] = Date.now(); Bot.log('forex', { kind: 'reject', sym, side: sg.side, strategy: 'Scalp', text: `Skipped ${sg.side.toUpperCase()} ${sym} (scalp): ${text}` }); Store.save(); };
    // never trade against an open bot trade on the same market (no buy + sell mix-ups)
    if (S.ideal.positions.some(p => p.sym === sym && p.side !== sg.side)) return;
    if (cfg.hours) { const h = new Date().getUTCHours(); if (h < 7 || h >= 20) return; }
    if (cfg.cool) { const t = this.lastLossT(sym); if (t && Date.now() - t < cfg.cool * 60000) return skip(`pausing ${cfg.cool} min after a loss`); }
    if (cfg.trend) {
      const tr = await this.trendOf(mk);
      if (tr !== (sg.side === 'buy' ? 1 : -1)) return skip(tr === 0 ? '15-minute trend is unclear' : `against the 15-minute trend (${tr > 0 ? 'up' : 'down'})`);
      sg.checks.unshift({ label: '15-minute trend agrees', pass: true, value: tr > 0 ? 'up' : 'down' });
    }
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
        <div class="field"><label>Follow 15-min trend</label>${seg('sc-trend', [[1, 'On'], [0, 'Off']], c.trend ? 1 : 0)}</div>
        <div class="field"><label>Pause after a loss</label>${seg('sc-cool', [[0, 'Off'], [15, '15 min']], c.cool)}</div>
        <div class="field"><label>Hours</label>${seg('sc-hours', [[0, 'All day'], [1, 'London + NY']], c.hours ? 1 : 0)}</div>
        <div class="field"><label>Trend now (${c.gold ? 'gold' : App.sym.forex})</label><div class="tag" id="sc-trnow" style="margin-top:6px">checking…</div></div>
      </div>
      <div class="tiny mt8">Tested on 37 hours of real MT5 gold data: the plain rule lost −10.5R; with the trend filter + 15-min pause it made +6.2R (67% wins). "Buys only" lost −4.6R — gold was falling on M15 at the time. A short test, not a promise.</div>
      <div class="tiny mt12">Stop = 1.5 × the recent candle range · up to ${c.max} trades open · 1 new trade per candle. The MT5 bridge still enforces its limits (lot size, risk %, open trades, daily loss stop).</div>
      <div class="card-h mt24" style="margin-bottom:6px"><h3 style="font-size:16px">Quick exits</h3><span class="right tag ${c.exits.on ? 'green' : ''}">${c.exits.on ? 'ON' : 'OFF'}</span></div>
      <p class="muted" style="font-size:13.5px">PipPilot closes <b>every bot trade on MT5</b> by itself: takes a small profit early, locks in a profit that starts to fade, and never holds a trade too long. The stop loss stays in MT5 as protection.</p>
      <div class="grid g4 mt16">
        <div class="field"><label>Quick exits</label>${seg('ex-on', [[1, 'On'], [0, 'Off']], c.exits.on ? 1 : 0)}</div>
        <div class="field"><label>Take profit at</label>${seg('ex-take', [[0.3, '0.3R'], [0.5, '0.5R'], [0.8, '0.8R']], c.exits.take)}</div>
        <div class="field"><label>Lock fading profit</label>${seg('ex-lock', [[1, 'On'], [0, 'Off']], c.exits.lock ? 1 : 0)}</div>
        <div class="field"><label>Max time open</label>${seg('ex-max', [[10, '10 min'], [20, '20 min'], [30, '30 min']], c.exits.maxMin)}</div>
      </div>
      <div class="tiny mt12">R = your risk on the trade. 0.5R means: close when the profit is half of what the stop would lose. Smaller wins, more often — but every win must still cover the losses, so check results after a week.</div></div>`;
  },
  wire(el) {
    const on = (id, fn) => $$(`#${id} button`, el).forEach(b => (b.onclick = () => { fn(b.dataset.v); this.apply(); }));
    on('sc-on', v => { this.cfg.on = v === '1'; if (this.cfg.on) Store.data.forex.settings.auto = true; });
    on('sc-tf', v => { this.cfg.tf = v; });
    on('sc-gold', v => { this.cfg.gold = v === '1'; });
    on('sc-rr', v => { this.cfg.rr = +v; });
    on('sc-trend', v => { this.cfg.trend = v === '1'; });
    on('sc-cool', v => { this.cfg.cool = +v; });
    on('sc-hours', v => { this.cfg.hours = v === '1'; });
    const mk = Feed.get(this.cfg.gold ? 'XAUUSD' : App.sym.forex), tn = $('#sc-trnow', el);
    if (mk && tn) this.trendOf(mk).then(t => { tn.className = `tag ${t > 0 ? 'green' : t < 0 ? 'red' : ''}`; tn.textContent = t > 0 ? 'UP — buys only' : t < 0 ? 'DOWN — sells only' : 'Unclear — waiting'; });
    const ex = (id, fn) => $$(`#${id} button`, el).forEach(b => (b.onclick = () => { fn(b.dataset.v); Store.save(); App.route(); }));
    ex('ex-on', v => { this.cfg.exits.on = v === '1'; });
    ex('ex-take', v => { this.cfg.exits.take = +v; });
    ex('ex-lock', v => { this.cfg.exits.lock = v === '1'; });
    ex('ex-max', v => { this.cfg.exits.maxMin = +v; });
  },
};

(() => {
  // while scalping is on, the bot uses the fast rule instead of the slow full check
  // quick exits run right after every MT5 refresh (every 3 s)
  const refresh = MT5.refresh.bind(MT5);
  MT5.refresh = async () => { await refresh(); try { await Scalp.checkExits(); } catch (e) { console.error(e); } };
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
