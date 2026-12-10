/* ============================================================
   Beginner learning system
   - Gamify: XP, daily goal, streak (with freezes), badges, profile
   - Learning path map (unlock lesson by lesson, stars, checkpoints)
   - Story player (animated slides that open each lesson)
   - Glossary + hover/tap definitions inside lessons
   - Review: spaced-repetition flashcards of missed questions & terms
   - Welcome onboarding + guided "first trade" coach
   ============================================================ */

// ---------------- Glossary ----------------
const GLOSSARY = [
  ['Forex', 'Short for foreign exchange: swapping one currency for another.', 'Changing euros into dollars at the airport is a forex trade.', 'what-is-forex'],
  ['Currency pair', 'Two currencies quoted against each other, like EUR/USD.', 'EUR/USD 1.0850 means 1 euro costs 1.0850 dollars.', 'pairs'],
  ['Base currency', 'The first currency in a pair — the one you are buying or selling.', 'In GBP/USD the base is GBP.', 'pairs'],
  ['Quote currency', 'The second currency in a pair — what the price is measured in.', 'In GBP/USD the quote is USD.', 'pairs'],
  ['Pip', 'The standard small step of price. For most pairs 0.0001, for JPY pairs 0.01.', '1.0850 → 1.0851 is one pip.', 'pips-lots'],
  ['Lot', 'The size of a trade. 1 standard lot = 100,000 units of the base currency.', '0.01 lot (micro) ≈ $0.10 per pip on EUR/USD.', 'pips-lots'],
  ['Leverage', 'Borrowed buying power from your broker that magnifies profits and losses.', '1:30 leverage lets $1,000 control $30,000.', 'leverage'],
  ['Margin', 'The deposit the broker locks while your trade is open.', '$1,000 margin for a $30,000 position at 1:30.', 'leverage'],
  ['Margin call', 'A warning that your losses are eating your margin; next comes a forced close.', 'Avoid it by risking small amounts per trade.', 'leverage'],
  ['Spread', 'The gap between the buy (ask) and sell (bid) price — the broker\'s fee.', 'Bid 1.08500 / Ask 1.08512 = 1.2 pip spread.', 'spread'],
  ['Bid', 'The price you can SELL at (the lower one).', '', 'spread'],
  ['Ask', 'The price you can BUY at (the higher one).', '', 'spread'],
  ['Slippage', 'Getting filled at a worse price than you clicked, usually in fast markets.', 'You click buy at 1.0850 but get 1.0852.', 'bot-vs-real'],
  ['Commission', 'A fixed fee some brokers charge per lot traded.', '$7 per lot round-trip.', 'bot-vs-real'],
  ['Long', 'Buying — profiting if price goes up.', '"I\'m long EUR/USD" = I bought it.', 'what-is-forex'],
  ['Short', 'Selling first — profiting if price goes down.', '"I\'m short gold" = I sold it.', 'what-is-forex'],
  ['Candlestick', 'A bar showing open, high, low and close for one period of time.', 'Green candle = price closed higher than it opened.', 'candles'],
  ['Wick', 'The thin line above or below a candle body showing the extreme prices.', 'A long lower wick means sellers were pushed back.', 'candles'],
  ['Timeframe', 'How much time each candle represents (M15 = 15 minutes, H4 = 4 hours).', '', 'timeframes'],
  ['Trend', 'The general direction of price — up, down or sideways.', 'Higher highs and higher lows = uptrend.', 'trends'],
  ['Uptrend', 'A market making higher highs and higher lows.', '', 'trends'],
  ['Downtrend', 'A market making lower highs and lower lows.', '', 'trends'],
  ['Range', 'A sideways market bouncing between a floor and a ceiling.', '', 'trends'],
  ['Support', 'A price "floor" where buyers stepped in before.', '', 'sr'],
  ['Resistance', 'A price "ceiling" where sellers appeared before.', '', 'sr'],
  ['Breakout', 'Price closing beyond a range or level, possibly starting a new move.', '', 'breakouts'],
  ['Moving average', 'The average of the last N closing prices, drawn as a line to show trend.', 'EMA 200 = long-term trend line.', 'ma'],
  ['EMA', 'Exponential moving average — a moving average that reacts faster to new prices.', '', 'ma'],
  ['RSI', 'Relative Strength Index: a 0–100 speedometer of price. >70 overbought, <30 oversold.', '', 'rsi'],
  ['MACD', 'An indicator showing momentum from the gap between two EMAs.', '', 'macd'],
  ['Bollinger Bands', 'Bands around price showing when it\'s unusually high or low.', '', 'bb'],
  ['ATR', 'Average True Range: how far price normally moves per candle. Used to place stops.', 'ATR 10 pips → stop ~15 pips away.', 'atr'],
  ['Volatility', 'How much and how fast price moves.', 'Crypto is far more volatile than EUR/USD.', 'atr'],
  ['Overbought', 'Price has risen very fast; it may pause or pull back.', 'RSI above 70.', 'rsi'],
  ['Oversold', 'Price has fallen very fast; it may bounce.', 'RSI below 30.', 'rsi'],
  ['Stop loss', 'An automatic order that closes your trade at a set loss so it can\'t grow.', '', 'one-percent'],
  ['Take profit', 'An automatic order that closes your trade when it reaches your target.', '', 'one-percent'],
  ['Risk:reward', 'How much you could lose vs gain on a trade.', 'Risk $100 to make $200 = 1:2.', 'expectancy'],
  ['Position size', 'How many lots/coins you trade — calculated so a stop loss costs a fixed % of your account.', '', 'one-percent'],
  ['Drawdown', 'The drop from your account\'s highest point.', '$10k → $8k = 20% drawdown.', 'drawdown'],
  ['Win rate', 'The percentage of trades that made money.', '', 'expectancy'],
  ['Expectancy', 'The average amount you expect to win or lose per trade over many trades.', '', 'expectancy'],
  ['Backtest', 'Testing a strategy on past prices to see how it would have done.', '', 'bot-vs-real'],
  ['Demo account', 'A broker account with fake money for practice.', '', 'going-live'],
  ['Broker', 'The company that gives you access to the market and executes your trades.', '', 'going-live'],
  ['Divergence', 'When price and an indicator (like RSI) disagree — a warning that momentum is fading.', '', 'divergence'],
  ['Fibonacci', 'Ratios (38.2%, 50%, 61.8%) used to estimate how far a pullback may go.', '', 'fibonacci'],
  ['Pullback', 'A temporary move against the trend before it continues.', '', 'trend_pullback'],
  ['Confluence', 'Several independent reasons pointing the same way — a stronger signal.', '', 'how-bots'],
  ['Liquidity', 'How easily something can be bought/sold without moving the price.', 'EUR/USD is very liquid.', 'sessions'],
  ['Session', 'The hours a major financial centre (Tokyo, London, New York) is open.', '', 'sessions'],
  ['Bitcoin', 'The first cryptocurrency, with a fixed maximum of 21 million coins.', '', 'c-what'],
  ['Blockchain', 'A shared, public record of transactions that is very hard to change.', '', 'c-what'],
  ['Stablecoin', 'A crypto token designed to stay at $1, like USDT or USDC.', '', 'c-what'],
  ['Liquidation', 'When an exchange force-closes a leveraged position because its margin is gone.', '', 'c-liq'],
  ['Seed phrase', 'The 12–24 secret words that control a crypto wallet. Never share it.', '', 'c-custody'],
].map(([t, d, ex, l]) => ({ t, d, ex, l }));
const GLOSS = Object.fromEntries(GLOSSARY.map(g => [g.t.toLowerCase(), g]));

