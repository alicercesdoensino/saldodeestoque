'use strict';
/* ================================================================
   Estoque Alicerces — painel de saldo disponível
   Usado em duas telas: saldo.html (link para as clientes) e no menu
   "Saldo disponível" da área da equipe. Mostra só o disponível.
   ================================================================ */
window.SaldoView = (() => {
  const KIT = 'Kit completo';
  const MATERIAS = ['Língua Portuguesa', 'Matemática', 'Ciências', 'História', 'Geografia'];
  const COLUNAS = [[KIT, '', 'Kit completo'], ...MATERIAS.map(m => ['Matéria avulsa', m, m])];
  const SEGMENTOS = ['Educação Infantil', 'Ensino Fundamental I', 'Ensino Fundamental II'];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n0 = v => Number(v || 0).toLocaleString('pt-BR');
  const F = { segmento: '', acabamento: '', edicao: '', soDisponivel: false };

  const quando = iso => {
    if (!iso) return '';
    const d = new Date(String(iso).slice(0, 19));
    return isNaN(d) ? '' : d.toLocaleDateString('pt-BR') + ' às ' + String(iso).slice(11, 16);
  };

  /** Saldo de uma combinação na edição filtrada (ou somado, sem filtro de edição). */
  const qtd = c => !F.edicao ? Number(c.disponivel || 0)
    : (c.edicoes || []).filter(e => String(e.edicao) === F.edicao).reduce((a, e) => a + Number(e.disponivel || 0), 0);

  function html(combosBase, geradoEm, listaEdicoes) {
    const edicoes = (listaEdicoes && listaEdicoes.length ? listaEdicoes : [...new Set(combosBase.flatMap(c => (c.edicoes || []).map(e => String(e.edicao))))]).map(String).sort();
    if (F.edicao && !edicoes.includes(F.edicao)) F.edicao = '';
    const combos = combosBase.map(c => Object.assign({}, c, { disponivel: qtd(c) }));
    const filtrados = combos.filter(c => (!F.segmento || c.segmento === F.segmento) && (!F.acabamento || c.acabamento === F.acabamento));
    const soma = lista => lista.reduce((a, c) => a + Number(c.disponivel || 0), 0);
    const kits = soma(filtrados.filter(c => c.tipo === KIT));
    const avulsos = soma(filtrados.filter(c => c.tipo !== KIT));
    const comSaldo = filtrados.filter(c => c.disponivel > 0).length;
    const porChave = {};
    filtrados.forEach(c => { porChave[[c.segmento, c.faixa, c.tipo, c.materia || '', c.acabamento].join('|')] = c; });
    const acabs = F.acabamento ? [F.acabamento] : ['Furado', 'Encadernado'];
    const segs = SEGMENTOS.filter(s => !F.segmento || s === F.segmento);

    const linhas = segs.map(seg => {
      const faixas = [];
      combos.filter(c => c.segmento === seg).sort((a, b) => a.ordem - b.ordem).forEach(c => { if (!faixas.includes(c.faixa)) faixas.push(c.faixa); });
      const visiveis = faixas.filter(f => !F.soDisponivel || filtrados.some(c => c.segmento === seg && c.faixa === f && c.disponivel > 0));
      if (!visiveis.length) return '';
      return `<tr class="seg"><td colspan="${1 + COLUNAS.length * acabs.length}">${esc(seg)}</td></tr>` + visiveis.map(f => `<tr><td class="faixa">${esc(f)}</td>${COLUNAS.map(([tipo, materia]) => acabs.map(ac => {
        const c = porChave[[seg, f, tipo, materia, ac].join('|')];
        if (!c) return '<td class="vazio" aria-hidden="true"></td>';
        const n = Number(c.disponivel || 0);
        return `<td class="sv-cel ${n ? 'tem' : 'zero'}" title="${esc(f)} · ${esc(materia || 'Kit completo')} · ${esc(ac.toLowerCase())}: ${n ? n0(n) + ' disponível(is)' : 'esgotado'}">${n ? n0(n) : '–'}</td>`;
      }).join('')).join('')}</tr>`).join('');
    }).join('');

    // saldo por edição (respeita segmento e acabamento, ignora o filtro de edição)
    const base = combosBase.filter(c => (!F.segmento || c.segmento === F.segmento) && (!F.acabamento || c.acabamento === F.acabamento));
    const porEd = edicoes.map(ed => {
      const s = tipoKit => base.filter(c => (c.tipo === KIT) === tipoKit).reduce((a, c) => a + (c.edicoes || []).filter(e => String(e.edicao) === ed).reduce((x, e) => x + Number(e.disponivel || 0), 0), 0);
      return { ed, kits: s(true), avulsos: s(false) };
    });
    const tabelaEd = edicoes.length ? `<div class="sv-edicoes"><div class="sv-edicoes-tit"><strong>Saldo por edição</strong><small>clique numa edição para ver só ela na grade · a mais antiga sai primeiro nas solicitações</small></div>
      <div class="sv-ed-cards">${porEd.map(e => `<button class="sv-ed ${F.edicao === e.ed ? 'on' : ''} ${e.kits + e.avulsos ? '' : 'vazia'}" data-sv-ed="${esc(e.ed)}" aria-pressed="${F.edicao === e.ed}">
        <span class="sv-ed-ano">Edição ${esc(e.ed)}</span><span class="sv-ed-num"><b>${n0(e.kits)}</b> kits</span><span class="sv-ed-num"><b>${n0(e.avulsos)}</b> avulsos</span></button>`).join('')}</div></div>` : '';

    const sel = (id, rot, ops, v) => `<label class="mini">${rot}<select data-sv="${id}"><option value="">Todos</option>${ops.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
    return `<div class="stats tres sv-stats">
        <div class="stat destaque"><div class="stat-top"><span>Kits completos disponíveis${F.edicao ? ' · ed. ' + esc(F.edicao) : ''}</span></div><div class="stat-value">${n0(kits)}</div><div class="stat-note">kits prontos para solicitação</div></div>
        <div class="stat destaque"><div class="stat-top"><span>Matérias avulsas disponíveis${F.edicao ? ' · ed. ' + esc(F.edicao) : ''}</span></div><div class="stat-value">${n0(avulsos)}</div><div class="stat-note">volumes avulsos (contados à parte dos kits)</div></div>
        <div class="stat"><div class="stat-top"><span>Opções com saldo</span></div><div class="stat-value">${n0(comSaldo)}</div><div class="stat-note">de ${n0(filtrados.length)} combinações</div></div>
      </div>
      ${tabelaEd}
      <div class="filtros"><div class="toolbar">
        ${sel('edicao', 'Edição', edicoes, F.edicao)}${sel('segmento', 'Segmento', SEGMENTOS, F.segmento)}${sel('acabamento', 'Acabamento', ['Furado', 'Encadernado'], F.acabamento)}
        <label class="check-field" style="margin:0 0 0 6px"><input type="checkbox" data-sv="soDisponivel" ${F.soDisponivel ? 'checked' : ''}> Só faixas com saldo</label>
        <span class="spacer"></span><small class="sv-hora">Atualizado em ${esc(quando(geradoEm))}</small>
      </div></div>
      <div class="table-wrap sv-wrap">${linhas ? `<table class="inv-tabela sv-tabela"><thead>
        <tr><th class="faixa" rowspan="${acabs.length > 1 ? 2 : 1}">FAIXA / ANO</th>${COLUNAS.map(c => `<th class="grupo" colspan="${acabs.length}">${esc(c[2]).toUpperCase()}</th>`).join('')}</tr>
        ${acabs.length > 1 ? `<tr>${COLUNAS.map(() => '<th class="sub">FURADO</th><th class="sub">ENCAD.</th>').join('')}</tr>` : ''}
      </thead><tbody>${linhas}</tbody></table>` : '<div class="empty">Nenhum material disponível com esses filtros.</div>'}</div>
      <p class="sv-legenda"><span class="sv-chip tem">12</span> unidades disponíveis &nbsp; <span class="sv-chip zero">–</span> esgotado &nbsp; <span class="sv-chip vazio"></span> não existe nesse acabamento. Educação Infantil é vendida só como kit completo.</p>`;
  }

  /** Desenha no container e religa os filtros a cada mudança. */
  function montar(container, combos, geradoEm, edicoes) {
    const desenhar = () => { container.innerHTML = html(combos, geradoEm, edicoes); };
    container.onclick = e => {
      const b = e.target.closest('[data-sv-ed]'); if (!b) return;
      F.edicao = F.edicao === b.dataset.svEd ? '' : b.dataset.svEd; desenhar();
    };
    container.onchange = e => {
      const k = e.target.dataset.sv; if (!k) return;
      F[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      desenhar();
    };
    desenhar();
  }

  /** Saldo calculado a partir dos materiais da planilha (área da equipe, sem nova consulta). */
  function combosDeMateriais(materiais, edicoesAtivas) {
    const g = {};
    materiais.forEach(m => {
      if (!/^(sim|true|1)$/i.test(String(m.ATIVO)) || !edicoesAtivas.has(String(m.EDICAO))) return;
      const c = g[m.CHAVE] = g[m.CHAVE] || { segmento: m.SEGMENTO, faixa: m.FAIXA, ordem: Number(m.ORDEM), tipo: m.TIPO, materia: m.MATERIA || '', acabamento: m.ACABAMENTO, disponivel: 0, edicoes: [] };
      c.ordem = Math.min(c.ordem, Number(m.ORDEM));
      const d = Math.max(0, Number(m.FISICO || 0) - Number(m.RESERVADO || 0));
      c.disponivel += d;
      c.edicoes.push({ edicao: String(m.EDICAO), disponivel: d });
    });
    return Object.values(g).sort((a, b) => a.ordem - b.ordem);
  }

  return { montar, combosDeMateriais };
})();
