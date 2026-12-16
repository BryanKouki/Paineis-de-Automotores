// Spec S (SR20DE aspirado) ou Spec R (SR20DET turbo): escolhida nos controles e guardada no navegador; ?versao=R ou ?versao=S na
// URL também vale. Carrega o som do motor da versão (sem o arquivo, a página abre igual, sem som)
var SILVIA_R = (() => { let v = new URLSearchParams(location.search).get('versao'); try { v = v || localStorage['silvia:versao']; } catch (e) { } return v === 'R'; })();
document.write(`<script src="som${SILVIA_R ? '-r' : ''}.js"><\/script>`);
