import {ICON_GROUPS, getOutcomeIcon, searchOutcomeIcons} from './outcome-icons.mjs';
import {optionalChipLayout, OUTCOME_COLORS} from './logic.mjs';

export const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export const closeButton=(attr,label,extra='')=>`<button type="button" class="close-button ${extra.includes('close-button--external')?'':'close-button--link-button'} ${extra}" ${attr} aria-label="${esc(label)}" title="${esc(label)}"></button>`;

export const resetButton=(attr,label)=>`<button type="button" class="pe__x remove-prop" ${attr} title="${esc(label)}" aria-label="${esc(label)}"><span class="reset-glyph" aria-hidden="true">&#xe66c;</span></button>`;

export const glyph=(code,cls='')=>`<span class="${cls}" aria-hidden="true">&#x${code};</span>`;

export const row=(label,content,attrs='')=>`<div class="pe__row" ${attrs}><span class="pe__label">${esc(label)}</span><div class="pe__row-body pg-cell">${content}</div></div>`;

export const rows=(...r)=>`<div class="pe__rows pg-rows">${r.join('')}</div>`;

export const heading=(label,button='')=>`<div class="pe__title group-heading"><span>${esc(label)}</span>${button}</div>`;

export const cloud=(body,cls='')=>`<div class="pe__card${cls?' '+cls:''}">${body}</div>`;

export const criterionDivider='<span class="score-divider" aria-hidden="true">·</span>';

export function pgInput(key,opts={}){
  const val=opts.value??'', attr=opts.attr||`data-setting="${esc(key)}"`, aria=esc(opts.label||key);
  const clear=opts.clear?resetButton(opts.clear,opts.clearLabel||'Удалить'):'';
  const expand=opts.expand?`<button type="button" class="btn btn--ghost btn--style-label btn--icon btn--size-m formula-expand" data-expand-formula="${esc(opts.expand)}" aria-label="Развернуть редактор ${aria}" title="Развернуть редактор"><span class="kit-icon" style="--kit-icon-size:18px" aria-hidden="true">&#xe95f;</span></button>`:'';
  const control=opts.multiline?`<textarea class="input__control" rows="${opts.minRows||1}" data-min-rows="${opts.minRows||1}" ${opts.maxRows?`data-max-rows="${opts.maxRows}"`:''} ${attr} aria-label="${aria}" placeholder="${esc(opts.placeholder??(opts.top?' ':''))}" ${opts.hint?`title="${esc(opts.hint)}"`:''}>${esc(val)}</textarea>`:`<input class="input__control" type="text" ${attr} value="${esc(val)}" aria-label="${aria}" placeholder="${esc(opts.placeholder??(opts.top?' ':''))}" ${opts.inputmode?`inputmode="${esc(opts.inputmode)}"`:''} autocomplete="off">`;
  const jumpLabel=opts.top?esc(opts.topLabel||opts.label||key):'';
  const labelMarkup=opts.top?`<span class="pg-jump-sizer" aria-hidden="true">${jumpLabel}</span><span class="input__label pg-jump-label" aria-hidden="true"><span class="pg-jump-label-text">${jumpLabel}</span></span>`:'';
  const jumpContent=opts.top?`<div class="pg-jump-content">${control}${labelMarkup}</div>`:control;
  const editor=`<div class="input input--size-m ${opts.multiline?'input--textarea':''} ${opts.top?'pg-jump-right':''}"${opts.width?` style="--pg-control-width:${opts.width}px"`:''}><div class="input__body"><div class="input__field pg-editor">${jumpContent}${opts.unitHtml??''}${opts.suffixHtml??(opts.suffix?`<span class="suffix" title="${esc(opts.suffix)}">${esc(opts.suffix)}</span>`:'')}${expand}</div></div></div>`;
  return clear?`<div class="pg-removable">${editor}${clear}</div>`:editor;
}

