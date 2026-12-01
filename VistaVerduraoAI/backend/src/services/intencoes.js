// Motor de regras: entende a pergunta e monta a resposta com dados do banco.
// Devolve { resposta, contexto }. A resposta é "estruturada" (blocos), o frontend desenha.
import { buscarProdutos, listarPrazos, buscarPoliticas } from './catalogo.js';

export const SUGESTOES_INICIAIS = [
  'Tem camisa Flona?',
  'Qual o prazo de entrega?',
  'Como funciona a troca?',
  'Falar com atendente',
];
export const MSG_FORA_CATALOGO =
  'Não encontrei essa informação no nosso catálogo no momento. Vou transferir seu atendimento para um especialista humano.';

const LIMITE_CARTOES = 6;

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const texto = (t) => ({ tipo: 'texto', texto: t });
const transferir = (t) => ({ kind: 'h', handoff: true, blocos: [texto(t)], fontes: [], chips: [] });

// Itens que a marca não vende: se aparecerem e não houver produto igual no banco, vai para humano
const PRODUTO_DESCONHECIDO =
  /\b(tenis|nike|adidas|sapatos?|sandalias?|relogios?|vestidos?|calcas?|jaquetas?|mochilas?|bones?)\b/;

// Cliente está perguntando se existe/quanto custa algum produto
const PERGUNTA_DE_PRODUTO =
  /\b(tem|temos|vende|vendem|quero|queria|preciso|comprar|procuro|estoque|disponivel|disponiveis|catalogo|preco|valor|custa)\b/;

// Palavras da pergunta que NÃO são nome de produto (evita falsos "não encontrei")
const IGNORAR = new Set([
  'voces', 'temos', 'vende', 'vendem', 'entrega', 'entregam', 'prazo', 'prazos', 'troca', 'trocar',
  'trocas', 'estoque', 'produto', 'produtos', 'disponivel', 'disponiveis', 'catalogo', 'colecao',
  'colecoes', 'quanto', 'custa', 'valor', 'preco', 'precos', 'sobre', 'quero', 'queria', 'gostaria',
  'preciso', 'algum', 'alguma', 'algumas', 'alguns', 'falar', 'atendente', 'humano', 'tamanho',
  'como', 'funciona', 'qual', 'quais', 'para', 'tenho', 'receber', 'chega', 'frete', 'politica',
  'politicas', 'regras', 'regra', 'devolucao', 'devolver', 'outros', 'outras', 'outro', 'outra',
  'todos', 'todas', 'tudo', 'itens', 'obrigado', 'obrigada', 'brigado', 'valeu', 'ainda', 'agora',
]);

// "camiseta" -> "camis": compara só o começo da palavra (camisa = camiseta)
function extrairTermos(m, prazos) {
  const palavrasDeRegiao = new Set(Object.keys(prazos).flatMap((r) => norm(r).match(/[a-z0-9]+/g) ?? []));
  const termos = (m.match(/[a-z0-9]+/g) ?? [])
    .filter((p) => p.length >= 5 && !IGNORAR.has(p) && !palavrasDeRegiao.has(p))
    .map((p) => p.slice(0, 5));
  return [...new Set(termos)];
}

export async function analisarMensagem(mensagem) {
  const m = norm(mensagem);

  // Cliente pediu uma pessoa
  if (/atendente|humano|pessoa de verdade|falar com alguem/.test(m)) {
    return { resposta: transferir('Claro! Vou conectar você a um atendente da equipe.'), contexto: null };
  }

  const [prazos, politicas] = await Promise.all([listarPrazos(), buscarPoliticas()]);
  const regiao = Object.keys(prazos).find((r) => m.includes(norm(r)));
  const termos = extrairTermos(m, prazos);
  const tamanho = m.match(/\b(?:tamanho|tam)\.?\s*(pp|p|m|g|gg|xg|eg)\b/)?.[1]?.toUpperCase() ?? null;

  const querEstoqueGenerico = /estoque|produto|colecao|catalogo|disponiv|preco|valor|quanto custa/.test(m);
  const querPrazo = Boolean(regiao) || /prazo|entrega|entregam|frete|chega|receber/.test(m);
  const querTroca = /troca|trocar|devol/.test(m);

  const produtos =
    termos.length || tamanho || querEstoqueGenerico
      ? await buscarProdutos({ termos, tamanho, limite: LIMITE_CARTOES })
      : [];

  // Guardrail anti-alucinação: perguntou de produto que não está no banco -> humano
  if (!produtos.length && (PRODUTO_DESCONHECIDO.test(m) || (termos.length && PERGUNTA_DE_PRODUTO.test(m)))) {
    return { resposta: transferir(MSG_FORA_CATALOGO), contexto: null };
  }

  const blocos = [];
  const fontes = [];
  let chips = [];

  if (produtos.length) {
    blocos.push(
      texto(produtos.length > 1 ? 'Estes são os itens disponíveis agora:' : 'Temos sim! Veja a disponibilidade:'),
      { tipo: 'produtos', itens: produtos }
    );
    fontes.push('estoque');
    chips.push('Qual o prazo de entrega?');
  }

  if (querPrazo) {
    blocos.push(
      texto(
        regiao
          ? `Para **${regiao}**, o prazo é de **${prazos[regiao]}**.`
          : 'Estes são os prazos de entrega por região. Me diga a sua e eu destaco para você:'
      ),
      { tipo: 'prazos', itens: Object.entries(prazos).map(([r, p]) => ({ regiao: r, prazo: p })), destaque: regiao ?? null }
    );
    fontes.push('prazos de entrega');
    if (!regiao) chips.push(...Object.keys(prazos));
  }

  if (querTroca && politicas.troca) {
    blocos.push({ tipo: 'politica', texto: politicas.troca.texto });
    fontes.push('política de troca');
  }

  const contexto = { produtos, prazos, politicas: { troca: politicas.troca?.texto ?? null } };

  // Nenhum assunto reconhecido
  if (!blocos.length) {
    let t = 'Não tenho certeza se entendi. Posso ajudar com estas coisas:';
    if (/obrigad|valeu|brigad/.test(m)) t = 'Por nada! Se precisar de mais alguma coisa, estou por aqui.';
    else if (/^(oi|ola|opa|e ai|bom dia|boa tarde|boa noite)/.test(m)) t = 'Olá! Como posso ajudar hoje?';
    return { resposta: { kind: 'b', handoff: false, blocos: [texto(t)], fontes: [], chips: SUGESTOES_INICIAIS }, contexto };
  }

  if (!chips.length || regiao) chips = ['Como funciona a troca?', 'Ver outros produtos', 'Falar com atendente'];
  const limpo = (t) => norm(t).replace(/[?!.]/g, '').trim();
  chips = [...new Set(chips)].filter((c) => limpo(c) !== limpo(mensagem)).slice(0, 4);

  return {
    resposta: { kind: 'b', handoff: false, blocos, fontes, chips },
    contexto,
  };
}
