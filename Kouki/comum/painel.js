// O que é igual nos painéis Kouki feitos a partir de dez/2026: geometria, escala, ponteiro, visor de segmentos, hodômetro de rolinhos, luzes,
// controles da página e simulação. 0° = para cima, sentido horário (como na Ghost). Precisa de luzes_cs2.js antes e de <svg id="p">, <div id="ctl">.
const NS = 'http://www.w3.org/2000/svg', svg = document.getElementById('p'), f = n => +n.toFixed(2);
const el = (pai, tag, at = {}, txt) => { const e = document.createElementNS(NS, tag); for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; pai.appendChild(e); return e; };
const rad = a => a * Math.PI / 180, pt = (cx, cy, r, a) => [cx + r * Math.sin(rad(a)), cy - r * Math.cos(rad(a))];
const setor = (cx, cy, r0, r1, a0, a1) => { if (a1 < a0) [a0, a1] = [a1, a0]; const [p, q, s, t] = [pt(cx, cy, r1, a0), pt(cx, cy, r1, a1), pt(cx, cy, r0, a1), pt(cx, cy, r0, a0)], g = a1 - a0 > 180 ? 1 : 0;
  return `M${f(p[0])},${f(p[1])}A${r1},${r1} 0 ${g} 1 ${f(q[0])},${f(q[1])}L${f(s[0])},${f(s[1])}A${r0},${r0} 0 ${g} 0 ${f(t[0])},${f(t[1])}Z`; };
svg.innerHTML = `<defs>
  <linearGradient id="volume"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".36" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
  <linearGradient id="curva" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".95"/><stop offset=".32" stop-color="#000" stop-opacity=".12"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></linearGradient>
  <filter id="desf" x="-150%" y="-30%" width="400%" height="160%"><feGaussianBlur stdDeviation="2.6"/></filter></defs>`;
// de baixo para cima: peças renderizadas, escala das faces escuras (acende), escala das faces claras (sombra), sombras dos ponteiros, o que se mexe
const fundo = el(svg, 'g'), marcas = el(svg, 'g', { class: 'marcas' }), impresso = el(svg, 'g', { class: 'impresso' }), sombras = el(svg, 'g'), vivo = el(svg, 'g');
const quadro = (arq = 'quadro.webp', noite) => { el(fundo, 'image', { id: 'quadro', href: arq, width: 1280, height: 480 }); if (noite) el(fundo, 'image', { id: 'noite', href: noite, width: 1280, height: 480 }); };

