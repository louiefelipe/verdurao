// Única camada que conversa com o backend.
import { API_URL } from './config.js';

async function requisitar(caminho, opcoes) {
  const res = await fetch(`${API_URL}${caminho}`, opcoes);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export const enviarMensagem = (sessionId, message, humano) =>
  requisitar('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, message, humano }),
  });

export const buscarContexto = () => requisitar('/api/contexto');
export const buscarPrompt = () => requisitar('/api/prompt');
