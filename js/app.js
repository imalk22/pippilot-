/* ============================================================
   PipPilot — app shell, router & views
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function toast(msg, icon = 'check', color = 'green') {
  const t = document.createElement('div');
  t.className = 'toast'; t.innerHTML = `<span style="color:var(--${color})">${ICONS(icon)}</span>${msg}`;
  $('.toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2600);
}
function countUp(el, to, fmt, ms = 900) {
  if (!el) return; const from = +(el.dataset.v || 0); el.dataset.v = to;
  const t0 = performance.now();
  const f = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function ring(pct, size = 44, color = 'var(--accent)') {
  const r = (size - 6) / 2, c = 2 * Math.PI * r;
  return `<svg class="ring" width="${size}" height="${size}"><circle class="bg" cx="${size / 2}" cy="${size / 2}" r="${r}"/><circle class="fg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}"/></svg>`;
}
function gaugeSVG(score) {
  const a = ((score + 100) / 200) * Math.PI; // 0..PI
  const x = 130 - Math.cos(a) * 100, y = 130 - Math.sin(a) * 100;
  const col = score >= 25 ? 'var(--green)' : score <= -25 ? 'var(--red)' : 'var(--text3)';
  return `<svg viewBox="0 0 260 150"><defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="var(--red)"/><stop offset=".5" stop-color="var(--text3)"/><stop offset="1" stop-color="var(--green)"/></linearGradient></defs>
    <path d="M30 130 A100 100 0 0 1 230 130" fill="none" stroke="rgba(127,127,127,.18)" stroke-width="14" stroke-linecap="round"/>
    <path d="M30 130 A100 100 0 0 1 230 130" fill="none" stroke="url(#gg)" stroke-width="14" stroke-linecap="round" opacity=".9"/>
    <line x1="130" y1="130" x2="${x}" y2="${y}" stroke="${col}" stroke-width="4" stroke-linecap="round" style="transition:all 1s var(--ease)"/>
    <circle cx="130" cy="130" r="8" fill="${col}"/>
    <text x="22" y="148" fill="var(--text3)" font-size="11">SELL</text><text x="216" y="148" fill="var(--text3)" font-size="11">BUY</text></svg>`;
}
const LEVELS = ['Rookie', 'Apprentice', 'Chartist', 'Trader', 'Strategist', 'Pro', 'Master'];
const sessionsOpen = () => {
  const h = new Date().getUTCHours(), d = new Date().getUTCDay();
  if (d === 6 || (d === 0 && h < 21) || (d === 5 && h >= 21)) return 'Forex closed (weekend) · sim running';
  const S = [['Sydney', 21, 6], ['Tokyo', 0, 9], ['London', 7, 16], ['New York', 12, 21]];
  return S.filter(([, a, b]) => (a < b ? h >= a && h < b : h >= a || h < b)).map(s => s[0]).join(' · ') || 'Quiet hours';
};

const NAV = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'learn', label: 'Learn', icon: 'book' },
  { id: 'strategies', label: 'Strategies', icon: 'layers' },
  { id: 'analyze', label: 'Analyze', icon: 'scan' },
  { id: 'bot', label: 'Auto Bot', icon: 'bot' },
  { id: 'backtest', label: 'Backtest', icon: 'flask' },
  { id: 'practice', label: 'Practice', icon: 'gamepad' },
  { id: 'journal', label: 'Journal', icon: 'pen' },
  { id: 'tools', label: 'Tools', icon: 'gauge' },
];

const App = {
  view: 'home', cleanups: [], sym: { forex: 'EURUSD', crypto: 'BTCUSDT' },
  get mode() { return Store.data.mode; },
  get S() { return Store.data[this.mode]; },
  get mk() { return Feed.get(this.sym[this.mode]); },

  init() {
    Store.load();
    document.body.classList.toggle('light', Store.data.theme === 'light');
    document.body.classList.toggle('crypto', Store.data.mode === 'crypto');
    this.shell();
    // bot listens on every market of both universes
    for (const mode of ['forex', 'crypto']) for (const mk of Feed.universe(mode)) mk.on((type, m) => { if (type === 'candle') Bot.onCandle(mode, m); });
    Feed.start();
    Bot.on(e => { if (e.mode === this.mode && this.onBot) this.onBot(e); this.updateBadges(); });
    window.addEventListener('hashchange', () => this.route());
    this.route();
    setInterval(() => { const c = $('#sess'); if (c) c.textContent = sessionsOpen(); }, 60000);
  },

  shell() {
    document.body.insertAdjacentHTML('afterbegin', `
      <div class="orbs"><div class="orb o1"></div><div class="orb o2"></div><div class="orb o3"></div></div>
      <div class="toasts"></div>
      <header class="topnav">
        <div class="tn-row">
          <a class="brand" href="#home"><div class="brand-mark">${ICONS('plane')}</div><span>PipPilot</span></a>
          <nav class="tn-links" id="nav"><span class="tn-ind" id="tnind"></span>${NAV.map(n => `<button class="tn-link" data-go="${n.id}" title="${n.label}">${ICONS(n.icon)}<span>${n.label}</span>${n.id === 'bot' ? '<i class="tn-dot hide" id="botpill"></i>' : ''}</button>`).join('')}</nav>
          <div class="tn-right">
            <div class="mode-switch"><div class="thumb"></div><button data-mode="forex">Forex</button><button data-mode="crypto">Crypto</button></div>
            <span class="chip tn-feed" title="Price feed"><span class="dot" id="feeddot"></span><span id="feedlbl">Simulated</span></span>
            <button class="chip tn-streak" id="streakchip" title="Daily streak"></button>
            <button class="chip tn-xp" id="xpchip" title="Your progress & badges"></button>
            <button class="icon-btn" id="theme" title="Toggle theme">${ICONS(Store.data.theme === 'light' ? 'moon' : 'sun')}</button>
          </div>
        </div>
      </header>
      <div class="app"><main class="main"><div class="subbar"><span id="sess" class="tiny">${sessionsOpen()}</span></div><div id="view"></div></main></div>
      <nav class="tabbar">${NAV.filter(n => ['home', 'learn', 'analyze', 'bot', 'practice'].includes(n.id)).map(n => `<button data-go="${n.id}">${ICONS(n.icon)}<span>${n.label.split(' ').pop()}</span></button>`).join('')}</nav>`);
    $$('[data-go]').forEach(b => (b.onclick = () => (location.hash = b.dataset.go)));
    $$('[data-mode]').forEach(b => (b.onclick = () => this.setMode(b.dataset.mode)));
    $('#theme').onclick = () => {
      Store.data.theme = Store.data.theme === 'light' ? 'dark' : 'light';
      document.body.classList.toggle('light', Store.data.theme === 'light');
      $('#theme').innerHTML = ICONS(Store.data.theme === 'light' ? 'moon' : 'sun'); Store.save();
    };
    $('#xpchip').onclick = () => typeof Gamify !== 'undefined' && Gamify.profile();
    $('#streakchip').onclick = () => typeof Gamify !== 'undefined' && Gamify.profile();
    window.addEventListener('resize', () => this.moveIndicator());
    this.updateBadges();
  },

  moveIndicator() {
    const act = $('.tn-link.active'), ind = $('#tnind'); if (!ind) return;
    if (!act) { ind.style.opacity = 0; return; }
    ind.style.opacity = 1; ind.style.width = act.offsetWidth + 'px'; ind.style.transform = `translateX(${act.offsetLeft}px)`;
    act.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  },

  setMode(mode) {
    if (mode === this.mode) return;
    Store.data.mode = mode; Store.save();
    document.body.classList.toggle('crypto', mode === 'crypto');
    toast(mode === 'crypto' ? 'Switched to Crypto Lab — separate account & academy' : 'Switched to Forex', mode === 'crypto' ? 'bitcoin' : 'globe', mode === 'crypto' ? 'orange' : 'accent');
    this.route();
  },

  updateBadges() {
    $$('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === this.mode));
    $('#botpill')?.classList.toggle('hide', !this.S.settings.auto);
    const P = Store.data.progress, lvl = Math.floor(P.xp / 150), into = P.xp % 150;
    $('#xpchip').innerHTML = `${ring(into / 150, 22)}<b>Lv ${lvl + 1}</b><span class="tn-hide">${LEVELS[Math.min(lvl, LEVELS.length - 1)]} · ${P.xp} XP</span>`;
    const st = P.streak?.count || 0;
    $('#streakchip').innerHTML = `<span class="flame ${st ? 'lit' : ''}">${ICONS('bolt')}</span><b>${st}</b><span class="tn-hide">day${st === 1 ? '' : 's'}</span>`;
    const live = this.mk.live;
    $('#feeddot').className = 'dot' + (live ? '' : ' orange');
    $('#feedlbl').textContent = live ? 'LIVE · Binance' : `Sim · ${Feed.speed}×`;
  },
  addXP(n, why) { if (typeof Gamify !== 'undefined') return Gamify.add(n, why); Store.data.progress.xp += n; Store.save(); this.updateBadges(); },

  gen: 0,
  route() {
    this.gen++;
    this.cleanups.forEach(f => { try { f(); } catch (e) { console.error(e); } }); this.cleanups = []; this.onBot = null;
    const [v, ...args] = (location.hash.slice(1) || 'home').split('/');
    this.view = NAV.some(n => n.id === v) ? v : 'home';
    $$('[data-go]').forEach(b => b.classList.toggle('active', b.dataset.go === this.view));
    const nav = NAV.find(n => n.id === this.view);
    document.title = `${nav.label}${this.mode === 'crypto' ? ' · Crypto' : ''} — PipPilot`;
    requestAnimationFrame(() => this.moveIndicator());
    const el = $('#view'); el.innerHTML = ''; el.className = 'view'; void el.offsetWidth;
    Views[this.view](el, args);
    this.updateBadges();
    window.scrollTo({ top: 0 });
  },

  /** subscribe to ticks of markets, throttled to animation frames */
  onTicks(markets, fn) {
    let pending = false, dead = false; const gen = this.gen;
    const offs = markets.map(m => m.on(() => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; if (dead || gen !== this.gen) return; try { fn(); } catch (e) { if (document.getElementById('view')?.isConnected) console.warn('view update skipped', e); } }); }));
    this.cleanups.push(() => { dead = true; offs.forEach(o => o()); });
  },
  chart(el, opts) { const c = new CandleChart(el, opts); this.cleanups.push(() => c.destroy()); return c; },
  symbolSeg(id, cur) { return `<div class="seg" id="${id}">${MARKETS[this.mode].map(m => `<button data-sym="${m.sym}" class="${m.sym === cur ? 'on' : ''}">${m.sym.replace('USDT', '')}</button>`).join('')}</div>`; },
  liveToggle() {
    if (this.mode !== 'crypto') return '';
    return `<button class="btn sm ${this.mk.live ? 'green' : ''}" id="livebtn">${ICONS('globe')} ${this.mk.live ? 'Live Binance ON' : 'Use live Binance prices'}</button>`;
  },
  bindLive(after) {
    const b = $('#livebtn'); if (!b) return;
    b.onclick = async () => {
      const ms = Feed.universe('crypto');
      if (ms[0].live) { ms.forEach(m => m.stopLive()); toast('Back to simulated crypto prices', 'info', 'orange'); }
      else {
        b.textContent = 'Connecting…';
        const ok = (await Promise.all(ms.map(m => m.goLive()))).some(Boolean);
        toast(ok ? 'Live Binance prices connected' : 'Could not reach Binance — staying simulated', ok ? 'check' : 'warn', ok ? 'green' : 'red');
      }
      this.updateBadges(); after ? after() : this.route();
    };
  },
};

