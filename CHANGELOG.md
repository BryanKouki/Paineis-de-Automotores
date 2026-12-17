# Changelog

## 1.6.1

### Mudanças

- **Carros de verdade nos painéis próprios.** Cada painel da linha Kouki dirige agora o carro que ele representa, com potência, torque, giro, relações de câmbio, pneus, peso e tração da ficha: o Super é um Lamborghini Huracán EVO (V10 aspirado de 640 cv, dupla embreagem de 7 com as relações do Audi R8 V10, tração integral), a Berlinetta uma Ferrari 458 Italia (V8 aspirado de 9 mil rpm), o Cullinan um Rolls-Royce Cullinan (V12 biturbo, automático de 8, integral), o Autobahn, o Cup 90s e o TC450 um VW Golf GTI, o Diesel uma Toyota Hilux 2.8, o Telemetry e o Fighter Jet um Subaru WRX STI (boxer turbo, integral), o Cup um Porsche 911 GT3 Cup, o CS2 um Honda Civic Type R EK9, o Muscle um Chevelle SS 454 de 1970 e o Pé-de-Boi um Fusca 1200.
- **Som do motor de cada carro.** No som sintetizado, cada motor tem a ordem das explosões e o timbre dele: V10, V8 de virabrequim plano (Ferrari) e cruzado (muscle car), V12, boxer Subaru, boxer a ar do Fusca, seis cilindros contrapostos, diesel e VTEC. Nesses carros o som abre no Sintetizado, sem a opção Gravado, que era a gravação de outro motor; o Engine Simulator ao vivo abre o motor do próprio carro.
- **Relações de câmbio das réplicas.** Corsa, Corsa GT Spec e Astra estavam com as mesmas relações; agora usam as das caixas Opel deles (F15 no Corsa, F17 no Astra 2.0).
- **Tração integral, controle de tração e ABS.** A simulação passa a repartir o torque entre os eixos nos carros de tração integral e ganha o controle de tração e estabilidade, que corta o torque quando a roda patina ou a traseira escapa. Ele vem ligado e desliga no botão TC ao lado da marcha ou na tecla T, como num carro normal. Os carros modernos têm ABS, e a aderência dos pneus muda com o carro: de slick a pneu diagonal dos anos 70.

## 1.6

### Novo

- **Linha Kouki: quatro painéis novos**, em tela cheia no formato 1280×480 e com os textos em inglês:
  - **Cup 90s:** carro de copa dos anos 90, com relógios de corrida de aro preto numa chapa de alumínio pintada de cinza, presa por presilhas. O conta-giros é grande e vem girado, com o 8 mil para cima. Tem ainda mistura (wideband), turbo e pressão do combustível em PSI, voltímetro e nível de combustível. As lâmpadas de óleo, injeção e temperatura ficam na chapa, e a luz de troca acende a 6 mil rpm.
  - **Muscle:** muscle car do começo dos anos 70, com o painel do Chevelle SS 1970 como referência. O painel é de plástico preto com grão de couro, com três copos fundos de aro cromado:
    - conta-giros até 7 mil, com vermelho a partir de 5.500;
    - velocímetro até 200 km/h, com hodômetro de rolinhos;
    - combustível com as luzes de aviso.
    Nas pontas ficam quatro relógios auxiliares (volts, água, pressão do óleo em PSI e temperatura do óleo), e as setas, o farol alto e o freio de mão ficam em copinhos entre os copos.
  - **Super:** a tela de um superesportivo italiano de hoje. O giro vem em blocos num arco, até 8 mil, com o vermelho a partir de 6 mil, e a marcha é grande e vazada. As barras listradas mostram temperatura e pressão do óleo, combustível e água. Embaixo ficam duas faixas brancas: numa, parcial, hodômetro, bateria e ar da admissão; na outra, a velocidade. Também mostra pressão do coletor e mistura, e o acelerador aparece em faixas no meio.
  - **Fighter Jet:** cockpit de caça a jato, com o F-14 como referência e tudo o que a Ghost recebe do carro. Os instrumentos ficam em caixas pretas aparafusadas numa chapa cinza:
    - velocímetro até 240 km/h e conta-giros até 8 mil, com vermelho a partir de 7 mil;
    - turbo, bateria, acelerador e combustível em relógios pequenos;
    - fitas verticais de temperatura (água e óleo) e de pressão (óleo e combustível).
    No meio fica uma tela verde com a marcha, a pressão do coletor, a mistura (AFR e lambda), o avanço da ignição, o ar da admissão e a pressão da água. Dos lados dela ficam duas colunas de lâmpadas de vidro, e embaixo, os contadores de tambor do parcial e do total. Também virou skin da Ghost.
