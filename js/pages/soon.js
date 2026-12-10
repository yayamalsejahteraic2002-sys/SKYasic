import { icon } from '../ui.js';
export const soon = (ikon, judul, isi) => `
  <div class="card soon"><div class="badge">${icon(ikon, 36)}</div><h2>${judul}</h2><p>${isi}</p></div>`;
