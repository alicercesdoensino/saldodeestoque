/* =====================================================================
   05 · Formulário público, reservas e acompanhamento das solicitações
   ===================================================================== */

/* ---------- Validação dos dados do comprador ---------- */

const soDigitos_ = v => String(v || '').replace(/\D/g, '');

function cpfValido_(cpf) {
  const c = soDigitos_(cpf);
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  const dv = n => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(c.charAt(i)) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(c.charAt(9)) && dv(10) === Number(c.charAt(10));
}

function validarComprador_(c) {
  c = c || {};
  const t = v => String(v || '').trim().replace(/\s+/g, ' ');
  const erros = [];
  const nome = t(c.nome);
  if (nome.length < 5 || nome.indexOf(' ') < 0) erros.push('Informe o nome completo.');
  const cpf = soDigitos_(c.cpf);
  if (!cpfValido_(cpf)) erros.push('CPF inválido.');
  const rg = t(c.rg).toUpperCase();
  if (!/^[0-9A-Z.\-\/ ]{4,20}$/.test(rg) || soDigitos_(rg).length < 4) erros.push('RG inválido.');
  const nasc = String(c.nascimento || '').slice(0, 10);
  const m = nasc.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dNasc = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  if (!dNasc || dNasc.getMonth() !== Number(m[2]) - 1 || Number(m[1]) < 1900 || nasc > hojeIso_()) erros.push('Data de nascimento inválida.');
  const cep = soDigitos_(c.cep);
  if (cep.length !== 8) erros.push('CEP inválido.');
  const logradouro = t(c.logradouro);
  if (logradouro.length < 3) erros.push('Informe a rua/logradouro.');
  const semNumero = c.semNumero === true;
  const numero = semNumero ? 'S/N' : t(c.numero);
  if (!semNumero && !/^[0-9A-Za-z\- ]{1,10}$/.test(numero)) erros.push('Informe o número ou marque "sem número".');
  const bairro = t(c.bairro);
  if (bairro.length < 2) erros.push('Informe o bairro.');
  const municipio = t(c.municipio);
  if (municipio.length < 2) erros.push('Informe o município.');
  const uf = t(c.uf).toUpperCase();
  if (UFS.indexOf(uf) < 0) erros.push('UF inválida.');
  const tel = soDigitos_(c.telefone);
  if (!(tel.length === 10 || tel.length === 11)) erros.push('Telefone inválido. Use DDD + número.');
  const email = t(c.email).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) erros.push('E-mail inválido.');
  if (erros.length) throw erro_(erros.join(' '), 'DADOS_INVALIDOS', { erros: erros });
  return {
    NOME: nome.slice(0, 150),
    CPF: cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4'),
    RG: rg,
    NASCIMENTO: nasc,
    CEP: cep.replace(/(\d{5})(\d{3})/, '$1-$2'),
    LOGRADOURO: logradouro.slice(0, 150),
    NUMERO: numero,
    COMPLEMENTO: t(c.complemento).slice(0, 80),
    BAIRRO: bairro.slice(0, 80),
    MUNICIPIO: municipio.slice(0, 80),
    UF: uf,
    TELEFONE: tel.length === 11 ? tel.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3') : tel.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3'),
    EMAIL: email.slice(0, 150)
  };
}

/* ---------- Catálogo para o formulário (sem dados pessoais) ---------- */

function edicoesAtivas_() {
  const set = {};
  lerTabela_('EDICOES').linhas.forEach(e => { if (sim_(e.ATIVA)) set[String(e.EDICAO)] = true; });
  return set;
}

/** Materiais elegíveis para saída, agrupados pela combinação (sem edição), edições em ordem crescente. */
function agruparPorCombinacao_(materiais, edAtivas) {
  const grupos = {};
  materiais.forEach(m => {
    if (!sim_(m.ATIVO) || !edAtivas[String(m.EDICAO)]) return;
    const g = grupos[m.CHAVE] = grupos[m.CHAVE] || { chave: m.CHAVE, segmento: m.SEGMENTO, faixa: m.FAIXA, ordem: m.ORDEM,
      tipo: m.TIPO, materia: m.MATERIA, acabamento: m.ACABAMENTO, materiais: [] };
    g.ordem = Math.min(g.ordem, m.ORDEM);
    g.materiais.push(m);
  });
  Object.keys(grupos).forEach(k => grupos[k].materiais.sort((a, b) => String(a.EDICAO).localeCompare(String(b.EDICAO))));
  return grupos;
}

