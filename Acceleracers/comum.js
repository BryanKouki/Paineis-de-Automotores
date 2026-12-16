// Peças comuns dos painéis das equipes (teku.html, metal-maniacs.html): desenho em SVG numa tela 1280x480 (a da Ghost),
// luzes-espia, estado e simulação. Cada página monta o próprio painel e chama iniciar().
const NS = 'http://www.w3.org/2000/svg', svg = document.getElementById('p'), rad = a => a * Math.PI / 180, f = n => +n.toFixed(2);
const q = new URLSearchParams(location.search), GHOST = q.get('ghost');
if (GHOST) document.body.classList.add('ghost');   // tela no tamanho exato da Ghost, sem os controles
const el = (pai, tag, at = {}, txt) => { const e = document.createElementNS(NS, tag); for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; pai.appendChild(e); return e; };
const pt = (x, y, r, a) => [x + r * Math.sin(rad(a)), y - r * Math.cos(rad(a))];
const traco = (g, x, y, a, r0, r1, w, cls = 'tr') => { const [x0, y0] = pt(x, y, r0, a), [x1, y1] = pt(x, y, r1, a); return el(g, 'line', { x1: f(x0), y1: f(y0), x2: f(x1), y2: f(y1), 'stroke-width': w, class: cls }); };
const setor = (x, y, r0, r1, a0, a1) => { const [ax, ay] = pt(x, y, r1, a0), [bx, by] = pt(x, y, r1, a1), [cx, cy] = pt(x, y, r0, a1), [dx, dy] = pt(x, y, r0, a0), g = a1 - a0 > 180 ? 1 : 0;
  return `M${f(ax)},${f(ay)}A${r1},${r1} 0 ${g} 1 ${f(bx)},${f(by)}L${f(cx)},${f(cy)}A${r0},${r0} 0 ${g} 0 ${f(dx)},${f(dy)}Z`; };
// símbolo da imagem e da tabela dele (luzes_cs2.js; a porta, simbolos.js), cabendo em alt x larg
const simbolo = (g, nome, x, y, alt, cls, larg = Infinity) => {
  const L = LUZES[nome];
  return el(g, 'path', { d: L.d, 'fill-rule': 'evenodd', class: cls, transform: `translate(${f(x)},${f(y)}) scale(${Math.min(alt / L.tam[1], larg / L.tam[0]).toFixed(4)})` });
};
// logo decalcado das referências dele (logos.js, origem no meio), na largura pedida
const logo = (g, nome, x, y, larg, at = {}) => el(g, 'path', { d: LOGOS[nome].d, 'fill-rule': 'evenodd', transform: `translate(${f(x)},${f(y)}) scale(${f(larg / LOGOS[nome].tam[0])})`, ...at });
// ponteiro: lâmina que afina, com cauda e capa opcionais; devolve a função que gira (graus, 0 = para cima)
const ponteiros = [];
function ponteiro(pai, x, y, comp, base, ponta, cauda, capa) {
  const g = el(pai, 'g', { transform: `translate(${x},${y})` }), gira = el(g, 'g');
  el(gira, 'path', { class: 'lamina', d: `M${-base / 2},${cauda}L${-ponta / 2},${-comp}L${ponta / 2},${-comp}L${base / 2},${cauda}Z` });
  if (capa) { el(g, 'circle', { r: capa, class: 'capa' }); el(g, 'circle', { r: capa * .55, class: 'capa2' }); }
  ponteiros.push(g);
  return a => gira.setAttribute('transform', `rotate(${f(a)})`);
}

