// Teclado, controle de videogame e volante: simulam o veículo andando (ignição, partida, motor, embreagem, marchas, direção, pneus,
// arrasto, freios e combustível) e movem o painel pelos mesmos sliders. A marcha engatada fica no canto da janela, com um botão
// discreto que mostra os comandos e deixa ligar cada um a qualquer botão ou eixo de qualquer controle, volante ou pedaleira.
// No canto dos controles ficam o miolo da ignição (carros) ou o botão e o pedal de partida (motos).
//
// Sem nada configurado, um controle de layout padrão segue o mapeamento do Gran Turismo 7: analógico esquerdo na direção, R2 acelera,
// L2 freia, ✕ sobe marcha, □ desce, ○ freio de mão, △ ré, L3 faróis. Diferenças: as setas ficam no direcional (esquerda/direita)
// em vez do touchpad; direcional para cima liga o farol alto; Options gira a ignição.
const Controle = (() => {
  // comandos: [nome, tecla, botão no layout padrão da Gamepad API, ligação padrão]. Uma ligação é um botão (b) ou um eixo (e), este
  // com a leitura em repouso (r) e no fim do curso (x)
  const FUNCOES = {
    dir: ['Direção', '← →', 'Analógico esquerdo', { e: 0, r: 0, x: -1 }],
    acel: ['Acelerar', 'W', 'R2', { b: 7 }], freio: ['Frear', 'S', 'L2', { b: 6 }],
    sobe: ['Subir marcha', 'E', '✕', { b: 0 }], desce: ['Descer marcha', 'Q', '□', { b: 2 }],
    embr: ['Embreagem', 'Shift', 'L1', { b: 4 }], mao: ['Freio de mão', 'Espaço', '○', { b: 1 }], re: ['Ré (parado)', 'R', '△', { b: 3 }],
    ignicao: ['Ignição e partida', 'I', 'Options', { b: 9 }],
    setaE: ['Seta esquerda', 'A', 'Direcional ←', { b: 14 }], setaD: ['Seta direita', 'D', 'Direcional →', { b: 15 }],
    alerta: ['Pisca-alerta', 'H', 'Share', { b: 8 }],
    alto: ['Farol alto', 'F', 'Direcional ↑', { b: 12 }], farol: ['Faróis (iluminação)', 'L', 'L3', { b: 10 }],
    tc: ['Controle de tração e estabilidade', 'T', '—', null],
  };
  // câmbio em H: a alavanca segura um botão enquanto está engatada; no meio (neutro), nenhum
  const ALAVANCA = { m1: 1, m2: 2, m3: 3, m4: 4, m5: 5, m6: 6, mre: -1 };
  // Logitech G29 no PC: a chave de plataforma fica em PS4 (é o que a Logitech manda para PC). Com o G HUB instalado ele aparece como
  // c24f (modo nativo, com embreagem, alavanca e luzes); sem o G HUB, como c260. Não vem no layout padrão: a direção (eixo X, esquerda negativa, direção direta),
  // as borboletas e a alavanca (Driving Force Shifter) já saem ligadas. Os pedais não: qual eixo é cada pedal muda com o modo e o
  // driver, e um eixo errado acelera sozinho. Por isso, ao conectar o G29 sem os pedais ligados, abre o passo a passo (PASSOS)
  // na posição PS3 ele se passa por Driving Force GT (c29a; c294 é o modo de compatibilidade antigo), sem embreagem nem alavanca: a lista avisa
  const EH_G29_PS3 = /046d.*(c29a|c294)/i;
  const EH_G29 = /046d.*(c24f|c260)/i, G29 = { dir: { e: 0, r: 0, x: -1 }, sobe: { b: 4 }, desce: { b: 5 }, m1: { b: 12 }, m2: { b: 13 }, m3: { b: 14 }, m4: { b: 15 }, m5: { b: 16 }, m6: { b: 17 }, mre: { b: 18 } };
  // passo a passo: tudo o que um volante completo tem (direção, pedais, borboletas, alavanca), um de cada vez; cada passo pode ser pulado
  const PASSOS = ['dir', 'acel', 'freio', 'embr', 'sobe', 'desce', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'mre', 'ignicao', 'mao', 'setaE', 'setaD', 'farol', 'alto'];
  // teclas, pela posição no teclado (e.code): as de um toque e as de segurar
  const TOQUES = { KeyE: 'sobe', KeyQ: 'desce', KeyR: 're', KeyI: 'ignicao', KeyL: 'farol', KeyF: 'alto', KeyA: 'setaE', KeyD: 'setaD', KeyH: 'alerta', KeyT: 'tc' };
  const SEGURAR = { acel: 'KeyW', freio: 'KeyS', embr: 'ShiftLeft', mao: 'Space', esq: 'ArrowLeft', dirt: 'ArrowRight' };
  const G = 9.81, AR = 1.2, CONDUTOR = 75, RENDIMENTO = .9;
  // pneus em asfalto seco: aderência e rigidez (por unidade de carga) ao escorregar no sentido da roda e de lado. De lado, a
  // dianteira cede mais que a traseira (a direção e a suspensão também cedem) e tem um pouco menos de aderência (a suspensão
  // é acertada assim), para o veículo sair de frente no limite em vez de rodar. Os pares são [dianteira, traseira]
  const ADER = 1, RIG_LONGO = 22, RIG_LADO = [11, 17], ADER_LADO = [.93, 1.07];
  // força do pneu conforme o escorregamento (fórmula de Pacejka reduzida): cresce reta, chega ao pico (1) em PICO e cai para 85%
  // quando o pneu desliza de vez. Com as rigidezes acima o pico fica em 10% de escorregamento no sentido da roda e, de lado,
  // perto de 11° de deriva na dianteira e 8° na traseira
  const PICO = 2.25, pneu = s => Math.sin(1.35 * Math.atan(2 * s / 1.35 - Math.atan(s / 1.35)));
  console.assert(Math.abs(pneu(PICO) - 1) < 1e-3 && Math.abs(pneu(1e-3) / 1e-3 - 1) < 1e-3 && Math.abs(pneu(1e6) - .853) < 1e-3, 'pneu');

  // ligações gravadas no navegador: comando -> { id do aparelho, b } ou { id, e, r, x }. volante = a direção manda direto no esterço
  let ligas = {};
  try { ligas = JSON.parse(localStorage.controle) || {}; } catch (e) { }
  const grava = () => { try { localStorage.controle = JSON.stringify(ligas); } catch (e) { } };
  const mexeu = {};
  // quanto o comando está acionado no controle: 0 em repouso, 1 no fim do curso (a direção vai de -1 a 1, positiva para a esquerda)
  const le = (pads, f) => {
    let l = ligas[f], p = l && pads.find(p => p.id === l.id);
    if (!p) { l = G29[f]; p = l && pads.find(p => EH_G29.test(p.id)); }
    if (!p) { l = (FUNCOES[f] || [])[3]; p = l && pads.find(p => p.mapping === 'standard'); } // sem ligação (ou sem o aparelho dela) vale o layout padrão
    if (!p) return 0;
    if ('b' in l) return p.buttons[l.b] ? p.buttons[l.b].value : 0;
    const x = p.axes[l.e], ch = p.index + '.' + l.e;
    // alguns volantes informam 0 nos pedais até o primeiro toque: até o eixo dar outra leitura, vale como solto
    if (x === undefined || (!mexeu[ch] && x === 0 && Math.abs(l.r) > .5)) return 0;
    mexeu[ch] = true;
    // direcional em "chapéu": o eixo dá uma leitura para cada posição, e a de repouso fica fora da faixa de -1 a 1
    if (Math.abs(l.r) > 1.05) return Math.abs(x - l.x) < .14 ? 1 : 0;
    return (x - l.r) / (l.x - l.r);
  };

  const VISOR = `<style>#teclas{background:none;border:0;padding:4px;color:inherit;opacity:.3;line-height:0;cursor:pointer}
#teclas:hover,#teclas:focus-visible,#teclas[aria-expanded=true]{opacity:1}
#somBtn{background:none;border:0;padding:4px;color:inherit;opacity:.3;line-height:0;cursor:pointer}#somBtn:hover,#somBtn:focus-visible{opacity:1}#somBtn[aria-pressed=false] .ondas{display:none}
#somVol{width:70px;margin:0}
#somModo{font:12px system-ui,sans-serif;background:#22262b;color:#dde;border:1px solid #445;border-radius:5px;padding:1px 2px;cursor:pointer}
#teclasLista{position:fixed;top:66px;right:10px;z-index:3;max-height:calc(100vh - 80px);overflow:auto;background:#15181bf5;border:1px solid #3a4350;border-radius:8px;padding:8px 12px;font:12px system-ui,sans-serif;color:#dde}
#teclasLista table{border-collapse:collapse}#teclasLista th,#teclasLista td{text-align:left;padding:2px 14px 2px 0}#teclasLista th{color:#8b949e;font-weight:400}
#teclasLista button{padding:1px 8px;font:inherit}#teclasLista button.ouve{color:#ffc56e;border-color:#ffc56e}
#teclasLista p{margin:8px 0 6px;max-width:32em;color:#8b949e}#teclasLista label{margin-right:12px}</style>
<div id="canto" style="position:fixed;top:24px;right:10px;z-index:3;display:flex;align-items:center;gap:6px;color:#e6e9ee;font:700 30px system-ui,sans-serif">
  <span id="aviso" style="font:600 12px system-ui,sans-serif;color:#ff7b6b"></span>
  <button id="tcBtn" aria-pressed="true" title="Controle de tração e estabilidade (T): ligado" style="font:700 11px system-ui,sans-serif;padding:3px 6px;border-radius:5px;border:1px solid #445;background:#22262b;color:#8fd18f;cursor:pointer" hidden>TC</button>
  <select id="somModo" aria-label="Fonte do som do motor" title="Fonte do som do motor" hidden><option value="gravado">Gravado</option><option value="sintetizado">Sintetizado</option><option value="aovivo">Engine Simulator ao vivo</option></select>
  <input id="somVol" type="range" min="0" max="1" step="0.05" aria-label="Volume do som do motor" title="Volume do som do motor" hidden>
  <button id="somBtn" aria-label="Som do motor" aria-pressed="false" title="Som do motor" hidden><svg width="18" height="16" viewBox="0 0 18 16" aria-hidden="true"><path d="M1 5.5h3.5L9 1.5v13L4.5 10.5H1z" fill="currentColor"/><path class="ondas" d="M12 5q2 3 0 6M14.5 3q3.5 5 0 10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
  <button id="teclas" aria-label="Teclas e botões para dirigir" aria-expanded="false" title="Teclas e botões para dirigir"><svg width="22" height="16" viewBox="0 0 22 16" aria-hidden="true"><rect x=".75" y=".75" width="20.5" height="14.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4 5h2M8 5h2M12 5h2M16 5h2M4 8h2M8 8h2M12 8h2M16 8h2M6 11.5h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
  <span id="marcha" title="Marcha">N</span>
</div>
<div id="teclasLista" hidden></div>`;
  // miolo da ignição dos carros: posições B (bloqueado), I (acessórios), II (ignição ligada) e III (partida, que volta sozinha para II).
  // Ângulos das marcas medidos na foto do miolo; a fenda aponta para a marca da posição atual
  const FASES = [['B', -105], ['I', -18], ['II', 24], ['III', 52]];
  const MIOLO = `<style>#ctl{position:relative;padding-left:136px;padding-right:136px}
#chaveCarro{position:absolute;right:36px;bottom:6px;width:92px;height:92px;cursor:pointer;user-select:none;touch-action:none}
#chaveCarro:focus-visible{outline:2px solid #4a7fb5;outline-offset:2px;border-radius:50%}
#chaveCarro text{font:700 9.5px Arial,Helvetica,sans-serif;fill:#f4f4f2;text-anchor:middle;dominant-baseline:central;opacity:.5}
#chaveCarro .atual text{opacity:1}
#tambor{transition:transform .15s}</style>
<svg id="chaveCarro" viewBox="-50 -50 100 100" role="button" tabindex="0" aria-label="Ignição: posição B">
  <defs><linearGradient id="chaveMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9acb0"/><stop offset=".5" stop-color="#8b8e93"/><stop offset="1" stop-color="#6f7277"/></linearGradient></defs>
  <circle r="48.5" fill="#0b0b0c" stroke="#2c2d31" stroke-width="1.5"/>
  ${FASES.map(([nome, a], i) => `<g data-fase="${i}"${i ? '' : ' class="atual"'} transform="rotate(${a})"><rect x="-10" y="-49" width="20" height="19" fill="transparent"/><text y="-39.5">${nome}</text></g>`).join('')}
  <circle r="29.5" fill="url(#chaveMetal)" stroke="#050506" stroke-width="1.5"/><rect id="tambor" x="-3.3" y="-18" width="6.6" height="36" rx="1" fill="#26282c" stroke="#55585d" stroke-width=".6" transform="rotate(${FASES[0][1]})"/>
</svg>`;
  // partida da moto, no mesmo canto: botão de partida elétrica em cima (segurando), pedal de partida embaixo (um chute) e, à esquerda,
  // a luz de motor funcionando. Símbolo e tecla desenhados pelas medidas da foto do punho; o pedal.png fica junto deste arquivo.
  // overflow:clip na barra: o pedal, ao girar no chute, passa da borda e sem isso a página ganha barra de rolagem
  const PARTIDA = `<style>#ctl{position:relative;padding-left:136px;padding-right:136px;min-height:98px;overflow:clip}
#ctl #partidaMoto{position:absolute;right:36px;bottom:6px;margin:0;display:flex;flex-wrap:nowrap;align-items:center;gap:14px;user-select:none}
#partidaMoto button{display:block;margin:0 auto;padding:0;border:0;border-radius:6px;background:none;line-height:0;touch-action:none}
#partidaMoto button:focus-visible{outline:2px solid #4a7fb5;outline-offset:2px}
#motorLigado{width:14px;height:14px;border-radius:50%;background:#20252b;border:1.5px solid #3a4350}
#motorLigado.on{background:#3ddc6a;border-color:#9af3b4;box-shadow:0 0 10px #3ddc6a}
#partidaEletrica:active .tecla{transform:translateY(5px);filter:brightness(.8)}
#partidaMoto #pedal{margin-top:6px}
#pedal img{height:42px;transform-origin:22% 89%;transition:transform .1s}
#pedal:active img{transform:rotate(20deg)}</style>
<div id="partidaMoto">
  <span id="motorLigado" role="img" title="Motor desligado"></span>
  <div>
    <button id="partidaEletrica" aria-label="Partida elétrica (segure)" title="Partida elétrica (segure)"><svg width="42" height="59" viewBox="-2 0 136 190" aria-hidden="true">
      <defs><linearGradient id="teclaVermelha" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ea5247"/><stop offset="1" stop-color="#d9403c"/></linearGradient></defs>
      <g transform="translate(66 38)" fill="#c9cdd4"><path d="M-15.5 26.9A31 31 0 1 1 28.1 13.1" fill="none" stroke="#c9cdd4" stroke-width="6"/><path d="M20.4 8.2 37.1 15 14 29z"/>
        <polygon points="-2,-24 5,-24 0,-11 11,-10 6,1 4,2 14,4 8,15 6,16 -7,32 -4,16 -12,14 -7,3 -6,2 -16,-1 -10,-12"/></g>
      <g transform="translate(0 88)"><path class="tecla" d="M9 0H123a9 9 0 0 1 9 9V68a32 32 0 0 1-32 32H32A32 32 0 0 1 0 68V9a9 9 0 0 1 9-9z" fill="url(#teclaVermelha)"/></g>
    </svg></button>
    <button id="pedal" aria-label="Pedal de partida" title="Pedal de partida"><img src="../pedal.png" alt=""></button>
  </div>
</div>`;

  /**
   * v = dados do veículo: cv e rpmCv (potência máxima), kgfm e rpmKgfm (torque máximo), rpmMax, lenta,
   * marchas (relações), re (0 = não tem), final (diferencial; na moto, primária x coroa/pinhão),
   * pneu [largura mm, perfil %, aro pol], kg, cxA (Cx x área frontal, m²), inercia (do motor, kg·m²) e tanque (litros);
   * entreEixos (m), frente (fração do peso, com condutor, no eixo dianteiro), hcg (altura do centro de gravidade, m),
   * tracao ('D' dianteira ou 'T' traseira), freioDiant (fração da força de freio na dianteira) e esterco (esterço máximo das rodas, rad).
   * automatico (opcional) = câmbio automático: P, R, N e D no lugar das marchas, que ele troca sozinho conforme o acelerador.
   * partida (giro a que o motor sobe ao pegar; sem ele, 25% acima da lenta) e semCorte (motor sem corte de giro).
   * chave (só nos carros) = luzes que o miolo comanda: ateLigar (acendem em II e apagam quando o motor pega) e teste (acendem 3 s)
   * turbo (opcional) = { pressao (bar, a regulada de fábrica), inicio e cheio (giro em que começa a encher e em que chega à pressão
   *   regulada), e opcionais: limite (pressão que quebra o motor), assobio e tom (volume e tom do assobio da turbina, 1 = padrão) e
   *   alivio ({ vol, tom, dur, piado }: o som de fábrica da válvula de alívio) }. A regulagem vem do #boostReg do painel, se houver; a pressão vai para o #turbo e o acelerador, em %, para o #tps
   */
  function ligar(v) {
    const $ = id => document.getElementById(id), luz = id => document.querySelector(`[data-luz="${id}"]`);
    const raio = (v.pneu[2] * 25.4 + 2 * v.pneu[0] * v.pneu[1] / 100) / 2000; // raio da roda, m
    const massa = v.kg + CONDUTOR, tMax = v.kgfm * G, tPot = v.cv * 735.5 / (v.rpmCv * Math.PI / 30);
    // torque a plena carga (N·m): parábola que passa pelo torque máximo e pelo torque na rotação de potência máxima
    const torque = rpm => Math.max(.4 * tMax, tMax - (tMax - tPot) * ((rpm - v.rpmKgfm) / (v.rpmCv - v.rpmKgfm)) ** 2);
    const atrito = rpm => tMax * (.1 + .04 * rpm / 1000);                     // freio-motor (atrito e bombeamento com o acelerador solto), N·m
    const rel = m => (m > 0 ? v.marchas[m - 1] : v.re) * v.final;             // relação total da marcha m (-1 = ré)
    const giro = (vel, m) => vel / raio * rel(m) * 30 / Math.PI;              // rpm que as rodas impõem ao motor engatado
    const L = v.entreEixos, cgF = L * (1 - v.frente), cgT = L * v.frente;     // do centro de gravidade ao eixo dianteiro e ao traseiro, m
    const guinada = massa * cgF * cgT;                                        // inércia de guinada, kg·m² (aproximação usual)
    const motriz = v.tracao === 'T' ? 1 : 0;                                  // eixo que traciona: 0 dianteiro, 1 traseiro
    // quanto do torque vai a cada eixo [dianteiro, traseiro]: integral ('I') reparte (v.dianteira, a parte da frente); o motor gira com a média
    const reparte = v.tracao === 'I' ? [v.dianteira ?? .4, 1 - (v.dianteira ?? .4)] : motriz ? [0, 1] : [1, 0];
    const um = () => reparte[0] * u[0] + reparte[1] * u[1];                  // velocidade das rodas que o motor "vê"
    const aderencia = v.aderencia ?? 1;                                        // pneus: 1 = de rua comum; esportivo largo, mais
    // controle de tração e estabilidade (carros que têm: v.tc): corta o torque quando a roda motriz patina ou a traseira escapa; liga
    // sozinho, como num carro de verdade, e desliga no botão TC ou na tecla T. ABS (v.abs): a roda não trava na freada
    let tcLigado = !!v.tc, tcFator = 1;
    console.assert(torque(v.rpmKgfm) === tMax && Math.abs(torque(v.rpmCv) - tPot) < 1e-9 && tPot <= tMax, 'torque');
    // turbo: pressão relativa na admissão (bar; abaixo de zero é vácuo, com a borboleta fechada). O torque cresce com a pressão
    // absoluta, com 10% de perda pelo ar mais quente depois de comprimido
    const TB = v.turbo, regulada = () => +(($('boostReg') || {}).value ?? TB.pressao);
    // pressão acima do que o motor aguenta (v.turbo.limite) por mais de 1,5 s quebra o motor: ele apaga e não pega mais até o
    // botão "Consertar motor"
    let quebrado = false, acimaDesde = null;
    let pressao = 0, acelPico = 0; // acelPico: o acelerador mais fundo dos últimos instantes (cai 1 por segundo)
    const sopro = () => TB ? 1 + .9 * Math.max(0, pressao) : 1;

    document.body.insertAdjacentHTML('beforeend', VISOR);
    if (v.tc) {   // botão TC: aceso (verde) = ligado; apagado = desligado, como o botão de um carro de verdade
      const b = $('tcBtn'); b.hidden = false;
      b.onclick = () => { tcLigado = !tcLigado; b.setAttribute('aria-pressed', tcLigado); b.style.color = tcLigado ? '#8fd18f' : '#ff9b6b'; b.style.textDecoration = tcLigado ? '' : 'line-through';
        b.title = 'Controle de tração e estabilidade (T): ' + (tcLigado ? 'ligado' : 'desligado'); perdaTexto = tcLigado ? 'Controle de tração ligado' : 'Controle de tração desligado'; perdaAte = performance.now() + 1500; };
    }
    if (v.automatico) $('marcha').textContent = 'P';

    // lista de comandos: clicar no botão de um comando põe a lista à escuta do controle (aprendendo) até ele ser acionado
    let aprendendo = null, recem = false, fila = null; // fila: os passos que faltam no passo a passo
    const NOME_H = { m1: '1ª marcha', m2: '2ª marcha', m3: '3ª marcha', m4: '4ª marcha', m5: '5ª marcha', m6: '6ª marcha', mre: 'Ré' };
    const desenha = () => {
      const rotulo = f => { const l = ligas[f]; return !l ? FUNCOES[f][2] : 'b' in l ? 'Botão ' + (l.b + 1) : 'Eixo ' + (l.e + 1); };
      const pede = f => f === 'dir' ? (aprendendo.eixo ? 'agora centralize…' : 'vire para a esquerda e segure…') : aprendendo.eixo ? 'agora solte…' : 'acione e segure…';
      const auto = v.automatico ? { sobe: 'Câmbio em D', desce: 'Câmbio em N; de novo, P (parado)', re: 'Câmbio em R (parado)' } : {};
      const passo = fila && aprendendo ? `<p style="color:#ffc56e">Passo ${fila.total - fila.length} de ${fila.total}: ${NOME_H[aprendendo.f] ? 'engate a ' + NOME_H[aprendendo.f].toLowerCase() + ' na alavanca' : (auto[aprendendo.f] || FUNCOES[aprendendo.f][0]) + ' — ' + pede(aprendendo.f)} <button id="pula">Pular</button> <button id="paraPasso">Parar</button></p>` : '';
      let ps3 = false; try { ps3 = [...navigator.getGamepads()].some(p => p && EH_G29_PS3.test(p.id)); } catch (e) { }
      const aviso = ps3 ? '<p style="color:#ffc56e">Se este volante for um G29, a chave de plataforma (atrás das luzes de giro) está em PS3: no PC ela fica em PS4, como a Logitech indica. Em PS3 ele se passa por Driving Force GT, e a embreagem e a alavanca não funcionam. Mude a chave com o volante desconectado e ligue de novo.</p>' : '';
      $('teclasLista').innerHTML = aviso + passo + `<table><tr><th>Função</th><th>Teclado</th><th>Controle ou volante</th></tr>${Object.keys(FUNCOES).filter(f => f !== 'embr' || !v.automatico).map(f =>
        `<tr><td>${auto[f] || FUNCOES[f][0]}</td><td>${FUNCOES[f][1]}</td><td><button data-f="${f}"${aprendendo && aprendendo.f === f ? ` class="ouve">${pede(f)}` : `>${rotulo(f)}`}</button></td></tr>`).join('')}</table>
<p>Para trocar um comando, clique nele e acione o botão, o pedal ou o volante. Vale qualquer controle, volante, pedaleira ou câmbio ligado ao computador.</p>
<p>Câmbio em H (a alavanca do G29, no PC com a chave em PS4, já sai ligada; com outra, clique e engate):<br>${Object.keys(ALAVANCA).map(f => `<button data-f="${f}" title="${ligas[f] ? rotulo(f) : 'Clique e engate a alavanca'}"${aprendendo && aprendendo.f === f ? ' class="ouve">engate…' : `>${f === 'mre' ? 'R' : f[1]}${ligas[f] ? ' ✓' : ''}`}</button>`).join(' ')}${v.automatico ? '<br>Neste carro, automático: qualquer marcha põe em D, no meio é N e a ré é R; para o P, desça marcha.' : ''}</p>
<label><input type="checkbox" id="volante"${ligas.volante ? ' checked' : ''}> Volante (direção direta)</label><button id="passo">Configurar passo a passo</button> <button id="padrao">Restaurar padrão</button>`;
    };
    const lista = abre => { $('teclasLista').hidden = !abre; $('teclas').setAttribute('aria-expanded', abre); aprendendo = null; fila = null; desenha(); };
    // passo a passo: começa pela direção; num carro automático não há embreagem nem alavanca de marchas a ensinar além de D/N/R
    const proximo = () => { aprendendo = fila && fila.length ? { f: fila.shift(), mem: {} } : null; if (!aprendendo) fila = null; desenha(); };
    const passoAPasso = () => { lista(true); fila = PASSOS.filter(f => !(v.automatico && f === 'embr')); fila.total = fila.length; proximo(); };
    $('teclas').onclick = () => lista($('teclasLista').hidden);

    // som do motor (som.js do painel, se houver): todos os laços tocam sem parar, mudos; a cada quadro ganham volume os dois
    // vizinhos do giro atual, com a velocidade de reprodução acertando o tom. O volume e o brilho acompanham o acelerador
    const som = typeof SOM_MOTOR !== 'undefined' && SOM_MOTOR;
    // o som abre sempre desligado; o botão de alto-falante liga e mostra o slider de volume. Só o volume fica gravado no navegador
    let audio = null, lacos = [], geral, filtro, mudo = true, nivel = .7, modo = 'gravado', sint = null;
    // motor sintetizado em tempo real: o perfil vem do som.js (motores/sintese.py); o carro pode trocar os cilindros (o V8 do dirigir.js)
    const perfil = som && som.sintese && (v.motor ? { ...som.sintese, ...v.motor, ganho: som.sintese.ganho * (v.motor.ganhoRel ?? 1) } : som.sintese);
    // Engine Simulator ao vivo: só aberto pelo executável (a ponte, ?ponte=, abre o engine-sim e repassa o giro e o acelerador para ele)
    // carro com motor próprio (v.motor: V10, V8, V12, boxer...): a gravação do som.js é de outro motor, então ele não tem "Gravado"
    const mrVivo = (v.motor && v.motor.mr) || (som && som.mr), ponte = new URLSearchParams(location.search).get('ponte'), temVivo = !!(ponte && mrVivo), soSint = !!(v.motor && perfil);
    try { const m = localStorage.somModo; modo = m === 'aovivo' && temVivo ? 'aovivo' : perfil && (m === 'sintetizado' || soSint) ? 'sintetizado' : 'gravado'; } catch (e) { if (soSint) modo = 'sintetizado'; }
    // vivo.ok: null = ainda não pediu, false = o executável não tem o engine-sim; manda no máximo 20 vezes por segundo
    const vivo = { ok: null, pedindo: false, ult: 0 };
    const aoVivo = (giro, carga, volume) => {
      if (vivo.ok === false) return;
      if (!vivo.ok) {
        if (!vivo.pedindo) { vivo.pedindo = true; fetch(`http://localhost:${ponte}/motor/abre?mr=${encodeURIComponent(mrVivo)}`).then(r => r.json()).then(j => { vivo.ok = !!j.ok; if (!j.ok) semVivo(); }).catch(() => { vivo.ok = false; semVivo(); }).finally(() => { vivo.pedindo = false; }); }
        return;
      }
      const agora = performance.now(); if (agora - vivo.ult < 50) return; vivo.ult = agora;
      fetch(`http://localhost:${ponte}/motor?rpm=${Math.round(giro)}&acel=${carga.toFixed(3)}&liga=${!mudo && volume > 0 && giro > 100 ? 1 : 0}&vol=${nivel.toFixed(2)}`).catch(() => {});
    };
    const semVivo = () => { const o = $('somModo').querySelector('[value=aovivo]'); o.disabled = true; o.textContent = 'Engine Simulator (não encontrado)'; modo = perfil ? 'sintetizado' : 'gravado'; $('somModo').value = modo; };
    if (temVivo) addEventListener('pagehide', () => navigator.sendBeacon(`http://localhost:${ponte}/motor/fecha`));
    try { nivel = +(localStorage.somVolume ?? .7); localStorage.removeItem('somMotor'); } catch (e) { } // somMotor: ligado/desligado que versões de teste gravavam
    const ligaSom = () => { // só pode nascer num gesto do usuário (tecla ou clique)
      if (!som) return;
      if (audio) { audio.resume(); return; }
      audio = new AudioContext(); filtro = audio.createBiquadFilter(); geral = audio.createGain(); geral.gain.value = 0;
      filtro.connect(geral).connect(audio.destination);
      if (TB) criaTurbo();
      lacos = som.lacos.map(([giro, b64]) => {
        const bin = atob(b64), buf = audio.createBuffer(1, bin.length / 2, som.taxa), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = ((bin.charCodeAt(2 * i) | bin.charCodeAt(2 * i + 1) << 8) << 16 >> 16) / 32768;
        const fonte = audio.createBufferSource(), g = audio.createGain();
        fonte.buffer = buf; fonte.loop = true; g.gain.value = 0; fonte.connect(g).connect(filtro); fonte.start();
        return { giro, fonte, g };
      });
      if (perfil) criaSintetizado();
    };
    // o motor sintetizado: a classe Motor (MOTOR_DSP, lá embaixo) num AudioWorklet, ou no ScriptProcessor se o navegador não tiver,
    // e depois a resposta ao impulso do escapamento do Engine Simulator
    const criaSintetizado = async () => {
      if (sint) return;
      sint = { g: audio.createGain(), conv: audio.createConvolver() }; sint.g.gain.value = 0;
      const bin = atob(perfil.ir), n = bin.length / 2, taxa = audio.sampleRate, m = Math.round(n * taxa / perfil.irTaxa), buf = audio.createBuffer(1, m, taxa), d = buf.getChannelData(0);
      const a = i => i < n ? ((bin.charCodeAt(2 * i) | bin.charCodeAt(2 * i + 1) << 8) << 16 >> 16) / 32768 : 0;
      for (let i = 0; i < m; i++) { const t = i * perfil.irTaxa / taxa, k = Math.floor(t), fr = t - k; d[i] = a(k) * (1 - fr) + a(k + 1) * fr; }   // na taxa do áudio do computador
      // limitador: o pulso sintetizado tem picos mais altos que a gravação (que o Engine Simulator já nivelou)
      const lim = audio.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 3; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12;
      sint.conv.normalize = false; sint.conv.buffer = buf; sint.conv.connect(lim).connect(sint.g).connect(audio.destination);
      const p = { ...perfil }; delete p.ir;
      try {
        const url = URL.createObjectURL(new Blob([MOTOR_DSP + "registerProcessor('motor', class extends AudioWorkletProcessor { constructor(o) { super(); this.m = new Motor(sampleRate, o.processorOptions); this.port.onmessage = e => Object.assign(this.m.alvo, e.data); } process(_, s) { this.m.render(s[0][0]); return true; } });"], { type: 'text/javascript' }));
        await audio.audioWorklet.addModule(url);
        sint.no = new AudioWorkletNode(audio, 'motor', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: p }); sint.manda = o => sint.no.port.postMessage(o);
      } catch (e) {
        const m = new (new Function(MOTOR_DSP + '; return Motor')())(audio.sampleRate, p);
        sint.no = audio.createScriptProcessor(1024, 0, 1); sint.no.onaudioprocess = ev => m.render(ev.outputBuffer.getChannelData(0)); sint.manda = o => Object.assign(m.alvo, o);
      }
      sint.no.connect(sint.conv);
    };
    // som do turbo, sintetizado: o assobio da turbina (um tom que sobe com a rotação dela, mais um chiado de ar), que só aparece com
    // pressão, e o "psshh" da válvula de alívio ao tirar o pé com o turbo cheio (ruído num filtro agudo que desce; mais longo com mais pressão)
    let assobio, assobio2, tomTurbo, chiado, ganhoChiado, ruido;
    const criaTurbo = () => {
      ruido = audio.createBuffer(1, audio.sampleRate, audio.sampleRate); const d = ruido.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      tomTurbo = audio.createGain(); tomTurbo.gain.value = 0; tomTurbo.connect(audio.destination);
      assobio = audio.createOscillator(); assobio2 = audio.createOscillator(); assobio2.type = 'triangle';
      const g2 = audio.createGain(); g2.gain.value = .35; assobio.connect(tomTurbo); assobio2.connect(g2).connect(tomTurbo); assobio.start(); assobio2.start();
      const n = audio.createBufferSource(), bp = audio.createBiquadFilter(); n.buffer = ruido; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 1.4;
      ganhoChiado = audio.createGain(); ganhoChiado.gain.value = 0; n.connect(bp).connect(ganhoChiado).connect(audio.destination); n.start(); chiado = bp;
    };
    const tocaTurbo = volume => {
      if (!audio || !assobio) return;
      const t = audio.currentTime, vai = (p, x) => p.setTargetAtTime(x, t, .05);
      const cheio = Math.max(0, Math.min(1, (pressao + .25) / (Math.max(.4, regulada()) + .25))); // 0 sem pressão, 1 na regulada
      const f = (1400 + 4200 * cheio + .25 * rpm) * (TB.tom || 1);                       // tom da turbina
      vai(assobio.frequency, f); vai(assobio2.frequency, f * 1.5);
      vai(tomTurbo.gain, mudo ? 0 : nivel * volume * .055 * cheio ** 2 * (TB.assobio ?? 1));
      vai(ganhoChiado.gain, mudo ? 0 : nivel * volume * .09 * cheio ** 1.5 * (TB.assobio ?? 1)); vai(chiado.frequency, 3500 + 3000 * cheio);
    };
    // a válvula de alívio: um espirro de ar com o piado da válvula (um assobio que desce de tom e treme, como a válvula batendo).
    // Quanto mais pressão havia, mais alto, mais agudo e mais longo. O som se ajusta no regulador da válvula (o botão ao lado do
    // alto-falante): volume, tom, duração e quanto de piado; o ajuste fica gravado no navegador para cada painel
    // o padrão (o "Som original") pode vir do veículo: v.turbo.alivio, por exemplo uma válvula de fábrica que recircula e quase não se ouve
    const AJ_PADRAO = { vol: 1, tom: 1, dur: 1, piado: 1, ...((v.turbo || {}).alivio) }, AJ_CHAVE = 'alivio:' + decodeURIComponent(location.pathname.split('/').slice(-2, -1)[0] || '');
    let aj = { ...AJ_PADRAO };
    try { aj = { ...AJ_PADRAO, ...JSON.parse(localStorage[AJ_CHAVE] || '{}') }; } catch (e) { }
    const alivio = (p, teste) => {
      if (!audio || !ruido || (mudo && !teste)) return;
      const q = Math.min(1.4, p / 1.3), dur = (.45 + .45 * Math.min(1, q)) * aj.dur, tom = aj.tom;
      const t = audio.currentTime, pico = nivel * .5 * Math.min(1, q) * aj.vol;
      // ar: ruído num filtro agudo que desce
      const n = audio.createBufferSource(), bp = audio.createBiquadFilter(), hp = audio.createBiquadFilter(), g = audio.createGain();
      n.buffer = ruido; n.loop = true;
      bp.type = 'bandpass'; bp.Q.value = 1.6; hp.type = 'highpass'; hp.frequency.value = 1400 * tom;
      bp.frequency.setValueAtTime((5200 + 1800 * q) * tom, t); bp.frequency.exponentialRampToValueAtTime((1900 + 600 * q) * tom, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pico, t + .012);
      g.gain.setTargetAtTime(pico * .55, t + .06, dur * .3); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
      n.connect(bp).connect(hp).connect(g).connect(audio.destination); n.start(t); n.stop(t + dur + .05);
      // piado: dois tons (o segundo uma quinta acima) que descem e tremem a uns 28 vezes por segundo, mais forte no começo
      if (aj.piado > .01) {
        const pg = audio.createGain(), trem = audio.createGain(), lfo = audio.createOscillator(), lg = audio.createGain();
        const pp = pico * .45 * aj.piado, fim = t + dur * .8;
        pg.gain.setValueAtTime(0, t); pg.gain.linearRampToValueAtTime(pp, t + .02); pg.gain.exponentialRampToValueAtTime(.0005, fim);
        lfo.frequency.value = 28; lg.gain.value = .45; trem.gain.value = .55; lfo.connect(lg).connect(trem.gain);
        for (const [mult, forma, ganho] of [[1, 'triangle', 1], [1.5, 'sine', .4]]) {
          const o = audio.createOscillator(), og = audio.createGain(); o.type = forma; og.gain.value = ganho;
          o.frequency.setValueAtTime((3000 + 1600 * q) * tom * mult, t); o.frequency.exponentialRampToValueAtTime((1500 + 500 * q) * tom * mult, fim);
          o.connect(og).connect(trem); o.start(t); o.stop(fim + .05);
        }
        trem.connect(pg).connect(audio.destination); lfo.start(t); lfo.stop(fim + .05);
      }
    };
    const tocaSom = (giro, carga, volume) => {
      if (!audio) return;
      const t = audio.currentTime, vai = (p, v) => p.setTargetAtTime(v, t, .03);
      const acima = lacos.findIndex(l => l.giro > giro), i = Math.max(0, (acima < 0 ? lacos.length - 1 : acima) - 1); // laço logo abaixo do giro
      const m = Math.max(0, Math.min(1, (giro - lacos[i].giro) / (lacos[i + 1].giro - lacos[i].giro)));
      lacos.forEach((l, k) => {
        vai(l.g.gain, k === i ? Math.cos(m * Math.PI / 2) : k === i + 1 ? Math.sin(m * Math.PI / 2) : 0); // mistura de potência constante
        if (k === i || k === i + 1) vai(l.fonte.playbackRate, Math.max(.05, giro / l.giro));
      });
      vai(filtro.frequency, 900 + 9000 * carga);                          // acelerador solto: som mais abafado
      const sintetiza = modo === 'sintetizado' && sint && sint.manda, fora = modo === 'aovivo'; // ao vivo, o som sai do Engine Simulator
      if (temVivo && (fora || vivo.ok)) aoVivo(giro, carga, fora ? volume : 0);
      vai(geral.gain, mudo || sintetiza || fora ? 0 : nivel * volume * (.3 + .7 * carga));
      if (sint && sint.manda) { sint.manda({ rpm: sintetiza ? giro : 0, carga, forca: sintetiza ? volume : 0 }); vai(sint.g.gain, sintetiza && !mudo ? nivel : 0); }
    };
    if (som) {
      if (!temVivo) $('somModo').querySelector('[value=aovivo]').remove();
      if (soSint) $('somModo').querySelector('[value=gravado]').remove();
      const mostraSom = () => { $('somBtn').setAttribute('aria-pressed', !mudo); $('somVol').hidden = mudo; $('somModo').hidden = mudo || !(perfil || temVivo); };
      $('somModo').value = modo; $('somModo').onchange = () => { modo = $('somModo').value; try { localStorage.somModo = modo; } catch (e) { } };
      $('somBtn').hidden = false; $('somVol').value = nivel; mostraSom();
      $('somBtn').onclick = () => { mudo = !mudo; mostraSom(); ligaSom(); };
      $('somVol').oninput = () => { nivel = +$('somVol').value; try { localStorage.somVolume = nivel; } catch (e) { } };
      for (const ev of ['keydown', 'pointerdown']) addEventListener(ev, ligaSom);
    }
    $('teclasLista').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'padrao') { ligas = {}; aprendendo = null; fila = null; grava(); }
      else if (b.id === 'passo') return passoAPasso();
      else if (b.id === 'pula') return proximo();
      else if (b.id === 'paraPasso') { fila = null; aprendendo = null; }
      else { fila = null; aprendendo = aprendendo && aprendendo.f === b.dataset.f ? null : { f: b.dataset.f, mem: {} }; }
      desenha();
    };
    $('teclasLista').onchange = e => { ligas.volante = e.target.checked; grava(); };
    // um volante ou controle fora do layout padrão, ainda sem nenhum comando ligado, abre a lista para ser configurado
    // o G29 sem os pedais ligados começa direto o passo a passo (a direção, as borboletas e a alavanca já funcionam enquanto isso)
    addEventListener('gamepadconnected', e => {
      if (EH_G29.test(e.gamepad.id) && !(ligas.acel && ligas.acel.id === e.gamepad.id)) passoAPasso();
      else if (EH_G29_PS3.test(e.gamepad.id)) lista(true); // mostra o aviso da chave em PS3
      else if (e.gamepad.mapping !== 'standard' && !Object.values(ligas).some(l => l.id === e.gamepad.id)) lista(true);
    });
    const liga = (l, p) => {
      ligas[aprendendo.f] = l;
      if (aprendendo.f === 'dir') ligas.volante = p.mapping !== 'standard'; // direção fora do layout padrão: é um volante
      grava(); if (fila) return proximo(); aprendendo = null; desenha();
    };
    // 1º passo: um botão apertado, ou um eixo levado ao fim do curso e seguro ali; 2º passo (eixo): solto, ele mostra o repouso
    const aprende = (pads, agora) => {
      const A = aprendendo;
      for (const p of pads) {
        const m = A.mem[p.index] = A.mem[p.index] || { b: p.buttons.map(x => x.value > .5), ini: [...p.axes], ult: [...p.axes], desde: agora };
        if (p.axes.some((x, e) => Math.abs(x - m.ult[e]) > .02)) { m.ult = [...p.axes]; m.desde = agora; }
        const firme = agora - m.desde > 250; // eixos parados há um quarto de segundo
        if (!A.eixo) {
          const i = p.buttons.findIndex((x, i) => x.value > .5 && !m.b[i]);
          p.buttons.forEach((x, i) => { if (x.value < .3) m.b[i] = false; });
          if (i >= 0 && A.f !== 'dir') return liga({ id: p.id, b: i }, p);
          const e = p.axes.reduce((maior, x, e) => Math.abs(x - m.ini[e]) > Math.abs(p.axes[maior] - m.ini[maior]) ? e : maior, 0);
          if (firme && p.axes.length && Math.abs(p.axes[e] - m.ini[e]) > (A.f === 'dir' ? .3 : .5)) { A.eixo = { pad: p.index, e, x: p.axes[e] }; desenha(); }
        } else if (A.eixo.pad === p.index) {
          const { e, x } = A.eixo, r = p.axes[e];
          // na direção só interessa o lado: o fim do curso é uma unidade além do centro
          if (firme && Math.abs(r - x) > .3) return liga({ id: p.id, e, r, x: A.f === 'dir' ? r + Math.sign(x - r) : x }, p);
        }
      }
    };

    // simulando = o teclado, o controle ou o miolo estão dirigindo; mexer num slider com o mouse devolve o comando aos sliders
    let simulando = false, marcha = 0, rpm = 0, acelT = 0, freioT = 0, esterco = 0, antes = {}, ultimo = performance.now(); // marcha: -1 ré, 0 neutro, 1…
    // vx e vy = velocidade do veículo para a frente e de lado (m/s); wz = giro em torno do eixo vertical (rad/s);
    // u = velocidade da banda dos pneus de cada eixo [dianteiro, traseiro]; ax = aceleração, para a transferência de peso
    let vx = 0, vy = 0, wz = 0, u = [0, 0], ax = 0;
    let maoAntes = false, chaveAntes = ''; // último estado do freio de mão e de ignição+marcha que a simulação passou para as luzes
    let cortando = false;                  // corte de giro em ação
    // câmbio automático: o seletor. P e N soltam o motor das rodas; R e P só parado. Em D, já entra na marcha que a velocidade pede
    let posicao = 'P', trocouEm = 0;
    let hVista, hFeita = 0, hFalta = false; // alavanca em H: posição lida no quadro anterior, a última atendida e se ela ainda não entrou
    const roda = m => giro(Math.max(Math.abs(um()), Math.abs(vx)), m);
    const sobeEm = acel => v.rpmMax * (.34 + .6 * acel);   // giro da troca: cedo com o pé leve, perto do limite com o pé no fundo
    const seletor = p => {
      if (p === 'D' ? vx < -1 : p !== 'N' && Math.abs(vx) >= 1) return;
      if (p === 'D' && posicao !== 'D') { marcha = 1; while (marcha < v.marchas.length && roda(marcha) > sobeEm(0)) marcha++; }
      else if (p !== 'D') marcha = p === 'R' ? -1 : 0;
      posicao = p;
    };
    if (v.automatico) for (const b of document.querySelectorAll('[data-cambio]')) b.addEventListener('click', () => { if (simulando) seletor(b.dataset.cambio); });   // os botões P R N D do painel, se houver
    let perdaTexto = '', perdaAte = 0;     // aviso de perda de aderência, que fica uns instantes na tela
    // combustível: a simulação gasta o que o slider mostra. Com o tanque praticamente vazio (meio por cento) o motor engasga por
    // alguns segundos e morre
    const porUnidade = v.tanque / +$('comb').max, SECO = .005 * v.tanque; // o slider da moto é em %, o dos carros em litros
    let litros = 0, secoDesde = null, morto = false;
    $('comb').addEventListener('input', e => { if (e.isTrusted) litros = +e.target.value * porUnidade; });
    // ignição dos carros: fase = posição do miolo (0 B, 1 I, 2 II, 3 III); rodando = motor funcionando
    let fase = 0, rodando = false, giraDesde = null, soltarEm = 0, pegouEm = -1e9, estadoAntes = 0, testeAte = 0;
    let apertado = false, chute = false; // moto: botão de partida seguro e chute no pedal ainda por atender
    // dirigindo, os ponteiros respondem mais rápido (dá para ver a partida, o corte de giro e a queda do giro na troca de marcha)
    const ponteiros = () => { for (const id of ['nRpm', 'nVel']) if ($(id)) $(id).style.transitionDuration = simulando ? '80ms' : ''; };
    const ativa = () => { // assume de onde os sliders estão
      if (simulando) return;
      simulando = true; vx = (+$('vel').value || 0) / 3.6; u = [vx, vx]; vy = wz = ax = 0;
      if (v.automatico) { if (posicao === 'D') { posicao = ''; seletor('D'); } else if (vx >= 1) seletor('N'); }
      litros = +$('comb').value * porUnidade; morto = litros <= SECO; ponteiros();
    };
    const seguras = new Set(), toques = new Set();
    for (const id of ['vel', 'rpm', 'acel']) if ($(id)) $(id).addEventListener('input', e => { if (e.isTrusted) { simulando = false; ponteiros(); } });
    addEventListener('keydown', e => {
      if (e.code === 'Escape' && aprendendo) { aprendendo = null; desenha(); }
      if (e.ctrlKey || e.altKey || e.metaKey || e.target.matches('select, input[type=number]')) return;
      if (TOQUES[e.code]) { if (!e.repeat) toques.add(TOQUES[e.code]); return; }
      if (!Object.values(SEGURAR).includes(e.code)) return;
      // o espaço ainda aciona o botão em foco e as setas ainda mexem no slider em foco; fora disso, não rolam a página
      if (e.code === 'Space' ? e.target.matches('button, input, [role=button]') : e.code.startsWith('Arrow') && e.target.matches('input[type=range]')) return;
      if (e.code !== SEGURAR.acel && e.code !== SEGURAR.freio) e.preventDefault();
      seguras.add(e.code);
    });
    addEventListener('keyup', e => seguras.delete(e.code));
    addEventListener('blur', () => seguras.clear());

    if (v.chave) { // miolo no canto dos controles: um clique leva à I, outro à II; em II, segurar dá a partida e um clique só volta para a I
      $('ctl').insertAdjacentHTML('beforeend', MIOLO);
      const m = $('chaveCarro');
      let segurando = 0; // temporizador que separa o clique do segurar
      m.onpointerdown = e => {
        const marca = e.target.closest('[data-fase]'); // clicar numa marca gira direto até ela
        ativa(); soltarEm = 0;
        try { m.setPointerCapture(e.pointerId); } catch (x) { } // segurando, a partida continua mesmo se o mouse sair de cima
        if (marca) fase = +marca.dataset.fase;
        else if (fase < 2) fase++;
        else if (fase === 2) segurando = setTimeout(() => { segurando = 0; fase = 3; }, 250);
      };
      m.onpointerup = m.onpointercancel = e => {
        if (segurando) { clearTimeout(segurando); segurando = 0; if (e.type === 'pointerup') fase = 1; }
        else if (fase === 3) fase = 2; // a partida volta sozinha para II
      };
      m.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toques.add('ignicao'); } };
    } else { // moto: botão de partida elétrica (segurando) e pedal de partida (um chute) no mesmo canto
      $('ctl').insertAdjacentHTML('beforeend', PARTIDA);
      const b = $('partidaEletrica');
      b.onpointerdown = e => { ativa(); apertado = true; try { b.setPointerCapture(e.pointerId); } catch (x) { } };
      b.onpointerup = b.onpointercancel = () => { apertado = false; };
      b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { ativa(); soltarEm = performance.now() + 900; } }; // pelo teclado, segura por 0,9 s
      $('pedal').onclick = () => { ativa(); chute = true; };
    }

    const quebra = () => {
      quebrado = true; acimaDesde = null; pressao = 0;
      if (audio && !mudo) { // estouro: um baque grave curto
        const t = audio.currentTime, n = audio.createBufferSource(), lp = audio.createBiquadFilter(), g = audio.createGain();
        n.buffer = ruido; lp.type = 'lowpass'; lp.frequency.value = 600; g.gain.setValueAtTime(nivel * .9, t); g.gain.exponentialRampToValueAtTime(.001, t + .6);
        n.connect(lp).connect(g).connect(audio.destination); n.start(t); n.stop(t + .65);
      }
      if ($('conserto')) $('conserto').hidden = false;
    };
    if (TB && TB.limite) {
      $('luzes').insertAdjacentHTML('beforeend', '<button id="conserto" hidden>🔧 Consertar motor</button>');
      $('conserto').onclick = () => { quebrado = false; $('conserto').hidden = true; };
    }
    // regulador do som da válvula de alívio (só nos carros com turbo): abre e fecha num botão ao lado do alto-falante
    if (TB && som) {
      document.head.insertAdjacentHTML('beforeend', `<style>#alivioBtn{position:absolute;right:177px;bottom:100px;width:18px;height:18px;background:none;border:0;padding:0;color:#c9ccd0;opacity:.55;cursor:pointer;line-height:0}
#alivioBtn:hover,#alivioBtn[aria-expanded=true]{opacity:1}
#ctl #alivioReg[hidden]{display:none}
#ctl #alivioReg{position:absolute;right:120px;bottom:124px;z-index:4;background:#1b1f24ee;border:1px solid #3a4350;border-radius:8px;padding:10px 12px;font:12px system-ui,sans-serif;color:#dde;display:grid;grid-template-columns:auto 120px 3.6em;gap:6px 8px;align-items:center}
#ctl #alivioReg input[type=range]{width:120px;margin:0}#ctl #alivioReg output{min-width:0;padding-left:6px;text-align:right}
#alivioReg b{grid-column:1/-1;font-weight:600}#ctl #alivioReg div{grid-column:1/-1;display:flex;gap:6px;justify-content:flex-end;margin:4px 0 0}#ctl #alivioReg label{display:block}
#alivioReg button{font:inherit;padding:4px 8px;border-radius:6px;border:1px solid #556;background:#262b31;color:inherit;cursor:pointer}</style>`);
      // engrenagem logo acima do regulador do turbo, no canto dos controles; a telinha abre em cima dela
      $('ctl').insertAdjacentHTML('beforeend', '<button id="alivioBtn" aria-expanded="false" aria-label="Som da válvula de alívio" title="Som da válvula de alívio"><svg width="18" height="18" viewBox="-12 -12 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' +
        Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, p = (r, d) => `${(r * Math.sin(a + d)).toFixed(2)},${(-r * Math.cos(a + d)).toFixed(2)}`; return `${i ? 'L' : 'M'}${p(7.6, -.2)}L${p(10.5, -.14)}L${p(10.5, .14)}L${p(7.6, .2)}`; }).join('') + 'ZM0,-3.4A3.4,3.4 0 1 0 0,3.4A3.4,3.4 0 1 0 0,-3.4Z"/></svg></button>');
      const CAMPOS = [['vol', 'Volume', 0, 2], ['tom', 'Tom', .6, 1.6], ['dur', 'Duração', .5, 2], ['piado', 'Piado', 0, 2]];
      $('ctl').insertAdjacentHTML('beforeend', `<div id="alivioReg" hidden><b>Válvula de alívio</b>${CAMPOS.map(([k, r, a, b]) =>
        `<label for="aj_${k}">${r}</label><input id="aj_${k}" type="range" min="${a}" max="${b}" step=".05"><output id="ajO_${k}"></output>`).join('')}
        <div><button id="ajTeste">Testar</button><button id="ajPadrao">Som original</button></div></div>`);
      const poe = () => CAMPOS.forEach(([k]) => { $('aj_' + k).value = aj[k]; $('ajO_' + k).textContent = Math.round(aj[k] * 100) + '%'; });
      const grava = () => { try { localStorage[AJ_CHAVE] = JSON.stringify(aj); } catch (e) { } };
      poe();
      $('alivioBtn').onclick = () => { const abre = $('alivioReg').hidden; $('alivioReg').hidden = !abre; $('alivioBtn').setAttribute('aria-expanded', abre); };
      $('alivioReg').oninput = e => { const k = e.target.id.slice(3); if (k in aj) { aj[k] = +e.target.value; poe(); grava(); } };
      $('ajTeste').onclick = () => { ligaSom(); setTimeout(() => alivio(Math.max(.6, regulada()), true), 60); };
      $('ajPadrao').onclick = () => { aj = { ...AJ_PADRAO }; try { localStorage.removeItem(AJ_CHAVE); } catch (e) { } poe(); };
    }

    const mostra = (id, valor, passo) => { // escreve no slider e avisa o painel, só quando o número muda
      const e = $(id); if (!e) return;
      e.step = passo;
      const s = Math.min(+e.max, Math.max(0, valor)).toFixed(passo < 1 ? 1 : 0);
      if (e.value !== s) { e.value = s; e.dispatchEvent(new Event('input')); }
    };

    (function quadro(agora) {
      requestAnimationFrame(quadro);
      let pads = [];
      try { pads = [...navigator.getGamepads()].filter(Boolean); } catch (e) { } // dentro de um quadro sem permissão o navegador recusa
      const dt = Math.min(agora - ultimo, 100) / 1000; ultimo = agora;
      if (aprendendo) { aprende(pads, agora); recem = true; return; } // enquanto um comando é ligado, a simulação espera
      // comandos de um toque no controle: valem na subida (num eixo, ao passar da metade do curso)
      const on = {};
      for (const f of Object.values(TOQUES)) { on[f] = le(pads, f) > .5; if (on[f] && !antes[f] && !recem) toques.add(f); }
      antes = on;
      const alavanca = ALAVANCA[Object.keys(ALAVANCA).find(f => le(pads, f) > .5)] || 0;
      if (alavanca !== hVista && hVista !== undefined && !recem) ativa(); // ao abrir a página, a alavanca já engatada não assume o painel
      hVista = alavanca; recem = false;
      // no teclado o pedal é tudo ou nada; aqui ele desce e sobe aos poucos, como um pé. O freio vai a 78%, o máximo antes de as
      // rodas travarem em linha reta; com um pedal ou gatilho de verdade dá para passar disso e travar
      const pedal = (atual, tecla, fundo) => atual + ((seguras.has(tecla) ? fundo : 0) - atual) * Math.min(1, dt * (seguras.has(tecla) ? 3 : 8));
      acelT = pedal(acelT, SEGURAR.acel, 1); freioT = pedal(freioT, SEGURAR.freio, .78);
      const curso = x => Math.max(0, Math.min(1, x)), acelP = curso(le(pads, 'acel')), freioP = curso(le(pads, 'freio'));
      const acel = Math.max(acelP, acelT), freio = Math.max(freioP, freioT), mao = le(pads, 'mao') > .5 || seguras.has(SEGURAR.mao);
      // embreagem: pisada (além da metade do curso), solta o motor das rodas. Não é preciso pisar para trocar de marcha
      const embr = !v.automatico && (le(pads, 'embr') > .5 || seguras.has(SEGURAR.embr));
      if (toques.size || seguras.size || mao || embr || acelP > .1 || freioP > .1) ativa();
      if (!simulando) { tocaSom(0, 0, 0); tocaTurbo(0); return; }

      // câmbio em H: a marcha entra quando a alavanca muda. Se o giro passaria do limite, ou na ré andando, fica em neutro até dar
      if (toques.has('sobe') || toques.has('desce') || toques.has('re')) hFalta = false;
      if (alavanca !== hFeita) { hFeita = alavanca; hFalta = true; }
      if (hFalta) {
        if (v.automatico) { const p = alavanca > 0 ? 'D' : alavanca ? 'R' : 'N'; seletor(p); hFalta = posicao !== p; }
        else {
          const entra = !alavanca || (alavanca > 0 ? alavanca <= v.marchas.length && giro(Math.abs(um()), alavanca) < v.rpmMax + 300 : v.re && Math.abs(vx) < 1);
          marcha = entra ? alavanca : 0; hFalta = !entra;
        }
        if (hFalta) { perdaTexto = 'A marcha não entra'; perdaAte = agora + 100; }
      }
      // marchas em sequência (ré, neutro, 1ª…). Como no jogo, não reduz se o giro passaria do limite nem engata a ré andando
      if (v.automatico) {
        if (toques.has('sobe')) seletor('D');
        if (toques.has('desce')) seletor(posicao === 'N' ? 'P' : 'N');
        if (toques.has('re')) seletor('R');
        // em D: sobe quando o giro passa do ponto; reduz quando a marcha de baixo ficaria com folga abaixo dele (assim não fica indo e voltando)
        if (posicao === 'D' && agora - trocouEm > 350) {
          const era = marcha, ponto = sobeEm(acel);
          if (marcha < v.marchas.length && giro(Math.abs(um()), marcha) > ponto) marcha++;
          else if (marcha > 1 && roda(marcha - 1) < .72 * ponto) marcha--;
          if (marcha !== era) trocouEm = agora;
        }
      } else {
        if (toques.has('sobe') && marcha < v.marchas.length) marcha++;
        if (toques.has('desce')) {
          const m = marcha - 1;
          if (m > 0 ? giro(Math.abs(um()), m) < v.rpmMax + 300 : m === 0 || (v.re && Math.abs(vx) < 1)) marcha = m;
        }
        if (toques.has('re') && v.re && Math.abs(vx) < 1) marcha = -1;
      }

      // luzes
      // setas: a alavanca liga uma e desliga a outra; painéis com uma luz só para as duas (Corsa, Kadett) piscam a mesma
      for (const [t, outra] of [['setaE', 'setaD'], ['setaD', 'setaE']]) if (toques.has(t)) {
        if (luz(t)) { const on = luz(t).getAttribute('aria-pressed') !== 'true'; luz(t).set(on); if (on && luz(outra)) luz(outra).set(false); }
        else if (luz('seta')) luz('seta').click();
      }
      if (toques.has('alerta') && luz('alerta')) luz('alerta').click();
      if (toques.has('tc') && v.tc) $('tcBtn').click();
      if (toques.has('alto') && luz('alto')) luz('alto').click();
      if (toques.has('farol')) $('luz').click();
      // as luzes do freio de mão, do neutro e as do miolo acompanham a simulação só no instante em que ela muda (puxou o freio,
      // trocou de marcha, girou a chave); entre uma mudança e outra os botões dessas luzes continuam funcionando normalmente
      if (mao !== maoAntes) { maoAntes = mao; if (luz('freio')) luz('freio').set(mao); }

      // ignição e partida; girando = motor de partida acionado
      let contato, girando;
      if (v.chave) {
        // pela tecla ou pelo controle: desligado -> ignição (II) -> partida (segura a III por 0,9 s) -> com o motor funcionando, desliga
        if (toques.has('ignicao')) { if (fase < 2) fase = 2; else if (!rodando) { fase = 3; soltarEm = agora + 900; } else fase = 0; }
        if (fase === 3 && soltarEm && agora > soltarEm) { fase = 2; soltarEm = 0; }
        contato = fase >= 2; girando = fase === 3;
      } else { // moto: o contato é o miolo do próprio painel
        const ligada = () => !$('chaveBtn') || $('chaveBtn').getAttribute('aria-pressed') === 'true';
        // pela tecla ou pelo controle: liga o contato -> partida (0,9 s no botão) -> com o motor funcionando, desliga
        if (toques.has('ignicao')) { if (ligada() && !rodando) soltarEm = agora + 900; else if ($('chaveBtn')) $('chaveBtn').click(); }
        contato = ligada(); girando = contato && (apertado || agora < soltarEm);
      }
      if (!contato || morto || quebrado) rodando = false; // sem ignição ou depois da pane seca, só pega de novo dando a partida
      // o motor de partida gira o motor a uns 230 rpm; depois de 0,6 s girando, pega (se tiver combustível); no pedal, pega no chute
      if (girando && !rodando) { giraDesde = giraDesde ?? agora; if (agora - giraDesde > 600 && litros > SECO && !quebrado) { rodando = true; pegouEm = agora; } }
      else giraDesde = null;
      if (chute && contato && !rodando && litros > SECO) { rodando = true; pegouEm = agora; }
      chute = false;
      if (v.chave) {
        const estado = contato ? (rodando ? 2 : 1) : 0; // 0 desligado, 1 ignição ligada com o motor parado, 2 motor funcionando
        if (estado !== estadoAntes) {
          for (const id of v.chave.ateLigar) if (luz(id)) luz(id).set(estado === 1);
          if (!estadoAntes && estado) testeAte = agora + 3000;
          if (!estadoAntes && estado || !estado) for (const id of v.chave.teste) if (luz(id)) luz(id).set(!!estado);
          estadoAntes = estado;
          $('rpm').dispatchEvent(new Event('input')); // o giro pode não mudar (ignição com o motor parado), mas o painel precisa saber (voltímetro do Kadett)
        }
        if (testeAte && agora > testeAte) { testeAte = 0; for (const id of v.chave.teste) if (luz(id)) luz(id).set(false); }
        $('tambor').style.transform = `rotate(${FASES[fase][1]}deg)`;
        $('chaveCarro').querySelectorAll('[data-fase]').forEach((g, i) => g.classList.toggle('atual', i === fase));
        $('chaveCarro').setAttribute('aria-label', `Ignição: posição ${FASES[fase][0]}${rodando ? ', motor funcionando' : ''}`);
      } else {
        $('motorLigado').classList.toggle('on', rodando);
        $('motorLigado').title = rodando ? 'Motor funcionando' : 'Motor desligado';
      }
      toques.clear();
      const chave = contato + '|' + marcha;
      if (chave !== chaveAntes) { chaveAntes = chave; if (luz('neutro') && contato) luz('neutro').set(!marcha); }

      // combustível: quase a zero o motor engasga por uns segundos e morre; abastece-se mexendo no slider
      if (litros > SECO) { secoDesde = null; morto = false; }
      else if (!morto) { secoDesde = secoDesde ?? agora; morto = agora - secoDesde > 8000; }
      if (morto) litros = 0;
      const funciona = rodando && !morto;
      // engasgos: em fatias de 140 ms, pouco mais da metade delas sem queimar
      const engasgo = funciona && secoDesde !== null && Math.abs(Math.sin(Math.floor(agora / 140) * 12.9898) * 43758.5453) % 1 < .55;

      // direção: esterço das rodas, positivo para a esquerda. No volante o eixo manda direto nele. No analógico e no teclado, como
      // nos jogos, o esterço máximo diminui com a velocidade (o fim do curso pede o esterço da curva no limite de aderência mais
      // 8° de deriva, um pouco além do que os pneus da frente aguentam), a resposta é quadrática, para dar precisão perto do centro,
      // e as rodas viram no máximo a 40° por segundo
      let dirP = Math.max(-1, Math.min(1, le(pads, 'dir')));
      const volante = ligas.volante || (!ligas.dir && pads.some(p => EH_G29.test(p.id))); // a direção de fábrica do G29 já é de volante
      if (!volante && Math.abs(dirP) < .08) dirP = 0; // folga do analógico
      const tecla = (seguras.has(SEGURAR.esq) ? 1 : 0) - (seguras.has(SEGURAR.dirt) ? 1 : 0);
      if (volante && !tecla) esterco = dirP * v.esterco;
      else esterco += Math.max(-.7 * dt, Math.min(.7 * dt, (tecla || dirP * Math.abs(dirP)) * Math.min(v.esterco, Math.atan(L * ADER * G / Math.max(vx * vx, 1)) + .14) - esterco));

      const r = marcha ? rel(marcha) : 0, sentido = marcha < 0 ? -1 : 1;
      // logo depois de pegar, o giro sobe até o pico da partida (v.partida; sem ele, 25% acima da lenta) e volta em poucos segundos
      const lenta = v.lenta + ((v.partida || v.lenta * 1.25) - v.lenta) * Math.exp(-(agora - pegouEm) / 900);
      // corte de giro: no limite a injeção corta e só volta depois que o giro cai um pouco, então o ponteiro fica batendo no limite
      // Motor sem corte (v.semCorte, como o varetado da CG): não corta nada; perto do giro máximo as válvulas flutuam e ele vai
      // perdendo força até não subir mais
      if (v.semCorte) cortando = false;
      else if (rpm >= v.rpmMax) cortando = true; else if (rpm < v.rpmMax - (marcha && !embr ? 150 : 400)) cortando = false;
      const folego = v.semCorte ? Math.max(0, Math.min(1, (v.rpmMax - rpm) / (.05 * v.rpmMax))) : 1;
      const gas = cortando || engasgo ? 0 : acel * folego;
      if (TB) {
        // enche com o giro (entre inicio e cheio) na proporção do acelerador; com o pé fora, vácuo. Sobe devagar (o atraso do turbo)
        // e desce depressa
        const enche = Math.max(0, Math.min(1, (rpm - TB.inicio) / (TB.cheio - TB.inicio)));
        const alvo = !funciona ? 0 : acel > .05 ? -.6 * (1 - acel) + acel * regulada() * enche : -.62;
        pressao += (alvo - pressao) * Math.min(1, dt * (alvo > pressao ? 1.4 : 5));
        // tirou o pé com o turbo cheio (o acelerador caiu quase todo em menos de meio segundo): a válvula de alívio abre e despeja
        // a pressão. No teclado o pedal sobe em uns 0,3 s, por isso a comparação é com o mais fundo dos últimos instantes
        if (TB.limite && pressao > TB.limite && funciona) { acimaDesde = acimaDesde ?? agora; if (agora - acimaDesde > 1500) quebra(); } else acimaDesde = null;
        acelPico = Math.max(acel, acelPico - dt);
        if (acelPico - acel > .45 && pressao > .3) { alivio(pressao); pressao = Math.min(pressao, -.2); acelPico = acel; }
      }

      // o quadro é dividido em passos de até 4 ms: os pneus respondem depressa demais para um passo só
      const passos = Math.ceil(dt / .004) || 1, h = dt / passos;
      const esc = [[0, 0], [0, 0]]; // quanto cada eixo escorrega [no sentido da roda, de lado], na unidade em que o pico do pneu é PICO
      for (let i = 0; i < passos; i++) {
        // motor e embreagem. acoplado = giro que as rodas motrizes impõem; travada = embreagem solta, motor girando junto com elas
        const acoplado = marcha ? giro(sentido * um(), marcha) : 0;
        let motor = 0, travada = false; // motor = torque que chega ao câmbio, N·m
        // motor parado: o giro zera (ou fica nos 230 rpm do motor de partida) e o veículo segue solto, perdendo velocidade
        if (!funciona) rpm += ((giraDesde !== null ? 230 : 0) - rpm) * Math.min(1, h * (giraDesde !== null ? 14 : 4));
        // em neutro ou com a embreagem pisada o motor gira livre: sobe pelo torque que sobra e cai pelo atrito; a marcha lenta segura o giro embaixo
        else if (!marcha || embr) rpm = Math.min(v.rpmMax + 150, Math.max(Math.min(engasgo ? lenta * .5 : lenta, rpm + 6000 * h), rpm + (gas * torque(rpm) * sopro() - atrito(rpm)) / v.inercia * 30 / Math.PI * h));
        else if (acoplado >= lenta) { rpm = acoplado; motor = gas * torque(rpm) * sopro() - (1 - gas) * atrito(rpm); travada = true; }
        else if (gas > .05) { rpm = lenta * (1 + 1.8 * gas); motor = gas * torque(rpm) * sopro(); } // saída: a embreagem patina
        else rpm += (lenta - rpm) * Math.min(1, h * 5);                                    // devagar demais sem acelerar: embreagem aberta

        // pneus, um eixo por vez (modelo de bicicleta). A aceleração joga peso para trás e a freada, para a frente
        const transf = massa * ax * v.hcg / L;
        let fx = 0, fy = 0, mz = 0; // forças e momento de guinada no veículo
        for (let e = 0; e < 2; e++) {
          const carga = Math.max(0, massa * G * (e ? 1 - v.frente : v.frente) + (e ? transf : -transf));
          const c = e ? 1 : Math.cos(esterco), s = e ? 0 : Math.sin(esterco), vyE = vy + (e ? -cgT : cgF) * wz;
          const longo = vx * c + vyE * s, lado = vyE * c - vx * s; // velocidade do eixo no sentido da roda e de lado
          const den = Math.max(Math.abs(longo), 3);                // abaixo de uns 10 km/h o escorregamento deixa de ser relativo
          const kx = RIG_LONGO * (u[e] - longo) / den / ADER, ky = -RIG_LADO[e] * lado / den / ADER_LADO[e], k = Math.hypot(kx, ky);
          const forca = carga * aderencia * (k > 1e-6 ? pneu(k) / k : 1); // força por unidade de escorregamento e de aderência
          const rig = forca * RIG_LONGO / den;                // rigidez no sentido da roda, N por m/s
          // a roda tem inércia (2% da massa do veículo por eixo, vista na banda) e, com a embreagem solta, leva junto a do motor.
          // Ela é integrada de forma implícita, para o passo não precisar ser ainda menor
          const inercia = .02 * massa + (reparte[e] && travada ? reparte[e] * v.inercia * r * r / (raio * raio) : 0);
          const tracao = reparte[e] * sentido * motor * tcFator * r * RENDIMENTO / raio;
          const livre = (inercia * u[e] + h * (tracao + rig * longo)) / (inercia + h * rig);
          // freios: no fundo pedem 1,15 g, mais do que os pneus dão, e sem ABS a roda trava; o freio de mão age atrás
          const freada = h * (freio * massa * G * 1.15 * (e ? 1 - v.freioDiant : v.freioDiant) + (e && mao ? massa * 4 : 0)) / (inercia + h * rig);
          u[e] = Math.abs(livre) <= freada ? 0 : livre - Math.sign(livre) * freada;
          if (v.abs && freada > 0 && Math.abs(longo) > 1.5) { const min = .9 * PICO * den / RIG_LONGO; u[e] = longo > 0 ? Math.max(u[e], longo - min) : Math.min(u[e], longo + min); }   // ABS
          const fLongo = rig * (u[e] - longo), fLado = ADER_LADO[e] * forca * ky;
          const lateral = fLongo * s + fLado * c;
          fx += fLongo * c - fLado * s; fy += lateral; mz += (e ? -cgT : cgF) * lateral;
          esc[e] = [RIG_LONGO * (u[e] - longo) / den / ADER, ky];
        }
        // controle de tração/estabilidade: mede o quanto as motrizes patinam e o quanto a traseira escapa e corta o torque na medida
        if (tcLigado) {
          const patina = Math.max(...[0, 1].filter(e => reparte[e]).map(e => esc[e][0] * sentido)), escapa = Math.abs(esc[1][1]);
          const alvo = Math.max(0, Math.min(1, 1 - (patina - .7 * PICO) / (.35 * PICO))) * Math.max(0, Math.min(1, 1 - (escapa - .75 * PICO) / (.4 * PICO)));
          tcFator += (alvo - tcFator) * Math.min(1, h * (alvo < tcFator ? 40 : 6));
        } else tcFator = 1;
        // arrasto do ar e resistência à rolagem (esta some suave perto de parar)
        const f = fx - .5 * AR * v.cxA * Math.abs(vx) * vx - .013 * massa * G * Math.max(-1, Math.min(1, vx / .5));
        ax += (f / massa - ax) * Math.min(1, h * 20);
        const vxNovo = vx + (f / massa + wz * vy) * h;
        vy += (fy / massa - wz * vx) * h; wz += mz / guinada * h; vx = vxNovo;
      }

      // perda de aderência: roda travada pelo freio com o veículo andando, ou pneu escorregando além do pico
      const anda = Math.hypot(vx, vy) > 1.5;
      const perda = anda && u.some((x, e) => !x && (freio > .05 || (e && mao))) ? 'Rodas travadas'
        : !anda && Math.abs(um()) < 1.5 ? ''
        : tcLigado && tcFator < .93 ? 'Controle de tração'
        : Math.max(...[0, 1].filter(e => reparte[e]).map(e => esc[e][0] * sentido)) > 1.15 * PICO ? 'Patinando'
        : Math.abs(esc[1][1]) > 1.15 * PICO ? 'Saindo de traseira' : Math.abs(esc[0][1]) > 1.15 * PICO ? 'Saindo de frente' : '';
      if (perda) { perdaTexto = perda; perdaAte = agora + 400; }
      $('aviso').textContent = quebrado ? 'Motor quebrado: pressão demais' : morto ? 'Sem combustível' : secoDesde !== null ? 'Combustível acabando' : !rodando ? (contato ? 'Motor parado' : 'Ignição desligada') : agora < perdaAte ? perdaTexto : '';

      // consumo: proporcional à potência que o motor entrega mais a que ele gasta para girar (rendimento de 33%, gasolina);
      // engatado e com o acelerador solto a injeção corta. O seletor "Tempo" acelera o consumo junto com o hodômetro
      if (funciona && !(gas < .02 && marcha && rpm > v.lenta * 1.6))
        litros = Math.max(0, litros - (gas * torque(rpm) * sopro() + .6 * atrito(rpm)) * rpm * Math.PI / 30 / (.33 * 43e6 * .745) * dt * $('mult').value);

      // o velocímetro lê a roda dianteira (nos carros, a saída do câmbio; na moto, o cubo): patinando ou travada, é ela que ele mostra
      // som: motor funcionando no volume cheio; só o motor de partida girando, mais baixo; parado, mudo
      tocaSom(rpm, cortando || engasgo ? 0 : acel, rpm < 60 ? 0 : funciona ? 1 : .5); // sem corte, o som não cai no giro máximo
      mostra('comb', litros / porUnidade, .1); mostra('rpm', rpm, 10); mostra('vel', Math.abs(u[0]) * 3.6, .1);
      if (TB) { tocaTurbo(funciona ? 1 : 0); const e = $('turbo'), s = pressao.toFixed(2); if (e && e.value !== s) { e.value = s; e.dispatchEvent(new Event('input')); } }
      mostra('tps', acel * 100, 1);
      $('marcha').textContent = v.automatico ? posicao : marcha > 0 ? marcha : marcha ? 'R' : 'N';
    })(ultimo);
  }

  /**
   * Campo "Quilometragem" nos controles: le() devolve o hodômetro total do painel, em km, e poe(km) muda. Depois que o usuário põe um
   * valor, ele fica gravado no navegador, um por pasta de painel, e segue contando do ponto em que parou. Devolve a função que repõe o
   * valor gravado (para o Reset dos painéis).
   */
  function hodometro(le, poe, max = 999999) {
    const chave = 'km ' + decodeURIComponent(location.pathname.split('/').slice(-2, -1)[0]);
    document.getElementById('mult').closest('label').insertAdjacentHTML('afterend',
      `<label>Quilometragem <input id="km" type="number" min="0" max="${max}" step="1" style="width:7.5em;font:inherit;color:inherit;background:#0b0d10;border:1px solid #3a4350;border-radius:4px;padding:2px 6px"> km</label>`);
    const campo = document.getElementById('km');
    let visto = -1, meu = false; // meu: o usuário já pôs um valor, então ele é gravado
    const grava = () => { if (meu) try { localStorage[chave] = le().toFixed(1); } catch (e) { } };
    const repoe = () => { let k = null; try { k = localStorage[chave]; } catch (e) { } if (k >= 0 && k <= max + 1) { meu = true; poe(+k); } };
    repoe();
    campo.onchange = () => {
      const k = Math.min(max, Math.max(0, Math.floor(+campo.value))); if (campo.value !== '') { meu = true; poe(k); }
      visto = -1; grava();
    };
    campo.onkeydown = e => { if (e.key === 'Enter') campo.blur(); }; // o blur grava e devolve o teclado à direção
    setInterval(() => { if (le() >= max + 1) poe(le() % (max + 1)); const k = Math.floor(le()); if (k === visto || campo === document.activeElement) return; visto = k; campo.value = k; grava(); }, 200);
    addEventListener('pagehide', grava);
    return repoe;
  }

  return { ligar, hodometro };
})();

