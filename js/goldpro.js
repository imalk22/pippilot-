/* ============================================================
   Gold Pro — two gold strategies chosen by research on real
   MT5 data (Dec 2026), scored on months the rules never saw:

   1) London breakout (M15): mark the Asian-session range
      (00:00–10:00 server time = until London opens). The first
      15-min close outside it in the next 4 hours → trade that way.
      Stop = half the range · target 2R · max 8 hours · 1 per day.
      Unseen data: 55% wins · profit factor 1.83 · 38/48 variants won.

   2) Trend pullback (M5): 1-hour trend up (EMA 50 > EMA 200, price
      above) → wait for a dip to the 5-min EMA 20, enter when a candle
      closes back up above the previous high. Mirror for sells.
      Stop = 2.5 × ATR · target 2R · max 4 hours.
      Unseen data: 44–53% wins · profit factor 1.23–1.30.

   Winners must be allowed to reach 2R — quick exits are OFF here.
   Past results do not guarantee future results. Demo first.
   ============================================================ */
const GoldProLib = {
  ema(a, n) { const k = 2 / (n + 1), o = []; let e = a[0]; for (let i = 0; i < a.length; i++) { e = i ? a[i] * k + e * (1 - k) : a[0]; o.push(e); } return o; },
  atr(cs, n = 14) {
    const o = [cs[0].h - cs[0].l];
    for (let i = 1; i < cs.length; i++) {
      const tr = Math.max(cs[i].h - cs[i].l, Math.abs(cs[i].h - cs[i - 1].c), Math.abs(cs[i].l - cs[i - 1].c));
      o.push(o[i - 1] + (tr - o[i - 1]) / n);
    }
    return o;
  },
  /** trend of CLOSED 1-hour candles: +1 up, −1 down, 0 unclear */
  trend(h1) {
    if (!h1 || h1.length < 210) return 0;
    const c = h1.map(b => b.c), f = this.ema(c, 50), s = this.ema(c, 200), i = c.length - 1;
    return f[i] > s[i] && c[i] > f[i] ? 1 : f[i] < s[i] && c[i] < f[i] ? -1 : 0;
  },
  /** trend pullback on the last CLOSED 5-min candle */
  pullback(m5, tr) {
    if (!tr || m5.length < 60) return null;
    const c = m5.map(b => b.c), E = this.ema(c, 20), A = this.atr(m5), i = m5.length - 1, b = m5[i], p = m5[i - 1];
    const touched = tr === 1 ? b.l <= E[i] || p.l <= E[i - 1] : b.h >= E[i] || p.h >= E[i - 1];
    const conf = tr === 1 ? b.c > E[i] && b.c > b.o && b.c > p.h : b.c < E[i] && b.c < b.o && b.c < p.l;
    if (!touched || !conf) return null;
    return { side: tr === 1 ? 'buy' : 'sell', dist: A[i] * 2.5, why: `dip to EMA 20 in a 1-hour ${tr === 1 ? 'up' : 'down'}trend, then a strong close`, maxMin: 240, key: 'pullback' };
  },
  /** London breakout on the last CLOSED 15-min candle (times are MT5 server time) */
  breakout(m15, OPEN = 10) {
    if (m15.length < 50) return null;
    const hr = t => Math.floor(t / 3600000) % 24, day = t => Math.floor(t / 86400000);
    const last = m15[m15.length - 1], d = day(last.t), h = hr(last.t);
    if (h < OPEN || h >= OPEN + 4) return null;
    const today = m15.filter(b => day(b.t) === d);
    const pre = today.filter(b => hr(b.t) < OPEN);
    if (pre.length < 8) return null;
    const rh = Math.max(...pre.map(b => b.h)), rl = Math.min(...pre.map(b => b.l)), rng = rh - rl;
    if (rng <= 0) return null;
    // only the FIRST close outside the range counts (one trade per day)
    const after = today.filter(b => hr(b.t) >= OPEN && hr(b.t) < OPEN + 4);
    const first = after.find(b => b.c > rh || b.c < rl);
    if (!first || first.t !== last.t) return null;
    const up = last.c > rh;
    return { side: up ? 'buy' : 'sell', dist: rng * 0.5, why: `first 15-min close ${up ? 'above' : 'below'} the Asian range (${rl.toFixed(2)}–${rh.toFixed(2)})`, maxMin: 480, key: 'breakout', day: d };
  },
};
if (typeof module !== 'undefined') module.exports = GoldProLib;

