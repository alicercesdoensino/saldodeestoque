/* =====================================================================
   07 · Instalação e menu da planilha
   Rode setup() uma vez pelo editor do Apps Script. Pode rodar de novo
   depois: ele só cria o que falta, nunca apaga dados.
   ===================================================================== */

const COR_CABECALHO = '#28766f';

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Abra o Apps Script pelo menu Extensões da planilha (script vinculado) e rode setup() de lá.');
  const props = PropertiesService.getScriptProperties();
  props.setProperty('PLANILHA_ID', ss.getId());
  ss.setSpreadsheetTimeZone(FUSO);

  Object.keys(ABAS).forEach(nome => criarAba_(ss, nome));
  const padrao = ss.getSheetByName('Página1') || ss.getSheetByName('Sheet1') || ss.getSheetByName('Planilha1');
  if (padrao && padrao.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(padrao);

  // Configurações e projetos iniciais
  const cfg = lerTabela_('CONFIG');
  const novasCfg = CONFIG_PADRAO.filter(c => !cfg.linhas.some(l => l.CHAVE === c[0])).map(c => ({ CHAVE: c[0], VALOR: c[1], DESCRICAO: c[2] }));
  acrescentar_(cfg, novasCfg);
  const prj = lerTabela_('PROJETOS');
  acrescentar_(prj, PROJETOS_PADRAO.filter(p => !prj.linhas.some(l => l.ID_PROJETO === p[0]))
    .map(p => ({ ID_PROJETO: p[0], NOME: p[1], COORDENACAO: p[2], ATIVO: p[3] })));

  // Primeira edição
  const ed = garantirEdicao_('2023', 'Edição inicial');

  // Primeiro usuário (gestor) = quem está rodando o setup
  let mensagemUsuario = '';
  const usuarios = lerTabela_('USUARIOS');
  if (!usuarios.linhas.length) {
    const email = Session.getEffectiveUser().getEmail() || 'gestor@exemplo.com';
    const novo = { ID_USUARIO: 'USR-' + String(proximoNumero_('USUARIO')).padStart(3, '0'), NOME: email.split('@')[0],
      EMAIL: email.toLowerCase(), PERFIL: 'Gestor', ATIVO: 'SIM', CRIADO_EM: agoraIso_() };
    acrescentar_(usuarios, [novo]);
    const prov = senhaProvisoria_();
    gravarSenha_(novo.ID_USUARIO, prov, true);
    mensagemUsuario = 'Primeiro acesso: ' + email + ' · senha provisória: ' + prov;
  }

  // Acionador de hora em hora para liberar reservas vencidas
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'expirarReservas')) {
    ScriptApp.newTrigger('expirarReservas').timeBased().everyHours(1).create();
  }

  const resumo = 'Planilha pronta. Edição 2023: ' + ed.combinacoesCriadas + ' combinações criadas.' +
    (mensagemUsuario ? '\n\n' + mensagemUsuario + '\n(Anote agora: ela não aparece de novo.)' : '');
  console.log(resumo);
  try { SpreadsheetApp.getUi().alert('Estoque Alicerces', resumo, SpreadsheetApp.getUi().ButtonSet.OK); } catch (e) { /* rodando sem a planilha aberta */ }
  return resumo;
}

