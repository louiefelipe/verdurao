# Vista Verdurão · Agente de Atendimento

Assistente de atendimento para o e-commerce da **Vista Verdurão** (moda do Distrito Federal). Responde sobre **estoque, prazo de entrega e troca** usando dados do banco e transfere a conversa para um atendente humano quando não sabe a resposta.

Projeto do **Squad 36**, Residência Porto Digital IV · Bacharelado em Ciência da Computação · UCB (2026.2).

> **Status: MVP acadêmico.** Está implementado o agente de atendimento ao cliente. A integração com LLM é **opcional e não foi testada com chave de API real**. Sem ela, o sistema funciona normalmente com regras e banco de dados.

---

## Sumário

- [Contexto do projeto](#contexto-do-projeto)
- [O que o sistema faz](#o-que-o-sistema-faz)
- [Escopo: entregue e não entregue](#escopo-entregue-e-não-entregue)
- [Arquitetura](#arquitetura)
- [Como rodar](#como-rodar)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Integração com LLM (opcional, não testada)](#integração-com-llm-opcional-não-testada)
- [API](#api)
- [Repositório de prompts](#repositório-de-prompts)
- [Qualidade e limitações conhecidas](#qualidade-e-limitações-conhecidas)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Evoluções futuras](#evoluções-futuras)
- [Equipe](#equipe)

---

## Contexto do projeto

A Vista Verdurão carece de visibilidade sobre vendas, estoque e perfil dos clientes. Entrevistamos três perfis (produção e compras, marketing e atendimento) e planejamos quatro épicos de IA na Entrega Parcial.

**A empresa esteve ausente durante todo o desenvolvimento e não deu retorno.** Por isso o escopo foi adaptado ao que o squad conseguiu construir sem validação dos usuários reais, e os dados do banco são **fictícios, apenas para teste**.

## O que o sistema faz

- Responde se há um produto em estoque, com preço, tamanho e quantidade, em cartões.
- Informa o prazo de entrega por região administrativa do DF.
- Explica a política de troca.
- **Transfere para um atendente humano**, com protocolo `VV-xxxxx`, quando o produto não está no banco, quando o cliente pede uma pessoa ou quando o banco falha.
- Grava toda a conversa em `mensagem_chat`.

Princípio central: **números e dados vêm sempre do banco, nunca de um modelo de linguagem.** Cartões de produto e tabelas de prazo são montados por código.

## Escopo: entregue e não entregue

| Épico (Entrega Parcial) | Situação |
|---|---|
| 4. Agente de atendimento ao cliente | **Implementado** (regras + MySQL; LLM opcional e não testado) |
| 1. Upload e qualidade dos dados | Não implementado. As tabelas existem em `database/init.sql` |
| 2. Previsão de demanda e risco de ruptura | Não implementado. Prompt P-02 apenas documentado |
| 3. Relatórios e insights | Não implementado. Prompt P-01 apenas documentado |

A stack também difere do planejado: o MVP usa Express, MySQL e o SDK da Anthropic diretamente, em vez de Fastify, PostgreSQL e LangChain.

## Arquitetura

```
Navegador (HTML + CSS + JS, Vite)
        │  HTTP/JSON
        ▼
API Node.js + Express ──SQL──▶ MySQL (vistaVerdurao)
        │
        └─ (opcional) API de mensagens da Anthropic  ← não testada
```

Como o agente decide uma resposta:

1. **Regras + banco** (`backend/src/services/intencoes.js`): identifica o assunto (estoque, prazo, troca) e consulta o MySQL.
2. **Guardrail:** produto que não está no banco, ou pedido de uma pessoa, vira transferência para humano **sem chamar nenhum modelo**.
3. **LLM (opcional):** com `LLM_API_KEY` preenchida, o texto da resposta passa a ser escrito pelo modelo, seguindo o prompt P-03 e usando só os dados do banco.
4. **Falhas:** erro do LLM volta para a resposta por regras; erro do banco responde com aviso e transfere para humano.

## Como rodar

**Pré-requisitos:** Node.js 20+ (testado com Node 22) e MySQL 8 ou MariaDB 10.11 em execução.

```bash
# 1. Clonar e instalar tudo (raiz, backend e frontend)
git clone <URL-do-repositório>
cd verdurao
npm run install:all

# 2. Criar o arquivo de configuração
cp backend/.env.example backend/.env          # macOS / Linux / PowerShell
copy backend\.env.example backend\.env        # Windows (cmd)
#    Abra backend/.env e preencha DB_PASSWORD

# 3. Criar o banco de teste (APAGA e recria o "vistaVerdurao"; pede confirmação)
npm run db:init

# 4. Subir backend (porta 3000) e frontend (porta 5173)
npm run dev
```

Abra **http://localhost:5173**. Para conferir só a API: http://localhost:3000/api/health

## Variáveis de ambiente

### `backend/.env`

| Variável | Obrigatória | Exemplo | Para que serve |
|---|---|---|---|
| `DB_HOST` | sim | `localhost` | Servidor MySQL |
| `DB_PORT` | não | `3306` | Porta do MySQL |
| `DB_USER` | sim | `root` | Usuário do MySQL |
| `DB_PASSWORD` | sim | `sua_senha` | Senha do MySQL |
| `DB_NAME` | sim | `vistaVerdurao` | Nome do banco |
| `PORT` | não | `3000` | Porta da API |
| `FRONTEND_URL` | não | `http://localhost:5173` | Origens permitidas (CORS), separadas por vírgula |
| `LLM_API_KEY` | **não** | vazio | Chave da API da Anthropic. Vazio = só regras e banco |
| `LLM_MODEL` | só com chave | `claude-sonnet-5-5` | 

### `frontend/.env` (opcional)

| Variável | Padrão | Para que serve |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000` | Endereço da API |

> O `.gitignore` já ignora `.env` e `.env.*` (exceto `.env.example`). Nunca versione chaves ou senhas.

## Integração com LLM (opcional, não testada)

> **Aviso:** este caminho foi implementado, mas **não foi testado com uma chave de API real**. O caminho por regras e banco foi testado de ponta a ponta.

Para experimentar:

1. Gere uma chave de API no console da Anthropic.
2. Em `backend/.env`, preencha `LLM_API_KEY` e confira `LLM_MODEL`.
3. Reinicie o backend (`Ctrl+C` e `npm run dev`); o `.env` só é lido na partida.
4. Abra `http://localhost:3000/api/health` e confira `"llm": true`.

O modelo recebe o prompt P-03 e um JSON com produtos, prazos e política de troca do banco, com temperatura 0,2 e limite de 400 tokens de saída. Se a chamada falhar, o sistema usa a resposta por regras e registra o erro no terminal do backend (`LLM indisponível, usando regras`).

## API

| Rota | O que faz |
|---|---|
| `POST /api/chat` | Recebe `{ sessionId, message, humano }` e devolve a resposta em blocos |
| `GET /api/contexto` | Estoque por coleção, prazos e resumo da troca (painel lateral) |
| `GET /api/prompt` | Versão, temperatura e texto do prompt P-03 em execução |
| `GET /api/health` | Status da API, do banco e se o LLM está ativo |

Limites de entrada: `sessionId` até 64 caracteres, `message` até 300, corpo JSON até 10 KB.

Exemplo de resposta do chat:

```json
{
  "kind": "b",
  "handoff": false,
  "blocos": [
    { "tipo": "texto", "texto": "Temos sim! Veja a disponibilidade:" },
    { "tipo": "produtos", "itens": [{ "nome": "Camisa Algodão Orgânico", "colecao": "Flona", "tamanho": "M", "preco": 119.9, "quantidade": 45 }] }
  ],
  "fontes": ["estoque"],
  "chips": ["Qual o prazo de entrega?"]
}
```

`kind`: `b` = assistente, `h` = transferido para humano, `e` = erro. Em transferências, a resposta traz também `ticket` (protocolo `VV-xxxxx`).

## Repositório de prompts

A pasta [`prompts/`](prompts/) guarda cada prompt com versão, temperatura e texto, além do [`CHANGELOG.md`](prompts/CHANGELOG.md).

| Prompt | Versão | Status |
|---|---|---|
| P-01 Relatórios e insights | 1.3.0 | Planejado, sem código |
| P-02 Explicabilidade da previsão | 1.1.0 | Planejado, sem código |
| P-03 Atendimento ao cliente | 2.1.0 | No código (`backend/src/prompts/p03.js`), uso opcional com LLM |

Ao alterar um prompt, no mesmo commit: suba a versão, edite o arquivo em `prompts/`, atualize `P03_VERSAO` em `p03.js` e o changelog. Use mensagens como `prompt(P-03): o que mudou e por quê`. `git log -- prompts/` mostra o histórico.

## Qualidade e limitações conhecidas

O motor de regras foi avaliado com 35 perguntas, com o banco simulado a partir dos dados de teste: 32 respostas corretas. A divergência real encontrada foi o plural "coleções" não reconhecido; as outras duas são transferências para humano, o comportamento seguro.

Limitações:

- A integração com LLM **não foi testada com chave real**.
- "Quais coleções vocês têm?" não é reconhecida: falta `colecoes` no regex `querEstoqueGenerico` em `intencoes.js`.
- Uma região fora da tabela de prazos (ex.: Ceilândia) mostra a tabela das regiões cadastradas sem avisar que ela não consta.
- Em erro de banco, o protocolo exibido ao cliente é aleatório e não fica gravado.
- A fila humana só **registra** as mensagens; não há tela para a equipe responder.
- Cada linha da tabela `produto` é um tamanho; uma pergunta mostra até 6 cartões.

### Problemas comuns

- **`health` com erro de banco:** senha errada em `backend/.env` ou MySQL parado.
- **`health` com `"llm": false`:** `LLM_API_KEY` vazia ou backend não reiniciado após editar o `.env`.
- **Painel diz "Não foi possível carregar":** backend desligado ou porta diferente (o frontend deve rodar na 5173).

### Usando dados reais

Troque `DB_*` em `backend/.env`. O agente lê a view `vw_estoque_atual` e as tabelas `prazo_entrega` e `politica`. **Não rode `npm run db:init` em um banco real**, pois ele apaga o banco: aplique manualmente só as partes novas do `init.sql` (`prazo_entrega`, `politica`, `mensagem_chat` e a view).

## Estrutura do projeto

```
verdurao/
├── package.json            Atalhos: install:all, db:init, dev, build
├── database/init.sql       Cria banco, tabelas, view e dados de teste
├── prompts/                Repositório de prompts versionado
├── backend/                API (Node.js, Express, mysql2, @anthropic-ai/sdk)
│   ├── .env.example
│   ├── scripts/init-db.js
│   └── src/
│       ├── server.js
│       ├── config/db.js
│       ├── routes/         chat.routes.js, info.routes.js
│       ├── services/       intencoes.js, agent.js, catalogo.js, chatLog.js
│       └── prompts/p03.js
├── frontend/               Interface (HTML, CSS e JS puro, empacotada com Vite)
└── docs/prototipos/        Protótipos HTML originais
```

## Evoluções futuras

- Testar e validar a integração com LLM usando uma chave real.
- Tela para a equipe responder a fila de atendimento humano.
- Validar o agente com a Vista Verdurão, quando houver retorno da empresa.

## Equipe

**Squad 36** · Residência Porto Digital IV · UCB