// ---------------- Gamification ----------------
const BADGES = [
  { id: 'first_step', name: 'First Step', desc: 'Finish your first lesson', icon: 'book', test: P => Object.keys(P.done).length >= 1 },
  { id: 'curious', name: 'Curious Mind', desc: 'Finish 5 lessons', icon: 'spark', test: P => Object.keys(P.done).length >= 5 },
  { id: 'scholar', name: 'Scholar', desc: 'Finish 15 lessons', icon: 'brain', test: P => Object.keys(P.done).length >= 15 },
  { id: 'graduate', name: 'Forex Graduate', desc: 'Finish every forex lesson', icon: 'trophy', test: P => allLessons('forex').every(l => P.done[l.id]) },
  { id: 'quiz_whiz', name: 'Quiz Whiz', desc: 'Answer 20 questions right', icon: 'target', test: P => Object.keys(P.quiz).length >= 20 },
  { id: 'unit_master', name: 'Unit Master', desc: 'Pass a unit checkpoint', icon: 'shield', test: P => Object.keys(P.checkpoints || {}).length >= 1 },
  { id: 'streak3', name: 'On Fire', desc: '3-day learning streak', icon: 'bolt', test: P => (P.streak?.best || 0) >= 3 },
  { id: 'streak7', name: 'Unstoppable', desc: '7-day learning streak', icon: 'bolt', test: P => (P.streak?.best || 0) >= 7 },
  { id: 'first_trade', name: 'First Trade', desc: 'Place your first practice trade', icon: 'candles', test: () => ['forex', 'crypto'].some(m => Store.data[m].log.some(e => e.kind === 'open')) },
  { id: 'bot_boss', name: 'Bot Boss', desc: 'Let the bot close 10 trades', icon: 'bot', test: () => ['forex', 'crypto'].reduce((a, m) => a + Store.data[m].ideal.history.filter(t => t.strategy !== 'Manual').length, 0) >= 10 },
  { id: 'journaler', name: 'Self-Aware', desc: 'Write 5 journal entries', icon: 'pen', test: () => ['forex', 'crypto'].reduce((a, m) => a + Object.keys(Store.data[m].journal.notes).length, 0) >= 5 },
  { id: 'gamer', name: 'Chart Reader', desc: 'Play 25 practice rounds', icon: 'gamepad', test: P => P.game.played >= 25 },
  { id: 'reviewer', name: 'Memory Master', desc: 'Review 20 flashcards', icon: 'layers', test: P => (P.stats?.reviews || 0) >= 20 },
  { id: 'crypto_curious', name: 'Crypto Curious', desc: 'Finish a crypto lesson', icon: 'bitcoin', test: P => allLessons('crypto').some(l => P.done[l.id]) },
  { id: 'coached', name: 'Guided Pilot', desc: 'Finish the guided first trade', icon: 'plane', test: P => !!P.coached },
];

