// Orquestra a resposta: regras + banco sempre; LLM opcional para o texto.
import Anthropic from '@anthropic-ai/sdk';
import { P03_SYSTEM_PROMPT, P03_TEMPERATURA } from '../prompts/p03.js';
import { analisarMensagem, MSG_FORA_CATALOGO } from './intencoes.js';

const FRASE_HUMANO = 'especialista humano';

const client = process.env.LLM_API_KEY
  ? new Anthropic({ apiKey: process.env.LLM_API_KEY })
  : null;

async function perguntarAoLLM(mensagem, contexto, historico) {
  const system = `${P03_SYSTEM_PROMPT}\n[ESTOQUE E POLITICAS]\n${JSON.stringify(contexto)}`;
  const resp = await client.messages.create({
    model: process.env.LLM_MODEL,
    max_tokens: 400,
    temperature: P03_TEMPERATURA,
    system,
    messages: [...historico, { role: 'user', content: mensagem }],
  });
  return resp.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
}

export async function responder(mensagem, historico = []) {
  const { resposta, contexto } = await analisarMensagem(mensagem);

  // Sem LLM, ou a regra já decidiu (transferir / não entendi): usa a resposta das regras
  if (!client || resposta.handoff || !resposta.fontes.length) return resposta;

  try {
    const textoLLM = await perguntarAoLLM(mensagem, contexto, historico);
    if (textoLLM.toLowerCase().includes(FRASE_HUMANO)) {
      return { kind: 'h', handoff: true, blocos: [{ tipo: 'texto', texto: MSG_FORA_CATALOGO }], fontes: [], chips: [] };
    }
    // O texto vem do modelo; cartões e tabelas continuam vindo do banco
    const cartoes = resposta.blocos.filter((b) => b.tipo !== 'texto');
    return { ...resposta, blocos: [{ tipo: 'texto', texto: textoLLM }, ...cartoes] };
  } catch (err) {
    console.error('LLM indisponível, usando regras:', err.message);
    return resposta;
  }
}
