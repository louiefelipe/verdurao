// Dados exibidos no painel lateral do frontend.
import { Router } from 'express';
import { estoquePorColecao, listarPrazos, buscarPoliticas } from '../services/catalogo.js';
import { P03_SYSTEM_PROMPT, P03_VERSAO, P03_TEMPERATURA } from '../prompts/p03.js';

const router = Router();

router.get('/contexto', async (_req, res) => {
  try {
    const [estoque, prazos, politicas] = await Promise.all([estoquePorColecao(), listarPrazos(), buscarPoliticas()]);
    res.json({ estoque, prazos, troca: politicas.troca?.resumo ?? null });
  } catch (err) {
    console.error('Erro ao consultar o banco:', err.message);
    res.status(500).json({ error: 'banco_indisponivel' });
  }
});

router.get('/prompt', (_req, res) => {
  res.json({ versao: P03_VERSAO, temperatura: P03_TEMPERATURA, texto: P03_SYSTEM_PROMPT });
});

export default router;
