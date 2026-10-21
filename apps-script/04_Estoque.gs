/* =====================================================================
   04 · Saldos, movimentações, inventário e entradas
   Saldos por material:
     FISICO     = exemplares que existem na editora (inclui os reservados)
     RESERVADO  = parte do físico separada para solicitações em aberto
     VENDIDO    = acumulado de vendas confirmadas (já saíram do físico)
     DISPONÍVEL = FISICO − RESERVADO (o que o formulário pode oferecer)
   Toda mudança de saldo gera uma linha em MOVIMENTACOES.
   ===================================================================== */

const disponivel_ = m => Math.max(0, Number(m.FISICO || 0) - Number(m.RESERVADO || 0));

/** Identificador de movimentação: único sem gravar contador a cada linha. */
let SEQ_MOV_ = 0, LOTE_MOV_ = '';
function idMov_() {
  if (!LOTE_MOV_) LOTE_MOV_ = Utilities.formatDate(new Date(), FUSO, 'yyMMdd-HHmmss') + '-' + Utilities.getUuid().slice(0, 4).toUpperCase();
  return 'MOV-' + LOTE_MOV_ + '-' + String(++SEQ_MOV_).padStart(4, '0');
}

/**
 * Aplica uma variação de saldo a um material (objeto da aba MATERIAIS) e
 * devolve a linha de movimentação correspondente (para gravar depois, em lote).
 */
function movimentar_(m, tipo, deltas, ctx) {
  const dF = deltas.fisico || 0, dR = deltas.reservado || 0, dV = deltas.vendido || 0;
  const novoF = Number(m.FISICO || 0) + dF, novoR = Number(m.RESERVADO || 0) + dR, novoV = Number(m.VENDIDO || 0) + dV;
  if (novoF < 0) throw erro_('O estoque físico de ' + descreverMaterial_(m) + ' (' + m.EDICAO + ') ficaria negativo.');
  if (novoR < 0) throw erro_('A reserva de ' + descreverMaterial_(m) + ' (' + m.EDICAO + ') ficaria negativa.');
  if (novoV < 0) throw erro_('O total vendido de ' + descreverMaterial_(m) + ' ficaria negativo.');
  if (dR > 0 && novoR > novoF) throw erro_('Saldo insuficiente para reservar ' + descreverMaterial_(m) + ' (' + m.EDICAO + ').', 'SEM_SALDO');
  m.FISICO = novoF; m.RESERVADO = novoR; m.VENDIDO = novoV; m.ATUALIZADO_EM = ctx.quando || agoraIso_();
  return {
    ID_MOV: idMov_(), DATA_HORA: ctx.quando || agoraIso_(), TIPO: tipo,
    ID_MATERIAL: m.ID_MATERIAL, EDICAO: m.EDICAO, QTD: ctx.qtd !== undefined ? ctx.qtd : Math.abs(dF || dR || dV),
    DELTA_FISICO: dF, DELTA_RESERVADO: dR, DELTA_VENDIDO: dV, FISICO_APOS: novoF, RESERVADO_APOS: novoR,
    VENDIDO_APOS: novoV, RESPONSAVEL: ctx.responsavel || 'Sistema', ORIGEM: ctx.origem || '',
    ID_ORIGEM: ctx.idOrigem || '', OBS: ctx.obs || ''
  };
}

/** Grava os materiais alterados e as movimentações geradas. */
function gravarMovimentos_(tabMat, alterados, movs) {
  const unicos = [];
  alterados.forEach(m => { if (unicos.indexOf(m) < 0) unicos.push(m); });
  regravar_(tabMat, unicos);
  if (movs.length) acrescentar_({ nome: 'MOVIMENTACOES', sh: aba_('MOVIMENTACOES'), cab: ABAS.MOVIMENTACOES, linhas: [] }, movs);
}