// o: min, max, a0, a1 (ângulos), rT (raio de fora), passo/medio/maior, L e W (comprimento e largura dos traços maior/médio/menor), folga, fonte,
// rotulo(v), verm + banda (faixa vermelha; abaixo: do mínimo até verm), claro (face clara), larg (largura média do algarismo na fonte, em em)
function escala(cx, cy, o) {
  const g = o.claro ? impresso : marcas, ang = v => o.a0 + (o.a1 - o.a0) * (v - o.min) / (o.max - o.min), n = Math.round((o.max - o.min) / o.passo), e = (x, m) => Math.abs(x / m - Math.round(x / m)) < 1e-6;
  if (o.verm != null && o.banda) el(g, 'path', { class: 'z', d: setor(cx, cy, o.rT - o.banda, o.rT, ...(o.abaixo ? [ang(o.min), ang(o.verm)] : [ang(o.verm), ang(o.max)])) });
  for (let i = 0; i <= n; i++) { const v = o.min + i * o.passo, d = v - o.min, k = e(d, o.maior) ? 0 : o.medio && e(d, o.medio) ? 1 : 2;
    const cls = o.verm != null && (o.abaixo ? v <= o.verm + 1e-9 : v >= o.verm - 1e-9) ? 'v' : 'c', [p, q] = [pt(cx, cy, o.rT, ang(v)), pt(cx, cy, o.rT - o.L[k], ang(v))];
    el(g, 'line', { x1: f(p[0]), y1: f(p[1]), x2: f(q[0]), y2: f(q[1]), class: cls, 'stroke-width': o.W[k] });
    const t = o.rotulo(v); if (t != null) { const s = rad(ang(v));   // a mesma folga do traço até a caixa do número, em qualquer ângulo
      const [x, y] = pt(cx, cy, o.rT - o.L[0] - o.folga - o.fonte * ((o.larg || .26) * t.length * Math.abs(Math.sin(s)) + .36 * Math.abs(Math.cos(s))), ang(v)); el(g, 'text', { x: f(x), y: f(y), 'font-size': o.fonte, class: cls }, t); } }
  return v => ang(Math.min(o.max, Math.max(o.min, v)));
}
// ponteiro com volume e a sombra caindo na face; r = raio da tampa do eixo (cubo.webp), parada por cima; reto: barra em vez de agulha afilada
function ponteiro(cx, cy, L, cauda, b, r, cor = '#f0220f', reto) {
  const p = reto ? b : .9, k = (r || 8) / 24, d = `M${-b},0L${-p},${f(-L + p)}A${p},${p} 0 0 1 ${p},${f(-L + p)}L${b},0L${f(b * .85)},${cauda}H${f(-b * .85)}Z`;
  const s = el(sombras, 'path', { d, opacity: .62, filter: 'url(#desf)' }); if (r) el(sombras, 'circle', { cx, cy: cy + 3 + 5 * k, r: r * 1.06, opacity: .6, filter: 'url(#desf)' });
  const g = el(vivo, 'g', { class: 'lamina' }); el(g, 'path', { d, fill: cor }); el(g, 'path', { d, fill: 'url(#volume)' });
  if (r) el(vivo, 'image', { href: 'cubo.webp', x: f(cx - r * 1.02), y: f(cy - r * 1.02), width: f(r * 2.04), height: f(r * 2.04) });
  const gira = a => { s.setAttribute('transform', `translate(${f(cx + 2 * k)},${f(cy + 3 + 6 * k)}) rotate(${f(a)})`); g.setAttribute('transform', `translate(${cx},${cy}) rotate(${f(a)})`); }; gira.g = g; return gira;
}
// visor de 7 segmentos: os apagados aparecem de leve; n casas, ponto depois da casa ponto; x = meio do grupo, y = topo; devolve quem escreve, alinhado à direita
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', N: 'efbcxy', R: 'eg' };
function digitos(x, y, h, n, ponto, diag) {
  const w = h * .54, t = h * .13, v = h * .018, p = h * .74, casas = [], e = t / 2, d = w - t / 2, m = h / 2, b = h - t / 2;
  const H = yy => `M${e + v},${yy}l${t / 2},${-t / 2}H${d - v - t / 2}l${t / 2},${t / 2}l${-t / 2},${t / 2}H${e + v + t / 2}Z`, V = (xx, a, z) => `M${xx},${a + v}l${t / 2},${t / 2}V${z - v - t / 2}l${-t / 2},${t / 2}l${-t / 2},${-t / 2}V${a + v + t / 2}Z`;
  const D = { a: H(e), g: H(m), d: H(b), f: V(e, e, m), b: V(d, e, m), e: V(e, m, b), c: V(d, m, b) }, i0 = t + v * 2, i1 = w / 2, q = t * .95;
  if (diag) { D.x = `M${i0},${i0}V${i0 + q}L${i1 - v},${m - t / 2 - v}V${m - t / 2 - v - q}Z`; D.y = `M${w - i0},${h - i0}V${h - i0 - q}L${i1 + v},${m + t / 2 + v}V${m + t / 2 + v + q}Z`; }   // as diagonais do N da marcha
  const apag = el(fundo, 'g'), aceso = el(vivo, 'g', { class: 'lcd' });
  for (let i = 0; i < n; i++) { const at = { transform: `translate(${f(x - (n * p - (p - w)) / 2 + i * p + h * .0525)},${y}) skewX(-6)` }, g0 = el(apag, 'g', at), g = el(aceso, 'g', at), s = {};
    for (const k in D) { el(g0, 'path', { d: D[k], class: 'seg' }); s[k] = el(g, 'path', { d: D[k], class: 'seg on', display: 'none' }); } casas.push(s);
    if (ponto === i) el(g, 'rect', { x: f(w + (p - w) / 2 - t / 2), y: f(h - t), width: f(t), height: f(t), class: 'seg on' }); }
  return txt => { const s = String(txt).padStart(n); casas.forEach((c, i) => { for (const k in c) c[k].setAttribute('display', (SEG[s[i]] || '').includes(k) ? 'inline' : 'none'); }); };
}
// barra de segmentos do LCD: lista de {x, y, w, h, cor}; devolve quem acende os n primeiros (cor: a barra inteira nessa cor, p/ alarme)
function barra(lista) {
  const apag = el(fundo, 'g'), aceso = el(vivo, 'g', { class: 'lcd' }), s = lista.map(b => { const at = { x: f(b.x), y: f(b.y), width: f(b.w), height: f(b.h), style: b.cor ? 'fill:' + b.cor : null }; el(apag, 'rect', { ...at, class: 'seg' }); return el(aceso, 'rect', { ...at, class: 'seg on', display: 'none' }); });
  return (n, cor) => s.forEach((e, i) => { e.setAttribute('display', i < n ? 'inline' : 'none'); e.style.fill = cor || lista[i].cor || ''; });
}
// hodômetro de rolinhos: o último gira contínuo, os outros só andam enquanto o da direita passa de 9 para 0; decimo: o último é o rolinho branco dos 100 m
function rolos(x, y, n, w, h, fonte, decimo) {
  const g = el(vivo, 'g', { class: 'rolos' }), fitas = [], id = 'janela' + x, passo = h * .78;
  el(g, 'clipPath', { id }).innerHTML = `<rect x="${x - n * w / 2}" y="${y - h / 2}" width="${n * w}" height="${h}"/>`; const tiras = el(g, 'g', { 'clip-path': `url(#${id})` });
  if (decimo) el(tiras, 'rect', { x: x + (n / 2 - 1) * w, y: y - h / 2, width: w, height: h, fill: '#e4e2da' });
  for (let i = 0; i < n; i++) { const cx = x + (i - (n - 1) / 2) * w, t = el(tiras, 'g'); for (let k = -1; k <= 10; k++) el(t, 'text', { x: cx, y: y + 1 - k * passo, 'font-size': fonte, style: decimo && i === n - 1 ? 'fill:#c3190e' : null }, (k + 10) % 10); fitas.push(t);
    if (i) el(g, 'line', { x1: cx - w / 2, x2: cx - w / 2, y1: y - h / 2, y2: y + h / 2, stroke: '#000', 'stroke-width': 1.6 }); }
  el(g, 'rect', { x: x - n * w / 2, y: y - h / 2, width: n * w, height: h, fill: 'url(#curva)' });
  return km => { const v = decimo ? km * 10 : km; for (let i = 0; i < n; i++) { const p = 10 ** i, pos = i ? Math.floor(v / p) % 10 + Math.max(0, v % p - (p - 1)) : v % 10; fitas[n - 1 - i].setAttribute('transform', `translate(0,${f(pos * passo)})`); } };
}
console.assert([0, 1].every(i => { const v = 199.5, p = 10 ** i; return (i ? Math.floor(v / p) % 10 + Math.max(0, v % p - (p - 1)) : v % 10) === 9.5; }), 'rolinhos');

