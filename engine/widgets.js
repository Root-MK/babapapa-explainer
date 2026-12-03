// Interaktive byggeklodser: skyder, quiz og spor. De vises, mens deres trin er aktivt.

import { hel } from './vnode.js';
import { fmt } from './util.js';
import { ui } from './i18n.js';

let uid = 0;

export function buildWidget(doc, w, api) {
  uid += 1;
  const id = `w${uid}`;
  if (w.type === 'skyder') {
    const dec = w.decimaler || 0;
    const out = hel(doc, 'output', { for: `${id}-in`, class: 'vaerdi' });
    const show = (v) => {
      out.textContent = fmt(v, dec) + (w.enhed ? ` ${w.enhed}` : '');
    };
    const input = hel(doc, 'input', {
      id: `${id}-in`,
      type: 'range',
      min: w.min,
      max: w.max,
      step: w.trin || 1,
      value: api.get(w.var),
      oninput: (e) => {
        const v = parseFloat(e.target.value);
        api.set(w.var, v);
        show(v);
      },
    });
    show(api.get(w.var));
    return hel(doc, 'div', { class: 'widget skyder' }, [hel(doc, 'label', { for: `${id}-in`, text: w.etiket || w.var }), hel(doc, 'div', { class: 'raekke' }, [input, out])]);
  }
  if (w.type === 'quiz') {
    const forkl = hel(doc, 'p', { class: 'forklaring', 'aria-live': 'polite' });
    const buttons = [];
    const answer = (i) => {
      const right = i + 1 === w.rigtigt;
      api.set(w.id, i + 1);
      buttons.forEach((b, j) => {
        b.setAttribute('aria-pressed', j === i ? 'true' : 'false');
        b.classList.toggle('rigtig', j + 1 === w.rigtigt);
        b.classList.toggle('forkert', j === i && !right);
      });
      const T = ui(api.lang);
      forkl.innerHTML = `<strong>${right ? T.right : T.wrong}</strong> ${w.forklaring || ''}`;
      if (w.reaktion) api.react(w.reaktion.figur, right ? w.reaktion.rigtig || 'begejstret' : w.reaktion.forkert || 'sur');
    };
    w.svar.forEach((s, i) => buttons.push(hel(doc, 'button', { type: 'button', 'aria-pressed': 'false', text: s, onclick: () => answer(i) })));
    return hel(doc, 'fieldset', { class: 'widget quiz' }, [hel(doc, 'legend', { text: w.spoergsmaal }), hel(doc, 'div', { class: 'svar' }, buttons), forkl]);
  }
  const buttons = [];
  const pick = (i) => {
    api.set(w.var, w.valg[i].vaerdi);
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', j === i ? 'true' : 'false'));
  };
  w.valg.forEach((v, i) => buttons.push(hel(doc, 'button', { type: 'button', 'aria-pressed': api.get(w.var) === v.vaerdi ? 'true' : 'false', text: v.tekst, onclick: () => pick(i) })));
  return hel(doc, 'fieldset', { class: 'widget spor' }, [hel(doc, 'legend', { text: w.spoergsmaal }), hel(doc, 'div', { class: 'svar' }, buttons)]);
}
