import { Router } from 'express';
import { responder } from '../services/agent.js';
import { buscarHistorico, salvarMensagem, registrarProtocolo, resumirParaLog } from '../services/chatLog.js';

const router = Router();

const MSG_ERRO_BANCO =
  'No momento, estou com dificuldades para acessar o sistema de estoque. Por favor, aguarde um instante enquanto conecto você a um de nossos atendentes.';
const MSG_FILA_HUMANA =
  'Sua conversa já está com a equipe humana. Em instantes um atendente responde por aqui.';

const protocoloAleatorio = () => `VV-${Math.floor(1000 + Math.random() * 9000)}`;

router.post('/chat', async (req, res) => {
  const { sessionId, message, humano = false } = req.body ?? {};
  const texto = typeof message === 'string' ? message.trim() : '';

  if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 64 || !texto || texto.length > 300) {
    return res.status(400).json({ error: 'Envie sessionId (até 64 caracteres) e message (até 300).' });
  }

  try {
    // Botão "Simular erro no banco de dados" (somente em desenvolvimento)
    if (texto === 'erro_sistema' && process.env.NODE_ENV !== 'production') {
      throw new Error('Erro simulado');
    }

    // Conversa já está na fila humana: só registra a mensagem para a equipe ler
    if (humano) {
      await salvarMensagem(sessionId, 'user', texto, true);
      return res.json({ kind: 'h', handoff: true, blocos: [{ tipo: 'texto', texto: MSG_FILA_HUMANA }], fontes: [], chips: [] });
    }

    const historico = await buscarHistorico(sessionId);
    const resposta = await responder(texto, historico);

    await salvarMensagem(sessionId, 'user', texto, false);
    const id = await salvarMensagem(sessionId, 'assistant', resumirParaLog(resposta), resposta.handoff);
    if (resposta.handoff) resposta.ticket = await registrarProtocolo(id);

    res.json(resposta);
  } catch (err) {
    console.error('Falha no atendimento:', err.message);
    res.json({
      kind: 'e',
      handoff: true,
      blocos: [{ tipo: 'texto', texto: MSG_ERRO_BANCO }],
      fontes: [],
      chips: [],
      ticket: protocoloAleatorio(),
    });
  }
});

export default router;
