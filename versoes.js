// Versões: a do projeto (a mesma do release no GitHub) e a de cada painel, pelo nome da pasta dele.
// Para lançar uma versão nova, mude os números aqui: a etiqueta no canto de cada janela vem deste arquivo.
const VERSOES = {
  projeto: '1.6.1',
  'Painel Corsa GLS Millenium Super com conta giros': '1.6.1',
  'Painel Astra 2011 Branco': '1.6.1',
  'Painel CG 125 2000': '1.5',
  'Painel Kadett GLS 98': '1.5',
  'Painel Vectra B CD Challenge': '1.5',
  'Painel Vectra Elite': '1.5',
  'Painel Corsa GT Spec': '1.6.1',
  'Painel Nissan Silvia S15': '1.5',
  // linha Kouki e Acceleracers
  Berlinetta: '1.6.1',
  Cullinan: '1.6.1',
  Autobahn: '1.6.1',
  Arc: '1.6.1',
  Diesel: '1.6.1',
  Telemetry: '1.6.1',
  Cup: '1.6.1',
  CS2: '1.6.1',
  Offroad: '1.5',
  '125cc': '1.5',
  'Pe-de-Boi': '1.6.1',
  Natal: '1.6.1',
  'Cup 90s': '1.6.1',
  Muscle: '1.6.1',
  Super: '1.6.1',
  Tomcat: '1.6.1',
  'TecnoComb TC450': '1.6.1',
  Acceleracers: '1.6.1',
};

// etiqueta no canto de cima da janela: na página de um painel, a versão dele; no seletor, a do projeto
addEventListener('DOMContentLoaded', () => {
  const pasta = decodeURIComponent(location.pathname.split('/').slice(-2, -1)[0] || '');
  document.body.insertAdjacentHTML('beforeend',
    `<div id="versao" style="position:fixed;top:6px;right:10px;z-index:3;font:12px system-ui,sans-serif;color:#8b949e;pointer-events:none">v${VERSOES[pasta] || VERSOES.projeto}</div>`);
});
