/* =====================================================================
   Estoque Alicerces · Ponta de estoque para famílias educadoras
   00 · Configuração geral, estrutura das abas e regras do catálogo
   ===================================================================== */

const VERSAO_SERVIDOR = '1.0';
const FUSO = 'America/Sao_Paulo';

/** Abas da planilha e suas colunas (a ordem das colunas é a da planilha). */
const ABAS = {
  CONFIG: ['CHAVE', 'VALOR', 'DESCRICAO'],
  USUARIOS: ['ID_USUARIO', 'NOME', 'EMAIL', 'PERFIL', 'ATIVO', 'CRIADO_EM'],
  PROJETOS: ['ID_PROJETO', 'NOME', 'COORDENACAO', 'ATIVO'],
  EDICOES: ['EDICAO', 'ATIVA', 'CRIADA_EM', 'OBS'],
  MATERIAIS: ['ID_MATERIAL', 'CHAVE', 'EDICAO', 'SEGMENTO', 'FAIXA', 'ORDEM', 'TIPO', 'MATERIA', 'ACABAMENTO',
    'FISICO', 'RESERVADO', 'VENDIDO', 'ATUALIZADO_EM', 'ATIVO'],
  MOVIMENTACOES: ['ID_MOV', 'DATA_HORA', 'TIPO', 'ID_MATERIAL', 'EDICAO', 'QTD', 'DELTA_FISICO', 'DELTA_RESERVADO',
    'DELTA_VENDIDO', 'FISICO_APOS', 'RESERVADO_APOS', 'VENDIDO_APOS', 'RESPONSAVEL', 'ORIGEM', 'ID_ORIGEM', 'OBS'],
  INVENTARIOS: ['ID_INVENTARIO', 'DATA_CONTAGEM', 'RESPONSAVEL_CONTAGEM', 'EDICAO', 'OBS', 'REGISTRADO_POR',
    'REGISTRADO_EM', 'ITENS_CONTADOS', 'ITENS_AJUSTADOS', 'AJUSTE_LIQUIDO'],
  INVENTARIO_ITENS: ['ID_INV_ITEM', 'ID_INVENTARIO', 'ID_MATERIAL', 'EDICAO', 'SEGMENTO', 'FAIXA', 'TIPO', 'MATERIA',
    'ACABAMENTO', 'SALDO_ANTERIOR', 'QTD_CONTADA', 'AJUSTE', 'RESERVADO_NA_HORA', 'OBS'],
  SOLICITACOES: ['ID_SOLICITACAO', 'CRIADO_EM', 'ID_ENVIO', 'STATUS', 'ID_PROJETO', 'PROJETO', 'NOME', 'CPF', 'RG',
    'NASCIMENTO', 'CEP', 'LOGRADOURO', 'NUMERO', 'COMPLEMENTO', 'BAIRRO', 'MUNICIPIO', 'UF', 'TELEFONE', 'EMAIL',
    'QTD_TOTAL', 'RESERVA_ATE', 'OBS_INTERNAS', 'ATUALIZADO_EM', 'ATUALIZADO_POR'],
  SOLICITACAO_ITENS: ['ID_ITEM', 'ID_SOLICITACAO', 'ID_PROJETO', 'PROJETO', 'CHAVE', 'SEGMENTO', 'FAIXA', 'TIPO',
    'MATERIA', 'ACABAMENTO', 'EDICAO', 'ID_MATERIAL', 'QTD', 'STATUS_ITEM', 'CRIADO_EM', 'FINALIZADO_EM'],
  HISTORICO: ['ID_HIST', 'DATA_HORA', 'USUARIO', 'ACAO', 'ID_REF', 'DETALHE']
};

/** Colunas numéricas (o restante fica como texto para preservar zeros à esquerda, CPF, CEP etc.). */
const COLUNAS_NUMERICAS = {
  MATERIAIS: ['ORDEM', 'FISICO', 'RESERVADO', 'VENDIDO'],
  MOVIMENTACOES: ['QTD', 'DELTA_FISICO', 'DELTA_RESERVADO', 'DELTA_VENDIDO', 'FISICO_APOS', 'RESERVADO_APOS', 'VENDIDO_APOS'],
  INVENTARIOS: ['ITENS_CONTADOS', 'ITENS_AJUSTADOS', 'AJUSTE_LIQUIDO'],
  INVENTARIO_ITENS: ['SALDO_ANTERIOR', 'QTD_CONTADA', 'AJUSTE', 'RESERVADO_NA_HORA'],
  SOLICITACOES: ['QTD_TOTAL'],
  SOLICITACAO_ITENS: ['QTD']
};

