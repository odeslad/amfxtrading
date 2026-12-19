const fs = require('fs');
const path = require('path');

const scheme = ({ title, note, pts, level, from, to, mark, pierce }) => {
  const line = pts.map(p => p.join(',')).join(' ');
  const [mx, my] = mark.at;
  const marker = mark.kind === 'no'
    ? `<path d="M${mx - 6},${my - 6} l12,12 M${mx + 6},${my - 6} l-12,12" stroke="#c0392b" stroke-width="2.5" fill="none"/>`
    : `<path d="M${mx},${my + 16} v-12 M${mx - 5},${my + 9} l5,-6 l5,6" stroke="#c0392b" stroke-width="2" fill="none"/>`;
  const tri = pierce ? `<polygon points="${pierce}" fill="#c0392b" opacity=".75"/>` : '';
  return `<figure class="scheme"><svg viewBox="0 0 200 160" xmlns="http://www.w3.org/2000/svg">
    <polyline points="${line}" fill="none" stroke="#111" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    ${tri}<line x1="${from}" x2="${to}" y1="${level}" y2="${level}" stroke="#c0392b" stroke-width="2"/>${marker}
  </svg><figcaption><strong>${title}</strong><span>${note}</span></figcaption></figure>`;
};

const structure = [
  { title: 'Fallo', note: 'El segundo mínimo queda por encima del primero: no consigue hacer nuevo mínimo.',
    pts: [[10, 12], [38, 92], [52, 52], [80, 138], [93, 100], [106, 120], [120, 64], [133, 100], [162, 26]], level: 100, from: 89, to: 168, mark: { kind: 'in', at: [133, 106] } },
  { title: 'Doble suelo / techo', note: 'El segundo mínimo llega a la altura del primero.',
    pts: [[10, 15], [34, 82], [50, 48], [72, 138], [88, 98], [108, 138], [128, 72], [142, 98], [170, 28]], level: 98, from: 84, to: 176, mark: { kind: 'in', at: [142, 104] } },
  { title: 'Trampa', note: 'El segundo mínimo perfora el primero, hace nuevo mínimo y se gira.',
    pts: [[10, 15], [30, 76], [50, 44], [72, 124], [90, 94], [110, 146], [128, 68], [142, 94], [172, 18]], level: 94, from: 86, to: 178, mark: { kind: 'in', at: [142, 100] } },
];
const strength = [
  { title: 'Débil', note: 'El retroceso perfora el nivel. Sigue valiendo: la entrada llega cuando el precio recupera el nivel.',
    pts: [[10, 20], [36, 96], [54, 58], [78, 140], [96, 96], [116, 140], [132, 70], [150, 116], [176, 30]], level: 96, from: 92, to: 182, mark: { kind: 'in', at: [150, 124] }, pierce: '141,96 150,116 157,96' },
  { title: 'Normal', note: 'El retroceso llega al nivel y se gira en él.',
    pts: [[10, 20], [36, 96], [54, 58], [78, 140], [96, 96], [116, 140], [132, 66], [146, 96], [176, 22]], level: 96, from: 92, to: 182, mark: { kind: 'in', at: [146, 102] } },
  { title: 'Fuerte', note: 'El retroceso no llega al nivel. No hay entrada de arranque.',
    pts: [[10, 20], [36, 96], [54, 58], [78, 140], [96, 96], [112, 116], [134, 54], [150, 82], [176, 18]], level: 96, from: 92, to: 150, mark: { kind: 'no', at: [164, 104] } },
];

const nestedScheme = ({ title, note, pts, lows, guides, level }) => {
  const [lx1, lx2, ly] = level;
  const line = pts.map(p => p.join(',')).join(' ');
  const labels = lows.map(([x, y], i) => `<text x="${x}" y="${y + 14}" font-size="11" font-weight="700" text-anchor="middle" fill="#c0392b">${i + 1}</text>`).join('');
  const refs = guides.map(([x1, x2, y]) => `<line x1="${x1}" x2="${x2}" y1="${y}" y2="${y}" stroke="#999" stroke-width="1" stroke-dasharray="3 3"/>`).join('');
  return `<figure class="scheme"><svg viewBox="0 0 200 170" xmlns="http://www.w3.org/2000/svg">
    ${refs}<polyline points="${line}" fill="none" stroke="#111" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><line x1="${lx1}" x2="${lx2}" y1="${ly}" y2="${ly}" stroke="#c0392b" stroke-width="2"/>${labels}
  </svg><figcaption><strong>${title}</strong><span>${note}</span></figcaption></figure>`;
};

const nested = [
  { title: 'Fallo + trampa', note: 'El mínimo 2 queda por encima del 1 (fallo). El mínimo 3 perfora el 2 sin llegar al 1 y se gira (trampa).',
    pts: [[10, 18], [38, 140], [60, 72], [82, 108], [106, 50], [130, 126], [182, 14]], lows: [[38, 140], [82, 108], [130, 126]], guides: [[82, 150, 108]], level: [54, 128, 72] },
  { title: 'Fallo + doble suelo', note: 'El mínimo 2 queda por encima del 1 (fallo). El mínimo 3 llega a la altura del 2 (doble suelo).',
    pts: [[10, 18], [38, 140], [60, 72], [82, 108], [106, 50], [130, 108], [182, 14]], lows: [[38, 140], [82, 108], [130, 108]], guides: [[82, 150, 108]], level: [54, 128, 72] },
  { title: 'Doble suelo + trampa', note: 'El mínimo 2 llega a la altura del 1 (doble suelo). El mínimo 3 perfora los dos y se gira (trampa).',
    pts: [[10, 18], [38, 124], [60, 66], [82, 124], [106, 52], [130, 144], [182, 14]], lows: [[38, 124], [82, 124], [130, 144]], guides: [[38, 150, 124]], level: [54, 128, 66] },
];

const candles = [[50, 130, 40, 30, 134], [78, 40, 80, 22, 86], [106, 80, 58, 50, 84], [134, 58, 100, 54, 104], [162, 100, 132, 98, 140]];
const compactExtreme = `<figure class="scheme"><svg viewBox="0 0 200 160" xmlns="http://www.w3.org/2000/svg">
    ${candles.map(([x, o, c, h, l]) => { const up = c < o; const col = up ? '#2e9e6b' : '#c0392b';
      return `<line x1="${x}" x2="${x}" y1="${h}" y2="${l}" stroke="${col}" stroke-width="1.5"/><rect x="${x - 9}" y="${Math.min(o, c)}" width="18" height="${Math.abs(o - c)}" fill="${col}"/>`; }).join('')}
  </svg><figcaption><strong>Compacto: 1 hora (o diario)</strong><span>El extremo son cuatro o cinco velas: una subida, un máximo y la caída. La figura no se distingue.</span></figcaption></figure>`;
const detailPts = [[8, 140], [40, 22], [62, 74], [86, 40], [112, 98], [128, 74], [164, 152]];
const detailedExtreme = `<figure class="scheme"><svg viewBox="0 0 200 160" xmlns="http://www.w3.org/2000/svg">
    <polyline points="${detailPts.map(p => p.join(',')).join(' ')}" fill="none" stroke="#111" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    <line x1="58" x2="156" y1="74" y2="74" stroke="#c0392b" stroke-width="2"/>
    <text x="40" y="15" font-size="11" font-weight="700" text-anchor="middle" fill="#c0392b">1</text>
    <text x="86" y="33" font-size="11" font-weight="700" text-anchor="middle" fill="#c0392b">2</text>
  </svg><figcaption><strong>Detallado: 5 minutos (o 1 hora)</strong><span>El mismo extremo por dentro: máximo 1, punto intermedio (línea roja), máximo 2 más bajo (fallo), rotura del punto intermedio y vuelta a él.</span></figcaption></figure>`;