- **Mostradores de injeção: TecnoComb TC450.** Seção nova no seletor, com o mostrador de injeção e datalogger redesenhado em cima da foto. A faixa do giro engrossa do amarelo ao vermelho, e a marcha e a velocidade aparecem grandes. Mostra também odômetro e parcial, temperatura do motor e do ar e sonda geral. A pressão do óleo e a do combustível aparecem em barras verticais de 0 a 8 bar, junto com o tanque, a posição do acelerador (TPS) e o estado do motor: verde só com o motor girando (a partir de 300 rpm) e vermelho com aviso, temperatura alta ou pouca pressão de óleo. A tela tem 1280 × 480, o tamanho da Ghost, e os textos ficam em português, como no aparelho. Ele se dirige como os outros e também virou skin da Ghost.
- **Som do motor sintetizado em tempo real.** Ao lado do volume há a escolha entre **Gravado**, os trechos gravados no Engine Simulator, como antes, e **Sintetizado**. No sintetizado, o som é gerado na hora a partir da ordem de ignição de cada motor: um pulso de gás por cilindro, mais forte com o pé no acelerador, que passa pelo mesmo escapamento do Engine Simulator. Assim o som muda com o acelerador, e não só com o giro, e cada motor tem o timbre ajustado contra a sua gravação. O Kouki Muscle e o Metal Maniacs soam como V8. A escolha fica gravada no navegador.
- **Engine Simulator ao vivo.** Terceira opção de som, para o programa aberto pelo executável: ele abre o Engine Simulator minimizado com o motor do painel e manda para ele o giro, o acelerador, a ignição e o volume, 20 vezes por segundo. O dinamômetro do simulador segura o motor no giro do painel, e o som sai do simulador em tempo real. O Engine Simulator vem na pasta `engine-sim`, compilado a partir do código aberto dele (licença MIT) com duas mudanças: escuta o painel só dentro do próprio computador e não manda nada para o Discord. Ao sair do painel, ele fecha.
- **Os quatro se dirigem** pelo teclado, controle ou volante, como os outros: o Cup 90s com um turbo alemão, o Muscle com um V8 novo (câmbio de 4 marchas, corte a 6 mil rpm), o Super com o superesportivo e o Fighter Jet com o turbo de pista.

### Mudanças

- **Volante Logitech G29 completo.** No PC, com a chave de plataforma do volante em PS4 (a posição que a Logitech indica para PC), a direção (já como volante, com o esterço direto), as borboletas e a alavanca em H saem ligadas, com ou sem o G HUB. Se a chave estiver em PS3, em que o volante se passa por um Driving Force GT sem embreagem nem alavanca, a lista de comandos abre e avisa para mudar. Na primeira vez que o volante é conectado, abre um passo a passo que liga o resto, um comando de cada vez: direção, acelerador, freio, embreagem, borboletas, cada marcha e a ré, ignição, freio de mão, setas e faróis. Os pedais são aprendidos pelo próprio pedal, então funcionam em qualquer modo e driver. Cada passo pode ser pulado, e o passo a passo serve para qualquer volante (botão "Configurar passo a passo" na lista de comandos).
- **Simulação:** o carro simulado passa a mandar também a mistura (AFR), a pressão do coletor (MAP), a posição do acelerador e o avanço da ignição para os painéis que mostram esses valores.

## 1.5

### Novo

- **Linha Kouki: 12 painéis próprios.** São desenhos do projeto, não cópias de um carro, em tela cheia no formato 1280×480 e com os textos em inglês:
  - **Berlinetta:** superesportivo de cinco mostradores, com o conta-giros amarelo no meio até 9 mil rpm e o velocímetro até 320 km/h, turbo, temperatura e pressão do óleo, água e combustível.
  - **Cullinan:** carro de luxo, com dois mostradores grandes e um visor no meio com marcha, velocidade, óleo e bateria.
  - **Autobahn:** turbo alemão, em duas versões: a de ponteiros, com um visor no meio, e a digital, de tela azul com dois mostradores.
  - **Arc:** digital, com o giro num arco que enche até 8 mil rpm, a velocidade no meio e quatro medidores em volta.
  - **Diesel:** picape a diesel com turbo e conta-giros até 5 mil rpm, em duas versões: a de ponteiros, com iluminação âmbar, e a digital.
  - **Telemetry:** 16 medidas na mesma tela (turbo, sonda, acelerador, pressões, temperaturas, bateria), com o giro em barra e luzes de troca.
  - **Cup:** carro de corrida, com a marcha grande, cronômetro de volta, pressão dos pneus e luzes de troca que fecham das pontas para o meio.
  - **CS2:** cristal líquido âmbar, com o giro numa faixa de listras e a velocidade e a marcha em números grandes.
  - **Offroad:** jipe 4×4 a gasolina ou a diesel, com a inclinação do carro e a tração, em duas versões: Retro, de ponteiros, e Modern, em tela.
  - **125cc:** cara de moto popular, com as lentes NEUTRAL, TURN e HI-BEAM, o combustível em leque e a velocidade na escala de um carro, sem conta-giros.
  - **Pé-de-Boi:** o carro pelado, só com o velocímetro e um marcador de combustível do mesmo tamanho.
  - **Natal:** pisca-pisca em volta dos mostradores e uma árvore cuja estrela acende na hora de trocar de marcha.
