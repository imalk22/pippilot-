/* ============================================================
   Animated story scenes (SVG + SMIL) and beginner stories
   Every lesson for beginners opens with a short animated story:
   one idea per slide, plain words, a moving picture.
   ============================================================ */
const SCENES = (() => {
  const A = 'var(--accent)', G = 'var(--green)', R = 'var(--red)', T = 'var(--text)', T2 = 'var(--text2)', T3 = 'var(--text3)', O = 'var(--orange)', Y = 'var(--yellow)', P = 'var(--purple)';
  const svg = inner => `<svg viewBox="0 0 400 220" class="scene">${inner}</svg>`;
  const txt = (x, y, s, fill = T2, size = 13, w = 600, extra = '') => `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${w}" text-anchor="middle" ${extra}>${s}</text>`;
  const fadeIn = (begin, dur = 0.5) => `<animate attributeName="opacity" from="0" to="1" begin="${begin}s" dur="${dur}s" fill="freeze"/>`;
  const draw = (len, dur = 2, begin = 0) => `stroke-dasharray="${len}" stroke-dashoffset="${len}"><animate attributeName="stroke-dashoffset" from="${len}" to="0" dur="${dur}s" begin="${begin}s" fill="freeze"/`;
  const person = (x, col, label) => `<g><circle cx="${x}" cy="70" r="18" fill="${col}"/><rect x="${x - 22}" y="92" width="44" height="50" rx="16" fill="${col}" opacity=".85"/>${txt(x, 165, label)}</g>`;
  const coin = (sym, col) => `<circle r="15" fill="${col}"/><text y="5" fill="#fff" font-size="14" font-weight="800" text-anchor="middle">${sym}</text>`;
  const axes = `<line x1="40" y1="190" x2="370" y2="190" stroke="${T3}" stroke-width="1.5"/><line x1="40" y1="20" x2="40" y2="190" stroke="${T3}" stroke-width="1.5"/>`;
  const face = (x, mouth, col, eyes = 'dots') => `<g transform="translate(${x},95)"><circle r="34" fill="${col}" opacity=".9"/>${eyes === 'dollar' ? `<text x="-12" y="-4" font-size="16" font-weight="800" fill="#fff" text-anchor="middle">$</text><text x="12" y="-4" font-size="16" font-weight="800" fill="#fff" text-anchor="middle">$</text>` : `<circle cx="-11" cy="-8" r="4" fill="#fff"/><circle cx="11" cy="-8" r="4" fill="#fff"/>`}<path d="${mouth}" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>`;

  return {
    exchange: () => svg(`${person(70, A, 'You (euros)')}${person(330, G, 'Someone with dollars')}
      <g>${coin('€', A)}<animateTransform attributeName="transform" type="translate" values="105,85;295,85" dur="2s" repeatCount="indefinite"/></g>
      <g>${coin('$', G)}<animateTransform attributeName="transform" type="translate" values="295,120;105,120" dur="2s" repeatCount="indefinite"/></g>
      ${txt(200, 205, 'Swapping one currency for another = forex', T, 14, 700)}`),
    market24: () => svg(`<g transform="translate(120,105)"><circle r="62" fill="none" stroke="${A}" stroke-width="3"/><ellipse rx="25" ry="62" fill="none" stroke="${A}" stroke-width="2" opacity=".6"><animate attributeName="rx" values="25;62;25" dur="3s" repeatCount="indefinite"/></ellipse><line x1="-62" x2="62" stroke="${A}" stroke-width="2" opacity=".6"/>
      ${[[-30, -30, 0], [25, -10, 0.7], [-10, 30, 1.4], [35, 25, 2.1]].map(([x, y, b]) => `<circle cx="${x}" cy="${y}" r="6" fill="${Y}" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="2.8s" begin="${b}s" repeatCount="indefinite"/></circle>`).join('')}</g>
      <g transform="translate(290,105)"><circle r="50" fill="var(--card-hi)" stroke="${T3}" stroke-width="2"/><line y2="-38" stroke="${T}" stroke-width="3" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="3s" repeatCount="indefinite"/></line><line y2="-24" stroke="${O}" stroke-width="4" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="36s" repeatCount="indefinite"/></line><circle r="5" fill="${T}"/></g>
      ${txt(200, 205, 'Open 24 hours a day, Monday to Friday', T, 14, 700)}`),
    buyUp: () => svg(`${axes}<polyline points="50,160 100,150 140,155 180,120 220,128 260,90 300,96 350,50" fill="none" stroke="${G}" stroke-width="4" stroke-linejoin="round" ${draw(420, 2.2)}></polyline>
      <g>${coin('B', A)}<animateTransform attributeName="transform" type="translate" values="50,160" dur="0.1s" fill="freeze"/></g>${txt(50, 135, 'BUY', A, 12, 800)}
      <g opacity="0">${fadeIn(2.2)}<rect x="300" y="20" width="80" height="30" rx="15" fill="${G}"/>${txt(340, 40, '+ profit', '#fff', 13, 800)}</g>
      ${txt(210, 212, 'Buy low → price rises → sell higher', T, 14, 700)}`),
    sellDown: () => svg(`${axes}<polyline points="50,50 100,62 140,58 180,95 220,88 260,125 300,120 350,165" fill="none" stroke="${R}" stroke-width="4" stroke-linejoin="round" ${draw(420, 2.2)}></polyline>
      <g>${coin('S', O)}<animateTransform attributeName="transform" type="translate" values="50,50" dur="0.1s" fill="freeze"/></g>${txt(50, 30, 'SELL', O, 12, 800)}
      <g opacity="0">${fadeIn(2.2)}<rect x="290" y="175" width="90" height="30" rx="15" fill="${G}"/>${txt(335, 195, '+ profit', '#fff', 13, 800)}</g>
      ${txt(190, 212, 'You can also SELL first and profit when price falls', T, 13, 700)}`),
    seesaw: () => svg(`<path d="M180 190 L220 190 L200 150 Z" fill="${T3}"/><g><animateTransform attributeName="transform" type="rotate" values="-9 200 150;9 200 150;-9 200 150" dur="3.5s" repeatCount="indefinite"/>
      <rect x="60" y="145" width="280" height="10" rx="5" fill="${T2}"/><g transform="translate(90,115)">${coin('€', A)}</g><g transform="translate(310,115)">${coin('$', G)}</g></g>
      ${txt(200, 40, 'EUR / USD', T, 22, 800)}${txt(200, 64, 'Euro stronger → price up · Dollar stronger → price down', T2, 12.5)}`),
    pip: () => svg(`<rect x="40" y="90" width="320" height="40" rx="10" fill="var(--card-hi)" stroke="${T3}"/>${Array.from({ length: 11 }, (_, k) => `<line x1="${60 + k * 28}" x2="${60 + k * 28}" y1="90" y2="${k % 5 === 0 ? 120 : 108}" stroke="${T3}" stroke-width="2"/>`).join('')}
      <g><path d="M0 -14 L8 -26 L-8 -26 Z" fill="${A}"/><animateTransform attributeName="transform" type="translate" values="60,92;88,92;116,92;144,92;172,92;200,92;228,92;256,92;284,92;312,92;340,92" dur="5.5s" calcMode="discrete" repeatCount="indefinite"/></g>
      ${txt(200, 50, '1 pip = the tiny 4th decimal: 1.0850 → 1.0851', T, 15, 700)}${txt(200, 160, 'Each tick on the ruler is one pip', T2, 13)}${txt(200, 190, 'Traders count moves in pips, like steps', T3, 12)}`),
    lots: () => svg(`${[[80, 26, '0.01 lot', '≈ $0.10 / pip', 0.2], [190, 46, '0.10 lot', '≈ $1 / pip', 0.9], [310, 76, '1.00 lot', '≈ $10 / pip', 1.6]].map(([x, s, a, b, d]) => `<g opacity="0">${fadeIn(d)}<rect x="${x - s / 2}" y="${150 - s}" width="${s}" height="${s}" rx="8" fill="${A}" opacity=".85"/>${txt(x, 172, a, T, 13, 700)}${txt(x, 190, b, G, 12, 700)}</g>`).join('')}
      ${txt(200, 40, 'Lot size = how big your trade is', T, 16, 800)}${txt(200, 62, 'Start tiny (0.01) while you learn', T2, 12.5)}`),
    leverage: () => svg(`<path d="M190 175 L210 175 L200 155 Z" fill="${T3}"/><g><animateTransform attributeName="transform" type="rotate" values="12 200 155;-8 200 155;12 200 155" dur="3s" repeatCount="indefinite"/>
      <rect x="40" y="150" width="320" height="8" rx="4" fill="${T2}"/><g transform="translate(70,135)">${coin('$', G)}</g><rect x="290" y="88" width="60" height="60" rx="8" fill="${A}"/>${txt(320, 124, '×30', '#fff', 16, 800)}</g>
      ${txt(200, 40, 'Leverage: a small deposit moves a big position', T, 15, 700)}${txt(200, 205, 'Bigger profits — and bigger losses', R, 13, 700)}`),
    spread: () => svg(`<rect x="50" y="70" width="120" height="60" rx="14" fill="${R}" opacity=".9"/>${txt(110, 95, 'SELL price', '#fff', 11, 600)}${txt(110, 118, '1.08500', '#fff', 18, 800)}
      <rect x="230" y="70" width="120" height="60" rx="14" fill="${G}" opacity=".9"/>${txt(290, 95, 'BUY price', '#fff', 11, 600)}${txt(290, 118, '1.08512', '#fff', 18, 800)}
      <path d="M175 100 L225 100" stroke="${Y}" stroke-width="3" stroke-dasharray="4 4"><animate attributeName="stroke-width" values="2;5;2" dur="1.2s" repeatCount="indefinite"/></path>
      <g>${coin('¢', Y)}<animateTransform attributeName="transform" type="translate" values="200,30;200,100;200,100" keyTimes="0;.6;1" dur="2s" repeatCount="indefinite"/></g>
      ${txt(200, 165, 'The small gap = spread = the broker\'s fee', T, 14, 700)}${txt(200, 188, 'Every trade starts a tiny bit negative', T2, 12.5)}`),
    candle: () => svg(`<line x1="200" x2="200" y1="30" y2="190" stroke="${G}" stroke-width="3" opacity="0">${fadeIn(1.4)}</line>
      <rect x="175" width="50" rx="4" fill="${G}" y="150" height="0"><animate attributeName="y" from="150" to="70" dur="1.4s" fill="freeze"/><animate attributeName="height" from="0" to="80" dur="1.4s" fill="freeze"/></rect>
      ${[['High', 30, 1.6], ['Close', 70, 1.9], ['Open', 150, 2.2], ['Low', 190, 2.5]].map(([n, y, b]) => `<g opacity="0">${fadeIn(b)}<line x1="232" x2="262" y1="${y}" y2="${y}" stroke="${T3}" stroke-dasharray="3 3"/><text x="268" y="${y + 4}" fill="${T}" font-size="13" font-weight="700">${n}</text></g>`).join('')}
      ${txt(90, 100, 'One candle =', T2, 13)}${txt(90, 120, '15 minutes', T, 15, 800)}${txt(90, 140, 'of price', T2, 13)}`),
    trend: () => svg(`<polyline points="40,190 90,140 120,160 170,105 200,125 250,70 280,90 340,35" fill="none" stroke="${G}" stroke-width="4" stroke-linejoin="round" ${draw(470, 2.4)}></polyline>
      <circle r="9" fill="${A}"><animateMotion dur="2.4s" fill="freeze" path="M40,190 L90,140 L120,160 L170,105 L200,125 L250,70 L280,90 L340,35"/></circle>
      ${[[90, 140, 'HH'], [120, 160, 'HL'], [170, 105, 'HH'], [200, 125, 'HL'], [250, 70, 'HH']].map(([x, y, l], k) => `<g opacity="0">${fadeIn(0.6 + k * 0.35)}${txt(x, l === 'HH' ? y - 12 : y + 22, l, l === 'HH' ? G : Y, 12, 800)}</g>`).join('')}
      ${txt(300, 190, 'Uptrend = stairs going up', T, 13, 700)}`),
    support: () => svg(`<rect x="40" y="160" width="320" height="10" rx="5" fill="${G}" opacity=".85"/>${txt(200, 192, 'SUPPORT — a floor where buyers step in', G, 13, 800)}
      <rect x="40" y="30" width="320" height="10" rx="5" fill="${R}" opacity=".85"/>${txt(200, 24, 'RESISTANCE — a ceiling where sellers appear', R, 12, 800)}
      <circle r="12" fill="${A}" cx="200"><animate attributeName="cy" values="52;148;52" dur="1.6s" repeatCount="indefinite" calcMode="spline" keySplines=".5 0 1 1;0 0 .5 1"/><animate attributeName="cx" values="80;200;320;200;80" dur="6.4s" repeatCount="indefinite"/></circle>`),
    stopLoss: () => svg(`${axes}<line x1="40" x2="370" y1="150" y2="150" stroke="${R}" stroke-width="2.5" stroke-dasharray="6 5"/><text x="365" y="143" fill="${R}" font-size="12" font-weight="800" text-anchor="end">STOP LOSS</text>
      <polyline points="50,80 100,90 150,85 200,110 250,130 290,150" fill="none" stroke="${T2}" stroke-width="3.5" ${draw(280, 2)}></polyline>
      <g opacity="0">${fadeIn(2)}<path d="M290 120 l22 8 v14 c0 14-10 22-22 26 c-12-4-22-12-22-26 v-14 z" fill="${A}"/><path d="M281 142 l6 6 l12-12" stroke="#fff" stroke-width="3" fill="none"/></g>
      <g opacity="0">${fadeIn(2.4)}${txt(200, 50, 'Trade closes automatically — loss stays small', T, 14, 700)}</g>`),
    riskPie: () => svg(`<g transform="translate(130,110)"><circle r="70" fill="${A}" opacity=".25"/><circle r="70" fill="none" stroke="${A}" stroke-width="3"/><path d="M0 0 L0 -70 A70 70 0 0 1 4.4 -69.9 Z" fill="${R}" transform="scale(1.6)"><animateTransform attributeName="transform" type="scale" values="1.4;1.9;1.4" dur="1.4s" repeatCount="indefinite"/></path></g>
      ${txt(290, 90, 'Your account = $10,000', T, 14, 700)}${txt(290, 115, 'Risk per trade = 1%', R, 16, 800)}${txt(290, 140, '= only $100', T2, 13)}${txt(290, 170, '10 losses in a row? Still OK.', G, 12.5, 700)}`),
    rr: () => svg(`<rect x="110" width="70" rx="10" fill="${R}" y="150" height="0"><animate attributeName="y" from="150" to="100" dur="0.8s" fill="freeze"/><animate attributeName="height" from="0" to="50" dur="0.8s" fill="freeze"/></rect>
      <rect x="220" width="70" rx="10" fill="${G}" y="150" height="0"><animate attributeName="y" from="150" to="50" dur="1.2s" begin=".6s" fill="freeze"/><animate attributeName="height" from="0" to="100" dur="1.2s" begin=".6s" fill="freeze"/></rect>
      ${txt(145, 172, 'Risk $100', R, 13, 800)}${txt(255, 172, 'Reward $200', G, 13, 800)}${txt(200, 28, 'Aim to win more than you risk (1 : 2)', T, 15, 700)}${txt(200, 200, 'Then you can be wrong more than half the time and still profit', T2, 11.5)}`),
    emotions: () => svg(`${[[80, 'M-14 14 L14 14', G, 'Calm', 'dots', 0], [200, 'M-12 18 Q0 4 12 18', O, 'Fear', 'dots', 1], [320, 'M-14 10 Q0 26 14 10', P, 'Greed', 'dollar', 2]].map(([x, m, c, l, e, k]) => `<g opacity=".25"><animate attributeName="opacity" values=".25;1;1;.25" keyTimes="0;.1;.33;.43" dur="4.5s" begin="${k * 1.5}s" repeatCount="indefinite"/>${face(x, m, c, e)}${txt(x, 160, l, T, 14, 800)}</g>`).join('')}
      ${txt(200, 200, 'Feelings make you break your rules. A plan (or a bot) doesn\'t feel.', T2, 12)}`),
    bot: () => svg(`<rect x="40" y="60" width="110" height="90" rx="20" fill="${A}"/><circle cx="75" cy="100" r="9" fill="#fff"><animate attributeName="r" values="9;1;9" dur="3s" keyTimes="0;.05;.1" repeatCount="indefinite"/></circle><circle cx="115" cy="100" r="9" fill="#fff"><animate attributeName="r" values="9;1;9" dur="3s" keyTimes="0;.05;.1" repeatCount="indefinite"/></circle><rect x="72" y="122" width="46" height="6" rx="3" fill="#fff"/><line x1="95" x2="95" y1="60" y2="40" stroke="${A}" stroke-width="4"/><circle cx="95" cy="36" r="6" fill="${Y}"/>
      ${['Trend ✓', 'Momentum ✓', 'Levels ✓', 'Risk ✓', 'Final check ✓'].map((t, k) => `<g opacity="0">${fadeIn(0.4 + k * 0.5, 0.3)}<rect x="190" y="${35 + k * 32}" width="170" height="24" rx="12" fill="${k === 4 ? G : 'var(--card-hi)'}"/><text x="205" y="${52 + k * 32}" fill="${k === 4 ? '#fff' : T}" font-size="12.5" font-weight="700">${t}</text></g>`).join('')}
      ${txt(95, 185, 'Checks rules every candle', T2, 12)}`),
    journey: () => svg(`<path d="M40 150 C 110 150 110 70 200 70 S 290 150 360 110" fill="none" stroke="${T3}" stroke-width="3" stroke-dasharray="6 6"/>${[[40, 150, 'Learn'], [120, 118, 'Practice'], [200, 70, 'Demo'], [280, 118, 'Small real'], [360, 110, 'Grow']].map(([x, y, l], k) => `<g><circle cx="${x}" cy="${y}" r="16" fill="var(--card-hi)" stroke="${T3}" stroke-width="2"><animate attributeName="fill" to="${k < 4 ? G : A}" begin="${0.4 + k * 0.5}s" dur=".3s" fill="freeze"/></circle><text x="${x}" y="${y + 5}" fill="#fff" font-size="13" font-weight="800" text-anchor="middle">${k + 1}</text>${txt(x, y + 36, l, T, 12, 700)}</g>`).join('')}
      ${txt(200, 30, 'Never jump straight to real money', T, 15, 700)}`),
    blockchain: () => svg(`${[0, 1, 2, 3].map(k => `<g opacity="0">${fadeIn(k * 0.5)}<rect x="${30 + k * 92}" y="80" width="70" height="60" rx="10" fill="${O}" opacity=".9"/>${txt(65 + k * 92, 108, 'Block', '#fff', 11, 600)}${txt(65 + k * 92, 126, '#' + (k + 1), '#fff', 15, 800)}${k ? `<line x1="${8 + k * 92}" x2="${30 + k * 92}" y1="110" y2="110" stroke="${T2}" stroke-width="4"/>` : ''}</g>`).join('')}
      ${txt(200, 45, 'A blockchain = a shared record book', T, 15, 700)}${txt(200, 175, 'Every block links to the one before — very hard to fake', T2, 12.5)}`),
    wallet: () => svg(`<rect x="150" y="95" width="100" height="80" rx="14" fill="${O}"/><path d="M170 95 V75 a30 30 0 0 1 60 0 V95" fill="none" stroke="${T2}" stroke-width="8"><animateTransform attributeName="transform" type="translate" values="0,0;0,-12;0,0" dur="2.4s" repeatCount="indefinite"/></path><circle cx="200" cy="130" r="9" fill="#fff"/><rect x="196" y="132" width="8" height="20" rx="3" fill="#fff"/>
      ${txt(200, 35, 'Your seed phrase is the master key', T, 15, 700)}${txt(200, 205, 'Lose it → lose the coins. Share it → get robbed.', R, 12.5, 700)}`),
    maLine: () => svg(`${axes}<polyline points="50,140 70,110 90,150 110,100 130,135 150,90 170,120 190,80 210,115 230,70 250,105 270,60 290,95 310,55 330,80 350,45" fill="none" stroke="${T3}" stroke-width="2" ${draw(700, 1.5)}></polyline>
      <path d="M50 135 C 120 120 200 100 350 65" fill="none" stroke="${O}" stroke-width="4" ${draw(330, 2, 1)}></path>
      ${txt(210, 212, 'A moving average smooths the noise into one clear line', T, 13, 700)}`),
    rsi: () => svg(`<path d="M80 170 A120 120 0 0 1 320 170" fill="none" stroke="var(--card-hi)" stroke-width="22"/><path d="M80 170 A120 120 0 0 1 116 85" fill="none" stroke="${G}" stroke-width="22"/><path d="M284 85 A120 120 0 0 1 320 170" fill="none" stroke="${R}" stroke-width="22"/>
      <line x1="200" y1="170" x2="200" y2="70" stroke="${T}" stroke-width="5" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" values="-70 200 170;70 200 170;-70 200 170" dur="4s" repeatCount="indefinite"/></line><circle cx="200" cy="170" r="10" fill="${T}"/>
      ${txt(85, 200, 'Oversold < 30', G, 12, 800)}${txt(315, 200, 'Overbought > 70', R, 12, 800)}${txt(200, 30, 'RSI: has price run too far, too fast?', T, 15, 700)}`),
    news: () => svg(`<rect x="40" y="50" width="130" height="120" rx="10" fill="var(--card-hi)" stroke="${T3}"/>${txt(105, 78, 'NEWS', T, 16, 800)}${[95, 110, 125, 140, 155].map(y => `<rect x="55" y="${y}" width="${y === 155 ? 60 : 100}" height="6" rx="3" fill="${T3}"/>`).join('')}
      <polyline points="200,140 240,138 260,140 275,60 290,150 310,120 350,110" fill="none" stroke="${Y}" stroke-width="4" ${draw(380, 1.4, 0.4)}></polyline>
      ${txt(270, 190, 'Big news = sudden spikes', T, 14, 700)}`),
  };
})();