export function pgChoice(key, options, aria, config={}){
 const {selected, open=false, points=key==='difficulty', idPrefix='choice-'}=config;
 const label=config.triggerLabel??options.find(([value])=>value===selected)?.[1]??options[0]?.[1]??'';
 const menuId=esc(idPrefix+key);
 const items=options.map(([value, name, score])=>{
  const selectedItem=value===selected;
  const accessibleScore=score==null?'':`aria-label="${esc(name+', '+score+' '+(score===1?'балл':score<5?'балла':'баллов'))}"`;
  return `<button type="button" class="combobox__item option ${selectedItem?'is-selected selected':''}" role="option" aria-selected="${selectedItem}" data-set="${esc(key)}" data-value="${esc(value)}" ${accessibleScore}><span class="combobox-option-text">${esc(name)}</span>${points?'<span class="difficulty-menu-points">'+esc(score??'')+'</span>':''}</button>`;
 }).join('');
 const menu=open?`<div class="combobox__menu choice-menu mode-menu ${points?'difficulty-menu':''}" id="${menuId}" role="listbox" aria-label="${esc(aria)}">${items}</div>`:'';
 const caption=config.triggerIcon?glyph(config.triggerIcon,'btn__icon'):`<span class="btn__caption">${esc(label)}</span>`;
 return `<div class="pg-select-wrap mode-select outcome-select"><button type="button" class="btn btn--link btn--style-link btn--size-m mode-link${config.triggerIcon?' btn--icon order-trigger'+(config.active?' is-active':''):''}" ${config.triggerIcon?`title="${esc(aria)}"`: ''} data-choice="${esc(key)}" aria-haspopup="listbox" aria-expanded="${open}" aria-label="${esc(aria)}: ${esc(label)}" ${open?'aria-controls="'+menuId+'"':''}>${caption}</button>${menu}</div>`;
}

export function panelHeader(title,{reset,save,cancel,dirty=true}){
 return `<div class="pg-header pe__head"><h2 class="pe__name pe__name--static">${esc(title)}</h2><div class="pe__cmds"><button type="button" class="btn btn--link btn--style-label btn--icon btn--size-m pe__reset" ${reset} title="Сбросить несохранённые изменения" aria-label="Сбросить несохранённые изменения" ${dirty?'':'disabled'}>${glyph('e62c','btn__icon')}</button><button type="button" class="btn btn--filled btn--style-success btn--icon btn--size-m pe__done" ${save} title="Сохранить" aria-label="Сохранить настройки">${glyph('e75e','btn__icon')}</button>${closeButton(cancel,'Закрыть настройки','pe__close')}</div></div>`;
}

export function criterionSummary(indicatorHtml,name,percent,attrs='',percentId='',note=null){
 const hasNote=Boolean(note?.text?.trim());
 const references=[percentId,hasNote&&note.id].filter(Boolean).join(' ');
 const description=references?` aria-describedby="${esc(references)}"`:'';
 const id=percentId?` id="${esc(percentId)}"`:'';
 const comment=hasNote?`<span class="criterion-comment" id="${esc(note.id)}">${esc(note.text)}</span>`:'';
 return `<button type="button" class="criterion-head criterion-summary" ${attrs} aria-expanded="false"${description}>${indicatorHtml}<span class="criterion-pair"><span class="criterion-name">${esc(name)}</span>${criterionDivider}<span class="criterion-value"${id}>${esc(percent)}%</span></span>${comment}</button>`;
}

