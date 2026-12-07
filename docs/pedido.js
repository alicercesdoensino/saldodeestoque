'use strict';
/* ================================================================
   Estoque Alicerces — formulário público para famílias educadoras
   Mostra só o que tem saldo, reserva ao enviar e nunca exibe dados
   pessoais de outras pessoas.
   ================================================================ */
(() => {
const API_URL = new URLSearchParams(location.search).get('api') || window.ESTOQUE_API_URL || '';
const $ = id => document.getElementById(id);
const app = $('app'), dlg = $('resumo-dialog');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dig = v => String(v || '').replace(/\D/g, '');
const KIT = 'Kit completo', AVULSO = 'Matéria avulsa';
const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

let CAT = null, porChave = {}, PRECOS = null;
let carrinho = []; // [{ chave, qtd }]
const sel = { segmento: '', faixa: '', tipo: '', materia: '', acabamento: '', qtd: 1 };
let dados = { semNumero: false }, projeto = '', pagamento = { forma: '', parcelas: '' }, curso = '', tipoPessoa = '';
let enviando = false, alocacaoAtual = null, projetoEnviado = '';

/* Código único do envio: se a internet cair e a família tentar de novo, o servidor reconhece e não duplica. */
const ss = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} }, del(k) { try { sessionStorage.removeItem(k); } catch {} } };
function idEnvio() {
  let id = ss.get('estoque-id-envio');
  if (!id) { id = 'ENV-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12); ss.set('estoque-id-envio', id); }
  return id;
}

async function api(acao, d = {}) {
  if (!API_URL) throw new Error('Formulário ainda não configurado. Avise a coordenação do seu projeto.');
  let resp;
  try { resp = await fetch(API_URL, { method: 'POST', body: JSON.stringify({ acao, dados: d }), redirect: 'follow' }); }
  catch { const e = new Error('Sem conexão com o servidor. Confira sua internet e tente de novo.'); e.codigo = 'REDE'; throw e; }
  let json;
  try { json = await resp.json(); } catch { const e = new Error('O servidor não respondeu como esperado. Tente de novo em instantes.'); e.codigo = 'REDE'; throw e; }
  if (!json.ok) { const e = new Error(json.erro || 'Não foi possível concluir.'); e.codigo = json.codigo; e.extra = json.extra; throw e; }
  return json.resultado;
}
function toast(t, erro) {
  const el = $('toast');
  try { if (!el.popover) el.popover = 'manual'; if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } catch {}
  el.textContent = t; el.classList.toggle('erro', !!erro); el.classList.add('visible');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('visible'), erro ? 9000 : 3500);
}

/* ---------- Disponibilidade ---------- */
const noCarrinho = chave => carrinho.filter(c => c.chave === chave).reduce((a, c) => a + c.qtd, 0);
const restante = chave => porChave[chave] ? Math.max(0, porChave[chave].disponivel - noCarrinho(chave)) : 0;
const combos = filtro => CAT.combos.filter(c => Object.keys(filtro).every(k => !filtro[k] || c[k] === filtro[k]));
const soma = lista => lista.reduce((a, c) => a + restante(c.chave), 0);
const descCombo = c => `${c.faixa} · ${c.tipo === KIT ? 'Kit completo' : c.materia} · ${String(c.acabamento).toLowerCase()}`;
const segmentoDe = nome => CAT.segmentos.find(s => s.nome === nome);
function comboSelecionado() {
  if (!sel.segmento || !sel.faixa || !sel.tipo || !sel.acabamento || (sel.tipo === AVULSO && !sel.materia)) return null;
  return CAT.combos.find(c => c.segmento === sel.segmento && c.faixa === sel.faixa && c.tipo === sel.tipo && c.acabamento === sel.acabamento && (sel.tipo === KIT || c.materia === sel.materia)) || null;
}
/** Ajusta a seleção para nunca ficar presa numa opção sem saldo; preenche sozinho quando só há uma escolha. */
function normalizarSelecao() {
  const seg = segmentoDe(sel.segmento);
  if (!seg) { Object.assign(sel, { segmento: '', faixa: '', tipo: '', materia: '', acabamento: '' }); return; }
  if (sel.faixa && !seg.faixas.some(f => f.nome === sel.faixa)) sel.faixa = '';
  if (sel.faixa && !soma(combos({ segmento: sel.segmento, faixa: sel.faixa }))) sel.faixa = '';
  const tiposOk = seg.tipos.filter(t => sel.faixa && soma(combos({ segmento: sel.segmento, faixa: sel.faixa, tipo: t })));
  if (!tiposOk.includes(sel.tipo)) sel.tipo = tiposOk.length === 1 ? tiposOk[0] : '';
  if (sel.tipo !== AVULSO) sel.materia = '';
  else if (sel.materia && !soma(combos({ segmento: sel.segmento, faixa: sel.faixa, tipo: AVULSO, materia: sel.materia }))) sel.materia = '';
  const base = { segmento: sel.segmento, faixa: sel.faixa, tipo: sel.tipo, materia: sel.tipo === AVULSO ? sel.materia : '' };
  const prontoParaAcab = sel.faixa && sel.tipo && (sel.tipo === KIT || sel.materia);
  const acabsOk = prontoParaAcab ? ['Furado', 'Encadernado'].filter(a => soma(combos(Object.assign({}, base, { acabamento: a })))) : [];
  if (!acabsOk.includes(sel.acabamento)) sel.acabamento = acabsOk.length === 1 ? acabsOk[0] : '';
  const c = comboSelecionado();
  const max = c ? restante(c.chave) : 0;
  sel.qtd = Math.min(Math.max(1, Number(sel.qtd) || 1), Math.max(1, max));
}

