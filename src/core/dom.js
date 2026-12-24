export const $  = sel => document.querySelector(sel);
export const $$ = sel => Array.from(document.querySelectorAll(sel));

/* Phones, either way up. The same test as the mobile blocks in style.css: a
   phone on its side is wider than most tablets but only 400 px tall. */
export const smallScreen = () => window.innerWidth <= 820 || window.innerHeight <= 500;

/* Words that stay together at the end of a line: a figure with its unit, and a dot with
   the word before it. */
export const glue = s => s.replace(/(\d) (?=°C|(psi|kt|ft|nm|NM|lb)\b)/g, '$1\u00a0').replace(/ \u00b7 /g, '\u00a0\u00b7 ');

/* Media queries, for places where there may not be any (the tests). */
export const media = q => typeof matchMedia === 'function' && matchMedia(q).matches;

export function el(tag, cls, props) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (props) Object.assign(n, props);
  return n;
}

/* Write text only when it is new. Writing the same words again still makes the
   browser lay the page out, and the frame loop would do that all day. */
export function put(node, text) {
  if (node._text === text) return;
  node._text = text;
  node.textContent = text;
}

/* The card at the end of a procedure, up or away. While it is up nothing behind
   it can be reached, or Tab would walk out of it into the levers. */
export function finishCard(up) {
  const card = $('#done');
  if (!card) return;
  card.classList.toggle('gone', !up);
  ['#top', '#viewport', '#tapdir', '#zoompad', '#databack', '#comms', '#kneecard', '#dock', '#strip', '#rail', '#stepbar']
    .forEach(s => { const n = $(s); if (n) n.inert = up; });
}

/* The messages lie over the foot of the checklist. When the step's card reaches
   down that far, the older ones make way for its buttons. */
export function clearCard() {
  const box = $('#toast'), acts = $('#nowacts');
  if (!box || !acts || smallScreen()) return;
  while (box.children.length > 1 && box.getBoundingClientRect().top < acts.getBoundingClientRect().bottom + 6) box.firstChild.remove();
}

/* A message goes to two places: it shows for a few seconds beside the
   checklist, and it stays in the list under the photo, where there is room for
   one, so a call from the crew can be read again. */
export function toast(msg, kind) {
  const box = $('#toast');
  if (!box) return;
  const line = () => {
    const d = el('div', 'tst ' + (kind || ''));
    const said = /^(Jester|WSO|Pilot|Ground|Deck|RIO)\s*:\s*(.+)$/i.exec(msg);
    if (said) {
      const who = el('b'); who.textContent = said[1];
      const what = el('span'); what.textContent = said[2];
      d.appendChild(who); d.appendChild(what);
    } else d.textContent = msg;
    return d;
  };

  const d = line();
  box.appendChild(d);
  setTimeout(() => {
    d.classList.add('going');
    setTimeout(() => d.remove(), 400);
  }, Math.max(3400, String(msg).length * 60));      // a long one takes longer to read
  while (box.children.length > 3) box.firstChild.remove();
  clearCard();

  const log = $('#log');
  if (!log) return;
  log.appendChild(line());
  while (log.children.length > 30) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}
