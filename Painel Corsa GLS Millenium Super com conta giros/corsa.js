// Painel Corsa azul com conta-giros: desenho e lógica compartilhados pelos três painéis.
// As medidas dos mostradores são pixels da foto de referência; cada painel reposiciona tudo com `place` e `slots`.
// Precisa de icones.js (símbolos decalcados) carregado antes.
const Corsa = (() => {
  const $ = id => document.getElementById(id), RAD = Math.PI / 180;
  const P = (cx, cy, r, a) => [(cx + r * Math.sin(a * RAD)).toFixed(1), (cy - r * Math.cos(a * RAD)).toFixed(1)];

  // Ângulos em graus, 0 = para cima, horário positivo.
  const TACH = { cx: 415, cy: 261, r: 178, holes: [[357.5, 260], [476, 262]] };
  const SPD  = { cx: 811, cy: 268, r: 174, holes: [[742.5, 270], [874.6, 272]] };
  // px,py = eixo do ponteiro, 41 px abaixo do centro e na mesma vertical dele (na foto parece deslocado, mas é o ângulo da câmera);
  // a escala é concêntrica ao eixo e simétrica em relação a essa vertical
  const FUEL = { cx: 144, cy: 390.5, r: 93, px: 144, py: 431.5 };
  const TEMP = { cx: 1069, cy: 414, r: 91.5, px: 1069, py: 455 };
  const G = { tach: TACH, spd: SPD, fuel: FUEL, temp: TEMP };
  // onde fica cada mostrador no painel: [x, y, escala]. A foto foi tirada 1,3° torta; aqui o painel está nivelado e os pares são iguais
  // e espelhados em volta de x = 610, como a peça
  const ORIGEM = { tach: [412, 264.5, 176 / 178], spd: [808, 264.5, 176 / 174], fuel: [147.5, 402, 92.5 / 93], temp: [1072.5, 402, 92.5 / 91.5] };
  const rpmAngle = rpm => -130 + rpm / 1000 * 37.3;
  // a escala começa em 20 e o ponteiro descansa num batente logo abaixo dela
  // com o limite desbloqueado o ponteiro passa do 220 no mesmo passo e trava ao bater no pino de zerar o parcial (perto de 249 km/h)
  const velAngle = v => Math.min(174.4, Math.max(-136.5, -135 + (v - 20) * 1.352));
  const fuelAngle = l => -45 + l * 2.25;                                  // 0 L na marca vermelha, 20 L no topo
  const tempAngle = t => Math.min(50, Math.max(-51, -21 + (t - 90) * 4.2)); // frio = batente antes do 1º traço
  const RESERVA = 5; // litros: até aqui o ponteiro está na faixa vermelha

  const tick = (cx, cy, a, r1, r2, w, cls = '') => {
    const [x1, y1] = P(cx, cy, r1, a), [x2, y2] = P(cx, cy, r2, a);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${w}"${cls && ` class="${cls}"`}/>`;
  };
  const arc = (cx, cy, r, a1, a2, w) => { const [x1, y1] = P(cx, cy, r, a1), [x2, y2] = P(cx, cy, r, a2); return `<path class="red" stroke-width="${w}" d="M${x1},${y1}A${r},${r} 0 0 1 ${x2},${y2}"/>`; };
  // blocos cinza impressos entre um traço e outro, da borda até a altura do traço pequeno (folga = graus livres de cada lado do traço)
  const bloco = (cx, cy, r1, r2, a1, a2, folga) => { const p = (r, a) => P(cx, cy, r, a).join(','); a1 += folga; a2 -= folga;
    return `<path class="bloco" d="M${p(r2, a1)}A${r2},${r2} 0 0 1 ${p(r2, a2)}L${p(r1, a2)}A${r1},${r1} 0 0 0 ${p(r1, a1)}Z"/>`; };
  const text = (x, y, txt, cls = '') => `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}"${cls && ` class="${cls}"`}>${txt}</text>`;
  // traços grandes vão até a borda; os pequenos ficam recuados
  const TICK_IN = .845; // onde começa o traço grande, em fração do raio
  const bigTick = (g, a, major, cls) => major ? tick(g.cx, g.cy, a, g.r * TICK_IN, g.r * .985, g.r * .028, cls) : tick(g.cx, g.cy, a, g.r * .875, g.r * .965, g.r * .018, cls);
  const sTick = (g, a, major) => major ? tick(g.px, g.py, a, 82, 102, 6) : tick(g.px, g.py, a, 88, 101, 3.6);
  // ponteiro: haste fina, "meia-lua" de cada lado no eixo e um toco atrás; k = escala do miolo
  const needle = (id, cx, cy, len, k) => {
    const n = v => (v * k).toFixed(1);
    const dir = `L${n(1.2)},${-len}L${n(4)},${n(-15)}Q${n(13.4)},0 ${n(4.3)},${n(15)}L${n(3.8)},${n(32.5)}`;
    // duas faces que se encontram na aresta do meio: cada uma clareia ou escurece conforme o lado para onde o ponteiro gira (ver `rot`)
    return `<g class="sombra" transform="translate(${cx},${cy})"><g id="${id}" class="needle"><path class="fe" d="M${n(-1.2)},${-len}${dir}Q0,${n(35.5)} ${n(-3.8)},${n(32.5)}L${n(-4.3)},${n(15)}Q${n(-13.4)},0 ${n(-4)},${n(-15)}Z"/>` +
      `<path class="fd" d="M0,${-len}${dir}Q${n(1.9)},${n(34)} 0,${n(34)}Z"/></g></g>`;
  };

  // ---- luzes-espia: id -> [rótulo, cor, símbolo] ----
  // T = símbolo decalcado da imagem de referência (icones.js); os outros são desenhados
  const T = k => `<path class="tr" fill-rule="evenodd" d="${ICONES[k]}"/>`;
  // cores como aparecem na foto do painel aceso: setas em verde (medido na foto da lente acesa), ABS mais laranja que a injeção
  const R = '#ff3b30', A = '#ffb23a', GR = '#4fd69a';
  // id -> [rótulo, cor, símbolo, fator de tamanho opcional]
  const LAMPS = {
    alto: ['Farol alto', '#2f96ff', T('alto')],
    nebl: ['Neblina', A, T('neblina')],
    seta: ['Setas', '#50fa87', '<path class="nf" d="M-3-3.5h-6v-4l-8 7.5 8 7.5v-4h6zM3-3.5h6v-4l8 7.5-8 7.5v-4h-6z"/>', .8],
    freio: ['Freio de mão', R, T('freio')],
    bat: ['Bateria', R, T('bateria')],
    inj: ['Injeção', '#ffc02e', T('motor')],
    oleo: ['Óleo', R, T('oleo')],
    eng: ['Engate', GR, '<path class="nf" d="M-5-7h15v10h-15zM-5 0h-8v3"/><circle class="nf" cx="3" cy="5" r="2.5"/>'],
    abs: ['ABS', '#ff8f33', T('abs')],
    cinto: ['Cinto', R, T('cinto')],
    airbag: ['Airbag', R, T('airbag')],
    eletr: ['Eletrônica', A, T('engrenagem') + '<path d="M1.5-5.5l-4.5 6h3l-1.5 5 4.5-6.5h-3z"/>', .78],
  };
  const lamp = (id, bg, x, y, k, off, cls = '') =>
    `<g id="i_${id}" class="lamp${id === 'seta' ? ' blink' : ''}${cls}" style="--c:${LAMPS[id][1]}${off ? `;--off:${off}` : ''}">${bg}` +
    `<g class="sym" transform="translate(${(+x).toFixed(1)},${(+y).toFixed(1)}) scale(${(k * (LAMPS[id][3] || 1)).toFixed(3)})">${LAMPS[id][2]}</g></g>`;
  // fendas das espias: [cx, cy, largura, altura, luzes, cor da fenda]
  // cada luz = [id, início, fim] em fração da largura da fenda, medidos na foto do painel aceso: as janelas têm um vão escuro entre elas.
  // 'simb' = quem acende é o símbolo (sem janela). Também aceita só os ids: ['a'] ou ['a', 'b'].
  const SLOTS = [[610, 89.5, 164, 35, [['eletr', 0, .3, 'simb'], ['alto', .32, .63], ['nebl', .685, 1]], '#454c55'], [610, 135.5, 83, 33, [['seta', 0, 1]], '#454c55'],
    [149, 267.5, 118, 34, [['freio', 0, .46], ['bat', .54, 1]]], [1071, 267.5, 118, 34, [['oleo', 0, .46], ['eng', .54, 1]]], [314, 472, 80, 28, [['inj', 0, 1]]], [906, 472, 80, 28, [['abs', 0, 1]]]];
  const slot = ([cx, cy, w, h, ids, off = '#1a1c20']) => {
    const x = cx - w / 2, y = cy - h / 2, m = 2.5, r = h / 2 - m, t = y + m, bt = y + h - m;
    const wins = typeof ids[0] !== 'string' ? ids : ids.length === 1 ? [[ids[0], 0, 1]] : [[ids[0], 0, .46], [ids[1], .54, 1]];
    return `<rect class="slot" x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${off}"/>` + wins.map(([id, f0, f1, simb]) => {
      const a = x + Math.max(f0 * w, m), b = x + Math.min(f1 * w, w - m), a1 = f0 ? a : a + r, b1 = f1 < 1 ? b : b - r;
      // ponta arredondada só onde a janela encosta na ponta da fenda
      const d = `M${a1},${t}H${b1}${f1 < 1 ? `V${bt}` : `A${r},${r} 0 0 1 ${b1},${bt}`}H${a1}${f0 ? '' : `A${r},${r} 0 0 1 ${a1},${t}`}Z`;
      // símbolo com cerca de 70% da altura da fenda, como na foto
      // símbolo sem janela na ponta da fenda: no meio do espaço entre a borda e a janela vizinha, não na ponta redonda
      return lamp(id, simb ? '' : `<path class="bg" d="${d}"/><path class="lz" d="${d}"/>`, simb && !f0 ? x + f1 * w / 2 : (a + b) / 2, cy, h / 26, null, simb ? ' simb' : '');
    }).join('');
  };

  // ---- hodômetro de tambores ----
  function drum(id, cx, cy, n, W, H, tenth) {
    let s = `<g id="${id}" data-h="${H}"><rect class="dwin" x="${cx - n * W / 2 - 1.2}" y="${cy - H / 2 - 1.2}" width="${n * W + 2.4}" height="${H + 2.4}" rx="1.5"/>`;
    for (let i = 0; i < n; i++) {
      // <svg> aninhado recorta o tambor na janela
      s += `<svg x="${cx - n * W / 2 + i * W}" y="${cy - H / 2}" width="${W}" height="${H}"${tenth && i === n - 1 ? ' class="tenth"' : ''}>${tenth && i === n - 1 ? `<rect x="2" width="${W - 4}" height="${H}"/>` : ''}<g class="strip">`;
      // próximo algarismo fica acima: o tambor gira para baixo
      for (let k = 0; k <= 10; k++) s += `<text x="${W / 2}" y="${H / 2 + 6.8 - k * H}">${k % 10}</text>`;
      s += `</g><path class="vao" d="M${W},0V${H}"/></svg>`;
    }
    return s + `<rect x="${cx - n * W / 2}" y="${cy - H / 2}" width="${n * W}" height="${H}" fill="url(#rolo)"/></g>`; // curvatura do tambor
  }
  // posição (0..10) do tambor i (0 = menos significativo): o último gira contínuo,
  // os demais só giram junto enquanto os inferiores passam de 9 para 0
  function drumPos(value, i) {
    if (i === 0) return value % 10;
    const p = 10 ** i, d = Math.floor(value / p) % 10;
    return d + Math.max(0, value % p - (p - 1));
  }
  console.assert(drumPos(9.5, 0) === 9.5 && drumPos(9.5, 1) === 0.5 && drumPos(199.5, 2) === 1.5 && drumPos(123, 1) === 2 && drumPos(123, 2) === 1, 'drumPos');
  function setDrum(id, value) {
    const strips = $(id).querySelectorAll('.strip'), n = strips.length, H = $(id).dataset.h;
    strips.forEach((s, j) => s.setAttribute('transform', `translate(0,${(drumPos(value, n - 1 - j) * H).toFixed(2)})`));
  }

  // ---- conteúdo de cada mostrador (em coordenadas da foto) ----
  function marks() {
    // conta-giros: faixa vermelha de 6 a 7, cortada no 6,5, e o traço do 7 vermelho
    let tach = arc(TACH.cx, TACH.cy, TACH.r * .945, rpmAngle(6000) + 1.5, rpmAngle(7000) - .5, TACH.r * .085) + tick(TACH.cx, TACH.cy, rpmAngle(6500), TACH.r * .89, TACH.r, 3, 'gap');
    for (let v = 0; v < 6; v += .5) tach += bloco(TACH.cx, TACH.cy, TACH.r * .89, TACH.r * .995, rpmAngle(v * 1000), rpmAngle(v * 1000 + 500), 2.4);
    for (let v = 0; v <= 7; v += .5) if (v !== 6.5) tach += bigTick(TACH, rpmAngle(v * 1000), v % 1 === 0, v === 7 ? 'red' : '');
    // Números: cada um fica na direção do seu traço, no raio rMax, e recua o que for preciso para não encostar no traço.
    // (Copiar a posição da foto fazia os da direita entrarem nos traços: a fonte real é mais estreita que a Arial.)
    const DIG = 26.5 * .556, CAP = 19; // largura de um algarismo e altura dos números na fonte dos mostradores
    const num = (g, a, txt, rMax, tach) => {
      const s = Math.abs(Math.sin(a * RAD)), c = Math.abs(Math.cos(a * RAD)), w = String(txt).length * DIG + 3; // +3 = inclinação do itálico
      // no conta-giros: 4 px a mais de folga até o traço e o algarismo centrado pelo desenho, que fica acima e à direita do ponto
      // de ancoragem (não tem perna abaixo da linha e é itálico). No velocímetro isso não cabe: o 80 e o 160 entrariam na janela
      // do hodômetro
      const [x, y] = P(g.cx, g.cy, Math.min(g.r * rMax, g.r * TICK_IN - (tach ? 8 : 4) - (s * w + c * CAP) / 2), a);
      return tach ? text(x - 1.5, +y + 3, txt) : text(x, y, txt);
    };
    for (let v = 0; v <= 7; v++) tach += num(TACH, rpmAngle(v * 1000), v, .765, true);
    tach += text(418, 305.5, 'x 1000', 's') + text(418, 319, 'min⁻¹', 's');

    // velocímetro: os números de 3 algarismos do lado direito acabam mais para dentro, como no painel
    let spd = '';
    for (let v = 20; v < 220; v += 10) spd += bloco(SPD.cx, SPD.cy, SPD.r * .89, SPD.r * .995, velAngle(v), velAngle(v + 10), 2.4);
    for (let v = 20; v <= 220; v += 10) spd += bigTick(SPD, velAngle(v), v % 20 === 0);
    for (let v = 20; v <= 220; v += 20) spd += v === 160 ? `<g transform="translate(3.2,-2.2)">${num(SPD, velAngle(v), v, .735)}</g>` : num(SPD, velAngle(v), v, .735); // o 160 fica livre da janela do hodômetro
    spd += text(SPD.cx, 198.5, 'km', 's') + text(SPD.cx, 350.5, 'km/h', 's') + text(SPD.cx, 363.5, 'W=1134', 'xs');

    // números dos mostradores pequenos: na direção do traço, com 4 px de folga antes dele (mesma conta dos grandes)
    const sNum = (g, a, txt) => {
      const sn = Math.abs(Math.sin(a * RAD)), c = Math.abs(Math.cos(a * RAD)), w = String(txt).length * 10.6 + 2;
      return text(...P(g.px, g.py, 82 - 4 - (sn * w + c * 14) / 2, a), txt, 'm');
    };
    const fuel = arc(FUEL.px, FUEL.py, 91.5, fuelAngle(0) - 6, fuelAngle(0) + 6, 23) + [10, 20, 30].map(l => bloco(FUEL.px, FUEL.py, 89, 101, fuelAngle(l), fuelAngle(l + 10), 3.6)).join('') + [10, 20, 30, 40].map(l => sTick(FUEL, fuelAngle(l), l % 20 === 0)).join('') +
      sNum(FUEL, fuelAngle(20), 20) + sNum(FUEL, fuelAngle(40), 40) + text(214, 414, 'L', 'm') +
      `<g id="pump" transform="translate(76,414)"><path class="icf" fill-rule="evenodd" d="${ICONES.bomba}"/></g>`; // bomba decalcada (icones.js), do tamanho da antiga
    const temp = [85, 90, 95, 100].map(t => bloco(TEMP.px, TEMP.py, 89, 101, tempAngle(t), tempAngle(t + 5), 3.4)).join('') + [85, 90, 95, 100, 105].map(t => sTick(TEMP, tempAngle(t), t % 10 === 0)).join('') + arc(TEMP.px, TEMP.py, 99, 43, 50.5, 20) +
      sNum(TEMP, tempAngle(90), 90) + sNum(TEMP, tempAngle(100), 100) + text(1001, 435, '°C', 'm') +
      `<g transform="translate(1135,433) scale(1.2)"><path class="ic" d="M0-10v10M0-8h4M0-4h4M-10 8q2.5-3 5 0M5 8q2.5-3 5 0M-8 4h16"/><circle class="icf" cy="3" r="3"/></g>`;
    return { tach, spd, fuel, temp };
  }
  const OVER = {
    fuel: needle('nFuel', FUEL.px, FUEL.py, 90, 1),
    temp: needle('nTemp', TEMP.px, TEMP.py, 87, 1),
    tach: needle('nRpm', TACH.cx, TACH.cy, TACH.r * .89, 1.4),
    // pino de zerar o parcial, visto de frente, na parte de baixo do velocímetro
    spd: `<g class="drum">${drum('odo', SPD.cx, 220, 6, 27.2, 23)}${drum('trip', SPD.cx, 317.5, 4, 31.75, 25, true)}</g>` + needle('nVel', SPD.cx, SPD.cy, SPD.r * .89, 1.4) +
      `<g id="knob" tabindex="0" role="button" aria-label="Zerar hodômetro parcial"><circle cx="811" cy="413" r="11.5" fill="#04070c"/><circle cx="811" cy="413" r="8.5" fill="url(#pino)"/></g>`,
  };
  // as duas janelas do conta-giros existem mesmo apagadas: cinto e airbag acendem dentro delas.
  // Cada uma é um trapézio curvo (setor de anel) de 14° a 33° para cada lado do ponto de baixo, medido na foto.
  const sector = (a1, a2) => {
    const r1 = TACH.r * .745, r2 = TACH.r * .945, p = (r, a) => P(TACH.cx, TACH.cy, r, a).join(',');
    const d = `M${p(r2, a1)}A${r2},${r2} 0 0 1 ${p(r2, a2)}L${p(r1, a2)}A${r1},${r1} 0 0 0 ${p(r1, a1)}Z`;
    return `<path class="bg" d="${d}"/><path class="lz" d="${d}"/>`;
  };
  const UNDER = {
    tach: lamp('cinto', sector(194, 213), ...P(TACH.cx, TACH.cy, TACH.r * .845, 203.5), 1, '#33202f') +
      lamp('airbag', sector(147, 166), ...P(TACH.cx, TACH.cy, TACH.r * .845, 156.5), 1.2, '#2f2434'),
  };

  const DEFS = `<defs>
    <radialGradient id="borda" gradientTransform="translate(0,.07)"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".86" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient>
    <radialGradient id="lente" r=".72"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient>
    <linearGradient id="rolo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".85"/><stop offset=".3" stop-color="#000" stop-opacity=".1"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset=".72" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></linearGradient>
    <radialGradient id="pino" cx=".5" cy=".3"><stop offset="0" stop-color="#4a4f55"/><stop offset=".45" stop-color="#1c1f22"/><stop offset="1" stop-color="#08090a"/></radialGradient>
  </defs>`;

  const CONTROLS = `<div>
    <label>RPM <input id="rpm" type="range" min="0" max="7000" step="50" value="0"><output id="rpmO"></output></label>
    <div class="vel"><label>Velocidade <input id="vel" type="range" min="0" max="220" step="1" value="0"><output id="velO"></output></label>
      <label><input id="semLimite" type="checkbox"> Desbloquear limite de velocidade</label></div>
    <label>Combustível <input id="comb" type="range" min="0" max="46" value="0"><output id="combO"></output></label>
    <label>Temperatura <input id="temp" type="range" min="50" max="110" value="50"><output id="tempO"></output></label>
    <label>Tempo <select id="mult"><option value="1" selected>1× (real)</option><option value="20">20×</option><option value="200">200×</option></select></label>
    <button id="reset">Zerar parcial</button>
  </div>
  <div id="luzes"><button id="luz" aria-pressed="false">💡 Iluminação</button><button id="todas">Todas as luzes</button></div>`;

  // Corsa 1.6 8V MPFI para o controle de videogame. Motor, peso e aerodinâmica são da ficha técnica;
  // as relações do câmbio (F15 WR) e do diferencial não achei em fonte confiável e são as que se costuma citar.
  // Para as curvas: entre-eixos da ficha técnica; distribuição de peso, altura do centro de gravidade, divisão dos freios e
  // esterço são valores típicos de um hatch pequeno de tração dianteira, não medidos neste carro.
  const VEICULO = { cv: 92, rpmCv: 5600, kgfm: 13, rpmKgfm: 2600, rpmMax: 6400, lenta: 900, marchas: [3.727, 2.136, 1.414, 1.121, .892], re: 3.545, final: 3.94,   // câmbio Opel F15 do 1.6
    pneu: [165, 70, 13], kg: 983, cxA: .658, inercia: .14, tanque: 46,
    entreEixos: 2.443, frente: .61, hcg: .53, tracao: 'D', freioDiant: .85, esterco: .6,
    chave: { ateLigar: ['bat', 'oleo', 'inj'], teste: [] } }; // luzes que o miolo da ignição comanda

  /**
   * Desenha o painel dentro de `target` (um <g> do SVG) e liga os controles em #ctl.
   * place: { tach|spd|fuel|temp: [x, y, escala] } = onde fica o centro de cada mostrador (padrão: posição da foto)
   * slots: janelas das espias no formato de SLOTS (padrão: posição da foto)
   * fundo: imagem com as peças renderizadas (aros, faces, fendas e janelas), do tamanho do viewBox; ver Corsa GLS/scripts/material.py
   */
  function build({ target, place = {}, slots = SLOTS, fundo }) {
    const root = target.ownerSVGElement, m = marks();
    root.insertAdjacentHTML('afterbegin', DEFS);
    const gauge = name => {
      const g = G[name], [x, y, s] = place[name] || ORIGEM[name];
      const holes = (g.holes || []).map(([hx, hy]) => `<circle class="hole" cx="${hx}" cy="${hy}" r="4.5"/>`).join('');
      return `<g transform="translate(${x},${y}) scale(${s}) translate(${-g.cx},${-g.cy})">` +
        `<circle class="face" cx="${g.cx}" cy="${g.cy}" r="${g.r}"/>` +
        `${holes}${UNDER[name] || ''}<g class="marks">${m[name]}</g><circle class="sombraBorda" cx="${g.cx}" cy="${g.cy}" r="${g.r}"/>${OVER[name]}</g>`;
    };
    const v = root.viewBox.baseVal;
    target.innerHTML = `<image class="fundo" href="${fundo}" x="${v.x}" y="${v.y}" width="${v.width}" height="${v.height}"/>` + slots.map(slot).join('') + ['fuel', 'temp', 'tach', 'spd'].map(gauge).join('');

    // ---- controles ----
    $('ctl').innerHTML = CONTROLS;
    const lightBtns = Object.entries(LAMPS).filter(([id]) => $('i_' + id)).map(([id, [label, c]]) => {
      const b = document.createElement('button');
      b.textContent = label; b.dataset.luz = id; b.style.setProperty('--c', c); b.setAttribute('aria-pressed', false);
      b.set = on => b.setAttribute('aria-pressed', $('i_' + id).classList.toggle('on', on));
      b.onclick = () => b.set();
      $('todas').before(b);
      return b;
    });
    $('todas').onclick = () => { const on = lightBtns.some(b => b.getAttribute('aria-pressed') === 'false'); lightBtns.forEach(b => b.set(on)); };
    $('luz').onclick = () => { const on = root.classList.toggle('lit'); document.body.classList.toggle('lit', on); $('luz').setAttribute('aria-pressed', on); };

    const rot = (id, a) => { const e = $(id).style, l = Math.sin((a + 25) * RAD); e.transform = `rotate(${a}deg)`; e.setProperty('--fe', 50 + 50 * l + '%'); e.setProperty('--fd', 50 - 50 * l + '%'); };
    const upd = () => {
      rot('nRpm', rpmAngle(+$('rpm').value)); rot('nVel', velAngle(+$('vel').value));
      rot('nFuel', fuelAngle(+$('comb').value)); rot('nTemp', tempAngle(+$('temp').value));
      $('pump').classList.toggle('low', +$('comb').value <= RESERVA);
      $('rpmO').textContent = $('rpm').value + ' rpm'; $('velO').textContent = $('vel').value + ' km/h';
      $('combO').textContent = $('comb').value + ' L'; $('tempO').textContent = $('temp').value + ' °C';
    };
    for (const id of ['rpm', 'vel', 'comb', 'temp']) $(id).oninput = upd;
    $('semLimite').onchange = () => { $('vel').max = $('semLimite').checked ? 500 : 220; upd(); }; // ao desmarcar, o navegador traz a velocidade de volta ao limite
    upd();

    let odo = 0, trip = 0, last = performance.now();
    const resetTrip = () => trip = 0;
    $('reset').onclick = $('knob').onclick = resetTrip;
    $('knob').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') resetTrip(); };
    (function frame(now) {
      const dt = Math.min(now - last, 250) / 1000; last = now; // limite: aba em segundo plano não dá salto
      const d = $('vel').value * dt / 3600 * $('mult').value;
      odo = (odo + d) % 1e6; trip = (trip + d) % 1000;
      setDrum('odo', odo); setDrum('trip', trip * 10);
      requestAnimationFrame(frame);
    })(last);
    if (typeof Controle !== 'undefined') Controle.hodometro(() => odo, k => odo = k);
    if (typeof Controle !== 'undefined') Controle.ligar(VEICULO); // controle de videogame, se o controle.js estiver junto
  }

  return { build, SLOTS, ORIGEM };
})();