- **Acceleracers: Teku e Metal Maniacs.** Dois painéis de fã das equipes da série Hot Wheels AcceleRacers: o Teku, azul, com marcador de turbo e a luz do nitro; o Metal Maniacs, com aros de metal, chamas na face, pressão do óleo, voltímetro e temperatura.
- **Os painéis novos também se dirigem**, pelo teclado, controle ou volante, como as réplicas: ignição e partida, marchas, setas, faróis, consumo e som. Cada um é ligado a um carro inventado com a cara dele (do popular ao superesportivo, da picape a diesel ao carro de corrida). Turbo, pressão e temperatura do óleo, água e bateria acompanham o motor, e o farol acende a face dos mostradores. Mexer num controle com o mouse devolve o comando aos controles.
- **Câmbio automático.** No Vectra Elite, no Kouki Cullinan e no Kouki Offroad Modern as marchas trocam sozinhas: cedo com o pé leve, perto do limite de giro com o pé no fundo, e reduzindo ao pisar ou frear. No canto da janela aparece P, R, N ou D. Subir marcha (E ou ✕) põe em D; descer marcha (Q ou □) põe em N e, de novo, em P; a ré (R ou △) e o P só entram com o carro parado. No Offroad Modern os botões P, R, N e D do painel também valem.
- **Câmbio em H do volante.** A alavanca engata direto a marcha em que está, e no meio fica o neutro. No Logitech G29 a alavanca (Driving Force Shifter) e as borboletas já saem ligadas; em outros câmbios, cada posição é ligada na lista de comandos. Se o giro fosse passar do limite, ou na ré andando, a marcha não entra: aparece "A marcha não entra" e o carro fica em neutro até dar. Nos automáticos, qualquer marcha da alavanca põe em D, o meio é N e a ré é R.
- **Quilometragem à sua escolha.** O campo "Quilometragem", ao lado de "Tempo", muda o hodômetro total do painel. O valor fica gravado no navegador, um para cada painel, e continua contando de onde parou na próxima vez que ele for aberto. Aparece em todos os painéis que mostram a quilometragem total (o Cup, o CS2 e os Acceleracers não mostram).
- **Seletor em seções:** Réplicas, Linha Kouki e Acceleracers, com uma imagem de cada painel novo.
- **Nissan Silvia S15 (Spec S e Spec R).** Painel novo nas três versões: original com a carcaça (capa preta com a lente, placa prateada com o degrau embaixo e os bolsões escuros dos lados, engates e abas de fixação), com as peças renderizadas com o material das fotos, Dashboard e Dashboard com multimídia. Desenhado das medidas tiradas das fotos do painel (endireitadas pelos aros dos mostradores e cruzadas entre si) e conferido devolvendo o desenho para cima da foto: velocímetro 0–180 e conta-giros 0–9 (x1000) com as escalas do original, que são mais apertadas no começo (0 a 3 mil rpm e 0 a 20 km/h); faixa vermelha de 7.200 a 8.900 rpm com o traço do 8 cortando a faixa; combustível e temperatura no mesmo mostrador, cada um com o seu eixo, e as 6 luzes em volta (ABS, freio, bateria, óleo, injeção e reserva); 6 luzes nos casulos cromados de cima (porta, setas, cinto, farol alto e AIR BAG); ponteiros como os do carro, lâmina vermelha até a borda, capa preta com contrapeso e parados no pino antes do zero.
- **Iluminação do Silvia.** Como no carro à noite: a face fica cinza, e acendem em laranja os números, os traços e tudo o que é impresso nela; os ponteiros brilham vermelho-alaranjado e os visores ficam lilás claro.
- **Visores do Silvia.** No velocímetro, total e parcial (o botão entre o velocímetro e o conta-giros troca um pelo outro; segurado por um segundo, zera o parcial); no conta-giros, o relógio, com a hora do computador.
- **Spec S e Spec R na simulação**, à escolha em "Versão" nos controles (fica gravada no navegador). Spec S: SR20DE aspirado de 165 cv e 19,6 kgfm, câmbio de 5 marchas, 1.240 kg, pneus 195/55 R15, corte a 7.400 rpm. Spec R: SR20DET de 250 cv e 28 kgfm com o turbo de fábrica (0,8 bar, enche a partir de 2.800 rpm e fica cheio a 4.000), câmbio de 6 marchas, 1.250 kg, pneus 215/45 R17, corte a 7.500 rpm. Os dois com tração traseira e tanque de 65 L. Na ignição acendem bateria, óleo e injeção até o motor pegar, e ABS e airbag fazem o teste; a reserva acende sozinha abaixo de uns 8 litros. Na multimídia o velocímetro fica à esquerda e o conta-giros à direita, como no carro, e a mensagem é do piloto Keiichi Tsuchiya.
- **Turbo de fábrica no Spec R**, diferente do GT Spec: pressão fixa, sem regulador nem quebra do motor; o assobio da turbina é mais baixo e mais grave, e a válvula de alívio recircula o ar, então ao tirar o pé se ouve só um sopro curto, sem o piado. A engrenagem de ajuste do som da válvula continua lá, e "Som original" volta a esse som de fábrica.
- **Som do Silvia**, gravado no Engine Simulator com um motor montado para cada versão (`motores/silvia_sr20de.mr` e `motores/silvia_sr20det.mr`); no Spec R o turbo é sintetizado por cima.
- **Logos do Silvia** no menu: o emblema "Silvia" e os emblemas spec S e spec R.

