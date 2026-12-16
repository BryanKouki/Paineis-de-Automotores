// Corsa GT Spec: painel de uma peça só. A peça (placa, colar dos três mostradores, visores de LCD, régua das luzes) é a imagem gt_quadro.webp,
// feita por Corsa GT Spec/scripts/gt_quadro.py; aqui vão as escalas, os textos, os LEDs, as luzes e os ponteiros, nas mesmas posições.
const PASTA = document.currentScript.src.replace(/[^/]*$/, '');
document.getElementById('p').innerHTML = `<defs>
    <radialGradient id="miolo" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="shiftOff" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#6a1e1a"/><stop offset=".6" stop-color="#3a0d0b"/><stop offset="1" stop-color="#1c0605"/></radialGradient>
    <radialGradient id="shiftOn" cx=".45" cy=".4" r=".65"><stop offset="0" stop-color="#fff2d8"/><stop offset=".25" stop-color="#ff8a5a"/><stop offset=".6" stop-color="#ff2a1a"/><stop offset="1" stop-color="#b80c06"/></radialGradient>
  </defs>
  <image href="${PASTA}gt_quadro.webp" width="1280" height="480"/><image class="noite" href="${PASTA}gt_quadro_noite.webp" width="1280" height="480"/>
  <g id="g"></g>`;