function catalogoPublico_() {
  const cfg = config_();
  if (!sim_(cfg.FORMULARIO_ABERTO)) return { aberto: false, mensagem: cfg.MENSAGEM_FORMULARIO_FECHADO || 'Formulário fechado no momento.' };
  // libera reservas vencidas antes de mostrar o saldo (sem travar o formulário se o servidor estiver ocupado)
  try { comLock_(() => expirarReservasInterno_(), 3000); } catch (e) { /* segue com o saldo atual */ }
  const grupos = agruparPorCombinacao_(lerTabela_('MATERIAIS').linhas, edicoesAtivas_());
  const combos = Object.keys(grupos).map(k => {
    const g = grupos[k];
    const edicoes = g.materiais.map(m => ({ edicao: String(m.EDICAO), disponivel: disponivel_(m) })).filter(e => e.disponivel > 0);
    return { chave: g.chave, segmento: g.segmento, faixa: g.faixa, ordem: g.ordem, tipo: g.tipo, materia: g.materia,
      acabamento: g.acabamento, disponivel: edicoes.reduce((a, e) => a + e.disponivel, 0), edicoes: edicoes };
  }).sort((a, b) => a.ordem - b.ordem);
  const projetos = lerTabela_('PROJETOS').linhas.filter(p => sim_(p.ATIVO))
    .map(p => ({ id: p.ID_PROJETO, nome: p.NOME, coordenacao: p.COORDENACAO }));
  return {
    aberto: true, projetos: projetos, combos: combos, materias: MATERIAS,
    segmentos: SEGMENTOS.map(s => ({ nome: s.nome, tipos: s.tipos, faixas: s.faixas.map(f => ({ nome: f[0], acabamentos: f[2] })) })),
    maxItens: Number(cfg.MAX_ITENS_SOLICITACAO) || 30,
    prazoReservaDias: Number(cfg.PRAZO_RESERVA_DIAS) || 0,
    geradoEm: agoraIso_()
  };
}

/* ---------- Alocação por edição (mais antiga primeiro) ---------- */

/**
 * Para cada combinação pedida, reserva primeiro na edição mais antiga com saldo.
 * Nunca troca faixa, matéria, tipo ou acabamento. Devolve as partes por edição
 * ou a lista do que faltou.
 */
function alocar_(pedidos, grupos) {
  const partes = [], faltas = [];
  pedidos.forEach(p => {
    const g = grupos[p.chave];
    if (!g) { faltas.push({ chave: p.chave, descricao: p.chave, pedido: p.qtd, disponivel: 0 }); return; }
    const total = g.materiais.reduce((a, m) => a + disponivel_(m), 0);
    if (total < p.qtd) {
      faltas.push({ chave: p.chave, descricao: descreverMaterial_(g.materiais[0]), pedido: p.qtd, disponivel: total });
      return;
    }
    let resta = p.qtd;
    g.materiais.forEach(m => {
      if (!resta) return;
      const q = Math.min(resta, disponivel_(m));
      if (q > 0) { partes.push({ chave: p.chave, material: m, edicao: String(m.EDICAO), qtd: q }); resta -= q; }
    });
  });
  return { partes: partes, faltas: faltas };
}

/** Mapa chave → { edição: qtd } para comparar o que a família viu com o que será reservado. */
function resumoAlocacao_(partes) {
  const r = {};
  partes.forEach(p => { r[p.chave] = r[p.chave] || {}; r[p.chave][p.edicao] = (r[p.chave][p.edicao] || 0) + p.qtd; });
  return r;
}

function mesmaAlocacao_(a, b) {
  const ka = Object.keys(a || {}).sort(), kb = Object.keys(b || {}).sort();
  if (ka.join('|') !== kb.join('|')) return false;
  return ka.every(k => {
    const ea = a[k] || {}, eb = b[k] || {};
    const ka2 = Object.keys(ea).filter(e => Number(ea[e]) > 0).sort(), kb2 = Object.keys(eb).filter(e => Number(eb[e]) > 0).sort();
    return ka2.join('|') === kb2.join('|') && ka2.every(e => Number(ea[e]) === Number(eb[e]));
  });
}