// ============================================================
const Views = {};

// ---------------- Dashboard ----------------
Views.home = el => {
  const mode = App.mode, S = App.S, hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const lessons = allLessons(mode), done = lessons.filter(l => Store.data.progress.done[l.id]).length;
  const next = lessons.find(l => !Store.data.progress.done[l.id]);
  el.innerHTML = `
    <section class="stagger">
      <span class="chip"><span class="dot"></span>${mode === 'crypto' ? 'Crypto Lab · separate paper account' : 'Paper trading · zero real money at risk'}</span>
      <h1 class="hero-title mt16">${greet}.<br><span class="grad">Learn.</span> Practice. <span class="dim">Automate.</span></h1>
      <p class="lead">Your ${mode === 'crypto' ? 'crypto' : 'forex'} cockpit: live charts, an AI-style analysis engine that explains every decision, and a bot you can watch trade a practice account.</p>
    </section>
    <div class="grid g4 mt24 stagger">
      <div class="card stat"><div class="label"><span class="ico">${ICONS('wallet')}</span>Bot balance</div><div class="value" id="s-bal">$0</div><div class="sub" id="s-net"></div></div>
      <div class="card stat"><div class="label"><span class="ico teal">${ICONS('wave')}</span>Live equity</div><div class="value" id="s-eq">$0</div><div class="sub muted" id="s-open"></div></div>
      <div class="card stat"><div class="label"><span class="ico green">${ICONS('target')}</span>Win rate</div><div class="value" id="s-wr">0%</div><div class="sub muted" id="s-n"></div></div>
      <div class="card stat"><div class="label"><span class="ico purple">${ICONS('book')}</span>Academy</div><div class="value">${done}<span class="muted" style="font-size:18px">/${lessons.length}</span></div><div class="sub muted">lessons completed</div></div>
    </div>
    <div class="grid g-main mt16">
      <div class="card">
        <div class="row wrap between">
          <div><div class="row"><b style="font-size:18px" id="d-sym"></b><span class="tag" id="d-name"></span></div><div class="row mt8"><span class="price-big" id="d-px"></span><span class="tag" id="d-ch"></span></div></div>
          <div class="row wrap">${App.liveToggle()}<div class="seg" id="ov"><button data-o="trend" class="on">Trend</button><button data-o="bands">Bands</button><button data-o="levels">Levels</button><button data-o="clean">Clean</button></div></div>
        </div>
        <div class="chart-wrap mt16" id="d-chart"></div>
        <div class="row wrap between mt12">
          <span class="tiny">Scroll to zoom · drag to pan · double-click to reset. Manual trades use the bot's auto stop-loss & take-profit.</span>
          <div class="row"><button class="btn red" id="sell">${ICONS('arrowDown')} Sell</button><button class="btn green" id="buy">${ICONS('arrowUp')} Buy</button></div>
        </div>
      </div>
      <div class="grid" style="align-content:start">
        <div class="card"><div class="card-h"><div class="ico">${ICONS('list')}</div><h3>Markets</h3><span class="right tiny">M15</span></div><div id="wl"></div></div>
        <div class="card"><div class="card-h"><div class="ico purple">${ICONS('brain')}</div><h3>Engine verdict</h3><span class="right"><a href="#analyze" class="tiny">Full analysis →</a></span></div>
          <div class="gauge" id="gauge"></div><p class="tiny" id="verdict" style="text-align:center;margin-top:6px"></p></div>
      </div>
    </div>
    <div class="grid g3 mt16">
      <div class="card"><div class="card-h"><div class="ico green">${ICONS('candles')}</div><h3>Open positions</h3></div><div id="d-pos"></div></div>
      <div class="card"><div class="card-h"><div class="ico orange">${ICONS('bot')}</div><h3>Bot activity</h3><span class="right"><span class="tag ${S.settings.auto ? 'green' : ''}">${S.settings.auto ? 'Auto ON' : 'Auto OFF'}</span></span></div><div id="d-log" style="max-height:260px;overflow:auto"></div></div>
      <div class="card hover" style="cursor:pointer" onclick="location.hash='${next ? `learn/${next.module.id}/${next.id}` : 'learn'}'">
        <div class="card-h"><div class="ico teal">${ICONS('spark')}</div><h3>Continue learning</h3></div>
        <div class="row" style="gap:16px">${ring(done / lessons.length, 64)}<div><b style="font-size:16px">${next ? next.title : 'All lessons done 🎉'}</b><div class="tiny">${next ? next.module.title + ' · ' + next.mins + ' min' : 'Try the practice games'}</div></div></div>
        <button class="btn primary sm mt16">${ICONS('play')} ${next ? 'Start lesson' : 'Open academy'}</button>
      </div>
    </div>
    <p class="disclaimer">Educational simulator. Not financial advice. Simulated prices are generated; crypto can optionally use public Binance prices. Real trading involves substantial risk of loss.</p>`;

  const ch = App.chart($('#d-chart'), { overlays: ['ema21', 'ema50', 'ema200'] });
  const ovMap = { trend: ['ema21', 'ema50', 'ema200'], bands: ['bb'], levels: ['levels', 'ema50'], clean: [] };
  $$('#ov button').forEach(b => (b.onclick = () => { $$('#ov button').forEach(x => x.classList.remove('on')); b.classList.add('on'); ch.opts.overlays = ovMap[b.dataset.o]; ch._lv = null; ch.draw(); }));
  let lastPx = null, lastAnalysisT = 0;

  const drawWL = () => {
    $('#wl').innerHTML = Feed.universe(mode).map(m => {
      const closes = m.candles.slice(-40).map(c => c.c), ch2 = m.change;
      return `<div class="wl-row ${m.meta.sym === App.sym[mode] ? 'on' : ''}" data-sym="${m.meta.sym}"><div><div class="sym">${m.meta.sym}</div><div class="nm">${m.meta.name}</div></div>${sparkline(closes)}<div><div class="px">${fmtPrice(m.meta, m.price)}</div><div class="ch ${ch2 >= 0 ? 'up' : 'down'}">${fmtPct(ch2)}</div></div></div>`;
    }).join('');
    $$('#wl .wl-row').forEach(r => (r.onclick = () => { App.sym[mode] = r.dataset.sym; lastPx = null; full(); }));
  };
  const drawStats = () => {
    const eq = Bot.equityOf(S.ideal), st = Bot.stats(S.ideal);
    countUp($('#s-bal'), S.ideal.balance, v => fmtMoney(v));
    const net = S.ideal.balance - S.ideal.start;
    $('#s-net').innerHTML = `<span class="${net >= 0 ? 'up' : 'down'}">${fmtMoney(net, true)}</span> <span class="muted">all-time</span>`;
    $('#s-eq').textContent = fmtMoney(eq);
    $('#s-open').textContent = `${S.ideal.positions.length} open position${S.ideal.positions.length === 1 ? '' : 's'}`;
    countUp($('#s-wr'), st.winRate, v => v.toFixed(0) + '%');
    $('#s-n').textContent = `${st.n} closed trades · PF ${isFinite(st.pf) ? st.pf.toFixed(2) : '∞'}`;
  };
  const drawPos = () => {
    const P = S.ideal.positions;
    $('#d-pos').innerHTML = P.length ? `<table class="table"><tbody>${P.map(p => { const m = Feed.get(p.sym), pl = pnlOf(m.meta, p.side, p.entry, m.price, p.size); return `<tr><td><span class="tag ${p.side === 'buy' ? 'green' : 'red'}">${p.side.toUpperCase()}</span> <b>${p.sym}</b><div class="tiny">${p.sizeLabel} · ${p.strategy}</div></td><td class="${pl >= 0 ? 'up' : 'down'}" style="text-align:right"><b>${fmtMoney(pl, true)}</b></td><td style="width:40px"><button class="icon-btn" data-close="${p.id}" title="Close">${ICONS('x')}</button></td></tr>`; }).join('')}</tbody></table>` : `<div class="empty">No open trades. Press Buy/Sell or switch the bot on.</div>`;
    $$('[data-close]').forEach(b => (b.onclick = () => Bot.closeById(mode, b.dataset.close)));
  };
  const drawLog = () => {
    const L = S.log.slice(0, 14);
    $('#d-log').innerHTML = L.length ? L.map(e => `<div class="check ${e.kind === 'reject' ? 'neutral' : e.kind === 'open' ? 'pass' : e.pnl < 0 ? 'fail' : 'pass'}" style="padding:6px 0;align-items:flex-start"><span class="ck">${ICONS(e.kind === 'reject' ? 'minus' : e.kind === 'open' ? (e.side === 'buy' ? 'arrowUp' : 'arrowDown') : 'check')}</span><div><div style="font-size:12.5px">${e.text}</div><div class="tiny">${new Date(e.t).toLocaleTimeString()}</div></div></div>`).join('') : `<div class="empty">The bot hasn't traded yet. Turn on <a href="#bot">Auto Bot</a>.</div>`;
  };
  const drawVerdict = () => {
    const m = App.mk, r = analyze(m.closed(), m.meta, { balance: S.ideal.balance, riskPct: S.settings.riskPct, rr: S.settings.rr, minConf: S.settings.minConf });
    const sc = r.score;
    $('#gauge').innerHTML = gaugeSVG(sc) + `<div class="g-val"><b class="${sc >= 25 ? 'up' : sc <= -25 ? 'down' : ''}">${sc > 0 ? '+' : ''}${sc}</b><span class="tiny">${r.regime.label}</span></div>`;
    $('#verdict').textContent = r.decision.text;
  };
  const drawHeader = () => {
    const m = App.mk;
    $('#d-sym').textContent = m.meta.sym; $('#d-name').textContent = m.meta.name;
    const px = $('#d-px'); px.textContent = fmtPrice(m.meta, m.price);
    if (lastPx != null && m.price !== lastPx) { px.classList.remove('flash-up', 'flash-down'); void px.offsetWidth; px.classList.add(m.price > lastPx ? 'flash-up' : 'flash-down'); }
    lastPx = m.price;
    const c = m.change; $('#d-ch').className = 'tag ' + (c >= 0 ? 'green' : 'red'); $('#d-ch').textContent = fmtPct(c) + ' 24h';
  };
  const posLines = () => {
    const p = S.ideal.positions.find(x => x.sym === App.sym[mode]);
    const col = n => getComputedStyle(document.body).getPropertyValue(n).trim();
    ch.hlines = p ? [{ price: p.entry, color: col('--accent'), label: 'ENTRY' }, { price: p.sl, color: col('--red'), label: 'SL', fit: true }, { price: p.tp, color: col('--green'), label: 'TP', fit: true }] : [];
    ch.markers = S.log.filter(e => e.kind === 'open' && e.sym === App.sym[mode] && e.candleT).map(e => ({ t: e.candleT, side: e.side }));
  };
  const full = () => { const m = App.mk; ch.setData(m.candles, m.meta); posLines(); drawHeader(); drawWL(); drawStats(); drawPos(); drawLog(); drawVerdict(); };
  full();
  App.onTicks(Feed.universe(mode), () => {
    const m = App.mk; ch.setData(m.candles, m.meta); drawHeader(); drawPos();
    $('#s-eq').textContent = fmtMoney(Bot.equityOf(S.ideal));
    if (Date.now() - lastAnalysisT > 1500) { lastAnalysisT = Date.now(); drawWL(); }
  });
  App.onBot = e => { posLines(); drawStats(); drawPos(); drawLog(); if (e.type === 'candle' && e.sym === App.sym[mode]) drawVerdict(); };
  const manual = side => {
    const m = App.mk, c = m.closed(), x = buildCtx(c), i = c.length - 1;
    const d = deepCheck(x, i, side, m.meta, { rr: S.settings.rr, positions: S.ideal.positions, mode });
    Bot.open(mode, m.meta.sym, side, x.atr[i], { strategy: 'Manual', checks: d.gates, confidence: d.confidence, grade: d.grade });
    if (d.rejected || d.confidence < (S.settings.minConf || 75)) setTimeout(() => toast(`Heads-up: your trade scored ${d.confidence}% (${d.grade}) — the bot would have skipped it`, 'warn', 'orange'), 800);
    else setTimeout(() => toast(`Final check: ${d.confidence}% (${d.grade}) — the bot agrees`, 'check', 'green'), 800);
  };
  $('#buy').onclick = () => manual('buy'); $('#sell').onclick = () => manual('sell');
  App.bindLive();
};

