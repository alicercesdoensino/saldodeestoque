# Estoque Alicerces · Ponta de estoque para famílias educadoras

Este sistema controla o estoque e as solicitações de compra dos materiais de ponta de estoque da Alicerces do Ensino. Os materiais vão para famílias educadoras dos projetos parceiros **Conectados na Verdade** (coordenação: Carol) e **Cali** (coordenação: Raquel).

A arquitetura é a mesma do CRM Alicerces:

| Parte | Onde fica | O que faz |
|---|---|---|
| **Planilha Google** | Google Sheets | Banco de dados: uma aba por tabela, com IDs únicos |
| **Apps Script** (`apps-script/`) | Vinculado à planilha | API: regras de estoque, reservas, login e histórico |
| **Telas** (`docs/`) | GitHub Pages | Área da equipe (`index.html`) e formulário público das famílias (`pedido.html`) |

A identidade visual (cores, tipografia, sidebar, cards, pills e diálogos) vem do CRM v1.36.

---

## O que o sistema faz

- **Inventário em grade.** Cada faixa ou ano vira uma linha. As colunas são Kit completo e as 5 matérias, cada uma com furado e encadernado. Você digita o que contou e o sistema registra só a diferença como *ajuste de inventário*, sem somar o estoque de novo. Campos em branco não mexem no saldo.
- **Kits e avulsos separados.** São estoques físicos independentes, sem desmembramento, e nunca aparecem somados no mesmo total.
- **Regras de acabamento.** Infantil 1 a 3 só existe furado. Infantil 4 e 5 e o Fundamental têm furado e encadernado. A Educação Infantil é vendida só como kit.
- **Novas edições** são cadastradas pela tela de Configurações, e o sistema cria todas as combinações válidas.
- **Formulário público.** Mostra só o que tem saldo e marca o resto como esgotado. Também:
  - impede pedir mais do que o disponível;
  - aplica máscaras de CPF, telefone, CEP e data;
  - busca o endereço pelo CEP;
  - tem a opção "sem número".
- **Edição mais antiga primeiro.** Exemplo: um pedido de 3 unidades, com 2 em 2023 e 1 em 2024, reserva 2 de 2023 e 1 de 2024. A família vê esse resumo antes de enviar. Se o estoque mudar nesse meio-tempo, o sistema pede uma nova confirmação.
- **Reserva na hora do envio.** Fluxo: reserva → *em processamento* → **venda confirmada**, que converte a reserva em baixa uma única vez. Se a solicitação for cancelada, os itens são liberados.
- **Proteções contra duplicidade:**
  - um bloqueio (LockService) impede que duas famílias reservem a mesma última unidade;
  - um código de envio impede solicitação duplicada por clique repetido ou internet instável.
- **Prazo de reserva configurável.** Em branco, a reserva não vence. Reservas vencidas são liberadas automaticamente a cada hora, com registro no histórico.
- **Painel** com filtros por edição, segmento, faixa, tipo, matéria, acabamento, projeto e período. Mostra:
  - físico, reservado, disponível e vendido, separando kits e avulsos;
  - solicitações pendentes;
  - materiais esgotados;
  - vendas por projeto;
  - saldo por edição, com destaque para a que sai primeiro.
- **Exportação em planilha (.csv)** das solicitações, com uma linha por item e todos os dados do comprador, além do estoque e das movimentações.
- **Histórico completo de movimentações:** entrada, ajuste de inventário, reserva, liberação, liberação por vencimento e confirmação de venda. Cada registro tem data, responsável e origem (`SOL-…` ou `INV-…`).
- **Conferência de saldos.** Recalcula tudo a partir do histórico e das reservas abertas e aponta qualquer diferença.
- **Privacidade.** Dados pessoais só aparecem para quem tem login. O formulário e a API pública nunca devolvem dados de outras famílias.

O formulário **não** processa pagamento e **não** gera a venda no sistema principal. A equipe usa os dados (botão "Copiar dados" ou a exportação) para lançar a venda lá e depois confirma aqui.

---

## Instalação (uma vez, cerca de 20 minutos)

### 1. Planilha e Apps Script

1. Crie uma planilha nova no Google Sheets, por exemplo **Estoque Alicerces**. Se quiser um ambiente de testes, crie outra com "teste" no nome: o sistema mostra o selo "Ambiente de teste".
2. Na planilha, abra **Extensões → Apps Script**.
3. Para cada arquivo da pasta `apps-script/`, crie um arquivo com o mesmo nome no editor (botão **+ → Script**) e cole o conteúdo. Apague o `Código.gs` inicial.
4. Em **Configurações do projeto** (engrenagem), marque **"Mostrar arquivo de manifesto appsscript.json"** e substitua o conteúdo dele pelo do arquivo `apps-script/appsscript.json`.
5. Volte ao editor, escolha a função **`setup`** e clique em **Executar**. Autorize o acesso quando o Google pedir.
6. Ao final, aparece a mensagem com o **e-mail e a senha provisória do primeiro gestor**. Anote: ela não aparece de novo. O `setup` faz o seguinte:
   - cria as abas;
   - cadastra os dois projetos;
   - cria a edição 2023 com 115 combinações;
   - cria o acionador que libera reservas vencidas de hora em hora.