/** Simulação sem gravar (o formulário mostra o resumo por edição antes do envio). */
function simularReserva_(dados) {
  const pedidos = normalizarPedidos_(dados.itens, 1000);
  const grupos = agruparPorCombinacao_(lerTabela_('MATERIAIS').linhas, edicoesAtivas_());
  const r = alocar_(pedidos, grupos);
  return { alocacao: resumoAlocacao_(r.partes), faltas: r.faltas };
}

function normalizarPedidos_(itens, maxItens) {
  if (!Array.isArray(itens) || !itens.length) throw erro_('Adicione pelo menos um material.');
  if (itens.length > maxItens) throw erro_('Use no máximo ' + maxItens + ' linhas de material por solicitação.');
  const soma = {};
  itens.forEach(it => {
    const chave = String(it.chave || '');
    if (!/^[A-Z0-9-]{8,40}$/.test(chave)) throw erro_('Material inválido na solicitação.');
    const q = Number(it.qtd);
    if (!isFinite(q) || Math.floor(q) !== q || q < 1 || q > 500) throw erro_('Quantidade inválida na solicitação.');
    soma[chave] = (soma[chave] || 0) + q;
  });
  return Object.keys(soma).map(k => ({ chave: k, qtd: soma[k] }));
}

/* ---------- Envio do formulário ---------- */

function enviarSolicitacao_(dados) {
  if (dados.site) throw erro_('Não foi possível enviar.', 'BLOQUEADO'); // campo-armadilha para robôs
  const cfg = config_();
  if (!sim_(cfg.FORMULARIO_ABERTO)) throw erro_(cfg.MENSAGEM_FORMULARIO_FECHADO || 'Formulário fechado.', 'FECHADO');
  const idEnvio = String(dados.idEnvio || '');
  if (!/^[A-Za-z0-9-]{10,64}$/.test(idEnvio)) throw erro_('Envio inválido. Recarregue a página.');
  const comprador = validarComprador_(dados.comprador);
  const projeto = lerTabela_('PROJETOS').linhas.find(p => p.ID_PROJETO === dados.projeto && sim_(p.ATIVO));
  if (!projeto) throw erro_('Selecione o projeto de origem.', 'DADOS_INVALIDOS');
  const pedidos = normalizarPedidos_(dados.itens, Number(cfg.MAX_ITENS_SOLICITACAO) || 30);

  return comLock_(() => {
    const tabSol = lerTabela_('SOLICITACOES');
    // clique repetido ou reenvio pela internet instável: devolve a mesma solicitação
    const ja = tabSol.linhas.find(s => s.ID_ENVIO === idEnvio);
    if (ja) {
      const itensJa = lerTabela_('SOLICITACAO_ITENS').linhas.filter(i => i.ID_SOLICITACAO === ja.ID_SOLICITACAO);
      return comprovante_(ja, itensJa, true);
    }
    expirarReservasInterno_();
    const tabMat = lerTabela_('MATERIAIS');
    const grupos = agruparPorCombinacao_(tabMat.linhas, edicoesAtivas_());
    const r = alocar_(pedidos, grupos);
    if (r.faltas.length) {
      throw erro_('Alguns materiais não têm mais saldo suficiente: ' +
        r.faltas.map(f => f.descricao + ' (pedido ' + f.pedido + ', disponível ' + f.disponivel + ')').join('; ') + '.',
        'SEM_SALDO', { faltas: r.faltas });
    }
    const alocacao = resumoAlocacao_(r.partes);
    if (dados.previa && !mesmaAlocacao_(alocacao, dados.previa)) {
      throw erro_('O estoque mudou enquanto você preenchia. Confira as edições atualizadas no resumo e envie de novo.',
        'EDICOES_MUDARAM', { alocacao: alocacao });
    }

    const quando = agoraIso_();
    const ano = quando.slice(0, 4);
    const numero = 'SOL-' + ano + '-' + String(proximoNumero_('SOL_' + ano)).padStart(5, '0');
    const prazo = Number(cfg.PRAZO_RESERVA_DIAS);
    const sol = Object.assign({ ID_SOLICITACAO: numero, CRIADO_EM: quando, ID_ENVIO: idEnvio, STATUS: STATUS.RESERVADO,
      ID_PROJETO: projeto.ID_PROJETO, PROJETO: projeto.NOME }, comprador, {
      QTD_TOTAL: r.partes.reduce((a, p) => a + p.qtd, 0), RESERVA_ATE: prazo > 0 ? somarDiasIso_(prazo) : '',
      OBS_INTERNAS: '', ATUALIZADO_EM: quando, ATUALIZADO_POR: 'Formulário' });
    const itens = [], movs = [], alterados = [];
    r.partes.forEach((p, i) => {
      const m = p.material;
      itens.push({ ID_ITEM: numero + '-' + String(i + 1).padStart(2, '0'), ID_SOLICITACAO: numero,
        ID_PROJETO: projeto.ID_PROJETO, PROJETO: projeto.NOME, CHAVE: p.chave, SEGMENTO: m.SEGMENTO, FAIXA: m.FAIXA,
        TIPO: m.TIPO, MATERIA: m.MATERIA, ACABAMENTO: m.ACABAMENTO, EDICAO: p.edicao, ID_MATERIAL: m.ID_MATERIAL,
        QTD: p.qtd, STATUS_ITEM: STATUS_ITEM.RESERVADO, CRIADO_EM: quando, FINALIZADO_EM: '' });
      movs.push(movimentar_(m, MOV.RESERVA, { reservado: p.qtd }, { quando: quando, qtd: p.qtd, responsavel: 'Formulário',
        origem: 'Solicitação', idOrigem: numero, obs: projeto.NOME }));
      alterados.push(m);
    });
    acrescentar_(tabSol, [sol]);
    acrescentar_({ nome: 'SOLICITACAO_ITENS', sh: aba_('SOLICITACAO_ITENS'), cab: ABAS.SOLICITACAO_ITENS, linhas: [] }, itens);
    gravarMovimentos_(tabMat, alterados, movs);
    return comprovante_(sol, itens, false);
  });
}