// Measure the real inline text baseline; font sizes and line heights differ between trigger and list.
export function textBaseline(el){
 const marker=document.createElement('span');
 marker.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline;pointer-events:none';
 el.append(marker);const y=marker.getBoundingClientRect().top;marker.remove();return y;
}
// Menus overlap the trigger, aligning the first item (or the attachment heading) baseline.
export function positionMenus(scroll){
 if(!scroll)return;
 const viewport=scroll.getBoundingClientRect(), vw=document.documentElement.clientWidth, vh=document.documentElement.clientHeight;
 for(const menu of scroll.querySelectorAll('.choice-menu,.attachment-menu')){
  const trigger=menu.parentElement.querySelector(':scope > button');if(!trigger)continue;
  const r=trigger.getBoundingClientRect(), attach=menu.classList.contains('attachment-menu'), combo=menu.classList.contains('combobox__menu');
  const inView=r.bottom>viewport.top&&r.top<viewport.bottom;
  menu.style.visibility=inView?'visible':'hidden';
  if(!inView)continue;
  menu.style.maxHeight=Math.max(44,vh-16)+'px';
  if(menu.classList.contains('outcome-icon-picker')){const width=menu.offsetWidth,height=menu.offsetHeight;menu.style.left=Math.max(8,Math.min(r.left-8,vw-width-8))+'px';menu.style.top=Math.max(8,Math.min(r.top-8,vh-height-8))+'px';continue;}
  if(menu.classList.contains('unit-menu')){const width=menu.offsetWidth,height=menu.offsetHeight,overhang=menu.querySelector('.unit-menu-close').offsetWidth/2;menu.style.left=Math.max(8,Math.min(r.right-width+10,vw-width-overhang-8))+'px';menu.style.top=Math.max(8,Math.min(r.top-10,vh-height-8))+'px';continue;}
  if(trigger.classList.contains('order-trigger')){
   const gap=4,below=vh-r.bottom-gap-8,above=r.top-gap-8;
   const down=menu.offsetHeight<=below||below>=above;
   menu.style.maxHeight=Math.max(24,down?below:above)+'px';
   menu.style.top=(down?r.bottom+gap:r.top-gap-menu.offsetHeight)+'px';
   menu.style.left=Math.max(8,Math.min(r.left,vw-menu.offsetWidth-8))+'px';
   continue;
  }
  if(combo&&!menu.classList.contains('difficulty-menu'))menu.style.minWidth=Math.min(vw-16,r.width+16)+'px';
  const triggerText=trigger.querySelector('.btn__caption,.combobox__value');
  const itemText=menu.querySelector(attach?'.attachment-menu-heading > span:last-child':'.ui-menu__choice-text,.combobox-option-text');
  const menuRect=menu.getBoundingClientRect(), first=menu.querySelector('[role="option"]');
  // Keep first text baseline stable even when the menu is internally scrolled.
  const scrollOffset=menu.scrollTop;
  let x=r.left-8,y=r.top-8;
  if(triggerText&&itemText){
   x=triggerText.getBoundingClientRect().left-(itemText.getBoundingClientRect().left-menuRect.left);
   y=textBaseline(triggerText)-(textBaseline(itemText)-menuRect.top+scrollOffset);
  }else if(first){
   const f=first.getBoundingClientRect();
   y=(r.top+r.bottom)/2-((f.top+f.bottom)/2-menuRect.top+scrollOffset);
  }
  const width=menu.offsetWidth,top=Math.max(8,Math.min(y,vh-44));
  menu.style.left=Math.max(8,Math.min(x,vw-width-8))+'px';
  menu.style.top=top+'px';
  menu.style.maxHeight=Math.max(44,vh-top-8)+'px';
 }
}

export function layoutChips(foot){
 if(!foot)return;
 const chips=Array.from(foot.querySelectorAll('[data-footer-option]')), more=foot.querySelector('[data-action="toggle-options"], [data-b="opt-menu"]');
 if(!more)return;
 const style=getComputedStyle(foot), width=foot.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight), gap=parseFloat(style.columnGap)||8;
 if(width<=0)return;
 // Measure the actual kit caption buttons, then use the same ordered wrapping as flexbox.
 chips.forEach(el=>{el.hidden=false;el.classList.remove('chips--icon');el.querySelector('.chips__caption').hidden=false;});more.hidden=true;
 const widths=chips.map(el=>el.getBoundingClientRect().width);
 const layout=optionalChipLayout(widths,width,gap);
 if(layout.mode!=='labels'){
  chips.forEach((el,i)=>{el.classList.add('chips--icon');el.querySelector('.chips__caption').hidden=true;el.hidden=i>=layout.visible;});
  more.hidden=layout.mode!=='overflow';
 }
 return layout;
}