### Mudanças

- **Réplicas com o material do painel de verdade.** Faces, aros, janelas, visores, placas e carcaças das réplicas (o Corsa GT Spec mudou à parte, abaixo) deixaram de ser desenho chapado: cada peça agora tem relevo, e a sombra, a quina clara e o brilho saem da luz batendo nela, com a cor e o acabamento tirados das fotos de cada painel (acetato impresso liso e fosco, plástico texturizado, plástico preto brilhante, cromado só onde o original tem). Os ponteiros ganharam volume, e a sombra deles cai sempre para baixo. Vale de dia e com a iluminação acesa, nas três versões. Escalas, números, luzes e funcionamento continuam os mesmos, com os acertos abaixo, conferidos lado a lado com as fotos:
  - **Corsa:** mostradores nivelados e simétricos (a foto que serviu de medida era um pouco torta); a carcaça tem a borda da lente e as travas de cima.
  - **Astra:** traços mais curtos e números no tamanho do original, sem encostar neles; corte de baixo dos mostradores, janela do meio com os cantos arredondados e contorno da carcaça sem ondulações; símbolos do motor frio, da anomalia e do indicador de troca de marcha refeitos da imagem de referência.
  - **Kadett:** mostradores nivelados e na mesma altura; disco do eixo embaixo do ponteiro; blocos da faixa vermelha e traços brancos nas medidas da foto; a janela do meio, com temperatura e combustível, é uma só, com a fresta no centro; a carcaça tem as orelhas com parafuso, a etiqueta e as emendas da chapa.
  - **Vectra B:** placa prateada fosca com as janelas fundas, capa serrilhada nos ponteiros, base dos pinos em relevo e visor escuro quando apagado; a vírgula do parcial não encosta mais no algarismo.
  - **Vectra Elite:** parede inclinada entre o aro e a face, ponteiro vermelho por cima do disco do eixo, com a ponta de trás preta, e blocos cinza separados entre os traços.
  - **CG 125:** aro de plástico preto brilhante com o assento da lente, ponteiro inteiro por cima do disco do eixo, parafusos maiores, algarismos do hodômetro no tamanho da foto (o último, preto no tambor branco) e lentes um pouco mais estreitas.
- **Vectra Elite:** na simulação ele tinha câmbio manual de 5 marchas; agora é automático de 4, como na ficha técnica do 2.4.
- **Corsa GT Spec redesenhado.** Agora é uma peça só: os três mostradores dividem o mesmo colar, e as telinhas soltas viraram dois visores de LCD que acompanham a curva dos mostradores, com as luzes em duas réguas fumês embaixo e as setas em cima, no meio. A rotação e o turbo ficam num visor dentro do conta-giros, e a velocidade e os hodômetros num igual dentro do velocímetro. Vale para a Dashboard e para a Dashboard com multimídia.
- **LEDs do conta-giros do GT Spec:** a coroa segue o giro e liga e desliga no botão "LEDs do conta-giros". O painel abre com ela desligada: os LEDs ficam apagados, mas dá para vê-los.
- **Corsa GT Spec:** a partir de 100 mil km o total aparece sem a casa decimal, para não encostar na palavra TOTAL.
- **Corsa:** a luz das setas agora é verde, medida na foto da lente acesa; era verde-água. O mesmo no GT Spec.
- **Corsa, Astra e Corsa GT Spec:** o farol alto e a engrenagem das luzes de câmbio e de eletrônica seguem a tabela de símbolos de painel usada no Kadett, com os cinco fachos e a lente de fundo curvo.
- **Som sem cliques:** o `motores/montar.py` agora tira da gravação os degraus que o Engine Simulator solta quando atrasa (cada um soava como um clique), refaz os picos que ele corta (topos retos, que soam ásperos) e descarta os laços cuja emenda não fecha (batiam a cada volta). Os sons dos outros painéis continuam os de antes; para limpá-los é só rodar o `montar.py` de novo numa gravação deles.
- **Turbo por veículo:** o volume e o tom do assobio e o som de fábrica da válvula de alívio agora podem ser de cada carro (`turbo.assobio`, `turbo.tom` e `turbo.alivio` no `controle.js`). O GT Spec continua igual.
- **Marcadores do Kadett alinhados:** temperatura e combustível (e, na versão completa, voltímetro e óleo) agora são espelhados, com as cinco marcas e os símbolos na mesma altura dos dois lados, como na foto do painel verdadeiro. As marcas amarelas viraram cunhas, e os ponteiros pequenos ficaram mais curtos e param no meio das marcas.

