import 'dotenv/config'; // precisa ser o primeiro import
import express from 'express';
import cors from 'cors';
import { pool } from './config/db.js';
import chatRoutes from './routes/chat.routes.js';
import infoRoutes from './routes/info.routes.js';

const app = express();

const origens = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',').map((o) => o.trim());
app.use(cors({ origin: origens }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', banco: 'ok', llm: Boolean(process.env.LLM_API_KEY) });
  } catch (err) {
    console.error('Banco indisponível:', err.code, '-', err.message);
  }
});

app.use('/api', chatRoutes);
app.use('/api', infoRoutes);

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API rodando em http://localhost:${port}`));
