// Liga os painéis da linha Kouki e do Acceleracers ao controle.js: o teclado, o controle ou o volante dirigem um carro simulado e o painel
// mostra giro, velocidade, marcha, turbo, temperaturas, pressões e as luzes da ignição. A página diz qual é o carro:
// <script src="../../dirigir.js" data-carro="sedan"></script>, depois do controle.js e do som.js.
// Quem guarda o estado é o painel (o objeto E). Enquanto se dirige, antes de cada desenho este arquivo escreve nele o que a simulação
// calculou; mexer num slider com o mouse devolve o comando aos sliders, como nos outros painéis.
(() => {
  // carros inventados, com números típicos de cada tipo. Com turbo, potência e torque são os do motor sem pressão (o controle.js multiplica)
  const CHAVE = { ateLigar: ['bat', 'oleo', 'motor'], teste: [] }, D = { tracao: 'D', frente: .61, hcg: .52, freioDiant: .82, esterco: .6, chave: CHAVE }, T = { ...D, tracao: 'T', frente: .52, hcg: .48, freioDiant: .7 };
  // ---- o motor de cada carro no som sintetizado (controle.js, classe Motor): onde cada cilindro solta o escape no ciclo de 720° e com que
  // força, e o timbre (fc: brilho, alfa: quanto abre com o giro, ruido: chiado, tubo/g: ressonância do escapamento). mr = o motor no
  // Engine Simulator ao vivo. Com motor próprio, o painel não oferece o "Gravado" (a gravação do som.js é de outro motor)
  const cada = (n, passo, f) => Array.from({ length: n }, (_, i) => [i * passo, f(i)]);
  const MOT = {
    v10: { cil: cada(10, 72, i => i % 2 ? .92 : 1), fc: 950, alfa: .85, ruido: .45, tubo: 1.5, g: .3, ganhoRel: .55, mr: 'kouki_v10.mr' },          // V10 de 90°, explosões a cada 72°
    v8plano: { cil: cada(8, 90, i => i % 2 ? .9 : 1), fc: 1000, alfa: .85, ruido: .5, tubo: 1.3, g: .35, ganhoRel: .62, mr: 'kouki_superesportivo.mr' },   // virabrequim plano: alterna as bancadas, grito agudo
    v8cruz: { cil: [[0, 1], [90, .8], [180, .8], [270, 1], [360, .8], [450, 1], [540, 1], [630, .8]], fc: 380, alfa: .5, ruido: .7, tubo: 3, g: .3, ganhoRel: .7, mr: 'kouki_v8.mr' },   // 1-8-4-3-6-5-7-2: ronco irregular
    v12: { cil: cada(12, 60, i => i % 2 ? .95 : 1), fc: 700, alfa: .6, ruido: .25, b0: .35, tubo: 2, g: .2, ganhoRel: .42, mr: 'kouki_luxo.mr' },
    boxerEJ: { cil: [[0, 1], [195, .7], [360, 1.1], [525, .75]], fc: 420, alfa: .5, ruido: .9, tubo: 2.5, g: .35, mr: 'kouki_pista.mr' },        // coletores de comprimentos diferentes: o "borbulhar" do boxer Subaru
    boxerAr: { cil: [[0, 1], [180, .85], [360, .95], [540, .85]], fc: 520, alfa: .4, ruido: 1.4, b0: .45, tubo: 1.2, g: .2 },                  // boxer refrigerado a ar
    flat6: { cil: cada(6, 120, i => i % 2 ? .9 : 1), fc: 1000, alfa: .9, ruido: .5, tubo: 1.2, g: .3, ganhoRel: .8, mr: 'kouki_copa.mr' },
    diesel: { cil: cada(4, 180, () => 1), fc: 350, alfa: .4, ruido: 2.6, b0: .6, tubo: 2, g: .2, mr: 'kouki_diesel.mr' },
    vtec: { cil: cada(4, 180, () => 1), fc: 820, alfa: .9, ruido: .5, tubo: 1.2, g: .25, mr: 'kouki_aspirado.mr' },
  };
  const V8 = MOT.v8cruz;
  const jipe = typeof MOTOR !== 'undefined' && MOTOR === 'diesel' ? { cv: 131, rpmCv: 3800, kgfm: 28.5, rpmKgfm: 2200 } : { cv: 190, rpmCv: 5000, kgfm: 32, rpmKgfm: 3000 };
  // ---- os carros: baseados no carro de verdade que cada painel representa (ficha do fabricante; relações de câmbio da ficha quando
  // achadas, senão as citadas para o modelo). Com turbo, potência e torque são os do motor sem pressão: o controle.js multiplica por
  // 1 + 0,9 × pressão. abs/tc: ABS e controle de tração e estabilidade (desligável no botão TC ou na tecla T); aderencia: pneus
  const MOD = { abs: true, tc: true };
  const CARROS = {
    popular: { ...D, cv: 92, rpmCv: 5600, kgfm: 13, rpmKgfm: 2600, rpmMax: 6400, lenta: 900, marchas: [3.73, 1.96, 1.32, .95, .76], re: 3.31, final: 3.94, pneu: [165, 70, 13], kg: 983, cxA: .658, inercia: .14, tanque: 46, entreEixos: 2.443 },
    // VW Fusca 1200 "Pé-de-Boi" (1965): boxer a ar de 36 cv, câmbio de 4, motor atrás, sem servo-freio, pneus diagonais (Kouki Pé-de-Boi)
    fusca: { ...T, motor: MOT.boxerAr, cv: 36, rpmCv: 3700, kgfm: 8.5, rpmKgfm: 2000, rpmMax: 4500, lenta: 850, marchas: [3.8, 2.06, 1.32, .89], re: 3.88, final: 4.375, pneu: [155, 80, 15], kg: 760, cxA: .86, inercia: .09, tanque: 40, entreEixos: 2.4, frente: .4, hcg: .55, freioDiant: .65, aderencia: .8 },
    sedan: { ...D, ...MOD, cv: 146, rpmCv: 5800, kgfm: 23.2, rpmKgfm: 3000, rpmMax: 6500, lenta: 800, marchas: [3.58, 2.02, 1.35, 1.03, .81], re: 3.31, final: 3.63, pneu: [215, 50, 17], kg: 1430, cxA: .62, inercia: .18, tanque: 60, entreEixos: 2.7 },
    // Honda Civic Type R EK9 (B16B 1.6 VTEC, 185 cv a 8200 rpm, corte a 8400), câmbio de 5 (Kouki CS2)
    aspirado: { ...D, motor: MOT.vtec, cv: 185, rpmCv: 8200, kgfm: 16.3, rpmKgfm: 7500, rpmMax: 8400, lenta: 900, marchas: [3.23, 2.105, 1.458, 1.107, .848], re: 3, final: 4.4, pneu: [195, 55, 15], kg: 1070, cxA: .6, inercia: .1, tanque: 45, entreEixos: 2.62, aderencia: 1.05 },
    // VW Golf GTI (EA888 2.0 TSI, 230 cv e 35,7 kgfm com 1 bar), câmbio manual de 6, dianteira (Autobahn, Cup 90s, TC450)
    alemao: { ...D, ...MOD, cv: 121, rpmCv: 6000, kgfm: 18.8, rpmKgfm: 3000, rpmMax: 6500, lenta: 750, marchas: [3.769, 2.087, 1.469, 1.098, .912, .76], re: 3.6, final: 3.65, pneu: [225, 40, 18], kg: 1350, cxA: .66, inercia: .15, tanque: 50, entreEixos: 2.63,
      turbo: { pressao: 1, inicio: 1500, cheio: 2200, assobio: .35, alivio: { vol: .3, tom: .8, dur: .7, piado: 0 } } },
    // Toyota Hilux 2.8 (1GD, 177 cv e 42,8 kgfm no manual), câmbio de 6, traseira (Kouki Diesel)
    diesel: { ...T, ...MOD, motor: MOT.diesel, cv: 73, rpmCv: 3400, kgfm: 17.5, rpmKgfm: 1800, rpmMax: 4400, lenta: 750, marchas: [4.784, 2.423, 1.443, 1, .777, .643], re: 4.25, final: 3.909, pneu: [265, 65, 17], kg: 2100, cxA: 1.25, inercia: .35, tanque: 80, entreEixos: 3.085, hcg: .7,
      turbo: { pressao: 1.6, inicio: 1100, cheio: 1600, assobio: .6, tom: .8, alivio: { vol: .15, tom: .7, dur: .6, piado: 0 } } },
    // Ferrari 458 Italia (F136 4.5 V8 aspirado, 570 cv a 9000 rpm, 55,1 kgfm a 6000), dupla embreagem de 7, traseira (Kouki Berlinetta)
    superesportivo: { ...T, ...MOD, motor: MOT.v8plano, cv: 570, rpmCv: 9000, kgfm: 55.1, rpmKgfm: 6000, rpmMax: 9000, lenta: 1000, marchas: [3.08, 2.19, 1.63, 1.29, 1.03, .84, .69], re: 2.9, final: 4.44, pneu: [295, 35, 20], kg: 1485, cxA: .7, inercia: .1, tanque: 86, entreEixos: 2.65, frente: .42, hcg: .42, aderencia: 1.2 },
    // Lamborghini Huracán EVO (5.2 V10 aspirado, 640 cv a 8000 rpm, 61,2 kgfm a 6500), dupla embreagem de 7 com as relações totais do Audi R8 V10
    // (mesmo motor e câmbio; ficha técnica Audi: 13,969 … 2,343, ré 11,801), tração integral (até ~30% na frente), 43/57 (Kouki Super)
    huracan: { ...T, ...MOD, tracao: 'I', dianteira: .3, motor: MOT.v10, cv: 640, rpmCv: 8000, kgfm: 61.2, rpmKgfm: 6500, rpmMax: 8000, lenta: 1000, marchas: [13.969, 9.287, 6.746, 5.08, 4.003, 3.171, 2.343], re: 11.801, final: 1,
      pneu: [305, 30, 20], kg: 1520, cxA: .7, inercia: .11, tanque: 80, entreEixos: 2.62, frente: .43, hcg: .4, aderencia: 1.25 },
    // Rolls-Royce Cullinan (6.75 V12 biturbo, 571 cv e 86,7 kgfm a 1600 rpm), automático de 8, tração integral (Kouki Cullinan)
    luxo: { ...T, ...MOD, automatico: true, tracao: 'I', dianteira: .45, motor: MOT.v12, cv: 350, rpmCv: 5000, kgfm: 53.2, rpmKgfm: 1600, rpmMax: 6000, lenta: 600, marchas: [5, 3.2, 2.143, 1.72, 1.314, 1, .822, .64], re: 3.456, final: 3.15, pneu: [285, 40, 22], kg: 2660, cxA: 1.15, inercia: .45, tanque: 100, entreEixos: 3.295, frente: .51, hcg: .62,
      turbo: { pressao: .7, inicio: 1200, cheio: 1600, assobio: .12, tom: .9, alivio: { vol: .08, tom: .8, dur: .6, piado: 0 } } },
    // Subaru WRX STI (EJ257 2.5 boxer turbo, 300 cv e 41,5 kgfm), câmbio de 6, tração integral 41/59 (Telemetry, Fighter Jet)
    pista: { ...T, ...MOD, tracao: 'I', dianteira: .41, motor: MOT.boxerEJ, cv: 151, rpmCv: 6000, kgfm: 20.9, rpmKgfm: 4000, rpmMax: 6800, lenta: 800, marchas: [3.636, 2.375, 1.761, 1.346, .971, .756], re: 3.545, final: 3.9, pneu: [245, 35, 19], kg: 1530, cxA: .72, inercia: .15, tanque: 60, entreEixos: 2.65, frente: .59, hcg: .48, aderencia: 1.1,
      turbo: { pressao: 1.1, inicio: 2800, cheio: 3800, assobio: .5 } },
    // Porsche 911 GT3 Cup (4.0 boxer de 6 aspirado, 510 cv a 8400 rpm), sequencial de 6, slicks (Kouki Cup)
    copa: { ...T, ...MOD, motor: MOT.flat6, cv: 510, rpmCv: 8400, kgfm: 48, rpmKgfm: 6150, rpmMax: 8500, lenta: 1100, marchas: [3.15, 2.18, 1.7, 1.39, 1.17, 1], re: 3, final: 3.36, pneu: [310, 30, 18], kg: 1260, cxA: .85, inercia: .1, tanque: 1e6, entreEixos: 2.46, frente: .38, hcg: .4, aderencia: 1.45 },   // sem marcador de combustível no painel: o tanque não acaba
    jipe: { ...T, ...jipe, rpmMax: typeof M !== 'undefined' ? M.corte : 6200, lenta: typeof M !== 'undefined' ? M.lenta : 800, marchas: [4.08, 2.29, 1.49, 1, .75], re: 4.1, final: 4.1, pneu: [265, 70, 16], kg: 2100, cxA: 1.4, inercia: .35, tanque: 95, entreEixos: 2.85, hcg: .72 },
    teku: { ...T, motor: MOT.vtec, cv: 300, rpmCv: 9000, kgfm: 27, rpmKgfm: 6500, rpmMax: 9600, lenta: 900, marchas: [3.1, 2.1, 1.55, 1.22, 1, .85], re: 3, final: 4.6, pneu: [275, 35, 19], kg: 1250, cxA: .65, inercia: .12, tanque: 60, entreEixos: 2.6, hcg: .42,
      turbo: { pressao: 1.5, inicio: 3000, cheio: 5000 } },
    // Chevrolet Chevelle SS 454 (LS6 1970, uns 360 cv líquidos e 69 kgfm), Muncie de 4, traseira, pneus diagonais, sem ABS (Kouki Muscle)
    v8: { ...T, motor: V8, cv: 360, rpmCv: 5600, kgfm: 69, rpmKgfm: 3600, rpmMax: 6000, lenta: 750, marchas: [2.2, 1.64, 1.28, 1], re: 2.27, final: 3.73, pneu: [225, 70, 14], kg: 1700, cxA: 1, inercia: .25, tanque: 76, entreEixos: 2.845, frente: .56, hcg: .55, aderencia: .85 },
    muscle: { ...T, motor: V8, cv: 520, rpmCv: 8200, kgfm: 58, rpmKgfm: 5200, rpmMax: 9400, lenta: 850, marchas: [2.97, 2.07, 1.43, 1, .84, .7], re: 3.3, final: 4.1, pneu: [315, 35, 20], kg: 1550, cxA: .85, inercia: .2, tanque: 70, entreEixos: 2.75 },
  };
  const V = CARROS[document.currentScript.dataset.carro], $ = id => document.getElementById(id), ctl = $('ctl');
  if (!V || typeof Controle === 'undefined') return;   // sem o controle.js, a página funciona com os controles dela
  if (document.querySelector('[data-cambio]')) V.automatico = true;   // o painel tem o seletor P R N D (Offroad Modern)
  if (typeof SEG !== 'undefined') SEG.R ??= 'eg';      // a ré nos visores de 7 segmentos que só tinham o N

  // ---- o que o controle.js procura na página e estes painéis não têm ----
  ctl.insertAdjacentHTML('beforeend', `<style>#ctl{min-height:104px;box-sizing:border-box;align-content:center}#ctl #alivioBtn{right:10px;top:8px;bottom:auto}</style>
<label>Tempo <select id="mult"><option value="1" selected>1× (real)</option><option value="20">20×</option><option value="200">200×</option></select></label><button id="luz" hidden></button>`);
  for (const [id, min, max, val] of [['rpm', 0, 10000, 0], ['vel', 0, 320, 0], ['comb', 0, 100, 100], ['turbo', -1, 3, 0], ['tps', 0, 100, 0]])
    if (!$(id)) ctl.insertAdjacentHTML('beforeend', `<input id="${id}" type="range" min="${min}" max="${max}" step="any" value="${val}" hidden>`);
  const pinta = () => window.desenha ? window.desenha() : $('comb').dispatchEvent(new Event('input'));   // o slider de combustível sempre redesenha
  let e = {};   // o estado do painel (o Reset troca o objeto, por isso ele é relido a cada desenho)
  const L = () => e.luzes || {}, espelhos = [];
  const luz = (id, le, poe) => {
    let b = document.querySelector(`[data-luz="${id}"]`);
    if (!b) { b = document.createElement('button'); b.hidden = true; b.dataset.luz = id; ctl.append(b); b.onclick = () => b.set(!le()); }
    b.set = v => { poe(v); pinta(); }; espelhos.push([id, b, le]);
  };
  for (const [id, k] of [['setaE', 'esq'], ['setaD', 'dir'], ['freio', 'freio'], ['bat', 'bat'], ['oleo', 'oleo'], ['motor', 'motor']]) luz(id, () => !!L()[k], v => { L()[k] = v; });
  luz('alerta', () => !!(L().esq && L().dir), v => { L().esq = L().dir = v; });
  const temBaixo = !!document.querySelector('[data-luz="baixo"]');   // os outros têm um botão só: farol 0 desligado, 1 baixo, 2 alto
  luz('alto', () => temBaixo ? !!L().alto : e.farol === 2, v => { if (temBaixo) L().alto = v; else e.farol = v ? 2 : 1; });
  $('luz').onclick = () => { if (temBaixo) L().baixo = !L().baixo; else e.farol = e.farol ? 0 : 1; pinta(); };

  // ---- o carro simulado escrito no painel ----
  const S = { rpm: 0, vel: 0, odo: 0, trip: 0, agua: 50, oleo: 50 };
  let dirige = false, ultimo = 0;
  for (const id of ['rpm', 'vel']) $(id).addEventListener('input', ev => {   // evento do mouse: o slider manda; do controle.js: o carro manda
    if (ev.isTrusted) return para();
    S[id] = +ev.target.value;
    if (!dirige) { dirige = true; ultimo = performance.now(); S.odo = e.odo || 0; S.trip = e.trip || 0; e.auto = e.running = false; trava(true); }
  }, true);   // na captura: antes de o painel desenhar com o valor novo
  for (const id of ['rpm', 'vel']) $(id).addEventListener('input', () => { if ($(id).hidden) pinta(); });
  const trava = v => { for (const id of ['auto', 'corre']) if ($(id)) { $(id).disabled = v; $(id).title = v ? 'Dirigindo: mexa num slider para voltar à demonstração' : ''; } };
  const para = () => { dirige = false; trava(false); if ('speed' in e) delete e.rpm; };   // o Cup calcula o giro pela velocidade na demonstração dele
  if ($('acel')) $('acel').addEventListener('input', para, true);
  for (const id of ['zera', 'trip']) if ($(id)) $(id).addEventListener('click', () => { S.trip = 0; pinta(); });

  window.antesDeDesenhar = estado => {
    e = estado;
    if (dirige) {
      const agora = performance.now(), dt = Math.min(agora - ultimo, 250) / 1000, km = S.vel * dt / 3600 * $('mult').value; ultimo = agora;
      const gira = S.rpm > 400, m = $('marcha').textContent, p = +$('turbo').value, acel = +$('tps').value, limite = (id, v) => Math.min(+$(id).max, Math.max(+$(id).min, v));
      S.odo += km; S.trip += km;
      if (gira) { S.agua = Math.min(90, S.agua + 1.2 * dt); S.oleo = Math.min(98, S.oleo + .9 * dt); }   // esquenta em pouco mais de meio minuto
      const pressao = V.turbo ? p : gira ? -.6 + .006 * acel : 0, oleoP = gira ? Math.min(8, 1.2 + S.rpm / 1600) : 0, volts = gira ? 14.1 : 12.4;
      const barras = $('agua') && +$('agua').max <= 10;   // o CS2 mostra a temperatura em barras
      const novo = { rpm: S.rpm, vel: S.vel, speed: S.vel, odo: S.odo, trip: S.trip, marcha: isNaN(m) ? m : +m, gear: isNaN(m) ? m : +m, cambio: m, acel, throttle: acel,
        agua: barras ? Math.round((S.agua - 50) / 10) : S.agua, oleoT: barras ? Math.round((S.oleo - 50) / 12) : S.oleo, temp: (S.agua - 50) * 1.2, waterTemp: S.agua, oilTemp: S.oleo,
        oleoP, oleo: oleoP, oilPress: oleoP, volts, tps: acel, afr: gira ? 14.7 * (1 - .12 * Math.max(0, pressao)) : 0, map: gira ? 30 + .7 * acel + 100 * Math.max(0, pressao) : 101, turbo: pressao, waterPress: gira ? 1 + S.rpm / 12000 : 0, aguaP: gira ? 1 + S.rpm / 12000 : 0, combP: gira ? 3 + Math.max(0, pressao) : 0, lambda: 1 - .12 * Math.max(0, pressao), ar: gira ? 32 + 10 * Math.max(0, pressao) : 25,
        avanco: gira ? Math.round(12 + 20 * Math.min(1, S.rpm / 4000) - 8 * Math.max(0, pressao)) : 0 };   // avanço da ignição (o Fighter Jet mostra)
      for (const k in novo) if (k in e || k === 'rpm') e[k] = novo[k];
      if ('laptimeMs' in e && S.vel > 1) { e.laptimeMs += dt * 1000; if (e.laptimeMs >= 90000) { e.lap++; e.laptimeMs = 0; } }   // não há pista: a volta dura 90 s, como na demonstração do painel
      if ('boost' in e) e.boost = limite('boost', pressao);
    }
    for (const [id, b, le] of espelhos) { if (e.luzes && b.hidden) e.luzes[id] = le(); b.setAttribute('aria-pressed', le()); }
  };
  if (window.desenha) { const antes = window.desenha; window.desenha = () => { antesDeDesenhar(E); antes(); }; }
  // com câmbio automático o painel abre em P, e o Reset volta para P
  const emP = () => { if (V.automatico && typeof E !== 'undefined' && E.marcha === 'N') E.marcha = 'P'; pinta(); };
  emP(); if ($('zera')) $('zera').addEventListener('click', emP);
  // quilometragem: só nos painéis que mostram o total. O Reset não apaga a que o usuário pôs
  if (typeof E !== 'undefined' && 'odo' in E) {
    const repoe = Controle.hodometro(() => dirige ? S.odo : E.odo, k => { S.odo = E.odo = k; pinta(); }, typeof rOdo !== 'undefined' ? 99999 : 999999);
    if ($('zera')) $('zera').addEventListener('click', repoe);
  }
  Controle.ligar(V);
})();
