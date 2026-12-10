/* ============================================================
   Pro layer — what separates a beginner from a pro:
   1) Pro Skills unit: order types, trade management, news &
      fundamentals, trading plan, testing properly, the pro path
   2) Chart Replay trainer: trade unseen history candle by candle
   3) Trading plan + pre-trade checklist (gates manual trades)
   4) Pro Readiness scorecard: measurable, honest milestones
   ============================================================ */

// ---------------- 1. new animated scenes ----------------
(() => {
  const G = 'var(--green)', R = 'var(--red)', A = 'var(--accent)', T = 'var(--text)', T2 = 'var(--text2)', T3 = 'var(--text3)', Y = 'var(--yellow)', O = 'var(--orange)', P = 'var(--purple)';
  const svg = i => `<svg viewBox="0 0 400 220" class="scene">${i}</svg>`;
  const tx = (x, y, s, f = T2, z = 13, w = 600) => `<text x="${x}" y="${y}" fill="${f}" font-size="${z}" font-weight="${w}" text-anchor="middle">${s}</text>`;
  const fade = b => `<animate attributeName="opacity" from="0" to="1" begin="${b}s" dur=".4s" fill="freeze"/>`;
  Object.assign(SCENES, {
    orders: () => svg(`<polyline points="30,110 70,130 110,150 150,160 190,140 230,110 270,80 310,60 370,50" fill="none" stroke="${T2}" stroke-width="3" stroke-dasharray="420" stroke-dashoffset="420"><animate attributeName="stroke-dashoffset" from="420" to="0" dur="3s" fill="freeze"/></polyline>
      <line x1="30" x2="370" y1="155" y2="155" stroke="${G}" stroke-dasharray="5 4"/><text x="372" y="152" fill="${G}" font-size="11" font-weight="700" text-anchor="end">BUY LIMIT (cheaper)</text>
      <line x1="30" x2="370" y1="75" y2="75" stroke="${O}" stroke-dasharray="5 4"/><text x="372" y="70" fill="${O}" font-size="11" font-weight="700" text-anchor="end">BUY STOP (breakout)</text>
      <g opacity="0">${fade(0.2)}<circle cx="30" cy="110" r="7" fill="${A}"/>${tx(30, 98, 'Market', A, 11, 700)}</g>
      <g opacity="0">${fade(1.3)}<circle cx="140" cy="157" r="7" fill="${G}"/>${tx(140, 180, 'filled ✓', G, 11, 700)}</g>
      <g opacity="0">${fade(2.5)}<circle cx="282" cy="74" r="7" fill="${O}"/>${tx(282, 100, 'filled ✓', O, 11, 700)}</g>
      ${tx(200, 210, 'Market = now · Limit = better price · Stop = after a breakout', T, 12.5, 700)}`),
    trailing: () => svg(`<polyline points="30,170 80,150 110,158 150,125 180,132 220,100 250,108 290,70 320,80 360,45" fill="none" stroke="${G}" stroke-width="3.5" stroke-dasharray="420" stroke-dashoffset="420"><animate attributeName="stroke-dashoffset" from="420" to="0" dur="3.5s" fill="freeze"/></polyline>
      <polyline points="30,190 110,190 110,172 180,172 180,148 250,148 250,120 320,120 320,96 370,96" fill="none" stroke="${R}" stroke-width="2.5" stroke-dasharray="520" stroke-dashoffset="520"><animate attributeName="stroke-dashoffset" from="520" to="0" dur="3.5s" fill="freeze"/></polyline>
      ${tx(300, 140, 'stop moves up →', R, 12, 700)}${tx(200, 26, 'Trailing stop: the stop follows price up', T, 15, 700)}${tx(200, 212, 'Lock in profit, let winners run', T2, 12.5)}`),
    breakeven: () => svg(`<line x1="30" x2="370" y1="120" y2="120" stroke="${A}" stroke-width="2"/>${tx(50, 112, 'Entry', A, 11, 700)}
      <line x1="30" x2="370" y1="175" y2="175" stroke="${R}" stroke-width="2" stroke-dasharray="5 4"><animate attributeName="y1" values="175;175;120" keyTimes="0;.55;.75" dur="4s" fill="freeze"/><animate attributeName="y2" values="175;175;120" keyTimes="0;.55;.75" dur="4s" fill="freeze"/></line>
      <polyline points="30,120 90,110 140,95 190,80 230,70" fill="none" stroke="${G}" stroke-width="3.5" stroke-dasharray="230" stroke-dashoffset="230"><animate attributeName="stroke-dashoffset" from="230" to="0" dur="2.2s" fill="freeze"/></polyline>
      <g opacity="0">${fade(3)}<rect x="240" y="130" width="140" height="32" rx="16" fill="${G}"/>${tx(310, 151, 'Can\'t lose now', '#fff', 13, 800)}</g>
      ${tx(200, 30, 'Break-even: move the stop to your entry', T, 15, 700)}${tx(200, 208, 'once price has moved 1R in your favour', T2, 12.5)}`),
    rates: () => svg(`<path d="M60 175 h120 v-80 l-60 -35 l-60 35z" fill="var(--card-hi)" stroke="${T3}" stroke-width="2"/>${[75, 105, 135, 165].map(x => `<rect x="${x - 6}" y="105" width="12" height="60" fill="${T3}"/>`).join('')}${tx(120, 195, 'Central bank', T2, 12, 700)}
      <g>${tx(120, 60, '%', Y, 26, 800)}<animateTransform attributeName="transform" type="translate" values="0,10;0,-10;0,10" dur="2.4s" repeatCount="indefinite"/></g>
      <g><circle cx="300" cy="120" r="34" fill="${G}"/>${tx(300, 131, '$', '#fff', 32, 800)}<animateTransform attributeName="transform" type="translate" values="0,20;0,-20;0,20" dur="2.4s" repeatCount="indefinite"/></g>
      ${tx(300, 200, 'Higher rates → stronger currency', T, 12.5, 700)}${tx(200, 26, 'Interest rates drive currencies', T, 15, 700)}`),
    plan: () => svg(`<rect x="120" y="20" width="160" height="185" rx="16" fill="var(--card-hi)" stroke="${T3}" stroke-width="2"/><rect x="170" y="12" width="60" height="18" rx="6" fill="${T3}"/>
      ${['Which markets?', 'Which setup?', 'Risk 1% max', 'Max 3 trades/day', 'Stop after −3%'].map((t, k) => `<g opacity="0">${fade(0.4 + k * 0.45)}<circle cx="145" cy="${58 + k * 30}" r="9" fill="${G}"/><path d="M140 ${58 + k * 30} l4 4 l7 -8" stroke="#fff" stroke-width="2.4" fill="none"/><text x="162" y="${63 + k * 30}" fill="${T}" font-size="12.5" font-weight="600">${t}</text></g>`).join('')}`),
    overfit: () => svg(`${[[50, 150], [80, 120], [110, 140], [140, 100], [170, 115], [200, 85], [230, 105], [260, 70], [290, 90], [320, 60], [350, 75]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${A}"/>`).join('')}
      <polyline points="50,150 80,120 110,140 140,100 170,115 200,85 230,105 260,70 290,90 320,60 350,75" fill="none" stroke="${R}" stroke-width="2.5" stroke-dasharray="400" stroke-dashoffset="400"><animate attributeName="stroke-dashoffset" from="400" to="0" dur="1.6s" fill="freeze"/></polyline>
      <line x1="50" y1="145" x2="350" y2="62" stroke="${G}" stroke-width="3" opacity="0">${fade(1.8)}</line>
      ${tx(130, 185, 'Over-fitted: perfect on the past', R, 12, 700)}${tx(290, 185, 'Simple: works on new data', G, 12, 700)}${tx(200, 26, 'Too many rules = fake results', T, 15, 700)}`),
    routine: () => svg(`<g transform="translate(200,120)"><circle r="78" fill="none" stroke="var(--card-hi)" stroke-width="14"/>${[['Check news', -90, Y], ['Mark levels', -18, A], ['Wait for setup', 54, G], ['Journal', 126, P], ['Weekly review', 198, O]].map(([t, a, c], k) => { const r = (a * Math.PI) / 180, x = Math.cos(r) * 78, y = Math.sin(r) * 78; return `<g opacity="0">${fade(0.3 + k * 0.5)}<circle cx="${x}" cy="${y}" r="11" fill="${c}"/><text x="${x * 1.42}" y="${y * 1.32 + 4}" fill="${T}" font-size="11.5" font-weight="700" text-anchor="middle">${t}</text></g>`; }).join('')}
      <line y2="-56" stroke="${T}" stroke-width="3" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="6s" repeatCount="indefinite"/></line><circle r="6" fill="${T}"/></g>`),
  });
  Object.assign(STORIES, {
    'order-types': [['orders', 'Three ways to enter', 'Market order: buy right now. Limit order: buy only if price drops to a better level. Stop order: buy only if price breaks higher.']],
    'trade-mgmt': [['breakeven', 'Make the trade risk-free', 'When price moves 1R your way, many pros move the stop to the entry. Worst case now: zero.'], ['trailing', 'Let winners run', 'A trailing stop climbs behind price. You keep most of a big move instead of exiting too early.']],
    fundamentals: [['rates', 'Why currencies really move', 'Money flows to countries with higher interest rates. When a central bank raises rates, its currency usually gets stronger.'], ['news', 'News = sudden jumps', 'Jobs, inflation and rate news can move price 50 pips in seconds. Pros either plan for it or stay out.']],
    'trading-plan': [['plan', 'Pros trade a written plan', 'What you trade, when, which setup, how much risk, and when you stop for the day. If it\'s not in the plan, you don\'t take it.']],
    'testing-right': [['overfit', 'Don\'t fool yourself', 'A strategy with 20 rules can look perfect on old charts and fail on new ones. Simple rules, many trades, tested on unseen data.']],
    'pro-routine': [['routine', 'A pro\'s day is boring', 'Check the news, mark the levels, wait for the setup, take it or skip it, write it in the journal. Review every week.'], ['journey', 'The pro path', 'Knowledge → hundreds of practice trades → a demo account with real rules → small real money. Your Pro Readiness card tracks it.']],
  });
})();

// ---------------- 1b. interactive demos ----------------
Demos.orders = el => {
  const rng = mulberry32(Date.now() % 1e6); let p = 100, hist = Array.from({ length: 60 }, () => (p += (rng() - 0.5) * 0.5));
  const orders = []; let msg = 'Place an order, then watch what happens.', timer;
  el.innerHTML = `<div class="demo-head"><b>Try the 3 order types</b><span class="tiny" id="om"></span></div><div id="osvg"></div>
    <div class="row wrap mt12"><button class="btn sm" data-o="market">${ICONS('bolt')} Market buy (now)</button><button class="btn sm green" data-o="limit">Buy limit (1.5 below)</button><button class="btn sm orange" data-o="stop">Buy stop (1.5 above)</button><button class="btn sm" data-o="clear">${ICONS('reset')} Clear</button></div>`;
  const draw = () => {
    const W = 600, H = 200, all = [...hist, ...orders.map(o => o.price)], lo = Math.min(...all) - 0.5, hi = Math.max(...all) + 0.5, y = v => 10 + (1 - (v - lo) / (hi - lo)) * (H - 20), x = i => (i / (hist.length - 1)) * (W - 120);
    let s = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block"><polyline points="${hist.map((v, i) => `${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="var(--text2)" stroke-width="2.2"/><circle cx="${x(hist.length - 1)}" cy="${y(p)}" r="5" fill="var(--accent)"/>`;
    for (const o of orders) { const col = o.type === 'limit' ? 'var(--green)' : o.type === 'stop' ? 'var(--orange)' : 'var(--accent)'; s += `<line x1="0" x2="${W - 120}" y1="${y(o.price)}" y2="${y(o.price)}" stroke="${col}" stroke-width="1.6" ${o.filled ? '' : 'stroke-dasharray="6 4"'}/><text x="${W - 114}" y="${y(o.price) + 4}" fill="${col}" font-size="12" font-weight="700">${o.type.toUpperCase()} ${o.filled ? '✓ filled' : 'waiting…'}</text>`; if (o.fx != null) s += `<circle cx="${x(o.fx)}" cy="${y(o.price)}" r="6" fill="${col}"/>`; }
    el.querySelector('#osvg').innerHTML = s + '</svg>'; el.querySelector('#om').textContent = msg;
  };
  const step = () => {
    if (!el.isConnected) return clearInterval(timer);
    const last = p; p += (rng() - 0.5) * 0.55; hist.push(p); if (hist.length > 60) { hist.shift(); orders.forEach(o => o.fx != null && o.fx--); }
    for (const o of orders) if (!o.filled && ((o.type === 'limit' && p <= o.price) || (o.type === 'stop' && p >= o.price))) { o.filled = true; o.fx = hist.length - 1; msg = o.type === 'limit' ? 'Limit filled: you bought cheaper than the price when you placed it.' : 'Stop filled: price broke higher, so you joined the breakout.'; }
    draw();
  };
  el.querySelectorAll('[data-o]').forEach(b => (b.onclick = () => {
    const t = b.dataset.o;
    if (t === 'clear') { orders.length = 0; msg = 'Cleared.'; }
    else if (t === 'market') { orders.push({ type: 'market', price: p, filled: true, fx: hist.length - 1 }); msg = 'Market order: filled instantly at the current price (plus spread).'; }
    else { orders.push({ type: t, price: t === 'limit' ? p - 1.5 : p + 1.5, filled: false }); msg = t === 'limit' ? 'Limit waits BELOW price — fills only if price dips there. It may never fill!' : 'Stop waits ABOVE price — fills only if price breaks up there.'; }
    draw();
  }));
  draw(); timer = setInterval(step, 450);
  return () => clearInterval(timer);
};

Demos.trailing = el => {
  el.innerHTML = `<div class="demo-head"><b>Same trade, 3 ways to exit</b><button class="btn sm" id="tr-re">${ICONS('reset')} New price path</button></div><div id="tsvg"></div><div class="calc-out mt12" id="tout"></div>`;
  let raf;
  const run = seed => {
    cancelAnimationFrame(raf);
    const rng = mulberry32(seed); let p = 100; const path = [100];
    for (let i = 0; i < 70; i++) { const drift = i < 45 ? 0.12 : -0.22; p += drift + (rng() - 0.5) * 0.9; path.push(p); }
    const entry = 100, risk = 1.5, sl0 = entry - risk, tp = entry + 2 * risk;
    const exits = { fixed: null, be: null, trail: null }; let beStop = sl0, trailStop = sl0, peak = entry;
    path.forEach((v, i) => {
      if (!exits.fixed && (v >= tp || v <= sl0)) exits.fixed = { i, v: v >= tp ? tp : sl0 };
      if (!exits.be) { if (v >= entry + risk) beStop = Math.max(beStop, entry); if (v <= beStop) exits.be = { i, v: beStop }; else if (v >= tp) exits.be = { i, v: tp }; }
      if (!exits.trail) { peak = Math.max(peak, v); trailStop = Math.max(trailStop, peak - risk * 1.2); if (v <= trailStop && i > 0) exits.trail = { i, v: trailStop }; }
    });
    for (const k in exits) if (!exits[k]) exits[k] = { i: path.length - 1, v: path[path.length - 1] };
    const W = 600, H = 220, lo = Math.min(...path, sl0) - 0.5, hi = Math.max(...path, tp) + 0.5, x = i => 10 + (i / path.length) * (W - 20), y = v => 10 + (1 - (v - lo) / (hi - lo)) * (H - 20);
    const trailLine = []; { let pk = entry, ts = sl0; path.forEach((v, i) => { pk = Math.max(pk, v); ts = Math.max(ts, pk - risk * 1.2); trailLine.push(ts); }); }
    const t0 = performance.now();
    const frame = now => {
      if (!el.isConnected) return;
      const n = Math.min(path.length, Math.floor((now - t0) / 70) + 2);
      let s = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">
        <line x1="0" x2="${W}" y1="${y(entry)}" y2="${y(entry)}" stroke="var(--accent)" stroke-width="1.4"/><line x1="0" x2="${W}" y1="${y(tp)}" y2="${y(tp)}" stroke="var(--green)" stroke-dasharray="5 4"/><line x1="0" x2="${W}" y1="${y(sl0)}" y2="${y(sl0)}" stroke="var(--red)" stroke-dasharray="5 4"/>
        <polyline points="${trailLine.slice(0, n).map((v, i) => `${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="var(--orange)" stroke-width="2"/>
        <polyline points="${path.slice(0, n).map((v, i) => `${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="var(--text)" stroke-width="2.4"/>`;
      const used = [];
      for (const [k, col, lab] of [['fixed', 'var(--green)', 'Fixed 2R'], ['be', 'var(--accent)', 'Break-even'], ['trail', 'var(--orange)', 'Trailing']]) if (exits[k].i < n) {
        const cx = x(exits[k].i), cy = y(exits[k].v); let ly = cy - 14;
        while (used.some(([ux, uy]) => Math.abs(ux - cx) < 70 && Math.abs(uy - ly) < 14)) ly -= 16;
        used.push([cx, ly]);
        s += `<circle cx="${cx}" cy="${cy}" r="7" fill="${col}" stroke="var(--bg)" stroke-width="2"/><text x="${cx}" y="${ly}" fill="${col}" font-size="11.5" font-weight="800" text-anchor="middle" paint-order="stroke" stroke="var(--bg)" stroke-width="3">${lab}</text>`;
      }
      el.querySelector('#tsvg').innerHTML = s + '</svg>';
      if (n >= path.length) {
        const R = v => ((v - entry) / risk);
        el.querySelector('#tout').innerHTML = [['Fixed target (2R)', exits.fixed], ['Break-even stop', exits.be], ['Trailing stop', exits.trail]].map(([l, e]) => `<div><span class="tiny">${l}</span><b class="${R(e.v) >= 0 ? 'up' : 'down'}">${R(e.v) >= 0 ? '+' : ''}${R(e.v).toFixed(1)}R</b></div>`).join('') + '<div class="tiny" style="flex-basis:100%;background:none;padding:0">No method wins every time — try a few price paths. Trailing shines in big trends; fixed targets win in choppy markets.</div>';
      } else raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  };
  el.querySelector('#tr-re').onclick = () => run(Math.floor(Math.random() * 1e6));
  run(7);
  return () => cancelAnimationFrame(raf);
};

// ---------------- 1c. Pro Skills unit ----------------
(() => {
  const KBx = (t, w) => KB(t, w);
  const unit = {
    id: 'fx-pro', title: 'Pro Skills', icon: 'trophy', desc: 'Order types, managing open trades, news & interest rates, a written plan, honest testing — the habits of professionals.',
    lessons: [
      { id: 'order-types', title: 'Order Types', mins: 4, demo: 'orders', intro: 'How to tell the broker exactly when to get you in.', body: `<ul><li><b>Market</b> — buy/sell right now at the current price.</li><li><b>Limit</b> — buy cheaper / sell higher than now. Waits for price to come to you. May never fill.</li><li><b>Stop</b> — buy above / sell below the current price. Used to join breakouts — and it's how a <b>stop loss</b> works.</li></ul>${KBx('Pros use limit orders at levels they planned, so they never chase price.')}`, quiz: [{ q: 'Price is 1.0850. You want to buy only if it dips to 1.0820. Which order?', opts: ['Buy limit', 'Buy stop', 'Market'], a: 0, exp: 'A buy limit waits below the current price.' }, { q: 'You want to buy only if price breaks above 1.0900. Which order?', opts: ['Buy limit', 'Buy stop'], a: 1, exp: 'A buy stop waits above price and triggers on the breakout.' }] },
      { id: 'trade-mgmt', title: 'Managing an Open Trade', mins: 5, demo: 'trailing', intro: 'Entry is 20% of the job. Exits are 80%.', body: `<p><b>Break-even:</b> after +1R, move the stop to the entry — the trade can no longer lose.</p><p><b>Trailing stop:</b> the stop follows price at a fixed distance, so a big trend pays you more.</p><p><b>Partial profit:</b> close half at +1R or +2R, let the rest run.</p>${KBx('Never move a stop FURTHER away to "give it room". That turns a small loss into a big one.', true)}`, quiz: [{ q: 'Your trade is +1R. What does "move to break-even" mean?', opts: ['Close the trade', 'Move the stop to your entry price', 'Double the size'], a: 1, exp: 'Worst case becomes zero.' }, { q: 'Price is near your stop. Should you move the stop further away?', opts: ['Yes, give it room', 'No — accept the planned loss'], a: 1, exp: 'Moving stops away is the #1 way small losses become account killers.' }] },
      { id: 'fundamentals', title: 'News & Interest Rates', mins: 5, demo: null, intro: 'Charts show WHAT price does. Fundamentals explain WHY.', body: `<ul><li><b>Interest rates</b> are the biggest driver: higher rates attract money → stronger currency.</li><li><b>Inflation (CPI)</b> high → the central bank may raise rates → currency often rises.</li><li><b>Jobs (NFP)</b> strong → economy healthy → currency often rises.</li></ul><p>Check the <a href="#tools">Tools → What moves the market</a> card and a real economic calendar before trading.</p>${KBx('Beginner rule: no new trades 15 minutes before and after red (high-impact) news.', true)}`, quiz: [{ q: 'A central bank surprises with a rate HIKE. Its currency usually…', opts: ['Strengthens', 'Weakens'], a: 0, exp: 'Higher rates attract investors.' }, { q: 'Big US jobs report in 5 minutes. A beginner should…', opts: ['Open a big trade', 'Wait until it has passed'], a: 1, exp: 'Spreads widen and price can jump both ways.' }] },
      { id: 'trading-plan', title: 'Your Trading Plan', mins: 4, demo: null, intro: 'If it isn\'t written down, it isn\'t a plan.', body: `<p>A plan answers: <b>what</b> you trade, <b>when</b>, <b>which setup</b>, <b>how much</b> you risk, <b>how many</b> trades per day, and <b>when you stop</b> for the day.</p><p>PipPilot turns your plan into a <b>checklist that appears before every manual trade</b>. Build yours in the Journal page.</p><p><a class="btn sm primary" href="#journal">${ICONS('pen')} Write my plan</a></p>`, quiz: [{ q: 'A setup looks great but isn\'t in your plan. A pro…', opts: ['Takes it anyway', 'Skips it and notes it for later review'], a: 1, exp: 'Consistency beats excitement. Review it on the weekend and update the plan if it keeps appearing.' }] },
      { id: 'testing-right', title: 'Testing a Strategy Honestly', mins: 5, demo: null, intro: 'The easiest person to fool is yourself.', body: `<ul><li><b>Sample size:</b> 20 trades prove nothing. Aim for 100+.</li><li><b>Over-fitting:</b> adding rules until the past looks perfect. It won't work on new data.</li><li><b>Costs:</b> always test with spread, slippage and commission (the Real-like account does this).</li><li><b>Forward test:</b> after a backtest, run it live on a demo for weeks before risking money.</li></ul>${KBx('Use Practice → Chart replay to test YOUR decisions on charts you have never seen.')}`, quiz: [{ q: 'A strategy made +80% over 15 trades in a backtest. Is it proven?', opts: ['Yes', 'No — far too few trades'], a: 1, exp: 'Luck dominates small samples.' }, { q: 'What is over-fitting?', opts: ['Tuning rules until the past looks perfect', 'Using a stop loss'], a: 0, exp: 'It fits noise, not a real edge.' }] },
      { id: 'pro-routine', title: 'The Pro Routine & Path', mins: 4, demo: null, intro: 'Pros are boring on purpose.', body: `<ol><li><b>Before:</b> check the calendar, mark key levels on H4/H1.</li><li><b>During:</b> only take setups from your plan. Use the checklist.</li><li><b>After:</b> journal every trade — feelings included.</li><li><b>Weekly:</b> review the journal; change ONE thing at a time.</li></ol><p>Your <b>Pro Readiness</b> card (Home page) tracks the measurable milestones: knowledge, practice reps, positive results in replay, discipline, and demo proof.</p>${KBx('No app can make you a pro by itself. Hundreds of planned, journaled trades can.', true)}`, quiz: [{ q: 'What should you change after a bad week?', opts: ['Everything', 'One thing at a time, based on the journal'], a: 1, exp: 'Changing everything means you never learn what worked.' }] },
    ],
  };
  const i = ACADEMY.forex.findIndex(m => m.id === 'fx-bots');
  ACADEMY.forex.splice(i < 0 ? ACADEMY.forex.length : i, 0, unit);
})();

// ---------------- 2. Chart Replay trainer ----------------
const Replay = {
  mount(host) {
    const mode = App.mode, P = Store.data.progress; P.replay ??= { sessions: 0, trades: [], best: null };
    const meta = MARKETS[mode][Math.floor(Math.random() * MARKETS[mode].length)];
    const seed = Math.floor(Math.random() * 1e9), all = generateCandles(meta, 900, seed).candles;
    let cur = 260, pos = null, rr = 2, auto = null, sess = [], ended = false;
    const END = 260 + 260;
    host.innerHTML = `<div class="grid g-main"><div class="card"><div class="row between wrap"><div><b>Chart replay</b> <span class="tag">${meta.sym} · unknown date</span></div><span class="tiny" id="rp-left"></span></div>
        <div class="chart-wrap mt12" id="rp-chart" style="height:430px"></div>
        <div class="row wrap mt12 rp-ctl"><button class="btn" id="rp-next">${ICONS('arrowRight')} Next candle</button><button class="btn" id="rp-play">${ICONS('play')} Auto</button><button class="btn" id="rp-skip">Skip 10</button><span class="spacer"></span><button class="btn red" id="rp-sell">${ICONS('arrowDown')} Sell</button><button class="btn green" id="rp-buy">${ICONS('arrowUp')} Buy</button><button class="btn hide" id="rp-close">${ICONS('x')} Close trade</button></div></div>
      <div class="grid" style="align-content:start">
        <div class="card"><b>How it works</b><p class="tiny mt8" style="line-height:1.5">A random piece of past price you have never seen. Move forward candle by candle. When you see a setup, Buy or Sell — stop goes 1.5 × ATR away, target at your R:R. Score in R, like pros.</p>
          <div class="row between mt12"><span class="tiny">Target</span><div class="seg" id="rp-rr">${[1.5, 2, 3].map(v => `<button data-v="${v}" class="${v === 2 ? 'on' : ''}">${v}R</button>`).join('')}</div></div>
          <button class="btn sm mt12" id="rp-hint">${ICONS('brain')} What does the engine see?</button><div id="rp-hintbox" class="tiny mt8"></div></div>
        <div class="card"><b>This session</b><div class="calc-out mt12" id="rp-stats"></div><div id="rp-eq" class="mt12"></div></div>
        <div class="card"><b>All-time replay</b><div class="calc-out mt12" id="rp-all"></div></div>
      </div></div>`;
    const ch = App.chart(host.querySelector('#rp-chart'), { overlays: ['ema21', 'ema50', 'levels'], count: 120 });
    const view = () => all.slice(0, cur + 1);
    const stats = arr => { const n = arr.length, w = arr.filter(t => t.r > 0).length, sum = arr.reduce((a, t) => a + t.r, 0); return { n, wr: n ? (w / n) * 100 : 0, sum, exp: n ? sum / n : 0 }; };
    const drawStats = () => {
      const s = stats(sess), A = stats(P.replay.trades);
      host.querySelector('#rp-stats').innerHTML = `<div><span class="tiny">Trades</span><b>${s.n}</b></div><div><span class="tiny">Win rate</span><b>${s.wr.toFixed(0)}%</b></div><div><span class="tiny">Total</span><b class="${s.sum >= 0 ? 'up' : 'down'}">${s.sum >= 0 ? '+' : ''}${s.sum.toFixed(1)}R</b></div>`;
      host.querySelector('#rp-all').innerHTML = `<div><span class="tiny">Trades</span><b>${A.n}</b></div><div><span class="tiny">Avg per trade</span><b class="${A.exp >= 0 ? 'up' : 'down'}">${A.exp >= 0 ? '+' : ''}${A.exp.toFixed(2)}R</b></div><div><span class="tiny">Sessions</span><b>${P.replay.sessions}</b></div>`;
      let eq = 0; const pts = [0, ...sess.map(t => (eq += t.r))];
      host.querySelector('#rp-eq').innerHTML = sess.length ? sparkline(pts, 300, 50) : '<div class="tiny">Your R curve appears here.</div>';
      host.querySelector('#rp-left').textContent = `${END - cur} candles left`;
    };
    const draw = () => {
      ch.setData(view(), meta);
      ch.hlines = pos ? [{ price: pos.entry, color: 'var(--accent)', label: 'Entry', fit: true }, { price: pos.sl, color: '#ff453a', label: 'Stop', fit: true }, { price: pos.tp, color: '#30d158', label: 'Target', fit: true }] : [];
      ch.markers = sess.map(t => ({ t: all[t.i].t, side: t.side, label: (t.r > 0 ? '+' : '') + t.r.toFixed(1) + 'R' }));
      if (pos) ch.markers.push({ t: all[pos.i].t, side: pos.side, label: 'open' });
      ch.draw();
      host.querySelector('#rp-buy').classList.toggle('hide', !!pos); host.querySelector('#rp-sell').classList.toggle('hide', !!pos); host.querySelector('#rp-close').classList.toggle('hide', !pos);
      drawStats();
    };
    const closePos = (exit, why) => {
      const r = ((exit - pos.entry) * (pos.side === 'buy' ? 1 : -1)) / Math.abs(pos.entry - pos.sl);
      const t = { side: pos.side, r: +r.toFixed(2), i: pos.i }; sess.push(t); P.replay.trades.push({ r: t.r, t: Date.now() }); if (P.replay.trades.length > 2000) P.replay.trades.shift();
      Store.save(); toast(`${why}: ${r >= 0 ? '+' : ''}${r.toFixed(1)}R`, r >= 0 ? 'check' : 'x', r >= 0 ? 'green' : 'red'); pos = null;
    };
    const advance = () => {
      if (ended) return;
      if (cur >= END) return finish();
      cur++; const c = all[cur];
      if (pos) {
        const hitSL = pos.side === 'buy' ? c.l <= pos.sl : c.h >= pos.sl, hitTP = pos.side === 'buy' ? c.h >= pos.tp : c.l <= pos.tp;
        if (hitSL) closePos(pos.sl, 'Stop hit'); else if (hitTP) closePos(pos.tp, 'Target hit');
      }
      draw();
    };
    const open = side => {
      const c = view(), x = buildCtx(c), i = c.length - 1, atr = x.atr[i], e = c[i].c, d = 1.5 * atr;
      pos = { side, i, entry: e, sl: side === 'buy' ? e - d : e + d, tp: side === 'buy' ? e + d * rr : e - d * rr };
      draw();
    };
    const finish = () => {
      if (ended) return; ended = true;
      if (pos) closePos(all[cur].c, 'Session end');
      clearInterval(auto); auto = null; P.replay.sessions++; Store.save();
      const s = stats(sess);
      host.querySelector('#rp-chart').insertAdjacentHTML('beforeend', `<div class="rp-done"><div class="card" style="text-align:center"><h2>Session done</h2><p class="muted mt8">${s.n} trades · ${s.wr.toFixed(0)}% win rate · <b class="${s.sum >= 0 ? 'up' : 'down'}">${s.sum >= 0 ? '+' : ''}${s.sum.toFixed(1)}R</b></p><p class="tiny mt8">${s.n < 3 ? 'Tip: take more setups so the result means something.' : s.sum > 0 ? 'Good! Now do it 20 more times — consistency is the goal.' : 'Losing sessions are normal. Check: did you follow your plan?'}</p><button class="btn primary mt16" id="rp-again">New chart</button></div></div>`);
      host.querySelector('#rp-again').onclick = () => Replay.mount(host);
      App.addXP(Math.min(30, 8 + s.n * 2), 'Replay session');
    };
    host.querySelector('#rp-next').onclick = advance;
    host.querySelector('#rp-skip').onclick = () => { for (let k = 0; k < 10; k++) advance(); };
    host.querySelector('#rp-play').onclick = e => { if (auto) { clearInterval(auto); auto = null; e.currentTarget.innerHTML = `${ICONS('play')} Auto`; } else { auto = setInterval(() => { if (!host.isConnected) return clearInterval(auto); advance(); }, 450); e.currentTarget.innerHTML = `${ICONS('pause')} Pause`; } };
    host.querySelector('#rp-buy').onclick = () => open('buy');
    host.querySelector('#rp-sell').onclick = () => open('sell');
    host.querySelector('#rp-close').onclick = () => { closePos(all[cur].c, 'Closed'); draw(); };
    host.querySelectorAll('#rp-rr button').forEach(b => (b.onclick = () => { rr = +b.dataset.v; host.querySelectorAll('#rp-rr button').forEach(x => x.classList.toggle('on', x === b)); }));
    host.querySelector('#rp-hint').onclick = () => {
      const a = analyze(view(), meta, { balance: 10000, riskPct: 1, rr });
      host.querySelector('#rp-hintbox').innerHTML = `Market: ${a.regime?.label || '—'} · engine leans <b>${a.decision.lean || 'neutral'}</b>${a.decision.side ? ` and would <b>${a.decision.side.toUpperCase()}</b> (${a.decision.confidence}% ${a.decision.grade})` : ' but would <b>wait</b>'}`;
    };
    const key = e => { if (!host.isConnected) return removeEventListener('keydown', key); if (e.target.matches('input,textarea,select')) return; if (e.key === 'ArrowRight') { e.preventDefault(); advance(); } if (e.key === 'b') !pos && open('buy'); if (e.key === 's') !pos && open('sell'); };
    addEventListener('keydown', key); App.cleanups.push(() => { clearInterval(auto); removeEventListener('keydown', key); });
    draw();
  },
};
(() => {
  const base = Views.practice;
  Views.practice = (el, args) => {
    base(el, args);
    const seg = $('#gm', el); if (!seg) return;
    seg.insertAdjacentHTML('beforeend', `<button data-g="replay">${ICONS('play', 'style="width:13px;vertical-align:-2px"')} Chart replay (pro)</button>`);
    const grid = seg.parentElement.nextElementSibling, host = document.createElement('div'); host.className = 'mt16 hide'; grid.after(host);
    seg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      const rep = b.dataset.g === 'replay';
      seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      grid.classList.toggle('hide', rep); host.classList.toggle('hide', !rep);
      if (rep && !host.childElementCount) Replay.mount(host);
    }, true));
    if (args[0] === 'replay') seg.querySelector('[data-g=replay]').click();
  };
})();