// ---------------- Academy ----------------
Views.learn = (el, [modId, lessonId]) => {
  const mode = App.mode, mods = ACADEMY[mode], P = Store.data.progress;
  if (!modId) {
    const total = allLessons(mode).length, done = allLessons(mode).filter(l => P.done[l.id]).length;
    el.innerHTML = `<section class="stagger"><span class="chip">${ICONS('book', 'style="width:14px;height:14px"')} ${mode === 'crypto' ? 'Crypto track — kept separate from forex' : 'Forex track · beginner → bot builder'}</span>
      <h1 class="hero-title mt16">${mode === 'crypto' ? 'Crypto, <span class="grad">decoded.</span>' : 'Learn forex. <span class="grad">Visually.</span>'}</h1>
      <p class="lead">Short lessons with live animated charts, interactive calculators and quick quizzes. Every lesson ends with something you can practice in the app.</p>
      <div class="row mt16">${ring(done / total, 54)}<div><b>${done} of ${total} lessons</b><div class="tiny">${P.xp} XP earned</div></div></div></section>
      <div class="grid g3 mt24 stagger">${mods.map((m, k) => { const d = m.lessons.filter(l => P.done[l.id]).length; return `
        <div class="card hover module-card" data-mod="${m.id}">
          <div class="m-top"><div class="ico ${['', 'teal', 'purple', 'orange', 'green', 'red'][k % 6]}">${ICONS(m.icon)}</div>${ring(d / m.lessons.length, 40)}</div>
          <div class="tiny">Module ${k + 1} · ${m.lessons.length} lessons · ${m.lessons.reduce((a, l) => a + l.mins, 0)} min</div>
          <h3>${m.title}</h3><p>${m.desc}</p>
          <div class="prog row between"><span class="tag ${d === m.lessons.length ? 'green' : 'blue'}">${d === m.lessons.length ? 'Completed' : d ? `${d}/${m.lessons.length} done` : 'Start'}</span>${ICONS('arrowRight', 'style="width:18px;color:var(--text3)"')}</div>
        </div>`; }).join('')}</div>
      <div class="card mt24"><div class="card-h"><div class="ico">${ICONS('gamepad')}</div><h3>Learn by doing</h3></div><div class="grid g3">
        <a class="btn" href="#practice">${ICONS('gamepad')} Chart prediction game</a><a class="btn" href="#analyze">${ICONS('scan')} Watch the engine analyse</a><a class="btn" href="#strategies">${ICONS('layers')} Explore 14 strategies</a></div></div>`;
    $$('[data-mod]').forEach(c => (c.onclick = () => { const m = mods.find(x => x.id === c.dataset.mod); const l = m.lessons.find(x => !P.done[x.id]) || m.lessons[0]; location.hash = `learn/${m.id}/${l.id}`; }));
    return;
  }
  const mod = mods.find(m => m.id === modId); if (!mod) { location.hash = 'learn'; return; }
  const all = allLessons(mode), lesson = mod.lessons.find(l => l.id === lessonId) || mod.lessons[0];
  const idx = all.findIndex(l => l.id === lesson.id), prev = all[idx - 1], nxt = all[idx + 1];
  el.innerHTML = `<div class="lesson-layout">
    <div class="lesson-list"><a href="#learn" class="lesson-link">${ICONS('arrowLeft', 'style="width:16px"')} All modules</a><div class="nav-label">${mod.title}</div>
      ${mod.lessons.map(l => `<button class="lesson-link ${l.id === lesson.id ? 'on' : ''}" data-l="${l.id}"><span class="lk ${P.done[l.id] ? 'done' : ''}">${P.done[l.id] ? ICONS('check') : ''}</span>${l.title}</button>`).join('')}</div>
    <article class="lesson fade-in">
      <div class="tiny">${mod.title} · ${lesson.mins} min read</div>
      <h1 class="mt8">${lesson.title}</h1><p class="intro">${lesson.intro}</p>
      ${lesson.body}
      ${lesson.demo ? `<div class="demo" id="demo"></div>` : ''}
      <div class="quiz" id="quiz"><h2>${ICONS('target', 'style="width:20px;vertical-align:-3px;color:var(--accent)"')} Quick check</h2></div>
      <div class="lesson-nav">${prev ? `<a class="btn" href="#learn/${prev.module.id}/${prev.id}">${ICONS('arrowLeft')} ${prev.title}</a>` : '<span></span>'}
        <button class="btn primary" id="done">${P.done[lesson.id] ? ICONS('check') + ' Completed' : 'Mark complete +20 XP'}</button>
        ${nxt ? `<a class="btn" href="#learn/${nxt.module.id}/${nxt.id}">${nxt.title} ${ICONS('arrowRight')}</a>` : '<span></span>'}</div>
    </article></div>`;
  $$('[data-l]').forEach(b => (b.onclick = () => (location.hash = `learn/${mod.id}/${b.dataset.l}`)));
  if (lesson.demo && Demos[lesson.demo]) { const c = Demos[lesson.demo]($('#demo')); if (typeof c === 'function') App.cleanups.push(c); }
  const qz = $('#quiz');
  lesson.quiz.forEach((q, qi) => {
    const key = lesson.id + ':' + qi, box = document.createElement('div'); box.className = 'mt16';
    box.innerHTML = `<div class="quiz-q">${qi + 1}. ${q.q}</div>${q.opts.map((o, oi) => `<button class="quiz-opt" data-oi="${oi}">${o}</button>`).join('')}<div class="quiz-exp hide"></div>`;
    qz.appendChild(box);
    $$('.quiz-opt', box).forEach(b => (b.onclick = () => {
      if (box.dataset.answered) return; box.dataset.answered = 1;
      const ok = +b.dataset.oi === q.a;
      b.classList.add(ok ? 'right' : 'wrong'); if (!ok) $$('.quiz-opt', box)[q.a].classList.add('right');
      const ex = $('.quiz-exp', box); ex.classList.remove('hide'); ex.innerHTML = `<b>${ok ? 'Correct!' : 'Not quite.'}</b> ${q.exp}`;
      if (ok && !P.quiz[key]) { P.quiz[key] = 1; App.addXP(10, 'Correct answer'); }
    }));
  });
  $('#done').onclick = () => {
    if (!P.done[lesson.id]) { P.done[lesson.id] = Date.now(); App.addXP(20, 'Lesson complete'); }
    if (nxt) location.hash = `learn/${nxt.module.id}/${nxt.id}`; else App.route();
  };
};

