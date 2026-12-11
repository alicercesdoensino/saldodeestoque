'use strict';
/* ================================================================
   Estoque Alicerces — área administrativa (ligada ao Apps Script)
   Mesma arquitetura do CRM Alicerces: POST { acao, dados, token, idOp }
   ================================================================ */
(() => {
const API_URL = new URLSearchParams(location.search).get('api') || window.ESTOQUE_API_URL || '';
const TOKEN_KEY = 'estoque-alicerces-sessao';

/* ---------- Utilidades ---------- */
const $ = id => document.getElementById(id);
const main = $('main'), detail = $('detail-dialog'), formDialog = $('form-dialog');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const dia = v => v ? String(v).slice(0, 10) : '';
const data = v => v && /^\d{4}-\d{2}-\d{2}/.test(v) ? new Date(dia(v) + 'T12:00:00').toLocaleDateString('pt-BR') : (v ? esc(v) : '—');
const hora = v => String(v || '').length > 10 ? String(v).slice(11, 16) : '';
const dataHora = v => v ? data(v) + (hora(v) ? ' · ' + hora(v) : '') : '—';
const n0 = v => Number(v || 0).toLocaleString('pt-BR');
const iniciais = v => String(v || '?').split(' ').filter(Boolean).map(s => s[0]).slice(0, 2).join('').toUpperCase();
const norm = v => String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };
const novoIdOp = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
const sim = v => v === true || /^(sim|true|1)$/i.test(String(v));

/* ---------- Estado ---------- */
let token = store.get(TOKEN_KEY) || '';
let D = null;
let page = 'inicio', ocupado = false, salvoAgora = 0;
const F = { edicao: '', segmento: '', faixa: '', tipo: '', materia: '', acabamento: '', projeto: '', de: '', ate: '' };
const SF = { q: '', grupo: 'pendentes', projeto: '', de: '', ate: '' };
const MF = { q: '', tipo: '', edicao: '', de: '', ate: '' };
let soComSaldo = true;
let inv = { edicao: '', data: hoje(), responsavel: '', obs: '', valores: {} };

const KIT = 'Kit completo', AVULSO = 'Matéria avulsa';
const NAV = [['inicio', 'Painel', 'chart'], ['solicitacoes', 'Solicitações', 'inbox'], ['inventario', 'Inventário', 'clipboard'], ['estoque', 'Estoque', 'box'], ['saldo', 'Saldo disponível', 'grid'], ['movimentacoes', 'Movimentações', 'list'], ['referencia', 'Referência', 'tag'], ['precos', 'Preços', 'price'], ['configuracoes', 'Configurações', 'settings']];
const PATHS = {
  chart: 'M4 3v18h18 M8 17v-5 M13 17V7 M18 17v-8',
  inbox: 'M3 13h5l2 3h4l2-3h5 M5 5h14l2 8v6H3v-6z',
  clipboard: 'M9 3h6v3H9z M7 5H5v16h14V5h-2 M9 12h6 M9 16h4',
  tag: 'M3 12V4h8l10 10-8 8z M7.5 7.5h.01',
  price: 'M12 2v20 M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
  copy: 'M9 9h11v11H9z M5 15H4V4h11v1',
  filterx: 'M3 4h14l-5 7v6l-4 2v-8z M16 14l5 5 M21 14l-5 5',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10',
  list: 'M8 6h13 M8 12h13 M8 18h13 M3 6h1 M3 12h1 M3 18h1',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 4a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-4',
  alert: 'M12 3l10 18H2z M12 10v5 M12 18h.01',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
  check: 'M4 4h16v16H4z M8 12l3 3 5-6'
};
const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[n] || PATHS.box}"/></svg>`;

/* ---------- Acesso aos dados ---------- */
const ST = () => D.estrutura.status;
const mats = () => D.materiais;
const itensDe = id => D.itens.filter(i => i.ID_SOLICITACAO === id);
const edicoesAtivas = () => new Set(D.edicoes.filter(e => sim(e.ATIVA)).map(e => String(e.EDICAO)));
const edicoesOrdenadas = () => D.edicoes.map(e => String(e.EDICAO)).sort();
const disp = m => Math.max(0, Number(m.FISICO || 0) - Number(m.RESERVADO || 0));
const descMat = m => `${m.FAIXA} · ${m.TIPO === KIT ? 'Kit completo' : m.MATERIA} · ${String(m.ACABAMENTO).toLowerCase()}`;
const matPorId = id => mats().find(m => m.ID_MATERIAL === id);
const eu = () => D.usuario;
const pendente = s => s.STATUS === ST().RESERVADO || s.STATUS === ST().PROCESSANDO;
const classeStatus = s => ({ [ST().RESERVADO]: 'reservado', [ST().PROCESSANDO]: 'processando', [ST().CONFIRMADA]: 'confirmada', [ST().CANCELADO]: 'cancelado', [ST().EXPIRADA]: 'expirada' }[s] || '');
const pillStatus = s => `<span class="pill status-pill ${classeStatus(s)}">${esc(s)}</span>`;
const ehPJ = s => s.TIPO_PESSOA === 'Jurídica';
const pagtoTexto = s => !s.FORMA_PAGAMENTO ? '—' : s.FORMA_PAGAMENTO !== 'Crédito' ? s.FORMA_PAGAMENTO : (Number(s.PARCELAS) || 1) === 1 ? 'Crédito à vista (1x)' : `Crédito em ${s.PARCELAS}x`;
const noPeriodo = (v, de, ate) => { const d = dia(v); return (!de || d >= de) && (!ate || d <= ate); };

/** Filtros de material (edição, segmento, faixa, tipo, matéria, acabamento). */
function casaMaterial(m) {
  return (!F.edicao || String(m.EDICAO) === F.edicao) && (!F.segmento || m.SEGMENTO === F.segmento) && (!F.faixa || m.FAIXA === F.faixa) &&
    (!F.tipo || m.TIPO === F.tipo) && (!F.materia || m.MATERIA === F.materia) && (!F.acabamento || m.ACABAMENTO === F.acabamento);
}
function casaItem(i) { return casaMaterial(i) && (!F.projeto || i.ID_PROJETO === F.projeto); }

/* ---------- Comunicação com o Apps Script ---------- */
async function api(acao, dados = {}, idOp = '') {
  if (!API_URL) throw new Error('O endereço da API ainda não foi configurado (arquivo config.js).');
  let resp;
  try {
    resp = await fetch(API_URL, { method: 'POST', body: JSON.stringify({ acao, dados, token, idOp: idOp || undefined }), redirect: 'follow' });
  } catch { throw new Error('Não foi possível falar com o servidor. Confira sua internet e tente de novo.'); }
  let json;
  try { json = await resp.json(); } catch { throw new Error('Resposta inesperada do servidor. Confira se a implantação do Apps Script está como "Qualquer pessoa".'); }
  if (!json.ok) {
    if (json.codigo === 'SESSAO') sair(true);
    if (json.codigo === 'TROCAR_SENHA') telaSenha(true);
    const e = new Error(json.erro || 'Erro desconhecido.'); e.codigo = json.codigo; e.extra = json.extra; throw e;
  }
  return json.resultado;
}
function setOcupado(v) {
  ocupado = v; document.body.classList.toggle('busy', v);
  const s = $('sync-status'); if (!s) return;
  s.textContent = v ? 'Atualizando…' : (Date.now() - salvoAgora < 4000 ? 'Salvo ✓' : 'Tudo salvo');
  if (!v && Date.now() - salvoAgora < 4000) setTimeout(() => setOcupado(ocupado), 4100);
}
async function recarregar(msg) {
  setOcupado(true);
  try { D = await api('carregar'); redesenhar(); if (msg) toast(msg); }
  catch (e) { if (e.codigo !== 'SESSAO' && e.codigo !== 'TROCAR_SENHA') toast(e.message, true); }
  finally { setOcupado(false); }
}
/** Grava no servidor e recarrega tudo (garante que a tela mostra exatamente o que está na planilha). */
async function gravar(acao, dados, msg, comIdOp = true) {
  setOcupado(true);
  try {
    const r = await api(acao, dados, comIdOp ? novoIdOp() : '');
    salvoAgora = Date.now();
    D = await api('carregar'); redesenhar();
    if (msg) toast(msg);
    return r;
  } finally { setOcupado(false); }
}

/* ---------- Login / senha ---------- */
const marca = '<div class="brand"><span class="brand-mark">a</span><span>alicerces<small>ESTOQUE</small></span></div>';
function telaLogin(msg = '', email = '') {
  document.body.classList.add('auth');
  $('auth').innerHTML = `<form class="auth-card" id="login-form" novalidate>${marca}
    <h1>Entrar</h1><p class="subtitle">Área da equipe: inventário, reservas e vendas da ponta de estoque.</p>
    ${API_URL ? '' : '<div class="notice">Esta página ainda não está ligada ao Apps Script. Preencha o link /exec no arquivo config.js.</div>'}
    <label class="field">E-mail<input type="email" name="email" autocomplete="username" required value="${esc(email || store.get('estoque-alicerces-email') || '')}"></label>
    <label class="field">Senha<input type="password" name="senha" autocomplete="current-password" required></label>
    <p class="form-error" role="alert">${esc(msg)}</p>
    <button class="button" type="submit">Entrar</button>
    <p class="visual-tip">Primeiro acesso? Use a senha provisória que você recebeu. Em seguida o sistema pede para você criar a sua.</p>
  </form>`;
  const f = $('login-form');
  f.querySelector(f.email.value ? '[name=senha]' : '[name=email]').focus();
  f.onsubmit = async e => {
    e.preventDefault();
    if (!f.reportValidity()) return;
    const b = f.querySelector('button'); b.disabled = true; b.textContent = 'Entrando…';
    try {
      const r = await api('login', { email: f.email.value.trim(), senha: f.senha.value });
      token = r.token; store.set(TOKEN_KEY, token); store.set('estoque-alicerces-email', f.email.value.trim());
      if (r.trocarSenha) telaSenha(true); else iniciar();
    } catch (err) { telaLogin(err.message, f.email.value.trim()); }
  };
}
function telaSenha(obrigatoria) {
  const html = `<form class="${obrigatoria ? 'auth-card' : 'form-body'}" id="senha-form" novalidate>
    ${obrigatoria ? marca + '<h1>Crie sua senha</h1><p class="subtitle">Você entrou com a senha provisória. Agora escolha uma senha só sua.</p>' : ''}
    <label class="field">Senha atual${obrigatoria ? ' (provisória)' : ''}<input type="password" name="senhaAtual" required autocomplete="current-password"></label>
    <label class="field">Nova senha (mínimo 8 caracteres)<input type="password" name="novaSenha" minlength="8" required autocomplete="new-password"></label>
    <label class="field">Repita a nova senha<input type="password" name="confirma" minlength="8" required autocomplete="new-password"></label>
    <p class="form-error" role="alert"></p>
    <div class="form-actions">${obrigatoria ? btn('Sair', 'sair', 'secondary', 'type="button"') : btn('Cancelar', 'fechar-form', 'secondary', 'type="button"')}<button class="button" type="submit">Salvar senha</button></div>
  </form>`;
  if (obrigatoria) { document.body.classList.add('auth'); $('auth').innerHTML = html; }
  else { $('form-content').innerHTML = `<div class="dialog-head"><h2 id="form-title">Alterar minha senha</h2><button type="button" class="icon-button" data-action="fechar-form" aria-label="Fechar">×</button></div>${html}`; formDialog.showModal(); }
  const f = $('senha-form');
  f.querySelector('input').focus();
  f.onsubmit = async e => {
    e.preventDefault();
    const erro = f.querySelector('.form-error');
    if (!f.reportValidity()) return;
    if (f.novaSenha.value !== f.confirma.value) { erro.textContent = 'As duas senhas novas não são iguais.'; return; }
    const b = f.querySelector('[type=submit]'); b.disabled = true;
    try {
      await api('alterarSenha', { senhaAtual: f.senhaAtual.value, novaSenha: f.novaSenha.value });
      if (obrigatoria) iniciar(); else { formDialog.close(); toast('Senha alterada.'); }
    } catch (err) { erro.textContent = err.message; b.disabled = false; }
  };
}
async function sair(expirou) {
  if (!expirou && token) { try { await api('sair'); } catch {} }
  token = ''; D = null; store.del(TOKEN_KEY);
  if (detail.open) detail.close(); if (formDialog.open) formDialog.close();
  telaLogin(expirou ? 'Sua sessão expirou. Entre novamente.' : '');
}
async function iniciar() {
  document.body.classList.add('auth');
  $('auth').innerHTML = `<div class="auth-card">${marca}<p class="subtitle">Carregando o estoque…</p></div>`;
  try {
    D = await api('carregar');
    if (!D || !D.materiais) throw new Error('A planilha respondeu sem os dados esperados. Confira se o Apps Script foi publicado como nova versão.');
    document.body.classList.remove('auth'); $('auth').innerHTML = '';
    const h = location.hash.slice(1);
    page = NAV.some(n => n[0] === h) ? h : 'inicio';
    inv.responsavel = inv.responsavel || eu().nome;
    render();
  } catch (e) { if (e.codigo !== 'SESSAO' && e.codigo !== 'TROCAR_SENHA') telaLogin(e.message); }
}

/* ---------- Componentes ---------- */
function toast(text, erro = false) {
  const t = $('toast');
  try { if (!t.popover) t.popover = 'manual'; if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } catch {}
  t.textContent = text; t.classList.toggle('erro', erro); t.classList.add('visible');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('visible'), erro ? 9000 : 3500);
}
const heading = (k, t, s, a = '') => `<div class="page-heading"><div><div class="eyebrow">${k}</div><h1>${t}</h1><p class="subtitle">${s}</p></div><div class="heading-actions">${a}</div></div>`;
const btn = (t, a, k = '', x = '') => `<button class="button ${k}" data-action="${a}" ${x}>${t}</button>`;
const opts = (lista, sel = '', vazio = 'Todos') => (vazio !== false ? `<option value="">${esc(vazio)}</option>` : '') + lista.map(v => { const [val, rot] = Array.isArray(v) ? v : [v, v]; return `<option value="${esc(val)}" ${String(val) === String(sel) ? 'selected' : ''}>${esc(rot)}</option>`; }).join('');
const vazio = t => `<div class="empty">${t}</div>`;
const stat = (rotulo, valor, nota, ic = 'box', cls = '') => `<div class="stat ${cls}"><div class="stat-top"><span>${rotulo}</span><span class="stat-icon">${icon(ic)}</span></div><div class="stat-value">${valor}</div><div class="stat-note">${nota}</div></div>`;

