// Ponto de entrada: liga os módulos aos elementos da página.
import './styles/index.css';
import { $, input } from './js/dom.js';
import { enviar, iniciar, novaConversa, voltarAoAssistente } from './js/chat.js';
import { montarPainel } from './js/panel.js';
import { iniciarTema } from './js/theme.js';

$('form').onsubmit = (e) => { e.preventDefault(); enviar(input.value); };
$('clear').onclick = novaConversa;
$('back').onclick = voltarAoAssistente;
document.querySelectorAll('.t').forEach((b) => { b.onclick = () => enviar(b.dataset.q); });

iniciarTema();
montarPainel();
iniciar();