// ---------------- 3. Trading plan + pre-trade checklist ----------------
const Plan = {
  get p() { return (Store.data.plan ??= { on: false, markets: 'EURUSD, GBPUSD, XAUUSD', hours: 'London & New York (07:00–16:00 UTC)', setups: 'Trend pullback, Breakout', risk: 1, maxTrades: 3, maxLoss: 3, checklist: ['The trend on H1/H4 agrees with my trade', 'This setup is in my plan', 'No high-impact news in the next 15 minutes', 'My stop is behind a level, not random', 'I am calm — not trying to win back a loss'] }); },
  todayManual() { const d = new Date().toDateString(); return Store.data.forex.log.filter(e => e.kind === 'open' && /^You opened/.test(e.text) && new Date(e.t || 0).toDateString() === d).length; },
  card() {
    const p = this.p;
    return `<div class="card plan-card mb16"><div class="card-h"><div class="ico green">${ICONS('shield')}</div><h3>My trading plan</h3><span class="right row"><span class="tag ${p.on ? 'green' : ''}">${p.on ? 'Checklist ON' : 'Checklist off'}</span><button class="btn sm" id="pl-edit">${ICONS('pen')} ${p.on ? 'Edit' : 'Write my plan'}</button></span></div>
      ${p.on ? `<div class="plan-grid"><div><span class="tiny">Markets</span><b>${escapeHTML(p.markets)}</b></div><div><span class="tiny">When</span><b>${escapeHTML(p.hours)}</b></div><div><span class="tiny">Setups</span><b>${escapeHTML(p.setups)}</b></div><div><span class="tiny">Risk</span><b>${p.risk}% · max ${p.maxTrades} trades/day · stop at −${p.maxLoss}%</b></div></div>` : '<p class="tiny">Pros never trade without a written plan. Write yours in 2 minutes — PipPilot will show it as a checklist before every manual trade.</p>'}</div>`;
  },
  edit(after) {
    const p = this.p, bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal"><div class="row between"><h2 style="font-size:22px">My trading plan</h2><button class="icon-btn" id="x">${ICONS('x')}</button></div>
      <div class="form-grid mt16"><label>What I trade<input class="input" id="p-m" value="${escapeHTML(p.markets)}"></label><label>When I trade<input class="input" id="p-h" value="${escapeHTML(p.hours)}"></label><label>My setups<input class="input" id="p-s" value="${escapeHTML(p.setups)}"></label><label>Risk per trade (%)<input class="input" id="p-r" type="number" step="0.25" min="0.25" max="2" value="${p.risk}"></label><label>Max trades per day<input class="input" id="p-t" type="number" min="1" max="10" value="${p.maxTrades}"></label><label>Stop for the day after loss (%)<input class="input" id="p-l" type="number" step="0.5" min="1" max="10" value="${p.maxLoss}"></label></div>
      <h3 class="mt16" style="font-size:15px">My pre-trade checklist</h3><textarea class="input mt8" id="p-c" rows="6">${escapeHTML(p.checklist.join('\n'))}</textarea><div class="tiny mt8">One rule per line. You must tick all of them before a manual trade.</div>
      <div class="row mt16" style="justify-content:flex-end"><button class="btn primary" id="p-save">${ICONS('check')} Save plan & turn on checklist</button></div></div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove(); bg.querySelector('#x').onclick = close; bg.onclick = e => { if (e.target === bg) close(); };
    bg.querySelector('#p-save').onclick = () => {
      Object.assign(p, { on: true, markets: bg.querySelector('#p-m').value.trim(), hours: bg.querySelector('#p-h').value.trim(), setups: bg.querySelector('#p-s').value.trim(), risk: Math.min(2, Math.max(0.25, +bg.querySelector('#p-r').value || 1)), maxTrades: Math.max(1, +bg.querySelector('#p-t').value || 3), maxLoss: Math.max(1, +bg.querySelector('#p-l').value || 3), checklist: bg.querySelector('#p-c').value.split('\n').map(s => s.trim()).filter(Boolean) });
      Store.data.forex.settings.riskPct = p.risk; Store.save(); close(); toast('Plan saved — checklist will appear before manual trades', 'shield', 'green'); after?.();
    };
  },
  gate(side, go) {
    const p = this.p; if (!p.on || App.mode !== 'forex') return go();
    const n = this.todayManual(), over = n >= p.maxTrades, sym = App.sym.forex, inPlan = p.markets.toUpperCase().includes(sym);
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal" style="max-width:480px"><div class="row between"><h2 style="font-size:21px">Before you ${side.toUpperCase()} ${sym}</h2><button class="icon-btn" id="x">${ICONS('x')}</button></div>
      ${over ? `<div class="mt5-warn">${ICONS('warn')}<div>You already took <b>${n}</b> manual trades today. Your plan says max <b>${p.maxTrades}</b>.</div></div>` : ''}
      ${inPlan ? '' : `<div class="mt5-warn">${ICONS('warn')}<div><b>${sym}</b> is not in your plan's markets.</div></div>`}
      <div class="mt16 chk-list">${p.checklist.map((c, i) => `<label class="chk"><input type="checkbox" data-i="${i}"><span>${escapeHTML(c)}</span></label>`).join('')}</div>
      <div class="row mt16" style="justify-content:flex-end"><button class="btn" id="skip">Skip trade</button><button class="btn ${side === 'buy' ? 'green' : 'red'}" id="go" disabled>${side === 'buy' ? 'Buy' : 'Sell'}</button></div></div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove(), boxes = [...bg.querySelectorAll('input')], go2 = bg.querySelector('#go');
    boxes.forEach(b => (b.onchange = () => (go2.disabled = !boxes.every(x => x.checked))));
    bg.querySelector('#x').onclick = close; bg.querySelector('#skip').onclick = () => { close(); toast('Skipped. Not trading is a position too.', 'shield', 'accent'); };
    go2.onclick = () => { close(); go(); };
  },
};
(() => {
  const baseHome = Views.home;
  Views.home = (el, args) => {
    baseHome(el, args);
    ['buy', 'sell'].forEach(side => { const b = $('#' + side, el); if (!b) return; const orig = b.onclick; b.onclick = () => Plan.gate(side, () => orig.call(b)); });
    if (App.mode === 'forex') { const tgt = $('section', el) || el.firstElementChild; tgt?.insertAdjacentHTML('afterend', `<div class="mt24">${Readiness.card()}</div>`); $('#rd-open', el) && ($('#rd-open', el).onclick = () => Readiness.modal()); }
  };
  const baseJ = Views.journal;
  Views.journal = (el, args) => {
    baseJ(el, args);
    if (App.mode !== 'forex') return;
    const sec = el.querySelector('section') || el.firstElementChild; sec.insertAdjacentHTML('afterend', Plan.card());
    $('#pl-edit', el).onclick = () => Plan.edit(() => App.route());
  };
})();

