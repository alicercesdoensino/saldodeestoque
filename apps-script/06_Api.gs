/* =====================================================================
   06 · API (Web App)
   As telas (GitHub Pages) chamam o link /exec com POST:
     { acao, dados, token, idOp }
   Resposta: { ok: true, resultado } ou { ok: false, erro, codigo, extra }
   ===================================================================== */

/** Ações abertas ao público (formulário das famílias e login). Nenhuma devolve dados pessoais. */
const ACOES_PUBLICAS = {
  catalogoPublico: d => catalogoPublico_(),
  simularReserva: d => simularReserva_(d),
  enviarSolicitacao: d => enviarSolicitacao_(d),
  login: d => login_(d)
};

/** Ações da equipe (exigem login). */
const ACOES_EQUIPE = {
  carregar: (d, u) => carregar_(u),
  sair: (d, u, token) => sair_(token),
  alterarSenha: (d, u) => alterarSenha_(d, u),
  registrarInventario: (d, u) => registrarInventario_(d, u),
  registrarEntrada: (d, u) => registrarEntrada_(d, u),
  atualizarStatus: (d, u) => atualizarStatus_(d, u),
  salvarObsInterna: (d, u) => salvarObsInterna_(d, u),
  renovarPrazo: (d, u) => renovarPrazo_(d, u),
  liberarVencidas: (d, u) => liberarVencidasAgora_(u),
  conferirSaldos: (d, u) => conferirSaldos_(),
  adicionarEdicao: (d, u) => adicionarEdicao_(d, u),
  ativarEdicao: (d, u) => ativarEdicao_(d, u),
  salvarConfig: (d, u) => salvarConfig_(d, u),
  criarUsuario: (d, u) => criarUsuario_(d, u),
  atualizarUsuario: (d, u) => atualizarUsuario_(d, u),
  redefinirSenha: (d, u) => redefinirSenha_(d, u)
};

/** Ações que gravam: o idOp evita gravar duas vezes se a tela reenviar o mesmo pedido. */
const ACOES_COM_IDOP = ['registrarInventario', 'registrarEntrada', 'atualizarStatus', 'adicionarEdicao', 'criarUsuario'];

function doPost(e) {
  let corpo = {};
  try {
    corpo = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, erro: 'Pedido inválido.', codigo: 'PEDIDO' });
  }
  return json_(executar_(corpo));
}

function doGet() {
  return json_({ ok: true, resultado: { sistema: 'Estoque Alicerces', versao: VERSAO_SERVIDOR, hora: agoraIso_() } });
}

function executar_(corpo) {
  const acao = String(corpo.acao || '');
  const dados = corpo.dados || {};
  try {
    if (ACOES_PUBLICAS[acao]) return { ok: true, resultado: ACOES_PUBLICAS[acao](dados) };
    if (!ACOES_EQUIPE[acao]) throw erro_('Ação desconhecida: ' + acao, 'ACAO');
    const u = sessao_(corpo.token, acao);
    const idOp = ACOES_COM_IDOP.indexOf(acao) >= 0 && /^[a-z0-9-]{6,60}$/i.test(String(corpo.idOp || '')) ? 'OP_' + corpo.idOp : '';
    const cache = CacheService.getScriptCache();
    if (idOp) {
      const ja = cache.get(idOp);
      if (ja) return { ok: true, resultado: JSON.parse(ja), repetido: true };
    }
    const resultado = ACOES_EQUIPE[acao](dados, u, corpo.token);
    if (idOp) { try { cache.put(idOp, JSON.stringify(resultado), 21600); } catch (err) { /* resultado grande: segue sem guardar */ } }
    return { ok: true, resultado: resultado };
  } catch (err) {
    const codigo = err.codigo || 'ERRO';
    if (codigo === 'ERRO') console.error(acao, err && err.stack);
    return { ok: false, erro: err.message || String(err), codigo: codigo, extra: err.extra || null };
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Tudo o que a área administrativa precisa para abrir. Dados pessoais só para usuários logados. */
function carregar_(u) {
  const tira = l => l.map(limpo_);
  const ultimas = (l, n) => l.length > n ? l.slice(l.length - n) : l;
  const r = {
    versao: VERSAO_SERVIDOR,
    agora: agoraIso_(),
    usuario: u,
    planilha: planilha_().getName(),
    config: config_(),
    projetos: tira(lerTabela_('PROJETOS').linhas),
    edicoes: tira(lerTabela_('EDICOES').linhas),
    materiais: tira(lerTabela_('MATERIAIS').linhas),
    solicitacoes: tira(lerTabela_('SOLICITACOES').linhas),
    itens: tira(lerTabela_('SOLICITACAO_ITENS').linhas),
    inventarios: tira(lerTabela_('INVENTARIOS').linhas),
    inventarioItens: tira(ultimas(lerTabela_('INVENTARIO_ITENS').linhas, 3000)),
    movimentacoes: tira(ultimas(lerTabela_('MOVIMENTACOES').linhas, 2000)),
    historico: tira(ultimas(lerTabela_('HISTORICO').linhas, 400)),
    estrutura: { segmentos: SEGMENTOS.map(s => ({ nome: s.nome, tipos: s.tipos, faixas: s.faixas.map(f => ({ nome: f[0], acabamentos: f[2] })) })),
      materias: MATERIAS, status: STATUS, statusItem: STATUS_ITEM, transicoes: TRANSICOES, movimentos: MOV }
  };
  if (u.gestor) r.usuarios = tira(lerTabela_('USUARIOS').linhas);
  return r;
}