> Pode rodar o `setup` de novo quando quiser, por exemplo depois de uma atualização. Ele só cria o que falta e nunca apaga dados.

### 2. Publicar a API

1. No Apps Script, vá em **Implantar → Nova implantação → Tipo: App da Web**.
2. Preencha **Executar como: Eu** e **Quem pode acessar: Qualquer pessoa**.
3. Clique em **Implantar** e copie o link que termina em **`/exec`**.

### 3. Publicar as telas no GitHub

1. Crie um repositório novo no GitHub, por exemplo `estoque-alicerces`, e envie todos os arquivos deste projeto.
2. Abra `docs/config.js` e cole o link `/exec` em `window.ESTOQUE_API_URL = '…';`.
3. No repositório, vá em **Settings → Pages → Build and deployment**, escolha **Branch: main** e a pasta **/docs**, e clique em **Save**.
4. Em um ou dois minutos, as telas ficam no ar:
   - **Equipe:** `https://SEU-USUARIO.github.io/estoque-alicerces/`
   - **Famílias:** `https://SEU-USUARIO.github.io/estoque-alicerces/pedido.html`

> O GitHub Pages em repositório **privado** exige plano pago. Em repositório público, o código fica visível, mas nenhum dado fica: os dados só existem na planilha, e a API exige login para tudo que não é o formulário.

### 4. Primeiro acesso e equipe

1. Entre na área da equipe com o e-mail e a senha provisória, e crie a sua senha.
2. Em **Configurações**, faça o seguinte:
   - crie os usuários com perfil *Operacional* (inventário, entradas e solicitações) ou *Gestor* (tudo, inclusive configurações);
   - defina o **prazo das reservas**, se quiser;
   - copie o **link do formulário** e envie para a Carol e a Raquel.
3. Em **Inventário**, lance a contagem física de cada edição.

---

## Atualizações

- **Mudou algum `.gs`?** Cole a nova versão no editor e vá em **Implantar → Gerenciar implantações → editar (lápis) → Versão: Nova versão → Implantar**. O link `/exec` continua o mesmo.
- **Mudou alguma tela?** Basta enviar ao GitHub (commit). O Pages atualiza sozinho.
- **Quer usar o clasp?** Copie `.clasp.json.example` para `.clasp.json`, preencha o `scriptId` (em Configurações do projeto) e rode `clasp push`.

---

## Abas da planilha

| Aba | Conteúdo |
|---|---|
| `CONFIG` | Prazo das reservas, formulário aberto/pausado, mensagem, limite de itens |
| `USUARIOS` | Equipe e perfis. As senhas **não** ficam na planilha: ficam em hash nas propriedades do script |
| `PROJETOS` | Conectados na Verdade (Carol) e Cali (Raquel). Inclua ou renomeie projetos aqui |
| `EDICOES` | Edições e se estão ativas no formulário |
| `MATERIAIS` | Uma linha por edição × segmento × faixa × tipo × matéria × acabamento, com `FISICO`, `RESERVADO` e `VENDIDO` |
| `MOVIMENTACOES` | Histórico de todas as variações de saldo |
| `INVENTARIOS` / `INVENTARIO_ITENS` | Cada contagem, com saldo anterior, contado e ajuste |
| `SOLICITACOES` / `SOLICITACAO_ITENS` | Pedidos das famílias, com dados pessoais (aba protegida contra edição acidental) e itens por edição reservada |
| `HISTORICO` | Ações da equipe (status, configurações, usuários) |

**Definição dos saldos:**

- `FISICO` é o que existe na editora, inclusive o que está reservado.
- `DISPONÍVEL` é `FISICO − RESERVADO`, ou seja, o que o formulário oferece.
- `VENDIDO` acumula as vendas confirmadas, que já saíram do físico.

**Não edite saldos direto na planilha.** Use o Inventário ou a Entrada, para que tudo fique no histórico. O menu **Estoque Alicerces → Conferir saldos** mostra se algo foi alterado à mão.

---

## Testes

```bash
node teste/testes.js            # 56 testes das regras de estoque, com o Apps Script simulado
node teste/servidor-local.js    # abre http://localhost:8080/index.html?api=/api  (ana@alicerces.com.br / teste1234)
python3 teste/e2e.py            # teste de ponta a ponta das duas telas (requer o servidor acima e Playwright)
```
