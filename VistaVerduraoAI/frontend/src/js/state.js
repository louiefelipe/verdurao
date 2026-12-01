// Estado da conversa e persistência no navegador (localStorage).
import { CHAVE_STORAGE } from './config.js';

export function novoIdDeSessao() {
  return globalThis.crypto?.randomUUID?.() ?? `s-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const estado = {
  sessionId: novoIdDeSessao(),
  mensagens: [],
  emAtendimentoHumano: false,
  aguardandoResposta: false,
};

export function salvar() {
  try {
    localStorage.setItem(
      CHAVE_STORAGE,
      JSON.stringify({ sessionId: estado.sessionId, msgs: estado.mensagens, handoff: estado.emAtendimentoHumano })
    );
  } catch { /* storage indisponível: segue sem salvar */ }
}

// Devolve true se havia uma conversa salva
export function restaurar() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_STORAGE) || 'null');
    if (salvo?.msgs?.length) {
      estado.sessionId = salvo.sessionId || estado.sessionId;
      estado.mensagens = salvo.msgs;
      estado.emAtendimentoHumano = Boolean(salvo.handoff);
      return true;
    }
  } catch { /* dado corrompido: começa do zero */ }
  return false;
}