// ---------------- Strategy library ----------------
Views.strategies = el => {
  el.innerHTML = `<section class="stagger"><h1 class="hero-title">Strategy <span class="grad">library.</span></h1><p class="lead">Fourteen classic, well-documented strategies that professional and retail traders use — each one coded into the engine so you can see exactly where it would buy and sell.</p></section>
    <div class="grid g3 mt24 stagger">${STRATEGIES.map(s => `<div class="card hover strat-card" data-s="${s.id}"><div class="row between"><div class="ico ${s.id === 'smart' ? 'purple' : ''}">${ICONS(s.icon)}</div><span class="tag ${s.level === 'Beginner' ? 'green' : s.level === 'Bot' ? 'purple' : 'blue'}">${s.level}</span></div><h3>${s.name}</h3><p>${s.summary}</p><div class="meta"><span class="tag">${s.style}</span><span class="tag">${s.regime === 'trend' ? 'Trending markets' : s.regime === 'range' ? 'Ranging markets' : 'Any market'}</span></div></div>`).join('')}</div>`;
  $$('[data-s]').forEach(c => (c.onclick = () => strategyModal(c.dataset.s)));
};
function strategyModal(id) {
  const s = STRAT[id], mode = App.mode, meta = MARKETS[mode][0];
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal"><div class="row between"><div class="row"><div class="ico">${ICONS(s.icon)}</div><div><h2 style="font-size:22px;letter-spacing:-.5px">${s.name}</h2><div class="tiny">${s.style} · ${s.level}</div></div></div><button class="icon-btn" id="x">${ICONS('x')}</button></div>
    <p class="muted mt12">${s.summary}</p><h3 class="mt16" style="font-size:15px">Rules the bot follows</h3><ol class="rules">${s.rules.map(r => `<li>${r}</li>`).join('')}</ol>
    <div class="grid g2 mt12"><div class="key-box" style="margin:0">${ICONS('check')}<p><b>Strength:</b> ${s.pros}</p></div><div class="key-box warn" style="margin:0">${ICONS('warn')}<p><b>Weakness:</b> ${s.cons}</p></div></div>
    <h3 class="mt24" style="font-size:15px">Signals on ${meta.sym} sample data</h3><div class="chart-wrap mt8" style="height:${s.sub ? 360 : 300}px" id="sc"></div>
    <div id="sbt" class="mt16"></div>
    <div class="row mt16" style="justify-content:flex-end"><button class="btn" id="bt">${ICONS('flask')} Full backtest</button><button class="btn primary" id="use">${ICONS('bot')} Use in my bot</button></div></div>`;
  document.body.appendChild(bg);
  const { candles } = generateCandles(meta, 1500, 4242);
  const ch = new CandleChart($('#sc', bg), { overlays: s.overlays, sub: s.sub, count: 160, static: true });
  ch.setData(candles, meta);
  const real = backtest(candles, meta, id, { real: true }), ideal = backtest(candles, meta, id, { real: false });
  ch.markers = real.trades.map(t => ({ t: candles[t.entryI].t, side: t.side, label: t.win ? '✓' : '✗' }));
  ch.draw();
  $('#sbt', bg).innerHTML = `<div class="grid g4">${[['Trades', real.n], ['Win rate', real.winRate.toFixed(0) + '%'], ['Net (real-like)', `<span class="${real.net >= 0 ? 'up' : 'down'}">${fmtPct(real.netPct)}</span>`], ['Net (ideal)', `<span class="${ideal.net >= 0 ? 'up' : 'down'}">${fmtPct(ideal.netPct)}</span>`]].map(([a, b]) => `<div class="card" style="padding:12px"><div class="tiny">${a}</div><b style="font-size:20px">${b}</b></div>`).join('')}</div><p class="tiny mt8">1,500 simulated M15 candles, 1% risk, 1:2 R:R. ✓/✗ marks show winning and losing entries. Past results ≠ future results.</p>`;
  const close = () => { ch.destroy(); bg.remove(); };
  bg.onclick = e => { if (e.target === bg) close(); };
  $('#x', bg).onclick = close;
  $('#use', bg).onclick = () => { App.S.settings.strategy = id; Store.save(); toast(`Bot now uses ${s.name}`, 'bot', 'accent'); close(); };
  $('#bt', bg).onclick = () => { close(); location.hash = 'backtest/' + id; };
}

// ---------------- Analyze (pipeline) ----------------
Views.analyze = el => {
  const mode = App.mode, S = App.S;
  el.innerHTML = `<section class="row wrap between"><div><h1 class="hero-title" style="font-size:clamp(30px,3.6vw,46px)">How the engine <span class="grad">thinks.</span></h1><p class="lead">Every closed candle, the bot runs these 12 steps — ending with a strict final check that must pass before any money is risked. Press replay to watch each step animate — then compare it with the chart.</p></div>
      <div class="row wrap">${App.liveToggle()}<label class="row tiny"><span class="switch on" id="autoan"></span> Re-run on each candle</label><button class="btn primary" id="run">${ICONS('reset')} Replay analysis</button></div></section>
    <div class="mt16">${App.symbolSeg('symseg', App.sym[mode])}</div>
    <div class="grid g-wide mt16">
      <div class="grid" style="align-content:start">
        <div class="card"><div class="chart-wrap" id="a-chart" style="height:460px"></div><div class="row wrap mt12"><span class="tag" style="color:var(--yellow)">— EMA 21</span><span class="tag" style="color:var(--orange)">— EMA 50</span><span class="tag" style="color:var(--purple)">— EMA 200</span><span class="tag green">▬ Support</span><span class="tag red">▬ Resistance</span><span class="tag blue">Plan: entry · SL · TP</span></div></div>
        <div class="card"><div class="card-h"><div class="ico purple">${ICONS('layers')}</div><h3>Strategy votes</h3><span class="right tiny">weighted for current regime</span></div><div id="votes"></div></div>
      </div>
      <div class="pipeline" id="pipe"></div>
    </div>`;
  const ch = App.chart($('#a-chart'), { overlays: ['ema21', 'ema50', 'ema200', 'levels'], sub: 'rsi' });
  let timers = [];
  const run = () => {
    timers.forEach(clearTimeout); timers = [];
    const m = App.mk, meta = m.meta, closed = m.closed();
    const r = analyze(closed, meta, { balance: S.ideal.balance, riskPct: S.settings.riskPct, rr: S.settings.rr, minConf: S.settings.minConf });
    ch.setData(closed, meta); ch._lv = null;
    const col = n => getComputedStyle(document.body).getPropertyValue(n).trim();
    const pl = r.decision.plan;
    ch.hlines = pl ? [{ price: pl.entry, color: col('--accent'), label: 'ENTRY' }, { price: pl.sl, color: col('--red'), label: 'SL', fit: true }, { price: pl.tp, color: col('--green'), label: 'TP', fit: true }] : [];
    ch.draw();
    const ckHTML = cs => `<div class="checks">${cs.map(c => `<div class="check ${c.pass === true ? 'pass' : c.pass === false ? 'fail' : 'neutral'}"><span class="ck">${ICONS(c.pass === true ? 'check' : c.pass === false ? 'x' : 'minus')}</span>${c.label}<span class="v">${c.value ?? ''}</span></div>`).join('')}</div>`;
    const lvTxt = (arr, name) => arr.length ? arr.map(l => `<span class="tag ${name === 'S' ? 'green' : 'red'} mono">${name} ${fmtPrice(meta, l.p)} ×${l.n}</span>`).join(' ') : `<span class="tiny">none nearby</span>`;
    const steps = [
      { ic: 'candles', t: 'Collect data', p: `Loaded ${closed.length} closed M15 candles of ${meta.sym}. Last close <b class="mono">${fmtPrice(meta, r.price)}</b>. The bot never uses the still-forming candle.` },
      { ic: 'wave', t: `Regime: ${r.regime.label}`, p: `ADX ${r.regime.adx.toFixed(1)} · +DI ${r.regime.pdi.toFixed(0)} / −DI ${r.regime.mdi.toFixed(0)}. ${r.regime.trending ? 'Trend strategies get double weight.' : 'Mean-reversion strategies get double weight.'}`, c: r.trend.checks },
      { ic: 'gauge', t: 'Momentum', p: 'Is the move accelerating or exhausted?', c: r.momentum.checks },
      { ic: 'bolt', t: 'Volatility', p: `ATR ${meta.crypto ? fmtPrice(meta, r.atr) : (r.atr / meta.pip).toFixed(1) + ' pips'} (${r.atrPct.toFixed(3)}% per candle) → <b>${r.volatility.desc}</b>. Stops are placed 1.5 × ATR away so normal noise doesn't hit them.` },
      { ic: 'pin', t: 'Key levels', p: `<div class="row wrap mt8">${lvTxt(r.levels.resistances, 'R')}</div><div class="row wrap mt8">${lvTxt(r.levels.supports, 'S')}</div>` },
      { ic: 'candles', t: 'Candle patterns', p: r.patterns.length ? r.patterns.map(p => `<span class="tag ${p.side === 'buy' ? 'green' : p.side === 'sell' ? 'red' : ''}">${p.name}${p.ago ? ` · ${p.ago} ago` : ' · now'}</span>`).join(' ') : 'No notable pattern in the last 4 candles.' },
      { ic: 'layers', t: 'Multi-timeframe view', p: `<div class="row wrap mt8">${['M15', 'H1', 'H4'].map(tf => { const v = r.mtf[tf]; return `<span class="tag ${v > 0 ? 'green' : v < 0 ? 'red' : ''}">${tf} ${v > 0 ? '▲ up' : v < 0 ? '▼ down' : '■ flat'}</span>`; }).join(' ')}</div><div class="tiny mt8">${r.mtf.H1 === r.mtf.H4 && r.mtf.H1 !== 0 ? 'Higher timeframes are aligned — trades in that direction have the wind at their back.' : 'Higher timeframes disagree — expect chop; the final check is stricter here.'}</div>` },
      { ic: 'pin', t: 'Advanced methods', p: 'Structure, Ichimoku, Supertrend and divergence — each a different way to read the same chart.', c: [
        chk(`Market structure: ${r.structure.bias || 'undefined'}`, r.structure.bias === 'bull' ? true : r.structure.bias === 'bear' ? false : null, r.structure.lastPH ? 'swing H ' + fmtPrice(meta, r.structure.lastPH.p) : ''),
        chk(`Ichimoku: price ${r.structure.ichi} the cloud`, r.structure.ichi === 'above' ? true : r.structure.ichi === 'below' ? false : null, ''),
        chk(`Supertrend: ${r.structure.st === 1 ? 'bullish' : 'bearish'}`, r.structure.st === 1, ''),
        chk(`RSI divergence: ${r.structure.div ? r.structure.div + 'ish warning' : 'none'}`, r.structure.div === 'bull' ? true : r.structure.div === 'bear' ? false : null, ''),
      ] },
      { ic: 'brain', t: `Confluence score: ${r.score > 0 ? '+' : ''}${r.score}`, p: 'Weighted average of all strategy votes (see the bars on the left).', c: r.conf.checks },
      { ic: 'shield', t: r.deep ? `FINAL CHECK: ${r.deep.confidence}% · grade ${r.deep.grade}` : 'Final check: nothing to check', p: r.deep ? `${r.deep.passed}/${r.deep.total} gates passed for a ${(r.decision.side || r.decision.rejectedSide || r.decision.lean).toUpperCase()} idea. Your bot needs ≥ ${r.minConf || 0}%. ⛔ = critical gate (one failure blocks the trade).<div style="height:8px;border-radius:8px;background:rgba(127,127,127,.18);margin-top:10px;position:relative;overflow:hidden"><div style="position:absolute;inset:0 auto 0 0;width:${r.deep.confidence}%;background:var(--${r.deep.rejected || r.deep.confidence < r.minConf ? 'orange' : 'green'});border-radius:8px"></div><div style="position:absolute;top:0;bottom:0;left:${r.minConf}%;width:2px;background:var(--text)"></div></div>` : 'No strategy signal or lean → no trade idea to verify.', c: r.deep?.gates },
      { ic: 'wallet', t: pl ? `Risk plan: ${pl.side.toUpperCase()} ${pl.sizeLabel}` : 'Risk plan: none', p: pl ? `Entry <b class="mono">${fmtPrice(meta, pl.entry)}</b> · Stop <b class="mono down">${fmtPrice(meta, pl.sl)}</b> · Target <b class="mono up">${fmtPrice(meta, pl.tp)}</b><br>Risking ${fmtMoney(pl.riskUsd)} (${S.settings.riskPct}% of ${fmtMoney(S.ideal.balance)}) to make ${fmtMoney(pl.riskUsd * pl.rr)} — R:R 1:${pl.rr}` : 'No trade idea → no risk taken. Cash is a position too.' },
      { ic: r.decision.side ? 'check' : 'pause', t: `Decision: ${r.decision.side ? 'TRADE ' + r.decision.side.toUpperCase() : r.decision.rejectedSide ? 'SKIP (rejected ' + r.decision.rejectedSide.toUpperCase() + ')' : r.decision.lean ? 'WAIT (lean ' + r.decision.lean.toUpperCase() + ')' : 'NO TRADE'}`, p: `${r.decision.text}<div class="mt8"><span class="tag ${r.decision.side ? 'green' : 'orange'}">confidence ${r.decision.confidence}% · grade ${r.decision.grade}</span></div>`, final: true },
    ];
    $('#pipe').innerHTML = steps.map((s, k) => `<div class="pipe-step" id="ps${k}"><div class="num">${k + 1}</div><div class="body"><h4>${ICONS(s.ic, 'style="width:16px;height:16px;color:var(--accent)"')} ${s.t}</h4><p>${s.p}</p>${s.c ? ckHTML(s.c) : ''}</div></div>`).join('');
    steps.forEach((s, k) => timers.push(setTimeout(() => {
      const e = $('#ps' + k); if (!e) return; e.classList.add('on');
      $('.num', e).innerHTML = ICONS(s.ic);
      timers.push(setTimeout(() => { e.classList.add('done'); $('.num', e).innerHTML = ICONS('check'); }, 380));
    }, 120 + k * 420)));
    $('#votes').innerHTML = r.votes.map(v => { const w = Math.abs(v.score) * 50; return `<div class="bar-vote"><span>${v.name}${v.side ? ` <span class="tag ${v.side === 'buy' ? 'green' : 'red'}" style="font-size:10px">${v.side.toUpperCase()}</span>` : ''}</span><div class="track"><div class="fill" style="left:${v.score >= 0 ? 50 : 50 - w}%;width:0;background:var(--${v.score >= 0 ? 'green' : 'red'})" data-w="${w}"></div></div><span class="mono tiny" style="text-align:right">×${v.w} ${v.score >= 0 ? '+' : ''}${v.score.toFixed(2)}</span></div>`; }).join('');
    requestAnimationFrame(() => $$('#votes .fill').forEach(f => (f.style.width = f.dataset.w + '%')));
  };
  App.cleanups.push(() => timers.forEach(clearTimeout));
  run();
  $('#run').onclick = run;
  const auto = $('#autoan'); auto.onclick = () => auto.classList.toggle('on');
  $$('#symseg button').forEach(b => (b.onclick = () => { App.sym[mode] = b.dataset.sym; $$('#symseg button').forEach(x => x.classList.toggle('on', x === b)); run(); }));
  App.onBot = e => { if (e.type === 'candle' && e.sym === App.sym[mode] && auto.classList.contains('on')) run(); };
  App.bindLive(run);
};

