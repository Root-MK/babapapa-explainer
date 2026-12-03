// Effekter, der virker på alle figurer og elementer uanset rig: effekt: pulser, eller
// effekt: {type: hop, styrke: 1, fart: 1}. Lægges som en ekstra transform om figuren, så
// også ting uden led (chip, pære, hjerte) kan udtrykke noget.

import { r2 } from './util.js';

export const EFFECTS = ['ingen', 'hop', 'ryst', 'pulser', 'drej', 'vip', 'blink'];
export const NO_EFFECT = { type: 'ingen', styrke: 0, fart: 1 };

// Gør en effekt-værdi fra historien ensartet. Giver [effekt, fejlkode eller null]. Koderne
// ('form', 'ukendt', 'tal') bliver til beskeder i story.js.
export function normEffect(v) {
  if (v === null || v === 'ingen') return [NO_EFFECT, null];
  const o = typeof v === 'string' ? { type: v } : v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  if (!o) return [NO_EFFECT, 'form'];
  const e = { type: o.type === undefined ? 'pulser' : o.type, styrke: o.styrke === undefined ? 1 : o.styrke, fart: o.fart === undefined ? 1 : o.fart };
  if (!EFFECTS.includes(e.type)) return [e, 'ukendt'];
  if (typeof e.styrke !== 'number' || typeof e.fart !== 'number') return [e, 'tal'];
  return [e, null];
}

// [ekstra transform, faktor på alpha] til tiden t. cy er figurens midte (negativ, i verdensenheder),
// så pulser og drej sker om midten og ikke om fødderne.
export function effect(e, t, cy = 0) {
  if (!e || e.type === 'ingen' || !e.styrke) return ['', 1];
  const k = e.styrke;
  const w = t * e.fart;
  const about = (tf) => `translate(0,${r2(cy)}) ${tf} translate(0,${r2(-cy)}) `;
  if (e.type === 'hop') return [`translate(0,${r2(-Math.abs(Math.sin(w * Math.PI * 1.5)) * 26 * k)}) `, 1];
  if (e.type === 'ryst') return [`translate(${r2(Math.sin(w * 47) * 5 * k)},${r2(Math.cos(w * 39) * 2 * k)}) `, 1];
  if (e.type === 'pulser') return [about(`scale(${r2(1 + 0.08 * k * Math.sin(w * Math.PI * 2))})`), 1];
  if (e.type === 'drej') return [about(`rotate(${r2((w * 120 * k) % 360)})`), 1];
  if (e.type === 'vip') return [`rotate(${r2(Math.sin(w * Math.PI * 2) * 8 * k)}) `, 1];
  return ['', r2(1 - Math.min(1, k) * 0.7 * (0.5 + 0.5 * Math.sin(w * Math.PI * 4)))];
}