/* ---------- Tela principal ---------- */
function tela() {
  if (!CAT.aberto) {
    app.innerHTML = `<section class="panel fechado"><h1>Formulário pausado</h1><p>${esc(CAT.mensagem)}</p></section>`;
    return;
  }
  const temOutro = CAT.projetos.some(p => /^outro/i.test(p.nome));
  app.innerHTML = `<div class="pub-intro page-heading"><div><div class="eyebrow">PONTA DE ESTOQUE · MATERIAIS ALICERCES</div><h1>Solicite seus materiais</h1>
    <p class="subtitle">Escolha o projeto, os materiais e informe os dados de quem está comprando. Mostramos apenas o que está disponível agora. Ao enviar, os itens ficam reservados e a equipe da Alicerces entra em contato.</p></div></div>
    <section class="panel" aria-labelledby="p3"><div class="passo"><span class="numero">1</span><div><h2 id="p3">Projeto de origem *</h2><p>Escolha o projeto pelo qual esta solicitação está sendo feita.${temOutro ? ' Se não participa de nenhum deles, escolha <strong>Outro</strong>.' : ''}</p></div></div>
      <fieldset style="border:0;padding:0;margin:0"><legend class="sr-only">Projeto de origem</legend><div class="projeto-opcoes ${CAT.projetos.length > 2 ? 'tres' : ''}">${CAT.projetos.map(p => `<label class="projeto-op"><input type="radio" name="projeto" value="${esc(p.id)}" ${projeto === p.id ? 'checked' : ''}><span><strong>${esc(p.nome)}</strong>${p.coordenacao ? `<small>Coordenação: ${esc(p.coordenacao)}</small>` : ''}</span></label>`).join('')}</div></fieldset>
    </section>
    <section class="panel" aria-labelledby="p1"><div class="passo"><span class="numero">2</span><div><h2 id="p1">Escolha os materiais</h2><p>Você pode adicionar vários itens: faixas, matérias e acabamentos diferentes.</p></div></div>
      <div id="seletor"></div><div class="carrinho" id="carrinho" aria-live="polite"></div></section>
    <form id="dados-form" novalidate autocomplete="on">
      <section class="panel" aria-labelledby="pcurso"><div class="passo"><span class="numero">3</span><div><h2 id="pcurso">Curso Renovando a Mente do Educador *</h2><p>Deseja o curso Renovando a Mente do Educador?${PRECOS && PRECOS.curso ? ` <strong>(${brl(PRECOS.curso.valor)} para o ${esc(String(PRECOS.curso.validade || '').toLowerCase())})</strong>` : ''}</p></div></div>
        <fieldset style="border:0;padding:0;margin:0"><legend class="sr-only">Deseja o curso Renovando a Mente do Educador?</legend><div class="curso-opcoes">${['Sim', 'Não'].map(v => `<label class="projeto-op"><input type="radio" name="curso" value="${v}" ${curso === v ? 'checked' : ''}><span><strong>${v}</strong>${v === 'Sim' && PRECOS && PRECOS.curso ? `<small>${brl(PRECOS.curso.valor)} · ${esc(PRECOS.curso.validade || '')}</small>` : ''}</span></label>`).join('')}</div></fieldset>
      </section>
      <section class="panel" aria-labelledby="p2"><div class="passo"><span class="numero">4</span><div><h2 id="p2">Dados para a venda *</h2><p>Esta venda será gerada para uma pessoa física ou para uma pessoa jurídica? Todos os campos com * são obrigatórios.</p></div></div>
        <fieldset style="border:0;padding:0;margin:0 0 18px"><legend class="sr-only">Tipo de comprador</legend><div class="curso-opcoes tipo-pessoa">${[['Física', 'Pessoa física', 'CPF'], ['Jurídica', 'Pessoa jurídica', 'CNPJ']].map(([v, t, d]) => `<label class="projeto-op"><input type="radio" name="tipoPessoa" value="${v}" ${tipoPessoa === v ? 'checked' : ''}><span><strong>${t}</strong><small>${d}</small></span></label>`).join('')}</div></fieldset>
        <div id="dados-campos">${camposDados()}</div>
        <div class="armadilha" aria-hidden="true"><label>Não preencha<input type="text" name="site" tabindex="-1" autocomplete="off"></label></div>
      </section>
      <section class="panel" aria-labelledby="p4"><div class="passo"><span class="numero">5</span><div><h2 id="p4">Forma de pagamento *</h2><p>Como você prefere pagar. A cobrança é feita depois, quando a equipe entrar em contato.</p></div></div>
        <fieldset style="border:0;padding:0;margin:0"><legend class="sr-only">Forma de pagamento</legend><div class="pagto-opcoes">${FORMAS.map(f => `<label class="projeto-op"><input type="radio" name="pagto" value="${esc(f.v)}" ${pagamento.forma === f.v ? 'checked' : ''}><span><strong>${esc(f.v)}</strong><small>${esc(f.d)}</small></span></label>`).join('')}</div></fieldset>
        <div id="parcelas-box">${caixaParcelas()}</div>
      </section>
      <div class="enviar-barra"><p class="form-error" id="erro-geral" role="alert"></p><button class="button orange" type="submit" id="btn-revisar" style="padding:14px 22px;font-size:13px">Revisar e enviar solicitação</button></div>
    </form>`;
  const f = $('dados-form');
  Object.keys(dados).forEach(k => { if (f[k] && typeof dados[k] === 'string') f[k].value = dados[k]; });
  desenharSeletor(); desenharCarrinho();
}
/** Campos do comprador conforme pessoa física ou jurídica (telefone, e-mail e endereço nos dois). */
function camposDados() {
  if (!tipoPessoa) return '<p class="carrinho-vazio">Escolha acima se a venda é para pessoa física ou jurídica para preencher os dados.</p>';
  const pf = tipoPessoa === 'Física';
  return (pf ? `
    <div class="form-row">${campo('Nome completo', 'nome', 'text', 'autocomplete="name" maxlength="150"')}</div>
    <div class="form-row">${campo('CPF', 'cpf', 'text', 'inputmode="numeric" maxlength="14" placeholder="000.000.000-00" data-mask="cpf"')}${campo('RG', 'rg', 'text', 'maxlength="20"')}${campo('Data de nascimento', 'nascimento', 'text', 'inputmode="numeric" maxlength="10" placeholder="dd/mm/aaaa" data-mask="data" autocomplete="bday"')}</div>` : `
    <div class="form-row">${campo('Razão social', 'razao', 'text', 'autocomplete="organization" maxlength="150"')}${campo('Nome fantasia', 'fantasia', 'text', 'maxlength="150"')}</div>
    <div class="form-row">${campo('CNPJ', 'cnpj', 'text', 'maxlength="18" placeholder="00.000.000/0000-00" data-mask="cnpj" autocapitalize="characters"')}</div>`) + `
    <div class="form-row">${campo('Telefone (com DDD)', 'telefone', 'tel', 'inputmode="tel" maxlength="15" placeholder="(00) 00000-0000" data-mask="tel" autocomplete="tel"')}${campo('E-mail', 'email', 'email', 'autocomplete="email" maxlength="150"')}</div>
    <h3 class="sec-title" style="margin-top:6px">Endereço</h3>
    <div class="form-row">${campo('CEP <span class="cep-status" id="cep-status"></span>', 'cep', 'text', 'inputmode="numeric" maxlength="9" placeholder="00000-000" data-mask="cep" autocomplete="postal-code"')}${campo('Rua / logradouro', 'logradouro', 'text', 'autocomplete="address-line1" maxlength="150"')}</div>
    <div class="form-row"><div class="campo-num">${campo('Número', 'numero', 'text', 'maxlength="10" inputmode="numeric"' + (dados.semNumero ? ' disabled' : ''))}<label class="check-field"><input type="checkbox" id="sem-numero" ${dados.semNumero ? 'checked' : ''}> Sem número</label></div>${campo('Complemento', 'complemento', 'text', 'maxlength="80" placeholder="Apto, bloco, sala…"', false)}</div>
    <div class="form-row">${campo('Bairro', 'bairro', 'text', 'maxlength="80"')}${campo('Município', 'municipio', 'text', 'maxlength="80" autocomplete="address-level2"')}<label class="field">UF *<select name="uf" required autocomplete="address-level1"><option value="">Selecione</option>${UFS.map(u => `<option ${dados.uf === u ? 'selected' : ''}>${u}</option>`).join('')}</select></label></div>`;
}
/** Redesenha os campos ao trocar PF/PJ, mantendo o que já foi digitado. */
function trocarTipoPessoa(v) {
  tipoPessoa = v;
  $('dados-campos').innerHTML = camposDados();
  const f = $('dados-form');
  Object.keys(dados).forEach(k => { if (f[k] && f[k].tagName && typeof dados[k] === 'string') f[k].value = dados[k]; });
  const primeiro = f.querySelector('#dados-campos input'); if (primeiro) primeiro.focus();
}
function campo(rotulo, nome, tipo, extra = '', req = true) {
  return `<label class="field">${rotulo}${req ? ' *' : ''}<input type="${tipo}" name="${nome}" ${req ? 'required' : ''} ${extra}></label>`;
}

