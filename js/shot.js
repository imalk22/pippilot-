/* ============================================================
   Screenshot mode — only active with ?shot in the URL.
   Stages realistic screens for showcase images:
   ?shot&theme=light&mode=crypto&bot=1&film=ema_cross&step=3
        &modal=readiness|plan|checklist&replay=1&scroll=400
   Never runs for normal visitors.
   ============================================================ */
(() => {
  const q = new URLSearchParams(location.search);
  if (!q.has('shot')) return;
  const day = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  // ---- seed a believable learner profile before the app loads it
  const fx = ['what-is-forex', 'pairs', 'pips-lots', 'leverage', 'spread', 'sessions', 'candles', 'timeframes', 'trends', 'sr', 'ma', 'rsi', 'macd'];
  const done = Object.fromEntries(fx.map((id, k) => [id, Date.now() - (fx.length - k) * 86400000]));
  const quiz = {}; fx.forEach(id => { quiz[id + ':0'] = 1; quiz[id + ':1'] = 1; });
  const story = Object.fromEntries(fx.map(id => [id, 1]));
  const replayTrades = Array.from({ length: 64 }, (_, i) => ({ r: [2, -1, -1, 2, 1.5, -1, 2, -1, 3, -1][i % 10], t: Date.now() - i * 3600e3 }));
  const state = {
    mode: q.get('mode') === 'crypto' ? 'crypto' : 'forex', theme: q.get('theme') === 'light' ? 'light' : 'dark',
    progress: { xp: 1340, done, quiz, story, game: { played: 86, correct: 61, streak: 4, best: 11 }, onboarded: 1, coachHide: 1, coached: 1, level: 'zero', goal: 30,
      daily: { date: day(new Date()), xp: 24 }, streak: { count: 12, best: 12, last: day(new Date()), freezes: 1 },
      badges: { first_step: 1, curious: 1, quiz_whiz: 1, streak3: 1, streak7: 1, first_trade: 1, unit_master: 1, gamer: 1 },
      checkpoints: { 'fx-basics': 1, 'fx-charts': 1 }, review: { 'g:Pip': { box: 1, due: 0, type: 'term' }, 'g:Spread': { box: 0, due: 0, type: 'term' }, 'g:Leverage': { box: 2, due: 0, type: 'term' } }, stats: { reviews: 34 },
      replay: { sessions: 9, trades: replayTrades } },
    plan: { on: true, markets: 'EURUSD, GBPUSD, XAUUSD', hours: 'London & New York (07:00–16:00 UTC)', setups: 'Trend pullback, Breakout', risk: 1, maxTrades: 3, maxLoss: 3, checklist: ['The trend on H1/H4 agrees with my trade', 'This setup is in my plan', 'No high-impact news in the next 15 minutes', 'My stop is behind a level, not random', 'I am calm, not trying to win back a loss'] },
  };
  // every screenshot frame gets its own private save slot (several frames run side by side)
  Store.key = 'pippilot.shot.' + Math.random().toString(36).slice(2);
  localStorage.setItem(Store.key, JSON.stringify(state));
  MT5 && (MT5.connect = async () => false);

  const w = ms => new Promise(r => setTimeout(r, ms));
  window.addEventListener('DOMContentLoaded', () => setTimeout(async () => {
    document.body.classList.add('shot');
    const mode = App.mode;
    if (q.get('bot')) {
      // fast-forward the simulated market so the bot has a real history
      const S = Store.data[mode]; S.settings.auto = true; S.settings.strategy = q.get('strat') || 'smart'; S.settings.minConf = 70;
      const ms = Feed.universe(mode);
      for (let k = 0; k < (+q.get('bot') > 1 ? +q.get('bot') : 900); k++) for (const m of ms) m.tick();
      Store.save();
    }
    if (q.get('sym')) App.sym[mode] = q.get('sym');
    App.route();
    await w(400);
    if (q.get('replay')) {
      const b = s => document.querySelector(s);
      for (let t = 0; t < 5; t++) { b('#rp-buy:not(.hide)')?.click(); for (let j = 0; j < 14; j++) b('#rp-next')?.click(); }
      for (let j = 0; j < 30; j++) b('#rp-next')?.click();
      b('#rp-buy:not(.hide)')?.click(); for (let j = 0; j < 3; j++) b('#rp-next')?.click();
      b('#rp-hint')?.click();
    }
    if (q.get('film')) {
      strategyModal(q.get('film')); await w(150);
      const pp = document.querySelector('.film [data-a=pp]'), nx = document.querySelector('.film [data-a=next]');
      for (let i = 0; i < (+q.get('step') || 0); i++) nx.click();
      if (q.get('pause') !== '0') setTimeout(() => pp.click(), +q.get('pausein') || 900);
    }
    const md = q.get('modal');
    if (md === 'readiness') Readiness.modal();
    if (md === 'plan') Plan.edit();
    if (md === 'checklist') { Plan.gate('buy', () => { }); document.querySelectorAll('.chk input').forEach((c, i) => { if (i < 3) { c.checked = true; c.onchange(); } }); }
    if (md === 'profile') Gamify.profile();
    if (q.get('analyze')) document.querySelector('#run')?.click();
    if (q.get('scroll')) { await w(300); window.scrollTo(0, +q.get('scroll')); }
    if (q.get('el')) { await w(300); const t = document.querySelector(q.get('el')); if (t) window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - (+q.get('off') || 90)); }
    document.querySelectorAll('.toasts > *').forEach(t => t.remove());
  }, 200));
})();