function criarAba_(ss, nome) {
  let sh = ss.getSheetByName(nome);
  const cab = ABAS[nome];
  if (!sh) {
    sh = ss.insertSheet(nome);
    sh.getRange(1, 1, 1, cab.length).setValues([cab]);
  } else {
    // acrescenta colunas novas no fim, sem mexer nas existentes
    const atual = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String);
    const faltam = cab.filter(c => atual.indexOf(c) < 0);
    if (faltam.length) sh.getRange(1, atual.filter(Boolean).length + 1, 1, faltam.length).setValues([faltam]);
  }
  const ncol = sh.getLastColumn();
  sh.getRange(1, 1, 1, ncol).setFontWeight('bold').setFontColor('#ffffff').setBackground(COR_CABECALHO);
  sh.setFrozenRows(1);
  const cabAtual = sh.getRange(1, 1, 1, ncol).getValues()[0].map(String);
  const numericas = COLUNAS_NUMERICAS[nome] || [];
  const linhas = Math.max(sh.getMaxRows() - 1, 1);
  cabAtual.forEach((c, i) => {
    sh.getRange(2, i + 1, linhas, 1).setNumberFormat(numericas.indexOf(c) >= 0 ? '0' : '@');
  });
  // dados pessoais: protege a aba de edição acidental por outras pessoas (o dono sempre pode editar)
  if (nome === 'SOLICITACOES' && !sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).length) {
    sh.protect().setDescription('Dados pessoais das famílias: alterar só pelo sistema').setWarningOnly(true);
  }
  return sh;
}

/* ---------- Menu na planilha ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Estoque Alicerces')
    .addItem('Configurar / atualizar planilha', 'setup')
    .addItem('Criar usuário', 'menuCriarUsuario')
    .addItem('Redefinir senha de usuário', 'menuRedefinirSenha')
    .addSeparator()
    .addItem('Liberar reservas vencidas agora', 'menuLiberarVencidas')
    .addItem('Conferir saldos com o histórico', 'menuConferir')
    .addToUi();
}

function usuarioMenu_() {
  const email = Session.getEffectiveUser().getEmail();
  const u = usuarioPorEmail_(email);
  return u ? usuarioPublico_(u) : { id: 'DONO', nome: email || 'Dono da planilha', perfil: 'Gestor', gestor: true };
}

function menuCriarUsuario() {
  const ui = SpreadsheetApp.getUi();
  const nome = ui.prompt('Criar usuário', 'Nome da pessoa:', ui.ButtonSet.OK_CANCEL);
  if (nome.getSelectedButton() !== ui.Button.OK) return;
  const email = ui.prompt('Criar usuário', 'E-mail de acesso:', ui.ButtonSet.OK_CANCEL);
  if (email.getSelectedButton() !== ui.Button.OK) return;
  const gestor = ui.alert('Perfil', 'Esta pessoa será Gestora (pode mudar configurações e usuários)?', ui.ButtonSet.YES_NO) === ui.Button.YES;
  const r = criarUsuario_({ nome: nome.getResponseText(), email: email.getResponseText(), perfil: gestor ? 'Gestor' : 'Operacional' }, usuarioMenu_());
  ui.alert('Usuário criado', r.usuario.EMAIL + '\nSenha provisória: ' + r.senhaProvisoria + '\n\nAnote agora: ela não aparece de novo.', ui.ButtonSet.OK);
}

function menuRedefinirSenha() {
  const ui = SpreadsheetApp.getUi();
  const email = ui.prompt('Redefinir senha', 'E-mail do usuário:', ui.ButtonSet.OK_CANCEL);
  if (email.getSelectedButton() !== ui.Button.OK) return;
  const u = usuarioPorEmail_(email.getResponseText());
  if (!u) { ui.alert('Usuário não encontrado.'); return; }
  const r = redefinirSenha_({ id: u.ID_USUARIO }, usuarioMenu_());
  ui.alert('Senha redefinida', u.EMAIL + '\nNova senha provisória: ' + r.senhaProvisoria, ui.ButtonSet.OK);
}

function menuLiberarVencidas() {
  const r = liberarVencidasAgora_(usuarioMenu_());
  SpreadsheetApp.getUi().alert(r.liberadas ? r.liberadas + ' reserva(s) vencida(s) liberada(s).' : 'Nenhuma reserva vencida.');
}

function menuConferir() {
  const r = conferirSaldos_();
  SpreadsheetApp.getUi().alert(r.diferencas.length
    ? r.diferencas.length + ' material(is) com diferença entre saldo e histórico:\n\n' +
      r.diferencas.slice(0, 15).map(d => d.edicao + ' · ' + d.descricao).join('\n')
    : 'Tudo certo: todos os saldos batem com o histórico de movimentações e com as reservas abertas.');
}