/** Plain-language stories for beginner lessons: [scene, title, text] */
const STORIES = {
  'what-is-forex': [['exchange', 'Imagine a trip abroad', 'You land in America with euros. To buy coffee you swap them for dollars. That swap is forex — foreign exchange.'], ['market24', 'The world\'s biggest market', 'Banks, companies and people swap money all day, every weekday — about $7.5 trillion a day.'], ['buyUp', 'How traders profit', 'If you think the euro will get stronger, you buy it. If it does, you sell it back for more than you paid.'], ['sellDown', 'Profit when prices fall too', 'Think it will get weaker? You can sell first and buy back cheaper later. Up or down — both can make (or lose) money.']],
  'pairs': [['seesaw', 'Currencies are always in pairs', 'EUR/USD is like a seesaw. When the euro gets stronger, the price goes up. When the dollar gets stronger, it goes down.'], ['buyUp', 'Buying a pair', 'Buying EUR/USD means: "I think the euro will beat the dollar."']],
  'pips-lots': [['pip', 'Pips: the steps of price', 'Prices move in tiny steps called pips. EUR/USD 1.0850 → 1.0870 is a 20-pip move.'], ['lots', 'Lots: the size of your bet', 'The lot size decides how many dollars each pip is worth. Beginners use the smallest: 0.01.']],
  'leverage': [['leverage', 'Leverage is a magnifying glass', 'The broker lets $1,000 control $30,000. Nice when you\'re right — painful when you\'re wrong.'], ['riskPie', 'Protect yourself', 'Leverage doesn\'t decide your risk — your stop loss and lot size do. Keep every trade small.']],
  'spread': [['spread', 'Two prices, one small gap', 'There\'s always a buy price and a slightly lower sell price. That gap is how the broker gets paid.']],
  'sessions': [['market24', 'The market follows the sun', 'Sydney opens, then Tokyo, then London, then New York. The busiest time is when London and New York overlap.'], ['news', 'Watch out for news', 'Big announcements (like US jobs data) can make price jump in seconds.']],
  'candles': [['candle', 'A candle tells a 15-minute story', 'Where price started (open), its highest and lowest points, and where it ended (close). Green = went up. Red = went down.']],
  'trends': [['trend', 'Trends are staircases', 'In an uptrend, each high is higher than the last, and each dip stops higher too. Trade with the stairs, not against them.']],
  'sr': [['support', 'Floors and ceilings', 'Prices often bounce at levels where they turned before. Floors are support, ceilings are resistance.']],
  'ma': [['maLine', 'Smoothing the noise', 'A moving average is the average price of the last few candles, drawn as a line. If price is above it and it points up, the trend is up.']],
  'rsi': [['rsi', 'A speedometer for price', 'RSI goes from 0 to 100. Above 70, price ran up very fast. Below 30, it fell very fast. It hints when a move may be tired.']],
  'one-percent': [['stopLoss', 'Always have an exit', 'A stop loss is an automatic "close my trade if price goes here" order. It keeps one bad trade from hurting you badly.'], ['riskPie', 'The 1% rule', 'Never risk more than 1% of your account on one trade. Then even a long losing streak won\'t knock you out.']],
  'expectancy': [['rr', 'Win bigger than you lose', 'If you risk $100 to make $200, you only need to win about 1 trade in 3 to break even.']],
  'how-bots': [['bot', 'A bot is your rules, written as code', 'It checks the same list every 15 minutes, never gets tired and never gets scared. If the rules are bad, it loses — consistently.']],
  'psychology': [['emotions', 'Your brain is the hardest part', 'Fear makes you close winners early. Greed makes you trade too big. A written plan protects you from yourself.']],
  'going-live': [['journey', 'Take it step by step', 'Learn here, practise with fake money, test on a broker demo account, then — only if results are good — start very small with real money.']],
  'mtf': [['trend', 'Zoom out first', 'A small dip on a 15-minute chart might just be a pause in a big uptrend on the 4-hour chart. The bigger picture usually wins.']],
  'certainty': [['bot', 'No one is ever 100% sure', 'The bot checks 14 things before trading. That makes it picky — not perfect. Every trade still needs a stop loss.']],
  'c-what': [['blockchain', 'Money without a bank', 'Bitcoin is digital money recorded on a shared public record book called a blockchain. Nobody controls it alone.'], ['market24', 'Crypto never sleeps', 'Unlike forex, crypto trades 24 hours a day, 7 days a week — weekends too.']],
  'c-liq': [['leverage', 'Leverage in crypto is extreme', 'Some exchanges offer 100× leverage. A 1% move can wipe out the whole position — that\'s called liquidation.']],
  'c-custody': [['wallet', 'Keys = ownership', 'Whoever has the keys (seed phrase) owns the coins. Never type it into a website or share it with anyone.']],
};