/** Chave primária de cada aba (usada nas atualizações). */
const CHAVES = {
  CONFIG: 'CHAVE', USUARIOS: 'ID_USUARIO', PROJETOS: 'ID_PROJETO', EDICOES: 'EDICAO', MATERIAIS: 'ID_MATERIAL',
  MOVIMENTACOES: 'ID_MOV', INVENTARIOS: 'ID_INVENTARIO', INVENTARIO_ITENS: 'ID_INV_ITEM',
  SOLICITACOES: 'ID_SOLICITACAO', SOLICITACAO_ITENS: 'ID_ITEM', HISTORICO: 'ID_HIST'
};

/* ---------- Catálogo ---------- */
const TIPO_KIT = 'Kit completo';
const TIPO_AVULSO = 'Matéria avulsa';
const FURADO = 'Furado';
const ENCADERNADO = 'Encadernado';
const MATERIAS = ['Língua Portuguesa', 'Matemática', 'Ciências', 'História', 'Geografia'];
const COD_MATERIA = { 'Língua Portuguesa': 'LP', 'Matemática': 'MAT', 'Ciências': 'CIE', 'História': 'HIS', 'Geografia': 'GEO' };

/**
 * Segmentos, faixas e regras de acabamento/tipo.
 * Educação Infantil: somente kit completo (composição tratada como item único).
 * Fundamental I e II: kit completo ou matéria avulsa, furado ou encadernado.
 * Kits e avulsos são estoques físicos separados (sem desmembramento de kit).
 */
const SEGMENTOS = [
  { nome: 'Educação Infantil', cod: 'EI', tipos: [TIPO_KIT], faixas: [
    ['Infantil 1', 'INF1', [FURADO]], ['Infantil 2', 'INF2', [FURADO]], ['Infantil 3', 'INF3', [FURADO]],
    ['Infantil 4', 'INF4', [FURADO, ENCADERNADO]], ['Infantil 5', 'INF5', [FURADO, ENCADERNADO]]] },
  { nome: 'Ensino Fundamental I', cod: 'EF1', tipos: [TIPO_KIT, TIPO_AVULSO], faixas: [
    ['1º ano', '1ANO', [FURADO, ENCADERNADO]], ['2º ano', '2ANO', [FURADO, ENCADERNADO]],
    ['3º ano', '3ANO', [FURADO, ENCADERNADO]], ['4º ano', '4ANO', [FURADO, ENCADERNADO]],
    ['5º ano', '5ANO', [FURADO, ENCADERNADO]]] },
  { nome: 'Ensino Fundamental II', cod: 'EF2', tipos: [TIPO_KIT, TIPO_AVULSO], faixas: [
    ['6º ano', '6ANO', [FURADO, ENCADERNADO]], ['7º ano', '7ANO', [FURADO, ENCADERNADO]],
    ['8º ano', '8ANO', [FURADO, ENCADERNADO]], ['9º ano', '9ANO', [FURADO, ENCADERNADO]]] }
];

/* ---------- Status ---------- */
const STATUS = {
  RESERVADO: 'Reservado – aguardando validação',
  PROCESSANDO: 'Em processamento',
  CONFIRMADA: 'Venda confirmada',
  CANCELADO: 'Cancelado',
  EXPIRADA: 'Reserva expirada'
};
const STATUS_ITEM = { RESERVADO: 'Reservado', VENDIDO: 'Vendido', LIBERADO: 'Liberado' };

/** Tipos de movimentação de estoque. */
const MOV = {
  ENTRADA: 'Entrada',
  AJUSTE: 'Ajuste de inventário',
  RESERVA: 'Reserva',
  LIBERACAO: 'Liberação de reserva',
  EXPIRACAO: 'Liberação de reserva vencida',
  VENDA: 'Confirmação de venda'
};

/** Valores iniciais da aba CONFIG (só são criados se ainda não existirem). */
const CONFIG_PADRAO = [
  ['PRAZO_RESERVA_DIAS', '', 'Dias que uma reserva aguardando validação fica segura. Em branco = sem vencimento automático.'],
  ['FORMULARIO_ABERTO', 'SIM', 'SIM para receber solicitações das famílias; NAO para pausar o formulário.'],
  ['MENSAGEM_FORMULARIO_FECHADO', 'O formulário está temporariamente fechado. Fale com a coordenação do seu projeto.', 'Texto exibido quando o formulário estiver pausado.'],
  ['MAX_ITENS_SOLICITACAO', '30', 'Número máximo de linhas de item em uma solicitação.']
];

const PROJETOS_PADRAO = [
  ['PRJ-CNV', 'Conectados na Verdade', 'Carol', 'SIM'],
  ['PRJ-CALI', 'Cali', 'Raquel', 'SIM']
];

const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