function inteiro_(v, rotulo, min) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(String(v).replace(',', '.'));
  if (!isFinite(n) || Math.floor(n) !== n) throw erro_((rotulo || 'Quantidade') + ' precisa ser um número inteiro.');
  if (n < (min === undefined ? 0 : min)) throw erro_((rotulo || 'Quantidade') + ' não pode ser menor que ' + (min || 0) + '.');
  return n;
}

/**
 * Inventário (contagem física). Só os materiais com quantidade preenchida entram.
 * O saldo físico passa a ser a quantidade contada; a diferença vira um
 * "Ajuste de inventário" no histórico (não soma o estoque de novo).
 */
function registrarInventario_(dados, u) {
  const dataContagem = String(dados.dataContagem || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataContagem)) throw erro_('Informe a data da contagem.');
  if (dataContagem > hojeIso_()) throw erro_('A data da contagem não pode ser no futuro.');
  const responsavel = String(dados.responsavel || '').trim();
  if (responsavel.length < 2) throw erro_('Informe a pessoa responsável pela contagem.');
  const itens = (dados.itens || []).map(it => ({ id: String(it.idMaterial), qtd: inteiro_(it.qtd, 'Quantidade contada', 0), obs: String(it.obs || '').slice(0, 500) }))
    .filter(it => it.qtd !== null);
  if (!itens.length) throw erro_('Preencha a quantidade contada de pelo menos um material.');
  const vistos = {};
  itens.forEach(it => { if (vistos[it.id]) throw erro_('Material repetido na contagem.'); vistos[it.id] = true; });

  return comLock_(() => {
    const tabMat = lerTabela_('MATERIAIS');
    const porId = {};
    tabMat.linhas.forEach(m => { porId[m.ID_MATERIAL] = m; });
    const quando = agoraIso_();
    const idInv = 'INV-' + String(proximoNumero_('INVENTARIO')).padStart(4, '0');
    const edicoes = {}, linhasInv = [], movs = [], alterados = [], avisos = [];
    let ajustados = 0, liquido = 0;
    itens.forEach((it, i) => {
      const m = porId[it.id];
      if (!m) throw erro_('Material não encontrado: ' + it.id);
      edicoes[m.EDICAO] = true;
      const anterior = Number(m.FISICO || 0), ajuste = it.qtd - anterior;
      linhasInv.push({ ID_INV_ITEM: idInv + '-' + String(i + 1).padStart(3, '0'), ID_INVENTARIO: idInv, ID_MATERIAL: m.ID_MATERIAL,
        EDICAO: m.EDICAO, SEGMENTO: m.SEGMENTO, FAIXA: m.FAIXA, TIPO: m.TIPO, MATERIA: m.MATERIA, ACABAMENTO: m.ACABAMENTO,
        SALDO_ANTERIOR: anterior, QTD_CONTADA: it.qtd, AJUSTE: ajuste, RESERVADO_NA_HORA: Number(m.RESERVADO || 0), OBS: it.obs });
      if (it.qtd < Number(m.RESERVADO || 0)) {
        avisos.push(descreverMaterial_(m) + ' (' + m.EDICAO + '): contados ' + it.qtd + ', mas há ' + m.RESERVADO + ' reservados.');
      }
      if (ajuste !== 0) {
        ajustados++; liquido += ajuste;
        // A contagem pode ficar abaixo do reservado; o aviso orienta a equipe a revisar essas reservas.
        const mov = movimentar_(m, MOV.AJUSTE, { fisico: ajuste }, { quando: quando, qtd: Math.abs(ajuste), responsavel: u.nome,
          origem: 'Inventário', idOrigem: idInv, obs: (ajuste > 0 ? '+' : '') + ajuste + ' (de ' + anterior + ' para ' + it.qtd + ')' + (it.obs ? ' · ' + it.obs : '') });
        movs.push(mov); alterados.push(m);
      }
    });
    const cab = { ID_INVENTARIO: idInv, DATA_CONTAGEM: dataContagem, RESPONSAVEL_CONTAGEM: responsavel,
      EDICAO: Object.keys(edicoes).sort().join(', '), OBS: String(dados.obs || '').slice(0, 1000), REGISTRADO_POR: u.nome,
      REGISTRADO_EM: quando, ITENS_CONTADOS: itens.length, ITENS_AJUSTADOS: ajustados, AJUSTE_LIQUIDO: liquido };
    acrescentar_({ nome: 'INVENTARIOS', sh: aba_('INVENTARIOS'), cab: ABAS.INVENTARIOS, linhas: [] }, [cab]);
    acrescentar_({ nome: 'INVENTARIO_ITENS', sh: aba_('INVENTARIO_ITENS'), cab: ABAS.INVENTARIO_ITENS, linhas: [] }, linhasInv);
    gravarMovimentos_(tabMat, alterados, movs);
    historico_(u.nome, 'Registrou inventário', idInv, itens.length + ' itens contados, ' + ajustados + ' ajustados');
    return { inventario: limpo_(cab), avisos: avisos, materiais: alterados.map(limpo_), movimentacoes: movs };
  });
}