// Motor sintetizado em tempo real (opção "Sintetizado" do som): um pulso de gás por abertura de escape de cada cilindro, na ordem de
// ignição do motor (motores/*.mr), mais forte com o acelerador e com uma pequena variação a cada ciclo; um passa-baixa que abre com o
// giro, o ruído do ar que acompanha os pulsos, o eco do tubo e o corte da média. Depois disso vem a resposta ao impulso do escapamento
// do Engine Simulator (ConvolverNode). O timbre de cada motor foi ajustado contra as gravações por motores/sintese.py, que tem a mesma conta.
const MOTOR_DSP = `class Motor {
  constructor(fs, p) {
    this.fs = fs; this.p = p; this.th = 0; this.rpm = 0; this.carga = 0; this.forca = 0; this.alvo = { rpm: 0, carga: 0, forca: 0 }; this.i = 0;
    this.tremor = p.cil.map(() => 0); this.lp = [0, 0, 0, 0]; this.en = [0, 0, 0, 0]; this.hn = [0, 0]; this.dc = [0, 0];
    this.eco = new Float32Array(Math.max(1, Math.round(p.tubo * fs / 1000))); this.ie = 0; this.c = this.coef(1000); this.cen = this.coef(300);
    this.an = Math.exp(-2 * Math.PI * 1800 / fs); this.ad = Math.exp(-2 * Math.PI * 20 / fs); this.sr = Math.exp(-1 / (fs * .03)); this.sc = Math.exp(-1 / (fs * .05));
  }
  coef(fc) { const w = 2 * Math.PI * Math.min(fc, this.fs * .45) / this.fs, a = Math.sin(w) / (2 * .7071), c = Math.cos(w), a0 = 1 + a; return [(1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0, -2 * c / a0, (1 - a) / a0]; }
  gauss() { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); }
  render(out) {
    const p = this.p, fs = this.fs, A = this.alvo, L = this.lp, E = this.en, H = this.hn, D = this.dc, en = this.cen, cil = p.cil;
    for (let i = 0; i < out.length; i++) {
      this.rpm = A.rpm + (this.rpm - A.rpm) * this.sr; this.carga = A.carga + (this.carga - A.carga) * this.sc; this.forca = A.forca + (this.forca - A.forca) * this.sc;
      if (this.i++ % 64 === 0) this.c = this.coef(Math.max(60, p.fc * Math.pow(Math.max(this.rpm, 1) / 3000, p.alfa)));
      const c = this.c, dth = this.rpm * 6 / fs; let x = 0;
      for (let k = 0; k < cil.length; k++) {
        const d = ((cil[k][0] + p.evo + this.tremor[k] - this.th) % 720 + 720) % 720;
        if (d < dth) { x += cil[k][1] * (p.b0 + (1 - p.b0) * this.carga) * (1 + p.var * this.gauss()) * this.forca * Math.pow(p.giroRef / Math.max(this.rpm, 300), .7); this.tremor[k] = p.jit * this.gauss() * this.rpm * 6 / 1000; }
      }
      this.th = (this.th + dth) % 720;
      const y = c[0] * x + c[1] * L[0] + c[2] * L[1] - c[3] * L[2] - c[4] * L[3]; L[1] = L[0]; L[0] = x; L[3] = L[2]; L[2] = y;
      const ax = Math.abs(x), e = en[0] * ax + en[1] * E[0] + en[2] * E[1] - en[3] * E[2] - en[4] * E[3]; E[1] = E[0]; E[0] = ax; E[3] = E[2]; E[2] = e;
      const r = (Math.random() * 2 - 1) * 1.732, h = this.an * (H[1] + r - H[0]); H[0] = r; H[1] = h;
      let v = y + h * e * p.ruido;
      if (p.g) { v += p.g * this.eco[this.ie]; this.eco[this.ie] = v; this.ie = (this.ie + 1) % this.eco.length; }
      const o = this.ad * (D[1] + v - D[0]); D[0] = v; D[1] = o;
      out[i] = o * p.ganho;
    }
  }
}`;