// ---------------- 4. Pro Readiness ----------------
const Readiness = {
  items() {
    const P = Store.data.progress, fx = allLessons('forex'), done = fx.filter(l => P.done[l.id]).length, cps = Object.keys(P.checkpoints || {}).length;
    const rp = P.replay?.trades || [], rpExp = rp.length ? rp.reduce((a, t) => a + t.r, 0) / rp.length : 0;
    const notes = Store.data.forex.journal?.notes || {}, noted = Object.values(notes).filter(n => n && (n.emotion || n.plan != null || n.text));
    const followed = noted.filter(n => n.plan === true).length, judged = noted.filter(n => n.plan != null).length;
    const outside = (Store.data.forex.journal?.manual || []);
    const demoTrades = outside.length, demoR = outside.reduce((a, t) => a + (t.pnl || 0), 0);
    const clamp01 = v => Math.max(0, Math.min(1, v));
    return [
      { k: 'Knowledge', icon: 'book', p: clamp01(done / fx.length) * 0.8 + clamp01(cps / ACADEMY.forex.length) * 0.2, txt: `${done}/${fx.length} lessons · ${cps}/${ACADEMY.forex.length} checkpoints`, go: '#learn' },
      { k: 'Practice reps', icon: 'gamepad', p: clamp01(rp.length / 100), txt: `${rp.length}/100 chart-replay trades`, go: '#practice/replay' },
      { k: 'Edge in practice', icon: 'trophy', p: rp.length < 30 ? 0 : clamp01((rpExp + 0.1) / 0.3), txt: rp.length < 30 ? 'Needs 30+ replay trades' : `Average ${rpExp >= 0 ? '+' : ''}${rpExp.toFixed(2)}R per trade (goal +0.2R)`, go: '#practice/replay' },
      { k: 'Written plan', icon: 'shield', p: Plan.p.on ? 1 : 0, txt: Plan.p.on ? 'Plan written, checklist on' : 'No written plan yet', go: '#journal' },
      { k: 'Discipline', icon: 'pen', p: clamp01(noted.length / 30) * (judged ? 0.5 + 0.5 * clamp01((followed / judged - 0.5) / 0.3) : 0.5), txt: `${noted.length}/30 journaled trades${judged ? ` · plan followed ${Math.round((followed / judged) * 100)}%` : ''}`, go: '#journal' },
      { k: 'Demo proof', icon: 'link', p: clamp01(demoTrades / 50) * (demoR > 0 ? 1 : 0.5), txt: `${demoTrades}/50 broker-demo trades logged${demoTrades ? ` · ${demoR >= 0 ? 'profitable' : 'not yet profitable'}` : ''}`, go: '#journal' },
    ];
  },
  score() { const it = this.items(); return Math.round((it.reduce((a, x) => a + x.p, 0) / it.length) * 100); },
  card() {
    const s = this.score(), it = this.items();
    return `<div class="card rd-card mb16"><div class="row" style="gap:18px;flex-wrap:wrap"><div style="position:relative">${ring(s / 100, 76, s >= 80 ? 'var(--green)' : 'var(--accent)')}<b class="rd-num">${s}%</b></div><div style="flex:1;min-width:200px"><b style="font-size:17px">Pro readiness</b><div class="tiny">Measurable steps from beginner to consistent trader</div><div class="rd-mini mt8">${it.map(x => `<span title="${x.k}: ${x.txt}"><i style="width:${Math.round(x.p * 100)}%"></i></span>`).join('')}</div></div><button class="btn sm" id="rd-open">See my path ${ICONS('arrowRight')}</button></div></div>`;
  },
  modal() {
    const it = this.items(), s = this.score(), bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal"><div class="row between"><h2 style="font-size:23px">Pro readiness · ${s}%</h2><button class="icon-btn" id="x">${ICONS('x')}</button></div>
      <p class="muted mt8" style="font-size:14px">Being "pro" means a proven process, not a certificate. Each bar is something you can measure. Real money only makes sense when most bars are full — and even then, start small.</p>
      <div class="rd-list mt16">${it.map(x => `<a class="rd-row" href="${x.go}"><div class="ico ${x.p >= 1 ? 'green' : ''}">${ICONS(x.p >= 1 ? 'check' : x.icon)}</div><div style="flex:1"><div class="row between"><b>${x.k}</b><span class="tiny">${Math.round(x.p * 100)}%</span></div><div class="xp-bar"><i style="width:${x.p * 100}%"></i></div><div class="tiny mt4">${x.txt}</div></div>${ICONS('arrowRight', 'style="width:16px;color:var(--text3)"')}</a>`).join('')}</div>
      <div class="key-box warn mt16" style="margin-bottom:0">${ICONS('warn')}<p>Most retail traders lose money. A full bar here means you practised properly — not that profits are guaranteed.</p></div></div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove(); bg.onclick = e => { if (e.target === bg || e.target.closest('a')) close(); }; bg.querySelector('#x').onclick = close;
  },
};
