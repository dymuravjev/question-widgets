import {visibleTypes, byId} from './question-catalog.mjs';

const sectionIcons = ['eac9', 'e677', 'e9ab', 'eac9', 'e6c9', 'eaaf', 'e6cc'];

function typeIcon(id) {
  return id === 'number' ? 'eaaf' : sectionIcons[byId[id].section];
}

function menuIcon(id,multiple=false) {
  const part = (inner, style = '') => `<span aria-hidden="true" class="question-type-icon ${style}">${inner}</span>`;
  if (id === 'single' || id === 'multi') {
    return part('<i></i><b></b><i></i><b></b>', 'choice-icon choice-icon--' + (multiple?'multi':id));
  }
  if (id === 'number' || id === 'text') return part(id === 'number' ? '123' : 'АБ', 'type-sample');
  const code = id==='image-choice'&&multiple?'eac4':{essay:'ec12', file:'ec31', boolean:'eab0'}[id] || typeIcon(id);
  return part('&#x' + code + ';', 'type-glyph');
}

export function toolbarType(id,multiple=false) {
  const {name} = byId[id];
  const icon = id === 'number' || id === 'text'
    ? `<span class="tb__icon" aria-hidden="true">&#x${typeIcon(id)};</span>` : menuIcon(id,multiple);
  return `<button type="button" class="tb__btn toolbar-type" data-type-trigger="${id}"${multiple?' data-multiple="true"':''} aria-label="Тип вопроса: ${name}" aria-haspopup="listbox" aria-expanded="false" title="${name}">${icon}<span class="tb__caption">${name}</span><span class="tb__arrow" aria-hidden="true"></span></button>`;
}

export function typePanel(id) {
  const tabStop = visibleTypes.find(type => type.id === id) || visibleTypes[0];
  const options = visibleTypes.map(type => {
    const active = type.id === id;
    return `<button type="button" role="radio" aria-checked="${active}" tabindex="${type === tabStop ? 0 : -1}" class="system-option df-radio${active ? ' is-on' : ''}" data-panel-type="${type.id}"><span class="df-radio__box"></span><span class="df-radio__text">${type.name}</span></button>`;
  });
  return `<div class="df-group">Виджеты</div><div class="df-options question-type-list" role="radiogroup" aria-label="Виджеты">${options.join('')}</div>`;
}

let panelOffset = 0;
export function restoreTypePanel(root) {
  const list = root.querySelector('.question-type-list');
  if (!list || !list.clientHeight) return;
  list.scrollTop = panelOffset;
  const item = list.querySelector('[tabindex="0"]');
  const box = list.getBoundingClientRect(), selected = item.getBoundingClientRect();
  if (selected.top < box.top) list.scrollTop += selected.top - box.top;
  if (selected.bottom > box.bottom) list.scrollTop += selected.bottom - box.bottom;
  panelOffset = list.scrollTop;
  list.addEventListener('scroll', () => { if (list.clientHeight) panelOffset = list.scrollTop; }, {passive: true});
}

export function installTypeNavigation(selectType, openCatalog) {
  const menu = document.createElement('div');
  menu.className = 'toolbar-menu type-menu ui-menu';
  menu.id = 'question-type-menu';
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('aria-label', 'Тип вопроса');
  const results = document.createElement('div');
  results.className = 'ui-menu__list';
  menu.append(results);
  let trigger = null;
  const visibleFrame = () => document.querySelector('.demo-frame:not([hidden])');

  function close(restoreFocus = false) {
    if (!trigger) return;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-controls');
    menu.remove();
    if (restoreFocus && trigger.isConnected) trigger.focus({preventScroll:true});
    trigger = null;
  }
  function position() {
    if (!trigger) return;
    if (!trigger.isConnected) { close(); return; }
    const box = trigger.getBoundingClientRect();
    const below = innerHeight - box.bottom - 12, above = box.top - 12;
    const up = below < 160 && above > below;
    menu.style.position = 'fixed';
    menu.style.top = up ? 'auto' : box.bottom + 'px';
    menu.style.bottom = up ? innerHeight - box.top + 'px' : 'auto';
    menu.style.left = Math.max(8, Math.min(box.left, innerWidth - menu.offsetWidth - 8)) + 'px';
    const style = getComputedStyle(menu);
    const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    results.style.maxHeight = Math.max(0, (up ? above : below) - padding) + 'px';
  }
  function open(button, keyboard = false) {
    close();
    trigger = button;
    trigger.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-controls', menu.id);
    results.innerHTML = visibleTypes.map(({id, name}) => {
      const selected = id === button.dataset.typeTrigger;
      const icon = ['number','text'].includes(button.dataset.typeTrigger)
        ? `<span class="kit-icon" style="--kit-icon-size:16px" aria-hidden="true">&#x${typeIcon(id)};</span>`
        : menuIcon(id,selected&&button.dataset.multiple==='true');
      return `<button type="button" class="ui-menu__item type-menu-item${selected ? ' selected' : ''}" role="option" aria-selected="${selected}" data-menu-type="${id}">${icon}<span>${name}</span></button>`;
    }).join('') + '<button type="button" class="ui-menu__item" data-open-bank>Все типы вопросов</button>';
    document.body.append(menu);
    position();
    const selected = results.querySelector('[aria-selected="true"]') || results.firstElementChild;
    const delta = selected.getBoundingClientRect().bottom - results.getBoundingClientRect().bottom;
    results.scrollTop = Math.max(0, delta);
    (keyboard ? selected : button).focus({preventScroll:true});
  }
  function choose(id, fromPanel) {
    const current = visibleFrame().querySelector('[data-panel-type][aria-checked="true"]');
    close();
    if (current?.dataset.panelType !== id) selectType(id);
    const target = visibleFrame().querySelector(fromPanel ? '[data-panel-type][aria-checked="true"]' : '[data-type-trigger]');
    target?.focus({preventScroll:true});
  }
  document.addEventListener('click', event => {
    if (menu.contains(event.target) && event.target.closest('[data-open-bank]')) {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      openCatalog();
      return;
    }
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
