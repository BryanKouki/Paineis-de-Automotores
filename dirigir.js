// Liga os painéis da linha Kouki e do Acceleracers ao controle.js: o teclado, o controle ou o volante dirigem um carro simulado e o painel
// mostra giro, velocidade, marcha, turbo, temperaturas, pressões e as luzes da ignição. A página diz qual é o carro:
// <script src="../../dirigir.js" data-carro="sedan"></script>, depois do controle.js e do som.js.
// Quem guarda o estado é o painel (o objeto E). Enquanto se dirige, antes de cada desenho este arquivo escreve nele o que a simulação
// calculou; mexer num slider com o mouse devolve o comando aos sliders, como nos outros painéis.
(() => {
  // carros inventados, com números típicos de cada tipo. Com turbo, potência e torque são os do motor sem pressão (o controle.js multiplica)
  const CHAVE = { ateLigar: ['bat', 'oleo', 'motor'], teste: [] }, D = { tracao: 'D', frente: .61, hcg: .52, freioDiant: .82, esterco: .6, chave: CHAVE }, T = { ...D, tracao: 'T', frente: .52, hcg: .48, freioDiant: .7 };
  // som sintetizado de V8 de virabrequim cruzado (ordem 1-8-4-3-6-5-7-2): as duas bancadas soam um pouco diferentes, o que faz o ronco irregular
  const V8 = { cil: [[0, 1], [90, .8], [180, .8], [270, 1], [360, .8], [450, 1], [540, 1], [630, .8]], ganhoRel: .7 };
  const jipe = typeof MOTOR !== 'undefined' && MOTOR === 'diesel' ? { cv: 131, rpmCv: 3800, kgfm: 28.5, rpmKgfm: 2200 } : { cv: 190, rpmCv: 5000, kgfm: 32, rpmKgfm: 3000 };
  const CARROS = {
    popular: { ...D, cv: 92, rpmCv: 5600, kgfm: 13, rpmKgfm: 2600, rpmMax: 6400, lenta: 900, marchas: [3.73, 1.96, 1.32, .95, .76], re: 3.31, final: 3.94, pneu: [165, 70, 13], kg: 983, cxA: .658, inercia: .14, tanque: 46, entreEixos: 2.443 },
    sedan: { ...D, cv: 146, rpmCv: 5800, kgfm: 23.2, rpmKgfm: 3000, rpmMax: 6500, lenta: 800, marchas: [3.58, 2.02, 1.35, 1.03, .81], re: 3.31, final: 3.63, pneu: [215, 50, 17], kg: 1430, cxA: .62, inercia: .18, tanque: 60, entreEixos: 2.7 },
    aspirado: { ...D, cv: 185, rpmCv: 7800, kgfm: 18.6, rpmKgfm: 5000, rpmMax: 8500, lenta: 900, marchas: [3.23, 2.1, 1.46, 1.11, .85], re: 3, final: 4.4, pneu: [195, 55, 15], kg: 1120, cxA: .62, inercia: .12, tanque: 50, entreEixos: 2.57 },
    alemao: { ...D, cv: 115, rpmCv: 5600, kgfm: 18.4, rpmKgfm: 2600, rpmMax: 6700, lenta: 800, marchas: [3.77, 2.09, 1.47, 1.1, .87, .72], re: 3.99, final: 3.45, pneu: [225, 45, 17], kg: 1400, cxA: .62, inercia: .17, tanque: 55, entreEixos: 2.63,
      turbo: { pressao: 1, inicio: 1500, cheio: 2600, assobio: .5, alivio: { vol: .35, tom: .8, dur: .7, piado: 0 } } },
    diesel: { ...T, cv: 90, rpmCv: 3500, kgfm: 23, rpmKgfm: 2000, rpmMax: 4300, lenta: 750, marchas: [4.31, 2.33, 1.44, 1, .79, .63], re: 4, final: 3.73, pneu: [265, 65, 17], kg: 2050, cxA: 1.2, inercia: .35, tanque: 80, entreEixos: 3.08, hcg: .68,
      turbo: { pressao: 1.6, inicio: 1200, cheio: 2100, assobio: .8, tom: .8, alivio: { vol: .2, tom: .7, dur: .6, piado: 0 } } },
    superesportivo: { ...T, cv: 330, rpmCv: 7400, kgfm: 36, rpmKgfm: 4800, rpmMax: 7900, lenta: 900, marchas: [3.08, 2.19, 1.63, 1.29, 1.03, .84], re: 2.8, final: 4.2, pneu: [305, 30, 20], kg: 1500, cxA: .72, inercia: .16, tanque: 78, entreEixos: 2.65, frente: .42, hcg: .42,
      turbo: { pressao: 1.2, inicio: 2500, cheio: 4000, assobio: .7 } },
    luxo: { ...T, automatico: true, cv: 460, rpmCv: 5400, kgfm: 70, rpmKgfm: 2500, rpmMax: 6400, lenta: 650, marchas: [4.17, 2.34, 1.52, 1.14, .87, .69], re: 3.4, final: 3.15, pneu: [275, 45, 21], kg: 2400, cxA: .9, inercia: .4, tanque: 95, entreEixos: 3.2, frente: .5, hcg: .6 },
    pista: { ...T, cv: 200, rpmCv: 6900, kgfm: 22, rpmKgfm: 5400, rpmMax: 7600, lenta: 950, marchas: [3.2, 2.1, 1.55, 1.2, 1, .83], re: 3, final: 3.9, pneu: [245, 40, 18], kg: 1150, cxA: .68, inercia: .12, tanque: 60, entreEixos: 2.55,
      turbo: { pressao: 1.4, inicio: 2800, cheio: 4400 } },
    copa: { ...T, cv: 510, rpmCv: 8000, kgfm: 48, rpmKgfm: 6200, rpmMax: 8500, lenta: 1100, marchas: [3.75, 2.38, 1.72, 1.34, 1.11, .96], re: 3, final: 3.3, pneu: [300, 35, 18], kg: 1260, cxA: .85, inercia: .12, tanque: 1e6, entreEixos: 2.46, frente: .4, hcg: .42 },   // sem marcador de combustível no painel: o tanque não acaba
    jipe: { ...T, ...jipe, rpmMax: typeof M !== 'undefined' ? M.corte : 6200, lenta: typeof M !== 'undefined' ? M.lenta : 800, marchas: [4.08, 2.29, 1.49, 1, .75], re: 4.1, final: 4.1, pneu: [265, 70, 16], kg: 2100, cxA: 1.4, inercia: .35, tanque: 95, entreEixos: 2.85, hcg: .72 },
    teku: { ...T, cv: 300, rpmCv: 9000, kgfm: 27, rpmKgfm: 6500, rpmMax: 9600, lenta: 900, marchas: [3.1, 2.1, 1.55, 1.22, 1, .85], re: 3, final: 4.6, pneu: [275, 35, 19], kg: 1250, cxA: .65, inercia: .12, tanque: 60, entreEixos: 2.6, hcg: .42,
      turbo: { pressao: 1.5, inicio: 3000, cheio: 5000 } },
    v8: { ...T, motor: V8, cv: 300, rpmCv: 5200, kgfm: 56, rpmKgfm: 3400, rpmMax: 6000, lenta: 700, marchas: [2.52, 1.88, 1.46, 1], re: 2.59, final: 3.55, pneu: [235, 60, 15], kg: 1700, cxA: .95, inercia: .25, tanque: 76, entreEixos: 2.84 },   // V8 de muscle car de rua, câmbio de 4 (Kouki Muscle)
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
