/* Raccourcis DOM. */

export function byId(id) {
  return document.getElementById(id);
}

/* createElement('p', 'note', 'Bonjour') → <p class="note">Bonjour</p> */
export function createElement(tag, className = '', text = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== '') element.textContent = text;
  return element;
}

export function createButton(className, text, onClick) {
  const button = createElement('button', className, text);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

/* Appelle `action` au clavier (Entrée ou Espace), comme le ferait un vrai bouton. */
export function onActivateKey(element, action) {
  element.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    action();
  });
}

export function onEscape(action) {
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') action(); });
}

/* Remplace le texte par une suite de <span class="ch"> (un par lettre), pour animer chaque lettre. */
export function splitLetters(element, text = element.textContent) {
  const letters = Array.from(text, (letter) => {
    const span = createElement('span', 'ch', letter === ' ' ? '\u00a0' : letter);
    span.setAttribute('aria-hidden', 'true');
    return span;
  });
  element.replaceChildren(...letters);
  return letters;
}