// ---------------- Auto Bot ----------------
Views.bot = el => {
  const mode = App.mode, S = App.S, st = S.settings;
  el.innerHTML = `
    <section class="row wrap between"><div><h1 class="hero-title" style="font-size:clamp(30px,3.6vw,46px)">Auto <span class="grad">trading bot.</span></h1><p class="lead">The bot scans every ${mode === 'crypto' ? 'coin' : 'pair'} on each candle close and trades two practice accounts side by side: perfect execution vs real broker conditions.</p></div>${App.liveToggle()}</section>
    <div class="card mt24"><div class="grid g4" style="align-items:end">
      <div class="row" style="gap:14px"><span class="switch ${st.auto ? 'on' : ''}" id="auto" style="cursor:pointer"></span><div><b style="font-size:16px" id="autolbl">${st.auto ? 'Bot is trading' : 'Bot is paused'}</b><div class="tiny">Auto-trading</div></div></div>
      <div class="field"><label>Strategy</label><select class="input" id="strat">${STRATEGIES.map(s => `<option value="${s.id}" ${s.id === st.strategy ? 'selected' : ''}>${s.name}</option>`).join('')}</select></div>
      <div class="field"><label>Risk per trade: <b id="rkv">${st.riskPct}</b>%</label><input type="range" id="rk" min="0.25" max="5" step="0.25" value="${st.riskPct}"></div>
      <div class="field"><label>Reward : Risk = <b id="rrv">${st.rr}</b> : 1</label><input type="range" id="rr" min="1" max="4" step="0.5" value="${st.rr}"></div>
      <div class="field"><label>Max open trades: <b id="mov">${st.maxOpen}</b></label><input type="range" id="mo" min="1" max="6" value="${st.maxOpen}"></div>
      <div class="field"><label>Certainty filter (final check): <b id="mcv">${st.minConf ? st.minConf + '%' : 'Off'}</b></label><input type="range" id="mc" min="0" max="95" step="5" value="${st.minConf}"></div>
      <div class="field"><label>Simulation speed</label><div class="seg" id="spd">${[1, 3, 10, 30].map(s => `<button data-s="${s}" class="${Feed.speed === s ? 'on' : ''}">${s}×</button>`).join('')}</div></div>
      <div class="field"><label>&nbsp;</label><button class="btn" id="reset">${ICONS('reset')} Reset accounts</button></div>
      <div class="tiny">Tip: use 10–30× speed to see many trades quickly. One M15 candle closes every ~<span id="cs">${(7.2 / Feed.speed).toFixed(1)}</span>s at current speed.</div>
    </div></div>
    <div class="grid g2 mt16" id="accts"></div>
    <div class="card mt16"><div class="card-h"><div class="ico">${ICONS('wave')}</div><h3>Equity curves</h3><span class="right"><span class="tag blue">● Bot (ideal)</span><span class="tag orange">● Real-like</span></span></div><div id="eq"></div></div>
    <div class="grid g-main mt16">
      <div class="card"><div class="row wrap between"><b>Live chart</b>${App.symbolSeg('symseg', App.sym[mode])}</div><div class="chart-wrap mt12" id="b-chart" style="height:380px"></div></div>
      <div class="card"><div class="card-h"><div class="ico orange">${ICONS('list')}</div><h3>Why the bot traded</h3></div><div id="why" style="max-height:420px;overflow:auto"></div></div>
    </div>
    <div class="card mt16"><div class="card-h"><div class="ico green">${ICONS('candles')}</div><h3>Open positions</h3></div><div class="scroll-x" id="pos"></div></div>
    <div class="card mt16"><div class="card-h"><div class="ico purple">${ICONS('list')}</div><h3>Trade history</h3><span class="right tiny">ideal vs real-like result of the same trade</span></div><div class="scroll-x" id="hist"></div></div>
    <p class="disclaimer">Practice accounts with virtual $10,000. The real-like account models spread, slippage and commission. Nothing is sent to any broker.</p>`;
  const ch = App.chart($('#b-chart'), { overlays: STRAT[st.strategy].overlays.filter(o => o !== 'levels') });
  const bindR = (id, key, lbl) => { $(id).oninput = e => { st[key] = +e.target.value; $(lbl).textContent = st[key]; Store.save(); }; };
  bindR('#rk', 'riskPct', '#rkv'); bindR('#rr', 'rr', '#rrv'); bindR('#mo', 'maxOpen', '#mov');
  $('#mc').oninput = e => { st.minConf = +e.target.value; $('#mcv').textContent = st.minConf ? st.minConf + '%' : 'Off'; Store.save(); };
  $('#auto').onclick = () => { st.auto = !st.auto; $('#auto').classList.toggle('on', st.auto); $('#autolbl').textContent = st.auto ? 'Bot is trading' : 'Bot is paused'; Store.save(); App.updateBadges(); toast(st.auto ? 'Auto-trading ON — waiting for setups' : 'Auto-trading paused', 'bot', st.auto ? 'green' : 'orange'); };
  $('#strat').onchange = e => { st.strategy = e.target.value; Store.save(); ch.opts.overlays = STRAT[st.strategy].overlays.filter(o => o !== 'levels'); ch.draw(); toast(`Strategy: ${STRAT[st.strategy].name}`, 'layers', 'accent'); };
  $$('#spd button').forEach(b => (b.onclick = () => { Feed.setSpeed(+b.dataset.s); $$('#spd button').forEach(x => x.classList.toggle('on', x === b)); $('#cs').textContent = (7.2 / Feed.speed).toFixed(1); App.updateBadges(); }));
  $('#reset').onclick = () => { if (confirm('Reset both practice accounts to $10,000 and clear history?')) { Bot.reset(mode); App.route(); } };
  $$('#symseg button').forEach(b => (b.onclick = () => { App.sym[mode] = b.dataset.sym; $$('#symseg button').forEach(x => x.classList.toggle('on', x === b)); drawChart(); }));

  const acctCard = (a, color, desc) => { const s = Bot.stats(a), eq = Bot.equityOf(a); return `<div class="card"><div class="row between"><div class="row"><span class="ico ${color}">${ICONS(color === 'orange' ? 'globe' : 'bot')}</span><div><b>${a.name}</b><div class="tiny">${desc}</div></div></div><span class="tag ${s.net >= 0 ? 'green' : 'red'}">${fmtPct((s.net / a.start) * 100)}</span></div>
    <div class="value mt12" style="font-size:32px;font-weight:700;letter-spacing:-1px">${fmtMoney(eq)}</div><div class="tiny">equity · balance ${fmtMoney(a.balance)}</div>
    <div class="grid g4 mt12">${[['Trades', s.n], ['Win rate', s.winRate.toFixed(0) + '%'], ['Profit factor', isFinite(s.pf) ? s.pf.toFixed(2) : '∞'], ['Max DD', s.dd.toFixed(1) + '%']].map(([k, v]) => `<div><div class="tiny">${k}</div><b>${v}</b></div>`).join('')}</div></div>`; };
  const drawAccts = () => {
    $('#accts').innerHTML = acctCard(S.ideal, '', 'perfect fills, zero costs') + acctCard(S.real, 'orange', mode === 'crypto' ? '0.05% fee per side + slippage' : 'spread + slippage + $7/lot commission');
    $('#eq').innerHTML = equitySVG([S.ideal.equity, S.real.equity], 900, 200);
  };
  const drawPos = () => {
    const P = S.ideal.positions;
    $('#pos').innerHTML = P.length ? `<table class="table"><thead><tr><th>Market</th><th>Side</th><th>Size</th><th>Entry (ideal / real)</th><th>SL</th><th>TP</th><th>P/L ideal</th><th>P/L real</th><th>Strategy</th><th></th></tr></thead><tbody>${P.map(p => {
      const m = Feed.get(p.sym), r = S.real.positions.find(x => x.id === p.id);
      const pi = pnlOf(m.meta, p.side, p.entry, m.price, p.size), pr = r ? pnlOf(m.meta, r.side, r.entry, m.price, r.size) - r.fee : 0;
      return `<tr><td><b>${p.sym}</b></td><td><span class="tag ${p.side === 'buy' ? 'green' : 'red'}">${p.side.toUpperCase()}</span></td><td class="mono">${p.sizeLabel}</td><td class="mono">${fmtPrice(m.meta, p.entry)} / ${r ? fmtPrice(m.meta, r.entry) : '—'}</td><td class="mono down">${fmtPrice(m.meta, p.sl)}</td><td class="mono up">${fmtPrice(m.meta, p.tp)}</td><td class="${pi >= 0 ? 'up' : 'down'}"><b>${fmtMoney(pi, true)}</b></td><td class="${pr >= 0 ? 'up' : 'down'}">${fmtMoney(pr, true)}</td><td class="tiny">${p.strategy}${p.grade ? ` <span class="tag ${p.confidence >= 80 ? 'green' : 'blue'}">${p.grade} ${p.confidence}%</span>` : ''}</td><td><button class="btn sm" data-close="${p.id}">Close</button></td></tr>`;
    }).join('')}</tbody></table>` : `<div class="empty">No open positions. ${st.auto ? 'The bot is scanning — trades appear when a setup triggers.' : 'Switch the bot on above.'}</div>`;
    $$('[data-close]').forEach(b => (b.onclick = () => Bot.closeById(mode, b.dataset.close)));
  };
  const drawHist = () => {
    const H = S.ideal.history.slice(0, 50);
    $('#hist').innerHTML = H.length ? `<table class="table"><thead><tr><th>Time</th><th>Market</th><th>Side</th><th>Entry → Exit</th><th>Result</th><th>Ideal</th><th>Real-like</th><th>R</th></tr></thead><tbody>${H.map(t => {
      const meta = Feed.get(t.sym).meta, r = S.real.history.find(x => x.id === t.id);
      return `<tr><td class="tiny">${new Date(t.closeT).toLocaleTimeString()}</td><td><b>${t.sym}</b><div class="tiny">${t.strategy}</div></td><td><span class="tag ${t.side === 'buy' ? 'green' : 'red'}">${t.side.toUpperCase()}</span></td><td class="mono">${fmtPrice(meta, t.entry)} → ${fmtPrice(meta, t.exit)}</td><td class="tiny">${t.why}</td><td class="${t.pnl >= 0 ? 'up' : 'down'}"><b>${fmtMoney(t.pnl, true)}</b></td><td class="${r && r.pnl >= 0 ? 'up' : 'down'}">${r ? fmtMoney(r.pnl, true) : '—'}</td><td class="mono">${t.r >= 0 ? '+' : ''}${t.r.toFixed(2)}</td></tr>`;
    }).join('')}</tbody></table>` : `<div class="empty">No closed trades yet.</div>`;
  };
  const drawWhy = () => {
    const L = S.log.slice(0, 30);
    $('#why').innerHTML = L.length ? L.map(e => `<div style="padding:10px 0;border-bottom:1px solid var(--border)"><div class="row"><span class="tag ${e.kind === 'reject' ? 'orange' : e.kind === 'open' ? (e.side === 'buy' ? 'green' : 'red') : e.pnl >= 0 ? 'green' : 'red'}">${e.kind === 'reject' ? 'SKIPPED ' + e.side.toUpperCase() : e.kind === 'open' ? e.side.toUpperCase() : e.pnl >= 0 ? 'WIN' : 'LOSS'}</span>${e.grade ? `<span class="tag ${e.confidence >= 80 ? 'green' : e.confidence >= 65 ? 'blue' : ''}">${e.grade} · ${e.confidence}%</span>` : ''}<b style="font-size:13px">${e.sym}</b><span class="tiny" style="margin-left:auto">${new Date(e.t).toLocaleTimeString()}</span></div><div style="font-size:12.5px;margin-top:4px" class="muted">${e.text}</div>${e.checks?.length ? `<div class="checks">${e.checks.map(c => `<div class="check ${c.pass === true ? 'pass' : c.pass === false ? 'fail' : 'neutral'}"><span class="ck">${ICONS(c.pass === true ? 'check' : c.pass === false ? 'x' : 'minus')}</span><span style="font-size:12px">${c.label}</span><span class="v">${c.value ?? ''}</span></div>`).join('')}</div>` : ''}${e.kind === 'open' && e.slip ? `<div class="tiny mt8">Real-like fill was ${Math.abs(e.slip).toPrecision(2)} worse (spread + slippage)</div>` : ''}</div>`).join('') : `<div class="empty">Every bot decision shows up here with the exact checklist it passed.</div>`;
  };
  const drawChart = () => {
    const m = App.mk; ch.setData(m.candles, m.meta);
    const p = S.ideal.positions.find(x => x.sym === m.meta.sym), col = n => getComputedStyle(document.body).getPropertyValue(n).trim();
    ch.hlines = p ? [{ price: p.entry, color: col('--accent'), label: p.side.toUpperCase() }, { price: p.sl, color: col('--red'), label: 'SL', fit: true }, { price: p.tp, color: col('--green'), label: 'TP', fit: true }] : [];
    ch.markers = S.log.filter(e => e.kind === 'open' && e.sym === m.meta.sym).map(e => ({ t: e.candleT, side: e.side }));
  };
  drawAccts(); drawPos(); drawHist(); drawWhy(); drawChart();
  App.onTicks(Feed.universe(mode), () => { drawChart(); drawPos(); $$('#accts .value').forEach((v, k) => (v.textContent = fmtMoney(Bot.equityOf(k ? S.real : S.ideal)))); });
  App.onBot = e => { if (e.type !== 'candle') { drawAccts(); drawHist(); drawWhy(); drawPos(); drawChart(); } };
  App.bindLive();
};
// tag log entries with candle time so markers can be placed on the chart
(() => { const orig = Bot.log.bind(Bot); Bot.log = (mode, e) => orig(mode, { candleT: e.sym ? Feed.get(e.sym).last.t : null, ...e }); })();