/* ---------- Preços (arquivo precos.json, o mesmo da área da equipe) ---------- */
const brl = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
async function carregarPrecos() {
  if (PRECOS) return;
  try { const r = await fetch('precos.json', { cache: 'no-cache' }); if (r.ok) PRECOS = await r.json(); } catch { /* sem preços: o resumo segue sem valores */ }
}
/** Preço do kit: condição especial do projeto, se houver; senão, a tabela geral. Matérias avulsas: sem preço definido. */
function precoKit(edicao, segmento, tipo, projetoId) {
  if (!PRECOS || tipo !== KIT) return null;
  const esp = (PRECOS.precosPorProjeto || []).find(x => x.projetoId === projetoId && String(x.edicao) === String(edicao) && (x.segmento === '*' || x.segmento === segmento));
  if (esp) return Number(esp.valor);
  const p = PRECOS.precos.find(x => String(x.edicao) === String(edicao) && x.segmento === segmento);
  return p ? Number(p.valor) : null;
}
/** Soma: [{ segmento, tipo, edicao, qtd }] → { materiais, curso, total, semPreco }. */
function calcularValores(linhas, querCurso, projetoId) {
  let materiais = 0, semPreco = false;
  linhas.forEach(l => { const v = precoKit(l.edicao, l.segmento, l.tipo, projetoId); if (v === null) semPreco = true; else materiais += v * Number(l.qtd); });
  const valorCurso = querCurso === 'Sim' && PRECOS && PRECOS.curso ? Number(PRECOS.curso.valor) : 0;
  return { materiais, curso: valorCurso, total: materiais + valorCurso, semPreco };
}
function blocoValores(v, completo) {
  if (!PRECOS) return '';
  return `<div class="valores-pedido"><h3>Valor do pedido</h3>
    <div class="vp-linha"><span>Materiais</span><span>${brl(v.materiais)}</span></div>
    ${v.curso ? `<div class="vp-linha"><span>Curso Renovando a Mente do Educador <small>(${esc(PRECOS.curso.validade || '')})</small></span><span>${brl(v.curso)}</span></div>` : ''}
    <div class="vp-linha vp-total"><span>Total</span><span>${brl(v.total)}</span></div>
    ${v.semPreco ? '<p class="vp-nota">Matérias avulsas: o valor será informado pela nossa equipe.</p>' : ''}
    <p class="vp-nota">${completo ? 'Valor sem o frete. ' : ''}O frete é calculado depois: nossa equipe entra em contato com o valor total do pedido com frete.</p></div>`;
}