### Observações

- Os carros da linha Kouki e dos Acceleracers são inventados: potência, peso, câmbio e pneus são valores típicos de cada tipo de carro. O som é o dos motores já gravados para as réplicas, o mais parecido com cada um.
- Nos painéis novos as letras vêm do Google Fonts; sem internet, aparecem com as fontes do computador.
- Na linha Kouki e nos Acceleracers há só a versão em tela, sem carcaça e sem multimídia.
- Os desenhos da árvore, dos presentes, do azevinho e das luzes do Kouki Natal vêm do [Vecteezy](https://www.vecteezy.com) (Vecteezy.com). Hot Wheels AcceleRacers, Teku e Metal Maniacs são da Mattel; projeto de fã, sem vínculo.
- As relações do câmbio automático e do diferencial do Vectra Elite são estimadas; não foram conferidas em manual.
- As relações de câmbio e de diferencial do Silvia são as que se costuma citar para cada versão; não foram conferidas em manual.
- A luz de porta aberta do Silvia usa o símbolo do Vectra (porta vista de lado); no painel do S15 é um carro visto de cima com as portas abertas.
- O lado direito da carcaça do Silvia é o esquerdo espelhado.
- O emblema spec R do menu foi montado com o "spec." do emblema spec S (em prata) e o R vermelho da foto do emblema spec R: na foto, as letras cromadas se confundem com o fundo branco.

## 1.4

### Novo

- **Chevrolet Vectra B CD Challenge (2.2 16V).** Painel novo nas três versões: original com a carcaça (a placa sob a lente transparente, com a vedação de borracha em cima, o rebaixo de baixo e as abas de fixação), Dashboard e Dashboard com multimídia. Conta-giros 0–7 (x1000) com as escalas do mostrador original, velocímetro 0–260 com a coroa de blocos e os números pequenos do 10 ao 50, temperatura e combustível na mesma janela; visor de cristal líquido com o parcial em cima e o total embaixo, e o pino de zerar o parcial (clique nele); 16 luzes-espia, o VEL MAX e a luz da reserva; setas sobre o velocímetro; iluminação âmbar.
- **Vectra B na simulação.** 138 cv, 20,7 kgfm, 1.345 kg, pneus 205/55 R16 e tanque de 57 L, da ficha técnica; corte de giro a 6.500 rpm e marcha lenta a 850 rpm. Na ignição acendem bateria, óleo e injeção até o motor pegar, e ABS, controle de tração, airbag e reserva fazem o teste. Som gravado no Engine Simulator com um motor montado para ele (`motores/vectra_22_16v.mr`). Na multimídia, os mostradores e as faixas de luzes vão em pedaços para os lados, e a mensagem é do piloto Ingo Hoffmann.
- **Chevrolet Vectra Elite (2.4 16V FlexPower).** Painel novo, em tela, com a Dashboard e a Dashboard com multimídia: aros cromados e mostradores pretos, conta-giros, velocímetro, temperatura e combustível, visor com o parcial em cima e o total embaixo, em algarismos de 7 segmentos iguais aos do Astra, 10 luzes-espia e iluminação âmbar. Na simulação: 146 cv, 23,2 kgfm, 1.430 kg, pneus 215/50 R17 e tanque de 60 L, da ficha técnica, e corte de giro a 6.500 rpm. Som gravado no Engine Simulator com um motor montado para o Elite (`motores/vectra_elite_24_16v.mr`).
- **Corsa GT Spec.** Painel novo de um Corsa preparado, em tela, com a Dashboard e a Dashboard com multimídia: coroa de LEDs no conta-giros, turbo, marcha, shift light que acende a 6.000 rpm e telinhas de LCD com pressão do óleo e do combustível, sonda, temperaturas, TPS, bateria e avanço; a luz da reserva (vermelha) e a de temperatura alta (piscando); iluminação âmbar. Abre com os hodômetros e o tanque zerados e o motor a 95 °C.
- **Turbo.** O GT Spec é um Corsa 1.6 8V com turbo regulado em 1,3 bar, que começa a encher a 2.500 rpm e fica cheio a 4.000, com o atraso de um turbo de verdade (sobe devagar, cai depressa); com o pé fora vai a vácuo, e com pressão o torque passa do dobro. A pressão se regula de 0,3 a 3 bar no regulador **KOUKI**, no canto dos controles (arrastar em volta, rodinha do mouse ou setas), desenhado como um regulador manual de alumínio, com a pressão escolhida embaixo dele. Passar de 2,3 bar por mais de um segundo e meio quebra o motor: ele apaga com um estouro, o aviso "Motor quebrado" aparece e o motor só pega de novo depois do botão "Consertar motor". As telinhas que o simulador não mede (pressões, sonda, temperaturas, bateria e avanço) saem do giro, do turbo e do acelerador.
- **Som do turbo.** Sintetizado no painel, por cima do som do motor (gravado com `motores/corsa_gt_spec.mr`: o 1.6 com comando mais bravo, admissão e escape mais livres e corte a 6.800 rpm): o assobio da turbina, que sobe com a pressão, e a válvula de alívio ao tirar o pé com o turbo cheio, com o espirro de ar e o piado da válvula, mais alto e mais longo quanto mais pressão havia. O som da válvula se ajusta na engrenagem acima do regulador (volume, tom, duração e piado, com um botão para testar); o ajuste fica gravado para cada painel, e "Som original" volta ao padrão.
- **Setas separadas e pisca-alerta.** No Astra, no Vectra B, no Vectra Elite e no Corsa GT Spec, que têm uma luz para cada seta, os botões "Seta esquerda", "Seta direita" e "Pisca-alerta" substituem o "Setas". No teclado, A e D ligam cada seta (ligar uma desliga a outra, como a alavanca) e H liga o pisca-alerta; no controle, o pisca-alerta é o botão Share. No Corsa e no Kadett, que têm uma luz só para as duas setas, nada muda.
- **Logos dos painéis novos** no menu: os emblemas VECTRA, 2.2 16V e challenge, os do Vectra Elite (VECTRA, ELITE e FLEXPOWER) e o GT spec do Corsa.

### Mudanças

- **Corsa:** a bomba do combustível agora é o símbolo do painel (decalcado), e continua acendendo em vermelho quando o ponteiro entra na faixa vermelha; o símbolo da eletrônica, na fenda de cima, ficou centrado no espaço dele.
- **Kadett:** som do motor regravado, sem os picotes: o gravador agora usa um buffer maior e não perde mais pedaços da captura enquanto o Engine Simulator ocupa o processador.

### Observações

- As relações de câmbio e de diferencial do Vectra B e do Vectra Elite são as que se costuma citar ou estimadas; não foram conferidas em manual.
- A foto do painel inteiro do Vectra B corta a ponta direita: o lado direito da carcaça é o esquerdo espelhado.
- O Vectra Elite e o Corsa GT Spec ainda não têm a versão com a carcaça.
- O Engine Simulator não tem turbo: o som do motor do GT Spec é aspirado, e o turbo é sintetizado por cima.

## 1.3

### Novo

- **Chevrolet Kadett GLS 98 (2.0 MPFI).** Painel novo nas três versões: original com a carcaça, Dashboard e Dashboard com multimídia. Velocímetro 20–220 e conta-giros 0–70 (x100) com a faixa vermelha antes do 70, hachurada no começo; temperatura e combustível no miolo central de baixo, com a bomba acendendo em vermelho na reserva; hodômetro total de 6 tambores e parcial de 3 com o décimo, e o botão serrilhado de zerar o parcial, no meio da faixa das luzes (clique nele); 7 luzes-espia (injeção, setas, farol alto, freio, temperatura, óleo e bateria) em que o fundo da janela é que acende; iluminação âmbar, com os ponteiros acesos em laranja.
- **Miolo central à escolha.** No Kadett, "Miolo central" nos controles troca o quadro de cima entre **só a luz de bateria** (ponteiros claros) e **completo**, com voltímetro e pressão do óleo (ponteiros laranja), como nos dois painéis que existiram. As marcas são brancas nas duas e ficam amarelas com a iluminação. A escolha fica gravada no navegador e pode ser trocada a qualquer momento, até com o motor ligado; na versão completa aparecem os sliders de bateria e de óleo.
- **Voltímetro e pressão do óleo dirigindo.** Com a ignição ligada e o motor parado o voltímetro marca 12,4 V; com o motor funcionando, 14,2 V, e a pressão do óleo sobe com o giro. Desligado, os dois descem ao batente.
- **Kadett na simulação.** 110 cv, 17,6 kgfm, 1.050 kg, pneus 185/65 R14 e tanque de 60 L, da ficha técnica; corte de giro a 6.300 rpm e marcha lenta a 900 rpm. Na ignição acendem as luzes de bateria, óleo e injeção. Som gravado no Engine Simulator com um motor montado para o Kadett (`motores/kadett_20_mpfi.mr`): o 2.0 da mesma família do Astra, com corte a 6.300 rpm, escape e admissão próprios.
- **Multimídia do Kadett:** a mensagem é do piloto Peter Oberndorfer.

### Observações

- As relações de câmbio e de diferencial e as rotações de potência e torque máximos do Kadett não aparecem nas fichas; são estimadas.
- A foto da versão completa é pequena: a disposição do voltímetro e da pressão do óleo segue a foto, mas os valores das escalas são aproximados.
- As escalas dos mostradores foram feitas uniformes e simétricas; nas fotos a perspectiva da câmera as deixa um pouco tortas.

## 1.2

### Novo

- **Direção.** Setas ← → no teclado, analógico esquerdo no controle ou um volante. A lista de comandos (o botão de teclado ao lado da marcha) ganhou a linha da direção.
- **Qualquer volante, pedaleira, câmbio ou controle.** Na lista de comandos, clique num comando e acione o botão, o pedal ou o volante para ligá-lo; vale qualquer aparelho que o navegador reconheça, inclusive vários ao mesmo tempo. As ligações ficam gravadas no navegador, e "Restaurar padrão" volta ao mapeamento acima. Com "Volante (direção direta)" o eixo comanda direto o esterço das rodas.
- **Curvas e aderência.** Os pneus de cada eixo têm aderência limitada, dividida entre acelerar, frear e fazer curva. Uma curva gasta velocidade e derruba o giro, tanto mais quanto mais fechada. No limite aparece um aviso ao lado da marcha: "Patinando" (o giro e o velocímetro sobem mais que o veículo), "Rodas travadas" (sem ABS; com as rodas da frente travadas o velocímetro cai a zero), "Saindo de frente" e "Saindo de traseira" (tirar o pé, frear ou puxar o freio de mão no meio da curva solta a traseira e o veículo pode rodar). No analógico e no teclado o esterço máximo diminui com a velocidade, como nos jogos.
- **Som do motor.** Dirigindo, o painel toca o som do motor de cada veículo: marcha lenta, subida de giro, corte e motor de partida, com volume e brilho acompanhando o acelerador. Abre sempre desligado: o botão de alto-falante ao lado da marcha liga, e ao lado dele aparece o slider de volume. Os sons foram gravados no Engine Simulator com motores montados para o Corsa 1.6 8V, o Astra 2.0 8V e a CG 125 (pasta `motores/`).
- **Embreagem.** Shift esquerdo no teclado ou L1 no controle (ou um pedal, pela lista de comandos): pisada, solta o motor das rodas. Não é obrigatória; as marchas continuam trocando sem ela.
- **CG 125 sem corte de giro.** O motor varetado da CG não tem corte: perto do giro máximo ele vai perdendo força até não subir mais, e o som não cai.

### Mudanças

- **Todos:** o velocímetro passou a ler a roda dianteira, como no veículo: acelerando forte ele marca um pouco acima da velocidade real, e patinando ou travando a roda, bem diferente.
- **Corsa e Astra:** ao ligar a ignição, as luzes de ABS (nos dois) e de airbag (no Corsa) não acendem mais no teste de 3 segundos; no Astra o teste ficou com imobilizador e airbag.
- **Astra:** na partida o giro sobe a 1.500 rpm antes de voltar para a marcha lenta.
- **Corsa:** nos mostradores de combustível e temperatura o eixo do ponteiro fica na vertical do centro, com a escala e os símbolos simétricos, e os números ficam na direção dos traços.
- **Corsa:** números dos mostradores em negrito, como no painel original; no conta-giros ganharam mais folga até os traços.
- **Todos:** em tamanhos pequenos os números dos mostradores saíam borrados, com um traço duplicado e franjas coloridas nas bordas; agora são desenhados só com o preenchimento, suavizado em tons de cinza.

### Observações

- Distribuição de peso, altura do centro de gravidade, divisão dos freios e dados dos pneus são valores típicos, não medidos nesses veículos.
- A moto usa o mesmo modelo de dois eixos dos carros: ela não inclina nem cai.
- Volantes e pedaleiras foram testados com aparelhos simulados, não com um de verdade.
- O som vem de motores simulados com as medidas básicas de cada um, não de gravações dos veículos reais, e foi gravado só com o acelerador no fundo.

## 1.1

### Novo

- **Dirigir pelo teclado ou por um controle de videogame.** O painel simula o veículo andando: motor, embreagem, marchas, arrasto e freios movem o conta-giros e o velocímetro. A marcha engatada aparece no canto da janela, e o botão de teclado ao lado dela mostra as teclas e os botões. Mexer num slider com o mouse devolve o comando aos sliders.

  | Função | Teclado | Controle |
  | --- | --- | --- |
  | Acelerador | W | R2 |
  | Freio | S | L2 |
  | Sobe marcha | E | ✕ |
  | Desce marcha | Q | □ |
  | Freio de mão (segurando) | Espaço | ○ |
  | Ré (com o veículo parado) | R | △ |
  | Setas | A / D | Direcional esquerda/direita |
  | Farol alto | F | Direcional para cima |
  | Faróis (iluminação do painel) | L | L3 |
  | Ignição e partida | I | Options |

  O controle (PlayStation, Xbox ou compatível) segue o mapeamento do Gran Turismo 7, com as setas no direcional em vez do touchpad.
- **Ignição e partida nos carros.** O Corsa e o Astra ganharam um miolo de ignição no canto dos controles, com as posições B, I, II e III. Em II acendem as luzes de bateria, óleo e injeção, e por 3 segundos as de teste (ABS e airbag; no Astra também a do imobilizador). Um clique no miolo leva à I e outro à II. Em II, clicar e segurar dá a partida: o motor de partida gira e o motor pega, o giro sobe a uns 1.100 rpm e volta para a marcha lenta, e as luzes apagam; um clique só volta para a I e desliga o motor. Também dá para clicar direto numa marca, ou usar a tecla I (Options no controle), que liga a ignição, dá a partida e, com o motor funcionando, desliga. Depois de uma pane seca é preciso dar a partida de novo.
- **Partida na CG.** O miolo continua no painel e liga o contato; no canto dos controles ficam o botão vermelho de partida elétrica, em cima, e o pedal de partida, embaixo. Com o contato ligado, o motor pega segurando o botão ou com um clique no pedal, e a luz à esquerda deles acende enquanto o motor funciona. A tecla I (Options no controle) liga o contato, dá a partida e, com o motor funcionando, desliga.
- **Corte de giro.** No limite de rotação o motor corta e o ponteiro fica batendo, em neutro ou engatado (6.400 rpm no Corsa e no Astra). Em neutro o motor gira livre e a marcha lenta dos dois carros fica em 900 rpm.
- **Consumo de combustível.** Dirigindo, o tanque desce conforme o esforço do motor; com o acelerador solto e a marcha engatada a injeção corta e não gasta. O seletor "Tempo" acelera o consumo junto com o hodômetro. Com o tanque praticamente vazio aparece o aviso "Combustível acabando", o motor engasga por alguns segundos e morre: o giro zera e o veículo vai perdendo velocidade. Mexer no slider de combustível abastece, e é preciso dar a partida de novo. Com o tanque vazio o motor nem pega.
- **Dados de cada veículo na simulação.** Corsa 1.6 8V (92 cv), Astra 2.0 8V (133 cv) e CG 125 Titan 2000 (12,5 cv), com peso, pneus e aerodinâmica das fichas técnicas.
- **"Desbloquear limite de velocidade".** Caixa de marcar embaixo do slider de velocidade que libera até 500 km/h. O ponteiro continua além do fim da escala até encontrar um obstáculo: no Corsa ele bate no pino de zerar o parcial (perto de 249 km/h); no Astra e na CG ele dá a volta até encostar por trás no batente do zero.

### Mudanças

- **Corsa:** o painel passou a se chamar "Painel Corsa GLS Millenium Super com conta giros". A pasta e as três páginas foram renomeadas, então links diretos para os arquivos da 1.0 deixam de valer.
- **Corsa:** ponteiros do conta-giros e do velocímetro mais curtos; a ponta agora para pouco depois do começo do traço grande.
- **Astra:** o slider de velocidade vai até 230 km/h, o fim da escala, sem precisar desbloquear.
- **Astra:** o indicador de troca de marcha vem desligado, como o interruptor do carro. O botão "Indicador de troca de marcha" ativa; só então a luz acende na hora de trocar.
- **Todos:** o seletor "Tempo" começa em 1× (tempo real).
- **CG 125:** o emblema da Honda entre os mostradores agora é a imagem do emblema, com o fundo recortado, na posição e no tamanho da foto do painel.

### Observações

- As relações de câmbio e de diferencial usadas na simulação são as que se costuma citar para esses modelos; não foram conferidas em manual.
- Os painéis abrem com o tanque em zero e com o motor desligado: abasteça pelo slider de combustível e dê a partida antes de sair.

## 1.0

- Primeira versão: painéis do Chevrolet Corsa (azul, com conta-giros), Chevrolet Astra 2011 (mostradores brancos) e Honda CG 125 Titan 2000, cada um nas versões painel original, Dashboard e Dashboard com multimídia.
- Seletor de painéis e executável para Windows, que também liga a multimídia à música que está tocando no computador.
