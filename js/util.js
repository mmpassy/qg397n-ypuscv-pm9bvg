'use strict';
/* Outils génériques */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date());
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return iso(d); };
const hm2m = hm => { if (!hm) return null; const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
const m2hm = m => `${pad(Math.floor(((m % 1440) + 1440) % 1440 / 60))}:${pad(((m % 60) + 60) % 60)}`;
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const nowHM = () => m2hm(nowMin());
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_C = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const fmtDate = s => { const d = parseD(s); return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`; };
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000);
const relDay = s => {
  const n = daysBetween(today(), s);
  if (n === 0) return "aujourd'hui"; if (n === 1) return 'demain'; if (n === -1) return 'hier';
  if (n > 1 && n < 7) return `dans ${n} jours`; if (n < 0 && n > -7) return `il y a ${-n} jours`;
  return fmtDate(s);
};
const dayNum = s => { const d = parseD(s); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
const dayHash = (s, salt = 0) => { let h = 7 + salt; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const pick = (arr, s, salt) => arr[dayHash(s, salt) % arr.length];
/* rotation quotidienne sans répétition avant d'avoir tout vu (pas premier avec la longueur) */
const rotate = (arr, dateStr, step = 1) => { const n = arr.length; let k = step % n || 1; while (gcd(k, n) !== 1) k++; return arr[((dayNum(dateStr) * k) % n + n) % n]; };
function gcd(a, b) { return b ? gcd(b, a % b) : a; }
const weekStart = s => { const d = parseD(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
const isWeekend = s => [0, 6].includes(parseD(s).getDay());
const fmtDur = m => m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? pad(m % 60) : ''}` : `${m} min`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const plural = (n, s, p) => `${n} ${n > 1 ? (p || s + 's') : s}`;
