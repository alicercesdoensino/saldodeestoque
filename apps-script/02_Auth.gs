/* =====================================================================
   02 · Usuários, senhas e sessões
   Senhas não ficam na planilha: o hash (com sal) fica nas propriedades
   do script. As sessões ficam no cache do script (renovadas a cada uso).
   ===================================================================== */

const SESSAO_SEGUNDOS = 21600; // 6 horas sem uso encerram a sessão
const MAX_FALHAS_LOGIN = 8;

function hashSenha_(senha, sal) {
  let h = sal + '|' + senha;
  for (let i = 0; i < 400; i++) {
    h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + sal, Utilities.Charset.UTF_8));
  }
  return h;
}

function lerSenha_(idUsuario) {
  const v = PropertiesService.getScriptProperties().getProperty('SENHA_' + idUsuario);
  return v ? JSON.parse(v) : null;
}

function gravarSenha_(idUsuario, senha, trocar) {
  const sal = Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty('SENHA_' + idUsuario,
    JSON.stringify({ sal: sal, hash: hashSenha_(senha, sal), trocar: !!trocar, em: agoraIso_() }));
}

function senhaProvisoria_() {
  const letras = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 10; i++) s += letras.charAt(Math.floor(Math.random() * letras.length));
  return s;
}

function usuarioPorEmail_(email) {
  const e = String(email || '').trim().toLowerCase();
  return lerTabela_('USUARIOS').linhas.find(u => String(u.EMAIL).trim().toLowerCase() === e);
}

function usuarioPublico_(u) {
  return { id: u.ID_USUARIO, nome: u.NOME, email: u.EMAIL, perfil: u.PERFIL, gestor: /gestor/i.test(u.PERFIL) };
}

/* ---------- Ações ---------- */

function login_(dados) {
  const email = String(dados.email || '').trim().toLowerCase();
  const cache = CacheService.getScriptCache();
  const chaveFalha = 'FALHA_' + email;
  const falhas = Number(cache.get(chaveFalha) || 0);
  if (falhas >= MAX_FALHAS_LOGIN) throw erro_('Muitas tentativas. Aguarde 15 minutos e tente de novo.', 'BLOQUEADO');

  const u = usuarioPorEmail_(email);
  const s = u && lerSenha_(u.ID_USUARIO);
  if (!u || !sim_(u.ATIVO) || !s || hashSenha_(String(dados.senha || ''), s.sal) !== s.hash) {
    cache.put(chaveFalha, String(falhas + 1), 900);
    throw erro_('E-mail ou senha incorretos.', 'LOGIN');
  }
  cache.remove(chaveFalha);
  const token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
  cache.put('SESSAO_' + token, JSON.stringify({ id: u.ID_USUARIO }), SESSAO_SEGUNDOS);
  return { token: token, trocarSenha: !!s.trocar, usuario: usuarioPublico_(u) };
}

/** Valida o token e devolve o usuário. Lança SESSAO quando expirada. */
function sessao_(token, acao) {
  if (!token) throw erro_('Entre novamente para continuar.', 'SESSAO');
  const cache = CacheService.getScriptCache();
  const v = cache.get('SESSAO_' + token);
  if (!v) throw erro_('Sua sessão expirou. Entre novamente.', 'SESSAO');
  const id = JSON.parse(v).id;
  const u = lerTabela_('USUARIOS').linhas.find(x => x.ID_USUARIO === id);
  if (!u || !sim_(u.ATIVO)) throw erro_('Seu acesso foi desativado.', 'SESSAO');
  cache.put('SESSAO_' + token, v, SESSAO_SEGUNDOS);
  const s = lerSenha_(id);
  if (s && s.trocar && acao !== 'alterarSenha' && acao !== 'sair') throw erro_('Crie sua senha para continuar.', 'TROCAR_SENHA');
  return usuarioPublico_(u);
}

function sair_(token) {
  if (token) CacheService.getScriptCache().remove('SESSAO_' + token);
  return { ok: true };
}

function alterarSenha_(dados, u) {
  const s = lerSenha_(u.id);
  if (!s || hashSenha_(String(dados.senhaAtual || ''), s.sal) !== s.hash) throw erro_('A senha atual não confere.');
  const nova = String(dados.novaSenha || '');
  if (nova.length < 8) throw erro_('A nova senha precisa ter pelo menos 8 caracteres.');
  if (nova === dados.senhaAtual) throw erro_('A nova senha precisa ser diferente da atual.');
  gravarSenha_(u.id, nova, false);
  historico_(u.nome, 'Alterou a própria senha', u.id, '');
  return { ok: true };
}

function exigirGestor_(u) {
  if (!u.gestor) throw erro_('Somente o perfil Gestor pode fazer esta ação.', 'PERMISSAO');
}

/** Cria usuário com senha provisória (devolvida uma única vez). */
function criarUsuario_(dados, u) {
  exigirGestor_(u);
  const nome = String(dados.nome || '').trim();
  const email = String(dados.email || '').trim().toLowerCase();
  const perfil = /gestor/i.test(dados.perfil) ? 'Gestor' : 'Operacional';
  if (nome.length < 2) throw erro_('Informe o nome.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw erro_('E-mail inválido.');
  return comLock_(() => {
    if (usuarioPorEmail_(email)) throw erro_('Já existe um usuário com este e-mail.');
    const tab = lerTabela_('USUARIOS');
    const novo = { ID_USUARIO: 'USR-' + String(proximoNumero_('USUARIO')).padStart(3, '0'), NOME: nome, EMAIL: email,
      PERFIL: perfil, ATIVO: 'SIM', CRIADO_EM: agoraIso_() };
    acrescentar_(tab, [novo]);
    const prov = senhaProvisoria_();
    gravarSenha_(novo.ID_USUARIO, prov, true);
    historico_(u.nome, 'Criou usuário', novo.ID_USUARIO, nome + ' · ' + perfil);
    return { usuario: limpo_(novo), senhaProvisoria: prov };
  });
}

function atualizarUsuario_(dados, u) {
  exigirGestor_(u);
  return comLock_(() => {
    const tab = lerTabela_('USUARIOS');
    const x = tab.linhas.find(l => l.ID_USUARIO === dados.id);
    if (!x) throw erro_('Usuário não encontrado.');
    if (x.ID_USUARIO === u.id && dados.ativo === false) throw erro_('Você não pode desativar o próprio acesso.');
    if (dados.perfil) x.PERFIL = /gestor/i.test(dados.perfil) ? 'Gestor' : 'Operacional';
    if (typeof dados.ativo === 'boolean') x.ATIVO = dados.ativo ? 'SIM' : 'NAO';
    regravar_(tab, [x]);
    historico_(u.nome, 'Atualizou usuário', x.ID_USUARIO, x.PERFIL + ' · ativo ' + x.ATIVO);
    return { usuario: limpo_(x) };
  });
}

function redefinirSenha_(dados, u) {
  exigirGestor_(u);
  const x = lerTabela_('USUARIOS').linhas.find(l => l.ID_USUARIO === dados.id);
  if (!x) throw erro_('Usuário não encontrado.');
  const prov = senhaProvisoria_();
  gravarSenha_(x.ID_USUARIO, prov, true);
  historico_(u.nome, 'Redefiniu senha', x.ID_USUARIO, x.NOME);
  return { senhaProvisoria: prov };
}