/* ---------- Forma de pagamento ---------- */
const FORMAS = [{ v: 'PIX', d: 'Pagamento instantâneo' }, { v: 'Débito', d: 'Cartão de débito' }, { v: 'Crédito', d: 'Cartão de crédito, em até 3x' }];
const maxParcelas = () => (CAT && CAT.pagamento && CAT.pagamento.maxParcelas) || 3;
const textoParcela = n => Number(n) === 1 ? '1x · à vista' : n + 'x · parcelado';
function caixaParcelas() {
  if (pagamento.forma !== 'Crédito') return '';
  return `<div class="parcelas" role="radiogroup" aria-label="Número de parcelas"><span class="parcelas-rotulo">Em quantas parcelas? *</span>${Array.from({ length: maxParcelas() }, (_, i) => i + 1).map(n => `<label class="parcela-op"><input type="radio" name="parcelas" value="${n}" ${Number(pagamento.parcelas) === n ? 'checked' : ''}><span>${textoParcela(n)}</span></label>`).join('')}</div>`;
}
function descPagamento() {
  if (pagamento.forma !== 'Crédito') return pagamento.forma;
  return Number(pagamento.parcelas) === 1 ? 'Crédito à vista (1x)' : `Crédito em ${pagamento.parcelas}x`;
}

/* ---------- Seletor de material ---------- */
function opcao(valor, rotulo, livre, selecionado) {
  return `<option value="${esc(valor)}" ${selecionado ? 'selected' : ''} ${livre ? '' : 'disabled'}>${esc(rotulo)}${livre ? '' : ' — esgotado'}</option>`;
}
function desenharSeletor() {
  normalizarSelecao();
  const seg = segmentoDe(sel.segmento);
  const segOpts = CAT.segmentos.map(s => opcao(s.nome, s.nome, soma(combos({ segmento: s.nome })) > 0, s.nome === sel.segmento)).join('');
  const faixaOpts = seg ? seg.faixas.map(f => opcao(f.nome, f.nome, soma(combos({ segmento: seg.nome, faixa: f.nome })) > 0, f.nome === sel.faixa)).join('') : '';
  const tipoOpts = seg && sel.faixa ? seg.tipos.map(t => opcao(t, t, soma(combos({ segmento: seg.nome, faixa: sel.faixa, tipo: t })) > 0, t === sel.tipo)).join('') : '';
  const matOpts = sel.tipo === AVULSO ? CAT.materias.map(m => opcao(m, m, soma(combos({ segmento: seg.nome, faixa: sel.faixa, tipo: AVULSO, materia: m })) > 0, m === sel.materia)).join('') : '';
  const faixaInfo = seg && sel.faixa ? seg.faixas.find(f => f.nome === sel.faixa) : null;
  const acabOpts = faixaInfo && sel.tipo && (sel.tipo === KIT || sel.materia) ? faixaInfo.acabamentos.map(a => opcao(a, a, soma(combos({ segmento: seg.nome, faixa: sel.faixa, tipo: sel.tipo, materia: sel.tipo === AVULSO ? sel.materia : '', acabamento: a })) > 0, a === sel.acabamento)).join('') : '';
  const c = comboSelecionado(), max = c ? restante(c.chave) : 0;
  const so1Tipo = seg && seg.tipos.length === 1;
  $('seletor').innerHTML = `<div class="seletor">
    <label class="field">Segmento<select id="s-segmento"><option value="">Selecione</option>${segOpts}</select></label>
    <label class="field">Faixa etária / ano escolar<select id="s-faixa" ${seg ? '' : 'disabled'}><option value="">${seg ? 'Selecione' : 'Escolha o segmento'}</option>${faixaOpts}</select></label>
    <label class="field">Modalidade<select id="s-tipo" ${sel.faixa && !so1Tipo ? '' : 'disabled'}><option value="">${sel.faixa ? 'Selecione' : 'Escolha a faixa'}</option>${tipoOpts}</select></label>
    ${sel.tipo === AVULSO ? `<label class="field">Matéria<select id="s-materia"><option value="">Selecione</option>${matOpts}</select></label>` : ''}
    <label class="field">Acabamento<select id="s-acabamento" ${acabOpts ? '' : 'disabled'}><option value="">${acabOpts ? 'Selecione' : '—'}</option>${acabOpts}</select></label>
    <label class="field">Quantidade<input type="number" id="s-qtd" min="1" max="${max || 1}" step="1" value="${sel.qtd}" ${c && max ? '' : 'disabled'}></label>
  </div>
  <div class="seletor-acoes"><button type="button" class="button" id="btn-add" ${c && max ? '' : 'disabled'}>+ Adicionar à solicitação</button>
    <span class="disp-info ${c ? (max ? 'ok' : 'esgotado') : ''}" aria-live="polite">${c ? (max ? `${max} disponível(is) para esta escolha` : (noCarrinho(c.chave) ? 'Você já adicionou todo o saldo disponível deste item' : 'Esgotado')) : (seg && so1Tipo ? 'Educação Infantil: disponível como kit completo.' : 'Escolha as opções para ver a disponibilidade.')}</span></div>`;
}
function adicionar() {
  const c = comboSelecionado(); if (!c) return;
  const q = Math.floor(Number($('s-qtd').value));
  const max = restante(c.chave);
  if (!(q >= 1)) { toast('Informe a quantidade.', true); return; }
  if (q > max) { toast(`Só há ${max} disponível(is) deste item.`, true); return; }
  const ja = carrinho.find(x => x.chave === c.chave);
  if (ja) ja.qtd += q; else carrinho.push({ chave: c.chave, qtd: q });
  toast(`Adicionado: ${q}× ${descCombo(c)}`);
  // mantém segmento e faixa para facilitar adicionar outras matérias do mesmo ano
  Object.assign(sel, { materia: '', acabamento: '', qtd: 1 });
  desenharSeletor(); desenharCarrinho();
  const prox = $('s-materia') || $('s-faixa'); if (prox && !prox.disabled) prox.focus();
}
function desenharCarrinho() {
  const total = carrinho.reduce((a, c) => a + c.qtd, 0);
  $('carrinho').innerHTML = carrinho.length ? `<h3 class="sec-title" style="margin-top:12px">Sua solicitação</h3>` + carrinho.map((it, i) => {
    const c = porChave[it.chave];
    const disp = c ? c.disponivel : 0;
    return `<div class="carrinho-item"><div><strong>${c ? esc(descCombo(c)) : esc(it.chave)}</strong><small>${c ? esc(c.segmento) : ''}</small>${it.qtd > disp ? `<small class="alerta">Agora só há ${disp} disponível(is). Ajuste a quantidade.</small>` : ''}</div>
      <div class="qtd-ctrl"><button type="button" data-menos="${i}" aria-label="Diminuir" ${it.qtd <= 1 ? 'disabled' : ''}>−</button><input type="number" min="1" max="${disp}" value="${it.qtd}" data-qtd="${i}" aria-label="Quantidade de ${c ? esc(descCombo(c)) : ''}"><button type="button" data-mais="${i}" aria-label="Aumentar" ${it.qtd >= disp ? 'disabled' : ''}>+</button></div>
      <button type="button" class="icon-button" data-remover="${i}" aria-label="Remover ${c ? esc(descCombo(c)) : 'item'}">×</button></div>`;
  }).join('') + `<div class="carrinho-total"><span>${carrinho.length} item(ns)</span><span><strong>${total}</strong> unidade(s)</span></div>` : '<p class="carrinho-vazio">Nenhum material adicionado ainda.</p>';
}

