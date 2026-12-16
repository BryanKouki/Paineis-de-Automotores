// Silvia S15 (Spec S e Spec R): controles e simulação do painel desenhado pelo silvia.js. Os sliders são a "verdade" do painel: dirigindo,
// o controle.js escreve neles e este arquivo gira os ponteiros, acende as luzes, conta o total e o parcial e mostra a hora no visor
// do conta-giros. O botão entre o velocímetro e o conta-giros troca o visor entre total e parcial (segurar zera o parcial).
(() => {
  const $ = id => document.getElementById(id);
  const TANQUE = 65;

  // Spec S (SR20DE aspirado, câmbio de 5 marchas, tração traseira): potência, torque, peso, entre-eixos, pneus e
  // tanque da ficha técnica; as relações do câmbio e do diferencial são as que se costuma citar para o Spec S, não conferidas em manual.
  // Na ignição: bateria, óleo e injeção até o motor pegar; ABS e airbag fazem o teste
  const VEICULO = { cv: 165, rpmCv: 6400, kgfm: 19.6, rpmKgfm: 4800, rpmMax: 7400, lenta: 750, marchas: [3.321, 1.902, 1.308, 1.0, .759], re: 3.382, final: 4.083,
    pneu: [195, 55, 15], kg: 1240, cxA: .58, inercia: .15, tanque: TANQUE,
    entreEixos: 2.525, frente: .55, hcg: .48, tracao: 'T', freioDiant: .7, esterco: .6,
    chave: { ateLigar: ['bat', 'oleo', 'motor'], teste: ['abs', 'airbag'] } };
  // Spec R (SR20DET, 250 cv e 28 kgfm, câmbio de 6 marchas): o controle.js multiplica o torque pelo turbo, então aqui vão a potência e
  // o torque do motor sem pressão, que com os 0,8 bar de fábrica chegam aos números da ficha. O turbo de fábrica (T28) enche a partir
  // de 2.800 rpm e está cheio a 4.000; assobia baixo, e a válvula de alívio recircula o ar: quase não se ouve, sem o piado das de
  // competição. Sem regulagem nem limite de pressão (isso é o GT Spec). Relações do câmbio de 6 marchas e do diferencial: as que se
  // costuma citar, não conferidas em manual
  if (SILVIA_R) Object.assign(VEICULO, { cv: 146, kgfm: 16.3, rpmMax: 7500, marchas: [3.626, 2.2, 1.541, 1.213, 1.0, .767], re: 3.437, final: 4.111,
    pneu: [215, 45, 17], kg: 1250, turbo: { pressao: .8, inicio: 2800, cheio: 4000, assobio: .55, tom: .85, alivio: { vol: .35, tom: .8, dur: .7, piado: 0 } } });

  const LUZES = { alto: 'Farol alto', setaE: 'Seta esquerda', setaD: 'Seta direita', alerta: 'Pisca-alerta', porta: 'Porta aberta', cinto: 'Cinto',
    freio: 'Freio de mão', bat: 'Bateria', oleo: 'Óleo', motor: 'Injeção', abs: 'ABS', airbag: 'Airbag' };
  $('ctl').innerHTML = `<div>
    <label>RPM <input id="rpm" type="range" min="0" max="9000" step="50" value="0"><output id="rpmO"></output></label>
    <label>Velocidade <input id="vel" type="range" min="0" max="240" step="1" value="0"><output id="velO"></output></label>
    <label>Combustível <input id="comb" type="range" min="0" max="${TANQUE}" value="0"><output id="combO"></output></label>
    <label>Temperatura <input id="temp" type="range" min="50" max="130" value="50"><output id="tempO"></output></label>
    <label>Tempo <select id="mult"><option value="1" selected>1× (real)</option><option value="20">20×</option><option value="200">200×</option></select></label>
    <label>Versão <select id="versao"><option value="S">Spec S (aspirado)</option><option value="R">Spec R (turbo)</option></select></label>
    <button id="reset">Zerar parcial</button>
  </div>
  <div id="luzes"><button id="luz" aria-pressed="false">💡 Iluminação</button><button id="todas">Todas as luzes</button></div>`;
  // trocar a versão troca o carro e o som: recarrega a página (o controle.js liga o veículo uma vez só)
  $('versao').value = SILVIA_R ? 'R' : 'S';
  $('versao').onchange = () => { try { localStorage['silvia:versao'] = $('versao').value; } catch (e) { }
    const q = new URLSearchParams(location.search); q.set('versao', $('versao').value); location.search = q; };
  // as setas piscam
  document.head.insertAdjacentHTML('beforeend', '<style>.luz.on.pisca .acesa{animation:piscaSeta .7s steps(1) infinite}@keyframes piscaSeta{50%{opacity:0}}</style>');

  const painel = Silvia.build($('p'), { carcaca: !document.body.dataset.tela });
  const estado = { luzes: {}, noite: false, ligado: true, modo: 'ODO' };
  const lightBtns = Object.entries(LUZES).map(([id, rotulo]) => {
    const alvos = id === 'alerta' ? ['setaE', 'setaD'] : [id];
    if (id.startsWith('seta') || id === 'alerta') alvos.forEach(a => $('l_' + a).classList.add('pisca'));
    const b = document.createElement('button'); b.textContent = rotulo; b.dataset.luz = id; b.setAttribute('aria-pressed', false);
    b.set = on => { alvos.forEach(a => { estado.luzes[a] = on; }); b.setAttribute('aria-pressed', on); desenha(); };
    b.onclick = () => b.set(!estado.luzes[alvos[0]]);
    $('todas').before(b); return b;
  });
  $('todas').onclick = () => { const on = lightBtns.some(b => b.getAttribute('aria-pressed') === 'false'); lightBtns.forEach(b => b.set(on)); };
  $('luz').onclick = () => { estado.noite = !estado.noite; $('luz').setAttribute('aria-pressed', estado.noite); desenha(); };

  let odo = 0, trip = 0;
  const hora = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  function desenha() {
    const rpm = +$('rpm').value, vel = +$('vel').value, litros = +$('comb').value, temp = +$('temp').value;
    // a luz da reserva acende sozinha com o tanque abaixo de uns 8 litros
    painel.set(Object.assign(estado, { rpm, vel, comb: litros / TANQUE * 100, temp, odo, trip, hora: hora(), luzes: Object.assign(estado.luzes, { reserva: litros < 8 }) }));
    for (const [id, o] of [['rpm', rpm + ' rpm'], ['vel', vel + ' km/h'], ['comb', litros + ' L'], ['temp', temp + ' °C']]) $(id + 'O').textContent = o;
  }
  for (const id of ['rpm', 'vel', 'comb', 'temp']) $(id).addEventListener('input', desenha);
  $('reset').onclick = () => { trip = 0; desenha(); };
  // botão do parcial: um clique troca total/parcial; segurado por 1 s zera o parcial
  let apertou = 0;
  $('botaoTrip').style.cursor = 'pointer';
  $('botaoTrip').onpointerdown = () => { apertou = performance.now(); };
  $('botaoTrip').onpointerup = () => { if (performance.now() - apertou > 1000) trip = 0; else estado.modo = estado.modo === 'ODO' ? 'TRIP' : 'ODO'; desenha(); };

  let ultimo = performance.now(), mostrado = '';
  (function quadro(agora) {
    const dt = Math.min(agora - ultimo, 250) / 1000; ultimo = agora;
    const d = $('vel').value * dt / 3600 * $('mult').value; odo = (odo + d) % 1e6; trip = (trip + d) % 1e4;
    const m = Math.floor(odo) + '|' + Math.floor(trip * 10) + '|' + hora();
    if (m !== mostrado) { mostrado = m; desenha(); }
    requestAnimationFrame(quadro);
  })(ultimo);
  desenha();
  if (typeof Controle !== 'undefined') Controle.hodometro(() => odo, k => { odo = k; desenha(); });
  if (typeof Controle !== 'undefined') Controle.ligar(VEICULO);
})();