// ---------------- Backtest ----------------
Views.backtest = (el, [preset]) => {
  const mode = App.mode;
  el.innerHTML = `<section><h1 class="hero-title" style="font-size:clamp(30px,3.6vw,46px)">Backtest <span class="grad">lab.</span></h1><p class="lead">Replay a strategy over thousands of historical candles in milliseconds. Always judge a strategy by its <b>real-like</b> results.</p></section>
    <div class="card mt24"><div class="grid g4" style="align-items:end">
      <div class="field"><label>Market</label><select class="input" id="m">${MARKETS[mode].map(m => `<option ${m.sym === App.sym[mode] ? 'selected' : ''}>${m.sym}</option>`).join('')}</select></div>
      <div class="field"><label>Strategy</label><select class="input" id="s">${STRATEGIES.map(s => `<option value="${s.id}" ${s.id === (preset || App.S.settings.strategy) ? 'selected' : ''}>${s.name}</option>`).join('')}</select></div>
      <div class="field"><label>History</label><select class="input" id="n"><option value="1000">1,000 candles (~10 days)</option><option value="3000" selected>3,000 candles (~1 month)</option><option value="8000">8,000 candles (~3 months)</option></select></div>
      <div class="field"><label>Data set (seed)</label><input class="input" id="seed" type="number" value="2025"></div>
      <div class="field"><label>Data source</label><select class="input" id="src"><option value="sim">Simulated history (seed)</option><option value="feed">${mode === 'crypto' ? 'Current feed — REAL Binance data if live is on' : 'Current market feed (1,000 candles)'}</option></select></div>
      <div class="field"><label>Certainty filter (final check)</label><select class="input" id="mc"><option value="0">Off — take every signal</option><option value="60">60% (C or better)</option><option value="70">70% (B or better)</option><option value="75" selected>75% (bot default)</option><option value="80">80% (A or better)</option><option value="90">90% (A+ only)</option></select></div>
      <div class="field"><label>Risk %: <b id="rkv">1</b></label><input type="range" id="rk" min="0.25" max="5" step="0.25" value="1"></div>
      <div class="field"><label>R:R <b id="rrv">2</b>:1</label><input type="range" id="rr" min="1" max="4" step="0.5" value="2"></div>
      <label class="row" style="gap:10px"><span class="switch on" id="costs" style="cursor:pointer"></span><span class="tiny">Include real costs</span></label>
      <div class="row"><button class="btn primary" id="go">${ICONS('play')} Run backtest</button><button class="btn" id="all">${ICONS('trophy')} Compare all</button></div>
    </div></div>
    <div id="res"></div>`;
  $('#rk').oninput = e => ($('#rkv').textContent = e.target.value);
  $('#rr').oninput = e => ($('#rrv').textContent = e.target.value);
  $('#costs').onclick = () => $('#costs').classList.toggle('on');
  const data = () => {
    const meta = MARKETS[mode].find(m => m.sym === $('#m').value);
    if ($('#src').value === 'feed') { const mk = Feed.get(meta.sym); return { meta: mk.meta, candles: mk.closed().map(b => ({ ...b })), live: mk.live }; }
    return { meta, candles: generateCandles(meta, +$('#n').value, +$('#seed').value).candles };
  };
  const opts = () => ({ riskPct: +$('#rk').value, rr: +$('#rr').value, real: $('#costs').classList.contains('on'), minConf: +$('#mc').value });
  let ch = null;
  const go = () => {
    const { meta, candles, live } = data(), id = $('#s').value, o = opts(), r = backtest(candles, meta, id, o);
    const rOff = backtest(candles, meta, id, { ...o, minConf: 0, calib: true }), rOn = o.minConf ? r : backtest(candles, meta, id, { ...o, minConf: 75 });
    const cmpRow = (lbl, x) => `<tr><td><b>${lbl}</b></td><td>${x.n}</td><td>${x.winRate.toFixed(0)}%</td><td class="${x.pf >= 1 ? 'up' : 'down'}">${isFinite(x.pf) ? x.pf.toFixed(2) : '∞'}</td><td>${x.maxDD.toFixed(1)}%</td><td class="${x.net >= 0 ? 'up' : 'down'}"><b>${fmtPct(x.netPct)}</b></td></tr>`;
    const impact = `<div class="card mt16"><div class="card-h"><div class="ico green">${ICONS('shield')}</div><h3>Final check impact</h3><span class="right tiny">${live ? 'REAL Binance candles' : $('#src').value === 'feed' ? 'current feed' : 'simulated'}</span></div>
      <div class="scroll-x"><table class="table"><thead><tr><th>Mode</th><th>Trades</th><th>Win rate</th><th>Profit factor</th><th>Max DD</th><th>Return</th></tr></thead><tbody>${cmpRow('Every signal (filter off)', rOff)}${cmpRow(`Final check ≥ ${o.minConf || 75}%`, rOn)}</tbody></table></div>
      <h3 class="mt16" style="font-size:14px">Does higher confidence really win more? (calibration)</h3>
      <div class="mt8">${rOff.calib.map(b => `<div class="bar-vote" style="grid-template-columns:130px 1fr 120px"><span>${b.label}</span><div class="track" style="overflow:hidden"><div style="position:absolute;inset:0 auto 0 0;width:${b.wr ?? 0}%;background:var(--accent);border-radius:8px"></div><div style="position:absolute;top:0;bottom:0;left:${100 / (1 + o.rr)}%;width:2px;background:var(--orange)"></div></div><span class="tiny mono">${b.n ? `${b.wr.toFixed(0)}% win · ${b.n} tr · ${b.avgR >= 0 ? '+' : ''}${b.avgR.toFixed(2)}R` : 'no trades'}</span></div>`).join('')}</div>
      <p class="tiny mt8">Orange line = break-even win rate for 1:${o.rr}. If the higher buckets aren't clearly better, the checks aren't adding edge on this data — that is exactly why you test instead of trusting. ${rOff.skipped ? '' : ''}Skipped by the filter: ${rOn.skipped} signals.</p></div>`;
    const tile = (k, v, cls = '') => `<div class="card stat"><div class="label">${k}</div><div class="value ${cls}" style="font-size:26px">${v}</div></div>`;
    $('#res').innerHTML = `<div class="grid g4 mt16 stagger">${tile('Net profit', fmtMoney(r.net, true), r.net >= 0 ? 'up' : 'down')}${tile('Return', fmtPct(r.netPct), r.net >= 0 ? 'up' : 'down')}${tile('Trades', r.n)}${tile('Win rate', r.winRate.toFixed(1) + '%')}${tile('Profit factor', isFinite(r.pf) ? r.pf.toFixed(2) : '∞', r.pf >= 1 ? 'up' : 'down')}${tile('Max drawdown', r.maxDD.toFixed(1) + '%', r.maxDD > 20 ? 'down' : '')}${tile('Avg trade', (r.avgR >= 0 ? '+' : '') + r.avgR.toFixed(2) + 'R', r.avgR >= 0 ? 'up' : 'down')}${tile('Final balance', fmtMoney(r.final))}</div>
      <div class="card mt16"><div class="card-h"><div class="ico">${ICONS('wave')}</div><h3>Equity curve</h3></div>${equitySVG([r.equity], 900, 220)}</div>
      <div class="card mt16"><div class="card-h"><div class="ico">${ICONS('candles')}</div><h3>Trades on chart</h3><span class="right tiny">drag left to scroll back in time</span></div><div class="chart-wrap" id="bt-chart"></div></div>
      <div class="card mt16"><div class="card-h"><div class="ico purple">${ICONS('brain')}</div><h3>What this means</h3></div><p class="muted">${verdictText(r)}</p></div>${impact}
      <div class="card mt16"><div class="card-h"><div class="ico">${ICONS('list')}</div><h3>Trade list</h3><span class="right tiny">${r.n} trades</span></div><div class="scroll-x" style="max-height:420px;overflow:auto"><table class="table"><thead><tr><th>#</th><th>Side</th><th>Entry</th><th>Exit</th><th>Size</th><th>P/L</th><th>R</th></tr></thead><tbody>${r.trades.map((t, k) => `<tr><td>${k + 1}</td><td><span class="tag ${t.side === 'buy' ? 'green' : 'red'}">${t.side.toUpperCase()}</span></td><td class="mono">${fmtPrice(meta, t.entry)}</td><td class="mono">${fmtPrice(meta, t.exit)}</td><td class="mono">${t.sizeLabel}</td><td class="${t.pnl >= 0 ? 'up' : 'down'}">${fmtMoney(t.pnl, true)}</td><td class="mono">${t.r >= 0 ? '+' : ''}${t.r.toFixed(2)}</td></tr>`).join('')}</tbody></table></div></div>`;
    ch?.destroy();
    ch = new CandleChart($('#bt-chart'), { overlays: STRAT[id].overlays, sub: STRAT[id].sub, count: 150, static: true });
    App.cleanups.push(() => ch.destroy());
    ch.setData(candles, meta);
    ch.markers = r.trades.flatMap(t => [{ t: candles[t.entryI].t, side: t.side }, { t: candles[t.exitI].t, side: t.side === 'buy' ? 'sell' : 'buy', label: t.win ? '✓' : '✗', color: t.win ? getComputedStyle(document.body).getPropertyValue('--green').trim() : getComputedStyle(document.body).getPropertyValue('--text3').trim() }]);
    ch.draw();
  };
  const all = () => {
    const { meta, candles } = data(), o = opts();
    const rows = STRATEGIES.map(s => ({ s, r: backtest(candles, meta, s.id, o) })).sort((a, b) => b.r.net - a.r.net);
    $('#res').innerHTML = `<div class="card mt16 fade-in"><div class="card-h"><div class="ico orange">${ICONS('trophy')}</div><h3>Strategy leaderboard — ${meta.sym}, ${candles.length} candles</h3></div><div class="scroll-x"><table class="table"><thead><tr><th>#</th><th>Strategy</th><th>Trades</th><th>Win rate</th><th>Profit factor</th><th>Max DD</th><th>Return</th><th></th></tr></thead><tbody>${rows.map(({ s, r }, k) => `<tr class="click" data-s="${s.id}"><td>${k + 1}</td><td><b>${s.name}</b><div class="tiny">${s.style}</div></td><td>${r.n}</td><td>${r.winRate.toFixed(0)}%</td><td class="${r.pf >= 1 ? 'up' : 'down'}">${isFinite(r.pf) ? r.pf.toFixed(2) : '∞'}</td><td>${r.maxDD.toFixed(1)}%</td><td class="${r.net >= 0 ? 'up' : 'down'}"><b>${fmtPct(r.netPct)}</b></td><td>${ICONS('arrowRight', 'style="width:16px;color:var(--text3)"')}</td></tr>`).join('')}</tbody></table></div><p class="tiny mt12">Change the data-set seed and run again: rankings shift. A strategy that only wins on one data set is probably luck — look for ones that are consistently okay.</p></div>`;
    $$('#res [data-s]').forEach(r => (r.onclick = () => { $('#s').value = r.dataset.s; go(); }));
  };
  $('#go').onclick = go; $('#all').onclick = all;
  go();
};
function verdictText(r) {
  if (r.n < 10) return `Only ${r.n} trades — far too few to judge. Use more history or a strategy that trades more often. You generally want 50–100+ trades before trusting statistics.`;
  const parts = [];
  parts.push(r.pf >= 1.3 ? `A profit factor of ${r.pf.toFixed(2)} means it made $${r.pf.toFixed(2)} for every $1 lost — a decent edge on this data.` : r.pf >= 1 ? `Profit factor ${r.pf.toFixed(2)} is barely above break-even; small changes in costs could flip it negative.` : `Profit factor below 1 (${r.pf.toFixed(2)}) — this strategy lost money on this data with these settings.`);
  parts.push(`It won ${r.winRate.toFixed(0)}% of trades. With your reward:risk, break-even win rate is about ${(100 / (1 + (r.trades[0]?.rr || 2))).toFixed(0)}%.`);
  parts.push(r.maxDD > 25 ? `The ${r.maxDD.toFixed(0)}% drawdown is painful — most people would quit during it. Consider lower risk.` : `Max drawdown ${r.maxDD.toFixed(1)}% is manageable.`);
  parts.push('Remember: simulated history is not the future. Test across several seeds and markets before trusting any strategy.');
  return parts.join(' ');
}