function showForm(titulo, corpo, onSubmit, rotulo = 'Salvar') {
  $('form-content').innerHTML = `<div class="dialog-head"><h2 id="form-title">${titulo}</h2><button type="button" class="icon-button" data-action="fechar-form" aria-label="Fechar formulário">×</button></div><form class="form-body" id="active-form" novalidate>${corpo}<p class="form-error" role="alert"></p><div class="form-actions">${btn('Cancelar', 'fechar-form', 'secondary', 'type="button"')}<button type="submit" class="button">${rotulo}</button></div></form>`;
  const f = $('active-form');
  f.onsubmit = async e => {
    e.preventDefault();
    if (!f.reportValidity()) return;
    const v = Object.fromEntries(new FormData(f).entries());
    const b = f.querySelector('[type=submit]'), erro = f.querySelector('.form-error');
    b.disabled = true; b.textContent = 'Salvando…'; erro.textContent = '';
    try { const r = await onSubmit(v, f); if (r !== false) formDialog.close(); }
    catch (err) { erro.textContent = err.message; }
    finally { b.disabled = false; b.textContent = rotulo; }
  };
  if (!formDialog.open) formDialog.showModal();
  const p = f.querySelector('input:not([type=hidden]),select,textarea'); if (p) p.focus();
}

/** Barra de filtros de material, compartilhada pelo Painel e pelo Estoque. */
function barraFiltros(comProjeto, comPeriodo) {
  const seg = D.estrutura.segmentos;
  const faixas = seg.filter(s => !F.segmento || s.nome === F.segmento).flatMap(s => s.faixas.map(f => f.nome));
  const sel = (nome, rot, html) => `<label class="mini">${rot}<select data-filtro="${nome}">${html}</select></label>`;
  return `<div class="filtros"><div class="toolbar">
    ${sel('edicao', 'Edição', opts(edicoesOrdenadas(), F.edicao, 'Todas'))}
    ${sel('segmento', 'Segmento', opts(seg.map(s => s.nome), F.segmento))}
    ${sel('faixa', 'Faixa/ano', opts(faixas, F.faixa, 'Todas'))}
    ${sel('tipo', 'Tipo', opts([KIT, AVULSO], F.tipo))}
    ${sel('materia', 'Matéria', opts(D.estrutura.materias, F.materia, 'Todas'))}
    ${sel('acabamento', 'Acabamento', opts(['Furado', 'Encadernado'], F.acabamento))}
    ${comProjeto ? sel('projeto', 'Projeto', opts(D.projetos.map(p => [p.ID_PROJETO, p.NOME]), F.projeto)) : ''}
    ${comPeriodo ? `<label class="mini">De<input type="date" data-filtro="de" value="${esc(F.de)}"></label><label class="mini">Até<input type="date" data-filtro="ate" value="${esc(F.ate)}"></label>` : ''}
    ${Object.values(F).some(Boolean) ? '<button class="button text" data-action="limpar-filtros">Limpar filtros</button>' : ''}
  </div></div>`;
}

/* ---------- Navegação ---------- */
function setPage(p) {
  page = NAV.some(n => n[0] === p) ? p : 'inicio';
  if (location.hash.slice(1) !== page) location.hash = page;
  render(); $('sidebar').classList.remove('open'); main.focus({ preventScroll: true }); window.scrollTo(0, 0);
}
function redesenhar() {
  const ae = document.activeElement, id = ae && ae.id, pos = ae && ae.selectionStart;
  render();
  if (detail.open && detail.dataset.id) abrirSolicitacao(detail.dataset.id, true);
  if (id) { const el = $(id); if (el && el !== ae) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} } }
}
function render() {
  if (!D) return;
  const u = eu();
  if (page === 'configuracoes' && !u.gestor) page = 'inicio';
  const pend = D.solicitacoes.filter(pendente).length;
  $('navigation').innerHTML = NAV.filter(([id]) => id !== 'configuracoes' || u.gestor).map(([id, label, i]) => `<a href="#${id}" class="nav-link ${page === id ? 'active' : ''}" ${page === id ? 'aria-current="page"' : ''}>${icon(i)}<span>${label}</span>${id === 'solicitacoes' && pend ? `<span class="count" title="Solicitações pendentes">${pend}</span>` : ''}</a>`).join('');
  $('breadcrumb').textContent = NAV.find(n => n[0] === page)[1];
  $('profile').innerHTML = `<span class="avatar">${esc(iniciais(u.nome))}</span><div>${esc(u.nome)}<small>${esc(u.perfil || '')}</small></div>`;
  $('top-avatar').textContent = iniciais(u.nome);
  $('env-chip').innerHTML = /teste/i.test(D.planilha || '') ? '<span></span> Ambiente de teste' : ''; $('env-chip').hidden = !/teste/i.test(D.planilha || '');
  $('date-label').textContent = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
  const y = window.scrollY, mesma = main.dataset.pagina === page;
  main.dataset.pagina = page;
  main.innerHTML = ({ inicio: painel, solicitacoes: solicitacoesPage, inventario: inventarioPage, estoque: estoquePage, movimentacoes: movimentacoesPage, referencia: referenciaPage, precos: precosPage, saldo: saldoPage, configuracoes: configPage }[page])();
  if (page === 'saldo' && window.SaldoView) window.SaldoView.montar($('saldo-equipe'), window.SaldoView.combosDeMateriais(mats(), edicoesAtivas()), D.agora, [...edicoesAtivas()].sort());
  if (mesma) window.scrollTo(0, y);
}

/* =================================================================
   Painel
   ================================================================= */
function painel() {
  const ativas = edicoesAtivas();
  const ms = mats().filter(m => sim(m.ATIVO) && casaMaterial(m));
  const its = D.itens.filter(casaItem);
  const bloco = tipo => {
    const m = ms.filter(x => x.TIPO === tipo), i = its.filter(x => x.TIPO === tipo);
    const fisico = m.reduce((a, x) => a + Number(x.FISICO || 0), 0);
    const dispon = m.filter(x => ativas.has(String(x.EDICAO))).reduce((a, x) => a + disp(x), 0);
    const reservado = i.filter(x => x.STATUS_ITEM === 'Reservado').reduce((a, x) => a + Number(x.QTD), 0);
    const vendido = i.filter(x => x.STATUS_ITEM === 'Vendido' && noPeriodo(x.FINALIZADO_EM, F.de, F.ate)).reduce((a, x) => a + Number(x.QTD), 0);
    return { fisico, dispon, reservado, vendido };
  };
  const k = bloco(KIT), a = bloco(AVULSO);
  const unidade = (t, n) => t === KIT ? (n === 1 ? 'kit' : 'kits') : (n === 1 ? 'volume' : 'volumes');
  const linhaKpi = (t, b, rotulo, pill) => `<div class="grupo-kpi"><h2>${rotulo}</h2><span class="pill ${pill}">contados em ${t === KIT ? 'kits' : 'volumes avulsos'}</span></div>
    <div class="stats">
      ${stat('Estoque físico', n0(b.fisico), `${unidade(t, b.fisico)} na editora, incluindo reservados`, 'box')}
      ${stat('Reservado', n0(b.reservado), F.projeto ? 'deste projeto, aguardando venda' : 'aguardando validação ou em processamento', 'clock')}
      ${stat('Saldo disponível', n0(b.dispon), 'pode ser oferecido no formulário', 'check', 'destaque')}
      ${stat('Vendido', n0(b.vendido), F.de || F.ate ? 'vendas confirmadas no período' : 'vendas confirmadas (total)', 'chart')}
    </div>`;

  // solicitações pendentes (projeto e período de criação)
  const sols = D.solicitacoes.filter(s => (!F.projeto || s.ID_PROJETO === F.projeto) && noPeriodo(s.CRIADO_EM, F.de, F.ate));
  const pend = sols.filter(pendente).sort((x, y) => String(x.CRIADO_EM).localeCompare(y.CRIADO_EM));

  // esgotados: combinações que já tiveram estoque e hoje não têm saldo disponível
  const grupos = {};
  ms.filter(m => ativas.has(String(m.EDICAO))).forEach(m => { const g = grupos[m.CHAVE] = grupos[m.CHAVE] || { m, disp: 0, hist: 0 }; g.disp += disp(m); g.hist += Number(m.FISICO || 0) + Number(m.VENDIDO || 0) + Number(m.RESERVADO || 0); });
  const esgotados = Object.values(grupos).filter(g => g.disp === 0 && g.hist > 0).sort((x, y) => x.m.ORDEM - y.m.ORDEM);
  const semCadastro = Object.values(grupos).filter(g => g.hist === 0).length;

  // vendas por projeto
  const porProjeto = D.projetos.filter(p => !F.projeto || p.ID_PROJETO === F.projeto).map(p => {
    const ip = its.filter(i => i.ID_PROJETO === p.ID_PROJETO);
    const v = t => ip.filter(i => i.TIPO === t && i.STATUS_ITEM === 'Vendido' && noPeriodo(i.FINALIZADO_EM, F.de, F.ate)).reduce((s, i) => s + Number(i.QTD), 0);
    const nSol = sols.filter(s => s.ID_PROJETO === p.ID_PROJETO && s.STATUS === ST().CONFIRMADA).length;
    return { p, kits: v(KIT), avulsos: v(AVULSO), res: ip.filter(i => i.STATUS_ITEM === 'Reservado').reduce((s, i) => s + Number(i.QTD), 0), nSol };
  });
  const maxProj = Math.max(1, ...porProjeto.map(x => x.kits + x.avulsos + x.res));

  // saldo por edição
  const eds = [...new Set(ms.map(m => String(m.EDICAO)))].sort();
  const porEd = eds.map(ed => {
    const me = ms.filter(m => String(m.EDICAO) === ed);
    const s = (t, f) => me.filter(m => !t || m.TIPO === t).reduce((a, m) => a + f(m), 0);
    return { ed, ativa: ativas.has(ed), fk: s(KIT, m => +m.FISICO || 0), fa: s(AVULSO, m => +m.FISICO || 0), r: s('', m => +m.RESERVADO || 0), dk: s(KIT, disp), da: s(AVULSO, disp) };
  });
  const primeira = (porEd.find(e => e.ativa && e.dk + e.da > 0) || {}).ed;

  return heading('PAINEL DE ESTOQUE E VENDAS', `Olá, ${esc(String(eu().nome).split(' ')[0])}`, 'Kits completos e matérias avulsas são contados separadamente — nunca somados no mesmo total.',
    btn('Nova contagem', 'ir-inventario', 'secondary') + btn('Ver solicitações', 'ir-solicitacoes')) +
    barraFiltros(true, true) +
    (F.projeto || F.de || F.ate ? '<p class="nota-filtro">Estoque físico e saldo disponível não dependem de projeto nem de período; reservado e vendido seguem esses filtros.</p>' : '') +
    linhaKpi(KIT, k, 'Kits completos', 'teal') + linhaKpi(AVULSO, a, 'Matérias avulsas', 'orange') +
    `<div class="dash-grid">
      <section class="panel"><div class="panel-head"><div><h2>Solicitações pendentes</h2><small>${pend.length} aguardando validação ou em processamento</small></div>${btn('Abrir lista', 'ir-solicitacoes', 'text')}</div>
        ${pend.length ? `<div class="lista-curta">${pend.slice(0, 7).map(s => `<div class="linha"><div><button class="school-link" data-action="abrir-sol" data-id="${esc(s.ID_SOLICITACAO)}">${esc(s.ID_SOLICITACAO)} · ${esc(s.NOME)}</button><small>${esc(s.PROJETO)} · ${dataHora(s.CRIADO_EM)} · ${n0(s.QTD_TOTAL)} un.${s.RESERVA_ATE && s.STATUS === ST().RESERVADO ? ' · reserva até ' + dataHora(s.RESERVA_ATE) : ''}</small></div>${pillStatus(s.STATUS)}</div>`).join('')}</div>${pend.length > 7 ? `<div class="panel-foot"><span>+ ${pend.length - 7} outras</span></div>` : ''}` : vazio('Nenhuma solicitação pendente. 🎉')}
      </section>
      <section class="panel"><div class="panel-head"><div><h2>Vendas por projeto</h2><small>${F.de || F.ate ? 'no período selecionado' : 'vendas confirmadas e reservas abertas'}</small></div></div>
        <div class="barras">${porProjeto.map(x => `<div class="barra-linha"><span><strong>${esc(x.p.NOME)}</strong><small class="secondary-text" style="display:block;color:var(--muted);font-size:10px;margin-top:3px">${esc(x.p.COORDENACAO)} · ${x.nSol} venda(s)</small></span>
          <div class="bar-track" role="img" aria-label="${x.kits} kits e ${x.avulsos} avulsos vendidos, ${x.res} reservados"><div class="bar-fill kit" style="width:${x.kits / maxProj * 100}%"></div><div class="bar-fill avulso" style="width:${x.avulsos / maxProj * 100}%"></div><div class="bar-fill" style="width:${x.res / maxProj * 100}%;background:#f8d7b9;border-radius:0 4px 4px 0"></div></div>
          <span class="num"><strong>${n0(x.kits)}</strong> kits<br><strong>${n0(x.avulsos)}</strong> avulsos</span></div>`).join('')}</div>
        <div class="legenda"><span><i></i>Kits vendidos</span><span><i class="avulso"></i>Avulsos vendidos</span><span><i class="reserva"></i>Reservados</span></div>
      </section>
    </div>
    <div class="dash-grid">
      <section class="panel"><div class="panel-head"><div><h2>Saldo por edição</h2><small>a edição mais antiga com saldo sai primeiro</small></div></div>
        ${porEd.length ? `<div class="table-wrap"><table><thead><tr><th>EDIÇÃO</th><th class="num" title="Físico kits">FÍS. KITS</th><th class="num" title="Físico avulsos">FÍS. AVUL.</th><th class="num">RESERV.</th><th class="num" title="Disponível kits">DISP. KITS</th><th class="num" title="Disponível avulsos">DISP. AVUL.</th></tr></thead><tbody>
          ${porEd.map(e => `<tr class="${e.ed === primeira ? 'ed-antiga' : ''}"><td><strong>${esc(e.ed)}</strong>${e.ed === primeira ? ' <span class="pill orange tag-antiga">sai primeiro</span>' : ''}${e.ativa ? '' : ' <span class="pill">inativa</span>'}</td><td class="num">${n0(e.fk)}</td><td class="num">${n0(e.fa)}</td><td class="num">${n0(e.r)}</td><td class="num"><strong>${n0(e.dk)}</strong></td><td class="num"><strong>${n0(e.da)}</strong></td></tr>`).join('')}
        </tbody></table></div>` : vazio('Nenhuma edição com esses filtros.')}
      </section>
      <section class="panel"><div class="panel-head"><div><h2>Materiais esgotados</h2><small>tiveram estoque e hoje estão sem saldo disponível</small></div><span class="pill ${esgotados.length ? 'red' : 'teal'}">${esgotados.length}</span></div>
        ${esgotados.length ? `<div class="lista-curta">${esgotados.slice(0, 8).map(g => `<div class="linha"><div>${esc(descMat(g.m))}<small>${esc(g.m.SEGMENTO)}</small></div><span class="pill ${g.m.TIPO === KIT ? 'teal' : 'orange'}">${g.m.TIPO === KIT ? 'kit' : 'avulso'}</span></div>`).join('')}</div>${esgotados.length > 8 ? `<div class="panel-foot"><span>+ ${esgotados.length - 8} outros</span>${btn('Ver no estoque', 'ir-estoque', 'text')}</div>` : ''}` : vazio('Nada esgotado entre os materiais com estoque.')}
        ${semCadastro ? `<p class="visual-tip" style="margin-top:12px">${semCadastro} combinação(ões) ainda sem nenhuma contagem registrada.</p>` : ''}
      </section>
    </div>`;
}

