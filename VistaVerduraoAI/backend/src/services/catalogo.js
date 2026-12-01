// Consultas ao banco usadas pelo assistente. Só leitura.
import { pool } from '../config/db.js';

export async function buscarProdutos({ termos = [], tamanho = null, limite = 6 } = {}) {
  const condicoes = [];
  const params = [];
  // Cada termo precisa aparecer no nome ou na coleção (a collation ignora acentos e maiúsculas)
  for (const termo of termos) {
    condicoes.push('(nome_produto LIKE ? OR colecao LIKE ?)');
    params.push(`%${termo}%`, `%${termo}%`);
  }
  if (tamanho) {
    condicoes.push('tamanho = ?');
    params.push(tamanho);
  }
  const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';

  const [linhas] = await pool.query(
    `SELECT nome_produto AS nome, colecao, tamanho, categoria, preco, quantidade
       FROM vw_estoque_atual
       ${where}
      ORDER BY colecao, nome_produto, tamanho
      LIMIT ?`,
    [...params, limite]
  );
  return linhas.map((p) => ({ ...p, preco: Number(p.preco) }));
}

export async function listarPrazos() {
  const [linhas] = await pool.query(
    'SELECT regiao_administrativa, prazo_texto FROM prazo_entrega'
  );
  return Object.fromEntries(linhas.map((l) => [l.regiao_administrativa, l.prazo_texto]));
}

export async function buscarPoliticas() {
  const [linhas] = await pool.query('SELECT chave, resumo, texto FROM politica');
  return Object.fromEntries(linhas.map((l) => [l.chave, { resumo: l.resumo, texto: l.texto }]));
}

export async function estoquePorColecao() {
  const [linhas] = await pool.query(
    `SELECT colecao, SUM(quantidade) AS quantidade
       FROM vw_estoque_atual
      GROUP BY colecao
      ORDER BY colecao`
  );
  return linhas.map((l) => ({ colecao: l.colecao, quantidade: Number(l.quantidade) }));
}