const Q = new URLSearchParams(location.search), $ = id => document.getElementById(id), RAD = Math.PI / 180;
const f = n => (+n).toFixed(1);
const P = (cx, cy, r, a) => [cx + r * Math.sin(a * RAD), cy - r * Math.cos(a * RAD)];
const line = ([x1, y1], [x2, y2], w, cls = '') => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke-width="${w}"${cls && ` class="${cls}"`}/>`;
const txt = ([x, y], t, cls = '', extra = '') => `<text x="${f(x)}" y="${f(y)}"${cls && ` class="${cls}"`}${extra}>${t}</text>`;
const arcD = (cx, cy, r, a1, a2) => { const [x1, y1] = P(cx, cy, r, a1), [x2, y2] = P(cx, cy, r, a2); return `M${f(x1)},${f(y1)}A${r},${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${f(x2)},${f(y2)}`; };
// ponteiro do Corsa original (corsa.js)
const needle = (id, cx, cy, len, k) => { const n = v => f(v * k);
  return `<g transform="translate(${cx},${cy})"><path id="${id}" class="needle" d="M${n(-1.2)},${-len}L${n(1.2)},${-len}L${n(4)},${n(-15)}Q${n(13.4)},0 ${n(4.3)},${n(15)}L${n(3.8)},${n(32.5)}Q0,${n(35.5)} ${n(-3.8)},${n(32.5)}L${n(-4.3)},${n(15)}Q${n(-13.4)},0 ${n(-4)},${n(-15)}Z"/></g>`; };
const VALS = {}, BARRAS = {}; // caixas dos valores e das barras na tela (para a Ghost)
// valor no LCD: algarismos escuros alinhados à direita em x, unidade pequena depois; larg = espaço que o número pode ocupar
const lcdValor = (x, y, v, un, tam, k, larg) => { VALS[k] = [x - larg, y - tam * .6, larg, tam * 1.2, tam].map(n => +n.toFixed(1));
  return `<text class="lv val" id="v_${k}" x="${f(x)}" y="${f(y)}" style="font-size:${tam}px">${v}</text>` + (un ? `<text class="lu" x="${f(x + 4)}" y="${f(y + tam * .34)}">${un}</text>` : ''); };
const rotulo = (x, y, t, extra = '') => `<text${extra || ' class="lr"'} x="${f(x)}" y="${f(y)}">${t}</text>`;
const val = (k, d) => Q.has(k) ? +Q.get(k) : d;
const V = { rpm: val('rpm', 6100), vel: val('vel', 112), marcha: val('marcha', 5), turbo: val('turbo', 1.2), oleo: val('oleo', 5.2), comb_p: val('comb_p', 3.0),
  temp: val('temp', 93.2), tar: val('tar', 45.5), sonda: val('sonda', .85), bat: val('bat', 13.8), tps: val('tps', 85), tanque: val('tanque', 65),
  toleo: val('toleo', 98), avanco: val('avanco', 28) };
const br = (n, d = 1) => n.toFixed(d).replace('.', ','); // vírgula decimal, como na FT450
let s = '';

// ---- conta-giros: escala do original (0 a 7, -130° a 131°) com a coroa de LEDs do concept, de amarelo a vermelho, 6 por mil rpm ----
const T = { cx: 414, cy: 208, r: 184 }, rpmA = v => -130 + v / 1000 * 37.3, NLED = 42;
const mix = t => { const c = [[245, 210, 30], [255, 140, 26], [224, 53, 43]], k = t < .6 ? 0 : 1, u = k ? (t - .6) / .4 : t / .6;
  return `rgb(${c[k].map((v, j) => Math.round(v + (c[k + 1][j] - v) * u)).join(',')})`; };
s += `<g id="gConta"><g id="leds"><circle class="trilho" cx="${T.cx}" cy="${T.cy}" r="${T.r * .925}"/>`;   // os LEDs ficam num trilho escuro que dá a volta na face
for (let i = 0; i < NLED; i++) { const a = rpmA(7000 * (i + .5) / NLED), w = 37.3 * 7 / NLED * .3, d = arcD(T.cx, T.cy, T.r * .925, a - w, a + w);
  s += `<g class="led" style="--c:${mix(i / (NLED - 1))}"><path class="halo" d="${d}"/><path class="lente" d="${d}"/><path class="centro" d="${d}"/></g>`; }
s += `</g><g class="mk"><path class="red" stroke-width="5" fill="none" d="${arcD(T.cx, T.cy, T.r * .84, rpmA(6000), rpmA(7000))}"/>`;
for (let v = 0; v <= 7; v += .5) s += line(P(T.cx, T.cy, T.r * (v % 1 ? .79 : .75), rpmA(v * 1000)), P(T.cx, T.cy, T.r * .845, rpmA(v * 1000)), v % 1 ? 2.5 : 4.5, v >= 6 ? 'red' : '');
for (let v = 0; v <= 7; v++) s += txt(P(T.cx, T.cy, T.r * .63, rpmA(v * 1000)), v, v >= 6 ? 'rz' : '');
s += txt([T.cx, T.cy - 60], 'x 1000 min⁻¹', 's') + '</g></g>';
// acende os LEDs até o giro; desligada (botão da página; na Ghost, com as luzes do carro apagadas), a coroa só aparece apagada
let coroa = Q.get('leds') === '1';
const acendeLeds = rpm => document.querySelectorAll('#leds .led').forEach((l, i) => l.classList.toggle('on', coroa && rpm >= 7000 * (i + .5) / NLED));

// ---- velocímetro: escala do original (20 a 220) ----
const S = { cx: 866, cy: 208, r: 184 }, velA = v => -135 + (v - 20) * 1.352;
s += '<g id="gVel"><g class="mk">';
for (let v = 20; v <= 220; v += 10) s += line(P(S.cx, S.cy, S.r * (v % 20 ? .87 : .83), velA(v)), P(S.cx, S.cy, S.r * .965, velA(v)), v % 20 ? 3 : 5.5);
for (let v = 20; v <= 220; v += 20) s += txt(P(S.cx, S.cy, S.r * .69, velA(v)), v, 'm', ' style="font-size:24px"');
s += txt([S.cx, S.cy - 60], 'km/h', 's') + '</g></g>';

// ---- os dois visores dos mostradores, iguais: número grande em cima, um traço, e embaixo o turbo (conta-giros) ou os hodômetros (velocímetro) ----
const YV = 309, tracoLcd = (x1, x2, y) => `<line class="lt" x1="${f(x1)}" y1="${f(y)}" x2="${f(x2)}" y2="${f(y)}"/>`;
s += '<g id="gContaLcd">' + tracoLcd(T.cx - 54, T.cx + 54, YV - 3) + lcdValor(T.cx + 22, YV - 21, V.rpm, 'RPM', 31, 'rpm', 74) + rotulo(T.cx - 55, YV + 17, 'TURBO', ' class="lr p"') + lcdValor(T.cx + 31, YV + 17, br(V.turbo), 'bar', 21, 'turbo', 42) +
  '</g><g id="gVelLcd">' + tracoLcd(S.cx - 54, S.cx + 54, YV - 3) + lcdValor(S.cx + 22, YV - 21, V.vel, 'km/h', 31, 'vel', 74) + rotulo(S.cx - 55, YV + 8, 'TOTAL', ' class="lr p"') + rotulo(S.cx - 55, YV + 27, 'PARCIAL', ' class="lr p"') +
  lcdValor(S.cx + 55, YV + 8, '27917,0', '', 16, 'total', 62) + lcdValor(S.cx + 55, YV + 27, '34,5', '', 16, 'parcial', 52) + '</g>';

// ---- turbo: de -1 a 2 bar ----
const B = { cx: 640, cy: 376, r: 83 }, turA = v => -125 + (v + 1) / 3 * 250;
s += `<g id="gTurbo"><g class="mk"><path class="red" stroke-width="6" fill="none" d="${arcD(B.cx, B.cy, B.r * .9, turA(1.5), turA(2))}"/>`;
for (let v = -1; v <= 2.0001; v += .25) { const maj = Math.abs(v * 2 - Math.round(v * 2)) < 1e-6;
  s += line(P(B.cx, B.cy, B.r * (maj ? .78 : .85), turA(v)), P(B.cx, B.cy, B.r * .95, turA(v)), maj ? 3.2 : 1.8, v >= 1.5 ? 'red' : ''); }
for (const v of [-1, 0, 1, 2]) s += txt(P(B.cx, B.cy, B.r * .56, turA(v)), v, v > 1.4 ? 'm rz' : 'm');
s += txt([B.cx, B.cy + 44], 'TURBO', 's') + txt([B.cx, B.cy + 59], 'bar', 's') + '</g></g>';

// ---- marcha, no visor do meio ----
s += '<g id="gMarcha">' + rotulo(640, 75, 'MARCHA', ' class="lr" text-anchor="middle"') + `<text class="lv val" id="v_marcha" x="640" y="113" style="font-size:58px;text-anchor:middle">${V.marcha}</text></g>`; VALS.marcha = [612, 78, 56, 70, 58];

// ---- visores dos lados: cinco leituras iguais em cada um, com a barra na primeira e na última ----
const LINHA = 76.4, Y0 = 17, LARG = 170;
function visor(x, leituras) { // x = onde começa o texto
  return leituras.map(([rot, v, un, frac], i) => { const y = Y0 + i * LINHA, xs = y => { const c = y > 80 && y < 336 ? Math.sqrt(210 ** 2 - (y - 208) ** 2) : 0; return Math.min(240, (c ? T.cx - c : 250) - 12); };
    const a = x < 640 ? [22, xs(y)] : [1280 - xs(y), 1258];
    let s = (i ? tracoLcd(...a, y) : '') + rotulo(x, y + 16, rot) + lcdValor(x + LARG - 28, y + 43, v, un, 36, rot, 124);
    if (frac === undefined) return s;
    BARRAS[rot] = [x, y + 63, LARG, 8];   // os segmentos apagados aparecem de leve, como num LCD de verdade
    for (let k = 0; k < 20; k++) s += `<rect class="lseg" data-barra="${rot}" x="${f(x + k * LARG / 20)}" y="${f(y + 63)}" width="${f(LARG / 20 - 2)}" height="8" opacity="${(k + .5) / 20 <= frac ? .9 : .12}"/>`;
    return s; }).join('');
}
s += '<g id="gVisorE">' + visor(24, [['P.ÓLEO', br(V.oleo), 'bar', V.oleo / 8], ['SONDA', br(V.sonda, 2), 'λ'], ['T.AR', br(V.tar), '°C'], ['T.ÓLEO', V.toleo, '°C'], ['COMBUSTÍVEL', V.tanque, '%', V.tanque / 100]]) + '</g><g id="gVisorD">' +
  visor(1086, [['P.COMB', br(V.comb_p), 'bar', V.comb_p / 6], ['TPS', V.tps, '%'], ['BATERIA', br(V.bat), 'V'], ['AVANÇO', V.avanco, '°'], ['T.MOTOR', br(V.temp), '°C', (V.temp - 50) / 80]]) + '</g>';

// ---- luzes: os símbolos do original atrás das réguas fumês; acesa, a janela da luz inteira acende e o símbolo fica escuro por cima ----
const IC = k => `<path class="tr" fill-rule="evenodd" d="${ICONES[k]}"/>`, VERM = '#ff3b30', AMB = '#ffb23a', VERDE = '#50fa87';
const LAMPS = { setaE: [VERDE, '<path class="nf" d="M7-3.5h-6v-4l-8 7.5 8 7.5v-4h6z"/>', 1.2], setaD: [VERDE, '<path class="nf" d="M-7-3.5h6v-4l8 7.5-8 7.5v-4h-6z"/>', 1.2],
  reserva: [VERM, IC('bomba')], oleo: [VERM, IC('oleo')], inj: ['#ffc02e', IC('motor')], nebl: [AMB, IC('neblina')], alto: ['#2f96ff', IC('alto')],
  quente: [VERM, IC('temp')], bat: [VERM, IC('bateria')], freio: [VERM, IC('freio')], cinto: [VERM, IC('cinto')],
  eletr: [AMB, IC('engrenagem') + '<path d="M1.5-5.5l-4.5 6h3l-1.5 5 4.5-6.5h-3z"/>', .85] };
const lampada = (id, cx, cy, w, h) => { const r = `x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="5"`;
  const sym = `<g class="sym" transform="translate(${cx},${cy}) scale(${f(h / 26 * (LAMPS[id][2] || 1))})">${LAMPS[id][1]}</g>`;
  return `<g id="i_${id}" class="lamp${id === 'quente' ? ' pisca' : ''}" style="--c:${LAMPS[id][0]}">${sym}<g class="acesa"><rect class="bg" ${r}/><rect class="miolo" ${r}/>${sym}</g></g>`; };
['reserva', 'oleo', 'inj', 'nebl', 'alto'].forEach((id, i) => s += lampada(id, 66 + 106 * i, 442, 86, 36));   // do lado de fora para o meio
['quente', 'bat', 'freio', 'cinto', 'eletr'].forEach((id, i) => s += lampada(id, 1214 - 106 * i, 442, 86, 36));
s += lampada('setaE', 602, 32, 64, 26) + lampada('setaD', 678, 32, 64, 26);
// luz de troca, acima do turbo: lente vermelha; acende a partir de 6000 rpm
s += `<g id="i_shift" class="lamp shift${V.rpm >= 6000 ? ' on' : ''}"><circle class="bg" cx="640" cy="246" r="14.5"/></g>`;

// ponteiros por cima de tudo
const AGULHAS = { nRpm: [T.cx, T.cy, T.r * .86], nVel: [S.cx, S.cy, S.r * .86], nTur: [B.cx, B.cy, B.r * .85] };
s += needle('nRpm', ...AGULHAS.nRpm, 1.5) + needle('nVel', ...AGULHAS.nVel, 1.5) + needle('nTur', ...AGULHAS.nTur, .85);
$('g').innerHTML = s; acendeLeds(V.rpm);
const rot = (id, a) => $(id).setAttribute('transform', `rotate(${f(a)})`);
rot('nRpm', rpmA(V.rpm)); rot('nVel', Math.max(-136.5, velA(V.vel))); rot('nTur', turA(Math.min(2, Math.max(-1, V.turbo))));
if (Q.has('sem')) document.querySelectorAll('.needle').forEach(n => n.style.display = 'none');
if (Q.get('noite') === '1') $('p').classList.add('lit');
if (Q.has('cor')) $('p').classList.add(Q.get('cor'));
if (Q.get('luzes') === '1') document.querySelectorAll('.lamp').forEach(l => l.classList.add('on'));
// na amostra, as duas acendem pelos valores: reserva até 15% do tanque, temperatura a partir de 110 °C
if (V.tanque <= 15) $('i_reserva').classList.add('on');
if (V.temp >= 110) $('i_quente').classList.add('on');

