// Login. Mode asli: Google Identity Services. Mode contoh: pilih peran contoh.
import { CONFIG } from './config.js';

const KEY = 'skyasic.token';
let memori = null;

export function getToken() {
  if (memori) return memori;
  try { memori = sessionStorage.getItem(KEY); } catch (e) { /* diabaikan */ }
  return memori;
}
export function setToken(t) {
  memori = t;
  try { t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY); } catch (e) { /* diabaikan */ }
}

function exp(token) {
  try { return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000; } catch (e) { return 0; }
}
export function tokenMasihBerlaku() {
  const t = getToken();
  if (!t) return false;
  if (t.startsWith('demo:')) return true;
  return exp(t) > Date.now() + 30000;
}

let gsiSiap = null;
function muatGsi() {
  gsiSiap ||= new Promise((ok, gagal) => {
    if (window.google && window.google.accounts) return ok();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = ok;
    s.onerror = () => gagal(new Error('Tidak bisa memuat login Google. Cek internet.'));
    document.head.appendChild(s);
  });
  return gsiSiap;
}

// Pasang tombol Google di elemen. onToken dipanggil dengan ID token.
export async function pasangTombolGoogle(el, onToken, lebar = 320) {
  await muatGsi();
  window.google.accounts.id.initialize({
    client_id: CONFIG.CLIENT_ID,
    callback: (r) => onToken(r.credential),
    auto_select: false,
    use_fedcm_for_prompt: true,
  });
  window.google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'id', width: lebar });
}

export function keluar() {
  setToken(null);
  try { if (window.google && window.google.accounts) window.google.accounts.id.disableAutoSelect(); } catch (e) { /* diabaikan */ }
}