// ponteiros completos dele (referencias/cluster_needles_complete.html): contrapeso, agulha com filete claro, calota com pino.
// As medidas são as dele (agulha de L px); aqui a agulha vai até comp e a largura e a calota crescem junto, até 1,5x
const ESTILOS = {
  tekuPrincipal: { L: 112, cor: '#f59e0b', borda: '#78350f', filete: '#fde68a', fw: 1.1, base: 4.5, ponta: 1.8, cauda: 0, contrapeso: [5, 4.2, 28, '#d97706'],
    calota: [16, '#090d16', '#38bdf8', 2.2, 5, '#38bdf8'], brilho: '#f59e0b' },
  tekuAux: { L: 92, cor: '#f59e0b', borda: '#78350f', filete: '#fef08a', fw: 1, base: 3.5, ponta: 1.5, cauda: 20, calota: [11, '#090d16', '#38bdf8', 2, 3.5, '#38bdf8'] },
  metal: { L: 112, cor: '#ef4444', borda: '#450a0a', filete: '#fca5a5', fw: 1.2, base: 5.5, ponta: 2.2, cauda: 26, calota: [15, '#450a0a', '#ef4444', 2.2, 5, '#ef4444'], brilho: '#ef4444' },
};
function agulha(pai, x, y, comp, estilo) {
  const S = ESTILOS[estilo], k = Math.min(comp / S.L, 1.5);
  const g = el(pai, 'g', { transform: `translate(${x},${y})` }), gira = el(g, 'g', { style: S.brilho ? `filter:drop-shadow(0 0 ${f(2.5 * k)}px ${S.brilho})` : null });
  if (S.contrapeso) { const [b, t, c, cor] = S.contrapeso; el(gira, 'path', { d: `M${-b * k},${c * k}L${b * k},${c * k}L${t * k},0L${-t * k},0Z`, fill: cor, stroke: S.borda, 'stroke-width': f(.8 * k) }); }
  el(gira, 'path', { d: `M${f(-S.base * k)},${f(S.cauda * k)}L${f(-S.ponta * k)},${-comp}L${f(S.ponta * k)},${-comp}L${f(S.base * k)},${f(S.cauda * k)}Z`, fill: S.cor, stroke: S.borda, 'stroke-width': f(.8 * k) });
  el(gira, 'line', { x1: 0, y1: f((S.cauda || 20) * k * .75), x2: 0, y2: f(-comp + 6 * k), stroke: S.filete, 'stroke-width': f(S.fw * k), 'stroke-linecap': 'round' });
  const [rc, fc, sc, sw, rp, cp] = S.calota;
  el(g, 'circle', { r: f(rc * k), fill: fc, stroke: sc, 'stroke-width': f(sw * k) }); el(g, 'circle', { r: f(rp * k), fill: cp });
  ponteiros.push(g);
  return a => gira.setAttribute('transform', `rotate(${f(a)})`);
}

// ---- luzes-espia: ESPIAS[id] = elemento; o farol baixo e o alto ficam no mesmo lugar (um some quando o outro acende) ----
const ESPIAS = {};
const espia = (pai, id, nome, cor, x, y, alt) => ESPIAS[id] = simbolo(pai, nome, x, y, alt, 'espia ' + cor, alt * 1.3);
function farol(pai, x, y, k = 1.4) {
  espia(pai, 'baixo', 'baixo', 'verde', x, y, 16 * k);
  espia(pai, 'alto', 'alto', 'azul', x, y, 16 * k);
}