function outcomeDot(color,hex){
 const style=/^#[0-9a-f]{6}$/i.test(hex)?` style="--dot-color:${hex}"`:'';
 return `<span class="outcome-dot outcome-color-${OUTCOME_COLORS.includes(color)?color:'gray'}"${style} aria-hidden="true"></span>`;
}
export function indicatorMarkup(item){
 const spec=getOutcomeIcon(item?.icon??('circle:'+item?.color));
 if(spec?.kind==='circle')return outcomeDot(spec.legacyColor,item?.dotColor);
 return spec?collectionIcon(spec):outcomeDot(item?.color,item?.dotColor);
}
function collectionIcon(spec){
 if(spec.kind==='circle')return outcomeDot(spec.legacyColor);
 if(spec.kind==='glyph')return `<span class="result-icon icon-glyph" style="--result-color:${spec.color};font-family:${spec.font||'cbuc-icons'}" aria-hidden="true">&#x${spec.code};</span>`;
 return `<span class="result-icon icon-${spec.kind}" style="--result-color:${spec.color}" aria-hidden="true"><span>${spec.number??(spec.kind==='medal'?'★':'')}</span></span>`;
}

export function iconPickerResults(index,selected,{query='',category='featured'}={}){
 const term=query.trim(),groups=term?searchOutcomeIcons(term):category==='featured'?ICON_GROUPS.slice(0,3):ICON_GROUPS.filter(g=>g.id===category);
 return groups.map(g=>`<section class="icon-picker-group"><h3>${esc(g.name)}</h3><div class="icon-picker-grid">${g.items.map(item=>`<button type="button" class="icon-picker-option option ${item.id===selected?'selected':''}" data-outcome-icon="${index}" data-value="${esc(item.id)}" title="${esc(item.name)}" aria-label="${esc(item.name)}" role="option" aria-selected="${item.id===selected}">${collectionIcon(item)}</button>`).join('')}</div></section>`).join('')||'<div class="empty-editor">Ничего не найдено</div>';
}

