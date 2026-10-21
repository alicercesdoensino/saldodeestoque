/* =====================================================================
   01 · Acesso à planilha (leitura e gravação por nome de coluna)
   ===================================================================== */

function planilha_() {
  const id = PropertiesService.getScriptProperties().getProperty('PLANILHA_ID');
  if (id) return SpreadsheetApp.openById(id);
  const ativa = SpreadsheetApp.getActiveSpreadsheet();
  if (!ativa) throw erro_('A planilha ainda não foi configurada. Rode a função setup() no editor do Apps Script.');
  return ativa;
}

function aba_(nome) {
  const sh = planilha_().getSheetByName(nome);
  if (!sh) throw erro_('A aba ' + nome + ' não existe. Rode a função setup() no editor do Apps Script.');
  return sh;
}

/** Data/hora atual no formato ISO local (aaaa-mm-ddThh:mm:ss). */
function agoraIso_() { return Utilities.formatDate(new Date(), FUSO, "yyyy-MM-dd'T'HH:mm:ss"); }
function hojeIso_() { return Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd'); }
function somarDiasIso_(dias) {
  const d = new Date(Date.now() + Number(dias) * 864e5);
  return Utilities.formatDate(d, FUSO, "yyyy-MM-dd'T'HH:mm:ss");
}

/** Converte o valor da célula para algo serializável e estável. */
function valorCelula_(v) {
  if (v instanceof Date) {
    const iso = Utilities.formatDate(v, FUSO, "yyyy-MM-dd'T'HH:mm:ss");
    return iso.slice(11) === '00:00:00' ? iso.slice(0, 10) : iso;
  }
  return v;
}

/**
 * Lê uma aba inteira como lista de objetos.
 * Cada objeto recebe _linha (número da linha na planilha) para atualização posterior.
 */
function lerTabela_(nome) {
  const sh = aba_(nome);
  const ultima = sh.getLastRow(), cols = Math.max(sh.getLastColumn(), 1);
  if (ultima < 1) return { nome: nome, sh: sh, cab: ABAS[nome].slice(), linhas: [] };
  const valores = sh.getRange(1, 1, ultima, cols).getValues();
  const cab = valores[0].map(c => String(c).trim());
  const numericas = COLUNAS_NUMERICAS[nome] || [];
  const linhas = [];
  for (let i = 1; i < valores.length; i++) {
    const v = valores[i];
    if (v.every(c => c === '' || c === null)) continue;
    const o = { _linha: i + 1 };
    cab.forEach((c, j) => {
      if (!c) return;
      let x = valorCelula_(v[j]);
      if (numericas.indexOf(c) >= 0) x = Number(x) || 0;
      else if (x !== '' && x !== null && typeof x !== 'string') x = String(x);
      o[c] = x === null ? '' : x;
    });
    linhas.push(o);
  }
  return { nome: nome, sh: sh, cab: cab, linhas: linhas };
}

function linhaParaArray_(cab, o) {
  return cab.map(c => (c && o[c] !== undefined && o[c] !== null) ? o[c] : '');
}

/** Acrescenta registros ao fim da aba, numa única escrita. */
function acrescentar_(tab, objs) {
  if (!objs.length) return;
  const inicio = tab.sh.getLastRow() + 1;
  const dados = objs.map(o => linhaParaArray_(tab.cab, o));
  tab.sh.getRange(inicio, 1, dados.length, tab.cab.length).setValues(dados);
  objs.forEach((o, i) => { o._linha = inicio + i; tab.linhas.push(o); });
}

/**
 * Regrava registros já existentes (precisam ter _linha).
 * Muitas linhas: regrava o bloco contínuo que as contém, numa única escrita.
 */
function regravar_(tab, objs) {
  if (!objs.length) return;
  if (objs.length <= 12) {
    objs.forEach(o => tab.sh.getRange(o._linha, 1, 1, tab.cab.length).setValues([linhaParaArray_(tab.cab, o)]));
    return;
  }
  const min = Math.min.apply(null, objs.map(o => o._linha));
  const max = Math.max.apply(null, objs.map(o => o._linha));
  const porLinha = {};
  tab.linhas.forEach(o => { porLinha[o._linha] = o; });
  const atual = tab.sh.getRange(min, 1, max - min + 1, tab.cab.length).getValues();
  const dados = atual.map((linha, i) => porLinha[min + i] ? linhaParaArray_(tab.cab, porLinha[min + i]) : linha);
  tab.sh.getRange(min, 1, dados.length, tab.cab.length).setValues(dados);
}

/** Sem os campos internos (_linha) para devolver à tela. */
function limpo_(o) {
  const r = {};
  Object.keys(o).forEach(k => { if (k.charAt(0) !== '_') r[k] = o[k]; });
  return r;
}

/** Lê a aba CONFIG como mapa CHAVE → VALOR. */
function config_() {
  const m = {};
  lerTabela_('CONFIG').linhas.forEach(l => { m[l.CHAVE] = String(l.VALOR === undefined ? '' : l.VALOR).trim(); });
  return m;
}

/** Próximo número sequencial guardado nas propriedades do script (use sempre dentro do lock). */
function proximoNumero_(nome) {
  const p = PropertiesService.getScriptProperties();
  const n = Number(p.getProperty('SEQ_' + nome) || 0) + 1;
  p.setProperty('SEQ_' + nome, String(n));
  return n;
}

function idCurto_(prefixo) {
  return prefixo + '-' + Utilities.formatDate(new Date(), FUSO, 'yyMMddHHmmss') + '-' +
    Utilities.getUuid().replace(/-/g, '').slice(0, 6).toUpperCase();
}

/** Registro de ações da equipe (aba HISTORICO). */
function historico_(usuario, acao, idRef, detalhe) {
  const tab = { nome: 'HISTORICO', sh: aba_('HISTORICO'), cab: ABAS.HISTORICO, linhas: [] };
  acrescentar_(tab, [{ ID_HIST: idCurto_('H'), DATA_HORA: agoraIso_(), USUARIO: usuario || 'Sistema', ACAO: acao,
    ID_REF: idRef || '', DETALHE: typeof detalhe === 'string' ? detalhe : JSON.stringify(detalhe || '') }]);
}

/** Erro com código, que a API devolve para a tela. */
function erro_(mensagem, codigo, extra) {
  const e = new Error(mensagem);
  e.codigo = codigo || 'VALIDACAO'; // erros sem código (falhas inesperadas) chegam como 'ERRO' e vão para o log
  if (extra) e.extra = extra;
  return e;
}

/** Executa uma função com o bloqueio global do script (uma gravação por vez). */
function comLock_(fn, esperaMs) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(esperaMs || 25000)) {
    throw erro_('Muitas solicitações ao mesmo tempo. Aguarde alguns segundos e tente de novo.', 'OCUPADO');
  }
  try {
    const r = fn();
    SpreadsheetApp.flush();
    return r;
  } finally {
    lock.releaseLock();
  }
}

const sim_ = v => v === true || /^(sim|true|1|s)$/i.test(String(v || '').trim());