const smooth = pts => pts.map(([x, y], i) => {
  if (i === 0) return `M${x},${y}`;
  const p0 = pts[i - 2] || pts[i - 1], p1 = pts[i - 1], p3 = pts[i + 1] || pts[i];
  return `C${p1[0] + (x - p0[0]) / 6},${p1[1] + (y - p0[1]) / 6} ${x - (p3[0] - p1[0]) / 6},${y - (p3[1] - p1[1]) / 6} ${x},${y}`;
}).join(' ');
const FAST = '#e08a00', SLOW = '#1f78b4', RED = '#c0392b', GREEN = '#2e9e6b';
const arrow = ({ x, y, dir }) => dir === 'up'
  ? `<path d="M${x},${y + 17} V${y + 6}" stroke="${GREEN}" stroke-width="2.4"/><polygon points="${x - 5},${y + 8} ${x},${y} ${x + 5},${y + 8}" fill="${GREEN}"/>`
  : `<path d="M${x},${y - 17} V${y - 6}" stroke="${RED}" stroke-width="2.4"/><polygon points="${x - 5},${y - 8} ${x},${y} ${x + 5},${y - 8}" fill="${RED}"/>`;
const candleSvg = list => list.map(([x, o, c, h, l]) => { const col = c < o ? GREEN : RED;
  return `<line x1="${x}" x2="${x}" y1="${h}" y2="${l}" stroke="${col}" stroke-width="1.5"/><rect x="${x - 9}" y="${Math.min(o, c)}" width="18" height="${Math.max(2, Math.abs(o - c))}" fill="${col}"/>`; }).join('');