export function refreshOutcomeIcon(menu,{query='',category='featured'}={}){
 if(!menu)return;
 const results=menu.querySelector('.icon-picker-results'), index=Number(menu.dataset.index), selected=menu.dataset.selected;
 results.innerHTML=iconPickerResults(index,selected,{query,category});results.scrollTop=0;
 menu.querySelectorAll('[data-icon-category]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.iconCategory===(category==='featured'?'status':category))));

}

export function pgOutcomeIcon(item,i,{id='outcome-color-'+i,open=false,query='',category='featured',closeAttrs='data-action="close-icon-picker"'}={}){
 const selected=item.icon??'circle:'+item.color,selectedSpec=getOutcomeIcon(selected);
 const tabs=[['status','Статусы','<span class="kit-icon" style="--kit-icon-size:18px" aria-hidden="true">&#xe75e;</span>' ],['number','Цифры','123'],['award','Награды','☆'],['all','Все иконки','<span class="kit-icon" style="--kit-icon-size:18px">&#xe721;</span>']];
 return `<div class="pg-select-wrap outcome-color-wrap"><button type="button" class="outcome-color-trigger" data-choice="${esc(id)}" aria-label="Индикатор результата ${i+1}: ${esc(selectedSpec?.name||'Выбрать иконку')}" aria-expanded="${open}" aria-haspopup="dialog" ${open?'aria-controls="choice-'+esc(id)+'"':''}>${indicatorMarkup(item)}</button>${open?`<div id="choice-${esc(id)}" class="ui-menu choice-menu outcome-icon-picker" role="dialog" aria-label="Выбор иконки" data-index="${i}" data-selected="${esc(selected)}"><div class="icon-picker-search"><input data-icon-search placeholder="Найти" aria-label="Поиск иконок" type="search" value="${esc(query)}">${closeButton(closeAttrs,'Закрыть выбор иконки')}</div><div class="icon-picker-body"><div class="icon-picker-results" role="listbox" aria-label="Коллекция иконок">${iconPickerResults(i,selected,{query,category})}</div><div class="icon-picker-tabs" role="group" aria-label="Категории иконок">${tabs.map(([v,n,ic])=>`<button type="button" data-icon-category="${v}" title="${n}" aria-label="${n}" aria-pressed="${(category==='featured'?'status':category)===v}">${ic}</button>`).join('')}</div></div></div>`:''}</div>`;
}

// Keep both levels visible side by side. When the viewport cannot fit their widths,
// the source list occupies one panel and its heading returns to the parent list.
function placeSourceSubmenu(wrap,main,sub,row,place){
 const margin=8,gap=0,edge=window.innerWidth-12;
 const parent=main.getBoundingClientRect(),width=sub.getBoundingClientRect().width;
 const single=parent.width+gap+width>edge-margin;
 wrap.classList.toggle('source-menu-single',single);
 main.inert=single;
 if(single){
  place(sub,parent.left,parent.top);
  return;
 }
 const rightRoom=edge-parent.right,leftRoom=parent.left-margin;
 const right=rightRoom>=width+gap||(leftRoom<width+gap&&rightRoom>=leftRoom);
 const left=right?Math.min(parent.left,edge-width-gap-parent.width):Math.max(parent.left,margin+width+gap);
 main.style.left=left+'px';
 place(sub,right?left+parent.width+gap:left-width-gap,row?.top??parent.top);
}

export function positionFooterMenus(wrap,limitMenu=null){
 const r=wrap.getBoundingClientRect(), main=wrap.querySelector('.pg-main-menu'), sub=wrap.querySelector('.pg-limit-menu');
 const clamp=(x,w)=>Math.max(8,Math.min(x,window.innerWidth-w-12));
 const place=(menu,x,y)=>{if(!menu)return;const b=menu.getBoundingClientRect();menu.style.left=clamp(x,b.width)+'px';menu.style.top=Math.max(8,Math.min(y,window.innerHeight-b.height-8))+'px';};
 if(main){const trigger=wrap.querySelector('[data-action="toggle-options"], [data-b="opt-menu"]');place(main,trigger?.getBoundingClientRect().left||r.left,r.top+5);}
 if(sub){
  if(limitMenu?.placement==='nested'&&main&&sub.classList.contains('attachment-menu')){
   placeSourceSubmenu(wrap,main,sub,main.querySelector('[data-option-group="materials"]')?.getBoundingClientRect(),place);
  }else if(limitMenu?.placement==='nested'&&main){
   const m=main.getBoundingClientRect(), row=main.querySelector(`[data-option-group="${limitMenu.id}"]`)?.getBoundingClientRect(), w=sub.getBoundingClientRect().width;
   const x=m.right+w+8<window.innerWidth?m.right-4:m.left-w+4;
   place(sub,x,row?.top||m.top);
  }else{
   const trigger=wrap.querySelector(`[data-footer-option="${limitMenu?.id}"]`);const b=trigger?.getBoundingClientRect();place(sub,b?.left||r.left,b?.top||r.top);
  }
 }
}

export function reviewRow(item,indicator,{attrs,checked,criteria,score}){
 return `<button type="button" class="review-criterion" ${attrs} role="radio" aria-checked="${checked}"><span class="review-criterion-radio"></span>${indicator}<span class="review-criterion-text"><strong>${esc(item.name)}</strong>${criteria?`<span>${esc(item.condition)}</span>`:''}</span><span class="review-criterion-score">${criteria?esc(item.percent)+'%':''}<small>${esc(score)}</small></span></button>`;
}
