// Painel lateral: dados que o assistente consulta (vindos do banco) e regras do prompt.
import { buscarContexto, buscarPrompt } from './api.js';
import { $, escapeHtml } from './dom.js';

async function carregarDados() {
  try {
    const dados = await buscarContexto();
    const estoque = dados.estoque.map((e) => `<div><dt>Coleção ${escapeHtml(e.colecao)}</dt><dd>${e.quantidade} un</dd></div>`);
    const entrega = Object.entries(dados.prazos).map(([r, p]) => `<div><dt>Entrega: ${escapeHtml(r)}</dt><dd>${escapeHtml(p)}</dd></div>`);
    const troca = dados.troca ? [`<div><dt>Troca</dt><dd>${escapeHtml(dados.troca)}</dd></div>`] : [];
    $('dl').innerHTML = [...estoque, ...entrega, ...troca].join('');
  } catch {
    $('dl').innerHTML = '<div><dt>Não foi possível carregar os dados do banco.</dt></div>';
  }
}

async function carregarPrompt() {
  try {
    const p = await buscarPrompt();
    $('prompt').textContent = p.texto;
    $('prompt-info').textContent =
      `Prompt P-03 v${p.versao} · Temperatura ${String(p.temperatura).replace('.', ',')} · Guardrail anti-alucinação ativo`;
  } catch {
    $('prompt-info').textContent = 'Prompt indisponível (servidor desconectado).';
  }
}

export function montarPainel() {
  carregarDados();
  carregarPrompt();
}
