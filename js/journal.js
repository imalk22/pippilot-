/* ============================================================
   Trading Journal — every closed trade is logged automatically.
   You add: emotion, did I follow my plan, setup quality, mistakes,
   notes & lesson learned. The page turns that into insights.
   Separate journal per workspace (forex / crypto).
   ============================================================ */
const JOURNAL = {
  emotions: [
    { id: 'calm', label: 'Calm', good: true }, { id: 'confident', label: 'Confident', good: true },
    { id: 'unsure', label: 'Unsure' }, { id: 'fomo', label: 'FOMO', bad: true }, { id: 'fear', label: 'Fearful', bad: true },
    { id: 'greedy', label: 'Greedy', bad: true }, { id: 'revenge', label: 'Revenge', bad: true }, { id: 'bored', label: 'Bored', bad: true },
  ],
  mistakes: [
    { id: 'no_setup', label: 'No real setup' }, { id: 'moved_sl', label: 'Moved my stop' }, { id: 'early_exit', label: 'Closed too early' },
    { id: 'oversized', label: 'Position too big' }, { id: 'chased', label: 'Chased price' }, { id: 'against_trend', label: 'Against the trend' },
    { id: 'news', label: 'Traded into news' }, { id: 'no_sl', label: 'No stop loss' },
  ],
};
const jLabel = (list, id) => JOURNAL[list].find(x => x.id === id)?.label || id;

/** All journal-able trades for a workspace: app trades + trades you logged from elsewhere */
function journalEntries(mode) {
  const S = Store.data[mode], J = S.journal;
  const app = S.ideal.history.map(t => {
    const r = S.real.history.find(x => x.id === t.id);
    return { id: t.id, sym: t.sym, side: t.side, entry: t.entry, exit: t.exit, pnl: t.pnl, realPnl: r?.pnl, r: t.r, strategy: t.strategy, why: t.why, t: t.closeT, sizeLabel: t.sizeLabel, source: t.strategy === 'Manual' ? 'Manual' : 'Bot', checks: t.checks };
  });
  const ext = J.manual.map(m => ({ ...m, source: 'External' }));
  return [...app, ...ext].sort((a, b) => b.t - a.t).map(e => ({ ...e, note: J.notes[e.id] || null }));
}
const hasNotes = n => n && (n.emotion || n.plan != null || n.rating || n.text || n.mistakes?.length);

