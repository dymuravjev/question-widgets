import {orderedChoices} from './question-model.mjs';
import { freshRow, h } from './question-author.mjs';

let instance = 0;
const labels = { title: 'Вопрос', description: 'Описание' };

// read() returns the currently displayed { enabled, draft, type, selected, canPick }.
// The component edits the supplied draft. A demonstration answer is only changed by onPick.
export function mountInlineAuthor(root, { read, onEdit = () => {}, onPick }) {
  const radioGroup = 'inline-answer-' + ++instance;
  const pending = new WeakMap();
  const owners = new WeakMap();
  const events = new AbortController();
  const active = () => {
    const state = read();
    return state?.enabled && state.draft ? state : null;
  };
  const hasChoices = state => state && (state.type === 'single' || state.type === 'multi');

  function field(key) {
    const state = active();
    if (!state || !Object.hasOwn(labels, key)) return null;
    const value = state.draft[key] ?? '';
    const label = labels[key];
    return `<span class="ia-text ia-${key}"><span class="ia-mirror" aria-hidden="true">${h(value || label)} </span><textarea rows="1" class="ia-edit" data-ia-field="${key}" aria-label="${label}" placeholder="${label}">\n${h(value)}</textarea></span>`;
  }

  function pill(value, attribute, placeholder, label) {
    return `<span class="ia-pill"><span class="ia-mirror" aria-hidden="true">${h(value || placeholder)}</span><input type="text" class="ia-edit" ${attribute} aria-label="${h(label)}" placeholder="${h(placeholder)}" value="${h(value)}" autocomplete="off"></span>`;
  }

  function choiceRow(state, item) {
    const id = String(item.id);
    const selected = (state.selected ?? []).includes(item.id);
    const type = state.type === 'multi' ? 'checkbox' : 'radio';
    const picker = `<input class="ia-pick" type="${type}" name="${radioGroup}" data-ia-pick="${h(id)}" aria-label="${h(item.label || 'Вариант ответа')}"${selected ? ' checked' : ''}${state.canPick === false || !onPick ? ' disabled' : ''}>`;
    return `<div class="ia-row">${picker}${pill(item.label, `data-ia-item="${h(id)}"`, 'Вариант', 'Текст варианта')}</div>`;
  }

  function choices() {
    const state = active();
    if (!hasChoices(state)) return null;
    const d = state.draft.d;
    const items = orderedChoices(d, state.seed);
    const rows = items.map(item => choiceRow(state, item)).join('');
    const next = pill(pending.get(state.draft) || '', 'data-ia-new', 'Добавить вариант', 'Добавить вариант');
    return `<div class="ia-choices${d.presentation === 'карточки' ? ' ia-cards' : ''}" role="group"  aria-label="Варианты ответа">${rows}<div class="ia-row ia-new">${next}</div></div>`;
  }

  function arrangeChoices(state) {
    const list=root.querySelector?.('.ia-choices');
    if (!list) return;
    const rows=new Map([...list.querySelectorAll('[data-ia-item]')].map(input=>[input.dataset.iaItem,input.closest('.ia-row')]));
    let next=list.firstElementChild;
    for (const item of orderedChoices(state.draft.d,state.seed)) {
      const row=rows.get(String(item.id));
      if (!row) continue;
      if (row!==next) list.insertBefore(row,next);
      next=row.nextElementSibling;
    }
  }

  function sizeField(el) {
    const mirror = el.previousElementSibling;
    if (mirror?.classList.contains('ia-mirror')) {
      mirror.textContent = (el.value || el.placeholder) + (el.tagName === 'TEXTAREA' ? ' ' : '');
    }
  }

  function notify(state, change, el) {
    // Keep selection when the host synchronously redraws the preview during an edit.
    const focused = root.ownerDocument.activeElement === el;
    const start = el.selectionStart, end = el.selectionEnd, direction = el.selectionDirection;
    onEdit(change, state.draft);
    if (!focused || el.isConnected || active()?.draft !== state.draft) return;
    const replacement = [...root.querySelectorAll('.ia-edit')].find(other =>
      other.dataset.iaField === el.dataset.iaField &&
      other.dataset.iaItem === el.dataset.iaItem &&
      other.hasAttribute('data-ia-new') === el.hasAttribute('data-ia-new'));
    if (replacement) {
      replacement.focus({ preventScroll: true });
      replacement.setSelectionRange(start, end, direction);
    }
  }

  function add(el, state) {
    // A profile switch can replace the active draft before the old field blurs.
    if (owners.has(el) && owners.get(el) !== state.draft) return;
    const label = el.value.trim();
    el.value = '';
    pending.delete(state.draft);
    sizeField(el);
    if (!label) return;
    const item = freshRow(state.type, 'items', state.draft);
    item.label = label;
    state.draft.d.items.push(item);
    el.closest('.ia-row').insertAdjacentHTML('beforebegin', choiceRow(state, item));
    arrangeChoices(state);
    notify(state, { kind: 'add', id: item.id, value: label }, el);
  }

  function listen(type, fn) {
    root.addEventListener(type, fn, { signal: events.signal });
  }

  listen('focusin', event => {
    const state = active();
    if (state && event.target.hasAttribute?.('data-ia-new')) owners.set(event.target, state.draft);
  });

  listen('input', event => {
    const el = event.target;
    if (!el.matches?.('.ia-edit')) return;
    const state = active();
    if (!state) return;
    sizeField(el);
    if (el.hasAttribute('data-ia-new')) {
      pending.set(state.draft, el.value);
      return;
    }
    if (el.hasAttribute('data-ia-field')) {
      const key = el.dataset.iaField;
      if (!Object.hasOwn(labels, key)) return;
      state.draft[key] = el.value;
      notify(state, { kind: 'field', key, value: el.value }, el);
    } else if (hasChoices(state)) {
      const item = state.draft.d.items.find(row => String(row.id) === el.dataset.iaItem);
      if (!item) return;
      item.label = el.value;
      el.closest('.ia-row').querySelector('.ia-pick').setAttribute('aria-label', el.value || 'Вариант ответа');
      notify(state, { kind: 'item', id: item.id, value: el.value }, el);
    }
  });

  listen('keydown', event => {
    const el = event.target;
    if (!el.hasAttribute?.('data-ia-new') || event.isComposing || event.keyCode === 229) return;
    const state = active();
    if (!hasChoices(state)) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      el.value = '';
      pending.delete(state.draft);
      sizeField(el);
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      if (event.key === 'Enter') event.preventDefault();
      add(el, state);
    }
  });

  listen('focusout', event => {
    const el = event.target, state = active();
    if (!hasChoices(state)) return;
    if (el.hasAttribute?.('data-ia-new')) add(el, state);
    else if (el.hasAttribute?.('data-ia-item') && state.draft.d.sort) arrangeChoices(state);
  });

  listen('change', event => {
    const el = event.target;
    if (!el.hasAttribute?.('data-ia-pick')) return;
    const state = active();
    if (hasChoices(state) && state.canPick !== false && !el.disabled) {
      onPick?.(el.dataset.iaPick, el.checked);
    }
  });

  return { field, choices, destroy: () => events.abort() };
}