const Gamify = {
  day(d = new Date()) { return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; },
  P() {
    const P = Store.data.progress;
    P.streak ??= { count: 0, best: 0, last: null, freezes: 1 }; P.daily ??= { date: null, xp: 0 }; P.goal ??= 30;
    P.badges ??= {}; P.review ??= {}; P.story ??= {}; P.checkpoints ??= {}; P.stats ??= { reviews: 0 };
    return P;
  },
  todayXP() { const P = this.P(); return P.daily.date === this.day() ? P.daily.xp : 0; },
  add(n, why) {
    const P = this.P(), t = this.day();
    P.xp += n;
    if (P.daily.date !== t) P.daily = { date: t, xp: 0 };
    const before = P.daily.xp; P.daily.xp += n;
    const lvlBefore = Math.floor((P.xp - n) / 150);
    this.touchStreak();
    Store.save(); App.updateBadges();
    toast(`+${n} XP · ${why}`, 'trophy', 'yellow');
    if (before < P.goal && P.daily.xp >= P.goal) setTimeout(() => this.celebrate('Daily goal reached!', `${P.goal} XP today. Your streak is safe.`, 'target'), 700);
    else if (Math.floor(P.xp / 150) > lvlBefore) setTimeout(() => this.celebrate(`Level ${Math.floor(P.xp / 150) + 1}!`, `You're now a ${LEVELS[Math.min(Math.floor(P.xp / 150), LEVELS.length - 1)]}.`, 'trophy'), 700);
    setTimeout(() => this.checkBadges(), 1200);
  },
  touchStreak() {
    const S = this.P().streak, t = this.day();
    if (S.last === t) return;
    const y = new Date(); y.setDate(y.getDate() - 1); const y2 = new Date(); y2.setDate(y2.getDate() - 2);
    if (S.last === this.day(y)) S.count++;
    else if (S.last === this.day(y2) && S.freezes > 0) { S.freezes--; S.count++; setTimeout(() => toast('Streak freeze used — your streak survived a missed day', 'shield', 'teal'), 1500); }
    else S.count = 1;
    S.last = t; S.best = Math.max(S.best || 0, S.count);
    if (S.count % 7 === 0 && S.freezes < 2) { S.freezes++; setTimeout(() => toast('Earned a streak freeze (protects one missed day)', 'shield', 'teal'), 2000); }
  },
  checkBadges() {
    const P = this.P();
    for (const b of BADGES) if (!P.badges[b.id]) { let ok = false; try { ok = b.test(P); } catch { } if (ok) { P.badges[b.id] = Date.now(); Store.save(); this.celebrate(`Badge unlocked: ${b.name}`, b.desc, b.icon); return; } }
  },
  celebrate(title, sub, icon = 'trophy') {
    const bg = document.createElement('div'); bg.className = 'celebrate';
    bg.innerHTML = `<canvas></canvas><div class="cel-card"><div class="cel-ico">${ICONS(icon)}</div><h2>${title}</h2><p>${sub}</p><button class="btn primary mt16">Nice!</button></div>`;
    document.body.appendChild(bg);
    const cv = bg.querySelector('canvas'), g = cv.getContext('2d'), W = (cv.width = innerWidth), H = (cv.height = innerHeight);
    const cols = ['#0a84ff', '#30d158', '#ff9f0a', '#bf5af2', '#ffd60a', '#ff375f'];
    const parts = Array.from({ length: 140 }, () => ({ x: W / 2, y: H / 2 - 60, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 14 - 4, r: 3 + Math.random() * 5, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6, life: 1 }));
    let raf;
    const step = () => { g.clearRect(0, 0, W, H); parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.vx *= 0.99; p.a += 0.1; p.life -= 0.006; g.save(); g.globalAlpha = Math.max(0, p.life); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore(); }); if (parts.some(p => p.life > 0 && p.y < H)) raf = requestAnimationFrame(step); };
    step();
    const close = () => { cancelAnimationFrame(raf); bg.classList.add('out'); setTimeout(() => bg.remove(), 300); };
    bg.querySelector('button').onclick = close; bg.onclick = e => { if (e.target === bg || e.target === cv) close(); };
    setTimeout(close, 4200);
  },
  profile() {
    const P = this.P(), lvl = Math.floor(P.xp / 150), into = P.xp % 150, tx = this.todayXP();
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal"><div class="row between"><h2 style="font-size:24px;letter-spacing:-.6px">Your progress</h2><button class="icon-btn" id="x">${ICONS('x')}</button></div>
      <div class="grid g3 mt16">
        <div class="card" style="text-align:center"><div style="display:grid;place-items:center">${ring(into / 150, 74)}</div><b style="font-size:18px">Level ${lvl + 1}</b><div class="tiny">${LEVELS[Math.min(lvl, LEVELS.length - 1)]} · ${P.xp} XP</div></div>
        <div class="card" style="text-align:center"><div class="flame lit" style="font-size:0;margin:6px auto"><svg viewBox="0 0 24 24" width="54" height="54" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg></div><b style="font-size:18px">${P.streak.count}-day streak</b><div class="tiny">best ${P.streak.best || 0} · ${P.streak.freezes} freeze${P.streak.freezes === 1 ? '' : 's'}</div></div>
        <div class="card" style="text-align:center"><div style="display:grid;place-items:center">${ring(Math.min(1, tx / P.goal), 74, 'var(--green)')}</div><b style="font-size:18px">${tx}/${P.goal} XP today</b><div class="tiny">daily goal</div></div>
      </div>
      <div class="row between mt16"><b>Daily goal</b><div class="seg" id="goal">${[[10, 'Casual'], [20, 'Regular'], [30, 'Serious'], [50, 'Intense']].map(([v, l]) => `<button data-v="${v}" class="${P.goal === v ? 'on' : ''}">${l} · ${v}</button>`).join('')}</div></div>
      <h3 class="mt24" style="font-size:15px">Badges · ${Object.keys(P.badges).length}/${BADGES.length}</h3>
      <div class="badges mt12">${BADGES.map(b => `<div class="badge ${P.badges[b.id] ? 'got' : ''}" title="${b.desc}"><div class="b-ico">${ICONS(P.badges[b.id] ? b.icon : 'lock')}</div><b>${b.name}</b><span>${b.desc}</span></div>`).join('')}</div>
      <div class="row mt24" style="justify-content:space-between"><button class="btn sm" id="intro">${ICONS('play')} Replay welcome tour</button><a class="btn sm" href="#learn/review" id="rv">${ICONS('layers')} Review cards</a></div></div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove();
    bg.onclick = e => { if (e.target === bg) close(); }; bg.querySelector('#x').onclick = close; bg.querySelector('#rv').onclick = close;
    bg.querySelectorAll('#goal button').forEach(b => (b.onclick = () => { P.goal = +b.dataset.v; Store.save(); close(); this.profile(); }));
    bg.querySelector('#intro').onclick = () => { close(); Onboarding.show(); };
  },
};

// ---------------- Spaced-repetition review ----------------
const Review = {
  days: [0, 1, 3, 7, 16, 35],
  add(key, data) { const R = Gamify.P().review; if (!R[key]) R[key] = { box: 0, due: Date.now(), ...data }; else { R[key].box = 0; R[key].due = Date.now(); } Store.save(); },
  due() { const R = Gamify.P().review, now = Date.now(); return Object.entries(R).filter(([, v]) => v.due <= now).map(([k, v]) => ({ key: k, ...v })); },
  answer(key, ok) {
    const R = Gamify.P().review, c = R[key]; if (!c) return;
    c.box = ok ? Math.min(this.days.length - 1, c.box + 1) : 0;
    c.due = Date.now() + this.days[c.box] * 86400000 + (ok ? 0 : 60000);
    Gamify.P().stats.reviews++; Store.save();
  },
};

// ---------------- Glossary tooltips inside lessons ----------------
function linkTerms(root) {
  const terms = GLOSSARY.map(g => g.t).sort((a, b) => b.length - a.length);
  const re = new RegExp(`\\b(${terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})s?\\b`, 'i');
  const used = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentElement.closest('a,button,h1,h2,h3,.term,.demo,.quiz,.story,.key-box svg,code') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  for (let node of nodes) {
    let guard = 0;
    while (node && guard++ < 6) {
      const m = node.nodeValue.match(re); if (!m) break;
      const key = m[1].toLowerCase(); if (used.has(key)) { const rest = node.splitText(m.index + m[0].length); node = rest; continue; }
      used.add(key);
      const after = node.splitText(m.index), rest = after.splitText(m[0].length);
      const span = document.createElement('span'); span.className = 'term'; span.dataset.t = key; span.textContent = after.nodeValue;
      after.replaceWith(span); node = rest;
    }
  }
  root.querySelectorAll('.term').forEach(s => {
    const show = () => {
      document.querySelector('.term-pop')?.remove();
      const g = GLOSS[s.dataset.t]; if (!g) return;
      const pop = document.createElement('div'); pop.className = 'term-pop';
      pop.innerHTML = `<b>${g.t}</b><p>${g.d}</p>${g.ex ? `<p class="tiny">e.g. ${g.ex}</p>` : ''}<button class="btn sm mt8">${ICONS('plus')} Add to my review cards</button>`;
      document.body.appendChild(pop);
      const r = s.getBoundingClientRect(); pop.style.left = Math.min(innerWidth - 300, Math.max(10, r.left + r.width / 2 - 140)) + 'px'; pop.style.top = r.bottom + window.scrollY + 8 + 'px';
      pop.querySelector('button').onclick = () => { Review.add('g:' + g.t, { type: 'term' }); toast(`"${g.t}" added to review cards`, 'layers', 'accent'); pop.remove(); };
      setTimeout(() => document.addEventListener('click', function off(e) { if (!pop.contains(e.target) && e.target !== s) { pop.remove(); document.removeEventListener('click', off); } }), 0);
    };
    s.addEventListener('click', show); s.addEventListener('mouseenter', show);
  });
}

