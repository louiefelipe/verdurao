// Constantes do frontend.
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
export const CHAVE_STORAGE = 'vv-chat-v2';
export const ATRASO_MINIMO_MS = 600; // tempo mínimo do "digitando..." para parecer natural

export const SUGESTOES_INICIAIS = [
  'Tem camisa Flona?',
  'Qual o prazo de entrega?',
  'Como funciona a troca?',
  'Falar com atendente',
];

export const MSG_SERVIDOR_FORA =
  'Não consegui falar com o servidor agora. Vou conectar você a um atendente da equipe.';