/** O que a família vê após o envio (sem devolver os dados pessoais completos). */
function comprovante_(sol, itens, repetido) {
  return {
    numero: sol.ID_SOLICITACAO, criadoEm: sol.CRIADO_EM, status: sol.STATUS, projeto: sol.PROJETO,
    reservaAte: sol.RESERVA_ATE, repetido: !!repetido, nome: String(sol.NOME).split(' ')[0],
    itens: itens.map(i => ({ segmento: i.SEGMENTO, faixa: i.FAIXA, tipo: i.TIPO, materia: i.MATERIA,
      acabamento: i.ACABAMENTO, edicao: i.EDICAO, qtd: i.QTD }))
  };
}

/* ---------- Reservas vencidas ---------- */

/** Libera reservas vencidas. Chamar sempre dentro do lock. */
function expirarReservasInterno_() {
  const agora = agoraIso_();
  const tabSol = lerTabela_('SOLICITACOES');
  const vencidas = tabSol.linhas.filter(s => s.STATUS === STATUS.RESERVADO && s.RESERVA_ATE && String(s.RESERVA_ATE) < agora);
  if (!vencidas.length) return 0;
  const tabItens = lerTabela_('SOLICITACAO_ITENS'), tabMat = lerTabela_('MATERIAIS');
  const porId = {};
  tabMat.linhas.forEach(m => { porId[m.ID_MATERIAL] = m; });
  const movs = [], alterados = [], itensAlt = [];
  vencidas.forEach(s => {
    tabItens.linhas.filter(i => i.ID_SOLICITACAO === s.ID_SOLICITACAO && i.STATUS_ITEM === STATUS_ITEM.RESERVADO).forEach(i => {
      const m = porId[i.ID_MATERIAL];
      if (m) {
        movs.push(movimentar_(m, MOV.EXPIRACAO, { reservado: -Number(i.QTD) }, { quando: agora, qtd: Number(i.QTD),
          responsavel: 'Sistema', origem: 'Solicitação', idOrigem: s.ID_SOLICITACAO, obs: 'Prazo de reserva vencido em ' + s.RESERVA_ATE }));
        alterados.push(m);
      }
      i.STATUS_ITEM = STATUS_ITEM.LIBERADO; i.FINALIZADO_EM = agora; itensAlt.push(i);
    });
    s.STATUS = STATUS.EXPIRADA; s.ATUALIZADO_EM = agora; s.ATUALIZADO_POR = 'Sistema';
  });
  regravar_(tabItens, itensAlt);
  regravar_(tabSol, vencidas);
  gravarMovimentos_(tabMat, alterados, movs);
  vencidas.forEach(s => historico_('Sistema', 'Reserva expirada', s.ID_SOLICITACAO, 'Venceu em ' + s.RESERVA_ATE));
  return vencidas.length;
}

