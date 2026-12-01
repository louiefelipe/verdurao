import { defineConfig } from 'vite';

export default defineConfig({
  // Porta fixa: o backend só aceita chamadas vindas dela (veja FRONTEND_URL no backend/.env)
  server: { port: 5173, strictPort: true },
});