const emaOf = (price, period, seed) => {
  const out = []; let v = price[0][1] + seed;
  for (let x = price[0][0]; x <= price[price.length - 1][0]; x += 2) {
    const i = Math.max(1, price.findIndex(p => p[0] >= x));
    const [x0, y0] = price[i - 1], [x1, y1] = price[i];
    const y = y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    v += (y - v) * 2 / (period + 1);
    out.push([x, +v.toFixed(1)]);
  }
  return out;
};
const emaLine = (pts, col) => `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="1.6" stroke-linejoin="round"/>`;
const diagram = ({ title, note, w = 400, h = 180, price = [], fast, slow, ema, lines = [], arrows = [], crosses = [], texts = [], candles, flex = 1 }) =>
  `<figure class="scheme" style="flex:${flex}"><svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    ${ema && ema.extra ? `<polyline points="${emaOf(price, ema.extra.period, ema.extra.seed).map(p => p.join(',')).join(' ')}" fill="none" stroke="#8a5fb0" stroke-width="1.8" stroke-dasharray="5 3"/>` : ''}
    ${ema ? emaLine(emaOf(price, ema.slow || 34, ema.seedSlow), SLOW) + emaLine(emaOf(price, ema.fast || 14, ema.seedFast), FAST) : ''}
    ${lines.map(([x1, y1, x2, y2, kind]) => { const st = { level: [RED, 2, ''], stop: [RED, 1.4, '5 3'], target: [GREEN, 1.4, '5 3'], trend: ['#777', 1.2, '2 3'], ref: ['#999', 1, '3 3'] }[kind];
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${st[0]}" stroke-width="${st[1]}" stroke-dasharray="${st[2]}"/>`; }).join('')}
    ${candles ? candleSvg(candles) : ''}
    ${price.length ? `<polyline points="${price.map(p => p.join(',')).join(' ')}" fill="none" stroke="#111" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
    ${arrows.map(arrow).join('')}
    ${crosses.map(([x, y]) => `<path d="M${x - 6},${y - 6} l12,12 M${x + 6},${y - 6} l-12,12" stroke="${RED}" stroke-width="2.5" fill="none"/>`).join('')}
    ${texts.map(([x, y, t, col, anchor]) => `<text x="${x}" y="${y}" font-size="9" font-weight="600" text-anchor="${anchor || 'start'}" fill="${col || '#444'}">${t}</text>`).join('')}
  </svg><figcaption><strong>${title}</strong><span>${note}</span></figcaption></figure>`;

const dTrendline = diagram({ w: 280, h: 170, title: 'Directriz alcista rebasada (venta)',
  note: 'El precio sube apoyado en la directriz, la rebasa hacia abajo y vuelve a subir hasta ella antes de caer. La directriz hace el papel del nivel, pero inclinada.',
  price: [[10, 140], [60, 95], [80, 112], [120, 70], [140, 88], [165, 45], [205, 115], [235, 56], [270, 158]],
  lines: [[10, 140, 250, 44, 'trend']], texts: [[20, 158, 'directriz', '#777']] });

const dTrendlineBuy = diagram({ w: 280, h: 170, title: 'Directriz bajista rebasada (compra)',
  note: 'El precio baja frenado por la directriz, la rebasa hacia arriba y vuelve a bajar hasta ella antes de subir.',
  price: [[10, 30], [60, 75], [80, 58], [120, 100], [140, 82], [165, 125], [205, 55], [235, 114], [270, 12]],
  lines: [[10, 30, 250, 126, 'trend']], texts: [[20, 18, 'directriz', '#777']] });

const dSell = diagram({ title: 'Entrada de arranque en venta', note: 'Doble techo (1 y 2) con el punto intermedio como nivel. El precio cae hasta el nivel rebasando la directriz, vuelve a subir hasta la directriz (el retroceso) y se gira. Las medias cruzan a la baja justo después del retroceso, cuando el precio está en el nivel. Entrada al perder el nivel; stop sobre el máximo del retroceso. Captura A1 del anexo.',
  price: [[10, 155], [60, 118], [78, 128], [128, 38], [150, 84], [188, 40], [222, 88], [248, 58], [300, 140], [316, 128], [350, 168]],
  ema: { fast: 20, slow: 60, seedFast: 10, seedSlow: 22 },
  lines: [[10, 155, 262, 54, 'trend'], [146, 86, 312, 86, 'level'], [240, 50, 330, 50, 'stop'], [285, 152, 350, 152, 'target']],
  arrows: [{ x: 266, y: 82, dir: 'down' }],
  texts: [[128, 30, '1', RED, 'middle'], [188, 32, '2', RED, 'middle'], [316, 89, 'nivel', RED], [334, 53, 'stop', RED], [354, 150, 'objetivo', GREEN], [274, 70, 'entrada', RED], [100, 158, 'directriz', '#777']] });

const dBuy = diagram({ title: 'Entrada de arranque en compra', note: 'Dos mínimos (1 y 2) con el punto intermedio como nivel. El precio sube con fuerza, rompe la directriz bajista y el nivel, y las medias cruzan al alza durante esa subida. Después retrocede y perfora el nivel (retroceso débil) sin que las medias vuelvan a cruzar. Entrada cuando recupera el nivel; stop bajo los mínimos. Captura A2 del anexo.',
  price: [[10, 60], [50, 110], [62, 100], [100, 150], [135, 112], [165, 156], [235, 60], [262, 128], [330, 45], [345, 60], [385, 15]],
  ema: { fast: 30, slow: 70, seedFast: -10, seedSlow: -24 },
  lines: [[10, 58, 190, 140, 'trend'], [130, 112, 312, 112, 'level'], [150, 166, 300, 166, 'stop']],
  arrows: [{ x: 276, y: 120, dir: 'up' }],
  texts: [[100, 164, '1', RED, 'middle'], [178, 160, '2', RED], [316, 115, 'nivel', RED], [304, 169, 'stop', RED], [284, 136, 'entrada', GREEN], [196, 150, 'directriz', '#777']] });

const dStrong = diagram({ title: 'Cruce sin retroceso al nivel', note: 'El nivel es el último mínimo creciente de la subida, el que queda justo antes del máximo. El precio hace el máximo en punta y cae de golpe muy por debajo de él; las medias cruzan a la baja al final de la caída. El rebote solo llega a tocar las medias y se queda sin alcanzar el nivel (fuerza «fuerte»), y el precio vuelve a caer. El cruce cierra demasiado abajo para entrar y no hay entrada de arranque. Captura A3 del anexo.',
  price: [[10, 125], [34, 96], [46, 108], [70, 72], [84, 86], [120, 44], [140, 56], [178, 20], [217, 114], [250, 80], [326, 170], [350, 160], [390, 176]],
  ema: { fast: 30, slow: 70, seedFast: 10, seedSlow: 20 },
  lines: [[132, 56, 377, 56, 'level']], crosses: [[250, 67]],
  texts: [[381, 52, 'nivel', RED, 'end'], [236, 136, 'el rebote no llega al nivel', RED, 'end']] });

const dCont = diagram({ title: 'Entrada de continuación en venta (5 minutos)', note: 'La línea morada discontinua es la media de 20 de 1 hora vista en 5 minutos; la naranja y la azul son las medias de 20 y 50 de 5 minutos. 1: mercado bajista. 2: el precio retrocede y toca la media de 1 hora; es por la tarde y se espera. 3: noche. 4: a las 7 el retroceso sigue con mínimos crecientes. 5: el precio pierde esos mínimos, las medias de 20 y 50 de 5 minutos cruzan a la baja y se vende. Capturas A10 a A14 del anexo.',
  price: [[10, 30], [50, 70], [62, 60], [110, 120], [122, 108], [160, 165], [200, 95], [215, 112], [232, 88], [250, 104], [268, 92], [285, 118], [325, 70], [338, 84], [346, 78], [385, 125]],
  ema: { fast: 10, slow: 26, seedFast: -5, seedSlow: -12, extra: { period: 90, seed: -34 } },
  lines: [[160, 165, 372, 85, 'trend'], [330, 72, 395, 72, 'stop'], [340, 165, 395, 165, 'target']],
  arrows: [{ x: 362, y: 96, dir: 'down' }],
  texts: [[84, 78, '1', '#444', 'middle'], [200, 86, '2', '#444', 'middle'], [250, 122, '3', '#444', 'middle'], [325, 62, '4', '#444', 'middle'], [374, 104, '5', RED], [336, 162, 'objetivo', GREEN, 'end'], [326, 62, '', RED], [396, 68, 'stop', RED, 'end']] });

const dEarly = diagram({ title: 'Entrada de arranque anticipada en compra (1 hora)', note: 'Tras una caída larga el precio hace mínimo, supera el nivel, retrocede hasta él y se compra ahí. Las medias de 1 hora siguen bajistas y sin cruzar, y el precio aún está bajo la directriz: la entrada va por delante de las señales. Captura A15 del anexo.',
  price: [[10, 10], [110, 65], [125, 57], [150, 84], [180, 28], [250, 166], [275, 138], [287, 148], [320, 99], [335, 140], [360, 100]],
  ema: { fast: 34, slow: 80, seedFast: -6, seedSlow: -16 },
  lines: [[180, 24, 380, 108, 'trend'], [262, 140, 352, 140, 'level'], [300, 154, 352, 154, 'stop']],
  arrows: [{ x: 335, y: 150, dir: 'up' }],
  texts: [[356, 143, 'nivel', RED], [356, 157, 'stop', RED], [300, 60, 'directriz', '#777'], [200, 150, 'medias sin cruzar', '#444', 'end']] });

const dNoCross = diagram({ title: 'Estructura sin confirmación de las medias', note: 'En tendencia bajista el precio hace un doble suelo y supera el nivel, pero las medias de 1 hora se acercan sin llegar a tocarse ni a cruzar. No da una entrada de arranque en compra. Captura A4 del anexo.',
  price: [[10, 45], [70, 100], [90, 85], [140, 150], [175, 115], [205, 148], [250, 90], [275, 116], [288, 106], [340, 160], [355, 150], [390, 175]],
  ema: { fast: 24, slow: 130, seedFast: -8, seedSlow: -20 },
  lines: [[170, 115, 300, 115, 'level']], crosses: [[250, 74]],
  texts: [[140, 164, '1', RED, 'middle'], [205, 162, '2', RED, 'middle'], [166, 112, 'nivel', RED, 'end'], [262, 78, 'sin cruce', RED]] });

const dLoose = diagram({ flex: 2.2, title: '1 hora: las dos señales, por separado', note: 'En A el precio hace un máximo más alto que el anterior, pero las medias no cruzan. Dos días después, en B, las medias cruzan al alza, pero el precio no supera el máximo de A. Nunca están las dos señales juntas, y el precio acaba cayendo. Captura A5 del anexo.',
  price: [[10, 40], [50, 95], [75, 72], [120, 135], [150, 108], [175, 138], [210, 70], [245, 125], [300, 84], [345, 160], [362, 146], [392, 174]],
  ema: { fast: 20, slow: 110, seedFast: -8, seedSlow: -18 },
  lines: [[210, 70, 335, 70, 'ref'], [150, 108, 215, 108, 'ref']],
  texts: [[210, 62, 'A', RED, 'middle'], [300, 62, 'B', RED, 'middle']] });
const dLooseDaily = diagram({ w: 200, h: 180, title: 'Diario: sin giro', note: 'Los mismos días en el diario: velas bajistas una tras otra. Lo de 1 hora no cambia nada aquí. Captura A6 del anexo.',
  candles: [[28, 20, 46, 15, 54], [56, 50, 47, 30, 78], [84, 49, 74, 45, 98], [112, 76, 82, 42, 94], [140, 82, 85, 52, 96], [168, 85, 148, 46, 166]] });

const img = (file, caption) => `<figure class="chart"><div class="frame"><img src="img/${file}" alt=""></div><figcaption>${caption}</figcaption></figure>`;

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Operativa: entradas de arranque y de continuación</title>
<style>
  @page { size: A4; margin: 18mm 17mm 18mm 17mm; }
  * { box-sizing: border-box; }
  body { font: 10.5pt/1.5 'Segoe UI', Arial, sans-serif; color: #1a1a1a; margin: 0; }
  h1 { font-size: 22pt; margin: 0 0 4pt; letter-spacing: -.01em; }
  h2 { font-size: 14pt; margin: 22pt 0 6pt; padding-bottom: 4pt; border-bottom: 2px solid #c0392b; break-after: avoid; }
  h3 { font-size: 11.5pt; margin: 14pt 0 4pt; break-after: avoid; }
  p { margin: 0 0 7pt; }
  ul, ol { margin: 0 0 8pt; padding-left: 16pt; }
  li { margin-bottom: 3pt; }
  .lead { font-size: 11.5pt; color: #333; }
  .meta { color: #666; font-size: 9pt; margin-bottom: 14pt; }
  .box { border: 1px solid #d5d5d5; border-left: 4px solid #c0392b; padding: 8pt 11pt; margin: 9pt 0; background: #fafafa; break-inside: avoid; }
  .box.open { border-left-color: #c8a840; background: #fdfaf0; }
  .box p:last-child, .box ul:last-child { margin-bottom: 0; }
  table { border-collapse: collapse; width: 100%; margin: 6pt 0 10pt; font-size: 9.8pt; break-inside: avoid; }
  th, td { border: 1px solid #cfcfcf; padding: 5pt 7pt; text-align: left; vertical-align: top; }
  th { background: #f0f0f0; }
  .row { display: flex; gap: 10pt; margin: 8pt 0 4pt; break-inside: avoid; }
  .scheme { flex: 1; margin: 0; border: 1px solid #ddd; padding: 6pt 6pt 8pt; }
  .scheme svg { width: 100%; height: auto; display: block; }
  .scheme figcaption { font-size: 9pt; line-height: 1.35; }
  .scheme figcaption strong { display: block; color: #c0392b; font-size: 10.5pt; margin-bottom: 2pt; }
  .chart { margin: 8pt 0 12pt; break-inside: avoid; }
  .chart .frame { background: #0d0d0d; text-align: center; }
  .chart img { max-width: 100%; max-height: 132mm; width: auto; height: auto; display: block; margin: 0 auto; }
  .chart figcaption { font-size: 9pt; color: #444; margin-top: 4pt; }
  .small { font-size: 9pt; color: #555; }
  p:has(+ .row) { break-after: avoid; }
  .page { break-before: page; }
</style></head><body>

<h1>Entradas de arranque y entradas de continuación</h1>
<p class="meta">Operativa AMFX · documento de trabajo, versión 0.80 · 19 de diciembre de 2026</p>

<p class="lead">Una sola operativa con dos tipos de entrada. Las <strong>entradas de arranque</strong> entran al inicio de un movimiento nuevo y se leen en el gráfico de 1 hora. Las <strong>entradas de continuación</strong> entran a favor de un movimiento que ya está en marcha y se leen en el gráfico de 5 minutos.</p>

<div class="box"><p><strong>Cómo leer este documento.</strong> Recoge lo acordado hasta hoy. Lo que todavía no está decidido aparece en cajas amarillas y reunido al final, en «Pendiente de definir». Todo está explicado con dibujos; las capturas reales de las que salen están al final, en el anexo. Los esquemas de las figuras están dibujados para compra; en venta es la misma figura invertida.</p></div>

<h2>1. Las dos entradas</h2>
<table>
  <tr><th style="width:22%"></th><th>Entradas de arranque</th><th>Entradas de continuación</th></tr>
  <tr><td><strong>Qué es</strong></td><td>La entrada en el primer movimiento que provoca el cruce de las medias de 1 hora.</td><td>La entrada a favor de la tendencia de 1 hora cuando el precio retrocede y vuelve a seguirla.</td></tr>
  <tr><td><strong>Dónde se ve</strong></td><td>Gráfico de 1 hora.</td><td>Gráfico de 5 minutos.</td></tr>
</table>
<p>Los dos tipos de entrada nacen de la misma situación. Cuando el precio retrocede hasta las medias de 1 hora es el momento de empezar a pensar en las posibilidades. Si las medias de 1 hora siguen separadas y en el sentido de la tendencia, no hay sitio para una entrada de arranque en medio y se busca la entrada de continuación, a favor de la tendencia. Si las medias llegan a cruzar, hay giro y la entrada es de arranque, en el sentido nuevo. La sección 5 detalla el caso de la continuación paso a paso.</p>

<h3>Activo y gráficos de trabajo</h3>
<p>Las reglas de esta operativa son generales: valen para cualquier activo. Pero cada activo es objeto de estudio y dedicación, así que se elige uno y se trabaja solo ese. Aquí el activo elegido es el EURUSD; se puede elegir otro. Los horarios (sección 6) y algunas pequeñas sutilezas son propios del EURUSD. Operar un solo activo permite seguir de cerca cómo evoluciona y evita acumular riesgo en activos correlacionados.</p>
<table>
  <tr><th style="width:22%">Gráfico</th><th style="width:28%">Medias (EMA)</th><th>Para qué</th></tr>
  <tr><td><strong>Diario</strong></td><td>10, 50 y 200</td><td>Definir la tendencia de fondo.</td></tr>
  <tr><td><strong>1 hora</strong></td><td>20 y 50</td><td>Entradas de arranque; tendencia de 1 hora.</td></tr>
  <tr><td><strong>5 minutos</strong></td><td>20 y 50</td><td>Entradas de continuación; detalle de los extremos.</td></tr>
</table>
<h3>Las situaciones de mercado en el gráfico diario</h3>
<p>El gráfico diario es el gráfico de tendencia. La situación de mercado se lee en el orden de sus tres medias y en dónde está el precio respecto a ellas.</p>
<p>Las tres medias no pesan igual. Para el sistema de trading la que más aporta es la de 10. La de 50 y la de 200 ayudan a entender el porcentaje de los movimientos.</p>
<p><strong>Tendencia alcista fuerte.</strong> Las tres medias están alineadas alcistas: la de 10 por encima de la de 50 y la de 50 por encima de la de 200. Dentro de ella el precio alterna dos fases:</p>
<table>
  <tr><th style="width:22%">Fase</th><th style="width:38%">Condición</th><th>Qué se ve</th></tr>
  <tr><td><strong>Impulso</strong></td><td>precio &gt; EMA 10 &gt; EMA 50 &gt; EMA 200</td><td>El precio sube por encima de la media de 10.</td></tr>
  <tr><td><strong>Retroceso</strong></td><td>precio &lt; EMA 10 &gt; EMA 50 &gt; EMA 200</td><td>El precio queda por debajo de la media de 10, con las tres medias todavía alineadas alcistas.</td></tr>
</table>
<p>La tendencia fuerte queda confirmada el día en que las tres medias quedan alineadas, es decir, cuando la media de 50 supera a la de 200. En la captura A16 eso ocurre el 3 de abril de 2025, aunque el precio ya había saltado por encima de las tres a primeros de marzo.</p>
<p>El mejor indicativo de que empieza un retroceso es un cierre del precio por debajo de la media de 10, seguido de máximos y mínimos decrecientes en las velas diarias. Captura A16 del anexo.</p>
<p><strong>Rango lateral con componente alcista</strong> <em>(antes anotado como «tendencia normal»)</em><strong>.</strong> La tendencia sigue siendo alcista, pero ya no se puede hablar de impulsos alcistas: con el precio dentro de las medias de 50 y 200, el mercado puede fluctuar en ese rango. Suele ser un rango lateral con componente alcista. La dirección de la media de 10 sirve para acotar el movimiento. Captura A17 del anexo.</p>
<p>Cuando el precio está entre la de 50 y la de 200, la media de 10 pesa mucho: es la que marca la evolución del par en los próximos dos o tres días. Dentro de ese rango pueden darse cruces intermedios.</p>
<p><strong>Las situaciones bajistas son el espejo de las alcistas.</strong> La tendencia bajista fuerte tiene las tres medias alineadas bajistas (EMA 10 &lt; EMA 50 &lt; EMA 200), con impulso cuando el precio está por debajo de la media de 10 y retroceso cuando está por encima. El rango lateral con componente bajista es el precio dentro de las medias de 50 y 200 con la de 50 por debajo de la de 200: la tendencia sigue siendo bajista, pero ya no se habla de impulsos bajistas, y la dirección de la media de 10 acota el movimiento.</p>

<h3>Las situaciones de mercado en el gráfico de 1 hora</h3>
<p>La situación de 1 hora muestra hacia dónde va exactamente el mercado y ubica las zonas donde puede haber entradas, tanto de arranque como de continuación. Hay tres situaciones:</p>
<ul>
  <li><strong>Alcista.</strong> Las medias de 20 y 50 son alcistas y la secuencia de mínimos y máximos es alcista (mínimos y máximos cada vez más altos). Captura A20 del anexo.</li>
  <li><strong>Bajista.</strong> El espejo de la alcista: las medias de 20 y 50 son bajistas y la secuencia de mínimos y máximos es bajista (máximos y mínimos cada vez más bajos). Captura A19 del anexo.</li>
  <li><strong>Rango lateral.</strong> Las medias de 20 y 50 han cambiado dos veces seguidas en poco tiempo (24 a 48 horas como máximo) y los mínimos y máximos no acompañan. Esa frecuencia de giro de las medias es una aproximación, no una regla exacta. Captura A21 del anexo. El rango lateral tiene dos variantes según hacia dónde presione: <strong>rango con presión bajista</strong> (captura A18) o <strong>rango con presión alcista</strong> (captura A22).</li>
</ul>
<div class="box"><p><strong>Un rango siempre contiene tendencias en los marcos inferiores.</strong> Cuando un marco temporal concreto está en rango, en los marcos inferiores hay situaciones de tendencia. Se debe a la fractalidad del mercado. Vale para cualquier marco: un rango en el diario contiene tendencias de 1 hora, y un rango de 1 hora contiene tendencias de 5 minutos. Por eso en un rango de 1 hora se sigue operando: se buscan las tendencias de 5 minutos. Solo se deja de operar si ese rango se contrae (captura A23 del anexo).</p></div>
<div class="box open"><p><strong>Por definir.</strong> Qué zonas de entrada ubica cada una de las tres situaciones de 1 hora, cuándo se da por terminado un rango lateral; cuándo se considera que un rango se ha contraído; y cómo son las entradas dentro de un rango de 1 hora (si son las de continuación con otra referencia y dónde se buscan).</p></div>
<h2>2. Las entradas de arranque</h2>
<p><strong>El módulo de arranque es el primer impulso de la futura tendencia en 1 hora.</strong> Los ejemplos del módulo están en el anexo, a partir de la captura B1.</p>
<p>Hay tres señales que confirman la tendencia:</p>
<ul>
  <li><strong>RLT</strong>: el precio rompe la línea de tendencia (la directriz).</li>
  <li><strong>VMM</strong>: se validan mínimos y máximos (un nuevo mínimo o máximo en la secuencia).</li>
  <li><strong>Medias</strong>: cruzan las medias de 1 hora.</li>
</ul>
<div class="box"><p><strong>El módulo de arranque empieza siempre antes de que las tres señales estén confirmadas.</strong> No llegan siempre en el mismo orden: en unos casos el orden es VMM, RLT y medias (ejemplo 1), en otros RLT, medias y VMM (ejemplos 2, 3 y 4) y en otros RLT, VMM y medias (ejemplos 5 y 6).</p></div>
<p>El cruce de las medias de 1 hora avisa de que puede empezar un movimiento, pero el precio al que cierra ese cruce casi nunca es un buen precio de entrada. Hace falta que el precio retroceda hasta un nivel. Hay cruces que no dan entrada de arranque.</p>

<h3>La idea de una entrada de arranque</h3>
<ul>
  <li><strong>Es el primer movimiento de una tendencia nueva.</strong> En los días siguientes debería dejar máximos y mínimos crecientes (decrecientes en venta): no siempre consecutivos, pero lo bastante visibles como para ver un movimiento en la nueva dirección.</li>
  <li><strong>Vive mucho más que una entrada de continuación.</strong> Es una operación pensada para durar días.</li>
  <li><strong>Antes de entrar se mira la situación del gráfico diario y la del gráfico de 1 hora.</strong></li>
  <li><strong>La tendencia que nace puede ser fuerte, normal o débil</strong>, según hasta dónde retrocede el precio en la tendencia de 1 hora. Se ve también en el diario: en una tendencia alcista, el precio se mantiene por encima de la media de 10.</li>
</ul>

<h3>Las señales (antes de hablar de entradas)</h3>
<p>Una entrada de arranque se anuncia con varias señales: el giro en el gráfico diario, el cruce de las medias de 1 hora y la estructura con su nivel. Son señales, no entradas.</p>
<ul>
  <li><strong>No llegan siempre en el mismo orden.</strong> A veces el cruce de 1 hora aparece antes que el giro del diario, y a veces después.</li>
  <li><strong>El proceso se puede abortar en cualquiera de ellas.</strong> Si una señal no llega, o se deshace, no hay entrada de arranque.</li>
  <li><strong>Un cruce de 1 hora sin giro en el diario acaba siendo falso.</strong> Es inevitable: en el momento del cruce no se sabe todavía si el diario va a girar.</li>
</ul>

<h3>Lo que tiene que cumplirse</h3>
<ol>
  <li><strong>Estructura.</strong> Dos extremos seguidos con un punto intermedio entre ellos (apartado 2.1).</li>
  <li><strong>Rotura del nivel.</strong> El precio supera ese punto intermedio, que pasa a ser el nivel.</li>
  <li><strong>Retroceso al nivel.</strong> El precio vuelve hacia el nivel (apartado 2.2). Si no llega, no hay entrada de arranque.</li>
  <li><strong>Medias de 1 hora.</strong> En la vela de la entrada las medias ya han cruzado a favor, o cruzan en esa misma vela. La excepción es la entrada de arranque anticipada, que se explica más abajo.</li>
  <li><strong>Entrada.</strong> Cuando, tras el retroceso, el precio vuelve a pasar el nivel en el sentido de la entrada.</li>
</ol>
<div class="box"><p><strong>Por qué es difícil cogerla.</strong> Cuando aparecen las señales de arranque puede que el cruce de las medias de 1 hora o el nuevo máximo (o mínimo) del diario todavía no se hayan dado. Es el principal motivo por el que una entrada de arranque es difícil de coger, al menos desde el primer movimiento: en ese momento falta parte de la confirmación.</p></div>

<h3>2.1 La estructura: cómo es el segundo extremo</h3>
<p>El nivel es siempre el punto intermedio entre los dos extremos (la línea roja). Según cómo quede el segundo extremo respecto al primero, la estructura es de uno de estos tres tipos:</p>
<div class="row">${structure.map(scheme).join('')}</div>

<h3>2.2 La fuerza: cómo es el retroceso al nivel</h3>
<p>Una vez roto el nivel, el retroceso dice si hay entrada y dónde:</p>
<div class="row">${strength.map(scheme).join('')}</div>

<h3>2.3 Las medias de 1 hora</h3>
<p>La estructura sola no basta: sin las medias da muchas señales falsas. En todas las entradas de arranque válidas las medias ya habían girado, o giraban en la misma vela de la entrada. Un máximo o un mínimo sin esa confirmación no da una entrada de arranque.</p>
<p>La contrapartida es que esa confirmación llega tarde: en el primer movimiento las medias a menudo no han cruzado aún, y el diario tampoco ha marcado su nuevo máximo o mínimo. Por eso el primer movimiento se escapa muchas veces.</p>

<h3>La entrada de arranque anticipada</h3>
<p>Es la misma entrada (mínimo o máximo, rotura del nivel, retroceso al nivel y entrada) tomada <strong>antes</strong> de que crucen las medias de 1 hora y antes de que el diario marque su giro. Permite coger el primer movimiento, pero se entra sin confirmación. Como las señales todavía no están, la decisión de buscarla tiene que apoyarse en otros motivos:</p>
<ul>
  <li><strong>El horario y lo que ha hecho la sesión.</strong> En el ejemplo, la sesión europea había dado una señal falsa de continuación: el punto de entrada quedaba demasiado amplio y en 5 minutos no había una rotura clara de máximos y mínimos.</li>
  <li><strong>Las noticias.</strong> Ese día se habían comentado noticias del BCE favorables al euro.</li>
  <li><strong>La madurez de la tendencia en el diario.</strong> La tendencia bajista llevaba mucha caída y muchos días: unos tres meses.</li>
</ul>
<div class="row">${dEarly}</div>

<h3>2.4 La entrada y el stop</h3>
<ul>
  <li><strong>Entrada.</strong> No se entra en el giro del retroceso, sino después, cuando el precio vuelve a pasar el nivel en el sentido de la entrada. Es una entrada con confirmación.</li>
  <li><strong>Stop.</strong> Al otro lado del extremo del retroceso (en los ejemplos, por encima del máximo del retroceso en una venta y por debajo del mínimo en una compra).</li>
</ul>

<p><strong>Horario.</strong> Las entradas de arranque no tienen franja: pueden darse a cualquier hora (sección 6).</p>

<h3>2.5 Las directrices</h3>
<p>El mismo concepto vale con una línea inclinada en lugar de un nivel horizontal: una directriz que el precio rebasa y a la que después vuelve (zona de retroceso dinámico). No es obligatoria: se tiene en cuenta solo cuando es evidente, porque es difícil de trazar. Cuando existe, ayuda a ver hasta dónde llega el retroceso; la entrada sigue dándola el nivel.</p>
<div class="row">${dTrendline}${dTrendlineBuy}</div>

<h3>2.6 Cómo es un extremo por dentro</h3>
<p>Las entradas de arranque se leen y se hacen en el gráfico de 1 hora. Lo que sigue no son entradas: es cómo se reconoce un extremo. Cada extremo de 1 hora, abierto en un marco menor, muestra siempre una de las tres figuras (fallo, doble suelo/techo o trampa). Normalmente en 5 minutos se ve claro. Un máximo o un mínimo de 1 hora cuenta como extremo cuando en 5 minutos se le ve una de esas figuras.</p>
<div class="row">${compactExtreme}${detailedExtreme}</div>
<p class="small">Esquema de un extremo de venta. Capturas A7 y A8 del anexo.</p>
<p><strong>Lo mismo ocurre un marco más arriba.</strong> Un giro del gráfico diario es un extremo en compacto, y su detalle se ve en 1 hora. Es muy útil: los giros del diario son los extremos que ofrecen las entradas de arranque en 1 hora. Normalmente el cruce de las medias de 1 hora coincide con un giro visible en el diario.</p>
<table>
  <tr><th style="width:34%">Compacto</th><th style="width:33%">Detallado</th><th>Para qué sirve</th></tr>
  <tr><td>Giro en el gráfico diario</td><td>Estructura en 1 hora</td><td>Ahí está la entrada de arranque.</td></tr>
  <tr><td>Extremo en el gráfico de 1 hora</td><td>Figura en 5 minutos</td><td>Reconocer que el extremo es un extremo.</td></tr>
</table>
<h3>2.7 Figuras anidadas</h3>
<p>Dentro de un extremo las figuras pueden venir anidadas: una dentro de otra, o una detrás de otra. Con tres mínimos (en venta, tres máximos), el segundo forma una figura con el primero y el tercero forma otra con el segundo.</p>
<div class="row">${nested.map(nestedScheme).join('')}</div>
<p class="small">Esquemas para compra; la línea roja es el nivel de la primera figura (el punto intermedio entre los mínimos 1 y 2), y su rotura la confirma; la línea gris marca el mínimo con el que se compara el siguiente. El primero corresponde a la captura A9 del anexo; los otros dos son combinaciones posibles, pendientes de confirmar.</p>
<h2>3. Ejemplos de entradas de arranque</h2>
<p class="small">En los dibujos: línea negra, el precio; naranja, la media rápida (20); azul, la media lenta (50); roja continua, el nivel; gris de puntos, la directriz; roja discontinua, el stop; verde discontinua, el objetivo.</p>
<div class="row">${dSell}</div>
<div class="row">${dBuy}</div>
<p>En la captura de la entrada de arranque en compra hay dos entradas muy juntas: la de arranque y una de continuación en 5 minutos, muy próxima a ella.</p>

<h2>4. Señales que no dan entrada de arranque</h2>
<div class="row">${dStrong}</div>
<div class="row">${dNoCross}</div>

<h3>Señales sueltas en 1 hora sin giro en el diario</h3>
<p>La secuencia de máximos y mínimos de 1 hora no siempre coincide con la del diario: puede cambiar en 1 hora sin que cambie nada en el diario. Y dentro de 1 hora las dos señales pueden llegar separadas: un día cambian los máximos sin que crucen las medias, y otro cruzan las medias sin que cambien los máximos.</p>
<div class="row">${dLoose}${dLooseDaily}</div>

<h2>5. Las entradas de continuación</h2>
<p>Con la tendencia de 1 hora definida, el precio retrocede hasta las medias de 1 hora y la entrada se da en 5 minutos cuando el precio vuelve a seguir la tendencia.</p>
<h3>La secuencia, paso a paso (ejemplo en tendencia bajista)</h3>
<ol>
  <li><strong>Mercado bajista.</strong> En 1 hora la estructura de máximos y mínimos no ha cambiado.</li>
  <li><strong>El precio retrocede y toca la media de 20 de 1 hora</strong> (en 5 minutos equivale más o menos a la de 240). Aquí se mira la hora. Si es el comienzo de la jornada europea (de 7 a 11), se piensa en continuación y se buscan ventas si 5 minutos da la señal. Si es por la tarde (en el ejemplo, las 17:00), se espera.</li>
  <li><strong>Llega la noche.</strong> No se opera; se vuelve a mirar el mercado a las 7.</li>
  <li><strong>A las 7</strong> el retroceso mantiene en 5 minutos su estructura alcista. Las medias de 1 hora siguen bajistas y separadas, así que no da para una entrada de arranque en medio: se está dispuesto a vender si aparece la señal bajista.</li>
  <li><strong>La entrada.</strong> El precio rompe la estructura de mínimos y máximos de 5 minutos y las medias de 20 y 50 de 5 minutos dan ventas.</li>
</ol>
<p>La señal en 5 minutos son siempre las dos cosas: máximos y mínimos de 5 minutos, y sus medias de 20 y 50.</p>
<div class="row">${dCont}</div>
<ul>
  <li>Una entrada de arranque fallida en un sentido coincide con una entrada de continuación en el sentido contrario: el retroceso llega a las medias de 1 hora, no las cruza, y la tendencia sigue.</li>
  <li>Una entrada de arranque puede tener cerca una entrada de continuación en 5 minutos, que a veces mejora su precio.</li>
</ul>
<div class="box open"><p><strong>Por definir.</strong> Los matices que distinguen la entrada de continuación del «day trading» actual, y si sigue en 5 minutos el mismo patrón de la entrada de arranque (estructura, nivel, rotura, retroceso y entrada) a favor de la tendencia de 1 hora.</p></div>

<h2>6. Los horarios</h2>
<p>La hora decide tanto como el gráfico: la misma señal vale o no vale según cuándo aparece. Todas las horas son de Madrid y se refieren al EURUSD: los horarios son propios de cada activo, y otro activo tendría los suyos.</p>
<table>
  <tr><th>Franja</th><th>Qué se hace</th></tr>
  <tr><td><strong>Primera hora de la jornada europea</strong><br>de 7 a 11 <em>(antes anotado: de 6 a 10)</em></td><td>La mejor franja para las entradas de continuación. Si el precio está en las medias de 1 hora, se busca la señal en 5 minutos.</td></tr>
  <tr><td><strong>Tarde</strong><br>de 14 a 17</td><td>Puede haber alguna entrada de continuación, pero es peor franja. En el ejemplo de la sección 5 el precio toca la media de 1 hora a las 17:00 y se espera.</td></tr>
  <tr><td><strong>Noche</strong></td><td>No se opera. Se vuelve a mirar el mercado a las 7.</td></tr>
</table>
<ul>
  <li><strong>Entradas de continuación:</strong> dependen de la franja. Fuera de ella, la señal se deja pasar y se espera a la siguiente.</li>
  <li><strong>Entradas de arranque:</strong> no tienen franja; pueden darse a cualquier hora.</li>
  <li><strong>Lo primero al tocar las medias de 1 hora es mirar la hora.</strong> De ella depende si se busca la entrada ya o se espera al día siguiente.</li>
</ul>
<div class="box open"><p><strong>Por definir.</strong> La franja exacta de la mañana (7–11 o 6–10); si por la tarde se entra o solo se espera, y hasta qué hora; a qué hora se deja de mirar el mercado; qué se hace con una entrada de arranque que aparece de noche.</p></div>

<h2>7. Convivencia y duración de las operaciones</h2>
<h3>Entradas al día y gestión</h3>
<ul>
  <li><strong>Una entrada al día</strong> como norma. Si esa sale mal, como mucho una segunda.</li>
  <li><strong>Objetivo:</strong> 2 a 1 o 3 a 1.</li>
  <li><strong>Si al final del día no ha llegado al objetivo</strong>, hay que decidir entre cerrarla, ajustar el stop o dejarla correr hasta el día siguiente. Dejarla correr exige ver la situación muy a favor.</li>
</ul>
<h3>Convivencia</h3>
<ul>
  <li>Cada operación es independiente.</li>
  <li>En el mismo par y el mismo día pueden estar abiertas a la vez una operación de arranque y una de continuación.</li>
  <li>No puede haber dos operaciones de continuación seguidas.</li>
  <li>Una operación puede pasar al día siguiente mientras no cambie la estructura.</li>
</ul>

<h2>8. Lista de comprobación de la entrada de arranque</h2>
<table>
  <tr><th style="width:6%">#</th><th>Pregunta</th><th style="width:30%">Si la respuesta es no</th></tr>
  <tr><td>1</td><td>¿Hay dos extremos con un punto intermedio claro (fallo, doble suelo/techo o trampa)?</td><td>No hay estructura.</td></tr>
  <tr><td>2</td><td>¿El precio ha roto ese punto intermedio?</td><td>Todavía no hay nivel.</td></tr>
  <tr><td>3</td><td>¿El precio ha retrocedido hasta el nivel (tocándolo o perforándolo)?</td><td>Retroceso fuerte: no hay entrada de arranque.</td></tr>
  <tr><td>4</td><td>¿Las medias de 1 hora han cruzado a favor, o cruzan en esta vela?</td><td>Señal falsa.</td></tr>
  <tr><td>5</td><td>¿El precio ha vuelto a pasar el nivel en el sentido de la entrada?</td><td>Esperar.</td></tr>
</table>
<p>Con las cinco en sí: entrada, con el stop al otro lado del extremo del retroceso.</p>

<h2>9. Pendiente de definir</h2>
<div class="box open"><ul>
  <li><strong>Entradas al día:</strong> si el límite de una (dos si la primera sale mal) cuenta juntas las entradas de arranque y las de continuación.</li>
  <li><strong>Operación sin objetivo al final del día:</strong> qué es «la situación a favor» que permite dejarla correr, y cuándo se cierra o se ajusta el stop.</li>
  <li><strong>Fuerza de la tendencia nueva:</strong> qué retroceso de 1 hora corresponde a fuerte, a normal y a débil, y qué se hace distinto en cada caso.</li>
  <li><strong>Situación previa:</strong> qué situación del diario y de 1 hora permite una entrada de arranque y cuál la descarta.</li>
  <li><strong>Momento exacto de la entrada:</strong> al cierre de la vela de 1 hora o en cuanto el precio pasa el nivel.</li>
  <li><strong>Caducidad del cruce:</strong> si las medias cruzaron hace muchas horas y el retroceso llega tarde, ¿sigue siendo entrada de arranque o ya es de continuación?</li>
  <li><strong>Retroceso débil:</strong> hasta dónde puede perforar el nivel antes de dejar de valer.</li>
  <li><strong>Salida:</strong> qué es exactamente el «cambio de estructura» que cierra una operación, y si hay objetivo fijo o se deja correr.</li>
  <li><strong>Situaciones del diario:</strong> si hay más situaciones además de la tendencia fuerte y el rango lateral (el giro de una a otra); qué quiere decir exactamente que las medias de 50 y 200 ayudan a entender «el porcentaje de los movimientos» (por precisar); cómo se llama el tramo anterior a la confirmación de una tendencia fuerte (el precio ya sobre las tres medias, pero la de 50 aún bajo la de 200) y cuándo termina exactamente; y qué cambia en las entradas según la situación y la fase (qué sentido se opera en impulso y en retroceso, si una entrada de arranque en contra se descarta).</li>
  <li><strong>Directrices:</strong> con qué puntos se trazan, y qué manda cuando hay nivel horizontal y directriz a la vez.</li>
  <li><strong>Entradas de continuación:</strong> sus matices frente al «day trading» actual; qué significa exactamente «no dos seguidas»; si es la forma de entrar cuando el retroceso es fuerte y no hay entrada de arranque.</li>
</ul></div>
<h2 class="page">Anexo. Capturas reales</h2>
<p>Las capturas de las que salen los dibujos, tal como las pasó el operador. Los precios citados están leídos de ellas y son aproximados.</p>
${img('directriz-pullback.png', 'A1. Entrada de arranque en venta (1 hora). Doble techo hacia 1.1270 y 1.1265, nivel hacia 1.1213, retroceso hasta la directriz hacia 1.1245, entrada hacia 1.1211, objetivo hacia 1.1140.')}
${img('arranque-compra.png', 'A2. Entrada de arranque en compra (1 hora). Rotura de las directrices bajistas, cruce de medias y retroceso a la zona entre 1.1152 y 1.1170; dos entradas cerca de 1.1160, stop hacia 1.1125.')}
${img('cruce-sin-arranque.png', 'A3. Cruce sin retroceso al nivel (1 hora). La línea de puntos de la captura está hacia 1.1175 y el rebote se quedó hacia 1.1170. En el dibujo el nivel es el último mínimo creciente antes del máximo.')}
${img('falsa-sin-cruce.png', 'A4. Estructura sin confirmación de las medias (1 hora). El precio supera el nivel de 1.1400, pero las medias no llegan a tocarse.')}
${img('senales-sueltas-1h.png', 'A5. Señales sueltas en 1 hora: primero máximos sin cruce de medias; dos días después, cruce de medias sin nuevos máximos.')}
${img('senales-sueltas-diario.png', 'A6. Los mismos días en el gráfico diario, sin giro.')}
${img('extremo-1h.png', 'A7. Un extremo en el gráfico de 1 hora.')}
${img('extremo-5m.png', 'A8. El mismo extremo en 5 minutos: un fallo.')}
${img('continuacion-1.png', 'A10. Continuación, paso 1 (5 minutos): mercado bajista. La línea roja discontinua es la media de 20 de 1 hora.')}
${img('continuacion-2.png', 'A11. Paso 2: el precio retrocede y toca la media de 1 hora a las 17:00. Se espera.')}
${img('continuacion-3.png', 'A12. Paso 3: llega la noche.')}
${img('continuacion-4.png', 'A13. Paso 4: a las 7 el retroceso mantiene su estructura alcista.')}
${img('continuacion-5.png', 'A14. Paso 5: el precio rompe la directriz y la estructura, las medias de 5 minutos giran y se vende. Stop 1.13681, objetivo 1.13275.')}
${img('arranque-anticipada.png', 'A15. Entrada de arranque anticipada en compra (1 hora). Compra en 1.06857 sobre el nivel, stop en 1.06773; las medias siguen bajistas y el precio llega a la directriz.')}
${img('patron-anidado.png', 'A9. Un extremo en 5 minutos con fallo y trampa juntos.')}
${img('diario-alcista-fuerte.png', 'A16. Tendencia alcista fuerte en el gráfico diario del EURUSD: el precio salta sobre las tres medias a primeros de marzo de 2025, la tendencia queda confirmada el 3 de abril (la media de 50 supera a la de 200) y dura hasta primeros de octubre. Roja, la media de 10; azul, la de 50; naranja de puntos, la de 200. Los retrocesos se ven donde el precio cae por debajo de la media de 10 con las tres medias aún alineadas (abril-mayo, finales de julio).')}
${img('diario-alcista-rango.png', 'A17. Rango lateral con componente alcista en el gráfico diario del EURUSD, desde el 9 de octubre de 2025 hasta marzo de 2026: la media de 50 (azul) sigue sobre la de 200 (naranja de puntos) y el precio fluctúa en ese rango; la media de 10 (roja) acota cada movimiento.')}
${img('h1-rango-presion-bajista.png', 'A18. Rango con presión bajista en el gráfico de 1 hora, del 4 al 15 de octubre de 2026: las medias de 20 (roja) y 50 (azul) cruzan varias veces en pocos días y los mínimos y máximos no acompañan; el precio se mueve entre las dos líneas horizontales y los máximos son cada vez más bajos.')}
${img('h1-tendencia-bajista.png', 'A19. Tendencia bajista en el gráfico de 1 hora, del 28 de septiembre al 5 de octubre de 2026: la media de 20 (roja) bajo la de 50 (azul), las dos cayendo, y máximos y mínimos cada vez más bajos. Es el tramo anterior al rango de la captura A18.')}
${img('h1-tendencia-alcista.png', 'A20. Tendencia alcista en el gráfico de 1 hora del EURUSD, del 11 al 23 de agosto de 2026: la media de 20 (roja) sobre la de 50 (azul), las dos subiendo, y mínimos y máximos cada vez más altos.')}
${img('h1-rango-lateral.png', 'A21. Rango lateral en el gráfico de 1 hora del EURUSD, del 1 al 13 de julio de 2026: las medias de 20 (roja) y 50 (azul) cruzan una y otra vez, los mínimos y máximos no acompañan y el precio se mueve entre las dos líneas horizontales.')}
${img('h1-rango-presion-alcista.png', 'A22. Rango con presión alcista en el gráfico de 1 hora del EURUSD, del 30 de abril al 11 de mayo de 2026: las medias de 20 (roja) y 50 (azul) cruzan varias veces en pocos días, pero los mínimos son cada vez más altos.')}
${img('rango-contraido.png', 'A23. Rango contraído en el gráfico de 1 hora: las velas se hacen cada vez más pequeñas y las tres medias quedan casi planas y pegadas entre sí. Aquí se deja de operar.')}
<h3>B. Ejemplos del módulo de arranque</h3>
<p>El módulo de arranque es el primer impulso de la futura tendencia en 1 hora.</p>
<p class="small">Abreviaturas: <strong>RLT</strong>, rompe la línea de tendencia (la directriz). <strong>VMM</strong>, valida mínimos y máximos (nuevo mínimo o máximo en la secuencia).</p>
${img('arranque/01.png', 'B1. Ejemplo 1. Gráfico de 1 hora, agosto de 2015 (marca en el 25 de agosto a las 13:00). Tras la subida, el precio ha cruzado la directriz y antes ha rebasado un nuevo mínimo en la secuencia de mínimos y máximos. Orden de las señales: VMM, RLT y después medias.')}
${img('arranque/02.png', 'B2. Ejemplo 1, después: la tendencia bajista se desarrolló unos 3 o 4 días más.')}
${img('arranque/03.png', 'B3. Ejemplo 2 (la continuación del gráfico del ejemplo 1, ahora al alza). Aquí el módulo de arranque se inicia sin nuevo mínimo o máximo en la secuencia, pero sí con pullback y rotura de la directriz. Después confirman las medias, y la validación de mínimos y máximos (VMM) se produce después de cruzar las medias.')}
${img('arranque/04.png', 'B4. Ejemplo 2, después: no se forma tendencia y acaba apareciendo un rango lateral de componente alcista.')}
${img('arranque/05.png', 'B5. Ejemplo 3 (marca en el 1 de septiembre de 2015 a las 12:00). El siguiente módulo, dentro del rango, rompe la línea de tendencia (RLT) y valida mínimos y máximos (VMM). Igual que en el ejemplo 2, la VMM se produce después de cruzar las medias. Después hubo una tendencia buena de 2 días.')}
${img('arranque/06.png', 'B6. Ejemplo 4 (marca en el 8 de septiembre de 2015 a las 03:00). Orden de las señales: RLT, medias y después VMM. La tendencia tuvo un rebote que no afectó al módulo de arranque y terminó en una tendencia alcista de 5 días.')}
${img('arranque/07.png', 'B7. Ejemplo 5. Orden de las señales: primero RLT, luego VMM y luego medias. La tendencia duró 1 día y enseguida giró.')}
${img('arranque/08.png', 'B8. Ejemplo 6 (el módulo siguiente al del ejemplo 5, ahora al alza). Orden de las señales: RLT, luego VMM y luego medias. La tendencia duró también 1 día, pero dio más movimiento.')}
</body></html>`;

fs.writeFileSync(path.join(__dirname, 'operativa.html'), html, 'utf8');
