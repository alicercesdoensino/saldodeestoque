/* Testes do backend: node teste/testes.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { criarAmbiente } = require('./mock-gas');

const dir = path.join(__dirname, '..', 'apps-script');
const codigo = fs.readdirSync(dir).filter(f => f.endsWith('.gs')).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');

const ctx = criarAmbiente();
vm.createContext(ctx);
let ok = 0, falhou = 0;
ctx.__check = (cond, msg) => { if (cond) { ok++; console.log('  ✓ ' + msg); } else { falhou++; console.log('  ✗ ' + msg); } };
ctx.__titulo = t => console.log('\n' + t);

const teste = `
const api = (acao, dados, token, idOp) => executar_({ acao, dados, token, idOp });
const cpf = '529.982.247-25';
const comprador = { nome: 'Maria da Silva', cpf, rg: '12.345.678-9', nascimento: '1985-04-12', cep: '81670-000',
  logradouro: 'Rua Teste', numero: '100', semNumero: false, complemento: '', bairro: 'Boqueirão', municipio: 'Curitiba',
  uf: 'PR', telefone: '(41) 99999-0000', email: 'maria@exemplo.com' };
const mat = (id) => lerTabela_('MATERIAIS').linhas.find(m => m.ID_MATERIAL === id);

__titulo('1. Instalação');
const resumo = setup();
const senhaProv = resumo.match(/senha provisória: (\\S+)/)[1];
__check(lerTabela_('MATERIAIS').linhas.length === 115, '115 combinações na edição 2023 (7 Infantil + 108 Fundamental)');
__check(lerTabela_('MATERIAIS').linhas.filter(m => m.FAIXA === 'Infantil 2').every(m => m.ACABAMENTO === 'Furado' && m.TIPO === 'Kit completo'), 'Infantil 1–3: só kit furado');
__check(lerTabela_('MATERIAIS').linhas.filter(m => m.FAIXA === 'Infantil 5').length === 2, 'Infantil 4–5: furado e encadernado');
__check(lerTabela_('MATERIAIS').linhas.filter(m => m.FAIXA === '3º ano').length === 12, '3º ano: 2 kits + 10 avulsos');
setup();
__check(lerTabela_('MATERIAIS').linhas.length === 115 && lerTabela_('PROJETOS').linhas.length === 2, 'Rodar setup de novo não duplica nada');

__titulo('2. Login');
let r = api('login', { email: 'ana@alicerces.com.br', senha: 'errada' });
__check(!r.ok && r.codigo === 'LOGIN', 'Senha errada é recusada');
r = api('login', { email: 'ANA@alicerces.com.br', senha: senhaProv });
__check(r.ok && r.resultado.trocarSenha, 'Senha provisória entra e pede troca');
const token = r.resultado.token;
r = api('carregar', {}, token);
__check(!r.ok && r.codigo === 'TROCAR_SENHA', 'Sem trocar a senha, não carrega dados');
r = api('alterarSenha', { senhaAtual: senhaProv, novaSenha: 'NovaSenha#2026' }, token);
__check(r.ok, 'Troca de senha');
r = api('carregar', {}, token);
__check(r.ok && r.resultado.materiais.length === 115 && r.resultado.usuario.gestor, 'Carrega dados como gestor');
__check(!JSON.stringify(api('catalogoPublico', {}).resultado).includes('ana@'), 'Catálogo público não expõe e-mails');

__titulo('3. Nova edição e inventário');
r = api('adicionarEdicao', { edicao: '2024' }, token, 'op-ed-2024');
__check(r.ok && r.resultado.combinacoesCriadas === 115, 'Edição 2024 criada com 115 combinações');
r = api('adicionarEdicao', { edicao: '2024' }, token, 'op-ed-2024b');
__check(r.ok && r.resultado.combinacoesCriadas === 0, 'Cadastrar 2024 de novo não duplica');
const LP3_23 = '2023-EF1-3ANO-AV-LP-FUR', LP3_24 = '2024-EF1-3ANO-AV-LP-FUR', KIT1_23 = '2023-EF1-1ANO-KIT-COMPLETO-FUR', INF2_23 = '2023-EI-INF2-KIT-COMPLETO-FUR';
r = api('registrarInventario', { dataContagem: hojeIso_(), responsavel: 'Natália', obs: 'Contagem inicial', itens: [
  { idMaterial: LP3_23, qtd: 2 }, { idMaterial: KIT1_23, qtd: 5 }, { idMaterial: INF2_23, qtd: 1 }, { idMaterial: '2023-EF1-3ANO-AV-MAT-FUR', qtd: '' } ] }, token, 'op-inv-1');
__check(r.ok && r.resultado.inventario.ITENS_CONTADOS === 3, 'Campos vazios não entram na contagem');
r = api('registrarInventario', { dataContagem: hojeIso_(), responsavel: 'Natália', itens: [{ idMaterial: LP3_24, qtd: 1 }] }, token, 'op-inv-2');
__check(mat(LP3_23).FISICO === 2 && mat(LP3_24).FISICO === 1 && mat(KIT1_23).FISICO === 5, 'Saldos físicos registrados');
r = api('registrarInventario', { dataContagem: hojeIso_(), responsavel: 'Natália', itens: [{ idMaterial: LP3_24, qtd: 1 }] }, token, 'op-inv-2');
__check(r.repetido && mat(LP3_24).FISICO === 1, 'Mesmo idOp reenviado não grava de novo');
r = api('registrarInventario', { dataContagem: hojeIso_(), responsavel: 'Natália', itens: [{ idMaterial: KIT1_23, qtd: 5 }] }, token, 'op-inv-3');
__check(r.ok && r.resultado.inventario.ITENS_AJUSTADOS === 0 && mat(KIT1_23).FISICO === 5, 'Recontagem igual: nenhum ajuste (não soma de novo)');
r = api('registrarInventario', { dataContagem: '2099-01-01', responsavel: 'X', itens: [{ idMaterial: KIT1_23, qtd: 1 }] }, token);
__check(!r.ok, 'Data futura recusada');

__titulo('4. Formulário público: disponibilidade');
let cat = api('catalogoPublico', {}).resultado;
const c = ch => cat.combos.find(x => x.chave === ch);
__check(c('EF1-3ANO-AV-LP-FUR').disponivel === 3, 'LP 3º furado: 3 disponíveis (2023 + 2024)');
__check(JSON.stringify(c('EF1-3ANO-AV-LP-FUR').edicoes) === JSON.stringify([{ edicao: '2023', disponivel: 2 }, { edicao: '2024', disponivel: 1 }]), 'Edições em ordem, mais antiga primeiro');
__check(c('EF1-3ANO-AV-LP-ENC').disponivel === 0, 'LP 3º encadernado aparece esgotado');
__check(c('EF1-1ANO-KIT-COMPLETO-FUR').disponivel === 5 && c('EF1-1ANO-AV-LP-FUR').disponivel === 0, 'Kit e avulso têm saldos separados');
__check(cat.projetos.length === 2 && cat.projetos[0].coordenacao === 'Carol', 'Projetos: Conectados na Verdade (Carol) e Cali (Raquel)');

__titulo('5. Reserva com prioridade da edição mais antiga');
let sim = api('simularReserva', { itens: [{ chave: 'EF1-3ANO-AV-LP-FUR', qtd: 3 }] }).resultado;
__check(sim.alocacao['EF1-3ANO-AV-LP-FUR']['2023'] === 2 && sim.alocacao['EF1-3ANO-AV-LP-FUR']['2024'] === 1, 'Resumo: 2 de 2023 + 1 de 2024');
r = api('enviarSolicitacao', { idEnvio: 'envio-familia-0001', comprador, projeto: 'PRJ-CNV', previa: sim.alocacao,
  itens: [{ chave: 'EF1-3ANO-AV-LP-FUR', qtd: 2 }, { chave: 'EF1-3ANO-AV-LP-FUR', qtd: 1 }] });
__check(r.ok && r.resultado.numero === 'SOL-' + hojeIso_().slice(0, 4) + '-00001', 'Solicitação criada com número único');
const num1 = r.resultado.numero;
__check(mat(LP3_23).RESERVADO === 2 && mat(LP3_24).RESERVADO === 1, 'Reservado separado por edição');
__check(lerTabela_('SOLICITACAO_ITENS').linhas.filter(i => i.ID_SOLICITACAO === num1).length === 2, 'Itens registrados por edição (2 linhas)');
__check(lerTabela_('SOLICITACAO_ITENS').linhas.every(i => i.PROJETO === 'Conectados na Verdade'), 'Projeto gravado nos itens');
r = api('enviarSolicitacao', { idEnvio: 'envio-familia-0001', comprador, projeto: 'PRJ-CNV', itens: [{ chave: 'EF1-3ANO-AV-LP-FUR', qtd: 3 }] });
__check(r.ok && r.resultado.repetido && r.resultado.numero === num1 && mat(LP3_23).RESERVADO === 2, 'Clique repetido devolve a mesma solicitação sem reservar de novo');
cat = api('catalogoPublico', {}).resultado;
__check(c('EF1-3ANO-AV-LP-FUR').disponivel === 0, 'Após reservar, sai do saldo disponível para outras famílias');

__titulo('6. Última unidade e estoque que mudou');
r = api('enviarSolicitacao', { idEnvio: 'envio-familia-0002', comprador, projeto: 'PRJ-CALI', itens: [{ chave: 'EI-INF2-KIT-COMPLETO-FUR', qtd: 1 }] });
__check(r.ok, 'Família 2 reserva a última unidade do Infantil 2');
const num2 = r.resultado.numero;
r = api('enviarSolicitacao', { idEnvio: 'envio-familia-0003', comprador, projeto: 'PRJ-CALI', itens: [{ chave: 'EI-INF2-KIT-COMPLETO-FUR', qtd: 1 }] });
__check(!r.ok && r.codigo === 'SEM_SALDO' && r.extra.faltas[0].disponivel === 0, 'Família 3 não consegue a mesma última unidade');
r = api('enviarSolicitacao', { idEnvio: 'envio-familia-0004', comprador, projeto: 'PRJ-CALI', previa: { 'EF1-1ANO-KIT-COMPLETO-FUR': { '2024': 1 } }, itens: [{ chave: 'EF1-1ANO-KIT-COMPLETO-FUR', qtd: 1 }] });
__check(!r.ok && r.codigo === 'EDICOES_MUDARAM', 'Se as edições mudaram desde o resumo, pede nova confirmação');
__check(mat(KIT1_23).RESERVADO === 0, '...e não reserva nada nesse caso');
r = api('enviarSolicitacao', { idEnvio: 'envio-familia-0005', comprador: Object.assign({}, comprador, { cpf: '111.111.111-11' }), projeto: 'PRJ-CALI', itens: [{ chave: 'EF1-1ANO-KIT-COMPLETO-FUR', qtd: 1 }] });
__check(!r.ok && r.codigo === 'DADOS_INVALIDOS' && /CPF/.test(r.erro), 'CPF inválido recusado');
r = api('enviarSolicitacao', { idEnvio: 'envio-familia-0006', comprador: Object.assign({}, comprador, { numero: '', semNumero: true }), projeto: 'PRJ-XYZ', itens: [{ chave: 'EF1-1ANO-KIT-COMPLETO-FUR', qtd: 1 }] });
__check(!r.ok && /projeto/i.test(r.erro), 'Projeto obrigatório e válido');

__titulo('7. Confirmação, cancelamento e baixa sem duplicidade');
r = api('atualizarStatus', { id: num1, status: STATUS.PROCESSANDO }, token, 'op-st-1');
__check(r.ok && mat(LP3_23).RESERVADO === 2, 'Em processamento: mantém a reserva');
r = api('atualizarStatus', { id: num1, status: STATUS.CONFIRMADA }, token, 'op-st-2');
__check(r.ok && mat(LP3_23).FISICO === 0 && mat(LP3_23).RESERVADO === 0 && mat(LP3_23).VENDIDO === 2, 'Venda confirmada: reserva vira baixa (2023)');
__check(mat(LP3_24).FISICO === 0 && mat(LP3_24).VENDIDO === 1, 'Venda confirmada: baixa também na 2024');
r = api('atualizarStatus', { id: num1, status: STATUS.CONFIRMADA }, token, 'op-st-3');
__check(r.ok && r.resultado.semMudanca && mat(LP3_23).VENDIDO === 2, 'Confirmar de novo não dá segunda baixa');
r = api('atualizarStatus', { id: num1, status: STATUS.CANCELADO }, token, 'op-st-4');
__check(!r.ok && r.codigo === 'TRANSICAO', 'Venda confirmada não pode ser cancelada pelo fluxo');
r = api('atualizarStatus', { id: num2, status: STATUS.CANCELADO, motivo: 'Desistiu' }, token, 'op-st-5');
__check(r.ok && mat(INF2_23).RESERVADO === 0 && mat(INF2_23).FISICO === 1, 'Cancelamento libera a reserva');
__check(/Desistiu/.test(lerTabela_('SOLICITACOES').linhas.find(s => s.ID_SOLICITACAO === num2).OBS_INTERNAS), 'Motivo vai para as observações internas');

__titulo('8. Prazo de reserva configurável e expiração');
r = api('salvarConfig', { chave: 'PRAZO_RESERVA_DIAS', valor: '2' }, token);
__check(r.ok && r.resultado.config.PRAZO_RESERVA_DIAS === '2', 'Prazo configurado: 2 dias');
r = api('enviarSolicitacao', { idEnvio: 'envio-familia-0007', comprador, projeto: 'PRJ-CALI', itens: [{ chave: 'EF1-1ANO-KIT-COMPLETO-FUR', qtd: 2 }] });
const num3 = r.resultado.numero;
__check(r.ok && r.resultado.reservaAte && mat(KIT1_23).RESERVADO === 2, 'Reserva com data de vencimento');
__avancarHoras(49);
cat = api('catalogoPublico', {}).resultado;
const s3 = lerTabela_('SOLICITACOES').linhas.find(s => s.ID_SOLICITACAO === num3);
__check(s3.STATUS === STATUS.EXPIRADA && mat(KIT1_23).RESERVADO === 0 && c('EF1-1ANO-KIT-COMPLETO-FUR').disponivel === 5, 'Reserva vencida liberada automaticamente');
__check(lerTabela_('MOVIMENTACOES').linhas.some(m => m.TIPO === MOV.EXPIRACAO && m.ID_ORIGEM === num3), 'Liberação registrada no histórico');
r = api('atualizarStatus', { id: num3, status: STATUS.CONFIRMADA }, token, 'op-st-6');
__check(!r.ok && r.codigo === 'TRANSICAO', 'Reserva expirada não pode ser confirmada');
r = api('salvarConfig', { chave: 'PRAZO_RESERVA_DIAS', valor: '' }, token);
r = api('enviarSolicitacao', { idEnvio: 'envio-familia-0008', comprador, projeto: 'PRJ-CNV', itens: [{ chave: 'EF1-1ANO-KIT-COMPLETO-FUR', qtd: 1 }] });
__check(r.ok && r.resultado.reservaAte === '', 'Sem prazo configurado: reserva não vence sozinha');

__titulo('9. Inventário com reservas e conferência');
r = api('registrarInventario', { dataContagem: hojeIso_(), responsavel: 'Bia', itens: [{ idMaterial: KIT1_23, qtd: 4 }] }, token, 'op-inv-4');
__check(r.ok && mat(KIT1_23).FISICO === 4 && mat(KIT1_23).RESERVADO === 1, 'Recontagem menor: ajuste −1, reserva preservada');
r = api('registrarEntrada', { idMaterial: KIT1_23, qtd: 3, obs: 'Chegada do depósito' }, token, 'op-ent-1');
__check(r.ok && mat(KIT1_23).FISICO === 7, 'Entrada soma ao físico');
r = api('conferirSaldos', {}, token);
__check(r.ok && r.resultado.diferencas.length === 0, 'Conferência: saldos = histórico de movimentações = reservas abertas');

__titulo('10. Permissões');
r = api('criarUsuario', { nome: 'Natália', email: 'natalia@alicerces.com.br', perfil: 'Operacional' }, token, 'op-usr-1');
const tokOp = api('login', { email: 'natalia@alicerces.com.br', senha: r.resultado.senhaProvisoria }).resultado.token;
api('alterarSenha', { senhaAtual: r.resultado.senhaProvisoria, novaSenha: 'senhaNatalia1' }, tokOp);
r = api('salvarConfig', { chave: 'FORMULARIO_ABERTO', valor: 'NAO' }, tokOp);
__check(!r.ok && r.codigo === 'PERMISSAO', 'Operacional não altera configurações');
r = api('carregar', {}, tokOp);
__check(r.ok && !r.resultado.usuarios, 'Operacional não vê a lista de usuários');
r = api('carregar', {}, 'token-falso');
__check(!r.ok && r.codigo === 'SESSAO', 'Sem login, nada de dados pessoais');
api('salvarConfig', { chave: 'FORMULARIO_ABERTO', valor: 'NAO' }, token);
__check(api('catalogoPublico', {}).resultado.aberto === false, 'Formulário pode ser pausado');
`;

try {
  vm.runInContext(codigo + '\n' + teste, ctx, { filename: 'backend+testes.js' });
} catch (e) { console.error(e); falhou++; }
console.log(`\n${ok} ok, ${falhou} falha(s)`);
process.exit(falhou ? 1 : 0);