Views.journal = el => {
  const mode = App.mode, S = App.S, J = S.journal;
  let filter = 'all';
  el.innerHTML = `
    <section class="row wrap between"><div><h1 class="hero-title" style="font-size:clamp(30px,3.6vw,46px)">Trading <span class="grad">journal.</span></h1>
      <p class="lead">Every closed trade lands here automatically. Add how you felt and whether you followed your plan — after 20+ entries, the patterns behind your wins and losses become obvious.</p></div>
      <div class="row wrap"><button class="btn" id="csv">${ICONS('download')} Export CSV</button><button class="btn primary" id="add">${ICONS('plus')} Log outside trade</button></div></section>
    <div class="grid g4 mt24 stagger" id="j-stats"></div>
    <div class="grid g2 mt16">
      <div class="card"><div class="card-h"><div class="ico purple">${ICONS('brain')}</div><h3>Insights about you</h3></div><div id="j-ins"></div></div>
      <div class="card"><div class="card-h"><div class="ico">${ICONS('calendar')}</div><h3>P/L calendar</h3><span class="right tiny">last 5 weeks</span></div><div id="j-cal"></div></div>
    </div>
    <div class="grid g3 mt16">
      <div class="card"><div class="card-h"><div class="ico orange">${ICONS('spark')}</div><h3>By emotion</h3></div><div id="j-emo"></div></div>
      <div class="card"><div class="card-h"><div class="ico">${ICONS('layers')}</div><h3>By strategy</h3></div><div id="j-str"></div></div>
      <div class="card"><div class="card-h"><div class="ico red">${ICONS('warn')}</div><h3>Cost of mistakes</h3></div><div id="j-mis"></div></div>
    </div>
    <div class="card mt16"><div class="row wrap between"><div class="row"><div class="ico teal">${ICONS('list')}</div><h3 style="font-size:15px">Entries</h3></div>
      <div class="seg" id="jf">${[['all', 'All'], ['todo', 'Needs notes'], ['win', 'Wins'], ['loss', 'Losses'], ['Manual', 'Manual'], ['Bot', 'Bot'], ['External', 'Outside']].map(([k, v]) => `<button data-f="${k}" class="${k === 'all' ? 'on' : ''}">${v}</button>`).join('')}</div></div>
      <div class="j-list mt16" id="j-list"></div></div>
    <p class="disclaimer">Tip: journal right after a trade closes, while you still remember how you felt. Bot trades are worth reviewing too — would you have taken them?</p>`;

  const groupBars = (rows, empty) => {
    if (!rows.length) return `<div class="empty">${empty}</div>`;
    const max = Math.max(...rows.map(r => Math.abs(r.net)), 1);
    return rows.map(r => `<div style="padding:6px 0"><div class="row between" style="font-size:13px"><span>${r.label} <span class="tiny">· ${r.n} trade${r.n === 1 ? '' : 's'}${r.wr != null ? ` · ${r.wr.toFixed(0)}% win` : ''}</span></span><b class="${r.net >= 0 ? 'up' : 'down'}">${fmtMoney(r.net, true)}</b></div>
      <div style="height:6px;border-radius:6px;background:rgba(127,127,127,.15);margin-top:5px;overflow:hidden"><div class="gbar" data-w="${(Math.abs(r.net) / max) * 100}" style="height:100%;width:0;border-radius:6px;background:var(--${r.net >= 0 ? 'green' : 'red'});transition:width .9s var(--ease)"></div></div></div>`).join('');
  };
  const group = (list, keyFn, labelFn) => {
    const m = {};
    list.forEach(e => [].concat(keyFn(e) ?? []).forEach(k => { (m[k] ??= []).push(e); }));
    return Object.entries(m).map(([k, es]) => ({ label: labelFn(k), n: es.length, net: es.reduce((a, e) => a + e.pnl, 0), wr: (es.filter(e => e.pnl > 0).length / es.length) * 100 })).sort((a, b) => b.net - a.net);
  };

  const render = () => {
    const E = journalEntries(mode), noted = E.filter(e => hasNotes(e.note));
    const net = E.reduce((a, e) => a + e.pnl, 0), wins = E.filter(e => e.pnl > 0);
    const planY = noted.filter(e => e.note.plan === true), planN = noted.filter(e => e.note.plan === false);
    const wr = a => (a.length ? (a.filter(e => e.pnl > 0).length / a.length) * 100 : null);
    const emo = group(noted.filter(e => e.note.emotion), e => e.note.emotion, k => jLabel('emotions', k));
    const tile = (ic, col, k, v, sub) => `<div class="card stat"><div class="label"><span class="ico ${col}">${ICONS(ic)}</span>${k}</div><div class="value">${v}</div><div class="sub muted">${sub}</div></div>`;
    $('#j-stats').innerHTML =
      tile('pen', '', 'Journaled', `${noted.length}<span class="muted" style="font-size:18px">/${E.length}</span>`, E.length - noted.length ? `${E.length - noted.length} waiting for notes` : 'all caught up') +
      tile('wallet', net >= 0 ? 'green' : 'red', 'Net P/L', `<span class="${net >= 0 ? 'up' : 'down'}">${fmtMoney(net, true)}</span>`, `${E.length ? ((wins.length / E.length) * 100).toFixed(0) : 0}% win rate`) +
      tile('check', 'green', 'Plan followed', wr(planY) == null ? '—' : wr(planY).toFixed(0) + '%', `win rate over ${planY.length} trades`) +
      tile('x', 'red', 'Plan broken', wr(planN) == null ? '—' : wr(planN).toFixed(0) + '%', `win rate over ${planN.length} trades`);

    // ---- insights
    const ins = [];
    const add = (ic, col, html) => ins.push(`<div class="insight"><div class="ico ${col}">${ICONS(ic)}</div><div>${html}</div></div>`);
    if (!E.length) add('info', '', 'No closed trades yet. Place a manual trade on the <a href="#home">Dashboard</a>, run the <a href="#bot">Auto Bot</a>, or log a trade from another account.');
    else if (noted.length < 3) add('pen', '', `Add notes to at least <b>3 trades</b> to unlock personal insights. You have ${noted.length} so far — click any entry below.`);
    else {
      if (planY.length && planN.length) {
        const d = wr(planY) - wr(planN), nY = planY.reduce((a, e) => a + e.pnl, 0), nN = planN.reduce((a, e) => a + e.pnl, 0);
        add(d >= 0 ? 'check' : 'warn', d >= 0 ? 'green' : 'orange', d >= 0 ? `When you <b>follow your plan</b> you win ${wr(planY).toFixed(0)}% (${fmtMoney(nY, true)}). When you break it: ${wr(planN).toFixed(0)}% (${fmtMoney(nN, true)}). Discipline is paying you.` : `Breaking your plan has worked better so far (${wr(planN).toFixed(0)}% vs ${wr(planY).toFixed(0)}%). That's usually luck — or a sign your plan needs updating. Review those trades.`);
      }
      const worst = emo[emo.length - 1], best = emo[0];
      if (worst && worst.net < 0) add('warn', 'red', `Your most expensive feeling is <b>${worst.label}</b>: ${fmtMoney(worst.net, true)} over ${worst.n} trade${worst.n > 1 ? 's' : ''}. When you notice it, step away from the chart.`);
      if (best && best.net > 0 && best !== worst) add('spark', 'green', `You trade best when <b>${best.label.toLowerCase()}</b>: ${fmtMoney(best.net, true)}, ${best.wr.toFixed(0)}% win rate.`);
      const mis = group(noted.filter(e => e.note.mistakes?.length), e => e.note.mistakes, k => jLabel('mistakes', k)).sort((a, b) => a.net - b.net);
      if (mis[0]) add('target', 'orange', `Most common costly mistake: <b>${mis[0].label}</b> (${mis[0].n}×, ${fmtMoney(mis[0].net, true)}). Write a rule against it in your trading plan.`);
      const rated = noted.filter(e => e.note.rating);
      const hi = rated.filter(e => e.note.rating >= 4), lo = rated.filter(e => e.note.rating <= 2);
      if (hi.length && lo.length) add('star', 'teal', `A-grade setups (4–5★) won ${wr(hi).toFixed(0)}%, weak setups (1–2★) won ${wr(lo).toFixed(0)}%. ${wr(hi) > wr(lo) ? 'Be pickier — skip the weak ones.' : 'Your ratings don\'t predict results yet; define what an A-grade setup means for you.'}`);
    }
    // streak
    let streak = 0, kind = null; for (const e of E) { const w = e.pnl > 0; if (kind == null) kind = w; if (w !== kind) break; streak++; }
    if (streak >= 3) add(kind ? 'trophy' : 'warn', kind ? 'green' : 'red', kind ? `${streak} wins in a row. Stay humble — don't increase size because of a streak.` : `${streak} losses in a row. That's normal statistically; stick to your risk rules or take a break.`);
    $('#j-ins').innerHTML = ins.join('');

    // ---- calendar
    const dayKey = d => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const byDay = {}; E.forEach(e => { const k = dayKey(new Date(e.t)); byDay[k] = (byDay[k] || 0) + e.pnl; });
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const start = new Date(today); start.setDate(start.getDate() - start.getDay() - 28);
    const maxAbs = Math.max(1, ...Object.values(byDay).map(Math.abs));
    let cal = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<div class="dow">${d}</div>`).join('');
    for (let k = 0; k < 35; k++) {
      const d = new Date(start); d.setDate(start.getDate() + k);
      const v = byDay[dayKey(d)], a = v ? 0.18 + (Math.abs(v) / maxAbs) * 0.6 : 0;
      const bg = v ? `background:${v >= 0 ? `rgba(48,209,88,${a})` : `rgba(255,69,58,${a})`};color:var(--text)` : '';
      cal += `<div class="day ${+d === +today ? 'today' : ''}" style="${bg};${d > today ? 'opacity:.35' : ''}" title="${d.toDateString()}${v ? ': ' + fmtMoney(v, true) : ''}">${d.getDate()}${v ? `<b>${Math.abs(v) >= 1000 ? (v / 1000).toFixed(1) + 'k' : Math.round(v)}</b>` : ''}</div>`;
    }
    $('#j-cal').innerHTML = `<div class="cal">${cal}</div>`;

    // ---- breakdowns
    $('#j-emo').innerHTML = groupBars(emo, 'Tag emotions on your entries to see which feelings cost you money.');
    $('#j-str').innerHTML = groupBars(group(E, e => e.strategy || e.source, k => k), 'No trades yet.');
    $('#j-mis').innerHTML = groupBars(group(noted.filter(e => e.note.mistakes?.length), e => e.note.mistakes, k => jLabel('mistakes', k)).sort((a, b) => a.net - b.net), 'No mistakes tagged yet — honesty here is where the learning happens.');
    requestAnimationFrame(() => $$('.gbar', el).forEach(b => (b.style.width = b.dataset.w + '%')));

    // ---- list
    const L = E.filter(e => filter === 'all' || (filter === 'todo' && !hasNotes(e.note)) || (filter === 'win' && e.pnl > 0) || (filter === 'loss' && e.pnl <= 0) || e.source === filter);
    $('#j-list').innerHTML = L.length ? L.slice(0, 80).map(e => {
      const n = e.note, meta = Feed.get(e.sym)?.meta || { digits: 5 };
      return `<div class="j-entry" data-id="${e.id}"><div class="bar" style="background:var(--${e.pnl > 0 ? 'green' : 'red'})"></div>
        <div style="min-width:0"><div class="row wrap" style="gap:8px"><span class="tag ${e.side === 'buy' ? 'green' : 'red'}">${e.side.toUpperCase()}</span><b>${e.sym}</b><span class="tag">${e.source === 'Bot' ? e.strategy : e.source}</span>
          ${n?.emotion ? `<span class="tag ${JOURNAL.emotions.find(x => x.id === n.emotion)?.bad ? 'orange' : 'blue'}">${jLabel('emotions', n.emotion)}</span>` : ''}
          ${n?.plan === true ? '<span class="tag green">Plan ✓</span>' : n?.plan === false ? '<span class="tag red">Plan ✗</span>' : ''}
          ${n?.rating ? `<span class="tag" style="color:var(--yellow)">${'★'.repeat(n.rating)}</span>` : ''}
          ${(n?.mistakes || []).map(m => `<span class="tag red">${jLabel('mistakes', m)}</span>`).join('')}</div>
          <div class="tiny mt8">${new Date(e.t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} · ${fmtPrice(meta, e.entry)} → ${fmtPrice(meta, e.exit)}${e.why ? ' · ' + e.why : ''}</div>
          ${n?.text ? `<div class="notes">${escapeHTML(n.text)}</div>` : hasNotes(n) ? '' : `<div class="notes" style="color:var(--accent)">${ICONS('pen', 'style="width:13px;vertical-align:-2px"')} Add your notes</div>`}</div>
        <div style="text-align:right"><b class="${e.pnl > 0 ? 'up' : 'down'}" style="font-size:16px">${fmtMoney(e.pnl, true)}</b>${e.r != null ? `<div class="tiny mono">${e.r >= 0 ? '+' : ''}${e.r.toFixed(2)}R</div>` : ''}</div></div>`;
    }).join('') : `<div class="empty">${filter === 'todo' ? 'Every trade has notes. Nice discipline.' : 'Nothing here yet.'}</div>`;
    $$('#j-list .j-entry').forEach(r => (r.onclick = () => openEditor(r.dataset.id)));
  };

  // ---------- editor modal ----------
  const openEditor = id => {
    const e = journalEntries(mode).find(x => x.id === id); if (!e) return;
    const n = { emotion: null, plan: null, rating: 0, mistakes: [], text: '', lesson: '', ...(J.notes[id] || {}) };
    const meta = Feed.get(e.sym)?.meta || { digits: 5 };
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal">
      <div class="row between"><div class="row"><span class="tag ${e.side === 'buy' ? 'green' : 'red'}">${e.side.toUpperCase()}</span><h2 style="font-size:22px;letter-spacing:-.5px">${e.sym}</h2></div><button class="icon-btn" id="x">${ICONS('x')}</button></div>
      <div class="grid g4 mt16">${[['Result', `<span class="${e.pnl > 0 ? 'up' : 'down'}">${fmtMoney(e.pnl, true)}</span>`], ['R multiple', e.r != null ? (e.r >= 0 ? '+' : '') + e.r.toFixed(2) + 'R' : '—'], ['Entry → exit', `<span class="mono" style="font-size:13px">${fmtPrice(meta, e.entry)} → ${fmtPrice(meta, e.exit)}</span>`], [e.realPnl != null ? 'Real-like result' : 'Source', e.realPnl != null ? `<span class="${e.realPnl > 0 ? 'up' : 'down'}">${fmtMoney(e.realPnl, true)}</span>` : e.source]].map(([k, v]) => `<div class="card" style="padding:12px"><div class="tiny">${k}</div><b style="font-size:17px">${v}</b></div>`).join('')}</div>
      ${e.checks?.length ? `<div class="tiny mt12">${e.source === 'Bot' ? 'The bot entered because:' : 'Checks at entry:'} ${e.checks.map(c => `${c.pass ? '✓' : c.pass === false ? '✗' : '–'} ${c.label}`).join(' · ')}</div>` : ''}
      <h3 class="mt24" style="font-size:14px">How did you feel ${e.source === 'Bot' ? 'watching this trade' : 'when you entered'}?</h3>
      <div class="pick-row mt8" id="emo">${JOURNAL.emotions.map(x => `<button class="pick ${x.bad ? 'bad' : x.good ? 'good' : ''} ${n.emotion === x.id ? 'on' : ''}" data-v="${x.id}">${x.label}</button>`).join('')}</div>
      <div class="grid g2 mt16">
        <div><h3 style="font-size:14px">Did you follow your plan?</h3><div class="seg mt8" id="plan"><button data-v="1" class="${n.plan === true ? 'on' : ''}">Yes</button><button data-v="0" class="${n.plan === false ? 'on' : ''}">No</button></div></div>
        <div><h3 style="font-size:14px">Setup quality</h3><div class="stars mt8" id="stars">${[1, 2, 3, 4, 5].map(k => `<button data-v="${k}" class="${k <= n.rating ? 'on' : ''}">${ICONS('star')}</button>`).join('')}</div></div>
      </div>
      <h3 class="mt16" style="font-size:14px">Mistakes (be honest — nobody else sees this)</h3>
      <div class="pick-row mt8" id="mis">${JOURNAL.mistakes.map(x => `<button class="pick bad ${n.mistakes.includes(x.id) ? 'on' : ''}" data-v="${x.id}">${x.label}</button>`).join('')}</div>
      <div class="field mt16"><label>Notes — why did you take it, what happened?</label><textarea class="input" id="txt" placeholder="e.g. Price bounced off support with a bullish engulfing, but I entered late after a big candle…">${escapeHTML(n.text)}</textarea></div>
      <div class="field mt12"><label>Lesson learned</label><textarea class="input" id="les" style="min-height:56px" placeholder="One sentence you want future-you to remember">${escapeHTML(n.lesson)}</textarea></div>
      <div class="row mt16" style="justify-content:space-between">${J.notes[id] || e.source === 'External' ? `<button class="btn" id="del">${e.source === 'External' ? 'Delete trade' : 'Clear notes'}</button>` : '<span></span>'}<button class="btn primary" id="save">${ICONS('check')} Save entry</button></div></div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove();
    bg.onclick = ev => { if (ev.target === bg) close(); };
    $('#x', bg).onclick = close;
    $$('#emo .pick', bg).forEach(b => (b.onclick = () => { const on = !b.classList.contains('on'); $$('#emo .pick', bg).forEach(x => x.classList.remove('on')); b.classList.toggle('on', on); n.emotion = on ? b.dataset.v : null; }));
    $$('#plan button', bg).forEach(b => (b.onclick = () => { $$('#plan button', bg).forEach(x => x.classList.toggle('on', x === b)); n.plan = b.dataset.v === '1'; }));
    $$('#stars button', bg).forEach(b => (b.onclick = () => { n.rating = +b.dataset.v; $$('#stars button', bg).forEach(x => x.classList.toggle('on', +x.dataset.v <= n.rating)); }));
    $$('#mis .pick', bg).forEach(b => (b.onclick = () => { b.classList.toggle('on'); n.mistakes = $$('#mis .pick.on', bg).map(x => x.dataset.v); }));
    $('#save', bg).onclick = () => {
      n.text = $('#txt', bg).value.trim(); n.lesson = $('#les', bg).value.trim();
      const first = !hasNotes(J.notes[id]);
      J.notes[id] = n; Store.save(); close(); render();
      if (first && hasNotes(n)) App.addXP(5, 'Journal entry'); else toast('Journal saved', 'pen', 'accent');
    };
    const del = $('#del', bg);
    if (del) del.onclick = () => {
      if (e.source === 'External') { if (!confirm('Delete this logged trade?')) return; J.manual = J.manual.filter(m => m.id !== id); }
      delete J.notes[id]; Store.save(); close(); render();
    };
  };

  // ---------- log a trade from another account (e.g. your broker demo) ----------
  const openAdd = () => {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    const now = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    bg.innerHTML = `<div class="modal"><div class="row between"><h2 style="font-size:22px;letter-spacing:-.5px">Log an outside trade</h2><button class="icon-btn" id="x">${ICONS('x')}</button></div>
      <p class="muted mt8" style="font-size:14px">For trades you placed on a broker demo account or elsewhere — so all your learning lives in one journal.</p>
      <div class="grid g3 mt16">
        <div class="field"><label>Market</label><select class="input" id="sym">${MARKETS[mode].map(m => `<option>${m.sym}</option>`).join('')}</select></div>
        <div class="field"><label>Side</label><div class="seg" id="side"><button data-v="buy" class="on">Buy</button><button data-v="sell">Sell</button></div></div>
        <div class="field"><label>Closed at</label><input class="input" id="when" type="datetime-local" value="${now}"></div>
        <div class="field"><label>Entry price</label><input class="input" id="en" type="number" step="any"></div>
        <div class="field"><label>Exit price</label><input class="input" id="ex" type="number" step="any"></div>
        <div class="field"><label>Size (${mode === 'crypto' ? 'coins' : 'lots'})</label><input class="input" id="sz" type="number" step="any" value="${mode === 'crypto' ? '0.01' : '0.01'}"></div>
        <div class="field"><label>Money risked ($, optional)</label><input class="input" id="rk" type="number" step="any" placeholder="for R multiple"></div>
        <div class="field"><label>P/L ($) — auto, edit if fees</label><input class="input" id="pl" type="number" step="any"></div>
        <div class="field"><label>Strategy / setup</label><input class="input" id="st" placeholder="e.g. Trend pullback"></div>
      </div>
      <div class="row mt16" style="justify-content:flex-end"><button class="btn primary" id="save">${ICONS('check')} Add & write notes</button></div></div>`;
    document.body.appendChild(bg);
    let side = 'buy', plTouched = false;
    const close = () => bg.remove();
    bg.onclick = ev => { if (ev.target === bg) close(); };
    $('#x', bg).onclick = close;
    const calc = () => {
      if (plTouched) return;
      const meta = Feed.get($('#sym', bg).value).meta, en = +$('#en', bg).value, ex = +$('#ex', bg).value, sz = +$('#sz', bg).value;
      if (en && ex && sz) $('#pl', bg).value = pnlOf(meta, side, en, ex, sz).toFixed(2);
    };
    $$('#side button', bg).forEach(b => (b.onclick = () => { side = b.dataset.v; $$('#side button', bg).forEach(x => x.classList.toggle('on', x === b)); calc(); }));
    ['#sym', '#en', '#ex', '#sz'].forEach(s => ($(s, bg).oninput = calc));
    $('#pl', bg).oninput = () => (plTouched = true);
    $('#save', bg).onclick = () => {
      const en = +$('#en', bg).value, ex = +$('#ex', bg).value, pl = +$('#pl', bg).value, rk = +$('#rk', bg).value;
      if (!en || !ex || isNaN(pl)) { toast('Enter entry, exit and P/L', 'warn', 'orange'); return; }
      const sym = $('#sym', bg).value, sz = +$('#sz', bg).value;
      const id = 'x' + Date.now().toString(36);
      J.manual.push({ id, sym, side, entry: en, exit: ex, pnl: pl, r: rk ? pl / rk : null, strategy: $('#st', bg).value.trim() || 'Outside trade', t: new Date($('#when', bg).value).getTime() || Date.now(), sizeLabel: `${sz} ${mode === 'crypto' ? sym.replace('USDT', '') : 'lots'}` });
      Store.save(); close(); render(); openEditor(id);
    };
  };

  // ---------- CSV export ----------
  $('#csv').onclick = () => {
    const E = journalEntries(mode);
    if (!E.length) { toast('No entries to export yet', 'info', 'orange'); return; }
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['date', 'market', 'side', 'source', 'strategy', 'entry', 'exit', 'size', 'pnl', 'r', 'emotion', 'followed_plan', 'rating', 'mistakes', 'notes', 'lesson']];
    E.forEach(e => { const n = e.note || {}; rows.push([new Date(e.t).toISOString(), e.sym, e.side, e.source, e.strategy, e.entry, e.exit, e.sizeLabel, e.pnl.toFixed(2), e.r?.toFixed(2), n.emotion ? jLabel('emotions', n.emotion) : '', n.plan == null ? '' : n.plan ? 'yes' : 'no', n.rating || '', (n.mistakes || []).map(m => jLabel('mistakes', m)).join('; '), n.text, n.lesson]); });
    const blob = new Blob([rows.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `pippilot-${mode}-journal-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  $('#add').onclick = openAdd;
  $$('#jf button').forEach(b => (b.onclick = () => { filter = b.dataset.f; $$('#jf button').forEach(x => x.classList.toggle('on', x === b)); render(); }));
  App.onBot = ev => { if (ev.type === 'close') render(); };
  render();
};

function escapeHTML(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

// Nudge: when one of YOUR manual trades closes, remind you to journal it
Bot.on(ev => {
  if (ev.type !== 'close') return;
  const last = Store.data[ev.mode].ideal.history[0];
  if (last && last.strategy === 'Manual' && !Store.data[ev.mode].journal.notes[last.id]) setTimeout(() => toast(`${last.sym} closed ${fmtMoney(last.pnl, true)} — add it to your Journal`, 'pen', 'accent'), 900);
});