/** Função do acionador de tempo (instalado pelo setup). */
function expirarReservas() {
  return comLock_(() => expirarReservasInterno_(), 30000);
}

function liberarVencidasAgora_(u) {
  const n = comLock_(() => expirarReservasInterno_());
  historico_(u.nome, 'Liberou reservas vencidas', '', n + ' solicitação(ões)');
  return { liberadas: n };
}

/* ---------- Acompanhamento pela equipe ---------- */

const TRANSICOES = {};
TRANSICOES[STATUS.RESERVADO] = [STATUS.PROCESSANDO, STATUS.CONFIRMADA, STATUS.CANCELADO];
TRANSICOES[STATUS.PROCESSANDO] = [STATUS.RESERVADO, STATUS.CONFIRMADA, STATUS.CANCELADO];
TRANSICOES[STATUS.CONFIRMADA] = [];
TRANSICOES[STATUS.CANCELADO] = [];
TRANSICOES[STATUS.EXPIRADA] = [];

/**
 * Muda o status da solicitação.
 *  → Venda confirmada: converte a reserva em baixa (sai do físico e do reservado, entra no vendido).
 *  → Cancelado: devolve o reservado ao saldo disponível.
 * Itens já convertidos/liberados nunca são movimentados de novo.
 */
function atualizarStatus_(dados, u) {
  const novo = String(dados.status || '');
  if (!Object.keys(TRANSICOES).some(s => s === novo)) throw erro_('Status inválido.');
  return comLock_(() => {
    expirarReservasInterno_();
    const tabSol = lerTabela_('SOLICITACOES');
    const s = tabSol.linhas.find(x => x.ID_SOLICITACAO === dados.id);
    if (!s) throw erro_('Solicitação não encontrada.');
    if (s.STATUS === novo) return { solicitacoes: [limpo_(s)], semMudanca: true };
    if ((TRANSICOES[s.STATUS] || []).indexOf(novo) < 0) {
      throw erro_('Não é possível passar de "' + s.STATUS + '" para "' + novo + '".' +
        (s.STATUS === STATUS.EXPIRADA ? ' A reserva venceu; peça um novo envio do formulário.' : ''), 'TRANSICAO');
    }
    const quando = agoraIso_();
    const tabItens = lerTabela_('SOLICITACAO_ITENS'), tabMat = lerTabela_('MATERIAIS');
    const porId = {};
    tabMat.linhas.forEach(m => { porId[m.ID_MATERIAL] = m; });
    const reservados = tabItens.linhas.filter(i => i.ID_SOLICITACAO === s.ID_SOLICITACAO && i.STATUS_ITEM === STATUS_ITEM.RESERVADO);
    const movs = [], alterados = [];
    if (novo === STATUS.CONFIRMADA || novo === STATUS.CANCELADO) {
      reservados.forEach(i => {
        const m = porId[i.ID_MATERIAL];
        if (!m) throw erro_('Material ' + i.ID_MATERIAL + ' não encontrado.');
        const q = Number(i.QTD);
        if (novo === STATUS.CONFIRMADA) {
          movs.push(movimentar_(m, MOV.VENDA, { fisico: -q, reservado: -q, vendido: q }, { quando: quando, qtd: q,
            responsavel: u.nome, origem: 'Solicitação', idOrigem: s.ID_SOLICITACAO, obs: s.PROJETO }));
          i.STATUS_ITEM = STATUS_ITEM.VENDIDO;
        } else {
          movs.push(movimentar_(m, MOV.LIBERACAO, { reservado: -q }, { quando: quando, qtd: q, responsavel: u.nome,
            origem: 'Solicitação', idOrigem: s.ID_SOLICITACAO, obs: 'Cancelamento' + (dados.motivo ? ': ' + dados.motivo : '') }));
          i.STATUS_ITEM = STATUS_ITEM.LIBERADO;
        }
        i.FINALIZADO_EM = quando;
        alterados.push(m);
      });
    }
    const anterior = s.STATUS;
    s.STATUS = novo; s.ATUALIZADO_EM = quando; s.ATUALIZADO_POR = u.nome;
    if (dados.motivo) s.OBS_INTERNAS = (s.OBS_INTERNAS ? s.OBS_INTERNAS + '\n' : '') + '[' + quando.slice(0, 16).replace('T', ' ') + ' · ' + u.nome + '] ' + String(dados.motivo).slice(0, 500);
    regravar_(tabItens, reservados);
    regravar_(tabSol, [s]);
    gravarMovimentos_(tabMat, alterados, movs);
    historico_(u.nome, 'Mudou status', s.ID_SOLICITACAO, anterior + ' → ' + novo);
    return { solicitacoes: [limpo_(s)], itens: reservados.map(limpo_), materiais: alterados.map(limpo_), movimentacoes: movs };
  });
}

