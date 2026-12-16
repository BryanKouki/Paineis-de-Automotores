// Painel de arco, usado pelo Kouki Diesel Digital e pelo Kouki Arc. Precisa de painel.js antes. Devolve a função que desenha o estado E.
// o: giro {max, verm, eco: [de, até]}, aneis (4: [chave, {nome, un, min, max, lim, abaixo, dec}]), lados (2: [chave, nome, casas]),
// luzesE e luzesD (6 de cada lado), ponta (true: risco branco na ponta do preenchimento)
function painelArco(o) {
const defs = svg.querySelector('defs'), AMBAR = '#ff9a2e', VERM = '#ff4a2c';
const t = (pai, x, y, k, txt, cls) => el(pai, 'text', { x: f(x), y: f(y), 'font-size': k, class: cls }, txt);
// ---- arco do giro: círculo enorme de centro (640, CY) ----
const R = 1362, CY = 1412, GRAU = 26.1, B = 24, RMAX = o.giro.max, RVERM = o.giro.verm, aR = r => -GRAU + 2 * GRAU * r / RMAX, C = [640, CY], setr = (cls, r0, r1, a, b, pai = fundo) => el(pai, 'path', { class: cls, d: setor(...C, r0, r1, a, b) });
defs.insertAdjacentHTML('beforeend', `<linearGradient id="varre" gradientUnits="userSpaceOnUse" x1="40" x2="640"><stop offset="0" stop-color="#6b3206"/><stop offset=".6" stop-color="#e0780f"/><stop offset="1" stop-color="#ffc061"/></linearGradient>
  <radialGradient id="feixe" gradientUnits="userSpaceOnUse" cx="640" cy="${CY}" r="${R}"><stop offset="${(R - B - 92) / R}" stop-color="${AMBAR}" stop-opacity="0"/><stop offset="${(R - B) / R}" stop-color="${AMBAR}" stop-opacity=".30"/></radialGradient>
  <linearGradient id="some" gradientUnits="userSpaceOnUse" x1="40" x2="640"><stop offset="0" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <mask id="mFeixe" maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="480"><rect width="1280" height="480" fill="url(#some)"/></mask>`);
setr('trilho', R - B, R, -GRAU, aR(RVERM)); setr('zona', R - B, R, aR(RVERM), GRAU); if (o.giro.eco) setr('eco', R + 5, R + 10, ...o.giro.eco.map(aR));
const feixe = el(vivo, 'path', { fill: 'url(#feixe)', mask: 'url(#mFeixe)' }), cheio = el(vivo, 'path', { fill: 'url(#varre)' });
for (let r = 0; r <= RMAX; r += 250) { const m = r % 1000 ? r % 500 ? 2 : 1 : 0, a = aR(r), [p, s] = [pt(...C, R - B - 5, a), pt(...C, R - B - [17, 12, 8][m], a)]; el(vivo, 'line', { class: 'risco', x1: f(p[0]), y1: f(p[1]), x2: f(s[0]), y2: f(s[1]), 'stroke-width': [3.4, 2, 1.4][m], opacity: [1, .8, .55][m] });
  if (!m) t(vivo, ...pt(...C, R - B - 37, a - (r === 0 ? -.35 : r === RMAX ? .35 : 0)), 32, r / 1000, r >= RVERM ? 'verm' : ''); }
t(vivo, ...pt(...C, R - B - 37, aR(500)), 17, 'r/min ×1000', 'nome');
const gR = el(vivo, 'g'), pontaR = el(gR, 'line', { class: 'ponta', 'stroke-width': 4.5, display: o.ponta ? null : 'none' }), grads = [defs.querySelector('#varre'), defs.querySelector('#some')];
function giro(r) { const v = Math.min(RMAX, Math.max(0, r)), a = aR(v), x = pt(...C, R, a)[0], um = v < 5; gR.classList.toggle('ruim', v >= RVERM); cheio.style.filter = feixe.style.filter = v >= RVERM ? 'hue-rotate(-26deg) saturate(1.3)' : '';
  for (const g of grads) g.setAttribute('x2', f(Math.max(41, x))); for (const p of [cheio, feixe]) p.setAttribute('display', um ? 'none' : 'inline');
  cheio.setAttribute('d', setor(...C, R - B, R, -GRAU, a)); feixe.setAttribute('d', setor(...C, R - B - 92, R - B, -GRAU, a));
  const [p, s] = [pt(...C, R + 4, a), pt(...C, R - B - 4, a)]; for (const [k, n] of [['x1', p[0]], ['y1', p[1]], ['x2', s[0]], ['y2', s[1]]]) pontaR.setAttribute(k, f(n)); }

// ---- mostradores finos: trilho, preenchimento que clareia até a ponta, número no meio ----
const mistura = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`, ESC = [[92, 42, 6], [122, 26, 12]], CLARA = [[255, 186, 88], [255, 92, 60]];
function anel(cx, cy, n_) {
  const r = 86, b = 10, N = 60, A = 125, ang = v => -A + 2 * A * (Math.min(n_.max, Math.max(n_.min, v)) - n_.min) / (n_.max - n_.min);
  el(fundo, 'path', { class: 'trilho', d: setor(cx, cy, r - b, r, -A, A) }); el(fundo, 'path', { class: 'zona', d: setor(cx, cy, r - b, r, ...(n_.abaixo ? [-A, ang(n_.lim)] : [ang(n_.lim), A])) });
  const g = el(vivo, 'g'), fat = Array.from({ length: N }, () => el(g, 'path')), p = el(g, 'line', { class: 'ponta', 'stroke-width': 3.6, display: o.ponta ? null : 'none' }), n = t(g, cx, cy - 2, 46, ''); t(g, cx, cy + 34, 17, n_.un, 'nome'); t(g, cx, cy + 72, 18, n_.nome, 'nome');
  return v => { const a = ang(v), ruim = n_.abaixo ? v <= n_.lim : v >= n_.lim, k = Math.ceil((a + A) / (2 * A) * N), c = +ruim; g.classList.toggle('ruim', ruim);
    fat.forEach((e, i) => { const on = i < k; e.setAttribute('display', on ? 'inline' : 'none'); if (on) { const a0 = -A + i * 2 * A / N; e.setAttribute('d', setor(cx, cy, r - b, r, a0, Math.min(a, a0 + 2 * A / N + .5))); e.setAttribute('fill', mistura(ESC[c], CLARA[c], ((i + 1) / k) ** 1.6)); } });
    const [s, u] = [pt(cx, cy, r + 2, a), pt(cx, cy, r - b - 2, a)]; for (const [at, w] of [['x1', s[0]], ['y1', s[1]], ['x2', u[0]], ['y2', u[1]]]) p.setAttribute(at, f(w)); n.textContent = v.toFixed(n_.dec); };
}
const AN = Object.fromEntries(o.aneis.map(([k, d], i) => [k, anel([128, 332, 948, 1152][i], 350, d)]));
// ---- meio ----
const velT = t(vivo, 640, 220, 166, ''); t(vivo, 640, 309, 20, 'km/h', 'nome'); const marT = t(vivo, 640, 372, 66, '');
const LADOS = o.lados.map(([k, nome, dec], i) => { const x = [506, 774][i]; t(vivo, x, 352, 17, nome, 'nome'); return [k, dec, t(vivo, x, 382, 34, '')]; });
t(vivo, 462, 449, 17, 'TRIP', 'nome ini'); t(vivo, 664, 449, 17, 'ODO', 'nome ini'); const tripT = t(vivo, 616, 448, 25, '', 'fim'), odoT = t(vivo, 818, 448, 25, '', 'fim');
fileira(o.luzesE, 196, 34, 59, .2, '#45403a'); fileira(o.luzesD, 1084, 34, 59, .2, '#45403a');
  return e => { giro(e.rpm); for (const k in AN) AN[k](e[k]); velT.textContent = Math.round(e.vel); marT.textContent = e.marcha; for (const [k, dec, txt] of LADOS) txt.textContent = e[k].toFixed(dec);
    tripT.textContent = e.trip.toFixed(1); odoT.textContent = Math.floor(e.odo); };
}
