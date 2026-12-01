// Elementos da página e funções auxiliares de texto.
export const $ = (id) => document.getElementById(id);

export const log = $('log');
export const input = $('msg');
export const chips = $('chips');
export const statusEl = $('status');
export const banner = $('banner');

// Impede que texto vire HTML
export const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const horaAgora = () =>
  new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const moeda = (valor) =>
  Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
