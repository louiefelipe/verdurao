// Histórico das conversas e protocolos de atendimento humano.
import { pool } from '../config/db.js';

export async function buscarHistorico(sessionId) {
  const [linhas] = await pool.query(
    `SELECT papel AS role, conteudo AS content FROM (
       SELECT papel, conteudo, mensagem_id
         FROM mensagem_chat
        WHERE sessao_id = ?
        ORDER BY mensagem_id DESC
        LIMIT 6
     ) t ORDER BY mensagem_id`,
    [sessionId]
  );
  // A API de LLM exige que a conversa comece com uma mensagem do usuário
  while (linhas.length && linhas[0].role !== 'user') linhas.shift();
  return linhas;
}

export async function salvarMensagem(sessionId, papel, conteudo, transferido = false) {
  const [r] = await pool.query(
    `INSERT INTO mensagem_chat (sessao_id, papel, conteudo, transferido_humano)
     VALUES (?, ?, ?, ?)`,
    [sessionId, papel, conteudo, transferido]
  );
  return r.insertId;
}

// Protocolo único derivado do id da mensagem: VV-00042
export async function registrarProtocolo(mensagemId) {
  const protocolo = `VV-${String(mensagemId).padStart(5, '0')}`;
  await pool.query('UPDATE mensagem_chat SET protocolo = ? WHERE mensagem_id = ?', [protocolo, mensagemId]);
  return protocolo;
}

// Versão em texto simples de uma resposta, para gravar no histórico
export function resumirParaLog(resposta) {
  return resposta.blocos
    .map((b) => {
      if (b.tipo === 'texto' || b.tipo === 'politica') return b.texto;
      if (b.tipo === 'produtos') return b.itens.map((p) => `${p.nome} (${p.colecao}, ${p.tamanho}): ${p.quantidade} un`).join('; ');
      if (b.tipo === 'prazos') return b.itens.map((i) => `${i.regiao}: ${i.prazo}`).join('; ');
      return '';
    })
    .filter(Boolean)
    .join(' ');
}