/** Entrada de material (chegada de exemplares, devolução etc.). */
function registrarEntrada_(dados, u) {
  const qtd = inteiro_(dados.qtd, 'Quantidade', 1);
  if (qtd === null) throw erro_('Informe a quantidade.');
  return comLock_(() => {
    const tabMat = lerTabela_('MATERIAIS');
    const m = tabMat.linhas.find(x => x.ID_MATERIAL === dados.idMaterial);
    if (!m) throw erro_('Material não encontrado.');
    const mov = movimentar_(m, MOV.ENTRADA, { fisico: qtd }, { responsavel: u.nome, origem: 'Entrada manual',
      idOrigem: '', obs: String(dados.obs || '').slice(0, 500) });
    gravarMovimentos_(tabMat, [m], [mov]);
    historico_(u.nome, 'Registrou entrada', m.ID_MATERIAL, '+' + qtd);
    return { materiais: [limpo_(m)], movimentacoes: [mov] };
  });
}

/**
 * Conferência: recalcula cada saldo a partir do histórico de movimentações
 * e aponta qualquer diferença com o saldo gravado em MATERIAIS.
 */
function conferirSaldos_() {
  const soma = {};
  lerTabela_('MOVIMENTACOES').linhas.forEach(mv => {
    const s = soma[mv.ID_MATERIAL] = soma[mv.ID_MATERIAL] || { f: 0, r: 0, v: 0 };
    s.f += Number(mv.DELTA_FISICO || 0); s.r += Number(mv.DELTA_RESERVADO || 0); s.v += Number(mv.DELTA_VENDIDO || 0);
  });
  const reservadoPorItens = {};
  lerTabela_('SOLICITACAO_ITENS').linhas.forEach(it => {
    if (it.STATUS_ITEM === STATUS_ITEM.RESERVADO) reservadoPorItens[it.ID_MATERIAL] = (reservadoPorItens[it.ID_MATERIAL] || 0) + Number(it.QTD || 0);
  });
  const diferencas = [];
  lerTabela_('MATERIAIS').linhas.forEach(m => {
    const s = soma[m.ID_MATERIAL] || { f: 0, r: 0, v: 0 };
    const rItens = reservadoPorItens[m.ID_MATERIAL] || 0;
    if (s.f !== Number(m.FISICO) || s.r !== Number(m.RESERVADO) || s.v !== Number(m.VENDIDO) || rItens !== Number(m.RESERVADO)) {
      diferencas.push({ idMaterial: m.ID_MATERIAL, descricao: descreverMaterial_(m), edicao: m.EDICAO,
        gravado: { fisico: m.FISICO, reservado: m.RESERVADO, vendido: m.VENDIDO },
        historico: { fisico: s.f, reservado: s.r, vendido: s.v }, reservadoEmSolicitacoes: rItens });
    }
  });
  return { conferidoEm: agoraIso_(), diferencas: diferencas };
}
