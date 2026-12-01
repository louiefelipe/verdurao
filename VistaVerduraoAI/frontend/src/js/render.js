// Desenha mensagens, cartões e sugestões. Todo texto passa por escapeHtml.
import { escapeHtml, moeda, log, chips } from './dom.js';

// **negrito** -> <strong>, linha em branco -> novo parágrafo
function formatarTexto(texto) {
  return escapeHtml(texto)
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>')}</p>`)
    .join('');
}

function htmlProduto(p) {
  const esgotado = p.quantidade <= 0;
  const poucas = !esgotado && p.quantidade <= 15;
  const rotulo = esgotado ? 'Esgotado' : poucas ? 'Poucas unidades' : 'Disponível';
  return `
    <div class="prod">
      <strong>${escapeHtml(p.nome)}</strong>
      <div class="row"><span>Coleção ${escapeHtml(p.colecao)} · Tamanho ${escapeHtml(p.tamanho)}</span><span>${moeda(p.preco)}</span></div>
      <div class="row">
        <span class="tag ${esgotado || poucas ? 'low' : ''}">${rotulo}</span>
        <span>${p.quantidade} em estoque</span>
      </div>
      <div class="bar-s" aria-hidden="true"><span style="width:${Math.min(100, p.quantidade * 2)}%"></span></div>
    </div>`;
}

function htmlPrazos(bloco) {
  const linhas = bloco.itens
    .map((i) => `<tr class="${i.regiao === bloco.destaque ? 'hit' : ''}"><td>${escapeHtml(i.regiao)}</td><td>${escapeHtml(i.prazo)}</td></tr>`)
    .join('');
  return `<table class="tbl"><tbody>${linhas}</tbody></table>`;
}

function htmlBloco(bloco) {
  switch (bloco.tipo) {
    case 'texto':    return formatarTexto(bloco.texto);
    case 'produtos': return bloco.itens.map(htmlProduto).join('');
    case 'prazos':   return htmlPrazos(bloco);
    case 'politica': return `<p><strong>Política de troca:</strong> ${escapeHtml(bloco.texto)}</p>`;
    default:         return '';
  }
}

export function desenharMensagem(msg) {
  const el = document.createElement('div');
  el.className = 'm ' + (msg.role === 'user' ? 'u' : msg.kind || 'b');

  const conteudo = msg.role === 'user' ? formatarTexto(msg.text) : (msg.blocos ?? []).map(htmlBloco).join('');
  const avatar = msg.kind === 'h' ? '🎧' : '🤖';
  const protocolo = msg.ticket
    ? `<div class="meta">Protocolo ${escapeHtml(msg.ticket)}. Um atendente continua a conversa por aqui.</div>`
    : '';
  const fontes = msg.fontes?.length ? `<div class="src">Baseado em: ${escapeHtml(msg.fontes.join(', '))}</div>` : '';

  el.innerHTML = `
    <div class="av" aria-hidden="true">${avatar}</div>
    <div class="bub">
      ${conteudo}
      ${protocolo}
      ${fontes}
      <div class="meta">${escapeHtml(msg.t)}</div>
    </div>`;
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
}

export function mostrarDigitando() {
  const el = document.createElement('div');
  el.className = 'm';
  el.innerHTML = `
    <div class="av" aria-hidden="true">🤖</div>
    <div class="bub"><div class="typing" aria-label="Digitando"><i></i><i></i><i></i></div></div>`;
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

export function mostrarSugestoes(lista, aoClicar) {
  chips.innerHTML = '';
  (lista || []).forEach((texto) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'chip';
    botao.textContent = texto;
    botao.onclick = () => aoClicar(texto);
    chips.appendChild(botao);
  });
}
