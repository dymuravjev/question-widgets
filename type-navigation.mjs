import {catalog, byId} from './question-catalog.mjs';

const sectionIcons = ['eac9', 'e677', 'e9ab', 'eac9', 'e6c9', 'eaaf', 'e6cc'];

export function toolbarType(id) {
  const {name, section} = byId[id];
  const icon = id === 'number' ? 'eaaf' : sectionIcons[section];
  return `<button type="button" class="tb__btn toolbar-type" data-type-trigger="${id}" aria-label="Тип вопроса: ${name}" aria-haspopup="listbox" aria-expanded="false" title="${name}"><span class="tb__icon" aria-hidden="true">&#x${icon};</span><span class="tb__caption">${name}</span><span class="tb__arrow" aria-hidden="true"></span></button>`;
}

export function typePanel(id) {
  const options = catalog.map(type => {
    const active = type.id === id;
    return `<button type="button" role="radio" aria-checked="${active}" tabindex="${active ? 0 : -1}" class="system-option df-radio${active ? ' is-on' : ''}" data-panel-type="${type.id}"><span class="df-radio__box"></span><span class="df-radio__text">${type.name}</span></button>`;
  });
  return `<div class="df-group">Виджеты</div><div class="df-options question-type-list" role="radiogroup" aria-label="Виджеты">${options.join('')}</div>`;
}

let panelOffset = 0;
export function restoreTypePanel(root) {
  const list = root.querySelector('.question-type-list');
  if (!list || !list.clientHeight) return;
  list.scrollTop = panelOffset;
  const item = list.querySelector('[aria-checked="true"]');
  const box = list.getBoundingClientRect(), selected = item.getBoundingClientRect();
  if (selected.top < box.top) list.scrollTop += selected.top - box.top;
  if (selected.bottom > box.bottom) list.scrollTop += selected.bottom - box.bottom;
  panelOffset = list.scrollTop;
  list.addEventListener('scroll', () => { if (list.clientHeight) panelOffset = list.scrollTop; }, {passive: true});
}

export function installTypeNavigation(selectType) {
  const menu = document.createElement('div');
  menu.className = 'question-type-menu';
  menu.hidden = true;
  menu.innerHTML = '<input aria-label="Найти тип вопроса" type="search" placeholder="Найти"><div class="question-type-results" id="question-type-results" role="listbox" aria-label="Тип вопроса"></div>';
  document.body.append(menu);
  const search = menu.querySelector('input'), results = menu.lastElementChild;
  let trigger = null;
  const visibleFrame = () => document.querySelector('.demo-frame:not([hidden])');

  function close(restoreFocus = false) {
    if (!trigger) return;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-controls');
    menu.hidden = true;
    if (restoreFocus && trigger.isConnected) trigger.focus({preventScroll:true});
    trigger = null;
  }
  function position() {
    if (!trigger) return;
    if (!trigger.isConnected) { close(); return; }
    const box = trigger.getBoundingClientRect();
    const below = innerHeight - box.bottom - 12, above = box.top - 12;
    const up = below < 160 && above > below;
    menu.style.maxHeight = Math.min(440, Math.max(100, up ? above : below))+'px';
    menu.style.top = up ? 'auto' : box.bottom+4+'px';
    menu.style.bottom = up ? innerHeight-box.top+4+'px' : 'auto';
    menu.style.left = Math.max(8, Math.min(box.left, innerWidth-menu.offsetWidth-8))+'px';
  }
  function filter() {
    const term = search.value.trim().toLocaleLowerCase('ru');
    const matches = catalog.filter(t => t.name.toLocaleLowerCase('ru').includes(term));
    results.innerHTML = matches.map(t => `<button type="button" role="option" aria-selected="${t.id === trigger.dataset.typeTrigger}" data-menu-type="${t.id}">${t.name}</button>`).join('') || '<span class="question-type-empty">Ничего не найдено</span>';
    results.scrollTop = 0;
  }
  function open(button, keyboard = false) {
    close();
    trigger = button;
    trigger.setAttribute('aria-expanded','true');
    trigger.setAttribute('aria-controls',results.id);
    search.value = '';
    menu.hidden = false;
    filter();
    position();
    const selected = results.querySelector('[aria-selected="true"]');
    if (selected) results.scrollTop = Math.max(0, selected.offsetTop - results.offsetTop - results.clientHeight / 2);
    (keyboard ? selected || search : search).focus({preventScroll:true});
  }
  function choose(id, fromPanel) {
    const current = visibleFrame().querySelector('[data-panel-type][aria-checked="true"]');
    close();
    if (current?.dataset.panelType !== id) selectType(id);
    const target = visibleFrame().querySelector(fromPanel ? '[data-panel-type][aria-checked="true"]' : '[data-type-trigger]');
    target?.focus({preventScroll:true});
  }
  search.addEventListener('input', filter);
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-type-trigger],[data-menu-type],[data-panel-type]');
    if (!button) { if (!menu.contains(event.target)) close(); return; }
    event.preventDefault();
    event.stopPropagation();
    if (button.hasAttribute('data-type-trigger')) {
      if (button === trigger) close(true); else open(button);
    } else choose(button.dataset.menuType || button.dataset.panelType, button.hasAttribute('data-panel-type'));
  }, true);
  document.addEventListener('keydown', event => {
    const key = event.key, panel = event.target.closest('[data-panel-type]'), opener = event.target.closest('[data-type-trigger]');
    if (trigger && key === 'Escape') {event.preventDefault(); event.stopPropagation(); close(true); return;}
    if (trigger && event.target === search && key === 'Enter') {
      const first = results.querySelector('[data-menu-type]');
      if (first) {event.preventDefault(); choose(first.dataset.menuType, false);}
      return;
    }
    if (!['ArrowDown','ArrowUp','Home','End'].includes(key) || !(panel || opener || menu.contains(event.target))) return;
    event.preventDefault();
    event.stopPropagation();
    if (opener) {open(opener, true); return;}
    const rows = [...(panel ? panel.parentElement.children : results.querySelectorAll('button'))];
    if (!rows.length) return;
    const index = rows.indexOf(event.target);
    const next = key === 'Home' ? 0 : key === 'End' ? rows.length-1 :
      key === 'ArrowDown' ? (index+1)%rows.length : (index <= 0 ? rows.length-1 : index-1);
    if (panel) choose(rows[next].dataset.panelType, true); else rows[next].focus();
  }, true);
  document.addEventListener('focusin', e => { if (trigger && e.target!==trigger && !menu.contains(e.target)) close(); });
  window.addEventListener('resize', position);
  window.addEventListener('scroll', e => { if (trigger && !menu.contains(e.target)) position(); }, true);
  return close;
}