/* =================================================================
   Solicitações
   ================================================================= */
const GRUPOS_SOL = [['pendentes', 'Pendentes'], ['confirmadas', 'Vendas confirmadas'], ['encerradas', 'Canceladas/expiradas'], ['todas', 'Todas']];
function filtrarSolicitacoes() {
  const q = norm(SF.q), qd = SF.q.replace(/\D/g, '');
  return D.solicitacoes.filter(s => {
    if (SF.grupo === 'pendentes' && !pendente(s)) return false;
    if (SF.grupo === 'confirmadas' && s.STATUS !== ST().CONFIRMADA) return false;
    if (SF.grupo === 'encerradas' && s.STATUS !== ST().CANCELADO && s.STATUS !== ST().EXPIRADA) return false;
    if (SF.projeto && s.ID_PROJETO !== SF.projeto) return false;
    if (!noPeriodo(s.CRIADO_EM, SF.de, SF.ate)) return false;
    if (q && !norm(`${s.ID_SOLICITACAO} ${s.NOME} ${s.NOME_FANTASIA || ''} ${s.EMAIL} ${s.MUNICIPIO} ${s.CNPJ || ''}`).includes(q) && !(qd.length >= 3 && (String(s.CPF).replace(/\D/g, '') + ' ' + String(s.CNPJ || '').replace(/\D/g, '')).includes(qd))) return false;
    return true;
  }).sort((a, b) => String(b.CRIADO_EM).localeCompare(a.CRIADO_EM));
}
function solicitacoesPage() {
  const lista = filtrarSolicitacoes();
  const cont = g => D.solicitacoes.filter(s => g === 'pendentes' ? pendente(s) : g === 'confirmadas' ? s.STATUS === ST().CONFIRMADA : g === 'encerradas' ? (s.STATUS === ST().CANCELADO || s.STATUS === ST().EXPIRADA) : true).length;
  const agora = D.agora || '';
  return heading('ACOMPANHAMENTO', 'Solicitações das famílias', 'Cada envio do formulário reserva os itens na hora. Valide os dados, dê continuidade à venda no sistema da editora e confirme aqui para dar a baixa.',
    btn('Exportar planilha (.csv)', 'exportar-sol', 'secondary')) +
    `<div class="toolbar"><div class="segmented" role="tablist" aria-label="Situação">${GRUPOS_SOL.map(([g, r]) => `<button role="tab" aria-selected="${SF.grupo === g}" class="${SF.grupo === g ? 'active' : ''}" data-action="grupo-sol" data-g="${g}">${r} <span class="count" style="background:${SF.grupo === g ? 'var(--teal)' : '#c4c9bf'}">${cont(g)}</span></button>`).join('')}</div></div>
    <div class="toolbar"><input type="search" id="busca-sol" placeholder="Buscar nº, nome, CPF, e-mail ou cidade" value="${esc(SF.q)}" aria-label="Buscar solicitação">
      <select id="proj-sol" aria-label="Projeto">${opts(D.projetos.map(p => [p.ID_PROJETO, p.NOME]), SF.projeto, 'Todos os projetos')}</select>
      <label class="mini" style="display:flex;align-items:center;gap:6px;font-size:11px;color:var(--muted)">De <input type="date" id="de-sol" value="${esc(SF.de)}"></label>
      <label class="mini" style="display:flex;align-items:center;gap:6px;font-size:11px;color:var(--muted)">Até <input type="date" id="ate-sol" value="${esc(SF.ate)}"></label>
      <span class="spacer"></span><small style="color:var(--muted)">${lista.length} solicitação(ões)</small></div>
    <section class="panel" style="padding:0"><div class="table-wrap">${lista.length ? `<table><thead><tr><th>Nº</th><th>DATA</th><th>FAMÍLIA</th><th>PROJETO</th><th>PAGAMENTO</th><th>CURSO RME</th><th class="num">ITENS</th><th>STATUS</th><th>RESERVA ATÉ</th></tr></thead><tbody>
      ${lista.map(s => { const vence = s.STATUS === ST().RESERVADO && s.RESERVA_ATE; const perto = vence && String(s.RESERVA_ATE) < somarHorasIso(agora, 24);
        return `<tr class="clicavel" data-action="abrir-sol" data-id="${esc(s.ID_SOLICITACAO)}"><td><button class="school-link" data-action="abrir-sol" data-id="${esc(s.ID_SOLICITACAO)}">${esc(s.ID_SOLICITACAO)}</button></td><td>${dataHora(s.CRIADO_EM)}</td><td><strong>${esc(s.NOME)}</strong><span class="secondary-text">${ehPJ(s) ? '<b>PJ</b> · ' + esc(s.NOME_FANTASIA) + ' · ' : ''}${esc(s.MUNICIPIO)} · ${esc(s.UF)}</span></td><td>${esc(s.PROJETO)}</td><td>${esc(pagtoTexto(s))}</td><td>${s.CURSO_RME === 'Sim' ? '<span class="pill orange">Sim</span>' : esc(s.CURSO_RME || '—')}</td><td class="num">${n0(s.QTD_TOTAL)}</td><td>${pillStatus(s.STATUS)}</td><td>${vence ? `<span class="prazo ${perto ? 'vencendo' : ''}">${dataHora(s.RESERVA_ATE)}</span>` : '<span class="prazo">—</span>'}</td></tr>`; }).join('')}
    </tbody></table>` : vazio('Nenhuma solicitação com esses filtros.')}</div></section>`;
}
function somarHorasIso(iso, h) {
  const d = iso ? new Date(String(iso).replace(' ', 'T')) : new Date();
  d.setHours(d.getHours() + h);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

const ROTULO_ACAO = s => ({ [ST().PROCESSANDO]: ['Marcar em processamento', 'secondary'], [ST().CONFIRMADA]: ['Confirmar venda (dar baixa)', ''], [ST().CANCELADO]: ['Cancelar e liberar estoque', 'danger'], [ST().RESERVADO]: ['Voltar para aguardando validação', 'secondary'] }[s]);
function abrirSolicitacao(id, manterAba) {
  const s = D.solicitacoes.find(x => x.ID_SOLICITACAO === id);
  if (!s) { if (detail.open) detail.close(); return; }
  const its = itensDe(id);
  const trans = (D.estrutura.transicoes[s.STATUS] || []);
  const hist = D.historico.filter(h => h.ID_REF === id).concat(
    D.movimentacoes.filter(m => m.ID_ORIGEM === id).map(m => ({ DATA_HORA: m.DATA_HORA, USUARIO: m.RESPONSAVEL, ACAO: m.TIPO, DETALHE: `${descMat(matPorId(m.ID_MATERIAL) || { FAIXA: m.ID_MATERIAL, TIPO: '', MATERIA: '', ACABAMENTO: '' })} (${m.EDICAO}) · ${m.QTD} un.` })))
    .sort((a, b) => String(b.DATA_HORA).localeCompare(a.DATA_HORA));
  const dl = (r, v) => `<div><dt>${r}</dt><dd>${v || '—'}</dd></div>`;
  const prazoCfg = Number(D.config.PRAZO_RESERVA_DIAS) > 0;
  detail.dataset.id = id;
  $('detail-content').innerHTML = `<div class="dialog-head"><div><div class="eyebrow">SOLICITAÇÃO</div><h2 id="detail-title">${esc(s.ID_SOLICITACAO)} · ${esc(s.NOME)}</h2><p>Enviada em ${dataHora(s.CRIADO_EM)} · ${esc(s.PROJETO)} · atualizada por ${esc(s.ATUALIZADO_POR || '—')} em ${dataHora(s.ATUALIZADO_EM)}</p><div class="detail-summary">${pillStatus(s.STATUS)}${s.STATUS === ST().RESERVADO && s.RESERVA_ATE ? `<span class="pill orange">reserva até ${dataHora(s.RESERVA_ATE)}</span>` : ''}<span class="pill">${n0(s.QTD_TOTAL)} unidade(s)</span>${s.FORMA_PAGAMENTO ? `<span class="pill teal">${esc(pagtoTexto(s))}</span>` : ''}${s.CURSO_RME === 'Sim' ? '<span class="pill orange">precisa do curso Renovando a Mente</span>' : ''}</div></div><button type="button" class="icon-button" data-action="fechar-detalhe" aria-label="Fechar">×</button></div>
  <div class="dialog-body">
    ${trans.length ? `<div class="info-box"><h3>Próximo passo</h3><p class="subtitle" style="margin:-10px 0 12px">Ao confirmar a venda, a reserva vira baixa definitiva. Ao cancelar, os itens voltam para o saldo disponível.</p><div class="acoes-status">${trans.map(t => { const [r, k] = ROTULO_ACAO(t); return btn(r, 'mudar-status', k, `data-id="${esc(id)}" data-status="${esc(t)}"`); }).join('')}${s.STATUS === ST().RESERVADO && prazoCfg ? btn('Renovar prazo da reserva', 'renovar-prazo', 'secondary', `data-id="${esc(id)}"`) : ''}</div></div>` :
      `<div class="detail-note">${s.STATUS === ST().CONFIRMADA ? `Venda confirmada: os itens já saíram do estoque físico.${eu().gestor ? `<div class="acoes-status" style="margin-top:10px">${btn('Desfazer confirmação de venda', 'desfazer-venda', 'secondary', `data-id="${esc(id)}"`)}</div>` : '<br><small>Confirmada por engano? Peça a um gestor para desfazer.</small>'}` : s.STATUS === ST().EXPIRADA ? 'A reserva venceu e os itens voltaram ao saldo disponível. Se a família ainda quiser, peça um novo envio do formulário.' : 'Solicitação cancelada: os itens voltaram ao saldo disponível.'}</div>`}
    <h4>Itens reservados por edição</h4>
    <div class="table-wrap"><table class="mini-tabela"><thead><tr><th>SEGMENTO / FAIXA</th><th>MATERIAL</th><th>ACABAMENTO</th><th>EDIÇÃO</th><th class="num">QTD</th><th class="num">PREÇO UNIT.</th><th class="num">SUBTOTAL</th><th>SITUAÇÃO</th></tr></thead><tbody>
      ${its.map(i => { const pu = precoItem(i); return `<tr><td>${esc(i.SEGMENTO)}<span class="secondary-text">${esc(i.FAIXA)}</span></td><td>${i.TIPO === KIT ? '<strong>Kit completo</strong>' : esc(i.MATERIA)}</td><td>${esc(i.ACABAMENTO)}</td><td><strong>${esc(i.EDICAO)}</strong></td><td class="num">${n0(i.QTD)}</td><td class="num">${pu === null ? '<small style="color:var(--muted)">a definir</small>' : brl(pu)}</td><td class="num">${pu === null ? '—' : '<strong>' + brl(pu * Number(i.QTD)) + '</strong>'}</td><td><span class="pill ${i.STATUS_ITEM === 'Vendido' ? 'teal' : i.STATUS_ITEM === 'Reservado' ? 'orange' : ''}">${esc(i.STATUS_ITEM)}</span></td></tr>`; }).join('')}
    </tbody>${totalSolicitacao(its, s)}</table></div>
    <div class="detail-grid" style="margin-top:22px">
      <div class="info-box"><h3>Comprador ${btn('Copiar dados', 'copiar-dados', 'text', `data-id="${esc(id)}" style="float:right"`)}</h3><dl class="info-list">
        ${ehPJ(s) ? dl('Tipo', 'Pessoa jurídica') + dl('Razão social', esc(s.NOME)) + dl('Nome fantasia', esc(s.NOME_FANTASIA)) + dl('CNPJ', esc(s.CNPJ)) : dl('Tipo', 'Pessoa física') + dl('Nome completo', esc(s.NOME)) + dl('CPF', esc(s.CPF)) + dl('RG', esc(s.RG)) + dl('Nascimento', data(s.NASCIMENTO))}${dl('Pagamento', esc(pagtoTexto(s)))}${dl('Curso Renovando a Mente do Educador', esc(s.CURSO_RME || '—'))}${dl('Telefone', `<a class="text-link" href="tel:${esc(String(s.TELEFONE).replace(/\D/g, ''))}">${esc(s.TELEFONE)}</a>`)}${dl('E-mail', `<a class="text-link" href="mailto:${esc(s.EMAIL)}">${esc(s.EMAIL)}</a>`)}
      </dl></div>
      <div class="info-box"><h3>Endereço</h3><dl class="info-list">
        ${dl('CEP', esc(s.CEP))}${dl('Logradouro', esc(s.LOGRADOURO))}${dl('Número', esc(s.NUMERO))}${dl('Complemento', esc(s.COMPLEMENTO))}${dl('Bairro', esc(s.BAIRRO))}${dl('Município / UF', esc(s.MUNICIPIO) + ' / ' + esc(s.UF))}
      </dl></div>
    </div>
    <form class="info-box obs-interna" id="obs-form"><h3>Observações internas</h3><label class="field" style="margin:0"><span class="sr-only">Observações internas</span><textarea name="obs" maxlength="4000" placeholder="Só a equipe vê. Ex.: pedido lançado no sistema da editora em 22/10, nº 12345.">${esc(s.OBS_INTERNAS)}</textarea></label><div class="form-actions" style="margin-top:12px"><button class="button secondary" type="submit">Salvar observações</button></div></form>
    <h4>Histórico</h4>
    <div class="timeline">${hist.length ? hist.map(h => `<div class="timeline-item"><small>${dataHora(h.DATA_HORA)} · ${esc(h.USUARIO)}</small><p><strong>${esc(h.ACAO)}</strong>${h.DETALHE ? ' — ' + esc(h.DETALHE) : ''}</p></div>`).join('') : vazio('Sem registros.')}</div>
  </div>`;
  $('obs-form').onsubmit = async e => {
    e.preventDefault();
    const b = e.target.querySelector('button'); b.disabled = true;
    try { await gravar('salvarObsInterna', { id, obs: e.target.obs.value }, 'Observações salvas.', false); } catch (err) { toast(err.message, true); } finally { b.disabled = false; }
  };
  if (!detail.open) detail.showModal();
  if (!manterAba) detail.querySelector('.dialog-body').scrollTop = 0;
}
async function mudarStatus(id, status) {
  const s = D.solicitacoes.find(x => x.ID_SOLICITACAO === id);
  if (status === ST().CANCELADO) {
    showForm('Cancelar solicitação ' + esc(id), `<p class="subtitle" style="margin-bottom:16px">Os ${n0(s.QTD_TOTAL)} item(ns) reservados voltam para o saldo disponível do formulário.</p><label class="field">Motivo (vai para as observações internas)<textarea name="motivo" maxlength="500" required></textarea></label>`,
      async v => { await gravar('atualizarStatus', { id, status, motivo: v.motivo }, 'Solicitação cancelada e estoque liberado.'); }, 'Cancelar e liberar');
    return;
  }
  if (status === ST().CONFIRMADA && !confirm(`Confirmar a venda ${id}?\n\nOs itens reservados saem definitivamente do estoque físico (baixa). Faça isso depois de lançar a venda no sistema da editora.`)) return;
  try { await gravar('atualizarStatus', { id, status }, status === ST().CONFIRMADA ? 'Venda confirmada: baixa registrada.' : 'Status atualizado.'); }
  catch (e) { toast(e.message, true); }
}
function copiarDados(id) {
  const s = D.solicitacoes.find(x => x.ID_SOLICITACAO === id);
  const its = itensDe(id);
  const txt = `Solicitação ${s.ID_SOLICITACAO} (${s.PROJETO})\n${ehPJ(s) ? `Pessoa jurídica\nRazão social: ${s.NOME}\nNome fantasia: ${s.NOME_FANTASIA}\nCNPJ: ${s.CNPJ}` : `Pessoa física\nNome: ${s.NOME}\nCPF: ${s.CPF}\nRG: ${s.RG}\nNascimento: ${data(s.NASCIMENTO)}`}\nEndereço: ${s.LOGRADOURO}, ${s.NUMERO}${s.COMPLEMENTO ? ' – ' + s.COMPLEMENTO : ''} – ${s.BAIRRO} – ${s.MUNICIPIO}/${s.UF} – CEP ${s.CEP}\nTelefone: ${s.TELEFONE}\nE-mail: ${s.EMAIL}\nPagamento: ${pagtoTexto(s)}\nCurso Renovando a Mente do Educador: ${s.CURSO_RME || '—'}\nItens:\n` +
    its.map(i => `- ${i.QTD}× ${i.FAIXA} · ${i.TIPO === KIT ? 'Kit completo' : i.MATERIA} · ${i.ACABAMENTO} · edição ${i.EDICAO}`).join('\n');
  (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Dados copiados.'), () => toast('Não foi possível copiar automaticamente.', true));
}

/* ---------- Exportação (CSV para Excel/Planilhas) ---------- */
function baixarCsv(nome, cab, linhas) {
  const q = v => { const t = String(v ?? ''); return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const csv = '﻿' + [cab, ...linhas].map(l => l.map(q).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = nome; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
const dataBr = v => v && /^\d{4}-\d{2}-\d{2}/.test(v) ? new Date(dia(v) + 'T12:00:00').toLocaleDateString('pt-BR') : (v || '');
function exportarSolicitacoes() {
  const lista = filtrarSolicitacoes();
  if (!lista.length) { toast('Nenhuma solicitação para exportar com esses filtros.', true); return; }
  const linhas = [];
  lista.forEach(s => itensDe(s.ID_SOLICITACAO).forEach(i => linhas.push([s.ID_SOLICITACAO, dataBr(s.CRIADO_EM), hora(s.CRIADO_EM), s.STATUS, s.PROJETO, s.FORMA_PAGAMENTO || '', s.FORMA_PAGAMENTO === 'Crédito' ? (s.PARCELAS || 1) : '', s.CURSO_RME || '', ehPJ(s) ? 'Jurídica' : 'Física', s.NOME, s.NOME_FANTASIA || '', s.CNPJ || '', s.CPF, s.RG, dataBr(s.NASCIMENTO), s.CEP, s.LOGRADOURO, s.NUMERO, s.COMPLEMENTO, s.BAIRRO, s.MUNICIPIO, s.UF, s.TELEFONE, s.EMAIL,
    i.SEGMENTO, i.FAIXA, i.TIPO, i.MATERIA, i.ACABAMENTO, i.EDICAO, i.QTD, i.STATUS_ITEM, s.RESERVA_ATE ? dataBr(s.RESERVA_ATE) + ' ' + hora(s.RESERVA_ATE) : '', s.OBS_INTERNAS])));
  baixarCsv(`solicitacoes-${hoje()}.csv`, ['Nº', 'Data', 'Hora', 'Status', 'Projeto', 'Forma de pagamento', 'Parcelas', 'Curso Renovando a Mente', 'Tipo de pessoa', 'Nome / Razão social', 'Nome fantasia', 'CNPJ', 'CPF', 'RG', 'Nascimento', 'CEP', 'Logradouro', 'Número', 'Complemento', 'Bairro', 'Município', 'UF', 'Telefone', 'E-mail',
    'Segmento', 'Faixa/ano', 'Tipo', 'Matéria', 'Acabamento', 'Edição', 'Quantidade', 'Situação do item', 'Reserva até', 'Observações internas'], linhas);
  toast(`${linhas.length} linha(s) exportada(s).`);
}

/* =================================================================
   Inventário (contagem física em grade)
   ================================================================= */
const COLUNAS_INV = [[KIT, '', 'Kit completo'], ...['Língua Portuguesa', 'Matemática', 'Ciências', 'História', 'Geografia'].map(m => [AVULSO, m, m])];
function inventarioPage() {
  const eds = edicoesOrdenadas();
  if (!eds.length) return heading('INVENTÁRIO', 'Contagem física', 'Cadastre uma edição em Configurações para começar.') + vazio('Nenhuma edição cadastrada.');
  if (!inv.edicao || !eds.includes(inv.edicao)) inv.edicao = eds[0];
  const ed = inv.edicao;
  const porId = {}; mats().filter(m => String(m.EDICAO) === ed).forEach(m => { porId[m.CHAVE] = m; });
  const segCod = { 'Educação Infantil': 'EI', 'Ensino Fundamental I': 'EF1', 'Ensino Fundamental II': 'EF2' };
  const codMat = { 'Língua Portuguesa': 'LP', 'Matemática': 'MAT', 'Ciências': 'CIE', 'História': 'HIS', 'Geografia': 'GEO' };
  const faixaCod = f => f.startsWith('Infantil') ? 'INF' + f.slice(-1) : f.charAt(0) + 'ANO';
  const celula = m => {
    if (!m) return '<td class="vazio" aria-hidden="true"></td>';
    const v = inv.valores[m.ID_MATERIAL];
    const preenchido = v !== undefined && v !== '';
    const mudou = preenchido && Number(v) !== Number(m.FISICO);
    return `<td><div class="inv-cel ${preenchido ? 'preenchido' : ''} ${mudou ? 'mudou' : ''}"><input type="number" min="0" step="1" inputmode="numeric" data-inv="${esc(m.ID_MATERIAL)}" value="${preenchido ? esc(v) : ''}" placeholder="${n0(m.FISICO)}" aria-label="${esc(descMat(m))}, edição ${esc(ed)}. Saldo atual ${n0(m.FISICO)}"><small>${legendaCel(m, v)}</small></div></td>`;
  };
  const linhas = D.estrutura.segmentos.map(seg => `<tr class="seg"><td colspan="13">${esc(seg.nome)}${seg.tipos.length === 1 ? ' · somente kit completo' : ''}</td></tr>` +
    seg.faixas.map(f => `<tr><td class="faixa">${esc(f.nome)}</td>${COLUNAS_INV.map(([tipo, materia]) => ['FUR', 'ENC'].map(ac => {
      const chave = [segCod[seg.nome], faixaCod(f.nome), tipo === KIT ? 'KIT' : 'AV', tipo === KIT ? 'COMPLETO' : codMat[materia], ac].join('-');
      return celula(porId[chave]);
    }).join('')).join('')}</tr>`).join('')).join('');
  const preench = Object.entries(inv.valores).filter(([id, v]) => v !== '' && v !== undefined && (matPorId(id) || {}).EDICAO == ed);
  const difs = preench.filter(([id, v]) => Number(v) !== Number(matPorId(id).FISICO));
  const historico = D.inventarios.slice().sort((a, b) => String(b.REGISTRADO_EM).localeCompare(a.REGISTRADO_EM));
  return heading('INVENTÁRIO', 'Contagem física', 'Lance o que foi contado na prateleira. O sistema compara com o saldo atual e registra só a diferença como ajuste — nada é somado em dobro.') +
    `<section class="panel"><form id="inv-form" novalidate>
      <div class="inv-cab">
        <label class="field">Data da contagem *<input type="date" name="data" required max="${hoje()}" value="${esc(inv.data)}"></label>
        <label class="field">Responsável pela contagem *<input type="text" name="responsavel" required value="${esc(inv.responsavel)}"></label>
        <label class="field">Edição dos materiais *<select name="edicao" id="inv-edicao">${opts(eds.map(e => [e, e + (edicoesAtivas().has(e) ? '' : ' (inativa)')]), ed, false)}</select></label>
        <label class="field">Observações<input type="text" name="obs" maxlength="500" value="${esc(inv.obs)}" placeholder="Ex.: depósito 2, prateleira B"></label>
      </div>
      <p class="inv-dica">Conte <strong>todos os exemplares que estão na editora, inclusive os reservados</strong> que ainda não saíram. Não conte o que já teve venda confirmada e foi separado para envio. Deixe em branco o que não foi contado: o saldo desse item não muda. O número claro dentro de cada campo é o saldo físico atual.</p>
      <div class="table-wrap" style="max-height:70vh;border:1px solid var(--border);border-radius:12px"><table class="inv-tabela"><thead>
        <tr><th class="faixa" rowspan="2">FAIXA / ANO</th>${COLUNAS_INV.map(c => `<th class="grupo" colspan="2">${esc(c[2]).toUpperCase()}</th>`).join('')}</tr>
        <tr>${COLUNAS_INV.map(() => '<th class="sub">FURADO</th><th class="sub">ENCAD.</th>').join('')}</tr>
      </thead><tbody>${linhas}</tbody></table></div>
      <div class="inv-acoes">${btn('Copiar saldo atual nos campos vazios', 'inv-copiar', 'secondary', 'type="button"')}${btn('Limpar campos', 'inv-limpar', 'secondary', 'type="button"')}<span class="spacer"></span>
        <span class="inv-resumo" id="inv-resumo"><strong>${preench.length}</strong> contado(s) · <strong>${difs.length}</strong> com diferença</span>
        <button class="button" type="submit">Registrar contagem</button></div>
    </form></section>
    <section class="panel" style="margin-top:22px"><div class="panel-head"><div><h2>Contagens registradas</h2><small>clique para ver os itens e os ajustes</small></div></div>
      ${historico.length ? `<div class="table-wrap"><table><thead><tr><th>CONTAGEM</th><th>DATA</th><th>RESPONSÁVEL</th><th>EDIÇÃO</th><th class="num">CONTADOS</th><th class="num">AJUSTADOS</th><th class="num">AJUSTE LÍQUIDO</th><th>REGISTRADO POR</th></tr></thead><tbody>
        ${historico.map(i => `<tr class="clicavel" data-action="abrir-inv" data-id="${esc(i.ID_INVENTARIO)}"><td><button class="school-link" data-action="abrir-inv" data-id="${esc(i.ID_INVENTARIO)}">${esc(i.ID_INVENTARIO)}</button></td><td>${data(i.DATA_CONTAGEM)}</td><td>${esc(i.RESPONSAVEL_CONTAGEM)}</td><td>${esc(i.EDICAO)}</td><td class="num">${n0(i.ITENS_CONTADOS)}</td><td class="num">${n0(i.ITENS_AJUSTADOS)}</td><td class="num">${Number(i.AJUSTE_LIQUIDO) > 0 ? '+' : ''}${n0(i.AJUSTE_LIQUIDO)}</td><td>${esc(i.REGISTRADO_POR)}<span class="secondary-text">${dataHora(i.REGISTRADO_EM)}</span></td></tr>`).join('')}
      </tbody></table></div>` : vazio('Nenhuma contagem registrada ainda.')}
    </section>`;
}
function legendaCel(m, v) {
  if (v === undefined || v === '') return Number(m.RESERVADO) ? `res. ${n0(m.RESERVADO)}` : '&nbsp;';
  const d = Number(v) - Number(m.FISICO);
  return d === 0 ? 'sem ajuste' : (d > 0 ? '+' : '') + n0(d);
}
function atualizarCelula(input) {
  const id = input.dataset.inv, m = matPorId(id), v = input.value.trim();
  if (v === '') delete inv.valores[id]; else inv.valores[id] = v;
  const cel = input.closest('.inv-cel');
  cel.classList.toggle('preenchido', v !== '');
  cel.classList.toggle('mudou', v !== '' && Number(v) !== Number(m.FISICO));
  cel.querySelector('small').innerHTML = legendaCel(m, v === '' ? undefined : v);
  const ed = inv.edicao;
  const preench = Object.entries(inv.valores).filter(([i]) => (matPorId(i) || {}).EDICAO == ed);
  const difs = preench.filter(([i, x]) => Number(x) !== Number(matPorId(i).FISICO));
  $('inv-resumo').innerHTML = `<strong>${preench.length}</strong> contado(s) · <strong>${difs.length}</strong> com diferença`;
}
async function registrarInventario(f) {
  inv.data = f.data.value; inv.responsavel = f.responsavel.value; inv.obs = f.obs.value;
  if (!f.reportValidity()) return;
  const ed = inv.edicao;
  const itens = Object.entries(inv.valores).filter(([id, v]) => v !== '' && (matPorId(id) || {}).EDICAO == ed).map(([idMaterial, qtd]) => ({ idMaterial, qtd: Number(qtd) }));
  if (!itens.length) { toast('Preencha a quantidade contada de pelo menos um material.', true); return; }
  if (itens.some(i => !Number.isInteger(i.qtd) || i.qtd < 0)) { toast('Use apenas números inteiros a partir de zero.', true); return; }
  const difs = itens.filter(i => i.qtd !== Number(matPorId(i.idMaterial).FISICO));
  const liquido = difs.reduce((a, i) => a + i.qtd - Number(matPorId(i.idMaterial).FISICO), 0);
  if (!confirm(`Registrar a contagem da edição ${ed}?\n\n${itens.length} material(is) contado(s)\n${difs.length} com diferença (ajuste líquido ${liquido > 0 ? '+' : ''}${liquido})\n\nO saldo físico passa a ser exatamente o que foi contado.`)) return;
  const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Registrando…';
  try {
    const r = await gravar('registrarInventario', { dataContagem: inv.data, responsavel: inv.responsavel, obs: inv.obs, itens });
    inv.valores = {}; inv.obs = ''; render();
    toast(`Contagem ${r.inventario.ID_INVENTARIO} registrada: ${r.inventario.ITENS_AJUSTADOS} ajuste(s).`);
    if (r.avisos && r.avisos.length) setTimeout(() => alert('Atenção — contagem menor que o reservado:\n\n' + r.avisos.join('\n') + '\n\nRevise essas reservas em Solicitações.'), 300);
  } catch (e) { toast(e.message, true); }
  finally { b.disabled = false; b.textContent = 'Registrar contagem'; }
}
function abrirInventario(id) {
  const i = D.inventarios.find(x => x.ID_INVENTARIO === id); if (!i) return;
  const its = D.inventarioItens.filter(x => x.ID_INVENTARIO === id);
  detail.dataset.id = '';
  $('detail-content').innerHTML = `<div class="dialog-head"><div><div class="eyebrow">CONTAGEM FÍSICA</div><h2 id="detail-title">${esc(id)} · edição ${esc(i.EDICAO)}</h2><p>Contada em ${data(i.DATA_CONTAGEM)} por ${esc(i.RESPONSAVEL_CONTAGEM)} · registrada por ${esc(i.REGISTRADO_POR)} em ${dataHora(i.REGISTRADO_EM)}</p>${i.OBS ? `<p>${esc(i.OBS)}</p>` : ''}</div><button type="button" class="icon-button" data-action="fechar-detalhe" aria-label="Fechar">×</button></div>
    <div class="dialog-body"><div class="table-wrap"><table class="mini-tabela"><thead><tr><th>MATERIAL</th><th>SEGMENTO</th><th class="num">SALDO ANTERIOR</th><th class="num">CONTADO</th><th class="num">AJUSTE</th><th class="num">RESERVADO NA HORA</th></tr></thead><tbody>
    ${its.map(x => `<tr><td>${esc(descMat(x))}</td><td>${esc(x.SEGMENTO)}</td><td class="num">${n0(x.SALDO_ANTERIOR)}</td><td class="num"><strong>${n0(x.QTD_CONTADA)}</strong></td><td class="num ${Number(x.AJUSTE) ? '' : 'zero'}">${Number(x.AJUSTE) > 0 ? '+' : ''}${n0(x.AJUSTE)}</td><td class="num">${n0(x.RESERVADO_NA_HORA)}</td></tr>`).join('')}
    </tbody></table></div></div>`;
  if (!detail.open) detail.showModal();
}

/* =================================================================
   Estoque (saldos por material)
   ================================================================= */
function estoqueFiltrado() {
  return mats().filter(m => casaMaterial(m) && (!soComSaldo || Number(m.FISICO) || Number(m.RESERVADO) || Number(m.VENDIDO)))
    .sort((a, b) => a.ORDEM - b.ORDEM || String(a.EDICAO).localeCompare(String(b.EDICAO)));
}
function estoquePage() {
  const lista = estoqueFiltrado();
  const ativas = edicoesAtivas();
  const tot = lista.reduce((a, m) => { const t = m.TIPO === KIT ? 'k' : 'a'; a[t].f += +m.FISICO || 0; a[t].r += +m.RESERVADO || 0; a[t].d += disp(m); a[t].v += +m.VENDIDO || 0; return a; }, { k: { f: 0, r: 0, d: 0, v: 0 }, a: { f: 0, r: 0, d: 0, v: 0 } });
  return heading('ESTOQUE', 'Saldos por material e edição', 'Físico inclui os reservados. Disponível é o que o formulário oferece às famílias. Kits e avulsos são estoques separados.',
    btn('Exportar planilha (.csv)', 'exportar-estoque', 'secondary')) + barraFiltros(false, false) +
    `<div class="toolbar"><label class="check-field" style="margin:0"><input type="checkbox" id="so-saldo" ${soComSaldo ? 'checked' : ''}> Mostrar só materiais com estoque, reserva ou venda</label><span class="spacer"></span>
      <small style="color:var(--muted)">Kits: físico ${n0(tot.k.f)} · disp. ${n0(tot.k.d)} &nbsp;|&nbsp; Avulsos: físico ${n0(tot.a.f)} · disp. ${n0(tot.a.d)}</small></div>
    <section class="panel" style="padding:0"><div class="table-wrap">${lista.length ? `<table><thead><tr><th>EDIÇÃO</th><th>SEGMENTO</th><th>FAIXA/ANO</th><th>TIPO</th><th>MATÉRIA</th><th>ACABAMENTO</th><th class="num">FÍSICO</th><th class="num">RESERVADO</th><th class="num">DISPONÍVEL</th><th class="num">VENDIDO</th><th></th></tr></thead><tbody>
      ${lista.map(m => `<tr class="${ativas.has(String(m.EDICAO)) ? '' : 'inactive'}"><td><strong>${esc(m.EDICAO)}</strong></td><td>${esc(m.SEGMENTO)}</td><td>${esc(m.FAIXA)}</td><td><span class="pill ${m.TIPO === KIT ? 'teal' : 'orange'}">${m.TIPO === KIT ? 'Kit' : 'Avulsa'}</span></td><td>${esc(m.MATERIA || '—')}</td><td>${esc(m.ACABAMENTO)}</td>
        <td class="num ${+m.FISICO ? '' : 'zero'}">${n0(m.FISICO)}</td><td class="num ${+m.RESERVADO ? '' : 'zero'}">${n0(m.RESERVADO)}</td><td class="num ${disp(m) ? '' : 'zero'}"><strong>${n0(disp(m))}</strong>${Number(m.FISICO) < Number(m.RESERVADO) ? ' <span class="pill red" title="Físico menor que o reservado: revise as reservas">!</span>' : ''}</td><td class="num ${+m.VENDIDO ? '' : 'zero'}">${n0(m.VENDIDO)}</td>
        <td class="acoes-linha">${btn('+ Entrada', 'entrada', 'text', `data-id="${esc(m.ID_MATERIAL)}"`)}</td></tr>`).join('')}
    </tbody></table>` : vazio(soComSaldo ? 'Nenhum material com saldo nesses filtros. Desmarque a opção acima para ver todas as combinações.' : 'Nenhum material com esses filtros.')}</div></section>`;
}
function formEntrada(id) {
  const m = matPorId(id);
  showForm('Registrar entrada', `<p class="subtitle" style="margin-bottom:16px"><strong>${esc(descMat(m))}</strong> · ${esc(m.SEGMENTO)} · edição ${esc(m.EDICAO)}<br>Saldo físico atual: ${n0(m.FISICO)}. Use para chegada de exemplares. Para corrigir uma contagem, use o Inventário.</p>
    <label class="field">Quantidade que entrou *<input type="number" name="qtd" min="1" step="1" required></label><label class="field">Observação<input type="text" name="obs" maxlength="500" placeholder="Ex.: transferência do depósito"></label>`,
    async v => { await gravar('registrarEntrada', { idMaterial: id, qtd: Number(v.qtd), obs: v.obs }, 'Entrada registrada.'); }, 'Registrar entrada');
}
function exportarEstoque() {
  const lista = estoqueFiltrado();
  baixarCsv(`estoque-${hoje()}.csv`, ['Edição', 'Segmento', 'Faixa/ano', 'Tipo', 'Matéria', 'Acabamento', 'Físico', 'Reservado', 'Disponível', 'Vendido', 'Atualizado em'],
    lista.map(m => [m.EDICAO, m.SEGMENTO, m.FAIXA, m.TIPO, m.MATERIA, m.ACABAMENTO, m.FISICO, m.RESERVADO, disp(m), m.VENDIDO, dataBr(m.ATUALIZADO_EM)]));
}

/* =================================================================
   Movimentações
   ================================================================= */
function movsFiltradas() {
  const q = norm(MF.q);
  return D.movimentacoes.filter(m => (!MF.tipo || m.TIPO === MF.tipo) && (!MF.edicao || String(m.EDICAO) === MF.edicao) && noPeriodo(m.DATA_HORA, MF.de, MF.ate) &&
    (!q || norm(`${m.ID_ORIGEM} ${m.RESPONSAVEL} ${m.OBS} ${descMat(matPorId(m.ID_MATERIAL) || { FAIXA: m.ID_MATERIAL })}`).includes(q)))
    .sort((a, b) => String(b.DATA_HORA).localeCompare(a.DATA_HORA) || String(b.ID_MOV).localeCompare(a.ID_MOV));
}
function movimentacoesPage() {
  const lista = movsFiltradas();
  const delta = v => { const n = Number(v || 0); return n ? `<span style="color:${n > 0 ? 'var(--teal-dark)' : '#ac5147'}">${n > 0 ? '+' : ''}${n0(n)}</span>` : '<span class="zero" style="color:#c3c8bf">0</span>'; };
  return heading('HISTÓRICO DE ESTOQUE', 'Movimentações', 'Toda entrada, ajuste de inventário, reserva, liberação e venda fica registrada com data, responsável e origem.',
    btn('Exportar planilha (.csv)', 'exportar-mov', 'secondary')) +
    `<div class="toolbar"><input type="search" id="busca-mov" placeholder="Buscar origem (SOL-…, INV-…), material ou responsável" value="${esc(MF.q)}" aria-label="Buscar movimentação">
      <select id="tipo-mov" aria-label="Tipo">${opts(Object.values(D.estrutura.movimentos), MF.tipo, 'Todos os tipos')}</select>
      <select id="ed-mov" aria-label="Edição">${opts(edicoesOrdenadas(), MF.edicao, 'Todas as edições')}</select>
      <label class="mini" style="display:flex;align-items:center;gap:6px;font-size:11px;color:var(--muted)">De <input type="date" id="de-mov" value="${esc(MF.de)}"></label>
      <label class="mini" style="display:flex;align-items:center;gap:6px;font-size:11px;color:var(--muted)">Até <input type="date" id="ate-mov" value="${esc(MF.ate)}"></label></div>
    <section class="panel" style="padding:0"><div class="table-wrap">${lista.length ? `<table><thead><tr><th>DATA/HORA</th><th>TIPO</th><th>MATERIAL</th><th>EDIÇÃO</th><th class="num">Δ FÍSICO</th><th class="num">Δ RESERVADO</th><th class="num">Δ VENDIDO</th><th>ORIGEM</th><th>RESPONSÁVEL</th><th>OBS.</th></tr></thead><tbody>
      ${lista.slice(0, 600).map(m => { const mt = matPorId(m.ID_MATERIAL); return `<tr><td>${dataHora(m.DATA_HORA)}</td><td><span class="pill ${/Reserva$/.test(m.TIPO) ? 'orange' : /venda/i.test(m.TIPO) ? 'teal' : /Liberação/.test(m.TIPO) ? 'purple' : ''}">${esc(m.TIPO)}</span></td><td>${mt ? esc(descMat(mt)) : esc(m.ID_MATERIAL)}<span class="secondary-text">${mt ? esc(mt.SEGMENTO) : ''}</span></td><td>${esc(m.EDICAO)}</td><td class="num">${delta(m.DELTA_FISICO)}</td><td class="num">${delta(m.DELTA_RESERVADO)}</td><td class="num">${delta(m.DELTA_VENDIDO)}</td>
        <td>${/^SOL-/.test(m.ID_ORIGEM) ? `<button class="school-link" data-action="abrir-sol" data-id="${esc(m.ID_ORIGEM)}">${esc(m.ID_ORIGEM)}</button>` : /^INV-/.test(m.ID_ORIGEM) ? `<button class="school-link" data-action="abrir-inv" data-id="${esc(m.ID_ORIGEM)}">${esc(m.ID_ORIGEM)}</button>` : esc(m.ORIGEM || '—')}</td><td>${esc(m.RESPONSAVEL)}</td><td><small style="color:var(--muted)">${esc(m.OBS)}</small></td></tr>`; }).join('')}
    </tbody></table>${lista.length > 600 ? `<div class="empty">Mostrando as 600 mais recentes de ${n0(lista.length)}. Use os filtros ou exporte a planilha.</div>` : ''}` : vazio('Nenhuma movimentação com esses filtros.')}</div></section>`;
}
function exportarMov() {
  baixarCsv(`movimentacoes-${hoje()}.csv`, ['ID', 'Data', 'Hora', 'Tipo', 'Material', 'Segmento', 'Edição', 'Quantidade', 'Δ Físico', 'Δ Reservado', 'Δ Vendido', 'Físico após', 'Reservado após', 'Vendido após', 'Origem', 'ID origem', 'Responsável', 'Observação'],
    movsFiltradas().map(m => { const mt = matPorId(m.ID_MATERIAL) || {}; return [m.ID_MOV, dataBr(m.DATA_HORA), hora(m.DATA_HORA), m.TIPO, mt.FAIXA ? descMat(mt) : m.ID_MATERIAL, mt.SEGMENTO || '', m.EDICAO, m.QTD, m.DELTA_FISICO, m.DELTA_RESERVADO, m.DELTA_VENDIDO, m.FISICO_APOS, m.RESERVADO_APOS, m.VENDIDO_APOS, m.ORIGEM, m.ID_ORIGEM, m.RESPONSAVEL, m.OBS]; }));
}


/* =================================================================
   Referência de códigos (segmentação de dados no estilo do Excel)
   ================================================================= */
const REF_FILTROS = [['ano', 'Ano'], ['segmento', 'Segmento'], ['faixa', 'Faixa etária'], ['acabamento', 'Acabamento']];
const REF_KEY = 'estoque-alicerces-referencia';
let REF = null, refErro = '', refCarregando = false, refMulti = false;
const RF = (() => { try { const v = JSON.parse(store.get(REF_KEY) || '{}'); return { ano: v.ano || [], segmento: v.segmento || [], faixa: v.faixa || [], acabamento: v.acabamento || [], q: '' }; } catch { return { ano: [], segmento: [], faixa: [], acabamento: [], q: '' }; } })();
const salvarRF = () => store.set(REF_KEY, JSON.stringify({ ano: RF.ano, segmento: RF.segmento, faixa: RF.faixa, acabamento: RF.acabamento }));

async function carregarReferencia() {
  if (REF || refCarregando) return;
  refCarregando = true;
  try {
    const r = await fetch('referencia.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('Arquivo referencia.json não encontrado na pasta docs do GitHub.');
    const j = await r.json();
    REF = { atualizadoEm: j.atualizadoEm, linhas: j.linhas.map(l => ({ ano: String(l[0]), segmento: l[1], faixa: l[2], codigo: l[3], descricao: l[4], acabamento: l[5] })) };
    const ord = { ano: [], segmento: [], faixa: [], acabamento: [] };
    REF.linhas.forEach(l => Object.keys(ord).forEach(k => { if (!ord[k].includes(l[k])) ord[k].push(l[k]); }));
    ord.ano.sort(); ord.acabamento.sort();
    REF.valores = ord;
    Object.keys(ord).forEach(k => { RF[k] = RF[k].filter(v => ord[k].includes(v)); });
  } catch (e) { refErro = e.message; }
  finally { refCarregando = false; if (page === 'referencia') render(); }
}
/** Linhas que passam em todos os filtros, menos o filtro "exceto" (é assim que o Excel decide quais itens ficam apagados). */
function refFiltrar(exceto) {
  const q = norm(RF.q).trim();
  return REF.linhas.filter(l => REF_FILTROS.every(([k]) => k === exceto || !RF[k].length || RF[k].includes(l[k])) &&
    (!q || norm(l.codigo + ' ' + l.descricao).includes(q)));
}
function slicer(campo, rotulo) {
  const com = new Set(refFiltrar(campo).map(l => l[campo]));
  const sel = RF[campo];
  const itens = REF.valores[campo]; // ordem fixa; itens sem dados ficam apagados, como no Excel
  return `<div class="slicer"><div class="slicer-head"><span>${rotulo}</span><div>
      <button class="slicer-ico ${refMulti ? 'ativo' : ''}" data-action="ref-multi" title="Seleção múltipla (ou segure Ctrl ao clicar)" aria-pressed="${refMulti}">☰✓</button>
      <button class="slicer-ico" data-action="ref-limpar" data-campo="${campo}" title="Limpar filtro" ${sel.length ? '' : 'disabled'} aria-label="Limpar filtro de ${rotulo}">${icon('filterx')}</button></div></div>
    <div class="slicer-itens s-${campo}" role="group" aria-label="${rotulo}">${itens.map(v => `<button class="slicer-item ${sel.includes(v) ? 'on' : ''} ${com.has(v) ? '' : 'sem-dados'}" data-action="ref-item" data-campo="${campo}" data-v="${esc(v)}" aria-pressed="${sel.includes(v)}">${esc(v)}</button>`).join('')}</div></div>`;
}
function referenciaPage() {
  const cab = heading('REFERÊNCIA', 'Códigos dos produtos', 'Filtre por ano, segmento, faixa etária e acabamento e copie o código para a pré-venda no sistema da editora.',
    REF ? btn('Copiar códigos filtrados', 'ref-copiar-todos', 'secondary') + btn('Limpar todos os filtros', 'ref-limpar-tudo', 'secondary', REF_FILTROS.some(([k]) => RF[k].length) || RF.q ? '' : 'disabled') : '');
  if (!REF) { if (!refErro) carregarReferencia(); return cab + (refErro ? `<div class="notice">${esc(refErro)}</div>` : vazio('Carregando os códigos…')); }
  const lista = refFiltrar();
  return cab + `<div class="slicers">${REF_FILTROS.map(([k, r]) => slicer(k, r)).join('')}</div>
    <div class="toolbar"><input type="search" id="busca-ref" placeholder="Buscar por código ou descrição" value="${esc(RF.q)}" aria-label="Buscar código ou descrição"><span class="spacer"></span>
      <small style="color:var(--muted)">${n0(lista.length)} de ${n0(REF.linhas.length)} produto(s) · lista atualizada em ${data(REF.atualizadoEm)}</small></div>
    <section class="panel" style="padding:0"><div class="table-wrap ref-wrap">${lista.length ? `<table class="ref-tabela"><thead><tr><th>ANO</th><th>SEGMENTO</th><th>FAIXA ETÁRIA</th><th>ACABAMENTO</th><th>CÓDIGO</th><th>DESCRIÇÃO DO PRODUTO</th></tr></thead><tbody>
      ${lista.map(l => `<tr><td>${esc(l.ano)}</td><td>${esc(l.segmento)}</td><td>${esc(l.faixa)}</td><td><span class="pill ${l.acabamento === 'Furado' ? 'teal' : 'orange'}">${esc(l.acabamento)}</span></td>
        <td class="ref-cod"><code>${esc(l.codigo)}</code><button class="copiar" data-action="ref-copiar" data-cod="${esc(l.codigo)}" title="Copiar código" aria-label="Copiar código ${esc(l.codigo)}">${icon('copy')}</button></td><td>${esc(l.descricao)}</td></tr>`).join('')}
    </tbody></table>` : vazio('Nenhum produto com esses filtros.')}</div></section>`;
}
function copiarTexto(txt, okMsg, botao) {
  const feito = () => { toast(okMsg); if (botao) { botao.classList.add('ok'); botao.innerHTML = '✓'; setTimeout(() => { botao.classList.remove('ok'); botao.innerHTML = icon('copy'); }, 1400); } };
  if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(txt).then(feito, () => copiaManual(txt) && feito()); }
  else if (copiaManual(txt)) feito(); else toast('Não foi possível copiar. Selecione o código e use Ctrl+C.', true);
}
function copiaManual(txt) {
  const t = document.createElement('textarea'); t.value = txt; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0';
  document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
}
function refClicarItem(b, e) {
  const campo = b.dataset.campo, v = b.dataset.v, sel = RF[campo];
  if (refMulti || e.ctrlKey || e.metaKey) RF[campo] = sel.includes(v) ? sel.filter(x => x !== v) : [...sel, v];
  else RF[campo] = sel.length === 1 && sel[0] === v ? [] : [v]; // clique simples: fica só este; clicar de novo no único selecionado limpa
  salvarRF(); render();
}


/* =================================================================
   Preços (tabela definida pela diretoria · arquivo precos.json)
   ================================================================= */
let PRECOS = null, precosErro = '', precosCarregando = false;
const brl = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
async function carregarPrecos() {
  if (PRECOS || precosCarregando) return;
  precosCarregando = true;
  try {
    const r = await fetch('precos.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('Arquivo precos.json não encontrado na pasta docs do GitHub.');
    PRECOS = await r.json();
  } catch (e) { precosErro = e.message; }
  finally { precosCarregando = false; if (page === 'precos' || (detail.open && detail.dataset.id)) redesenhar(); }
}
/** Preço unitário de um item de solicitação: só kits completos têm preço definido. */
function precoItem(i) {
  if (!PRECOS) { carregarPrecos(); return null; }
  if (i.TIPO !== KIT) return null;
  return precoKit(i.EDICAO, i.SEGMENTO, i.ID_PROJETO);
}
/** Preço do kit: condição especial do projeto, se houver; senão, a tabela geral. */
function precoKit(edicao, segmento, projetoId) {
  const esp = (PRECOS.precosPorProjeto || []).find(x => x.projetoId === projetoId && String(x.edicao) === String(edicao) && (x.segmento === '*' || x.segmento === segmento));
  if (esp) return Number(esp.valor);
  const p = PRECOS.precos.find(x => String(x.edicao) === String(edicao) && x.segmento === segmento);
  return p ? Number(p.valor) : null;
}
function totalSolicitacao(its, sol) {
  if (!PRECOS) return '';
  const comPreco = its.filter(i => precoItem(i) !== null && i.STATUS_ITEM !== 'Liberado');
  const kits = comPreco.reduce((a, i) => a + precoItem(i) * Number(i.QTD), 0);
  const curso = sol && sol.CURSO_RME === 'Sim' && PRECOS.curso ? Number(PRECOS.curso.valor) : 0;
  if (!comPreco.length && !curso) return '';
  const semPreco = its.some(i => precoItem(i) === null && i.STATUS_ITEM !== 'Liberado');
  const linha = (rot, v, forte) => `<tr><td colspan="6" class="num">${forte ? '<strong>' + rot + '</strong>' : rot}</td><td class="num">${forte ? '<strong>' + brl(v) + '</strong>' : brl(v)}</td><td></td></tr>`;
  return `<tfoot>${curso ? linha('Kits', kits) + linha(esc(PRECOS.curso.nome) + ` <small style="color:var(--muted)">(${esc(PRECOS.curso.validade || '')})</small>`, curso) : ''}${linha('Total' + (curso ? '' : ' dos kits'), kits + curso, true)}${semPreco ? '<tr><td colspan="6" class="num"><small style="color:var(--muted)">+ matérias avulsas (preço a definir)</small></td><td></td><td></td></tr>' : ''}</tfoot>`;
}
function precosPage() {
  const cab = heading('PREÇOS', 'Tabela de preços', 'Valores definidos pela diretoria para a venda dos materiais da ponta de estoque às famílias.');
  if (!PRECOS) { if (!precosErro) carregarPrecos(); return cab + (precosErro ? `<div class="notice">${esc(precosErro)}</div>` : vazio('Carregando os preços…')); }
  const eds = [...new Set(PRECOS.precos.map(p => String(p.edicao)))].sort();
  const val = (ed, seg) => { const p = PRECOS.precos.find(x => String(x.edicao) === ed && x.segmento === seg); return p ? Number(p.valor) : null; };
  const antiga = (edicoesAtivas().size ? eds.find(e => edicoesAtivas().has(e)) : eds[0]);
  return cab + `<section class="panel" style="padding:0"><div class="table-wrap"><table class="precos-tabela"><thead><tr><th>SEGMENTO</th>${eds.map(e => `<th class="num">EDIÇÃO ${esc(e)}</th>`).join('')}</tr></thead><tbody>
      ${PRECOS.segmentos.map(seg => `<tr><td><strong>${esc(seg)}</strong><span class="secondary-text">${esc((PRECOS.faixasDoSegmento || {})[seg] || '')}</span></td>${eds.map(e => { const v = val(e, seg); return `<td class="num preco">${v === null ? '—' : brl(v)}</td>`; }).join('')}</tr>`).join('')}
    </tbody></table></div></section>
    ${(PRECOS.precosPorProjeto || []).length ? `<section class="panel" style="margin-top:20px"><div class="panel-head"><div><h2>Condições por projeto</h2><small>valem no lugar da tabela acima para as solicitações desse projeto</small></div></div>
      <div class="lista-curta">${PRECOS.precosPorProjeto.map(x => `<div class="linha"><div><strong>${esc(x.projeto)}</strong> · edição ${esc(x.edicao)} · ${x.segmento === '*' ? 'todos os segmentos' : esc(x.segmento)}<small>${esc(x.obs || '')}</small></div><span class="preco-esp">${brl(x.valor)}</span></div>`).join('')}</div>
      <p class="visual-tip" style="margin-top:10px">Os demais projetos e edições seguem a tabela geral.</p></section>` : ''}
    ${PRECOS.curso ? `<section class="panel curso-preco"><div><div class="eyebrow">CURSO</div><h2>${esc(PRECOS.curso.nome)}</h2><small>${esc(PRECOS.curso.validade || '')}</small></div><div class="curso-valor">${brl(PRECOS.curso.valor)}</div></section>` : ''}
    <div class="precos-notas">
      <p><strong>Valores por ${esc(PRECOS.unidade || 'kit completo')}.</strong> ${esc(PRECOS.observacao || '')}</p>
      <p>Na solicitação de cada família, a edição reservada aparece em cada item, junto com o preço e o subtotal. Quando a família responde que precisa do curso Renovando a Mente do Educador, o valor do curso entra no total. As edições mais antigas saem primeiro${antiga ? ` (hoje começando pela <strong>${esc(antiga)}</strong>)` : ''}.</p>
      <p class="secondary-text">Tabela atualizada em ${data(PRECOS.atualizadoEm)} · definida por: ${esc(PRECOS.definidoPor || 'Diretoria')}</p>
    </div>`;
}

/* =================================================================
   Saldo disponível (mesma tela do link das clientes)
   ================================================================= */
function linkPagina(nome) { return new URL(nome, location.href.split('#')[0]).href.replace(/\?.*$/, ''); }
function saldoPage() {
  const link = linkPagina('saldo.html');
  return heading('SALDO DISPONÍVEL', 'Saldo para as clientes', 'Esta é exatamente a tela que as clientes veem pelo link abaixo: só o saldo disponível, sem nomes, reservas, vendas nem edições.') +
    `<section class="panel" style="margin-bottom:22px"><div class="panel-head"><div><h2>Link para as clientes</h2><small>não precisa de login · atualiza sozinho a cada 5 minutos</small></div></div>
      <div class="link-formulario" style="margin-top:0"><code>${esc(link)}</code>${btn('Copiar link', 'copiar-link-saldo', 'secondary')}<a class="button text" href="${esc(link)}" target="_blank" rel="noopener">Abrir ↗</a></div></section>
    <div id="saldo-equipe"></div>`;
}

/* =================================================================
   Configurações (gestor)
   ================================================================= */
function linkFormulario() { return new URL('pedido.html', location.href.split('#')[0]).href.replace(/\?.*$/, ''); }
let conferencia = null;
function configPage() {
  const c = D.config, aberto = /^sim$/i.test(c.FORMULARIO_ABERTO);
  return heading('CONFIGURAÇÕES', 'Formulário, reservas e acessos', 'Somente o perfil Gestor vê esta página. Toda alteração fica registrada no histórico.') +
  `<div class="cfg-grid">
    <section class="panel"><div class="panel-head"><h2>Formulário das famílias</h2><span class="pill ${aberto ? 'teal' : 'red'}">${aberto ? 'Recebendo solicitações' : 'Pausado'}</span></div>
      <p class="subtitle">Envie este link às coordenadoras dos projetos. A página não mostra dados pessoais de ninguém.</p>
      <div class="link-formulario"><code id="link-form">${esc(linkFormulario())}</code>${btn('Copiar link', 'copiar-link', 'secondary')}<a class="button text" href="${esc(linkFormulario())}" target="_blank" rel="noopener">Abrir ↗</a></div>
      <div class="switch-linha" style="margin-top:16px"><span>${aberto ? 'Pausar o formulário (as famílias veem a mensagem abaixo)' : 'Reabrir o formulário para novas solicitações'}</span>${btn(aberto ? 'Pausar' : 'Reabrir', 'toggle-form', aberto ? 'secondary' : '')}</div>
      <form id="cfg-msg" style="margin-top:12px"><label class="field">Mensagem quando estiver pausado<textarea name="valor" maxlength="300">${esc(c.MENSAGEM_FORMULARIO_FECHADO)}</textarea></label><button class="button secondary" type="submit">Salvar mensagem</button></form>
    </section>
    <section class="panel"><div class="panel-head"><h2>Prazo das reservas</h2></div>
      <p class="subtitle">Quantos dias uma solicitação "aguardando validação" segura o estoque. Ao vencer, os itens voltam ao saldo automaticamente (verificação de hora em hora). Em branco: reservas não vencem sozinhas. Solicitações "em processamento" não vencem.</p>
      <form id="cfg-prazo" class="form-row" style="align-items:end"><label class="field" style="margin:0">Prazo em dias<input type="number" name="valor" min="1" max="365" step="1" value="${esc(c.PRAZO_RESERVA_DIAS)}" placeholder="sem prazo"></label><div><button class="button" type="submit">Salvar prazo</button></div></form>
      <div class="switch-linha" style="margin-top:16px"><span>Liberar agora as reservas que já venceram</span>${btn('Liberar vencidas', 'liberar-vencidas', 'secondary')}</div>
      <div class="switch-linha"><span>Máximo de linhas de material por solicitação</span><form id="cfg-max" style="display:flex;gap:8px"><input type="number" name="valor" min="1" max="100" value="${esc(c.MAX_ITENS_SOLICITACAO || 30)}" style="width:80px;padding:8px;border:1px solid #dce1d7;border-radius:8px"><button class="button secondary" type="submit">Salvar</button></form></div>
    </section>
    <section class="panel"><div class="panel-head"><h2>Edições</h2><small>${D.edicoes.length} cadastrada(s)</small></div>
      <p class="subtitle">Edições inativas não aparecem no formulário. A saída sempre começa pela edição ativa mais antiga.</p>
      <ul class="cfg-lista">${D.edicoes.slice().sort((a, b) => String(a.EDICAO).localeCompare(String(b.EDICAO))).map(e => `<li><span class="cfg-valor"><strong>${esc(e.EDICAO)}</strong> <small style="color:var(--muted)">${esc(e.OBS || '')}</small></span><span class="pill ${sim(e.ATIVA) ? 'teal' : ''}">${sim(e.ATIVA) ? 'ativa' : 'inativa'}</span>${btn(sim(e.ATIVA) ? 'Desativar' : 'Ativar', 'toggle-edicao', 'text', `data-ed="${esc(e.EDICAO)}" data-ativa="${sim(e.ATIVA) ? '0' : '1'}"`)}</li>`).join('')}</ul>
      <form id="cfg-edicao" class="form-row" style="align-items:end;margin-top:14px"><label class="field" style="margin:0">Nova edição (ano)<input type="text" name="edicao" inputmode="numeric" pattern="\\d{4}" maxlength="4" required placeholder="2025"></label><div><button class="button" type="submit">Cadastrar edição</button></div></form>
    </section>
    <section class="panel"><div class="panel-head"><h2>Usuários</h2>${btn('+ Novo usuário', 'novo-usuario', 'text')}</div>
      <div class="lista-curta">${(D.usuarios || []).map(u => `<div class="linha"><div><strong>${esc(u.NOME)}</strong><small>${esc(u.EMAIL)} · ${esc(u.PERFIL)}${sim(u.ATIVO) ? '' : ' · desativado'}</small></div><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end">${btn(/gestor/i.test(u.PERFIL) ? 'Tornar operacional' : 'Tornar gestor', 'perfil-usuario', 'text', `data-id="${esc(u.ID_USUARIO)}" data-perfil="${/gestor/i.test(u.PERFIL) ? 'Operacional' : 'Gestor'}"`)}${btn('Nova senha', 'senha-usuario', 'text', `data-id="${esc(u.ID_USUARIO)}" data-nome="${esc(u.NOME)}"`)}${u.ID_USUARIO !== eu().id ? btn(sim(u.ATIVO) ? 'Desativar' : 'Reativar', 'ativo-usuario', 'text danger-text', `data-id="${esc(u.ID_USUARIO)}" data-ativo="${sim(u.ATIVO) ? '0' : '1'}"`) : ''}</div></div>`).join('')}</div>
    </section>
    ${painelAvisos()}
    <section class="panel"><div class="panel-head"><h2>Projetos parceiros</h2></div>
      <div class="lista-curta">${D.projetos.map(p => `<div class="linha"><div><strong>${esc(p.NOME)}</strong><small>Coordenação: ${esc(p.COORDENACAO)}</small></div><span class="pill ${sim(p.ATIVO) ? 'teal' : ''}">${sim(p.ATIVO) ? 'ativo' : 'inativo'}</span></div>`).join('')}</div>
      <p class="visual-tip" style="margin-top:12px">Para incluir ou renomear um projeto, edite a aba PROJETOS da planilha.</p>
    </section>
    <section class="panel"><div class="panel-head"><h2>Conferência de saldos</h2>${btn('Conferir agora', 'conferir', 'secondary')}</div>
      <p class="subtitle">Recalcula cada saldo a partir do histórico de movimentações e das reservas abertas e aponta qualquer diferença.</p>
      ${conferencia ? (conferencia.diferencas.length ? `<div class="notice">${conferencia.diferencas.length} material(is) com diferença:<ul>${conferencia.diferencas.slice(0, 12).map(d => `<li>${esc(d.edicao)} · ${esc(d.descricao)} — gravado F${d.gravado.fisico}/R${d.gravado.reservado}/V${d.gravado.vendido}, histórico F${d.historico.fisico}/R${d.historico.reservado}/V${d.historico.vendido}</li>`).join('')}</ul></div>` : `<div class="agenda-ok">Tudo certo em ${dataHora(conferencia.conferidoEm)}: saldos, histórico e reservas batem.</div>`) : ''}
    </section>
  </div>`;
}
/* ---------- Avisos de nova solicitação ---------- */
function painelAvisos() {
  const A = D.avisos || { existe: false, pessoas: [] };
  const ligado = !/^nao$/i.test(D.config.AVISOS_ATIVOS || 'SIM');
  if (!A.existe) return `<section class="panel"><div class="panel-head"><h2>Avisos de nova solicitação</h2></div><div class="notice">A aba AVISOS ainda não existe na planilha. Rode a função <strong>setup</strong> no Apps Script.</div></section>`;
  const foneFmt = f => f ? `+${f.slice(0, 2)} (${f.slice(2, 4)}) ${f.slice(4, -4)}-${f.slice(-4)}` : '';
  return `<section class="panel avisos-panel"><div class="panel-head"><div><h2>Avisos de nova solicitação</h2><small>e-mail e WhatsApp a cada solicitação das famílias</small></div><span class="pill ${ligado ? 'teal' : 'red'}">${ligado ? 'Ligados' : 'Desligados'}</span></div>
    <div class="switch-linha" style="padding-top:0"><span>${ligado ? 'Desligar todos os avisos (ninguém recebe até religar)' : 'Religar os avisos'}</span>${btn(ligado ? 'Desligar' : 'Ligar', 'toggle-avisos', ligado ? 'secondary' : '')}</div>
    <div class="lista-curta">${A.pessoas.length ? A.pessoas.map(p => `<div class="linha ${p.ativo ? '' : 'inativo-aviso'}"><div><strong>${esc(p.nome)}</strong>${p.ativo ? '' : ' <span class="pill">pausado</span>'}
        <small>${p.email ? '✉ ' + esc(p.email) : ''}${p.email && p.whatsapp ? ' · ' : ''}${p.whatsapp ? '🟢 ' + esc(foneFmt(p.whatsapp)) + (p.temChave ? '' : ' <b style="color:#ac5147">sem apikey</b>') : ''}</small>
        <small>${p.projetos.length ? 'Só: ' + esc(p.projetos.join(', ')) : 'Todos os projetos'}</small></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end">${btn('Editar', 'editar-aviso', 'text', `data-linha="${p.linha}"`)}${btn(p.ativo ? 'Pausar' : 'Reativar', 'ativo-aviso', 'text', `data-linha="${p.linha}" data-ativo="${p.ativo ? '0' : '1'}"`)}${btn('Remover', 'remover-aviso', 'text danger-text', `data-linha="${p.linha}"`)}</div></div>`).join('') : vazio('Ninguém recebe avisos ainda.')}</div>
    <div class="form-actions" style="margin-top:14px;justify-content:space-between">${btn('Enviar aviso de teste', 'testar-avisos', 'secondary', A.pessoas.some(p => p.ativo) ? '' : 'disabled')}${btn('+ Adicionar pessoa', 'novo-aviso')}</div>
  </section>`;
}
function formAviso(linha) {
  const p = linha ? (D.avisos.pessoas.find(x => String(x.linha) === String(linha))) : null;
  if (linha && !p) return;
  showForm(p ? 'Editar aviso · ' + esc(p.nome) : 'Adicionar pessoa aos avisos', `
    <label class="field">Nome *<input type="text" name="nome" required value="${esc(p ? p.nome : '')}"></label>
    <label class="field">E-mail<input type="email" name="email" value="${esc(p ? p.email : '')}" placeholder="deixe em branco para não receber e-mail"></label>
    <div class="form-row"><label class="field">WhatsApp (55 + DDD + número)<input type="text" name="whatsapp" inputmode="numeric" value="${esc(p ? p.whatsapp : '')}" placeholder="5541999990000"></label>
      <label class="field">Apikey do CallMeBot<input type="text" name="apikey" autocomplete="off" placeholder="${p && p.temChave ? 'manter a atual (…' + esc(p.chaveFinal) + ')' : 'ex.: 1234567'}"></label></div>
    <details class="ajuda-callmebot"><summary>Como conseguir a apikey do WhatsApp</summary><ol><li>No celular da pessoa, salve o número <strong>+34 694 25 39 65</strong> nos contatos.</li><li>Pelo WhatsApp, mande para ele: <code>I allow callmebot to send me messages</code></li><li>A resposta traz a <strong>apikey</strong>. Cole no campo acima.</li></ol><p>Quem já usa o CallMeBot em outro projeto pode usar a mesma apikey.</p></details>
    <fieldset class="field" style="border:0;padding:0;margin:14px 0"><legend style="margin-bottom:8px">Receber avisos de</legend>
      <div class="checks-projetos">${D.projetos.map(pr => `<label class="check-field"><input type="checkbox" name="proj" value="${esc(pr.NOME)}" ${p && p.projetos.includes(pr.NOME) ? 'checked' : ''}> ${esc(pr.NOME)}</label>`).join('')}</div>
      <small style="color:var(--muted)">Nenhum marcado = recebe de todos os projetos.</small></fieldset>
    <label class="check-field"><input type="checkbox" name="ativo" ${!p || p.ativo ? 'checked' : ''}> Ativo (recebe os avisos)</label>`,
    async (v, f) => {
      const projetos = [...f.querySelectorAll('[name=proj]:checked')].map(x => x.value);
      await gravar('salvarAviso', { linha: p ? p.linha : '', nomeOriginal: p ? p.nome : '', nome: v.nome, email: v.email, whatsapp: v.whatsapp, apikey: v.apikey, projetos, ativo: !!f.ativo.checked }, p ? 'Aviso atualizado.' : 'Pessoa adicionada aos avisos.', false);
    }, p ? 'Salvar' : 'Adicionar');
}

function ligarConfig() {
  const salvarCfg = (id, chave) => { const f = $(id); if (!f) return; f.onsubmit = async e => { e.preventDefault(); if (!f.reportValidity()) return; try { await gravar('salvarConfig', { chave, valor: f.valor.value }, 'Configuração salva.', false); } catch (err) { toast(err.message, true); } }; };
  salvarCfg('cfg-msg', 'MENSAGEM_FORMULARIO_FECHADO'); salvarCfg('cfg-prazo', 'PRAZO_RESERVA_DIAS'); salvarCfg('cfg-max', 'MAX_ITENS_SOLICITACAO');
  const fe = $('cfg-edicao');
  if (fe) fe.onsubmit = async e => {
    e.preventDefault(); if (!fe.reportValidity()) return;
    try { const r = await gravar('adicionarEdicao', { edicao: fe.edicao.value.trim() }); toast(r.combinacoesCriadas ? `Edição ${r.edicao} cadastrada com ${r.combinacoesCriadas} combinações.` : `A edição ${r.edicao} já estava completa.`); }
    catch (err) { toast(err.message, true); }
  };
}

/* ---------- Usuários ---------- */
function formNovoUsuario() {
  showForm('Novo usuário', `<label class="field">Nome *<input type="text" name="nome" required></label><label class="field">E-mail *<input type="email" name="email" required></label><label class="field">Perfil<select name="perfil"><option>Operacional</option><option>Gestor</option></select></label><p class="visual-tip">Operacional: inventário, entradas e solicitações. Gestor: tudo, incluindo configurações e usuários.</p>`,
    async v => { const r = await gravar('criarUsuario', v, 'Usuário criado.'); mostrarSenha(r.usuario.NOME, r.usuario.EMAIL, r.senhaProvisoria); return false; }, 'Criar usuário');
}
function mostrarSenha(nome, email, senha) {
  $('form-content').innerHTML = `<div class="dialog-head"><h2 id="form-title">Senha provisória</h2><button type="button" class="icon-button" data-action="fechar-form" aria-label="Fechar">×</button></div><div class="form-body"><p class="subtitle">Envie para ${esc(nome)} por um canal seguro. No primeiro acesso o sistema pede uma senha nova.</p><div class="senha-revelada">E-mail: <strong>${esc(email)}</strong><br>Senha provisória: <code>${esc(senha)}</code></div><p class="visual-tip" style="margin-top:12px">Esta senha não aparece de novo.</p><div class="form-actions">${btn('Fechar', 'fechar-form')}</div></div>`;
  if (!formDialog.open) formDialog.showModal();
}

/* =================================================================
   Eventos
   ================================================================= */
const ACOES = {
  'sair': () => sair(), 'trocar-senha': () => telaSenha(false), 'atualizar': () => recarregar('Dados atualizados.'),
  'fechar-form': () => formDialog.close(), 'fechar-detalhe': () => { detail.dataset.id = ''; detail.close(); },
  'ir-inventario': () => setPage('inventario'), 'ir-solicitacoes': () => { SF.grupo = 'pendentes'; setPage('solicitacoes'); }, 'ir-estoque': () => setPage('estoque'),
  'limpar-filtros': () => { Object.keys(F).forEach(k => { F[k] = ''; }); render(); },
  'grupo-sol': b => { SF.grupo = b.dataset.g; render(); },
  'abrir-sol': b => abrirSolicitacao(b.dataset.id),
  'abrir-inv': b => abrirInventario(b.dataset.id),
  'mudar-status': b => mudarStatus(b.dataset.id, b.dataset.status),
  'desfazer-venda': b => {
    const id = b.dataset.id, s = D.solicitacoes.find(x => x.ID_SOLICITACAO === id);
    showForm('Desfazer venda ' + esc(id), `<p class="subtitle" style="margin-bottom:16px">Use quando a venda foi confirmada por engano. Os ${n0(s.QTD_TOTAL)} item(ns) voltam ao estoque físico e ficam <strong>reservados</strong> de novo para esta solicitação, sem voltar para o saldo disponível das outras famílias.</p>
      <label class="field">Voltar para<select name="status"><option value="${esc(ST().PROCESSANDO)}">Em processamento (ex.: aguardando pagamento)</option><option value="${esc(ST().RESERVADO)}">Reservado – aguardando validação</option></select></label>
      <label class="field">Motivo * (vai para as observações e para o histórico)<textarea name="motivo" minlength="5" maxlength="500" required placeholder="Ex.: confirmada por engano, ainda aguardando o pagamento da cliente."></textarea></label>`,
      async v => { await gravar('desfazerVenda', { id, status: v.status, motivo: v.motivo }, 'Venda desfeita: itens voltaram para reservado.'); }, 'Desfazer venda');
  },
  'renovar-prazo': async b => { try { await gravar('renovarPrazo', { id: b.dataset.id }, 'Prazo renovado.', false); } catch (e) { toast(e.message, true); } },
  'copiar-dados': b => copiarDados(b.dataset.id),
  'exportar-sol': () => exportarSolicitacoes(), 'exportar-estoque': () => exportarEstoque(), 'exportar-mov': () => exportarMov(),
  'entrada': b => formEntrada(b.dataset.id),
  'inv-copiar': () => { mats().filter(m => String(m.EDICAO) === inv.edicao).forEach(m => { if (inv.valores[m.ID_MATERIAL] === undefined || inv.valores[m.ID_MATERIAL] === '') inv.valores[m.ID_MATERIAL] = String(m.FISICO || 0); }); render(); toast('Campos vazios preenchidos com o saldo atual. Corrija só o que mudou.'); },
  'inv-limpar': () => { if (!Object.keys(inv.valores).length || confirm('Apagar tudo o que foi digitado nesta contagem?')) { inv.valores = {}; render(); } },
  'copiar-link-saldo': () => copiarTexto(linkPagina('saldo.html'), 'Link do saldo copiado.'),
  'copiar-link': () => { (navigator.clipboard ? navigator.clipboard.writeText(linkFormulario()) : Promise.reject()).then(() => toast('Link copiado.'), () => toast('Selecione o link e copie manualmente.', true)); },
  'toggle-form': async () => { const ab = /^sim$/i.test(D.config.FORMULARIO_ABERTO); try { await gravar('salvarConfig', { chave: 'FORMULARIO_ABERTO', valor: ab ? 'NAO' : 'SIM' }, ab ? 'Formulário pausado.' : 'Formulário reaberto.', false); } catch (e) { toast(e.message, true); } },
  'liberar-vencidas': async () => { try { const r = await gravar('liberarVencidas', {}, '', false); toast(r.liberadas ? `${r.liberadas} reserva(s) vencida(s) liberada(s).` : 'Nenhuma reserva vencida.'); } catch (e) { toast(e.message, true); } },
  'toggle-edicao': async b => { try { await gravar('ativarEdicao', { edicao: b.dataset.ed, ativa: b.dataset.ativa === '1' }, 'Edição atualizada.', false); } catch (e) { toast(e.message, true); } },
  'novo-usuario': () => formNovoUsuario(),
  'perfil-usuario': async b => { try { await gravar('atualizarUsuario', { id: b.dataset.id, perfil: b.dataset.perfil }, 'Perfil atualizado.', false); } catch (e) { toast(e.message, true); } },
  'ativo-usuario': async b => { if (b.dataset.ativo === '0' && !confirm('Desativar este acesso?')) return; try { await gravar('atualizarUsuario', { id: b.dataset.id, ativo: b.dataset.ativo === '1' }, 'Usuário atualizado.', false); } catch (e) { toast(e.message, true); } },
  'senha-usuario': async b => { if (!confirm(`Gerar nova senha provisória para ${b.dataset.nome}?`)) return; try { const r = await gravar('redefinirSenha', { id: b.dataset.id }, '', false); mostrarSenha(b.dataset.nome, '', r.senhaProvisoria); } catch (e) { toast(e.message, true); } },
  'ref-item': (b, e) => refClicarItem(b, e),
  'ref-limpar': b => { RF[b.dataset.campo] = []; salvarRF(); render(); },
  'ref-limpar-tudo': () => { REF_FILTROS.forEach(([k]) => { RF[k] = []; }); RF.q = ''; salvarRF(); render(); },
  'ref-multi': () => { refMulti = !refMulti; render(); },
  'ref-copiar': b => copiarTexto(b.dataset.cod, `Código ${b.dataset.cod} copiado.`, b),
  'ref-copiar-todos': () => { const l = refFiltrar(); if (!l.length) { toast('Nenhum código com esses filtros.', true); return; } copiarTexto(l.map(x => x.codigo).join('\n'), `${l.length} código(s) copiado(s), um por linha.`); },
  'toggle-avisos': async () => { const lig = !/^nao$/i.test(D.config.AVISOS_ATIVOS || 'SIM'); if (lig && !confirm('Desligar todos os avisos? Ninguém será avisado de novas solicitações até religar.')) return; try { await gravar('salvarConfig', { chave: 'AVISOS_ATIVOS', valor: lig ? 'NAO' : 'SIM' }, lig ? 'Avisos desligados.' : 'Avisos ligados.', false); } catch (e) { toast(e.message, true); } },
  'novo-aviso': () => formAviso(''),
  'editar-aviso': b => formAviso(b.dataset.linha),
  'ativo-aviso': async b => { const p = D.avisos.pessoas.find(x => String(x.linha) === b.dataset.linha); try { await gravar('ativarAviso', { linha: p.linha, nome: p.nome, ativo: b.dataset.ativo === '1' }, b.dataset.ativo === '1' ? 'Avisos reativados.' : 'Avisos pausados para ' + p.nome + '.', false); } catch (e) { toast(e.message, true); } },
  'remover-aviso': async b => { const p = D.avisos.pessoas.find(x => String(x.linha) === b.dataset.linha); if (!confirm(`Remover ${p.nome} da lista de avisos?`)) return; try { await gravar('removerAviso', { linha: p.linha, nome: p.nome }, 'Removido dos avisos.', false); } catch (e) { toast(e.message, true); } },
  'testar-avisos': async b => { b.disabled = true; b.textContent = 'Enviando…'; try { const r = await api('testarAvisos'); alert(r.mensagem); recarregar(); } catch (e) { toast(e.message, true); } finally { b.disabled = false; b.textContent = 'Enviar aviso de teste'; } },
  'conferir': async () => { try { setOcupado(true); conferencia = await api('conferirSaldos'); render(); } catch (e) { toast(e.message, true); } finally { setOcupado(false); } }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-action]'); if (!b) return;
  const fn = ACOES[b.dataset.action]; if (!fn) return;
  if (b.tagName === 'TR' && e.target.closest('button,a,input')) return; // o botão da própria linha já tratou
  e.preventDefault(); fn(b, e);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.inv) { atualizarCelula(t); return; }
  if (t.id === 'busca-sol') { SF.q = t.value; redesenhar(); }
  if (t.id === 'busca-mov') { MF.q = t.value; redesenhar(); }
  if (t.id === 'busca-ref') { RF.q = t.value; redesenhar(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.filtro) { F[t.dataset.filtro] = t.value; if (t.dataset.filtro === 'segmento') F.faixa = ''; if (t.dataset.filtro === 'tipo' && t.value === KIT) F.materia = ''; render(); return; }
  if (t.id === 'inv-edicao') { inv.edicao = t.value; render(); return; }
  if (t.form && t.form.id === 'inv-form' && !t.dataset.inv) { inv[t.name === 'data' ? 'data' : t.name] = t.value; return; }
  const mapa = { 'proj-sol': [SF, 'projeto'], 'de-sol': [SF, 'de'], 'ate-sol': [SF, 'ate'], 'tipo-mov': [MF, 'tipo'], 'ed-mov': [MF, 'edicao'], 'de-mov': [MF, 'de'], 'ate-mov': [MF, 'ate'] };
  if (mapa[t.id]) { mapa[t.id][0][mapa[t.id][1]] = t.value; render(); }
  if (t.id === 'so-saldo') { soComSaldo = t.checked; render(); }
});
document.addEventListener('submit', e => { if (e.target.id === 'inv-form') { e.preventDefault(); registrarInventario(e.target); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.inv) { e.preventDefault(); const todos = [...document.querySelectorAll('[data-inv]')]; const i = todos.indexOf(e.target); if (todos[i + 1]) todos[i + 1].focus(); } });
detail.addEventListener('close', () => { detail.dataset.id = ''; });
new MutationObserver(() => { if (page === 'configuracoes') ligarConfig(); }).observe(main, { childList: true });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (D && h !== page && NAV.some(n => n[0] === h)) setPage(h); });
$('menu-toggle').onclick = () => $('sidebar').classList.toggle('open');
addEventListener('focus', () => { if (D && !ocupado && Date.now() - (recarregar.ultima || 0) > 120000) { recarregar.ultima = Date.now(); recarregar(); } });

if (token) iniciar(); else telaLogin();
})();