// ---- luzes: os símbolos da imagem dele (luzes_cs2.js) e, faróis e setas, da tabela dele, todos na mesma escala ----
const COR = { verde: '#38c96a', azul: '#3d7dff', ambar: '#f0a020', vermelha: '#e8432f' };
const ESPIAS = {};
function icone(id, x, y, esc, off) {
  const L = LUZES[id], g = el(fundo, 'g', { class: 'ico', transform: `translate(${x},${y}) scale(${esc})`, style: `--c:${COR[L.cor]}${off ? ';--off:' + off : ''}` });
  el(g, 'path', { d: L.d, class: 'ch' });
  return ESPIAS[id] = g;
}
const fileira = (ids, x, y, passo, esc, off) => ids.forEach((id, i) => icone(id, x + (i - (ids.length - 1) / 2) * passo, y, esc, off));

// ---- estado, controles e simulação ----
const $ = id => document.getElementById(id), q = new URLSearchParams(location.search);
const NOMES = { esq: '◀', dir: '▶', baixo: 'Farol baixo', alto: 'Farol alto', neblina: 'Neblina', desemb: 'Desembaçador', freio: 'Freio de mão', vela: 'Aquecedor', avisos: 'Avisos' };
let E;
// o: inicial (valores), ctl [[chave, nome, mín, máx, passo]], luzes [chaves], rel (km/h por rpm em cada marcha), motor {corte, volta, sobe, extra(E)},
// acesa(E) (luzes que dependem de valor), desenha(E)
function liga(o) {
  // o vermelho da escala acende vermelho: sai do grupo das outras marcas, que tem o halo da luz do painel
  const quente = el(svg, 'g', { class: 'marcas quente' }); marcas.after(quente); quente.append(...marcas.querySelectorAll('.v,.z'));
  const INICIAL = { auto: false, trip: 0, odo: 12480, marcha: 'N', luzes: {}, ...o.inicial }, marchas = Object.keys(o.rel).map(m => isNaN(m) ? m : +m).sort((a, b) => (a === 'N' ? -1 : b === 'N' ? 1 : a - b)); E = structuredClone(INICIAL);
  $('ctl').innerHTML = '<button id="auto" aria-pressed="false">▶ Rodar</button>' + o.ctl.map(([k, n, a, b, p = 1]) => `<label>${n} <input id="${k}" type="range" min="${a}" max="${b}" step="${p}"></label>`).join('') +
    '<span class="grupo">Marcha <button id="mMenos">−</button><output id="marchaO"></output><button id="mMais">+</button></span>' +
    `<span class="grupo">Luzes: ${o.luzes.map(k => `<button data-luz="${k}">${NOMES[k]}</button>`).join('')}</span><button id="zera">Reset</button>`;
  const botoes = [...document.querySelectorAll('[data-luz]')];
  const desenha = () => {
    if (window.antesDeDesenhar) antesDeDesenhar(E);   // no programa, o dirigir.js põe aqui o carro simulado
    const L = E.luzes, av = !!L.avisos, pisca = q.has('parado') || Math.floor(Date.now() / 400) % 2 === 0;
    const acesa = { esq: L.esq && pisca, dir: L.dir && pisca, baixo: L.baixo, alto: L.alto, neblina: L.neblina, desemb: L.desemb, freio: L.freio || av, vela: L.vela || av, bat: L.bat || av, oleo: L.oleo || av, motor: L.motor || av, agua: av, comb: av };
    const por = o.acesa ? o.acesa(E) : {}; for (const k in ESPIAS) ESPIAS[k].classList.toggle('on', !!(acesa[k] || por[k]));
    svg.classList.toggle('lit', !!(L.baixo || L.alto));   // farol ligado acende o acetato
    o.desenha(E); $('marchaO').textContent = E.marcha; for (const [k] of o.ctl) $(k).value = E[k];
    $('auto').textContent = E.auto ? '⏸ Parar' : '▶ Rodar'; $('auto').setAttribute('aria-pressed', E.auto); for (const b of botoes) b.setAttribute('aria-pressed', !!L[b.dataset.luz]);
  };
  $('auto').onclick = () => { E.auto = !E.auto; if (E.auto && E.marcha === 'N') E.marcha = 1; desenha(); };
  for (const [k] of o.ctl) $(k).oninput = e => { E[k] = +e.target.value; desenha(); };
  const troca = d => { E.marcha = marchas[Math.min(marchas.length - 1, Math.max(0, marchas.indexOf(E.marcha) + d))]; desenha(); }; $('mMenos').onclick = () => troca(-1); $('mMais').onclick = () => troca(1);
  $('zera').onclick = () => { E = structuredClone(INICIAL); desenha(); }; for (const b of botoes) b.onclick = () => { E.luzes[b.dataset.luz] = !E.luzes[b.dataset.luz]; desenha(); };
  for (const k in INICIAL) if (q.has(k) && typeof INICIAL[k] === 'number') E[k] = +q.get(k);
  if (q.has('marcha')) E.marcha = isNaN(q.get('marcha')) ? q.get('marcha') : +q.get('marcha');
  if (q.get('luzes') === '1') for (const k of o.luzes) E.luzes[k] = true; if (q.get('farol') === '1') E.luzes.baixo = true;
  if (q.has('ghost')) document.body.classList.add('ghost');   // só o painel, 1280x480
  if (!q.has('parado')) setInterval(() => {
    if (E.auto) { E.rpm += o.motor.sobe; if (E.rpm >= o.motor.corte) { const i = marchas.indexOf(E.marcha); if (i < marchas.length - 1) { E.marcha = marchas[i + 1]; E.rpm = o.motor.volta; } else { E.marcha = 1; E.rpm = o.motor.volta * .5; } } o.motor.extra(E); }
    if (E.marcha !== 'N') E.vel = o.rel[E.marcha] * E.rpm;
    E.trip += E.vel / 3600 * .05; E.odo += E.vel / 3600 * .05; desenha();
  }, 50);
  desenha();
}
