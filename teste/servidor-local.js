/* Servidor de teste: publica a pasta docs/ e responde à API com o backend simulado.
   Uso: node teste/servidor-local.js  →  http://localhost:8080/index.html?api=/api */
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const { criarAmbiente } = require('./mock-gas');

const dir = path.join(__dirname, '..', 'apps-script');
const codigo = fs.readdirSync(dir).filter(f => f.endsWith('.gs')).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
const ctx = criarAmbiente();
vm.createContext(ctx);
vm.runInContext(codigo + `
  globalThis.__exec = c => executar_(c);
  const __r = setup();
  globalThis.__senha = __r.match(/senha provisória: (\\S+)/)[1];
  garantirEdicao_('2024', '');
`, ctx);

// dados de demonstração: gestor com senha fixa e algum estoque
const exec = c => ctx.__exec(c);
const tok = exec({ acao: 'login', dados: { email: 'ana@alicerces.com.br', senha: ctx.__senha } }).resultado.token;
exec({ acao: 'alterarSenha', dados: { senhaAtual: ctx.__senha, novaSenha: 'teste1234' }, token: tok });
const itens = [];
const add = (id, q) => itens.push({ idMaterial: id, qtd: q });
['INF1', 'INF2', 'INF3'].forEach((f, i) => add(`2023-EI-${f}-KIT-COMPLETO-FUR`, 4 + i));
add('2023-EI-INF4-KIT-COMPLETO-ENC', 3); add('2023-EI-INF5-KIT-COMPLETO-FUR', 2);
['1ANO', '2ANO', '3ANO', '6ANO', '8ANO'].forEach((a, i) => { add(`2023-EF${i > 2 ? 2 : 1}-${a}-KIT-COMPLETO-FUR`, 3 + i); add(`2023-EF${i > 2 ? 2 : 1}-${a}-KIT-COMPLETO-ENC`, i); });
['LP', 'MAT', 'CIE', 'HIS', 'GEO'].forEach((m, i) => { add(`2023-EF1-3ANO-AV-${m}-FUR`, 2 + i); add(`2023-EF2-7ANO-AV-${m}-ENC`, 1 + (i % 2)); });
exec({ acao: 'registrarInventario', dados: { dataContagem: '2026-10-20', responsavel: 'Natália', obs: 'Contagem inicial 2023', itens }, token: tok });
exec({ acao: 'registrarInventario', dados: { dataContagem: '2026-10-20', responsavel: 'Natália', itens: [
  { idMaterial: '2024-EF1-3ANO-AV-LP-FUR', qtd: 5 }, { idMaterial: '2024-EF1-1ANO-KIT-COMPLETO-FUR', qtd: 6 }, { idMaterial: '2024-EI-INF2-KIT-COMPLETO-FUR', qtd: 2 }] }, token: tok });
const comprador = { nome: 'Joana Pereira Lima', cpf: '529.982.247-25', rg: '9.876.543-2', nascimento: '1988-03-02', cep: '80010-000', logradouro: 'Rua XV de Novembro', numero: '500', complemento: 'ap 12', bairro: 'Centro', municipio: 'Curitiba', uf: 'PR', telefone: '(41) 98888-7777', email: 'joana@exemplo.com' };
exec({ acao: 'enviarSolicitacao', dados: { idEnvio: 'demo-envio-000001', comprador, projeto: 'PRJ-CNV', itens: [{ chave: 'EF1-3ANO-AV-LP-FUR', qtd: 3 }, { chave: 'EF1-1ANO-KIT-COMPLETO-FUR', qtd: 1 }] } });
const s2 = exec({ acao: 'enviarSolicitacao', dados: { idEnvio: 'demo-envio-000002', comprador: Object.assign({}, comprador, { nome: 'Carlos Souza', email: 'carlos@exemplo.com' }), projeto: 'PRJ-CALI', itens: [{ chave: 'EI-INF2-KIT-COMPLETO-FUR', qtd: 2 }] } }).resultado.numero;
exec({ acao: 'atualizarStatus', dados: { id: s2, status: 'Venda confirmada' }, token: tok });

const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
http.createServer((req, res) => {
  if (req.method === 'POST' && req.url.startsWith('/api')) {
    let corpo = '';
    req.on('data', c => { corpo += c; });
    req.on('end', () => {
      let r;
      try { r = exec(JSON.parse(corpo)); } catch (e) { r = { ok: false, erro: e.message }; }
      setTimeout(() => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(r)); }, 120);
    });
    return;
  }
  const arq = path.join(__dirname, '..', 'docs', decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  fs.readFile(arq, (err, buf) => {
    if (err) { res.writeHead(404); res.end('não encontrado'); return; }
    res.writeHead(200, { 'Content-Type': tipos[path.extname(arq)] || 'application/octet-stream' }); res.end(buf);
  });
}).listen(8080, () => console.log('Servidor de teste em http://localhost:8080/index.html?api=/api (ana@alicerces.com.br / teste1234)'));