if (typeof window !== 'undefined') {
  const GoldPro = {
    get cfg() { return (Store.data.forex.goldpro ??= { on: false, breakout: true, pullback: true, rr: 2 }); },
    cache: {}, lastBar: {}, doneDay: null,

    async candles(tf, count, ttl) {
      const c = this.cache[tf], now = Date.now();
      if (c && now - c.t < ttl) return c.v;
      const r = await MT5.call(`/rates?symbol=XAUUSD&count=${count}&tf=${tf}`);
      const v = r.candles.slice(0, -1); // closed candles only
      this.cache[tf] = { t: now, v }; return v;
    },
    openOf(key) { return Store.data.forex.ideal.positions.filter(p => p.sym === 'XAUUSD' && p.gp === key); },

    async scan(mk) {
      if (mk.meta.sym !== 'XAUUSD' || !MT5.connected) return;
      const cfg = this.cfg, cs = mk.closed(), bar = cs[cs.length - 1];
      if (!bar || this.lastBar.m5 === bar.t) return;
      this.lastBar.m5 = bar.t;
      const S = Store.data.forex;
      if (S.ideal.positions.length >= S.settings.maxOpen) return;
      try {
        const sigs = [];
        if (cfg.pullback && !this.openOf('pullback').length) {
          const tr = GoldProLib.trend(await this.candles('H1', 400, 5 * 60000));
          const s = GoldProLib.pullback(cs.slice(-300), tr); if (s) sigs.push(s);
        }
        if (cfg.breakout && !this.openOf('breakout').length) {
          const s = GoldProLib.breakout(await this.candles('M15', 200, 30000));
          if (s && this.doneDay !== s.day) { this.doneDay = s.day; sigs.push(s); }
        }
        for (const s of sigs.slice(0, 1)) this.open(s);
      } catch (e) { console.error('GoldPro', e); }
    },
    open(s) {
      const st = Store.data.forex.settings, rr = st.rr;
      st.rr = this.cfg.rr;
      try {
        // tradePlan puts the stop at 1.5 × the value we pass → pass dist / 1.5 for an exact stop distance
        const name = s.key === 'breakout' ? 'Gold Pro · London breakout' : 'Gold Pro · Trend pullback';
        const p = Bot.open('forex', 'XAUUSD', s.side, s.dist / 1.5, { auto: true, strategy: name, confidence: s.key === 'breakout' ? 80 : 70, grade: 'Pro',
          checks: [{ label: name, pass: true, value: s.side.toUpperCase() }, { label: 'Why', pass: true, value: s.why }, { label: 'Exit', pass: true, value: `stop / ${this.cfg.rr}R target / ${s.maxMin / 60} h limit` }] });
        for (const acc of [Store.data.forex.ideal, Store.data.forex.real]) { const q = acc.positions.find(x => x.id === p.id); if (q) { q.gp = s.key; q.gpMax = s.maxMin; } }
        Store.save();
      } finally { st.rr = rr; }
    },
    /** time limits for Gold Pro trades on MT5 (age comes from the bridge — MT5 times are server time) */
    async checkTime() {
      if (!this.cfg.on || !MT5.connected) return;
      for (const p of MT5.positions) {
        const id = Object.keys(MT5.cfg.map).find(k => MT5.cfg.map[k] === p.ticket);
        const q = id && Store.data.forex.ideal.positions.find(x => x.id === id);
        if (!q?.gp || (p.age_min ?? 0) < q.gpMax) continue;
        try {
          await MT5.call('/close', { ticket: p.ticket });
          delete MT5.cfg.map[id]; Bot.closeById('forex', id); MT5.histT = 0; Store.save();
          toast(`Gold Pro: closed ${p.side.toUpperCase()} after ${q.gpMax / 60} h time limit · ${p.profit >= 0 ? '+' : ''}$${p.profit.toFixed(2)}`, 'clock', 'accent');
        } catch (e) { toast('MT5 close failed: ' + e.message, 'warn', 'red'); }
      }
    },
    async apply() {
      const c = this.cfg;
      if (c.on) { Store.data.forex.settings.auto = true; Scalp.cfg.on = false; Scalp.cfg.exits.on = false; }
      Store.save();
      if (MT5.connected) { await MT5.startPrices(); toast(c.on ? 'Gold Pro on — watching gold on 5-min candles' : 'Gold Pro off', 'check', 'green'); }
      else if (c.on) toast('Gold Pro needs MT5 connected (it uses real 5-min, 15-min and 1-hour gold candles).', 'info', 'orange');
      App.route();
    },
    panel() {
      const c = this.cfg, seg = (id, opts, cur) => `<div class="seg" id="${id}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
      return `<div class="card mt24" id="gp-card"><div class="card-h"><div class="ico green">${ICONS('target')}</div><h3>Gold Pro <span class="tag blue" style="margin-left:6px">researched</span></h3><span class="right tag ${c.on ? 'green' : ''}">${c.on ? 'ON' : 'OFF'}</span></div>
        <p class="muted" style="font-size:13.5px">Two gold strategies picked by testing <b>~700 setups on months of real MT5 gold prices</b>, then checking them on months they had never seen. 1-minute scalping won on <b>0 of 96</b> variants — these two held up.</p>
        <div class="scroll-x mt12"><table class="table"><tr><th>Strategy</th><th>How it trades</th><th>Unseen data</th></tr>
          <tr><td><b>London breakout</b></td><td class="tiny">Asian range until London opens → trade the first 15-min close outside it. Stop ½ range, 2R target, 1 trade/day</td><td>55% wins · PF 1.83</td></tr>
          <tr><td><b>Trend pullback</b></td><td class="tiny">1-hour trend → dip to 5-min EMA 20 → strong close. Stop 2.5×ATR, 2R target, few trades/day</td><td>~45–53% wins · PF 1.3</td></tr></table></div>
        <div class="grid g4 mt16">
          <div class="field"><label>Gold Pro</label>${seg('gp-on', [[1, 'On'], [0, 'Off']], c.on ? 1 : 0)}</div>
          <div class="field"><label>London breakout</label>${seg('gp-bo', [[1, 'On'], [0, 'Off']], c.breakout ? 1 : 0)}</div>
          <div class="field"><label>Trend pullback</label>${seg('gp-pb', [[1, 'On'], [0, 'Off']], c.pullback ? 1 : 0)}</div>
          <div class="field"><label>1-hour trend now</label><div class="tag" id="gp-tr" style="margin-top:6px">${MT5.connected ? 'checking…' : 'connect MT5'}</div></div>
        </div>
        <div class="tiny mt12">Turning Gold Pro on switches Scalping and Quick exits off — these strategies need winners to reach 2R. Expect losing streaks (worst test stretch: −12R). PF = profit factor: above 1 makes money. Past results are not a promise — stay on demo until your own MT5 history agrees.</div></div>`;
    },
    wire(el) {
      const on = (id, fn) => $$(`#${id} button`, el).forEach(b => (b.onclick = () => { fn(b.dataset.v); this.apply(); }));
      on('gp-on', v => { this.cfg.on = v === '1'; });
      on('gp-bo', v => { this.cfg.breakout = v === '1'; });
      on('gp-pb', v => { this.cfg.pullback = v === '1'; });
      const tn = $('#gp-tr', el);
      if (MT5.connected && tn) this.candles('H1', 400, 5 * 60000).then(h => { const t = GoldProLib.trend(h); tn.className = `tag ${t > 0 ? 'green' : t < 0 ? 'red' : ''}`; tn.textContent = t > 0 ? 'UP — pullback buys' : t < 0 ? 'DOWN — pullback sells' : 'Unclear — pullback waits'; }).catch(() => { tn.textContent = 'restart the bridge'; });
    },
  };
  window.GoldPro = GoldPro;

  // Gold Pro runs on 5-minute gold candles
  const tf0 = mt5Tf;
  mt5Tf = () => (Store.data.forex.goldpro?.on ? 'M5' : tf0());
  const scan = Bot.scan;
  Bot.scan = (mode, mk) => (mode === 'forex' && GoldPro.cfg.on ? GoldPro.scan(mk) : scan(mode, mk));
  const refresh = MT5.refresh;
  MT5.refresh = async () => { await refresh(); try { await GoldPro.checkTime(); } catch (e) { console.error(e); } };
  const base = Views.bot;
  Views.bot = (el, args) => {
    base(el, args);
    if (App.mode !== 'forex') return;
    const at = $('#scalp-card', el) || $('#mt5', el);
    at?.insertAdjacentHTML(at.id === 'scalp-card' ? 'beforebegin' : 'afterend', GoldPro.panel());
    GoldPro.wire(el);
  };
}