// ---------------- Practice (games) ----------------
Views.practice = el => {
  const mode = App.mode, G = Store.data.progress.game;
  el.innerHTML = `<section class="row wrap between"><div><h1 class="hero-title" style="font-size:clamp(30px,3.6vw,46px)">Practice <span class="grad">arena.</span></h1><p class="lead">Learn by doing. Read the chart, make a call, then watch the future unfold. The engine shows what it would have done.</p></div>
      <div class="game-score"><span class="chip">${ICONS('gamepad', 'style="width:14px"')} Played <b id="gp">${G.played}</b></span><span class="chip">${ICONS('target', 'style="width:14px"')} Accuracy <b id="ga">${G.played ? Math.round((G.correct / G.played) * 100) : 0}%</b></span><span class="chip">${ICONS('bolt', 'style="width:14px"')} Streak <b id="gs">${G.streak}</b> · best <b id="gb">${G.best}</b></span></div></section>
    <div class="mt16"><div class="seg" id="gm"><button data-g="predict" class="on">Predict the move</button><button data-g="regime">Name the regime</button><button data-g="risk">Size the trade</button></div></div>
    <div class="grid g-main mt16"><div class="card" style="position:relative"><div class="row between"><b id="g-title"></b><span class="tag" id="g-sym"></span></div><div class="chart-wrap mt12" id="g-chart" style="height:440px"></div><div id="pop"></div></div>
      <div class="grid" style="align-content:start"><div class="card" id="g-panel"></div><div class="card" id="g-explain"><div class="card-h"><div class="ico purple">${ICONS('brain')}</div><h3>Engine's take</h3></div><p class="tiny">Make your call first — the engine's analysis appears after.</p></div></div></div>`;
  const ch = App.chart($('#g-chart'), { overlays: ['ema21', 'ema50', 'ema200'], count: 130, static: true });
  let game = 'predict', round = null;
  const score = ok => {
    G.played++; if (ok) { G.correct++; G.streak++; G.best = Math.max(G.best, G.streak); } else G.streak = 0;
    Store.save(); $('#gp').textContent = G.played; $('#ga').textContent = Math.round((G.correct / G.played) * 100) + '%'; $('#gs').textContent = G.streak; $('#gb').textContent = G.best;
    $('#pop').innerHTML = `<div class="result-pop"><div class="${ok ? 'up' : 'down'}">${ok ? '✓ Nice call!' : '✗ Not this time'}</div></div>`; setTimeout(() => { const pp = $('#pop'); if (pp) pp.innerHTML = ''; }, 1400);
    if (ok) App.addXP(5, 'Practice');
  };
  const newRound = () => {
    const meta = MARKETS[mode][Math.floor(Math.random() * MARKETS[mode].length)];
    const seed = Math.floor(Math.random() * 1e9), { candles } = generateCandles(meta, 420, seed);
    const cut = 330;
    round = { meta, candles, cut, done: false };
    ch.opts.overlays = game === 'regime' ? ['ema50', 'ema200'] : ['ema21', 'ema50', 'ema200'];
    ch.opts.sub = null; ch.hlines = []; ch.markers = []; ch.zones = []; ch.offset = 0;
    ch.setData(candles, meta); ch.set('limit', cut);
    $('#g-sym').textContent = meta.sym;
    $('#g-explain').innerHTML = `<div class="card-h"><div class="ico purple">${ICONS('brain')}</div><h3>Engine's take</h3></div><p class="tiny">Make your call first — the engine's analysis appears after.</p>`;
    panel();
  };
  const explain = () => {
    const r = analyze(round.candles.slice(0, round.cut), round.meta);
    $('#g-explain').innerHTML = `<div class="card-h"><div class="ico purple">${ICONS('brain')}</div><h3>Engine's take</h3><span class="right tag ${r.score >= 25 ? 'green' : r.score <= -25 ? 'red' : ''}">${r.score > 0 ? '+' : ''}${r.score}</span></div><div class="gauge" style="max-width:200px">${gaugeSVG(r.score)}</div><p style="font-size:13.5px" class="mt8"><b>${r.regime.label}.</b> ${r.decision.text}</p><div class="checks">${[...r.trend.checks.slice(0, 3), ...r.momentum.checks.slice(0, 2)].map(c => `<div class="check ${c.pass === true ? 'pass' : c.pass === false ? 'fail' : 'neutral'}"><span class="ck">${ICONS(c.pass === true ? 'check' : c.pass === false ? 'x' : 'minus')}</span><span style="font-size:12.5px">${c.label}</span></div>`).join('')}</div>`;
    return r;
  };
  const reveal = (onDone) => {
    let k = round.cut; const t = setInterval(() => { k += 1; ch.set('limit', k); if (k >= round.cut + 40) { clearInterval(t); onDone && onDone(); } }, 45);
    App.cleanups.push(() => clearInterval(t));
  };
  const panel = () => {
    const P = $('#g-panel');
    if (game === 'predict') {
      $('#g-title').textContent = 'Where does price go in the next 40 candles?';
      P.innerHTML = `<div class="card-h"><div class="ico">${ICONS('target')}</div><h3>Your call</h3></div><p class="tiny">If you buy or sell, a trade opens with stop = 1.5 × ATR and target = 2× that. Skip if there's no clear setup — skipping when the engine sees no edge counts as a correct call.</p>
        <div class="grid g3 mt12"><button class="btn green" data-c="buy">${ICONS('arrowUp')} Buy</button><button class="btn" data-c="skip">Skip</button><button class="btn red" data-c="sell">${ICONS('arrowDown')} Sell</button></div><div id="g-res" class="mt12"></div>`;
      $$('[data-c]', P).forEach(b => (b.onclick = () => {
        if (round.done) return; round.done = true;
        const c = b.dataset.c, x = buildCtx(round.candles.slice(0, round.cut)), atr = x.atr[x.atr.length - 1], entry = round.candles[round.cut - 1].c;
        const r = explain();
        if (c === 'skip') {
          const ok = Math.abs(r.score) < 25;
          reveal(() => { score(ok); $('#g-res').innerHTML = `<p class="tiny">${ok ? 'The engine also saw no edge here — good discipline.' : `The engine saw a ${r.score > 0 ? 'bullish' : 'bearish'} lean (${r.score}). Look at the checklist.`}</p><button class="btn primary block mt12" id="nx">Next chart ${ICONS('arrowRight')}</button>`; $('#nx').onclick = newRound; });
          return;
        }
        const plan = tradePlan(round.meta, c, entry, atr, 10000, 1, 2);
        const col = n => getComputedStyle(document.body).getPropertyValue(n).trim();
        ch.hlines = [{ price: plan.entry, color: col('--accent'), label: c.toUpperCase() }, { price: plan.sl, color: col('--red'), label: 'SL', fit: true }, { price: plan.tp, color: col('--green'), label: 'TP', fit: true }];
        ch.markers = [{ t: round.candles[round.cut - 1].t, side: c }];
        let outcome = 'open';
        for (let k = round.cut; k < round.cut + 40; k++) { const bb = round.candles[k]; const sl = c === 'buy' ? bb.l <= plan.sl : bb.h >= plan.sl, tp = c === 'buy' ? bb.h >= plan.tp : bb.l <= plan.tp; if (sl) { outcome = 'loss'; break; } if (tp) { outcome = 'win'; break; } }
        if (outcome === 'open') { const last = round.candles[round.cut + 39].c; outcome = (last - entry) * (c === 'buy' ? 1 : -1) > 0 ? 'win-open' : 'loss-open'; }
        reveal(() => {
          const ok = outcome.startsWith('win'); score(ok);
          $('#g-res').innerHTML = `<p style="font-size:14px"><b class="${ok ? 'up' : 'down'}">${{ win: 'Target hit! +2R', loss: 'Stopped out. −1R', 'win-open': 'In profit after 40 candles (target not reached)', 'loss-open': 'In loss after 40 candles (stop not reached)' }[outcome]}</b></p><p class="tiny mt8">Even perfect analysis loses sometimes — what matters is being right more often than the break-even rate and keeping losses small.</p><button class="btn primary block mt12" id="nx">Next chart ${ICONS('arrowRight')}</button>`;
          $('#nx').onclick = newRound;
        });
      }));
    } else if (game === 'regime') {
      $('#g-title').textContent = 'What kind of market is this right now?';
      P.innerHTML = `<div class="card-h"><div class="ico">${ICONS('wave')}</div><h3>Name the regime</h3></div><p class="tiny">Look at the last ~50 candles: highs & lows, EMA 50 (orange) vs EMA 200 (purple).</p><div class="grid mt12"><button class="btn" data-c="up">${ICONS('arrowUp')} Uptrend</button><button class="btn" data-c="range">${ICONS('swap')} Range / sideways</button><button class="btn" data-c="down">${ICONS('arrowDown')} Downtrend</button></div><div id="g-res" class="mt12"></div>`;
      $$('[data-c]', P).forEach(b => (b.onclick = () => {
        if (round.done) return; round.done = true;
        const r = explain(), adx = r.regime.adx, slope = r.regime.slope;
        const truth = adx < 20 || Math.abs(slope) < 0.6 ? 'range' : slope > 0 ? 'up' : 'down';
        const ok = b.dataset.c === truth; score(ok);
        b.classList.add(ok ? 'green' : 'red');
        $('#g-res').innerHTML = `<p style="font-size:14px">Answer: <b>${{ up: 'Uptrend', down: 'Downtrend', range: 'Range' }[truth]}</b></p><p class="tiny mt8">ADX ${adx.toFixed(1)} (${adx > 23 ? 'strong trend' : adx < 18 ? 'weak/no trend' : 'moderate'}) and EMA 50 slope ${slope.toFixed(2)} ATR over 10 candles. ${truth === 'range' ? 'Ranges favour RSI / Bollinger strategies.' : 'Trends favour crossover, pullback and breakout strategies.'}</p><button class="btn primary block mt12" id="nx">Next chart ${ICONS('arrowRight')}</button>`;
        $('#nx').onclick = newRound;
      }));
    } else {
      const x = buildCtx(round.candles.slice(0, round.cut)), atr = x.atr[x.atr.length - 1], meta = round.meta;
      const bal = [2000, 5000, 10000, 25000][Math.floor(Math.random() * 4)], risk = [0.5, 1, 2][Math.floor(Math.random() * 3)];
      const plan = tradePlan(meta, 'buy', round.candles[round.cut - 1].c, atr, bal, risk, 2);
      const col = n => getComputedStyle(document.body).getPropertyValue(n).trim();
      ch.hlines = [{ price: plan.entry, color: col('--accent'), label: 'ENTRY' }, { price: plan.sl, color: col('--red'), label: 'SL', fit: true }]; ch.draw();
      $('#g-title').textContent = 'Calculate the correct position size';
      const unit = meta.crypto ? meta.sym.replace('USDT', '') : 'lots';
      const stopTxt = meta.crypto ? `$${plan.slDist.toFixed(meta.digits)} per coin` : `${plan.slPips.toFixed(1)} pips (pip value $${meta.pipValue}/lot)`;
      P.innerHTML = `<div class="card-h"><div class="ico">${ICONS('shield')}</div><h3>Size the trade</h3></div><div class="readout" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="card" style="padding:10px"><div class="tiny">Balance</div><b>${fmtMoney(bal)}</b></div><div class="card" style="padding:10px"><div class="tiny">Risk</div><b>${risk}%</b></div><div class="card" style="padding:10px;grid-column:span 2"><div class="tiny">Stop distance</div><b>${stopTxt}</b></div></div><div class="field mt12"><label>Your answer (${unit})</label><input class="input" id="ans" type="number" step="any" placeholder="e.g. 0.25"></div><button class="btn primary block mt12" id="chk">Check</button><div id="g-res" class="mt12"></div>`;
      $('#chk').onclick = () => {
        if (round.done) return;
        const v = +$('#ans').value; if (!v) return; round.done = true;
        const truth = meta.crypto ? (bal * risk / 100) / plan.slDist : (bal * risk / 100) / (plan.slPips * meta.pipValue);
        const ok = Math.abs(v - truth) / truth < 0.1; score(ok);
        $('#g-res').innerHTML = `<p style="font-size:14px">Correct size ≈ <b>${meta.crypto ? truth.toPrecision(4) : truth.toFixed(2)} ${unit}</b></p><p class="tiny mt8">${meta.crypto ? `Risk $ ${(bal * risk / 100).toFixed(2)} ÷ stop $${plan.slDist.toFixed(meta.digits)}` : `Risk $${(bal * risk / 100).toFixed(2)} ÷ (${plan.slPips.toFixed(1)} pips × $${meta.pipValue})`}. Within 10% counts as correct.</p><button class="btn primary block mt12" id="nx">Next ${ICONS('arrowRight')}</button>`;
        $('#nx').onclick = newRound; explain();
      };
    }
  };
  $$('#gm button').forEach(b => (b.onclick = () => { game = b.dataset.g; $$('#gm button').forEach(x => x.classList.toggle('on', x === b)); newRound(); }));
  newRound();
};

window.addEventListener('DOMContentLoaded', () => App.init());
