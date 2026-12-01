// Fluxo da conversa: enviar, nova conversa, atendimento humano.
import { enviarMensagem } from './api.js';
import { ATRASO_MINIMO_MS, MSG_SERVIDOR_FORA, SUGESTOES_INICIAIS } from './config.js';
import { banner, esperar, horaAgora, input, log, statusEl } from './dom.js';
import { desenharMensagem, mostrarDigitando, mostrarSugestoes } from './render.js';
import { estado, novoIdDeSessao, restaurar, salvar } from './state.js';

const boasVindas = () => ({
  role: 'bot',
  kind: 'b',
  blocos: [
    { tipo: 'texto', texto: 'Olá! Eu sou o assistente da **Vista Verdurão**.' },
    { tipo: 'texto', texto: 'Posso ajudar com estoque, prazo de entrega e trocas no Distrito Federal. É só perguntar ou tocar em uma sugestão.' },
  ],
  t: horaAgora(),
});

const sugerir = (lista) => mostrarSugestoes(lista, enviar);

function adicionar(msg) {
  estado.mensagens.push(msg);
  desenharMensagem(msg);
}

function definirAtendimentoHumano(ativo) {
  estado.emAtendimentoHumano = ativo;
  banner.classList.toggle('on', ativo);
  statusEl.className = 'pill' + (ativo ? ' hum' : '');
  statusEl.lastElementChild.textContent = ativo ? 'Atendimento humano' : 'Assistente ativo';
}

function redesenhar() {
  log.innerHTML = '';
  estado.mensagens.forEach(desenharMensagem);
  definirAtendimentoHumano(estado.emAtendimentoHumano);
}

export function iniciar() {
  if (!restaurar()) estado.mensagens = [boasVindas()];
  redesenhar();
  sugerir(estado.emAtendimentoHumano ? [] : SUGESTOES_INICIAIS);
}

export function novaConversa() {
  estado.sessionId = novoIdDeSessao();
  estado.mensagens = [boasVindas()];
  estado.emAtendimentoHumano = false;
  redesenhar();
  sugerir(SUGESTOES_INICIAIS);
  salvar();
  input.focus();
}

export function voltarAoAssistente() {
  definirAtendimentoHumano(false);
  adicionar({ role: 'bot', kind: 'b', blocos: [{ tipo: 'texto', texto: 'Voltei! Em que posso ajudar?' }], t: horaAgora() });
  sugerir(SUGESTOES_INICIAIS);
  salvar();
  input.focus();
}

export async function enviar(texto) {
  texto = texto.trim();
  if (!texto || estado.aguardandoResposta) return;

  adicionar({ role: 'user', text: texto, t: horaAgora() });
  sugerir([]);
  input.value = '';

  estado.aguardandoResposta = true;
  const digitando = mostrarDigitando();
  try {
    // Espera a API e, no mínimo, ATRASO_MINIMO_MS (respostas instantâneas ficariam "secas")
    const [r] = await Promise.all([
      enviarMensagem(estado.sessionId, texto, estado.emAtendimentoHumano),
      esperar(ATRASO_MINIMO_MS),
    ]);
    digitando.remove();
    adicionar({ role: 'bot', kind: r.kind, blocos: r.blocos, fontes: r.fontes, ticket: r.ticket, t: horaAgora() });
    if (r.handoff) definirAtendimentoHumano(true);
    sugerir(r.handoff ? [] : r.chips);
  } catch {
    digitando.remove();
    adicionar({ role: 'bot', kind: 'e', blocos: [{ tipo: 'texto', texto: MSG_SERVIDOR_FORA }], t: horaAgora() });
    definirAtendimentoHumano(true);
  } finally {
    estado.aguardandoResposta = false;
    salvar();
  }
}