function salvarObsInterna_(dados, u) {
  return comLock_(() => {
    const tab = lerTabela_('SOLICITACOES');
    const s = tab.linhas.find(x => x.ID_SOLICITACAO === dados.id);
    if (!s) throw erro_('Solicitação não encontrada.');
    s.OBS_INTERNAS = String(dados.obs || '').slice(0, 4000);
    s.ATUALIZADO_EM = agoraIso_(); s.ATUALIZADO_POR = u.nome;
    regravar_(tab, [s]);
    historico_(u.nome, 'Editou observações internas', s.ID_SOLICITACAO, '');
    return { solicitacoes: [limpo_(s)] };
  });
}

/** Renova o prazo de uma reserva ainda aguardando validação (usa o prazo configurado). */
function renovarPrazo_(dados, u) {
  const prazo = Number(config_().PRAZO_RESERVA_DIAS);
  if (!(prazo > 0)) throw erro_('Não há prazo de reserva configurado. As reservas não vencem sozinhas.');
  return comLock_(() => {
    expirarReservasInterno_();
    const tab = lerTabela_('SOLICITACOES');
    const s = tab.linhas.find(x => x.ID_SOLICITACAO === dados.id);
    if (!s) throw erro_('Solicitação não encontrada.');
    if (s.STATUS !== STATUS.RESERVADO) throw erro_('Só é possível renovar o prazo de reservas aguardando validação.');
    const antes = s.RESERVA_ATE;
    s.RESERVA_ATE = somarDiasIso_(prazo); s.ATUALIZADO_EM = agoraIso_(); s.ATUALIZADO_POR = u.nome;
    regravar_(tab, [s]);
    historico_(u.nome, 'Renovou prazo da reserva', s.ID_SOLICITACAO, (antes || 'sem prazo') + ' → ' + s.RESERVA_ATE);
    return { solicitacoes: [limpo_(s)] };
  });
}

/** Configurações editáveis pela tela (somente gestor). */
function salvarConfig_(dados, u) {
  exigirGestor_(u);
  const permitidas = ['PRAZO_RESERVA_DIAS', 'FORMULARIO_ABERTO', 'MENSAGEM_FORMULARIO_FECHADO', 'MAX_ITENS_SOLICITACAO'];
  const chave = String(dados.chave || '');
  if (permitidas.indexOf(chave) < 0) throw erro_('Configuração não editável pela tela.');
  let valor = String(dados.valor === undefined ? '' : dados.valor).trim();
  if (chave === 'PRAZO_RESERVA_DIAS' && valor !== '') {
    const n = Number(valor);
    if (!isFinite(n) || n <= 0 || n > 365) throw erro_('O prazo precisa ser um número de dias entre 1 e 365, ou ficar em branco.');
    valor = String(n);
  }
  if (chave === 'FORMULARIO_ABERTO') valor = sim_(valor) ? 'SIM' : 'NAO';
  if (chave === 'MAX_ITENS_SOLICITACAO') {
    const n = Number(valor);
    if (!isFinite(n) || n < 1 || n > 100 || Math.floor(n) !== n) throw erro_('Informe um número inteiro entre 1 e 100.');
  }
  return comLock_(() => {
    const tab = lerTabela_('CONFIG');
    let l = tab.linhas.find(x => x.CHAVE === chave);
    const antes = l ? l.VALOR : '';
    if (l) { l.VALOR = valor; regravar_(tab, [l]); }
    else { l = { CHAVE: chave, VALOR: valor, DESCRICAO: '' }; acrescentar_(tab, [l]); }
    historico_(u.nome, 'Alterou configuração', chave, (antes || '(vazio)') + ' → ' + (valor || '(vazio)'));
    return { config: config_() };
  });
}
