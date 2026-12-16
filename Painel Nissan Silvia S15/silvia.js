// Nissan Silvia S15 (o mesmo painel no Spec S e no Spec R): painel desenhado das medidas das fotos (referência 04, quase de frente, nivelada 0,98°; cruzada com a 02).
// Unidades = pixels da foto 04, origem no centro do conta-giros. Ângulos em graus a partir do topo, sentido horário.
// Escalas: ângulo de cada traço medido na foto desenrolada em polar e suavizado (resíduo < 0,5°); o conta-giros e o velocímetro
// não são lineares no começo (0–3 mil rpm e 0–20 km/h mais apertados), como no original.
const Silvia = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const rad = a => a * Math.PI / 180;
  const pt = (cx, cy, r, a) => [cx + r * Math.sin(rad(a)), cy - r * Math.cos(rad(a))];
  const f = n => +n.toFixed(2);
  const tab = (t, passo, v) => { const i = Math.max(0, Math.min(t.length - 1.001, v / passo)), k = Math.floor(i); return t[k] + (t[k + 1] - t[k]) * (i - k); };

  // escalas medidas (ver tracos.py): rpm a cada 500, km/h a cada 10
  const RPM = [-119.8, -110.7, -99.9, -88.4, -76.9, -64.6, -52.43, -37.42, -22.81, -8.52, 5.52, 19.42, 33.26, 47.11, 61.08, 75.24, 89.68, 104.49, 119.75];
  const VEL = [-114.4, -107.8, -94.01, -81.42, -68.59, -55.55, -42.36, -29.05, -15.65, -2.21, 11.24, 24.66, 38.0, 51.23, 64.32, 77.21, 89.88, 102.29, 114.39];
  const aRpm = v => tab(RPM, 500, v), aVel = v => tab(VEL, 10, v);
  // combustível (% → ângulo no eixo dele) e temperatura (°C), pelos traços medidos
  const aComb = p => tab([128.1, 114.0, 89.8, 66.2, 47.6], 25, p);
  const aTemp = c => 230.6 + (Math.max(50, Math.min(130, c)) - 50) / 80 * (306.1 - 230.6);

  const T = { x: 0, y: 0, R: 88.5 }, V = { x: -189.8, y: 21.95, R: 78.3 }, D = { x: 189.8, y: 21.95, R: 78.3 };
  const PC = { x: D.x - 59.35, y: D.y - 19.45, r: 45.2 }, PT = { x: D.x + 59.35, y: D.y + 19.45, r: 46 };

  let svg, defs;
  const el = (pai, tag, at = {}, txt) => {
    const e = document.createElementNS(NS, tag);
    for (const k in at) e.setAttribute(k, at[k]);
    if (txt != null) e.textContent = txt;
    pai.appendChild(e); return e;
  };
  const traco = (g, c, a, r0, r1, w, cor = '#151517') => {
    const [x0, y0] = pt(c.x, c.y, r0, a), [x1, y1] = pt(c.x, c.y, r1, a);
    // os pretos são impressos na face e acendem laranja com a iluminação (classe "impresso")
    return el(g, 'line', { x1: f(x0), y1: f(y0), x2: f(x1), y2: f(y1), stroke: cor, 'stroke-width': w, class: cor === '#151517' ? 'impresso' : '' });
  };
  const arco = (cx, cy, r, a0, a1) => {
    const [x0, y0] = pt(cx, cy, r, a0), [x1, y1] = pt(cx, cy, r, a1);
    return `M${f(x0)},${f(y0)}A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${f(x1)},${f(y1)}`;
  };
  const faixa = (c, r0, r1, a0, a1) => {
    const [ax, ay] = pt(c.x, c.y, r1, a0), [bx, by] = pt(c.x, c.y, r1, a1), [cx2, cy2] = pt(c.x, c.y, r0, a1), [dx, dy] = pt(c.x, c.y, r0, a0);
    return `M${f(ax)},${f(ay)}A${r1},${r1} 0 0 1 ${f(bx)},${f(by)}L${f(cx2)},${f(cy2)}A${r0},${r0} 0 0 0 ${f(dx)},${f(dy)}Z`;
  };
  // números: Bahnschrift negrito inclinado (o do painel é um grotesco quadrado itálico)
  const num = (g, x, y, s, t, extra = {}) => el(g, 'text', Object.assign({ x: f(x), y: f(y), class: 'num', 'font-size': s }, extra), t);
  // algarismos das escalas: os da fonte do painel (Midsole Condensed Bold Oblique), traçados em contornos (silvia-algarismos.js);
  // já vêm inclinados. numero: string centrada em (x, y), com altura h (a dos algarismos medida na foto)
  const ESPACO = 1.6;
  const numero = (g, x, y, h, t) => {
    const cs = [...String(t)], larg = cs.reduce((w, c) => w + ALGARISMOS[c][0], 0) + ESPACO * (cs.length - 1), k = h / 16;
    const p = el(g, 'g', { transform: `translate(${f(x)},${f(y)}) scale(${f(k)})`, class: 'alg' });
    let x0 = -larg / 2;
    for (const c of cs) { const [w, d] = ALGARISMOS[c]; el(p, 'path', { d, 'fill-rule': 'evenodd', transform: `translate(${f(x0)},0)` }); x0 += w + ESPACO; }
    return p;
  };
  // tamanho de cada símbolo, medido num svg fora da tela (o painel pode estar dentro de <defs>, onde getBBox não mede)
  const medidas = {};
  const medida = nome => {
    if (medidas[nome]) return medidas[nome];
    const m = document.createElementNS(NS, 'svg'); m.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden');
    document.body.appendChild(m); const p = el(m, 'path', { d: SIMBOLOS[nome] });
    const b = p.getBBox(); m.remove(); return (medidas[nome] = { x: b.x, y: b.y, width: b.width, height: b.height });
  };
  const simbolo = (g, nome, x, y, alt, cor) => {
    const p = el(g, 'path', { d: SIMBOLOS[nome], fill: cor, 'fill-rule': 'evenodd' });
    const b = medida(nome), k = alt / Math.max(b.height, b.width * .8);
    p.setAttribute('transform', `translate(${f(x)},${f(y)}) scale(${f(k)}) translate(${f(-(b.x + b.width / 2))},${f(-(b.y + b.height / 2))})`);
    return p;
  };

  // as peças (faces, aros, casulos, visores, placa, carcaça) aparecem na imagem renderizada pelo "Silvia S15/scripts/material.py";
  // as formas daqui com a classe "gab" são só o gabarito dela: posição e contorno, sem pintura
  const gab = (g, tag, classe, at) => el(g, tag, { ...at, class: 'gab ' + classe });

  // carcaça: lente e corpo pretos, placa prateada com os bolsões escuros dos lados (medidas da foto 04 nivelada, lado esquerdo espelhado)
  function carcaca(g) {
    const esp = pts => pts.concat(pts.slice().reverse().map(([x, y]) => [-x, y]));
    // abas de fixação: a de cima com o furo; as de baixo, um suporte preto com a chapa de metal na frente; e os três engates
    gab(g, 'path', 'abaP', { d: 'M-30,-148V-176Q-30,-180 -26,-180H-22V-197Q-22,-203 -16,-203H16Q22,-203 22,-197V-180H26Q30,-180 30,-176V-148Z' });
    gab(g, 'circle', 'furoA', { cx: 0, cy: -184, r: 6.5 });
    for (const s of [-1, 1]) {
      gab(g, 'path', 'abaP', { d: `M${s * 318},130L${s * 311},164H${s * 279}L${s * 272},130Z` });
      gab(g, 'path', 'abaM', { d: `M${s * 306},148H${s * 284}L${s * 274},176Q${s * 273},180 ${s * 277},180H${s * 312}Q${s * 316},180 ${s * 315},176Z` });
      gab(g, 'circle', 'furoA', { cx: s * 295, cy: 164, r: 5.5 });
      gab(g, 'path', 'abaP', { d: `M${s * 52},104V122H${s * 58}V117H${s * 70}V122H${s * 76}V104Z` });
    }
    gab(g, 'path', 'abaP', { d: 'M-21,104V116Q-21,118 -19,118H19Q21,118 21,116V104Z' });
    const capa = esp([[-334, 134], [-341, 96], [-343.5, 58], [-340, 10], [-327, -40], [-293, -79], [-221, -119], [-110, -147.5], [-38, -156]]);
    gab(g, 'path', 'corpo', { d: suave(capa) + 'Q333,138 329,138H212Q206,138 200,135L166,116Q158,111 149,111H-149Q-158,111 -166,116L-200,135Q-206,138 -212,138H-329Q-333,138 -334,134Z' });
    // placa: borda de cima num arco só (passa em cima dos casulos), lados descendo rente aos aros; embaixo, o degrau
    const R = 581.3, cy = 470.5, ey = f(cy - Math.sqrt(R * R - 226.4 * 226.4));
    gab(g, 'path', 'placaS', { d: `M-306,112V66C-306,44 -300,12 -289,-9.4C-282,-22 -275,-32 -266,-40.5C-254,-51 -241,-58.7 -226.4,${ey}A${R},${R} 0 0 1 226.4,${ey}C241,-58.7 254,-51 266,-40.5C275,-32 282,-22 289,-9.4C300,12 306,44 306,66V112Q306,123 295,123H206Q199.5,123 193,120.3L155,104.4Q147,101 138,101H-138Q-147,101 -155,104.4L-193,120.3Q-199.5,123 -206,123H-295Q-306,123 -306,112Z` });
    // bolsões escuros embaixo dos lados: o lado de dentro é uma curva que acompanha o aro do velocímetro e fecha num canto redondo
    // embaixo; em volta, o friso claro da placa (pontos em pixels da foto 04)
    const daFoto = ([x, y]) => [f((x - 366.4) + (y - 218.8) * .0171), f((y - 218.8) - (x - 366.4) * .0171)];
    // formato do desenho dele (referência 14), encaixado na caixa do bolsão medida na foto 04
    const bolso = [[103.53,300.15],[104.11,300.8],[104.75,301.48],[105.45,302.22],[106.21,303.02],[107.07,303.89],[107.79,304.81],[109.15,305.94],[110.2,307.1],[112.09,308.62],[113.27,310.05],[115.47,312.02],[119.11,314.8],[124.22,318.61],[126.33,321.34],[126.6,323.31],[126.26,325.0],[125.54,326.5],[124.44,327.76],[122.99,328.73],[121.15,329.35],[118.88,329.5],[116.55,329.46],[114.41,329.43],[112.39,329.38],[110.52,329.35],[108.75,329.32],[106.96,329.14],[105.49,329.27],[103.99,329.25],[102.54,329.21],[101.15,329.18],[99.83,329.18],[98.55,329.16],[97.3,329.12],[96.09,329.09],[94.92,329.09],[93.78,329.08],[92.66,329.06],[91.55,329.01],[90.47,329.0],[89.4,329.0],[88.35,329.0],[87.3,328.99],[86.26,328.93],[85.22,328.91],[84.18,328.91],[83.14,328.91],[82.1,328.89],[81.05,328.84],[80.01,328.76],[78.98,328.6],[77.94,328.41],[76.93,328.14],[75.95,327.8],[74.97,327.44],[74.0,327.05],[73.06,326.6],[72.16,326.1],[71.27,325.56],[70.43,324.97],[69.6,324.37],[68.82,323.71],[68.07,323.03],[67.34,322.32],[66.66,321.57],[66.03,320.8],[65.41,320.03],[64.83,319.22],[64.29,318.4],[63.81,317.55],[63.36,316.7],[62.95,315.82],[62.6,314.93],[62.31,314.02],[62.03,313.12],[61.81,312.21],[61.62,311.3],[61.48,310.39],[61.39,309.48],[61.33,308.58],[61.3,307.68],[61.3,306.8],[61.33,305.92],[61.34,305.07],[61.34,304.23],[61.34,303.4],[61.34,302.58],[61.35,301.77],[61.35,300.96],[61.34,300.15],[61.35,299.34],[61.35,298.53],[61.37,297.72],[61.39,296.91],[61.38,296.08],[61.4,295.25],[61.43,294.4],[61.43,293.54],[61.45,292.67],[61.5,291.78],[61.54,290.88],[61.54,289.93],[61.6,288.99],[61.62,287.99],[61.67,286.97],[61.73,285.93],[61.79,284.84],[61.85,283.7],[61.93,282.52],[62.03,281.3],[62.11,279.99],[62.22,278.62],[62.33,277.18],[62.46,275.66],[62.62,274.04],[62.78,272.32],[62.99,270.5],[63.22,268.53],[63.48,266.42],[63.79,264.16],[64.13,261.69],[64.64,259.24],[65.58,257.39],[66.87,256.15],[68.42,255.43],[70.14,255.2],[71.92,255.23],[73.66,255.27],[75.38,255.31],[77.07,255.37],[78.75,255.57],[80.45,256.31],[82.21,258.83],[83.87,264.03],[85.21,268.63],[86.25,271.14],[87.13,273.48],[87.9,275.33],[88.58,276.9],[89.19,278.29],[89.75,279.45],[90.26,280.51],[90.75,281.43],[91.19,282.31],[91.63,283.07],[92.03,283.81],[92.41,284.51],[92.76,285.15],[93.11,285.77],[93.46,286.32],[93.76,286.9],[94.09,287.4],[94.4,287.9],[94.7,288.38],[95.0,288.85],[95.3,289.3],[95.6,289.74],[95.88,290.18],[96.15,290.61],[96.44,291.03],[96.73,291.44],[97.0,291.86],[97.29,292.26],[97.59,292.66],[97.88,293.06],[98.18,293.47],[98.48,293.88],[98.79,294.3],[99.1,294.72],[99.43,295.14],[99.75,295.58],[100.08,296.02],[100.46,296.47],[100.83,296.94],[101.24,297.41],[101.65,297.92],[102.09,298.43],[102.54,298.98],[103.0,299.55]].map(daFoto);
    for (const s of [1, -1]) {
      const d = 'M' + bolso.map(([x, y]) => `${f(x * s)},${y}`).join('L') + 'Z';
      gab(g, 'path', 'bolso', { d });
    }
  }
  // caminho suave por pontos (Catmull-Rom em Bézier)
  function suave(p) {
    let d = `M${p[0][0]},${p[0][1]}`;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += `C${f(b[0] + (c[0] - a[0]) / 6)},${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)},${f(c[1] - (e[1] - b[1]) / 6)} ${c[0]},${c[1]}`;
    }
    return d;
  }

  const aro = (g, c) => gab(g, 'circle', 'face', { cx: c.x, cy: c.y, r: c.R });
  const parafuso = (g, x, y) => gab(g, 'circle', 'paraf', { cx: f(x), cy: f(y), r: 4 });   // os parafusos da face (foto 04)
  const pino = (g, x, y) => gab(g, 'circle', 'pino', { cx: f(x), cy: f(y), r: 2.9 });      // os batentes pretos dos ponteiros
  const lcd = (g, x, y, w, h, id) => {
    el(g, 'rect', { x: f(x - w / 2), y: f(y - h / 2), width: w, height: h, rx: 2, class: 'lcd' });
    return el(g, 'g', { id, class: 'segs' });
  };

  function contaGiros(g) {
    aro(g, T);
    // faixa vermelha de 7.200 a 8.900 rpm, rente ao aro; o traço do 8 corta a faixa com um fio branco de cada lado
    el(g, 'path', { d: faixa(T, T.R * .936, T.R, 67.1, 117.5), fill: '#d8392b' });
    for (let q = 0; q <= 36; q++) {
      const v = q * 250, a = aRpm(v);
      if (v > 7000 && v < 9000 && v !== 8000) continue;
      if (v % 1000 === 0) {
        // os traços terminam na borda da face, sem entrar no anel escuro; o fio branco do 8 só dentro da faixa
        if (v >= 8000) { if (v === 8000) traco(g, T, a, T.R * .936, T.R, 6.2, '#e9e9e6'); traco(g, T, a, T.R * .846, T.R, 3, '#d8392b'); }
        else traco(g, T, a, T.R * .835, T.R, 3);
      } else traco(g, T, a, T.R * (v % 500 === 0 ? .88 : .925), T.R, v % 500 === 0 ? 2.2 : 1.6);
    }
    // números: posição de cada um medida na foto (ângulo, raio relativo); conferidos sobrepondo o desenho na foto 04
    [[-119.2, .745], [-98.1, .767], [-75.4, .749], [-50.1, .763], [-21.9, .755], [6.5, .725], [34.1, .716], [61.2, .731], [89.6, .727], [118.1, .724]]
      .forEach(([a, r], i) => numero(g, ...pt(0, 0, r * T.R, a), 13, i));
    num(g, 0, -30.8, 10, 'x1000r/min', { textLength: 54.6, lengthAdjust: 'spacingAndGlyphs' });
    lcd(g, 0, 57.9, 50, 17.8, 'lcdHora');
    // botão do relógio, visto de frente: a bolinha na base da haste (na foto a haste aparece de lado e engana), com o M em cima à
    // esquerda e o H embaixo à esquerda, e PUSH RESET em cima
    el(g, 'text', { x: 54.4, y: 44.2, class: 'miudo' }, 'PUSH'); el(g, 'text', { x: 55.9, y: 49.5, class: 'miudo' }, 'RESET');
    el(g, 'text', { x: 42.7, y: 52.7, class: 'miudo' }, 'M'); el(g, 'text', { x: 42.7, y: 68.7, class: 'miudo' }, 'H');
    gab(g, 'circle', 'botao', { cx: 50.2, cy: 61.2, r: 4.2, id: 'botaoHora' });
    for (const s of [-1, 1]) parafuso(g, 27.5 * s, -2);
    const [px, py] = pt(0, 0, 49.7, -122.8); pino(g, px, py);
  }

  function velocimetro(g) {
    aro(g, V);
    for (let v = 0; v <= 180; v += 10) traco(g, V, aVel(v), V.R * (v % 20 ? .92 : .88), V.R, v % 20 ? 1.8 : 3);
    // números em pé, centro de cada um medido na foto 04. O 0: na foto ele encosta no pino e a medida saía puxada para o pino;
    // a posição dele vem da foto 11, pela distância até o 20 e até o pino (o pino fica à direita do 0, um pouco abaixo, sem tocar)
    [[0, -53.2, 21.2 + 53.2 * .0171], [20, -56.7, 2.7], [40, -54.1, -20.9], [60, -41.3, -42.8], [80, -17.4, -58.9], [100, 12.9, -60.1], [120, 36.7, -44.6], [140, 46.9, -23.3], [160, 53.7, -.4], [180, 48.3, 22.7]]
      .forEach(([t, x, y]) => numero(g, V.x + x, V.y + y - x * .0171, 10.6, t));
    num(g, V.x + 1.6, V.y - 26.5, 10, 'km/h', { textLength: 23, lengthAdjust: 'spacingAndGlyphs' });
    lcd(g, V.x, V.y + 49, 82.5, 16.4, 'lcdOdo');
    for (const s of [-1, 1]) parafuso(g, V.x + 27.5 * s, V.y - 2);
    const [px, py] = pt(V.x, V.y, 50, -117.7); pino(g, px, py);
  }

  function direita(g) {
    aro(g, D);
    // combustível: eixo à esquerda, escala à direita (F em cima)
    el(g, 'path', { d: arco(PC.x, PC.y, PC.r, 47, 130.3), fill: 'none', stroke: '#151517', 'stroke-width': 1, class: 'impresso' });
    [[47.6, .75], [66.2, .79], [89.8, .79], [114.0, .79], [128.1, .75]].forEach(([a, r]) => traco(g, PC, a, PC.r * r, PC.r * .945, 2.2));
    num(g, ...pt(PC.x, PC.y, 38.2, 34.8), 11.5, 'F'); num(g, ...pt(PC.x, PC.y, 38, 145), 11.5, 'E');
    simbolo(g, 'bomba', PC.x + .7, PC.y + 21.5, 13, '#151517').classList.add('impressoF');
    parafuso(g, ...pt(PC.x, PC.y, 28, 25.3));
    // temperatura: eixo à direita, escala à esquerda (H em cima, dois traços)
    el(g, 'path', { d: arco(PT.x, PT.y, PT.r, 229.6, 306.6), fill: 'none', stroke: '#151517', 'stroke-width': 1, class: 'impresso' });
    [[230.6, .77], [295.8, .83], [306.1, .79]].forEach(([a, r]) => traco(g, PT, a, PT.r * r, PT.r * .955, 2.2));
    num(g, ...pt(PT.x, PT.y, 38, 321.6), 11.5, 'H'); num(g, ...pt(PT.x, PT.y, 41, 213.2), 11.5, 'C');
    simbolo(g, 'temp', PT.x - 2.3, PT.y - 21, 13, '#151517').classList.add('impressoF');
    parafuso(g, ...pt(PT.x, PT.y, 28.4, 208.3)); pino(g, 238.5, 56.5);
    // luzes no círculo em volta do centro
    [['abs', 38.1, LARANJA], ['freio', 64.7, VERMELHO], ['bat', 166.4, VERMELHO], ['oleo', 193.1, LARANJA], ['motor', 220, AMARELO], ['bomba', 246.7, LARANJA]]
      .forEach(([n, a, cor]) => luz(g, 'l_' + (n === 'bomba' ? 'reserva' : n), ...pt(D.x, D.y, 61.9, a), 9, n, cor, false));
  }

  // luz, como no carro aceso (foto 11): apagada, a lente escura com o símbolo quase sumido; acesa, a lente INTEIRA acende, quase
  // branca no meio e na cor na borda, com um halo, e o símbolo fica escuro por cima. Cores: [meio, borda, símbolo]
  const VERMELHO = ['#ffe9d6', '#ff3a22', '#8a1206'], LARANJA = ['#ffd27a', '#ff7a1c', '#9a2a06'], AMARELO = ['#fff6b8', '#f2c22a', '#6e5208'],
    VERDE = ['#e6ffd8', '#3fd04a', '#14501a'], AZUL = ['#dfe8ff', '#3a6cff', '#0e2370'], AMBAR = ['#ffe680', '#ffaa1a', '#c0200a']; // o AIR BAG: amarelo com as letras vermelhas
  let nLuz = 0;
  function luz(g, id, x, y, r, nome, [meio, borda, simb], casulo) {
    const l = el(g, 'g', { id, class: 'luz' }), gr = 'gl' + nLuz++;
    el(l, 'radialGradient', { id: gr }).innerHTML = `<stop offset=".15" stop-color="${meio}"/><stop offset=".7" stop-color="${borda}"/><stop offset="1" stop-color="${borda}" stop-opacity=".85"/>`;
    gab(l, 'circle', casulo ? 'casulo' : 'lente', { cx: f(x), cy: f(y), r });
    el(l, 'circle', { cx: f(x), cy: f(y), r, fill: `url(#${gr})`, class: 'acesa', style: `filter:drop-shadow(0 0 ${f(r * .5)}px ${borda})` });
    const s = el(l, 'g', { class: 'simb', style: `--simb:${simb}` });
    if (nome === 'airbag') {
      el(s, 'text', { x: f(x), y: f(y - 2.2), class: 'ab' }, 'AIR'); el(s, 'text', { x: f(x), y: f(y + 4.2), class: 'ab' }, 'BAG');
    } else simbolo(s, nome, x, y, r * 1.15, 'currentColor');
    return l;
  }

  // ponteiro: lâmina vermelha afinando até a borda, capa preta com o contrapeso do lado oposto
  function ponteiro(g, id, c, comp, base, ponta, capa, cauda) {
    const p = el(g, 'g', { id, class: 'ponteiro' });
    const gp = el(p, 'g', { class: 'gira' });
    if (cauda) el(gp, 'rect', { x: -3.1, y: 0, width: 6.2, height: cauda, rx: 1.2, class: 'cauda' });
    el(gp, 'path', { d: `M${-base / 2},0L${-ponta / 2},${-comp}L${ponta / 2},${-comp}L${base / 2},0Z`, class: 'lamina' });
    el(gp, 'path', { d: `M${-base / 2},0L${-ponta / 2},${-comp}H0V0Z`, class: 'lamina fe' }); el(gp, 'path', { d: `M${base / 2},0L${ponta / 2},${-comp}H0V0Z`, class: 'lamina fd' });
    el(p, 'image', { href: 'cubo.webp', x: -capa * 1.1, y: -capa * 1.1, width: capa * 2.2, height: capa * 2.2, class: 'cubo' });
    p.setAttribute('transform', `translate(${c.x},${c.y})`);
    return gp;
  }

  // op.carcaca = false: só os mostradores e os casulos, para as telas (Dashboard)
  function build(alvo, op = {}) {
    svg = alvo;
    const v = svg.viewBox.baseVal;
    el(svg, 'image', { href: op.carcaca === false ? 'fundo_dashboard.webp' : 'fundo.webp', x: v.x, y: v.y, width: v.width, height: v.height, class: 'fundo' });
    if (op.carcaca !== false) carcaca(el(svg, 'g', { id: 'carcaca' }));
    const cas = el(svg, 'g', { id: 'casulos' });
    [['l_porta', -132.7, -72.6, 'porta', VERMELHO], ['l_setaE', -88.8, -80.8, 'esq', VERDE], ['l_cinto', -109.3, -51.8, 'cinto', VERMELHO],
     ['l_setaD', 88.8, -80.8, 'dir', VERDE], ['l_alto', 132.7, -72.6, 'alto', AZUL], ['l_airbag', 109.3, -51.8, 'airbag', AMBAR]]
      .forEach(([id, x, y, n, cor]) => luz(cas, id, x, y, 9, n, cor, true));
    velocimetro(el(svg, 'g', { id: 'gVel' })); contaGiros(el(svg, 'g', { id: 'gRpm' })); direita(el(svg, 'g', { id: 'gDir' }));
    // botão do parcial, entre o velocímetro e o conta-giros (visto de frente)
    gab(svg, 'circle', 'botao', { cx: -103.9, cy: 70.5, r: 4.6, id: 'botaoTrip' });
    const pg = el(svg, 'g', { id: 'ponteiros' });
    const nV = ponteiro(pg, 'nVel', V, V.R * .975, 4.4, 1.6, 10.8, 22.5);
    const nR = ponteiro(pg, 'nRpm', T, T.R * .975, 4.4, 1.6, 10.8, 22.5);
    const nC = ponteiro(pg, 'nComb', PC, 41.2, 3.4, 1.4, 11, 0);
    const nT = ponteiro(pg, 'nTemp', PT, 41.2, 3.4, 1.4, 11, 0);
    // ponteiros parados como na foto: um pouco antes do zero, no pino
    const gira = (n, a) => { const l = Math.sin(rad(a + 25)) * 50; n.setAttribute('transform', `rotate(${f(a)})`); n.style.setProperty('--fe', f(50 + l) + '%'); n.style.setProperty('--fd', f(50 - l) + '%'); };
    return {
      set(e) {
        gira(nR, e.rpm != null ? Math.max(aRpm(e.rpm), -120.5) : -120.5);
        gira(nV, e.vel != null ? Math.max(aVel(e.vel), -114.9) : -114.9);
        gira(nC, aComb(e.comb ?? 0)); gira(nT, aTemp(e.temp ?? 50));
        for (const [k, on] of Object.entries(e.luzes || {})) document.getElementById('l_' + k)?.classList.toggle('on', !!on);
        svg.classList.toggle('noite', !!e.noite); svg.classList.toggle('ligado', !!e.ligado);
        if (e.odo != null) document.getElementById('lcdOdo').innerHTML = visor(e.odo, e.trip, e.modo || 'ODO');
        if (e.hora != null) document.getElementById('lcdHora').innerHTML = relogio(e.hora);
      },
    };
  }

  // visores de cristal líquido: algarismos de 7 segmentos (o mesmo desenho do visor do Astra/Elite)
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' };
  function segs(str, xr, y, h) {
    const w = h * .56, t = h * .14, hh = (h - 3 * t) / 2, g = h * .012, sk = h * .1;
    const box = (x0, y0, w0, h0) => { const s = yy => sk * (1 - (yy - y) / h); // inclinação leve, como os do painel
      return `M${f(x0 + s(y0))},${f(y0)}h${f(w0)}L${f(x0 + w0 + s(y0 + h0))},${f(y0 + h0)}h${f(-w0)}z`; };
    let x = xr, d = '';
    for (const ch of [...str].reverse()) {
      if (ch === '.') { d += box(x - t, y + h - t, t, t); x -= t * 2; continue; }
      if (ch === ':') { d += box(x - t * 1.6, y + h * .25, t, t) + box(x - t * 1.6, y + h * .65, t, t); x -= t * 3; continue; }
      if (ch === ' ') { x -= w + h * .2; continue; }
      const x0 = x - w, s = {
        a: box(x0 + t + g, y, w - 2 * t - 2 * g, t), g: box(x0 + t + g, y + t + hh, w - 2 * t - 2 * g, t), d: box(x0 + t + g, y + h - t, w - 2 * t - 2 * g, t),
        f: box(x0, y + t + g, t, hh - 2 * g), b: box(x - t, y + t + g, t, hh - 2 * g), e: box(x0, y + 2 * t + hh + g, t, hh - 2 * g), c: box(x - t, y + 2 * t + hh + g, t, hh - 2 * g),
      };
      for (const k of SEG[ch] || '') d += s[k];
      x -= w + h * .2;
    }
    return `<path d="${d}"/>`;
  }
  function visor(odo, trip, modo) {
    const x = V.x, y = V.y + 49;
    const v = modo === 'ODO' ? String(Math.floor(odo)).padStart(6, ' ') : (Math.floor((trip || 0) * 10) / 10).toFixed(1).padStart(6, ' ');
    return `<text x="${f(x - 36)}" y="${f(y + 2.4)}" class="lcdTxt">${modo === 'ODO' ? 'ODO' : 'TRIP'}</text>` + segs(v, x + 27, y - 5.4, 10.8) +
      `<text x="${f(x + 31)}" y="${f(y + 4.6)}" class="lcdTxt km">km</text>`;
  }
  function relogio(h) {
    const hh = Math.floor(h / 60) % 12 || 12, mm = String(Math.floor(h) % 60).padStart(2, '0');
    return segs(`${hh}:${mm}`.padStart(5, ' '), 18, 57.9 - 6.6, 13.2);
  }

  return { build, aRpm, aVel };
})();