// ---- estado, controles e simulação; quem chama passa poe(E) (move ponteiros e textos) e os limites do motor ----
function iniciar(poe, M) {
  const INICIAL = { auto: false, acel: 0, rpm: M.lenta, vel: 0, turbo: -.6, n2: false, farol: 0, comb: 70, temp: 45, volts: 13.8, oleo: 3.5,
    luzes: { esq: false, dir: false, freio: false, porta: false, avisos: false } };
  let E = structuredClone(INICIAL);
  const $ = id => document.getElementById(id);
  const desenha = () => {
    if (window.antesDeDesenhar) antesDeDesenhar(E);   // no programa, o dirigir.js põe aqui o carro simulado
    poe(E);
    const L = E.luzes, pisca = q.has('parado') || Math.floor(Date.now() / 400) % 2 === 0, av = L.avisos;   // parado (captura): setas na fase acesa
    const acesa = { esq: L.esq && pisca, dir: L.dir && pisca, baixo: E.farol === 1, alto: E.farol === 2, freio: L.freio || av, porta: L.porta || av,
      bat: L.bat || av, oleo: L.oleo || av, motor: L.motor || av, abs: av, cinto: av, comb: E.comb <= 12 || av, quente: E.temp > M.quente || av, n2: E.n2 };
    for (const k in ESPIAS) ESPIAS[k].classList.toggle('on', !!acesa[k]);
    svg.classList.toggle('aceso', E.farol > 0);   // com o farol ligado, a iluminação do painel acende
    ESPIAS.baixo.style.display = E.farol === 2 ? 'none' : ''; ESPIAS.alto.style.display = E.farol === 2 ? '' : 'none';
    $('farolB').textContent = 'Farol: ' + ['desligado', 'baixo', 'alto'][E.farol];
    $('auto').textContent = E.auto ? '⏸ Parar' : '▶ Rodar'; $('auto').setAttribute('aria-pressed', E.auto);
    $('acel').value = E.acel; $('acelO').textContent = Math.round(E.acel) + '%'; $('comb').value = E.comb; $('temp').value = E.temp;
    $('n2')?.setAttribute('aria-pressed', E.n2);
    document.querySelectorAll('[data-luz]').forEach(b => b.setAttribute('aria-pressed', L[b.dataset.luz]));
  };
  $('auto').onclick = () => { E.auto = !E.auto; desenha(); };
  $('acel').oninput = e => { E.acel = +e.target.value; desenha(); };
  if ($('n2')) $('n2').onclick = () => { E.n2 = !E.n2; desenha(); };
  $('farolB').onclick = () => { E.farol = (E.farol + 1) % 3; desenha(); };
  $('comb').oninput = e => { E.comb = +e.target.value; desenha(); };
  $('temp').oninput = e => { E.temp = +e.target.value; desenha(); };
  $('zera').onclick = () => { E = structuredClone(INICIAL); desenha(); };
  document.querySelectorAll('[data-luz]').forEach(b => b.onclick = () => { E.luzes[b.dataset.luz] = !E.luzes[b.dataset.luz]; desenha(); });
  for (const k of ['rpm', 'vel', 'comb', 'temp', 'farol', 'turbo', 'volts', 'oleo']) if (q.has(k)) E[k] = +q.get(k);
  if (q.get('luzes') === '1') { E.luzes = { esq: true, dir: true, freio: true, porta: true, avisos: true }; E.farol = 2; E.n2 = true; }
  if (!GHOST && !q.has('parado')) setInterval(() => {
    const t = Date.now();
    if (E.auto) E.acel = Math.max(15, Math.min(95, 60 + Math.sin(t / 2200) * 40));
    E.rpm += (M.lenta + E.acel / 100 * (M.corte - M.lenta) - E.rpm) * .1;
    E.vel += (E.acel / 100 * M.final * (E.n2 ? 1.15 : 1) - E.vel) * .05;   // o nitro empurra
    E.turbo += ((E.acel > 30 ? (E.acel - 30) / 70 * 1.6 : -.6) - E.turbo) * .08;
    E.oleo += (1.5 + E.rpm / M.corte * 4.5 - E.oleo) * .1; E.volts += (13.8 + Math.sin(t / 900) * .2 - E.volts) * .1;
    desenha();
  }, 50);
  desenha();
  // ---- Ghost: ?ghost=fundo | agulha&n=<índice> | luz&n=<id> | caixas (centro e meio-lado de cada ponteiro, em JSON) ----
  if (GHOST) {
    const so = els => { svg.style.visibility = 'hidden'; for (const e of els) { e.style.visibility = 'visible'; e.style.display = ''; } };
    if (GHOST === 'fundo') { for (const g of ponteiros) g.style.display = 'none'; for (const t of svg.querySelectorAll('.dig')) t.textContent = '';
      if (q.has('semFarol')) ESPIAS.baixo.style.display = 'none'; }
    if (GHOST === 'agulha') { const g = ponteiros[+q.get('n')]; g.firstChild.setAttribute('transform', 'rotate(0)'); so([g]); }
    if (GHOST === 'luz') { const e = ESPIAS[q.get('n')]; e.classList.add('on'); so([e]); }
    if (GHOST === 'caixas') { const out = ponteiros.map(g => { g.firstChild.setAttribute('transform', 'rotate(0)'); const b = g.getBBox(), m = g.transform.baseVal[0].matrix;
        return [m.e, m.f, Math.ceil(Math.max(-b.x, b.x + b.width, -b.y, b.y + b.height)) + 6]; });
      const pre = document.createElement('pre'); pre.id = 'caixas'; pre.textContent = JSON.stringify(out); document.body.append(pre); }
  }
  return () => E;
}
