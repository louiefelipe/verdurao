// Alternar tema claro/escuro.
import { $ } from './dom.js';

export function iniciarTema() {
  $('theme').onclick = () => {
    const raiz = document.documentElement;
    const escuroAgora =
      raiz.dataset.theme === 'dark' ||
      (raiz.dataset.theme === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches);
    raiz.dataset.theme = escuroAgora ? 'light' : 'dark';
  };
}
