/* =====================================================================
   03 · Catálogo de materiais por edição
   Cada combinação válida (edição × segmento × faixa × tipo × matéria ×
   acabamento) é uma linha da aba MATERIAIS, com seus próprios saldos.
   ===================================================================== */

const ABREV_ACAB = { 'Furado': 'FUR', 'Encadernado': 'ENC' };

/** Chave da combinação, sem a edição (usada para prioridade de saída por edição). */
function chaveCombo_(segCod, faixaCod, tipo, materia, acabamento) {
  return [segCod, faixaCod, tipo === TIPO_KIT ? 'KIT' : 'AV', tipo === TIPO_KIT ? 'COMPLETO' : COD_MATERIA[materia],
    ABREV_ACAB[acabamento]].join('-');
}

/** Todas as combinações válidas de uma edição, já na ordem de exibição. */
function combinacoesDaEdicao_(edicao) {
  const lista = [];
  let ordem = 0;
  SEGMENTOS.forEach(seg => {
    seg.faixas.forEach(([faixa, faixaCod, acabamentos]) => {
      seg.tipos.forEach(tipo => {
        const materias = tipo === TIPO_KIT ? [''] : MATERIAS;
        materias.forEach(materia => {
          acabamentos.forEach(acab => {
            ordem++;
            const chave = chaveCombo_(seg.cod, faixaCod, tipo, materia, acab);
            lista.push({ ID_MATERIAL: edicao + '-' + chave, CHAVE: chave, EDICAO: String(edicao), SEGMENTO: seg.nome,
              FAIXA: faixa, ORDEM: ordem, TIPO: tipo, MATERIA: materia, ACABAMENTO: acab,
              FISICO: 0, RESERVADO: 0, VENDIDO: 0, ATUALIZADO_EM: agoraIso_(), ATIVO: 'SIM' });
          });
        });
      });
    });
  });
  return lista;
}

/** Cria a edição e as combinações que ainda não existem (pode ser repetida sem duplicar). */
function garantirEdicao_(edicao, obs) {
  const ed = String(edicao).trim();
  if (!/^\d{4}$/.test(ed)) throw erro_('Informe a edição com 4 dígitos, por exemplo 2024.');
  const tabEd = lerTabela_('EDICOES');
  let criada = false;
  if (!tabEd.linhas.some(l => String(l.EDICAO) === ed)) {
    acrescentar_(tabEd, [{ EDICAO: ed, ATIVA: 'SIM', CRIADA_EM: agoraIso_(), OBS: obs || '' }]);
    criada = true;
  }
  const tabMat = lerTabela_('MATERIAIS');
  const existentes = {};
  tabMat.linhas.forEach(m => { existentes[m.ID_MATERIAL] = true; });
  const novas = combinacoesDaEdicao_(ed).filter(m => !existentes[m.ID_MATERIAL]);
  acrescentar_(tabMat, novas);
  return { edicao: ed, edicaoCriada: criada, combinacoesCriadas: novas.length };
}

function adicionarEdicao_(dados, u) {
  exigirGestor_(u);
  return comLock_(() => {
    const r = garantirEdicao_(dados.edicao, dados.obs);
    historico_(u.nome, 'Cadastrou edição', String(dados.edicao), r.combinacoesCriadas + ' combinações');
    return r;
  });
}

function ativarEdicao_(dados, u) {
  exigirGestor_(u);
  return comLock_(() => {
    const tab = lerTabela_('EDICOES');
    const e = tab.linhas.find(l => String(l.EDICAO) === String(dados.edicao));
    if (!e) throw erro_('Edição não encontrada.');
    e.ATIVA = dados.ativa ? 'SIM' : 'NAO';
    regravar_(tab, [e]);
    historico_(u.nome, dados.ativa ? 'Ativou edição' : 'Desativou edição', e.EDICAO, '');
    return { edicao: limpo_(e) };
  });
}

/** Descrição legível de uma combinação. */
function descreverMaterial_(m) {
  return [m.FAIXA, m.TIPO === TIPO_KIT ? 'Kit completo' : m.MATERIA, m.ACABAMENTO.toLowerCase()].join(' · ');
}