// ---------------- Story player ----------------
function storyPlayer(el, lessonId, onDone) {
  const slides = STORIES[lessonId]; if (!slides) return () => { };
  let k = 0, t0 = 0, paused = false, raf, finished = false;
  const DUR = 7000;
  el.className = 'story';
  el.innerHTML = `<div class="st-bars">${slides.map(() => '<i><b></b></i>').join('')}</div><div class="st-scene"></div><div class="st-text"><h3></h3><p></p></div>
    <div class="st-nav"><button class="icon-btn" id="sp">${ICONS('arrowLeft')}</button><span class="tiny" id="sc"></span><button class="btn sm primary" id="sn">Next ${ICONS('arrowRight')}</button></div>`;
  const show = i => {
    k = Math.max(0, Math.min(slides.length - 1, i)); t0 = performance.now();
    const [scene, title, text] = slides[k];
    el.querySelector('.st-scene').innerHTML = SCENES[scene] ? SCENES[scene]() : '';
    const tx = el.querySelector('.st-text'); tx.classList.remove('in'); void tx.offsetWidth; tx.classList.add('in');
    tx.querySelector('h3').textContent = title; tx.querySelector('p').textContent = text;
    el.querySelector('#sc').textContent = `${k + 1} / ${slides.length}`;
    el.querySelector('#sn').innerHTML = k === slides.length - 1 ? `Got it ${ICONS('check')}` : `Next ${ICONS('arrowRight')}`;
    el.querySelectorAll('.st-bars i').forEach((b, j) => (b.firstChild.style.width = j < k ? '100%' : '0%'));
  };
  const finish = () => { if (!finished) { finished = true; onDone && onDone(); } };
  const tick = now => {
    if (!el.isConnected) return;
    if (!paused) {
      const p = Math.min(1, (now - t0) / DUR);
      el.querySelectorAll('.st-bars i')[k].firstChild.style.width = p * 100 + '%';
      if (p >= 1) { if (k < slides.length - 1) show(k + 1); else finish(); }
    } else t0 += 16;
    raf = requestAnimationFrame(tick);
  };
  el.querySelector('#sn').onclick = () => { if (k < slides.length - 1) show(k + 1); else { finish(); el.querySelectorAll('.st-bars i b').forEach(b => (b.style.width = '100%')); paused = true; } };
  el.querySelector('#sp').onclick = () => show(k - 1);
  el.querySelector('.st-scene').onclick = () => (paused = !paused);
  el.onmouseenter = () => (paused = true); el.onmouseleave = () => (paused = false);
  show(0); raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

// ---------------- Lesson stars ----------------
function lessonStars(l) {
  const P = Gamify.P();
  const quizOk = l.quiz.every((_, qi) => P.quiz[l.id + ':' + qi]);
  return (P.done[l.id] ? 1 : 0) + (quizOk ? 1 : 0) + (STORIES[l.id] ? (P.story[l.id] ? 1 : 0) : P.done[l.id] ? 1 : 0);
}
const starHTML = n => `<span class="stars-mini">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</span>`;

// ---------------- Learn: path / glossary / review + lesson upgrades ----------------
(() => {
  const baseLearn = Views.learn;
  const tabs = (cur, mode) => { const n = Review.due().length; return `<div class="seg mt16" id="ltabs"><button data-h="learn" class="${cur === 'path' ? 'on' : ''}">${ICONS('pin', 'style="width:14px;vertical-align:-2px"')} Path</button><button data-h="learn/glossary" class="${cur === 'glossary' ? 'on' : ''}">${ICONS('book', 'style="width:14px;vertical-align:-2px"')} Glossary</button><button data-h="learn/review" class="${cur === 'review' ? 'on' : ''}">${ICONS('layers', 'style="width:14px;vertical-align:-2px"')} Review${n ? ` <span class="pill-n">${n}</span>` : ''}</button><button data-h="strategies">${ICONS('target', 'style="width:14px;vertical-align:-2px"')} Strategies</button></div>`; };
  const bindTabs = () => $$('#ltabs button').forEach(b => (b.onclick = () => (location.hash = b.dataset.h)));

  Views.learn = (el, args) => {
    const [a] = args;
    if (!a) return pathView(el);
    if (a === 'glossary') return glossaryView(el);
    if (a === 'review') return reviewView(el);
    baseLearn(el, args);
    enhanceLesson(el, args);
  };

  function sidePanel() {
    const P = Gamify.P(), tx = Gamify.todayXP(), due = Review.due().length;
    const nextBadge = BADGES.find(b => !P.badges[b.id]);
    return `<div class="card"><div class="row" style="gap:14px">${ring(Math.min(1, tx / P.goal), 58, 'var(--green)')}<div><b>Daily goal</b><div class="tiny">${tx} / ${P.goal} XP today</div></div></div></div>
      <div class="card"><div class="row" style="gap:14px"><span class="flame ${P.streak.count ? 'lit' : ''}" style="transform:scale(2);margin:0 10px">${ICONS('bolt')}</span><div><b>${P.streak.count}-day streak</b><div class="tiny">${P.streak.last === Gamify.day() ? 'Done for today ✓' : 'Earn XP today to keep it'} · ${P.streak.freezes} freeze</div></div></div></div>
      <a class="card hover" href="#learn/review" style="display:block;color:inherit"><div class="row" style="gap:14px"><div class="ico ${due ? 'orange' : ''}">${ICONS('layers')}</div><div><b>${due ? `${due} card${due > 1 ? 's' : ''} to review` : 'Review is clear'}</b><div class="tiny">${due ? 'Fix weak spots — 2 minutes' : 'Missed questions come back here'}</div></div></div></a>
      ${nextBadge ? `<div class="card" style="cursor:pointer" onclick="Gamify.profile()"><div class="row" style="gap:14px"><div class="ico purple">${ICONS(nextBadge.icon)}</div><div><b>Next badge: ${nextBadge.name}</b><div class="tiny">${nextBadge.desc}</div></div></div></div>` : ''}`;
  }

  function pathView(el) {
    const mode = App.mode, P = Gamify.P(), mods = ACADEMY[mode], all = allLessons(mode);
    const unlockedAll = P.level === 'pro';
    const isUnlocked = l => { if (unlockedAll || P.done[l.id]) return true; const i = all.findIndex(x => x.id === l.id); if (P.level === 'some' && mode === 'forex' && i < 10) return true; return i === 0 || !!P.done[all[i - 1].id]; };
    const current = all.find(l => !P.done[l.id] && isUnlocked(l));
    const done = all.filter(l => P.done[l.id]).length;
    let gi = 0;
    el.innerHTML = `<section class="stagger"><span class="chip">${ICONS('pin', 'style="width:14px;height:14px"')} ${mode === 'crypto' ? 'Crypto path — separate from forex' : 'Zero → confident trader'}</span>
      <h1 class="hero-title mt16">${mode === 'crypto' ? 'Crypto, <span class="grad">step by step.</span>' : 'Your learning <span class="grad">path.</span>'}</h1>
      <p class="lead">Tiny lessons, one idea at a time. Each starts with a short animated story, then you play with it, then a 30-second quiz. Tap the glowing circle to continue.</p>${tabs('path', mode)}</section>
      <div class="path-layout mt24"><div class="path">
      ${mods.map((m, mi) => {
        const mDone = m.lessons.every(l => P.done[l.id]), cp = P.checkpoints[m.id];
        return `<div class="unit" style="--u:${['var(--accent)', 'var(--teal)', 'var(--purple)', 'var(--orange)', 'var(--green)', 'var(--red)', 'var(--yellow)'][mi % 7]}">
          <div class="unit-head"><div><div class="tiny" style="color:#fff;opacity:.85">UNIT ${mi + 1} · ${m.lessons.length} lessons</div><h3>${m.title}</h3><p>${m.desc}</p></div><div class="unit-ico">${ICONS(m.icon)}</div></div>
          <div class="nodes">${m.lessons.map(l => {
            const k = gi++, off = Math.round(Math.sin(k * 0.95) * 80), un = isUnlocked(l), d = P.done[l.id], cur = current && current.id === l.id, st = lessonStars(l);
            return `<div class="node-wrap" style="transform:translateX(${off}px)"><button class="node ${d ? 'done' : ''} ${cur ? 'current' : ''} ${un ? '' : 'locked'}" data-go-l="${m.id}/${l.id}" data-locked="${un ? 0 : 1}" title="${l.title}">${cur ? '<span class="bubble">START</span>' : ''}${ICONS(d ? 'check' : un ? (STORIES[l.id] ? 'play' : 'book') : 'lock')}</button><div class="node-lbl">${l.title}</div>${d ? starHTML(st) : `<div class="tiny">${l.mins} min</div>`}</div>`;
          }).join('')}
          <div class="node-wrap"><button class="node chest ${cp ? 'done' : ''} ${mDone ? '' : 'locked'}" data-cp="${m.id}" title="Unit checkpoint">${ICONS(cp ? 'trophy' : mDone ? 'trophy' : 'lock')}</button><div class="node-lbl">${cp ? 'Checkpoint passed' : 'Unit checkpoint'}</div><div class="tiny">${cp ? '+50 XP earned' : mDone ? 'Ready — test yourself' : 'Finish the unit to unlock'}</div></div>
          </div></div>`;
      }).join('')}
      </div><aside class="path-side">${`<div class="card"><b>${done} / ${all.length} lessons</b><div class="xp-bar"><i style="width:${(done / all.length) * 100}%"></i></div></div>`}${sidePanel()}</aside></div>`;
    bindTabs();
    $$('[data-go-l]').forEach(b => (b.onclick = () => {
      if (b.dataset.locked === '1' && !confirm('This lesson is still locked — the path works best in order. Jump ahead anyway?')) return;
      location.hash = 'learn/' + b.dataset.goL;
    }));
    $$('[data-cp]').forEach(b => (b.onclick = () => { if (b.classList.contains('locked')) { toast('Finish every lesson in this unit first', 'lock', 'orange'); return; } checkpoint(mods.find(m => m.id === b.dataset.cp)); }));
    setTimeout(() => $('.node.current')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 400);
  }

  function enhanceLesson(el, [modId, lessonId]) {
    const mode = App.mode, P = Gamify.P();
    const mod = ACADEMY[mode].find(m => m.id === modId); if (!mod) return;
    const lesson = mod.lessons.find(l => l.id === lessonId) || mod.lessons[0];
    const art = $('.lesson', el); if (!art) return;
    // 1) animated story at the top
    if (STORIES[lesson.id]) {
      const box = document.createElement('div');
      $('.intro', art).after(box);
      App.cleanups.push(storyPlayer(box, lesson.id, () => { if (!P.story[lesson.id]) { P.story[lesson.id] = 1; Store.save(); App.addXP(3, 'Story watched'); } }));
      const lbl = document.createElement('div'); lbl.className = 'tiny'; lbl.style.margin = '18px 0 -4px'; lbl.innerHTML = `${ICONS('book', 'style="width:13px;vertical-align:-2px"')} Now the details — <span class="term-hint">dotted words</span> show a simple definition when you tap them.`;
      box.after(lbl);
    }
    // 2) glossary tooltips
    linkTerms(art);
    // 3) stars + missed questions go to review
    $('.lesson h1', el).insertAdjacentHTML('afterend', `<div class="mt8">${starHTML(lessonStars(lesson))} <span class="tiny">★ finish · ★ all quiz answers right · ★ watch the story</span></div>`);
    $$('.quiz-opt', el).forEach(b => b.addEventListener('click', () => {
      const box = b.closest('.mt16'), qi = [...$$('.quiz > .mt16', el)].indexOf(box);
      if (b.classList.contains('wrong')) { Review.add(`q:${lesson.id}:${qi}`, { type: 'quiz', lesson: lesson.id, mode }); toast('Added to your review cards — it will come back later', 'layers', 'accent'); }
    }));
    // 4) "do it in the app" practice link
    const act = { 'pips-lots': ['tools', 'Try the pip calculator'], 'one-percent': ['tools', 'Open the position-size calculator'], candles: ['practice', 'Read real candles in the Practice game'], trends: ['practice', 'Play "Name the regime"'], 'how-bots': ['analyze', 'Watch the bot analyse live'], 'bot-vs-real': ['bot', 'Run the bot yourself'], psychology: ['journal', 'Open your Journal'], certainty: ['bot', 'Set your certainty filter'], 'what-is-forex': ['home', 'Place a practice trade'] }[lesson.id];
    if (act) $('.quiz', el).insertAdjacentHTML('beforebegin', `<a class="card hover practice-cta mt24" href="#${act[0]}"><div class="ico green">${ICONS('gamepad')}</div><div><b>Practise it now</b><div class="tiny">${act[1]}</div></div>${ICONS('arrowRight', 'style="width:18px;margin-left:auto;color:var(--text3)"')}</a>`);
  }

  function checkpoint(mod) {
    const qs = mod.lessons.flatMap(l => l.quiz.map(q => ({ ...q, l }))).sort(() => Math.random() - 0.5);
    let k = 0, right = 0;
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal"><div class="row between"><div><div class="tiny">UNIT CHECKPOINT</div><h2 style="font-size:22px;letter-spacing:-.5px">${mod.title}</h2></div><button class="icon-btn" id="x">${ICONS('x')}</button></div><div class="xp-bar mt16"><i id="cpb" style="width:0"></i></div><div id="cpq" class="mt16"></div></div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove(); bg.querySelector('#x').onclick = close;
    const render = () => {
      bg.querySelector('#cpb').style.width = (k / qs.length) * 100 + '%';
      const box = bg.querySelector('#cpq');
      if (k >= qs.length) {
        const pct = Math.round((right / qs.length) * 100), pass = pct >= 80, P = Gamify.P();
        box.innerHTML = `<div style="text-align:center;padding:10px"><div class="cel-ico" style="margin:0 auto;background:var(--${pass ? 'green' : 'orange'})">${ICONS(pass ? 'trophy' : 'reset')}</div><h2 class="mt16">${pct}%</h2><p class="muted">${right} of ${qs.length} right. ${pass ? 'Unit mastered!' : 'You need 80% to pass. Missed questions were added to your review cards.'}</p><button class="btn primary mt16" id="d">${pass ? 'Continue' : 'Try again later'}</button></div>`;
        box.querySelector('#d').onclick = () => { close(); App.route(); };
        if (pass && !P.checkpoints[mod.id]) { P.checkpoints[mod.id] = Date.now(); Store.save(); App.addXP(50, 'Checkpoint passed'); }
        return;
      }
      const q = qs[k];
      box.innerHTML = `<div class="tiny">Question ${k + 1} of ${qs.length} · from "${q.l.title}"</div><div class="quiz-q mt8">${q.q}</div>${q.opts.map((o, i) => `<button class="quiz-opt" data-i="${i}">${o}</button>`).join('')}<div class="quiz-exp hide"></div>`;
      box.querySelectorAll('.quiz-opt').forEach(b => (b.onclick = () => {
        if (box.dataset.a) return; box.dataset.a = 1;
        const ok = +b.dataset.i === q.a; if (ok) right++; else { Review.add(`q:${q.l.id}:${q.l.quiz.indexOf(q.l.quiz.find(z => z.q === q.q))}`, { type: 'quiz', lesson: q.l.id, mode: App.mode }); box.querySelectorAll('.quiz-opt')[q.a].classList.add('right'); }
        b.classList.add(ok ? 'right' : 'wrong');
        const ex = box.querySelector('.quiz-exp'); ex.classList.remove('hide'); ex.innerHTML = `<b>${ok ? 'Correct!' : 'Not quite.'}</b> ${q.exp}<div class="mt8"><button class="btn sm primary" id="nx">Next ${ICONS('arrowRight')}</button></div>`;
        ex.querySelector('#nx').onclick = () => { k++; delete box.dataset.a; render(); };
      }));
    };
    render();
  }

  function glossaryView(el) {
    const mode = App.mode;
    el.innerHTML = `<section><h1 class="hero-title" style="font-size:clamp(30px,3.6vw,46px)">Trading <span class="grad">dictionary.</span></h1><p class="lead">${GLOSSARY.length} words every trader uses, in plain English. Add any word to your review cards to remember it.</p>${tabs('glossary', mode)}</section>
      <input class="input mt16" id="gq" placeholder="Search… e.g. pip, leverage, stop loss" style="max-width:420px">
      <div class="grid g3 mt16" id="gl"></div>`;
    bindTabs();
    const all = allLessons('forex').concat(allLessons('crypto'));
    const render = () => {
      const q = $('#gq').value.toLowerCase();
      const list = GLOSSARY.filter(g => !q || g.t.toLowerCase().includes(q) || g.d.toLowerCase().includes(q));
      $('#gl').innerHTML = list.length ? list.map(g => { const l = all.find(x => x.id === g.l); const inR = Gamify.P().review['g:' + g.t]; return `<div class="card gl-card"><div class="row between"><b style="font-size:16px">${g.t}</b><button class="icon-btn" data-add="${g.t}" title="Add to review">${ICONS(inR ? 'check' : 'plus')}</button></div><p class="muted mt8" style="font-size:14px">${g.d}</p>${g.ex ? `<p class="tiny mt8">e.g. ${g.ex}</p>` : ''}${l ? `<a class="tiny mt8" style="display:inline-block" href="#learn/${l.module.id}/${l.id}">Lesson: ${l.title} →</a>` : ''}</div>`; }).join('') : `<div class="empty">No word matches "${q}".</div>`;
      $$('[data-add]').forEach(b => (b.onclick = () => { Review.add('g:' + b.dataset.add, { type: 'term' }); b.innerHTML = ICONS('check'); toast(`"${b.dataset.add}" added to review`, 'layers', 'accent'); }));
    };
    $('#gq').oninput = render; render();
  }

  function reviewView(el) {
    const mode = App.mode;
    el.innerHTML = `<section><h1 class="hero-title" style="font-size:clamp(30px,3.6vw,46px)">Review <span class="grad">cards.</span></h1><p class="lead">Questions you missed and words you saved come back at smart intervals (today → 1 day → 3 → 7 → 16 → 35) until you know them for good.</p>${tabs('review', mode)}</section>
      <div class="review-wrap mt24" id="rw"></div>`;
    bindTabs();
    const all = allLessons('forex').concat(allLessons('crypto'));
    let deck = Review.due().sort(() => Math.random() - 0.5), k = 0, ok = 0;
    const render = () => {
      const box = $('#rw');
      if (!deck.length) {
        const total = Object.keys(Gamify.P().review).length;
        box.innerHTML = `<div class="card" style="text-align:center;padding:36px"><div class="cel-ico" style="margin:0 auto">${ICONS('check')}</div><h2 class="mt16">Nothing due right now</h2><p class="muted">${total ? `${total} card${total > 1 ? 's' : ''} in your deck — they'll be back when it's time.` : 'Missed quiz questions land here automatically. You can also add words from the Glossary.'}</p><div class="row mt16" style="justify-content:center"><button class="btn" id="add5">${ICONS('plus')} Learn 5 new words</button><a class="btn primary" href="#learn">Back to path</a></div></div>`;
        box.querySelector('#add5').onclick = () => { const R = Gamify.P().review; GLOSSARY.filter(g => !R['g:' + g.t]).slice(0, 5).forEach(g => Review.add('g:' + g.t, { type: 'term' })); App.route(); };
        return;
      }
      if (k >= deck.length) {
        box.innerHTML = `<div class="card" style="text-align:center;padding:36px"><div class="cel-ico" style="margin:0 auto">${ICONS('trophy')}</div><h2 class="mt16">Session done!</h2><p class="muted">${ok} of ${deck.length} remembered. Forgotten ones will come back soon.</p><a class="btn primary mt16" href="#learn">Back to path</a></div>`;
        App.addXP(Math.max(2, ok * 2), 'Review session');
        return;
      }
      const c = deck[k];
      let front, back, quiz = null;
      if (c.type === 'quiz') { const [, lid, qi] = c.key.split(':'); const l = all.find(x => x.id === lid); quiz = l?.quiz[+qi]; if (!quiz) { k++; return render(); } front = quiz.q; back = quiz.exp; }
      else { const g = GLOSS[c.key.slice(2).toLowerCase()]; if (!g) { k++; return render(); } front = g.t; back = `${g.d}${g.ex ? `<div class="tiny mt8">e.g. ${g.ex}</div>` : ''}`; }
      box.innerHTML = `<div class="row between"><span class="tiny">Card ${k + 1} of ${deck.length}</span><span class="tag">${c.type === 'quiz' ? 'Missed question' : 'Word'} · level ${c.box + 1}/6</span></div><div class="xp-bar mt8"><i style="width:${(k / deck.length) * 100}%"></i></div>
        <div class="flip mt16" id="fc"><div class="flip-in"><div class="face front"><div class="tiny">${c.type === 'quiz' ? 'Choose the right answer' : 'Do you know what this means?'}</div><h2>${front}</h2>${quiz ? `<div class="mt16" style="width:100%">${quiz.opts.map((o, i) => `<button class="quiz-opt" data-i="${i}">${o}</button>`).join('')}</div>` : `<button class="btn primary mt24" id="flip">Show answer</button>`}</div><div class="face back"><div class="tiny">Answer</div><div class="back-txt">${quiz ? `<b>${quiz.opts[quiz.a]}</b><p class="mt8">${back}</p>` : back}</div><div class="row mt24" id="grade"></div></div></div></div>`;
      const flip = () => $('#fc').classList.add('flipped');
      const grade = (good, auto) => { Review.answer(c.key, good); if (good) ok++; k++; setTimeout(render, auto ? 900 : 0); };
      if (quiz) $$('#fc .quiz-opt').forEach(b => (b.onclick = () => { const good = +b.dataset.i === quiz.a; b.classList.add(good ? 'right' : 'wrong'); setTimeout(() => { flip(); $('#grade').innerHTML = `<button class="btn primary" id="nx">Next ${ICONS('arrowRight')}</button>`; $('#nx').onclick = () => grade(good); }, 500); }));
      else { $('#flip').onclick = () => { flip(); $('#grade').innerHTML = `<button class="btn red" id="no">${ICONS('x')} Didn't know</button><button class="btn green" id="yes">${ICONS('check')} I knew it</button>`; $('#no').onclick = () => grade(false); $('#yes').onclick = () => grade(true); }; }
    };
    render();
  }
})();

// ---------------- Welcome onboarding ----------------
const Onboarding = {
  show() {
    const P = Gamify.P(); let k = 0;
    const bg = document.createElement('div'); bg.className = 'onboard';
    const slides = [
      () => `<div class="ob-hero"><div class="brand-mark ob-mark">${ICONS('plane')}</div><h1>Welcome to <span class="grad">PipPilot</span></h1><p>Learn trading from absolute zero — with fake money, so every mistake is free.</p></div>`,
      () => `${SCENES.buyUp()}<h2>Trading in one sentence</h2><p>Buy if you think a price will go <b>up</b>. Sell if you think it will go <b>down</b>. Your profit or loss is the difference.</p>`,
      () => `${SCENES.journey()}<h2>How this app teaches you</h2><p><b>Learn</b> tiny animated lessons → <b>Practise</b> with games and fake trades → watch the <b>bot</b> explain its thinking → <b>journal</b> what you learn.</p>`,
      () => `<h2>How much do you know?</h2><p>We'll set up your path.</p><div class="ob-pick" id="lvl">${[['zero', 'spark', 'Total beginner', 'Start from "What is forex?"'], ['some', 'book', 'I know a little', 'Unlock basics & charts'], ['pro', 'trophy', 'I\'ve traded before', 'Unlock everything']].map(([v, ic, a, b]) => `<button data-v="${v}" class="${(P.level || 'zero') === v ? 'on' : ''}"><div class="ico">${ICONS(ic)}</div><b>${a}</b><span>${b}</span></button>`).join('')}</div>`,
      () => `<h2>Pick a daily goal</h2><p>Small and steady beats big and rare. You can change this anytime.</p><div class="ob-pick" id="gl">${[[10, 'Casual', '~3 min / day'], [20, 'Regular', '~6 min / day'], [30, 'Serious', '~10 min / day'], [50, 'Intense', '~15 min / day']].map(([v, a, b]) => `<button data-v="${v}" class="${P.goal === v ? 'on' : ''}"><b>${a}</b><span>${v} XP · ${b}</span></button>`).join('')}</div>`,
      () => `${SCENES.riskPie()}<h2>One promise before we start</h2><p>Most beginners who rush to real money lose it. Here you'll practise first. Real money only after weeks of good practice results — and never money you can't afford to lose.</p>`,
    ];
    const render = () => {
      bg.innerHTML = `<div class="ob-card"><div class="ob-dots">${slides.map((_, i) => `<i class="${i === k ? 'on' : i < k ? 'done' : ''}"></i>`).join('')}</div><div class="ob-body">${slides[k]()}</div><div class="row between mt24"><button class="btn" id="ob-b" ${k ? '' : 'style="visibility:hidden"'}>${ICONS('arrowLeft')} Back</button><button class="btn primary" id="ob-n">${k === slides.length - 1 ? 'Start lesson 1 ' + ICONS('play') : 'Continue ' + ICONS('arrowRight')}</button></div></div>`;
      bg.querySelectorAll('#lvl button').forEach(b => (b.onclick = () => { P.level = b.dataset.v; bg.querySelectorAll('#lvl button').forEach(x => x.classList.toggle('on', x === b)); }));
      bg.querySelectorAll('#gl button').forEach(b => (b.onclick = () => { P.goal = +b.dataset.v; bg.querySelectorAll('#gl button').forEach(x => x.classList.toggle('on', x === b)); }));
      bg.querySelector('#ob-b').onclick = () => { k--; render(); };
      bg.querySelector('#ob-n').onclick = () => {
        if (k < slides.length - 1) { k++; render(); return; }
        P.level ??= 'zero'; P.onboarded = Date.now(); Store.save(); bg.classList.add('out'); setTimeout(() => bg.remove(), 400);
        if (App.mode !== 'forex') App.setMode('forex');
        const first = allLessons('forex')[P.level === 'some' ? 6 : 0];
        location.hash = P.level === 'pro' ? 'learn' : `learn/${first.module.id}/${first.id}`;
      };
    };
    document.body.appendChild(bg); render();
  },
};

// ---------------- Guided first trade (coach marks) ----------------
const Coach = {
  run(steps, onDone) {
    let k = 0;
    const ov = document.createElement('div'); ov.className = 'coach';
    ov.innerHTML = `<div class="coach-hole"></div><div class="coach-tip"><div class="tiny" id="ck"></div><p id="ct"></p><div class="row between mt12"><button class="btn sm" id="cx">Skip tour</button><button class="btn sm primary" id="cn">Next</button></div></div>`;
    document.body.appendChild(ov);
    const hole = ov.querySelector('.coach-hole'), tip = ov.querySelector('.coach-tip');
    let target = null, waitOff = null;
    const place = () => {
      if (!target) return;
      const r = target.getBoundingClientRect(), pad = 8;
      Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
      const below = r.bottom + 190 < innerHeight;
      tip.style.left = Math.min(innerWidth - 340, Math.max(12, r.left)) + 'px';
      tip.style.top = (below ? r.bottom + 16 : Math.max(12, r.top - tip.offsetHeight - 16)) + 'px';
    };
    const end = done => { waitOff?.(); removeEventListener('scroll', place, true); removeEventListener('resize', place); ov.remove(); if (done) onDone?.(); };
    const show = () => {
      waitOff?.(); waitOff = null;
      const s = steps[k]; target = document.querySelector(s.sel);
      if (!target) { k++; return k < steps.length ? show() : end(true); }
      target.scrollIntoView({ block: 'center', behavior: 'smooth' });
      ov.querySelector('#ck').textContent = `Step ${k + 1} of ${steps.length}`;
      ov.querySelector('#ct').innerHTML = s.text;
      const nb = ov.querySelector('#cn');
      nb.style.display = s.wait ? 'none' : ''; nb.textContent = k === steps.length - 1 ? 'Finish' : 'Next';
      if (s.wait) { const els = $$(s.wait); const h = () => setTimeout(() => { k++; k < steps.length ? show() : end(true); }, 600); els.forEach(e => e.addEventListener('click', h, { once: true })); waitOff = () => els.forEach(e => e.removeEventListener('click', h)); }
      setTimeout(place, 350); setTimeout(place, 800);
    };
    ov.querySelector('#cn').onclick = () => { k++; k < steps.length ? show() : end(true); };
    ov.querySelector('#cx').onclick = () => end(false);
    addEventListener('scroll', place, true); addEventListener('resize', place);
    show();
  },
  firstTrade() {
    if (App.mode !== 'forex') App.setMode('forex');
    if (App.view !== 'home') location.hash = 'home';
    setTimeout(() => Coach.run([
      { sel: '#d-px', text: '<b>This is the live price</b> of EUR/USD — how many dollars one euro costs. Watch it flicker: it changes every second.' },
      { sel: '#d-chart', text: '<b>This is the chart.</b> Each bar is a candle = 15 minutes. <span class="up">Green</span> means price went up, <span class="down">red</span> means down. The coloured lines are moving averages that show the trend.' },
      { sel: '#gauge', text: '<b>The engine reads the chart for you.</b> Needle to the right = buyers stronger, to the left = sellers stronger. It\'s a hint, not a promise.' },
      { sel: '#buy', wait: '#buy, #sell', text: '<b>Your turn!</b> Press <b class="up">Buy</b> if you think price goes up, or <b class="down">Sell</b> if down. It\'s fake money — nothing to lose.' },
      { sel: '#d-chart', text: '<b>Your trade is open!</b> Blue line = your entry. <span class="down">Red = stop loss</span> (the most you can lose). <span class="up">Green = take profit</span> (your target). It closes by itself at either line.' },
      { sel: '#d-pos', text: '<b>Your open trades live here</b> with live profit/loss. Tap × to close early. When it closes, write it up in your Journal — that\'s how pros learn.' },
    ], () => { const P = Gamify.P(); if (!P.coached) { P.coached = Date.now(); Store.save(); App.addXP(20, 'First trade tour'); } }), 500);
  },
};

// Dashboard: offer the guided tour to newcomers
(() => {
  const baseHome = Views.home;
  Views.home = (el, args) => {
    baseHome(el, args);
    const P = Gamify.P();
    if (App.mode === 'forex' && !P.coached && !P.coachHide) {
      el.insertAdjacentHTML('afterbegin', `<div class="card coach-banner fade-in"><div class="ico green">${ICONS('spark')}</div><div><b>New here? Let me walk you through your first practice trade.</b><div class="tiny">60 seconds · fake money · you'll learn what everything on this screen means</div></div><div class="row" style="margin-left:auto"><button class="btn sm" id="ch-no">Later</button><button class="btn sm primary" id="ch-go">${ICONS('play')} Start tour</button></div></div>`);
      $('#ch-go').onclick = () => { $('.coach-banner').remove(); Coach.firstTrade(); };
      $('#ch-no').onclick = () => { P.coachHide = 1; Store.save(); $('.coach-banner').remove(); };
    }
  };
  // first visit → welcome tour
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => { if (!Gamify.P().onboarded) Onboarding.show(); Gamify.checkBadges(); }, 300));
})();
