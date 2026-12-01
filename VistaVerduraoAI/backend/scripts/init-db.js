// Cria o banco a partir de database/init.sql usando as credenciais do .env.
// Assim não é preciso ter o comando "mysql" no PATH do Windows.
import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const arquivoSql = path.resolve(aqui, '../../database/init.sql');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const resposta = await rl.question(
  `ATENÇÃO: isto APAGA e recria o banco "vistaVerdurao" em ${process.env.DB_HOST}.\nDigite "sim" para continuar: `
);
rl.close();

if (resposta.trim().toLowerCase() !== 'sim') {
  console.log('Cancelado. Nada foi alterado.');
  process.exit(0);
}

const conexao = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  multipleStatements: true,
});

try {
  await conexao.query(await fs.readFile(arquivoSql, 'utf8'));
  console.log('Banco "vistaVerdurao" criado com dados de teste.');
} catch (err) {
  console.error('Falha ao executar init.sql:', err.message);
  process.exitCode = 1;
} finally {
  await conexao.end();
}
