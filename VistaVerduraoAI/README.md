# Vista Verdurão · Agente de Atendimento

Assistente de atendimento para o e-commerce da Vista Verdurão (moda do DF).
Responde sobre **estoque, prazo de entrega e troca** com dados do banco e
transfere para um atendente humano quando não sabe a resposta.

```
Navegador (frontend)  ──HTTP/JSON──▶  API Node/Express (backend)  ──SQL──▶  MySQL
 HTML + CSS + JS (Vite)               regras + LLM opcional                 vistaVerdurao
```

## Estrutura

```
verdurao-master/
├── package.json            Atalhos: install:all, db:init, dev, build
├── database/
│   └── init.sql            Cria o banco, tabelas, view e dados de teste
├── backend/                API (Node + Express + mysql2)
│   ├── .env.example        Modelo das variáveis (copie para .env)
│   ├── scripts/init-db.js  Roda o init.sql sem precisar do comando "mysql"
│   └── src/
│       ├── server.js       Liga a API
│       ├── config/db.js    Conexão com o MySQL
│       ├── routes/         chat.routes.js (POST /chat) e info.routes.js (painel)
│       ├── services/
│       │   ├── intencoes.js  Entende a pergunta e monta a resposta (regras + banco)
│       │   ├── agent.js      Junta as regras com o LLM (opcional)
│       │   ├── catalogo.js   Consultas SQL (produtos, prazos, políticas)
│       │   └── chatLog.js    Histórico das conversas e protocolos
│       └── prompts/p03.js  Prompt P-03 do agente
├── frontend/               Interface (HTML + CSS + JS puro, empacotada pelo Vite)
│   ├── index.html
│   └── src/
│       ├── main.js         Ponto de entrada
│       ├── styles/         O seu CSS, dividido por seção (tokens, header, chat, cards...)
│       └── js/             api, config, dom, state, render, chat, panel, theme
└── docs/prototipos/        Os dois HTML originais, preservados para consulta
```

## Como rodar (Windows, macOS ou Linux)

Precisa de **Node.js 20+** e **MySQL 8** em execução. Na raiz do projeto:

```bash
# 1. Instalar tudo (raiz, backend e frontend)
npm run install:all

# 2. Criar o arquivo de configuração e colocar a SENHA DO SEU MYSQL em DB_PASSWORD
copy backend\.env.example backend\.env        # Windows (cmd)
cp backend/.env.example backend/.env          # macOS / Linux / PowerShell

# 3. Criar o banco (pede confirmação, pois APAGA e recria o vistaVerdurao)
npm run db:init

# 4. Subir backend (porta 3000) e frontend (porta 5173) juntos
npm run dev
```

Abra **http://localhost:5173**. Para conferir só a API: http://localhost:3000/api/health

## Rotas da API

| Rota | O que faz |
|---|---|
| `POST /api/chat` | Recebe `{ sessionId, message, humano }` e devolve a resposta em blocos |
| `GET /api/contexto` | Estoque por coleção, prazos e resumo da troca (painel lateral) |
| `GET /api/prompt` | Versão, temperatura e texto do prompt P-03 |
| `GET /api/health` | Status da API, do banco e se o LLM está ativo |

Resposta do chat:

```json
{
  "kind": "b",                  // b = assistente, h = transferido p/ humano, e = erro
  "handoff": false,
  "blocos": [                   // o frontend desenha cada bloco
    { "tipo": "texto", "texto": "Temos sim! Veja a disponibilidade:" },
    { "tipo": "produtos", "itens": [{ "nome": "...", "colecao": "...", "tamanho": "M", "preco": 119.9, "quantidade": 45 }] },
    { "tipo": "prazos", "itens": [{ "regiao": "...", "prazo": "..." }], "destaque": "Águas Claras" },
    { "tipo": "politica", "texto": "..." }
  ],
  "fontes": ["estoque"],
  "chips": ["Qual o prazo de entrega?"],
  "ticket": "VV-00042"          // só quando há transferência
}
```

## Como o agente decide

1. **Regras + banco** (`intencoes.js`): identifica o assunto (estoque, prazo, troca), busca no MySQL e monta os cartões.
2. **Guardrail**: pediu produto que não está no banco, ou pediu uma pessoa → transfere para humano e gera protocolo `VV-xxxxx`.
3. **LLM (opcional)**: com `LLM_API_KEY` no `.env`, o texto da resposta passa a ser escrito pelo modelo
   (seguindo o prompt P-03, só com os dados do banco). Cartões e tabelas continuam vindo do banco.
   Sem chave, tudo funciona só com as regras.
4. Falhas no banco ou na API respondem com a mensagem de erro e transferem para humano.

Toda conversa é gravada em `mensagem_chat` (com o protocolo, quando há transferência).

## Usando os dados reais

Troque `DB_*` no `backend/.env`. O agente lê a view `vw_estoque_atual` e as tabelas `prazo_entrega`
e `politica` (estão no `init.sql`). **Não rode `npm run db:init` no banco real**: ele apaga o banco.
Aplique manualmente só as partes novas do `init.sql` (tabelas `prazo_entrega`, `politica`,
`mensagem_chat` e a view).

## Problemas comuns

- **`health` com erro de banco**: senha errada em `backend/.env` ou MySQL parado.
- **Painel diz "Não foi possível carregar"**: backend desligado ou porta diferente. O frontend deve rodar na 5173.
- **Mudou o `.env`**: pare (`Ctrl+C`) e rode `npm run dev` de novo.

## Limitações conhecidas

- O caminho com LLM não foi testado com uma chave real; o das regras foi testado de ponta a ponta.
- O vocabulário de "palavras que não são produto" (`IGNORAR` em `intencoes.js`) é uma lista simples:
  uma palavra desconhecida junto de "tem/vende/quanto custa" leva a transferência para humano (falha segura).
- Cada linha da tabela `produto` é um tamanho; uma pergunta mostra até 6 cartões.
- A fila humana só **registra** as mensagens; ainda não há tela para a equipe responder.
- Testado com Node 22 e MariaDB 10.11 (compatível com MySQL 8).