/* ---------- Máscaras e CEP ---------- */
const MASCARAS = {
  cpf: v => dig(v).slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'),
  cep: v => dig(v).slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2'),
  tel: v => { const d = dig(v).slice(0, 11); return d.length <= 10 ? d.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2') : d.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2'); },
  data: v => dig(v).slice(0, 8).replace(/(\d{2})(\d)/, '$1/$2').replace(/(\d{2})(\d)/, '$1/$2'),
  cnpj: v => {
    const c = String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    const t = c.slice(0, 12) + c.slice(12).replace(/\D/g, '').slice(0, 2);
    return t.replace(/^(.{2})(.{1,3})?(.{1,3})?(.{1,4})?(.{1,2})?$/, (m, a, b, c2, d, e) => a + (b ? '.' + b : '') + (c2 ? '.' + c2 : '') + (d ? '/' + d : '') + (e ? '-' + e : ''));
  }
};
/** CNPJ numérico ou alfanumérico (padrão da Receita a partir de 2026): 12 caracteres + 2 dígitos verificadores. */
function cnpjValido(v) {
  const c = String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(\d)\1{13}$/.test(c)) return false;
  const dv = n => { let s = 0, p = 2; for (let i = n - 1; i >= 0; i--) { s += (c.charCodeAt(i) - 48) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return r < 2 ? 0 : 11 - r; };
  return dv(12) === Number(c[12]) && dv(13) === Number(c[13]);
}
function cpfValido(cpf) {
  const c = dig(cpf); if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  const dv = n => { let s = 0; for (let i = 0; i < n; i++) s += Number(c[i]) * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === Number(c[9]) && dv(10) === Number(c[10]);
}
function dataIso(br) {
  const m = String(br || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/); if (!m) return '';
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  if (d.getFullYear() !== +m[3] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[1] || +m[3] < 1900 || d > new Date()) return '';
  return `${m[3]}-${m[2]}-${m[1]}`;
}
async function buscarCep(cep) {
  const st = $('cep-status'); const f = $('dados-form');
  if (dig(cep).length !== 8) return;
  st.textContent = 'buscando…';
  try {
    const r = await fetch(`https://viacep.com.br/ws/${dig(cep)}/json/`);
    const j = await r.json();
    if (j.erro) { st.textContent = 'CEP não encontrado — preencha à mão'; return; }
    const set = (n, v) => { if (v && f[n]) { f[n].value = v; dados[n] = v; f[n].setCustomValidity(''); } };
    set('logradouro', j.logradouro); set('bairro', j.bairro); set('municipio', j.localidade); set('uf', j.uf);
    st.textContent = 'endereço preenchido — confira';
    if (!dados.semNumero) f.numero.focus();
  } catch { st.textContent = 'não foi possível buscar — preencha à mão'; }
}
/** Validações com mensagens claras, antes de enviar ao servidor. */
function validarDados(f) {
  const msg = (n, ok, texto) => { if (f[n]) f[n].setCustomValidity(ok ? '' : texto); };
  const v = n => (f[n] && f[n].value || '').trim();
  if (tipoPessoa === 'Física') {
    msg('nome', v('nome').split(/\s+/).length >= 2 && v('nome').length >= 5, 'Informe nome e sobrenome.');
    msg('cpf', cpfValido(v('cpf')), 'CPF inválido. Confira os números.');
    msg('rg', dig(v('rg')).length >= 4, 'Informe o RG.');
    msg('nascimento', !!dataIso(v('nascimento')), 'Use o formato dd/mm/aaaa.');
  } else {
    msg('razao', v('razao').length >= 3, 'Informe a razão social.');
    msg('fantasia', v('fantasia').length >= 2, 'Informe o nome fantasia.');
    msg('cnpj', cnpjValido(v('cnpj')), 'CNPJ inválido. Confira os números.');
  }
  msg('telefone', [10, 11].includes(dig(v('telefone')).length), 'Informe DDD + número.');
  msg('cep', dig(v('cep')).length === 8, 'CEP com 8 números.');
  msg('numero', dados.semNumero || !!v('numero'), 'Informe o número ou marque "Sem número".');
  return f.reportValidity();
}

/* ---------- Revisão e envio ---------- */
function pedidoAgrupado() { return carrinho.map(c => ({ chave: c.chave, qtd: c.qtd })); }
function compradorDoForm(f) {
  const pf = tipoPessoa === 'Física', val = n => (f[n] ? f[n].value : '');
  return { tipoPessoa, nome: pf ? val('nome') : val('razao'), razaoSocial: pf ? '' : val('razao'), nomeFantasia: pf ? '' : val('fantasia'), cnpj: pf ? '' : val('cnpj'),
    cpf: pf ? val('cpf') : '', rg: pf ? val('rg') : '', nascimento: pf ? dataIso(val('nascimento')) : '', cep: f.cep.value, logradouro: f.logradouro.value,
    numero: dados.semNumero ? '' : f.numero.value, semNumero: !!dados.semNumero, complemento: f.complemento.value, bairro: f.bairro.value, municipio: f.municipio.value,
    uf: f.uf.value, telefone: f.telefone.value, email: f.email.value };
}
async function revisar(e) {
  e.preventDefault();
  const f = e.target, erro = $('erro-geral');
  erro.textContent = '';
  const ir = id => { const el = $(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  if (!projeto) { erro.textContent = 'Escolha o projeto de origem no passo 1.'; ir('p3'); return; }
  if (!carrinho.length) { erro.textContent = 'Adicione pelo menos um material no passo 2.'; ir('seletor'); return; }
  if (carrinho.some(c => c.qtd > (porChave[c.chave] ? porChave[c.chave].disponivel : 0))) { erro.textContent = 'Algum item passou do saldo disponível. Ajuste as quantidades no passo 2.'; return; }
  if (!curso) { erro.textContent = 'Responda no passo 3 se deseja o curso Renovando a Mente do Educador.'; ir('pcurso'); return; }
  if (!tipoPessoa) { erro.textContent = 'Escolha no passo 4 se a venda é para pessoa física ou jurídica.'; ir('p2'); return; }
  if (!validarDados(f)) return;
  if (!pagamento.forma) { erro.textContent = 'Escolha a forma de pagamento no passo 5.'; $('p4').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if (pagamento.forma === 'Crédito' && !pagamento.parcelas) { erro.textContent = 'Escolha em quantas parcelas no crédito (passo 5).'; $('parcelas-box').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  const b = $('btn-revisar'); b.disabled = true; b.textContent = 'Conferindo o estoque…';
  try {
    const r = await api('simularReserva', { itens: pedidoAgrupado() });
    if (r.faltas && r.faltas.length) { await recarregarCatalogo(); erro.textContent = 'O estoque de alguns itens mudou agora há pouco. Confira os avisos no passo 2.'; return; }
    alocacaoAtual = r.alocacao;
    mostrarResumo(f);
  } catch (err) { erro.textContent = err.message; }
  finally { b.disabled = false; b.textContent = 'Revisar e enviar solicitação'; }
}
function mostrarResumo(f, aviso) {
  const c = compradorDoForm(f), p = CAT.projetos.find(x => x.id === projeto);
  const linhas = carrinho.map(it => {
    const cb = porChave[it.chave], al = alocacaoAtual[it.chave] || {};
    const vals = Object.keys(al).map(ed => precoKit(ed, cb.segmento, cb.tipo, projeto));
    const sub = vals.some(v => v === null) ? null : Object.keys(al).reduce((a, ed) => a + precoKit(ed, cb.segmento, cb.tipo, projeto) * al[ed], 0);
    return `<tr><td><strong>${esc(descCombo(cb))}</strong><span class="secondary-text">${esc(cb.segmento)}</span></td><td class="num">${it.qtd}</td><td>${Object.keys(al).sort().map(ed => `<span class="resumo-ed">${esc(ed)}: ${al[ed]}${precoKit(ed, cb.segmento, cb.tipo, projeto) !== null ? ' × ' + brl(precoKit(ed, cb.segmento, cb.tipo, projeto)) : ''}</span>`).join('')}</td>${PRECOS ? `<td class="num">${sub === null ? '<small style="color:var(--muted)">a informar</small>' : brl(sub)}</td>` : ''}</tr>`;
  }).join('');
  const linhasValor = [];
  carrinho.forEach(it => { const cb = porChave[it.chave], al = alocacaoAtual[it.chave] || {}; Object.keys(al).forEach(ed => linhasValor.push({ segmento: cb.segmento, tipo: cb.tipo, edicao: ed, qtd: al[ed] })); });
  const valores = calcularValores(linhasValor, curso, projeto);
  $('resumo-conteudo').innerHTML = `<div class="dialog-head"><div><div class="eyebrow">CONFIRA ANTES DE ENVIAR</div><h2 id="resumo-titulo">Resumo da sua solicitação</h2><p>Os materiais saem sempre da edição mais antiga disponível. Abaixo, as edições que serão reservadas para você.</p></div><button type="button" class="icon-button" data-fechar aria-label="Fechar">×</button></div>
    <div class="dialog-body">
      ${aviso ? `<div class="notice">${esc(aviso)}</div>` : ''}
      <div class="resumo-bloco"><h3>Materiais</h3><div class="table-wrap"><table class="mini-tabela"><thead><tr><th>MATERIAL</th><th class="num">QTD</th><th>EDIÇÃO RESERVADA</th>${PRECOS ? '<th class="num">VALOR</th>' : ''}</tr></thead><tbody>${linhas}</tbody></table></div>${blocoValores(valores, true)}</div>
      <div class="detail-grid">
        <div class="info-box"><h3>Comprador · pessoa ${tipoPessoa === 'Física' ? 'física' : 'jurídica'}</h3><dl class="info-list">${tipoPessoa === 'Física'
          ? `<div><dt>Nome</dt><dd>${esc(c.nome)}</dd></div><div><dt>CPF</dt><dd>${esc(c.cpf)}</dd></div>`
          : `<div><dt>Razão social</dt><dd>${esc(c.razaoSocial)}</dd></div><div><dt>Nome fantasia</dt><dd>${esc(c.nomeFantasia)}</dd></div><div><dt>CNPJ</dt><dd>${esc(c.cnpj)}</dd></div>`}<div><dt>Telefone</dt><dd>${esc(c.telefone)}</dd></div><div><dt>E-mail</dt><dd>${esc(c.email)}</dd></div></dl></div>
        <div class="info-box"><h3>Entrega e projeto</h3><dl class="info-list"><div><dt>Endereço</dt><dd>${esc(c.logradouro)}, ${esc(c.semNumero ? 'S/N' : c.numero)}${c.complemento ? ' – ' + esc(c.complemento) : ''}<br>${esc(c.bairro)} – ${esc(c.municipio)}/${esc(c.uf)}<br>CEP ${esc(c.cep)}</dd></div><div><dt>Projeto</dt><dd>${esc(p.nome)}${p.coordenacao ? `<br><small style="color:var(--muted)">Coordenação: ${esc(p.coordenacao)}</small>` : ''}</dd></div><div><dt>Pagamento</dt><dd>${esc(descPagamento())}</dd></div><div><dt>Curso Renovando a Mente do Educador</dt><dd>${esc(curso)}</dd></div></dl></div>
      </div>
      <div class="detail-note">Ao confirmar, os materiais ficam reservados para você${CAT.prazoReservaDias ? ` por até ${CAT.prazoReservaDias} dia(s)` : ''}. Este formulário não faz cobrança: após a validação pelo projeto de origem, nossa equipe entra em contato para informar o valor total com frete e enviar o link de pagamento.</div>
      <p class="form-error" id="erro-envio" role="alert"></p>
      <div class="form-actions"><button type="button" class="button secondary" data-fechar>Voltar e corrigir</button><button type="button" class="button orange" id="btn-enviar">Confirmar e enviar</button></div>
    </div>`;
  if (!dlg.open) dlg.showModal();
  $('btn-enviar').focus();
}
async function enviar() {
  if (enviando) return; // evita duplicar por clique repetido
  enviando = true;
  const b = $('btn-enviar'), erro = $('erro-envio'), f = $('dados-form');
  b.disabled = true; b.textContent = 'Enviando…'; erro.textContent = '';
  try {
    const r = await api('enviarSolicitacao', { idEnvio: idEnvio(), comprador: compradorDoForm(f), projeto, pagamento: { forma: pagamento.forma, parcelas: pagamento.forma === 'Crédito' ? Number(pagamento.parcelas) : '' }, curso, itens: pedidoAgrupado(), previa: alocacaoAtual, site: f.site.value });
    ss.del('estoque-id-envio');
    projetoEnviado = projeto;
    dlg.close();
    sucesso(r);
  } catch (err) {
    if (err.codigo === 'EDICOES_MUDARAM') {
      alocacaoAtual = err.extra.alocacao;
      mostrarResumo(f, 'O estoque mudou enquanto você preenchia: as edições abaixo foram atualizadas. Confira e confirme de novo.');
    } else if (err.codigo === 'SEM_SALDO') {
      dlg.close(); await recarregarCatalogo();
      $('erro-geral').textContent = err.message;
      $('carrinho').scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (err.codigo === 'DADOS_INVALIDOS') {
      erro.textContent = err.message + ' Clique em "Voltar e corrigir".';
    } else {
      erro.textContent = err.message + (err.codigo === 'REDE' || err.codigo === 'OCUPADO' ? ' Pode clicar em enviar de novo: sua solicitação não será duplicada.' : '');
    }
  } finally {
    enviando = false;
    const bb = $('btn-enviar'); if (bb) { bb.disabled = false; bb.textContent = 'Confirmar e enviar'; }
  }
}
function sucesso(r) {
  const fmt = v => v ? new Date(String(v).slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR') + (String(v).length > 10 ? ' às ' + String(v).slice(11, 16) : '') : '';
  app.innerHTML = `<section class="panel sucesso" aria-labelledby="ok-titulo"><div class="selo" aria-hidden="true">✓</div>
    <h1 id="ok-titulo">Solicitação recebida${r.nome ? ', ' + esc(r.nome) : ''}!</h1>
    <p class="msg-final">Sua solicitação de materiais foi recebida. Após a validação pelo projeto de origem, um colaborador de nossa equipe entrará em contato para informar o valor total com frete e enviar o link de pagamento.</p>
    <p class="subtitle">Guarde o número abaixo. Ele identifica o seu pedido.</p>
    <div class="protocolo">${esc(r.numero)}</div>
    <p class="subtitle">Projeto ${esc(r.projeto)}${r.pagamento ? ' · pagamento: ' + esc(r.pagamento) : ''}${r.curso ? ' · curso Renovando a Mente: ' + esc(r.curso) : ''} · enviada em ${fmt(r.criadoEm)}${r.reservaAte ? `<br>Os materiais estão reservados até <strong>${fmt(r.reservaAte)}</strong>.` : '<br>Os materiais estão reservados para você.'}</p>
    <div class="table-wrap tabela-sucesso"><table class="mini-tabela"><thead><tr><th>MATERIAL</th><th>EDIÇÃO</th><th class="num">QTD</th></tr></thead><tbody>
      ${r.itens.map(i => `<tr><td>${esc(i.faixa)} · ${i.tipo === KIT ? 'Kit completo' : esc(i.materia)} · ${esc(String(i.acabamento).toLowerCase())}</td><td>${esc(i.edicao)}</td><td class="num">${i.qtd}</td></tr>`).join('')}
    </tbody></table></div>
    ${PRECOS ? `<div class="tabela-sucesso" style="max-width:600px;margin:18px auto 0;text-align:left">${blocoValores(calcularValores(r.itens.map(i => ({ segmento: i.segmento, tipo: i.tipo, edicao: i.edicao, qtd: i.qtd })), r.curso, projetoEnviado), true)}</div>` : ''}
    <p class="subtitle" style="margin:22px auto 0;max-width:560px">Nenhum pagamento foi feito por este formulário.</p>
    <div class="form-actions" style="justify-content:center"><button type="button" class="button secondary" id="nova">Fazer outra solicitação</button></div></section>`;
  app.focus(); window.scrollTo({ top: 0, behavior: 'smooth' });
  $('nova').onclick = () => { carrinho = []; pagamento = { forma: '', parcelas: '' }; curso = ''; tipoPessoa = ''; projeto = ''; dados = { semNumero: false }; Object.assign(sel, { segmento: '', faixa: '', tipo: '', materia: '', acabamento: '', qtd: 1 }); recarregarCatalogo(true); };
}

/* ---------- Catálogo ---------- */
async function recarregarCatalogo(redesenharTudo) {
  try {
    [CAT] = await Promise.all([api('catalogoPublico'), carregarPrecos()]);
    porChave = {}; (CAT.combos || []).forEach(c => { porChave[c.chave] = c; });
    if (redesenharTudo || !$('seletor')) tela(); else { desenharSeletor(); desenharCarrinho(); }
  } catch (err) {
    app.innerHTML = `<section class="panel fechado"><h1>Não foi possível carregar</h1><p>${esc(err.message)}</p><button class="button" onclick="location.reload()">Tentar de novo</button></section>`;
  }
}

/* ---------- Eventos ---------- */
document.addEventListener('change', e => {
  const t = e.target, id = t.id;
  const mapa = { 's-segmento': 'segmento', 's-faixa': 'faixa', 's-tipo': 'tipo', 's-materia': 'materia', 's-acabamento': 'acabamento' };
  if (mapa[id]) {
    sel[mapa[id]] = t.value;
    if (id === 's-segmento') Object.assign(sel, { faixa: '', tipo: '', materia: '', acabamento: '' });
    if (id === 's-faixa') Object.assign(sel, { tipo: '', materia: '', acabamento: '' });
    if (id === 's-tipo') Object.assign(sel, { materia: '', acabamento: '' });
    if (id === 's-materia') sel.acabamento = '';
    desenharSeletor();
    const proximo = ['s-segmento', 's-faixa', 's-tipo', 's-materia', 's-acabamento', 's-qtd'].map($).find(x => x && !x.disabled && !x.value);
    (proximo || $('btn-add') || {}).focus && (proximo || $('btn-add')).focus();
    return;
  }
  if (t.dataset.qtd !== undefined) {
    const it = carrinho[+t.dataset.qtd], disp = porChave[it.chave] ? porChave[it.chave].disponivel : 0;
    it.qtd = Math.max(1, Math.min(disp || 1, Math.floor(Number(t.value)) || 1));
    desenharCarrinho(); desenharSeletor();
  }
  if (id === 'sem-numero') { dados.semNumero = t.checked; const n = $('dados-form').numero; n.disabled = t.checked; if (t.checked) { n.value = ''; n.setCustomValidity(''); } else n.focus(); }
  if (t.name === 'projeto') { projeto = t.value; $('erro-geral').textContent = ''; }
  if (t.name === 'curso') { curso = t.value; $('erro-geral').textContent = ''; }
  if (t.name === 'tipoPessoa') { trocarTipoPessoa(t.value); $('erro-geral').textContent = ''; }
  if (t.name === 'pagto') { pagamento.forma = t.value; if (t.value !== 'Crédito') pagamento.parcelas = ''; $('parcelas-box').innerHTML = caixaParcelas(); $('erro-geral').textContent = ''; const p1 = document.querySelector('[name=parcelas]'); if (p1) p1.focus(); }
  if (t.name === 'parcelas') { pagamento.parcelas = t.value; $('erro-geral').textContent = ''; }
  if (t.form && t.form.id === 'dados-form' && t.name && t.type !== 'radio' && t.type !== 'checkbox') dados[t.name] = t.value;
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 's-qtd') { sel.qtd = t.value; return; }
  if (t.dataset.mask) {
    const fim = t.selectionStart === t.value.length;
    t.value = MASCARAS[t.dataset.mask](t.value);
    if (fim) t.setSelectionRange(t.value.length, t.value.length);
    if (t.dataset.mask === 'cep' && dig(t.value).length === 8 && dados._cep !== dig(t.value)) { dados._cep = dig(t.value); buscarCep(t.value); }
  }
  if (t.form && t.form.id === 'dados-form' && t.name) { t.setCustomValidity(''); if (t.type !== 'radio') dados[t.name] = t.value; }
});
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.id === 'btn-add') adicionar();
  else if (t.dataset.menos !== undefined) { carrinho[+t.dataset.menos].qtd--; desenharCarrinho(); desenharSeletor(); }
  else if (t.dataset.mais !== undefined) { carrinho[+t.dataset.mais].qtd++; desenharCarrinho(); desenharSeletor(); }
  else if (t.dataset.remover !== undefined) { carrinho.splice(+t.dataset.remover, 1); desenharCarrinho(); desenharSeletor(); toast('Item removido.'); }
  else if (t.dataset.fechar !== undefined) dlg.close();
  else if (t.id === 'btn-enviar') enviar();
});
document.addEventListener('submit', e => { if (e.target.id === 'dados-form') revisar(e); });
document.addEventListener('focusout', e => {
  const t = e.target;
  if (t.name === 'cpf' && t.value) t.setCustomValidity(cpfValido(t.value) ? '' : 'CPF inválido. Confira os números.');
  if (t.name === 'nascimento' && t.value) t.setCustomValidity(dataIso(t.value) ? '' : 'Data inválida. Use dd/mm/aaaa.');
  if (t.name === 'cnpj' && t.value) t.setCustomValidity(cnpjValido(t.value) ? '' : 'CNPJ inválido. Confira os números.');
});

recarregarCatalogo(true);
})();
