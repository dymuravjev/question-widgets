import {toolbarType, typePanel, restoreTypePanel} from './type-navigation.mjs';
import {ICON_GROUPS, getOutcomeIcon, validOutcomeIcon, searchOutcomeIcons} from './outcome-icons.mjs';
import {COMMON_UNITS, findUnit, searchUnits} from './units.mjs';
import {fileKind,extension,typeNames,validLink,zipDirectory,readOffice} from './attachment-preview.mjs';
import {scenarioMaterials} from './demo-materials/manifest.mjs';
import {TYPES, DIFFICULTIES, dictionaryPoints, setDifficultyChoice, questionPoints, OUTCOME_COLORS, manualAssessment, usesCriteria, effectiveOutcomes, checkOutcomeConfig, createCriterionEdit, applyCriterionEdit, evaluateReview, manualPoints, isNumericDraft, normalizeNumericAlternativesDraft, numericAlternativeCaret, defaults, emptyDefaults, maximumDefaults, availableQuestionOptions, addQuestionOption, removeQuestionOption, answerOptionOrder, demoAnswerFor, FORMAT_CHOICE_LABELS, TOLERANCE_CHOICE_LABELS, parseAlternatives, clone, evaluate, validateAnswer, checkConfig, isVisible, usesVisibilityCondition, visibilityFormula, validationFormula, optionalChipLayout} from './logic.mjs';

const $ = s=>document.querySelector(s);
const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Glyph names and codes are taken from ui-kit 1.22.0 catalog ICON_DATA.
const ICONS={check:'e75e',close:'e66c',back:'e9a9',down:'e9aa',right:'e9ab',plus:'e95d',gear:'e75d',trash:'eb72',erase:'e65c',info:'e64b',warn:'e675',more:'eab4',comment:'e65d',clip:'e671',limits:'eac2',monitor:'e90d',phone:'e637',required:'eae0',expand:'e95f',var:'e971',fx:'e9f1',norm:'e678',number:'eaaf',text:'eac9'};
const MONITOR_ICON='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M0 0H16V9C16 10.6569 14.6569 12 13 12H3C1.34315 12 0 10.6569 0 9V0ZM1 1H15V9C15 10.1046 14.1046 11 13 11H3C1.89543 11 1 10.1046 1 9V1Z"/><path fill="currentColor" fill-rule="evenodd" d="M5.70313 13.4453C5.8886 13.1671 6.20083 13 6.53518 13H9.46482C9.79917 13 10.1114 13.1671 10.2969 13.4453L10.9635 14.4453C11.4066 15.1099 10.9302 16 10.1315 16H5.86852C5.06982 16 4.59343 15.1099 5.03647 14.4453L5.70313 13.4453ZM6.53518 14H9.46482L10.1315 15H5.86852L6.53518 14Z"/></svg>'; // Original DemoFrame monitor from demo-frame.js
const icon=(name,size=16)=>name==='monitor'?MONITOR_ICON:`<span class="kit-icon" style="--kit-icon-size:${size}px" aria-hidden="true">&#x${ICONS[name]||ICONS.info};</span>`;

const emptyExtras=()=>({comment:'',commentOpen:false,files:[]});
const makeProfile=make=>({extras:{number:emptyExtras(),text:emptyExtras()},deleted:{number:false,text:false},runtime:{number:'',text:''},review:{number:null,text:null},draft:{number:make('number'),text:make('text')},saved:{number:make('number'),text:make('text')},configAttempted:{number:false,text:false}});
let state={type:'number',device:'desktop',example:'first',view:'unanswered',context:'isolated',condition:true,pgOpen:true,options:false,limitMenu:null,choice:null,toolbarMenu:false,attachMenu:false,hint:false,showValidation:false,profiles:{first:makeProfile(emptyDefaults),typical:makeProfile(defaults),maximum:makeProfile(maximumDefaults)}};
const profile=()=>state.profiles[state.example];
const current=()=>profile().draft[state.type], value=()=>profile().runtime[state.type];
const CONFIG_VIEWS=['first','typical','maximum'];
const ANSWER_VIEWS=['unanswered','readonly','result','reference'];
const typicalConfig=type=>({...defaults(type),materials:scenarioMaterials('typical',type)});
const maximumConfig=type=>({...maximumDefaults(type),materials:scenarioMaterials('maximum',type)});
const scenarioConfig=(scenario,type)=>scenario==='first'?emptyDefaults(type):scenario==='maximum'?maximumConfig(type):typicalConfig(type);
for(const type of Object.keys(TYPES)){
 for(const scenario of ['typical','maximum']){
  state.profiles[scenario].draft[type]=scenarioConfig(scenario,type);
  state.profiles[scenario].saved[type]=scenarioConfig(scenario,type);
 }
}
const baseConfig=()=>scenarioConfig(state.example,state.type);
const answerExtras=()=>profile().extras[state.type];
const isNumber=()=>state.type==='number';
const isLocked=()=>state.view!=='unanswered';
function prepareAnswerState(){
 if(state.view==='unanswered'){profile().runtime[state.type]='';profile().review[state.type]=null;}
 else if(!String(value()??'').trim())profile().runtime[state.type]=demoAnswerFor(state.type,current());
}
let toastTimer;
function toast(s){const el=$('#toast');el.textContent=s;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),1800);}

const SELECTS={
  mode:[['auto','автоматическая'],['manual','ручная']],manualAssessment:[['whole','целостно'],['criteria','по критериям']],difficulty:[...DIFFICULTIES,['custom','задать свой балл']]
};
function unitOption(u,full=false){
 const selected=current().unit===u.value;
 return `<button type="button" class="unit-option ${full?'unit-catalog-option':'combobox__item option'} ${selected?'is-selected selected':''}" ${full?'data-unit-pick':'data-set="unit" data-value'}="${esc(u.value)}" role="option" aria-selected="${selected}" aria-label="${esc(u.short+' '+u.name)}" title="${esc(u.name)}"><span class="unit-short">${esc(u.short)}</span><span class="unit-name">${esc(u.name)}</span>${full&&selected?icon('check',16):''}</button>`;
}
function unitSelector(id){
 const key='unit-'+id,open=state.choice===key,unit=current().unit, label=unit||'Ед. изм.';
 const options=unit&&!COMMON_UNITS.some(u=>u.value===unit)?[findUnit(unit),...COMMON_UNITS]:COMMON_UNITS;
 return `<div class="pg-select-wrap combobox combobox--size-m unit-select ${open?'is-open':''}"><button class="combobox__field pe__dim-unit" type="button" data-choice="${key}" aria-expanded="${open}" aria-haspopup="listbox" aria-label="Единица измерения: ${esc(unit||'без единицы')}" title="${esc(label)}" ${open?'aria-controls="choice-'+key+'"':''}><span class="combobox__value">${esc(label)}</span></button>${open?`<div id="choice-${key}" class="combobox__menu choice-menu unit-menu" role="listbox" aria-label="Единицы измерения">${closeButton('data-action="close-unit-menu"','Закрыть список единиц','close-button--external unit-menu-close')}<div class="unit-menu-options">${options.map(u=>unitOption(u)).join('')}</div><div class="unit-menu-footer"><button type="button" class="btn btn--link btn--style-label btn--size-m" data-action="show-all-units"><span class="btn__caption">Показать все</span></button></div></div>`:''}</div>`;
}
function unitCatalogResults(query=''){
 const options=searchUnits(query),groups=[...new Set(options.map(u=>u.group))],none={value:'',short:'Без единицы',name:'',group:''};
 return (!query?unitOption(none,true):'')+groups.map(group=>`<section class="unit-catalog-group"><h3>${esc(group)}</h3>${options.filter(u=>u.group===group).map(u=>unitOption(u,true)).join('')}</section>`).join('')+(options.length?'':'<div class="empty-editor">Ничего не найдено</div>');
}
function showUnitCatalog(){
 closePopups();renderSettings();
 const root=$('#unit-dialog');
 root.innerHTML=`<dialog class="unit-catalog-dialog pe" aria-label="Единицы измерения"><div class="pe__head unit-catalog-head"><h2 class="pe__name pe__name--static">Единицы измерения</h2>${closeButton('data-action="close-unit-catalog"','Закрыть каталог','pe__close')}</div><div class="unit-catalog-search"><input type="search" data-unit-search placeholder="Найти" aria-label="Поиск единицы измерения"></div><div id="unit-catalog-results" class="unit-catalog-results" role="listbox" aria-label="Все единицы измерения">${unitCatalogResults()}</div><div class="unit-custom"><input type="text" data-custom-unit placeholder="Своя единица" aria-label="Своя единица измерения" maxlength="24"><button type="button" class="btn btn--filled btn--style-success btn--size-m" data-action="save-custom-unit">Применить</button></div></dialog>`;
 const dlg=root.querySelector('dialog');dlg.addEventListener('close',()=>{root.innerHTML='';$('[data-choice="unit-reference"]')?.focus();},{once:true});dlg.showModal();root.querySelector('[data-unit-search]').focus();
}
function closeUnitCatalog(){const dialog=$('#unit-dialog dialog');if(dialog?.open)dialog.close();}
function chooseUnit(value){closeUnitCatalog();state.choice=null;onSettingChange('unit',value,true);$('[data-choice="unit-reference"]')?.focus();}

const closeButton=(attr,label,extra='')=>`<button type="button" class="close-button ${extra.includes('close-button--external')?'':'close-button--link-button'} ${extra}" ${attr} aria-label="${esc(label)}" title="${esc(label)}"></button>`;
const resetButton=(attr,label)=>`<button type="button" class="pe__x remove-prop" ${attr} title="${esc(label)}" aria-label="${esc(label)}">&#xe66c;</button>`;
const glyph=(code,cls='')=>`<span class="${cls}" aria-hidden="true">&#x${code};</span>`;
function input(key,opts={}){
  const val=opts.value??current()[key]??'', attr=opts.attr||`data-setting="${esc(key)}"`, aria=esc(opts.label||key);
  const clear=opts.clear?resetButton(opts.clear,opts.clearLabel||'Удалить'):'';
  const expand=opts.expand?`<button type="button" class="btn btn--ghost btn--style-label btn--icon btn--size-m formula-expand" data-expand-formula="${opts.expand}" aria-label="Развернуть редактор ${aria}" title="Развернуть редактор">${icon('expand',18)}</button>`:'';
  const control=opts.multiline?`<textarea class="input__control" rows="${opts.minRows||1}" data-min-rows="${opts.minRows||1}" ${opts.maxRows?`data-max-rows="${opts.maxRows}"`:''} ${attr} aria-label="${aria}" placeholder="${esc(opts.placeholder||'')}" ${opts.hint?`title="${esc(opts.hint)}"`:''}>${esc(val)}</textarea>`:`<input class="input__control" type="text" ${attr} value="${esc(val)}" aria-label="${aria}" placeholder="${esc(opts.placeholder||'')}" ${opts.inputmode?`inputmode="${opts.inputmode}"`:''} autocomplete="off">`;
  const jumpLabel=opts.top?esc(opts.topLabel||opts.label||key):'';
  const labelMarkup=opts.top?`<span class="pg-jump-sizer" aria-hidden="true">${jumpLabel}</span><span class="input__label pg-jump-label" aria-hidden="true"><span class="pg-jump-label-text">${jumpLabel}</span></span>`:'';
  const jumpContent=opts.top?`<div class="pg-jump-content">${control}${labelMarkup}</div>`:control;
  const editor=`<div class="input input--size-m ${opts.multiline?'input--textarea':''} ${opts.top?'pg-jump-right':''}"${opts.width?` style="--pg-control-width:${opts.width}px"`:''}><div class="input__body"><div class="input__field pg-editor">${jumpContent}${opts.unit?unitSelector(opts.unit):''}${opts.suffix?`<span class="suffix" title="${esc(opts.suffix)}">${esc(opts.suffix)}</span>`:''}${expand}</div></div></div>`;
  return clear?`<div class="pg-removable">${editor}${clear}</div>`:editor;
}
const topField=(key,label,opts={})=>input(key,{label,...opts,topLabel:label,placeholder:" ",top:true});
const row=(label,content,attrs='')=>`<div class="pe__row" ${attrs}><span class="pe__label">${esc(label)}</span><div class="pe__row-body pg-cell">${content}</div></div>`;
const rows=(...r)=>`<div class="pe__rows pg-rows">${r.join('')}</div>`;

const note=(t,editor=false)=>`<div class="pg-note ${editor?'editor-note':'full'}">${esc(t)}</div>`;
const readOnly=v=>`<span class="pg-readonly">${esc(v)}</span>`;
const checkbox=(key,label,checked=current()[key])=>`<label class="checkbox checkbox--outlined"><input type="checkbox" class="checkbox__input" data-setting="${key}" aria-label="${esc(label)}" ${checked?'checked':''}><span class="checkbox__box" aria-hidden="true"></span></label>`;
const heading=(label,button='')=>`<div class="pe__title group-heading"><span>${esc(label)}</span>${button}</div>`;
const cloud=(body,cls='')=>`<div class="pe__card${cls?' '+cls:''}">${body}</div>`;
const OPTIONAL_LABELS={comment:'Можно комментировать',answerFiles:'Можно приложить файл',materials:'Материалы',variable:'Переменная',tooltip:'Всплывающая подсказка',visibility:'Видимость',validation:'Валидация',alternatives:'Допустимые ответы',tolerance:'Погрешность',limits:'Ограничения',normalization:'Нормализация ответа',required:'Заполнять обязательно','limit-format':'Формат числа','limit-range':'Диапазон','limit-minLen':'Мин. длина','limit-maxLen':'Макс. длина'};
const removeProp=id=>resetButton(`data-remove-prop="${id}"`,`Убрать свойство «${OPTIONAL_LABELS[id]}»`);
const optionalHeading=(id,extra='')=>heading(OPTIONAL_LABELS[id],removeProp(id)+extra);
function answerOptional(id){
 const c=current(),attr=`data-answer-option="${id}"`,full=body=>`<div class="answer-option-full" ${attr}>${body}</div>`;
 const flag=label=>full(`<div class="pg-present-option"><span>${esc(label)}</span>${removeProp(id)}</div>`);
 const removable=editor=>`<div class="pg-removable limit-value">${editor}${removeProp(id)}</div>`;
 switch(id){
  case 'alternatives':return full(topField('alternativesText','Допустимые ответы',{multiline:true,attr:'data-alternatives'+(isNumber()?' spellcheck="false"':''),clear:'data-remove-prop="alternatives"',clearLabel:'Убрать свойство «Допустимые ответы»',hint:isNumber()?'Варианты разделяйте запятой. Дробные числа через точку.':'Разделите ответы запятыми. Ответ с запятой можно заключить в кавычки.'})+note('Варианты разделяйте запятой.'+(isNumber()&&c.format==='decimal'?' Дробные числа через точку.':'')));
  case 'tolerance':return full(`<div class="pg-present-option tolerance-value"><span>${esc(TOLERANCE_CHOICE_LABELS[c.match])}</span>${input('tolerance',{label:'Величина погрешности',inputmode:'decimal',width:72,suffix:c.match==='relative'?'%':undefined})}${removeProp(id)}</div>`);
  case 'limit-format':return flag(FORMAT_CHOICE_LABELS[c.format]);
  case 'comment':
  case 'answerFiles':
  case 'required':return flag(OPTIONAL_LABELS[id]);
  case 'limit-range':return row('Диапазон',removable(`<div class="pg-control-pair range-pair">${input('min',{label:'Минимум',placeholder:'От',inputmode:'decimal',width:100})}${input('max',{label:'Максимум',placeholder:'До',inputmode:'decimal',width:100})}</div>`),attr);
  case 'limit-minLen':return row('Мин. длина',removable(input('minLen',{label:'Минимальная длина',inputmode:'numeric',width:112,suffix:'симв.',placeholder:'Не задано'})),attr);
  case 'limit-maxLen':return row('Макс. длина',removable(input('maxLen',{label:'Максимальная длина',inputmode:'numeric',width:112,suffix:'симв.',placeholder:'Не задано'})),attr);
  case 'normalization':return full(`<div class="normalization-inline">${normalization()}</div>`);
  default:return '';
 }
}
function answerGroup(){
 const c=current();
 const referenceField=topField('answer','эталон',{value:c.answers[0]??'',label:'Эталонный ответ',attr:'data-answer-idx="0"'+(isNumber()?' spellcheck="false"':''),inputmode:isNumber()?(c.format==='integer'?'numeric':'decimal'):undefined,unit:isNumber()?'reference':undefined});
 const reference=`<div class="reference-editor">${heading('Ответ')}${referenceField}</div>`;
 const extras=answerOptionOrder(state.type,c).map(answerOptional).join('');
 return cloud(reference+(extras?`<div class="pe__rows pg-rows answer-options">${extras}</div>`:''),'answer-card');
}
function limitOptions(){return availableQuestionOptions(state.type,current()).filter(id=>id.startsWith('limit-'));}
function footerOptions(){
 const available=availableQuestionOptions(state.type,current()),availableLimits=limitOptions();
 const entries=[
  ['var','variable'],['clip','materials'],['text','alternatives'],
  ...(availableLimits.length?[['limits',availableLimits.length===1?availableLimits[0]:'limits']]:[]),
  ['limits','tolerance'],['norm','normalization'],['required','required'],
  ['comment','comment'],['clip','answerFiles'],
  ['info','tooltip'],['fx','visibility'],['warn','validation']
 ];
 return entries.filter(([,id])=>id==='limits'||available.includes(id));
}
// Choose the value before adding. Format choices are flattened in the restrictions menu.
function optionChoices(id){
 if(id==='limits')return limitOptions().flatMap(key=>key==='limit-format'?optionChoices(key):[{id:key,label:OPTIONAL_LABELS[key]}]);
 if(id==='limit-format')return Object.entries({integer:'Целое',decimal:'Дробное'}).map(([value,label])=>({id,value,label}));
 if(id==='tolerance')return Object.entries({absolute:'Абсолютная',relative:'Относительная'}).map(([value,label])=>({id,value,label}));
 return [];
}
function isOptionGroup(id){return optionChoices(id).length>1;}
function optionAttrs(id,placement){
 const group=isOptionGroup(id),expanded=state.limitMenu?.id===id&&state.limitMenu?.placement===placement;
 return group?`data-action="${placement}-options" data-option-group="${id}" aria-haspopup="menu" aria-expanded="${expanded}"`:`data-add-prop="${id}"`;
}
function optionRow([ic,id]){
 const group=isOptionGroup(id),open=state.limitMenu?.id===id&&state.limitMenu.placement==='nested';
 return `<button type="button" class="ui-menu__item pg-option-item ${open?'is-hover':''}" ${optionAttrs(id,'nested')}><span class="ui-menu__choice-icon">${icon(ic,16)}</span><span class="item-name">${esc(OPTIONAL_LABELS[id])}</span>${group?`<span class="submenu-arrow">${icon('right',16)}</span>`:''}</button>`;
}
function footer(){
 const options=footerOptions();if(!options.length)return '';
 const menu=state.options?`<div class="pg-option-menu pg-main-menu ui-menu">${closeButton('data-action="close-options"','Закрыть меню','close-button--external ui-menu__external-close menu-close')}<div class="ui-menu__list">${options.map(optionRow).join('')}</div></div>`:'';
 const group=state.limitMenu,choices=group?optionChoices(group.id):[];
 const limitsMenu=group&&choices.length>1?`<div class="pg-option-menu pg-limit-menu ui-menu ${group.placement==='nested'?'is-nested':''}" role="menu" aria-label="${esc(OPTIONAL_LABELS[group.id])}">${group.placement==='direct'?closeButton('data-action="close-options"','Закрыть меню','close-button--external ui-menu__external-close menu-close'):''}<div class="ui-menu__list">${choices.map(({id,value,label})=>`<button type="button" class="ui-menu__item pg-limit-item" role="menuitem" data-add-prop="${id}" ${value?`data-option-value="${value}"`:''}>${esc(label)}</button>`).join('')}</div></div>`:'';
 return `<div class="footer-wrap"><div class="pe__chips pg-footer">${options.map(([ic,id])=>`<button type="button" class="chips chips--optional" data-footer-option="${id}" ${optionAttrs(id,'direct')} title="${esc(OPTIONAL_LABELS[id])}" aria-label="${esc(OPTIONAL_LABELS[id])}">${glyph(ICONS[ic],'chips__icon')}<span class="chips__caption">${esc(OPTIONAL_LABELS[id])}</span></button>`).join('')}<button type="button" class="chips chips--optional chips--icon ${state.options?'is-hover':''}" data-action="toggle-options" title="Дополнительные свойства" aria-label="Дополнительные свойства" aria-expanded="${state.options}" hidden>${glyph(ICONS.more,'chips__icon')}</button></div>${menu}${limitsMenu}</div>`;
}
let footerObserver;
function layoutOptionalFooter(){
 const foot=$('.pg-footer'), wrap=foot?.parentElement;if(!foot)return;
 const chips=Array.from(foot.querySelectorAll('[data-footer-option]')), more=foot.querySelector('[data-action="toggle-options"]');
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
 positionFooterMenus(wrap);
}
function positionFooterMenus(wrap){
 const r=wrap.getBoundingClientRect(), main=wrap.querySelector('.pg-main-menu'), sub=wrap.querySelector('.pg-limit-menu');
 const clamp=(x,w)=>Math.max(8,Math.min(x,window.innerWidth-w-12));
 const place=(menu,x,y)=>{if(!menu)return;const b=menu.getBoundingClientRect();menu.style.left=clamp(x,b.width)+'px';menu.style.top=Math.max(8,Math.min(y,window.innerHeight-b.height-8))+'px';};
 if(main){const trigger=wrap.querySelector('[data-action="toggle-options"]');place(main,trigger?.getBoundingClientRect().left||r.left,r.top+5);}
 if(sub){
  if(state.limitMenu?.placement==='nested'&&main){
   const m=main.getBoundingClientRect(), row=main.querySelector(`[data-option-group="${state.limitMenu.id}"]`)?.getBoundingClientRect(), w=sub.getBoundingClientRect().width;
   const x=m.right+w+8<window.innerWidth?m.right-4:m.left-w+4;
   place(sub,x,row?.top||m.top);
  }else{
   const trigger=wrap.querySelector(`[data-footer-option="${state.limitMenu?.id}"]`);const b=trigger?.getBoundingClientRect();place(sub,b?.left||r.left,b?.top||r.top);
  }
 }
}

function mainSettings(){
 const c=current();
 const variable=c.optional.includes('variable')?topField('variable','Переменная',{clear:'data-remove-prop="variable"',clearLabel:'Убрать свойство «Переменная»'}):'';
 return cloud(topField('title','Текст вопроса',{multiline:true})+topField('description','Описание',{multiline:true})+variable+(c.optional.includes('materials')?materials():''),'primary-card')
   +assessment()+answerGroup()+optionalSettings();
}
function pointUnit(c){
 const n=questionPoints(c);
 if(n===null)return 'баллов';
 if(!Number.isInteger(n))return 'балла';
 const last=n%10,lastTwo=n%100;
 return last===1&&lastTwo!==11?'балл':last>=2&&last<=4&&!(lastTwo>=12&&lastTwo<=14)?'балла':'баллов';
}
function pointEditor(){
 const c=current(),custom=c.customPoints!=null,invalid=questionPoints(c)===null||(c.mode==='manual'&&!Number.isSafeInteger(questionPoints(c)));
 return `<span class="points-editor ${custom?'custom-score':'preset-score'}">${custom?input('customPoints',{value:c.customPoints,label:'Свой балл',attr:`data-custom-points aria-describedby="points-error" aria-invalid="${invalid}"`,inputmode:'decimal',width:56}):`<span class="score-value pg-readonly" aria-label="Балл по выбранной сложности">${dictionaryPoints(c)}</span>`}<span class="pe__label score-unit">${pointUnit(c)}</span></span>`;
}
function difficultyRow(){
 const c=current(),invalid=questionPoints(c)===null||(c.mode==='manual'&&!Number.isSafeInteger(questionPoints(c)));
 return `<div class="pe__row difficulty-score-row"><span class="pe__label">Сложность</span><div class="pe__row-body pg-cell"><div class="difficulty-editor">${outcomeLink('difficulty',SELECTS.difficulty,'Сложность',{selected:c.customPoints!=null?'custom':c.difficulty,triggerLabel:c.customPoints!=null?'свой балл':undefined})}${c.customPoints==null?'<span class="score-divider" aria-hidden="true">·</span>':''}${pointEditor()}</div></div><span id="points-error" class="pg-note error points-error" aria-live="polite" ${invalid?'':'hidden'}>${invalid?(c.mode==='manual'?'Целое неотрицательное число':'Неотрицательное число'):''}</span></div>`;
}
function syncPointEditor(){
 const c=current(),el=$('[data-custom-points]'),noteEl=$('#points-error'),unit=$('.score-unit'),invalid=questionPoints(c)===null||(c.mode==='manual'&&!Number.isSafeInteger(questionPoints(c)));
 if(el)el.setAttribute('aria-invalid',String(invalid));
 if(noteEl){noteEl.textContent=invalid?(c.mode==='manual'?'Целое неотрицательное число':'Неотрицательное число'):'';noteEl.hidden=!invalid;}
 if(unit)unit.textContent=pointUnit(c);
}
function outcomeLink(key,options,aria,config={}){
 const selected=config.selected??current()[key],open=state.choice===key,label=config.triggerLabel??(options.find(o=>o[0]===selected)?.[1]||options[0][1]);
 const points=key==='difficulty';
 return `<div class="pg-select-wrap mode-select outcome-select"><button type="button" class="btn btn--link btn--style-link btn--size-m mode-link" data-choice="${key}" aria-haspopup="listbox" aria-expanded="${open}" aria-label="${aria}: ${esc(label)}" ${open?'aria-controls="choice-'+key+'"':''}><span class="btn__caption">${esc(label)}</span></button>${open?`<div class="combobox__menu choice-menu mode-menu ${points?'difficulty-menu':''}" id="choice-${key}" role="listbox" aria-label="${aria}">${options.map(([v,t,score])=>`<button type="button" class="combobox__item option ${v===selected?'is-selected selected':''}" role="option" aria-selected="${v===selected}" data-set="${key}" data-value="${v}" ${score!=null?'aria-label="'+esc(t+', '+score+' '+(score===1?'балл':score<5?'балла':'баллов'))+'"':''}><span class="combobox-option-text">${esc(t)}</span>${points?'<span class="difficulty-menu-points">'+(score??'')+'</span>':''}</button>`).join('')}</div>`:''}</div>`;
}
function outcomeDot(color){return `<span class="outcome-dot outcome-color-${OUTCOME_COLORS.includes(color)?color:'gray'}" aria-hidden="true"></span>`;}
function indicatorMarkup(item){
 const spec=getOutcomeIcon(item?.icon??('circle:'+item?.color));
 return spec?collectionIcon(spec):outcomeDot(item?.color);
}
function collectionIcon(spec){
 if(spec.kind==='circle')return outcomeDot(spec.legacyColor);
 if(spec.kind==='glyph')return `<span class="result-icon icon-glyph" style="--result-color:${spec.color};font-family:${spec.font||'cbuc-icons'}" aria-hidden="true">&#x${spec.code};</span>`;
 return `<span class="result-icon icon-${spec.kind}" style="--result-color:${spec.color}" aria-hidden="true"><span>${spec.number??(spec.kind==='medal'?'★':'')}</span></span>`;
}
let iconQuery='',iconCategory='featured';
function iconPickerResults(index,selected){
 const query=iconQuery.trim(),groups=query?searchOutcomeIcons(query):iconCategory==='featured'?ICON_GROUPS.slice(0,3):ICON_GROUPS.filter(g=>g.id===iconCategory);
 return groups.map(g=>`<section class="icon-picker-group"><h3>${esc(g.name)}</h3><div class="icon-picker-grid">${g.items.map(item=>`<button type="button" class="icon-picker-option option ${item.id===selected?'selected':''}" data-outcome-icon="${index}" data-value="${esc(item.id)}" title="${esc(item.name)}" aria-label="${esc(item.name)}" role="option" aria-selected="${item.id===selected}">${collectionIcon(item)}</button>`).join('')}</div></section>`).join('')||'<div class="empty-editor">Ничего не найдено</div>';
}
function refreshIconPicker(){
 const menu=$('.outcome-icon-picker');if(!menu)return;
 const results=menu.querySelector('.icon-picker-results'), index=Number(menu.dataset.index), selected=menu.dataset.selected;
 results.innerHTML=iconPickerResults(index,selected);results.scrollTop=0;
 menu.querySelectorAll('[data-icon-category]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.iconCategory===(iconCategory==='featured'?'status':iconCategory))));
 positionSettingsMenus();
}
function outcomeColorEditor(item,i){
 const id='outcome-color-'+i,open=state.choice===id,selected=item.icon??'circle:'+item.color,selectedSpec=getOutcomeIcon(selected);
 const tabs=[['status','Статусы',icon('check',18)],['number','Цифры','123'],['award','Награды','☆'],['all','Все иконки','<span class="kit-icon" style="--kit-icon-size:18px">&#xe721;</span>']];
 return `<div class="pg-select-wrap outcome-color-wrap"><button type="button" class="outcome-color-trigger" data-choice="${id}" aria-label="Индикатор результата ${i+1}: ${esc(selectedSpec?.name||'Выбрать иконку')}" aria-expanded="${open}" aria-haspopup="dialog" ${open?'aria-controls="choice-'+id+'"':''}>${indicatorMarkup(item)}</button>${open?`<div id="choice-${id}" class="ui-menu choice-menu outcome-icon-picker" role="dialog" aria-label="Выбор иконки" data-index="${i}" data-selected="${esc(selected)}"><div class="icon-picker-search"><input data-icon-search placeholder="Найти" aria-label="Поиск иконок" type="search" value="${esc(iconQuery)}">${closeButton('data-action="close-icon-picker"','Закрыть выбор иконки')}</div><div class="icon-picker-body"><div class="icon-picker-results" role="listbox" aria-label="Коллекция иконок">${iconPickerResults(i,selected)}</div><div class="icon-picker-tabs" role="group" aria-label="Категории иконок">${tabs.map(([v,n,ic])=>`<button type="button" data-icon-category="${v}" title="${n}" aria-label="${n}" aria-pressed="${(iconCategory==='featured'?'status':iconCategory)===v}">${ic}</button>`).join('')}</div></div></div>`:''}</div>`;
}
const criterionEdits=new WeakMap();
function currentCriterionEdit(){
 return criterionEdits.get(current());
}
const criterionDivider='<span class="score-divider" aria-hidden="true">·</span>';
function outcomeRow(item,i,edit,criteria){
 const noun=criteria?'критерий':'результат',nameLabel=criteria?'Название критерия':'Название результата';
 const percentText=criteria?item.percent:(i===0?'100':'0');
 if(!edit||edit.index!==i){
  return `<button type="button" class="criterion-head criterion-summary" data-edit-criterion="${i}" aria-expanded="false" aria-label="Редактировать ${noun} ${esc(item.name)}" aria-describedby="outcome-percent-${i}">${indicatorMarkup(item)}<span class="criterion-pair"><span class="criterion-name">${esc(item.name)}</span>${criterionDivider}<span class="criterion-value" id="outcome-percent-${i}">${esc(percentText)}%</span></span></button>`;
 }
 const fixed=!criteria||(!edit.adding&&(i===0||i===edit.items.length-1));
 const name=input('criterionName',{value:item.name,label:nameLabel,attr:'data-edit-name',placeholder:nameLabel});
 const condition=criteria?topField('criterionCondition','Условие',{value:item.condition,label:'Условие критерия',attr:'data-criterion-condition',multiline:true,minRows:2,maxRows:5}):'';
 const percent=fixed?`<span class="criterion-value">${esc(percentText)}%</span>`:input('criterionPercent',{value:item.percent,label:'Процент выполнения',attr:'data-criterion-percent',inputmode:'numeric',width:56,suffix:'%'});
 const remove=(!fixed&&!edit.adding)?`<button class="btn btn--ghost btn--style-danger btn--icon btn--size-m" type="button" data-action="delete-criterion" aria-label="Удалить критерий" title="Удалить критерий">${glyph(ICONS.erase,'btn__icon')}</button>`:'';
 return `<section class="criterion-detail" aria-label="${criteria?'Редактор критерия':'Редактор результата'}"><div class="criterion-head criterion-detail-name">${outcomeColorEditor(item,i)}<div class="criterion-pair"><div class="criterion-edit-title"><span aria-hidden="true">${esc(item.name||nameLabel)}</span>${name}</div>${criterionDivider}${percent}</div></div>${condition?`<div class="criterion-fields">${condition}</div>`:''}<div class="pg-note error" data-criterion-error role="alert" hidden></div><div class="criterion-commands">${remove}<button type="button" class="btn btn--filled btn--style-success btn--icon btn--size-m pe__done" data-action="apply-criterion" aria-label="Применить ${noun}" title="Применить ${noun}">${glyph(ICONS.check,'btn__icon')}</button>${closeButton('data-action="cancel-criterion"',criteria?'Отменить правку критерия':'Отменить правку результата')}</div></section>`;
}
function newCriterionRow(){
 const name=input('newCriterion',{value:'',label:'Название нового критерия',attr:'data-new-criterion-name',placeholder:'Название критерия'});
 return `<div class="criterion-head criterion-new"><button type="button" class="outcome-color-trigger" data-new-criterion-icon aria-label="Выбрать иконку нового критерия" title="Выбрать иконку"><span class="criterion-empty-icon" aria-hidden="true"></span></button>${name}</div>`;
}
function outcomeSettings(){
 const c=current(),criteria=usesCriteria(c),edit=currentCriterionEdit(),list=edit?.items??effectiveOutcomes(c),error=checkOutcomeConfig(c);
 const selector=c.mode==='manual'?outcomeLink('manualAssessment',SELECTS.manualAssessment,'Оценка',{selected:manualAssessment(c)}):'';
 const header=`<div class="checking-header outcome-header"><span class="pe__label outcome-label">Оценка</span>${selector}</div>`;
 const entry=criteria&&!edit?.adding&&list.length<101?newCriterionRow():'';
 return `<section class="outcome-section ${criteria?'criterion-section':''}" aria-label="${criteria?'Критерии ручной проверки':'Настройка оценки'}">${header}<div class="outcome-list">${list.map((item,i)=>outcomeRow(item,i,edit,criteria)).join('')}${entry}</div><div id="outcome-note" class="pg-note error" aria-live="polite" ${error?'':'hidden'}>${esc(error)}</div></section>`;
}
function syncOutcomeUI(){
 const error=checkOutcomeConfig(current()),status=$('#outcome-note');
 if(status){status.textContent=error;status.hidden=!error;}
}
function criterionChanged(){
 const edit=currentCriterionEdit();
 return !!edit&&(edit.adding||JSON.stringify(edit.items)!==JSON.stringify(effectiveOutcomes(current())));
}
function openCriterion(index=null,chooseIcon=false){
 const c=current();
 if(criterionChanged()){
  toast('Примените или отмените правку открытой строки.');
  $('[data-action="apply-criterion"]')?.focus();return;
 }
 const edit=createCriterionEdit(c,index);
 if(!edit){toast(checkOutcomeConfig(c)||'Нет свободного процента для нового критерия.');return;}
 const starter=index===null?$('[data-new-criterion-name]'):null;
 criterionEdits.set(c,edit);closePopups();
 if(chooseIcon){
  iconQuery='';iconCategory='featured';state.choice='outcome-color-'+edit.index;
 }
 renderSettings();
 const name=$('[data-edit-name]');
 if(starter){
  // Keep the initiating input for browser autofill, IME and the first keystroke.
  starter.removeAttribute('data-new-criterion-name');starter.setAttribute('data-edit-name','');
  starter.setAttribute('aria-label',name.getAttribute('aria-label'));name.replaceWith(starter);
 }
 const focus=chooseIcon?$('[data-icon-search]'):(starter||name);
 focus?.focus({preventScroll:true});
}
function finishCriterion(apply){
 const c=current(),edit=currentCriterionEdit();if(!edit)return true;
 if(apply&&criterionChanged()){
  const previous=effectiveOutcomes(c)[edit.index];
  const error=applyCriterionEdit(c,edit);
  if(error){
   const note=$('[data-criterion-error]');note.textContent=error;note.hidden=false;
   const field=!edit.items[edit.index].name.trim()?'[data-edit-name]':usesCriteria(c)&&!edit.items[edit.index].condition.trim()?'[data-criterion-condition]':'[data-criterion-percent]';
   $(field)?.focus();return false;
  }
  if(!edit.adding&&String(profile().review[state.type]?.percent)===String(previous.percent)&&String(previous.percent)!==String(edit.items[edit.index].percent))profile().review[state.type]=null;
 }
 criterionEdits.delete(c);closePopups();renderSettings();renderWidget();
 const position=apply&&usesCriteria(c)?effectiveOutcomes(c).findIndex(item=>Number(item.percent)===Number(edit.items[edit.index].percent)):edit.index;
 const restore=edit.adding&&!apply?'[data-new-criterion-icon]':`[data-edit-criterion="${position}"]`;
 $(restore)?.focus();return true;
}
function deleteCriterion(){
 const c=current(),edit=currentCriterionEdit();
 if(!edit||edit.adding||edit.index===0||edit.index===edit.items.length-1)return;
 const list=effectiveOutcomes(c);
 if(String(profile().review[state.type]?.percent)===String(list[edit.index].percent))profile().review[state.type]=null;
 c.manualCriteria=list.filter((_,i)=>i!==edit.index);
 criterionEdits.delete(c);closePopups();renderSettings();renderWidget();
 $(`[data-edit-criterion="${Math.min(edit.index,c.manualCriteria.length-1)}"]`)?.focus();
}
function assessment(){
 const c=current(),header=`<div class="checking-header"><span class="pe__title group-heading">Проверка</span>${outcomeLink('mode',SELECTS.mode,'Способ проверки')}</div>`;
 const grid=`<div class="pe__rows pg-rows checking-grid">${difficultyRow()}</div>`;
 return cloud(header+grid+outcomeSettings());
}
function normalization(){
 const c=current(),list=[['normalizeSpaces','Удалять лишние пробелы',c.trim&&c.collapse],['ignoreCase','Не учитывать регистр',c.ignoreCase],['replaceYo','Считать «ё» и «е» одинаковыми',c.replaceYo]];
 return optionalHeading('normalization')+rows(...list.map(([k,t,checked])=>row(t,checkbox(k,t,checked))));
}
function fileSize(size){return size<1024?`${size} Б`:size<1048576?`${Math.round(size/1024)} КБ`:`${(size/1048576).toFixed(1)} МБ`;}
const SOURCE_ROWS=[['computer','С компьютера'],['clipboard','Из буфера обмена'],['mobile','С мобильного устройства'],['scan','Скан'],['documents','Из документов'],['link','Ссылку']];
const sourceGlyphs={
 clipboard:'<rect x="5" y="3" width="10" height="12" rx="1"/><path d="M11 3V1H2v12h3M8 3V1h4v2"/>',
 scan:'<path d="M2 11l8-5 5 3-8 5zM2 7l6-4 6 3M5 14l8-5"/>',
 documents:'<path d="M8 1l2 5 5 .5-4 3 1.5 5-4.5-3-4.5 3 1.5-5L1 6.5 6 6z"/>',
 link:'<path d="M6 10l4-4M5 12l-1 1a3 3 0 004-1l3-3M11 4l1-1a3 3 0 00-4 1L5 7M4 8l-2 2a3 3 0 004 4M12 8l2-2a3 3 0 00-4-4"/>'
};
function sourceIcon(id){return id==='computer'?icon('monitor',16):id==='mobile'?icon('phone',16):`<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">${sourceGlyphs[id]||sourceGlyphs.documents}</svg>`;}
function materialKind(m){return fileKind(m.name,m.mime,m.kind);}
function materialLabel(m){return m.kind==='link'?'URL':extension(m.name).toUpperCase().slice(0,6)||'ФАЙЛ';}
function materialTile(m,i,recent=false){
 const kind=materialKind(m), label=materialLabel(m);
 const media=kind==='image'?`<img class="material-thumb-media" src="${esc(m.url)}" alt="" loading="lazy">`:kind==='video'?`<video class="material-thumb-media" src="${esc(m.url)}" preload="metadata" muted playsinline aria-hidden="true"></video><span class="thumb-play" aria-hidden="true">▶</span>`:`<span class="material-format format-${kind}"><span class="format-fold"></span><b>${esc(label)}</b></span>`;
 return `<button type="button" class="material-tile tile-${kind}" ${recent?'role="menuitem" data-recent-material="'+i+'"':'data-open-material="'+i+'"'} aria-label="${recent?'Прикрепить снова':'Открыть'} ${esc(m.name)}" title="${esc(m.name)}"><span class="material-tile-visual">${media}</span><span class="material-tile-name">${esc(m.name)}</span></button>`;
}
function attachmentMenu(){
 return `<div id="attachment-menu" class="ui-menu attachment-menu" role="menu" aria-label="Прикрепить"><button type="button" class="attachment-menu-heading" data-action="attachment-menu" aria-label="Закрыть меню прикрепления">${icon('clip',16)}<span>ПРИКРЕПИТЬ</span></button><div class="ui-menu__list">${SOURCE_ROWS.map(([id,label])=>`<button type="button" class="ui-menu__item attachment-source" data-source="${id}" role="menuitem">${sourceIcon(id)}<span>${label}</span></button>${id==='clipboard'&&clipboardRecent.length?`<div class="clipboard-recent" aria-label="Недавно вставленные материалы">${clipboardRecent.map((m,i)=>materialTile(m,i,true)).join('')}</div>`: ''}`).join('')}</div></div>`;
}
function materials(){
 const items=current().materials, has=items.length>0;
 return `<div class="attachments-editor"><div class="attachment-actions">${optionalHeading('materials')}<div class="attachment-menu-anchor"><button type="button" class="btn btn--link btn--style-label btn--size-m attach-trigger" data-action="attachment-menu" aria-haspopup="menu" aria-expanded="${state.attachMenu}" ${state.attachMenu?'aria-controls="attachment-menu"':''}>${icon('clip',16)}<span class="btn__caption">Прикрепить</span></button>${state.attachMenu?attachmentMenu():''}</div></div>${has?`<div class="materials-list">${items.map((m,i)=>`<div class="attachment-file"><button type="button" class="attachment-name" data-open-material="${i}" title="${esc(m.name)}">${esc(m.name)}</button><span class="attachment-size">${m.kind==='link'?'Ссылка':fileSize(m.size)}</span>${resetButton(`data-delete-material="${i}"`,`Удалить вложение ${m.name}`)}</div>`).join('')}</div>`:''}</div>`;
}
function renderMaterials(items){
 return items.length?`<div class="materials" aria-label="Прикреплённые материалы">${items.map((m,i)=>materialTile(m,i)).join('')}</div>`:'';
}
// Keep File objects out of JSON-cloned question drafts; URLs remain valid for saved drafts.
const localFiles=new Map();
let clipboardRecent=[];
let answerPickerTarget=null;
let pickerTarget=null,pasteTarget=null,viewerItems=[],viewerIndex=0,viewerGeneration=0,viewerFocus=null,sourceFocus=null;
function localAttachments(files){
 return Array.from(files||[]).filter(file=>file instanceof Blob).map(file=>{
  const url=URL.createObjectURL(file);
  localFiles.set(url,file);
  return {kind:'file',name:file.name||'Вложение',size:file.size,mime:file.type,url};
 });
}
function addFiles(files,target=current()){
 const added=localAttachments(files);
 target.materials.push(...added);
 if(added.length){if(target===current()) {renderSettings();renderWidget();}toast(`Прикреплено файлов: ${added.length}`);}
 return added;
}
function chooseFiles(source='computer'){
 pickerTarget=current();
 const picker=$('#attachment-picker');picker.value='';
 const docs='.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.rtf,.txt,.csv';
 if(source==='scan'){picker.accept='image/*';picker.setAttribute('capture','environment');picker.multiple=false;}
 else{picker.accept=source==='documents'?docs:'';picker.removeAttribute('capture');picker.multiple=true;}
 picker.click();
}
const sourceModalText={
 clipboard:['Из буфера обмена','Вставьте изображение, файл или текст из буфера обмена. На компьютере нажмите Ctrl+V (на Mac нажмите ⌘V).'],
 mobile:['С мобильного устройства','Передача с другого устройства требует подключения к сервису. В этом демо можно выбрать файл непосредственно на устройстве, где открыт прототип.'],
 scan:['Скан','На телефоне откроется камера или выбор изображения. На компьютере можно выбрать готовый скан. Подключение к физическому сканеру не предусмотрено.'],
 documents:['Из документов','Доступ к корпоративному хранилищу не подключён. В демо можно выбрать документ с устройства.'],
 link:['Прикрепить ссылку','Вставьте адрес веб-страницы. Название будет взято из адреса.']
};
function openSourceDialog(source){
 const root=$('#attachment-dialog'),[title,description]=sourceModalText[source];sourceFocus=$('[data-action="attachment-menu"]');pasteTarget=current();
 const body=source==='clipboard'?'<textarea id="paste-zone" class="paste-zone" rows="4" placeholder="Вставьте сюда" aria-label="Буфер обмена"></textarea>':source==='link'?'<form id="link-form" class="source-link-form"><input id="link-value" type="url" required placeholder="https://…" aria-label="Адрес ссылки"><span id="link-error" class="pg-note error" aria-live="polite"></span><button type="submit" class="btn btn--filled btn--style-success btn--size-m">Прикрепить</button></form>':`<button type="button" class="btn btn--filled btn--style-link btn--size-m" data-source-picker="${source}">${source==='scan'?'Выбрать скан':'Выбрать файл'}</button>`;
 root.innerHTML=`<dialog class="source-dialog pe" aria-label="${title}"><header class="source-dialog-head"><span>${title}</span>${closeButton('data-action="close-source"','Закрыть')}</header><div class="source-dialog-body"><p>${description}</p>${body}</div></dialog>`;
 const dialog=root.querySelector('dialog');dialog.addEventListener('close',()=>{root.innerHTML='';(sourceFocus?.isConnected?sourceFocus:$('[data-action="attachment-menu"]'))?.focus();pasteTarget=null;},{once:true});dialog.showModal();(root.querySelector('#paste-zone,#link-value')||dialog.querySelector('button'))?.focus();
}
function closeSourceDialog(){const d=$('#attachment-dialog dialog');if(d?.open)d.close();}
async function attachmentBlob(m){return localFiles.get(m.url)||await (await fetch(m.url)).blob();}
function viewerMessage(m,message){return `<div class="viewer-file-message"><span class="material-format format-${materialKind(m)}"><b>${esc(materialLabel(m))}</b></span><h2>${esc(m.name)}</h2><p>${esc(message)}</p><p class="viewer-meta">${esc(typeNames[materialKind(m)])} · ${fileSize(m.size||0)}</p><a class="btn btn--filled btn--style-link btn--size-m" href="${esc(m.url)}" download="${esc(m.name)}">Скачать файл</a></div>`;}
function renderOfficePreview(data){
 if(data.kind==='paragraphs')return `<article class="viewer-document"><div class="viewer-reading-note">Текст документа · упрощённый просмотр</div>${data.lines.map(t=>`<p>${esc(t)||'&nbsp;'}</p>`).join('')}</article>`;
 if(data.kind==='slides')return `<div class="viewer-slides">${data.slides.map(s=>`<article class="viewer-document"><div class="viewer-reading-note">${esc(s.name)} · текстовый просмотр</div>${s.lines.map(t=>`<p>${esc(t)}</p>`).join('')}</article>`).join('')}</div>`;
 return `<div class="viewer-sheets"><div class="viewer-reading-note">Данные таблицы · до 200 строк и 40 столбцов на лист</div>${data.sheets.map(s=>`<section><h2>${esc(s.name)}</h2><div class="viewer-table-scroll"><table><tbody>${s.rows.map((r,i)=>`<tr><th scope="row">${i+1}</th>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`).join('')}</div>`;
}
async function fillViewer(m,target,generation){
 const kind=materialKind(m),ext=extension(m.name),url=esc(m.url),name=esc(m.name);
 if(kind==='image'){target.innerHTML=`<img class="viewer-image" src="${url}" alt="${name}">`;return;}
 if(kind==='video'||kind==='audio'){
  target.innerHTML=kind==='video'?`<video class="viewer-video" controls autoplay playsinline src="${url}"></video>`:`<div class="viewer-audio"><span class="material-format format-audio"><b>${esc(materialLabel(m))}</b></span><h2>${name}</h2><audio controls autoplay src="${url}"></audio></div>`;
  target.querySelector(kind)?.addEventListener('error',()=>{if(generation===viewerGeneration)target.innerHTML=viewerMessage(m,'Кодек файла не поддерживается браузером.');},{once:true});return;
 }
 if(kind==='link'){target.innerHTML=`<div class="viewer-file-message"><span class="material-format format-link"><b>URL</b></span><h2>${name}</h2><p>${url}</p><a class="btn btn--filled btn--style-link btn--size-m" href="${url}" target="_blank" rel="noopener noreferrer">Открыть ссылку</a></div>`;return;}
 if(kind==='pdf'){
  // The object is a local PDF only; arbitrary HTML is never embedded as a document.
  const blob=await attachmentBlob(m);const magic=await blob.slice(0,5).text();
  if(generation!==viewerGeneration)return;
  if(magic!=='%PDF-'){target.innerHTML=viewerMessage(m,'Файл не распознан как PDF.');return;}
  const pdfUrl=URL.createObjectURL(new Blob([blob],{type:'application/pdf'}));target.dataset.temporaryUrl=pdfUrl;
  target.innerHTML=`<object class="viewer-pdf" type="application/pdf" data="${pdfUrl}">${viewerMessage(m,'Встроенный просмотр PDF не поддерживается браузером.')}</object>`;return;
 }
 try{
  const blob=await attachmentBlob(m);let html;
  if(['docx','xlsx','pptx'].includes(ext))html=renderOfficePreview(await readOffice(blob,ext));
  else if(ext==='zip'){
   const files=await zipDirectory(blob);html=`<div class="viewer-archive"><h2>Содержимое архива · ${files.length}</h2><div class="viewer-table-scroll"><table><thead><tr><th>Имя файла</th><th>Размер</th></tr></thead><tbody>${files.map(f=>`<tr><td>${esc(f.name)}</td><td>${fileSize(f.size)}</td></tr>`).join('')}</tbody></table></div></div>`;
  }else if(kind==='text')html=`<pre class="viewer-plain">${esc(await blob.slice(0,1024*1024).text())}</pre>`;
  else if(['csv','tsv'].includes(ext))html=`<pre class="viewer-plain">${esc(await blob.slice(0,1024*1024).text())}</pre>`;
  else html=viewerMessage(m,'Для этого формата в демо нет встроенного декодера. Откройте файл в соответствующем приложении.');
  if(generation===viewerGeneration)target.innerHTML=html;
 }catch{if(generation===viewerGeneration)target.innerHTML=viewerMessage(m,'Не удалось прочитать содержимое. Файл можно скачать и открыть в соответствующем приложении.');}
}
function pruneFiles(){
 const used=new Set(clipboardRecent.map(m=>m.url));
 for(const p of Object.values(state.profiles))for(const c of [...Object.values(p.draft),...Object.values(p.saved)])for(const m of c.materials)used.add(m.url);
 for(const p of Object.values(state.profiles))for(const extras of Object.values(p.extras))for(const file of extras.files)used.add(file.url);
 for(const m of viewerItems)used.add(m.url);
 for(const url of localFiles.keys())if(!used.has(url)){URL.revokeObjectURL(url);localFiles.delete(url);}
}
function releaseViewer(){const prev=$('#material-viewer .viewer-body');if(prev?.dataset.temporaryUrl)URL.revokeObjectURL(prev.dataset.temporaryUrl);viewerGeneration++;}
function renderViewer(){
 const dialog=$('#material-viewer dialog'),m=viewerItems[viewerIndex];if(!dialog||!m)return;
 releaseViewer();const generation=viewerGeneration,kind=materialKind(m);
 dialog.innerHTML=`<header class="viewer-head"><div class="viewer-title"><span>${esc(m.name)}</span><small>${typeNames[kind]} · ${m.kind==='link'?'Ссылка':fileSize(m.size)}</small></div><div class="viewer-tools"><button type="button" class="btn btn--ghost btn--style-label btn--size-m btn--icon" data-viewer-nav="-1" aria-label="Предыдущий файл" ${viewerIndex===0?'disabled':''}>${icon('back',20)}</button><span class="viewer-counter">${viewerIndex+1} / ${viewerItems.length}</span><button type="button" class="btn btn--ghost btn--style-label btn--size-m btn--icon" data-viewer-nav="1" aria-label="Следующий файл" ${viewerIndex===viewerItems.length-1?'disabled':''}>${icon('right',20)}</button>${kind!=='link'?`<a class="btn btn--link btn--style-link btn--size-m" href="${esc(m.url)}" download="${esc(m.name)}">Скачать</a>`:''}${closeButton('data-action="close-viewer"','Закрыть просмотр')}</div></header><div class="viewer-body" aria-live="polite"><span class="viewer-loading">Загрузка…</span></div>`;
 const body=dialog.querySelector('.viewer-body');fillViewer(m,body,generation).catch(()=>{if(generation===viewerGeneration)body.innerHTML=viewerMessage(m,'Не удалось открыть файл.');});
}
function openViewer(i,trigger,items=current().materials,dialogLabel='Просмотр материала'){
 viewerItems=items.slice();viewerIndex=i;if(!viewerItems[i])return;
 const root=$('#material-viewer');viewerFocus=trigger;root.innerHTML=`<dialog class="material-viewer" aria-label="${esc(dialogLabel)}"></dialog>`;
 const dialog=root.querySelector('dialog');dialog.addEventListener('close',()=>{releaseViewer();root.innerHTML='';viewerFocus?.focus();viewerItems=[];},{once:true});renderViewer();dialog.showModal();dialog.querySelector('[data-action="close-viewer"]')?.focus();
}
function closeViewer(){const d=$('#material-viewer dialog');if(d?.open)d.close();}
function navigateViewer(step){const next=viewerIndex+step;if(next>=0&&next<viewerItems.length){viewerIndex=next;renderViewer();$('#material-viewer [data-action="close-viewer"]')?.focus();}}
const FORMULA_FIELDS={visibility:{key:'visibilityFormula',label:'Формула видимости',placeholder:'Если формула вернёт true, то поле появится'},validation:{key:'validationFormula',label:'Формула валидации',placeholder:'Проверка заполнения данных поможет исключить ошибки'}};
function formulaGroup(id){const f=FORMULA_FIELDS[id];return cloud(optionalHeading(id)+input(f.key,{label:f.label,multiline:true,minRows:3,placeholder:f.placeholder,expand:id}));}
function tooltipGroup(){return cloud(optionalHeading('tooltip')+input('tooltip',{label:'Текст подсказки',multiline:true,minRows:3,placeholder:'Введите текст, который будет виден в окне подсказки'}));}
function optionalSettings(){
 const render={tooltip:tooltipGroup,visibility:()=>formulaGroup('visibility'),validation:()=>formulaGroup('validation')};
 return current().optional.filter(id=>Object.hasOwn(render,id)).map(id=>render[id]()).join('');
}
function focusOptional(id){
 const targets={materials:'[data-action="attachment-menu"]',variable:'[data-setting="variable"]',alternatives:'[data-alternatives]',tolerance:'[data-setting="tolerance"]',tooltip:'[data-setting="tooltip"]',visibility:'[data-setting="visibilityFormula"]',validation:'[data-setting="validationFormula"]','limit-format':'[data-remove-prop="limit-format"]','limit-range':'[data-setting="min"]','limit-minLen':'[data-setting="minLen"]','limit-maxLen':'[data-setting="maxLen"]',normalization:'[data-setting="normalizeSpaces"]',required:'[data-remove-prop="required"]'};
 $(targets[id]||`[data-remove-prop="${id}"]`)?.focus();
 if(id==='tolerance')$(targets[id])?.select();
}
function addOptional(id,value){
 if(!addQuestionOption(state.type,current(),id,value))return;
 closePopups();renderAll();focusOptional(id);
}
function removeOptional(id){
 if(!removeQuestionOption(state.type,current(),id))return;
 if(id==='tooltip')state.hint=false;
 closePopups();renderAll();
}
function autoGrow(){
 document.querySelectorAll('.pg .pg-editor textarea').forEach(el=>{
  const rows=Number(el.dataset.minRows||1),padding=el.closest('.pg-jump-right')?2:0;
  const min=20*rows+padding;
  const max=el.dataset.maxRows?20*Number(el.dataset.maxRows)+padding:110;
  const scroll=el.scrollTop;
  el.style.height=min+'px';
  el.style.height=Math.min(max,Math.max(min,el.scrollHeight))+'px';
  if(scroll)el.scrollTop=scroll;
 });
}
function renderFormulaStatus(id){
 const el=$('#formula-status');if(!el)return;
 const c=current(),error=id==='visibility'?visibilityFormula(c.visibilityFormula,state.condition).error:validationFormula(c.validationFormula,state.type,isNumber()?0:'').error;
 el.textContent=error;el.hidden=!error;
}
function openFormula(id){
 const f=FORMULA_FIELDS[id];if(!f)return;
 const help=id==='visibility'?'В прототипе: true (показать), false (скрыть), condition (показать по условию), !condition (инверсия условия).':isNumber()?'В прототипе: сравнения числа, например value > 0, value !== 0, value >= 10.':'В прототипе: value.length >= 3, letters (буквы и пробелы), noDigits (без цифр).';
 const root=$('#formula-dialog');
 root.innerHTML=`<dialog class="formula-dialog pe" data-formula-id="${id}" aria-label="${esc(OPTIONAL_LABELS[id])}"><div class="formula-dialog-header pe__head"><h2 class="pe__name pe__name--static">${esc(OPTIONAL_LABELS[id])}</h2>${closeButton('data-action="close-formula"','Закрыть редактор','pe__close')}</div><div class="formula-dialog-body pe__card">${input(f.key,{label:f.label,placeholder:f.placeholder,multiline:true,minRows:7,attr:`data-dialog-setting="${f.key}"`})}<p class="formula-help">${esc(help)}</p>${id==='validation'?`<div class="formula-message"><span>Сообщение</span>${input('validationMessage',{label:'Сообщение',placeholder:'Ответ не прошёл валидацию',attr:'data-dialog-setting="validationMessage"'})}</div>`:''}<div id="formula-status" class="pg-note error" hidden></div></div><div class="formula-dialog-footer"><button type="button" class="btn btn--filled btn--style-success btn--size-xl" data-action="close-formula">Готово</button></div></dialog>`;
 const dlg=root.querySelector('dialog');dlg.showModal();dlg.addEventListener('cancel',e=>{e.preventDefault();closeFormula();});renderFormulaStatus(id);dlg.querySelector('textarea').focus();
}
function closeFormula(){const root=$('#formula-dialog'),id=root.querySelector('dialog')?.dataset.formulaId;if(!id)return;root.querySelector('dialog').close();root.innerHTML='';renderSettings();focusOptional(id);}
let pgObserver;
function updateScrollShadows(){
 const pg=$('.pg.pe'),scroll=pg?.querySelector('.pg-scroll');
 if(!scroll)return;
 pg.classList.toggle('scrolled-top',scroll.scrollTop>1);
 pg.classList.toggle('scrolled-bottom',scroll.scrollHeight-scroll.clientHeight-scroll.scrollTop>1);
}
// Measure the real inline text baseline; font sizes and line heights differ between trigger and list.
function textBaseline(el){
 const marker=document.createElement('span');
 marker.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline;pointer-events:none';
 el.append(marker);const y=marker.getBoundingClientRect().top;marker.remove();return y;
}
// Menus overlap the trigger, aligning the first item (or the attachment heading) baseline.
function positionSettingsMenus(){
 const scroll=$('.pg-scroll');if(!scroll)return;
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
function refreshPgGeometry(){updateScrollShadows();positionSettingsMenus();}
function settingsDirty(){return JSON.stringify(current())!==JSON.stringify(profile().saved[state.type])||criterionChanged();}
function syncResetButton(){const button=$('[data-action="revert-settings"]');if(button)button.disabled=!settingsDirty();}
function renderSettings(){
  const root=$('#settings'),scene=state.example+':'+state.type,previous=root.querySelector('.pg-scroll');
  const scrollTop=previous?.dataset.scene===scene?previous.scrollTop:0;
  footerObserver?.disconnect();pgObserver?.disconnect();
  if(!state.pgOpen||profile().deleted[state.type]){root.innerHTML=`<div class="pg-placeholder">${profile().deleted[state.type]?'Добавьте виджет, чтобы открыть настройки.':'Окно настроек закрыто. Нажмите «Настроить» на тулбаре виджета.'}</div>`;return;}
  const commands=footer();
  root.innerHTML=`<div class="pg pe"><div class="pg-header pe__head"><h2 class="pe__name pe__name--static">${esc(TYPES[state.type])}</h2><div class="pe__cmds"><button type="button" class="btn btn--link btn--style-label btn--icon btn--size-m pe__reset" data-action="revert-settings" title="Сбросить несохранённые изменения" aria-label="Сбросить несохранённые изменения" ${settingsDirty()?'':'disabled'}>${glyph('e62c','btn__icon')}</button><button type="button" class="btn btn--filled btn--style-success btn--icon btn--size-m pe__done" data-action="save-settings" title="Сохранить" aria-label="Сохранить настройки">${glyph('e75e','btn__icon')}</button>${closeButton('data-action="cancel-settings"','Закрыть настройки','pe__close')}</div></div><div class="pg-scroll" data-scene="${scene}" role="region" aria-label="Параметры вопроса"><div class="pe__body">${mainSettings()}<div id="config-message"></div></div></div>${commands?`<div class="pg-bottom">${commands}</div>`:''}</div>`;
  autoGrow();renderConfigError();layoutOptionalFooter();
  const scroll=root.querySelector('.pg-scroll');scroll.scrollTop=scrollTop;
  scroll.addEventListener('scroll',refreshPgGeometry,{passive:true});refreshPgGeometry();
  if(typeof ResizeObserver!=='undefined'){
   pgObserver=new ResizeObserver(refreshPgGeometry);pgObserver.observe(scroll);pgObserver.observe(scroll.firstElementChild);
   const foot=$('.pg-footer');if(foot){let prev=foot.clientWidth;footerObserver=new ResizeObserver(()=>{if(foot.clientWidth!==prev){prev=foot.clientWidth;layoutOptionalFooter();refreshPgGeometry();}});footerObserver.observe(foot);}
  }
}
function renderConfigError(){syncResetButton();const el=$('#config-message');if(el){const err=state.example==='first'&&!profile().configAttempted[state.type]?'':checkConfig(state.type,current());el.innerHTML=err?`<div class="pg-note error" style="padding:3px 12px 5px">${esc(err)}</div>`:'';}}

const displayPoints=n=>String(n).replace('.',',');
function feedback(result){
 if(!result)return '';
 if(['correct','incorrect','reviewed'].includes(result.kind)){
  const outcome=result.outcome??{name:result.kind==='correct'?'Правильно':'Неправильно',color:result.kind==='correct'?'green':'red'};
  return `<div class="runtime-message outcome-feedback outcome-color-${outcome.color}">${indicatorMarkup(outcome)}<span>${esc(outcome.name)}, ${displayPoints(result.points)} из ${displayPoints(result.max)} баллов</span></div>`;
 }
 if(result.kind==='manual')return `<div class="runtime-message wait">${icon('info',17)}<span>Ожидает ручной проверки<br><span style="font-size:12px">Макс. балл: ${displayPoints(result.max)}</span></span></div>`;
 if(result.kind==='skipped')return `<div class="runtime-message wait">${icon('info',17)}<span>Ответ не дан</span></div>`;
 if(result.kind==='config')return `<div class="field-error">${esc(result.message)}</div>`;
 return '';
}
function contextOpen(){return state.context==='assignment'?`<div class="test-context"><div class="context-top"><span>Контрольная работа</span><span>Вопрос 1 из 5</span></div><div class="context-name">Проверка знаний</div><div class="context-nav">${[1,2,3,4,5].map(n=>`<span class="question-number ${n===1?'active':''}">${n}</span>`).join('')}</div><div class="context-foot"><span>Раздел 1</span><span>Демо задания</span></div></div>`:'';}
function widgetToolbar(){
 const moreOpen=state.toolbarMenu==='actions';
 return `<div class="widget-toolbar tb tb--style-info">
  <button type="button" class="tb__btn tb-back" data-action="toolbar-back" aria-label="Свернуть настройки" title="Свернуть настройки" ${state.pgOpen?'':'disabled'}>${glyph('e9a9','tb__icon')}</button>
  <div class="toolbar-type-wrap">${toolbarType(state.type)}</div>
  <button type="button" class="tb__btn" data-action="open-settings" aria-label="Настроить" title="Настроить">${glyph('e75d','tb__icon')}</button>
  <button type="button" class="tb__btn tb__btn--delete" data-action="delete-widget" aria-label="Удалить виджет" title="Удалить виджет">${glyph('eb72','tb__icon')}</button>
  <button type="button" class="tb__btn" data-action="toolbar-menu" aria-label="Другие действия" title="Другие действия" aria-expanded="${moreOpen}">${glyph('eab4','tb__icon')}</button>
  ${moreOpen?`<div class="toolbar-menu actions-menu ui-menu"><div class="ui-menu__list"><button class="ui-menu__item" data-action="reset-settings">Сбросить настройки</button><button class="ui-menu__item" data-action="clear-answer">Очистить ответ</button></div></div>`:''}
 </div>`;
}
function learnerCommands(c){
 if(isLocked())return '';
 const button=(action,label,glyph,attrs='')=>`<button type="button" class="answer-command" data-action="${action}" aria-label="${label}" title="${label}" ${attrs}>${icon(glyph,18)}</button>`;
 const comment=c.optional.includes('comment')?button('toggle-answer-comment','Комментировать','comment',`aria-expanded="${answerExtras().commentOpen}"`):'';
 const attach=c.optional.includes('answerFiles')?button('attach-answer-file','Приложить файл к ответу','clip'):'';
 return comment||attach?`<span class="answer-commands">${comment}${attach}</span>`:'';
}
function learnerDetails(c){
 const extras=answerExtras(),locked=isLocked();
 const showComment=c.optional.includes('comment')&&(locked?Boolean(extras.comment.trim()):extras.commentOpen);
 const comment=showComment?`<textarea id="learner-comment" class="answer-comment" rows="2" placeholder="Комментарий" aria-label="Комментарий" ${locked?'readonly':''}>${esc(extras.comment)}</textarea>`:'';
 const files=c.optional.includes('answerFiles')?extras.files:[];
 const fileRows=files.map((file,i)=>`<div class="attachment-file"><button type="button" class="attachment-name" data-open-answer-file="${i}" title="${esc(file.name)}">${esc(file.name)}</button><span class="attachment-size">${fileSize(file.size)}</span>${locked?'':closeButton(`data-remove-answer-file="${i}"`,`Убрать файл ${file.name}`)}</div>`).join('');
 return comment+(fileRows?`<div class="answer-files materials-list" role="group" aria-label="Файлы ответа">${fileRows}</div>`:'');
}
function renderWidget(){
 syncResetButton();
 const popup=$('#learner-hint');popup.hidden=true;
 pruneFiles();const c=current(), root=$('#widget-preview');
 const widthClass=state.device==='phone'?'phone':'';
 if(profile().deleted[state.type]){root.innerHTML=`<div class="widget-size ${widthClass}"><div class="widget-placeholder">Виджет удалён<button class="btn btn--link btn--style-link btn--size-m" data-action="restore-widget">${glyph('e95d','btn__icon')}<span class="btn__caption">Добавить виджет</span></button></div></div>`;renderActions();return;}
 const visible=isVisible(c,state.condition), rt=(state.view==='result'||state.view==='reference')?evaluateReview(state.type,c,value(),profile().review[state.type],state.condition):null;
 const invalid=state.showValidation||rt?.kind==='invalid'?(validateAnswer(state.type,c,value())):null;
 const hint=c.tooltip?`<button type="button" class="hint-btn" aria-label="Всплывающая подсказка" data-action="hint" aria-expanded="${state.hint}" ${state.hint?'aria-describedby="learner-hint"':''}>${icon('info',17)}</button>`:'';
 root.innerHTML=`<div class="widget-size ${widthClass}">${contextOpen()}${widgetToolbar()}${visible?`<article class="widget wg"><div class="wg__content widget-content"><h2 class="widget-title"><span class="question-label ${!c.title.trim()?'question-placeholder':''}">${esc(c.title||'Текст вопроса')}${c.required?'<span class="required-star">*</span>':''}</span>${hint}</h2>${c.description?`<div class="widget-description">${esc(c.description)}</div>`:''}${renderMaterials(c.materials)}<div class="input input--size-xl answer-input"><div class="input__body"><div id="answer-line" class="input__field answer-line ${isLocked()?'readonly':''} ${invalid&&!invalid.ok?'invalid':''}"><input type="text" class="input__control" id="learner-answer" aria-label="Ответ ученика" placeholder="Введите ответ" value="${esc(value())}" ${isLocked()?'readonly':''} ${isNumber()?`inputmode="${c.format==='integer'?'numeric':'decimal'}"`:''} autocomplete="off">${isNumber()&&c.unit?`<span class="answer-unit">${esc(c.unit)}</span>`:''}${learnerCommands(c)}</div></div></div><div id="runtime-validation">${invalid&&!invalid.ok?`<div class="field-error">${esc(invalid.error)}</div>`:''}</div>${learnerDetails(c)}${feedback(rt)}${state.view==='reference'&&rt?.kind!=='manual'&&c.mode==='auto'&&c.answers.filter(Boolean).length?`<div class="reference-value"><span>Правильный ответ</span><span>${esc(c.answers.filter(Boolean).join(' / '))}${isNumber()&&c.unit?' '+esc(c.unit):''}</span></div>`:''}</div></article>`:'<div class="widget-placeholder">Виджет скрыт по условию видимости.</div>'}</div>`;
 if(state.hint&&visible&&c.tooltip){
  popup.textContent=c.tooltip;
  popup.hidden=false;
  positionHint();
 }
 renderActions();
}
function positionHint(){
 const popup=$('#learner-hint'),trigger=$('.hint-btn');
 if(popup.hidden||!trigger)return;
 const anchor=trigger.getBoundingClientRect(),panel=$('.demo-left').getBoundingClientRect(),card=trigger.closest('.widget').getBoundingClientRect();
 const vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
 popup.style.visibility=anchor.bottom<Math.max(0,panel.top)||anchor.top>Math.min(vh,panel.bottom)?'hidden':'visible';
 const left=Math.max(8,card.left+8),right=Math.min(vw-8,card.right-8);
 popup.style.maxWidth=Math.min(280,Math.max(1,right-left))+'px';
 const below=Math.max(0,vh-anchor.bottom-12),above=Math.max(0,anchor.top-12);
 popup.style.maxHeight=Math.max(above,below)+'px';
 const height=popup.offsetHeight;
 popup.style.left=Math.max(left,Math.min(anchor.left,right-popup.offsetWidth))+'px';
 popup.style.top=(height<=below||below>=above?anchor.bottom+4:anchor.top-height-4)+'px';
}
function reviewControls(){
 const c=current();
 if(!['result','reference'].includes(state.view)||evaluate(state.type,c,value(),state.condition).kind!=='manual')return '';
 const review=profile().review[state.type],max=questionPoints(c),list=effectiveOutcomes(c);
 return `<div class="review-controls"><span class="action-label">Демонстрация работы проверяющего</span><div class="review-criteria" role="radiogroup" aria-label="${usesCriteria(c)?'Критерий выполнения':'Результат проверки'}">${list.map(item=>`<button type="button" class="review-criterion" data-review-percent="${esc(item.percent)}" role="radio" aria-checked="${String(review?.percent)===String(item.percent)}"><span class="review-criterion-radio"></span>${indicatorMarkup(item)}<span class="review-criterion-text"><strong>${esc(item.name)}</strong>${usesCriteria(c)?`<span>${esc(item.condition)}</span>`:''}</span><span class="review-criterion-score">${usesCriteria(c)?esc(item.percent)+'%':''}<small>${manualPoints(max,Number(item.percent))} из ${displayPoints(max)} баллов</small></span></button>`).join('')}</div></div>`;
}
function submitReview(percent){
 const c=current(),base=evaluate(state.type,c,value(),state.condition);
 if(base.kind!=='manual'||!effectiveOutcomes(c).some(item=>String(item.percent)===String(percent)))return;
 profile().review[state.type]={percent:String(percent)};
 state.view='result';renderWidget();renderSystem();
}
function renderActions(){
 const visible=isVisible(current(),state.condition), disabled=!visible||profile().deleted[state.type];
 const notConfigured=!!checkConfig(state.type,current());
 const status=notConfigured?'Заполните параметры вопроса в PropertyGrid.':!isLocked()?'Введите ответ и проверьте результат.':state.view==='readonly'?'Ответ доступен только для чтения.':state.view==='result'?'Демонстрация результата проверки.':'Демонстрация результата с эталоном.';
 $('#demo-actions').innerHTML=`<div class="demo-actions ${state.device==='phone'?'phone':''}"><span class="action-label">Демонстрация проверки</span><button class="btn btn--outlined btn--style-primary btn--size-xl" data-action="check-answer" ${disabled||notConfigured?'disabled':''}>Проверить ответ</button><button class="btn btn--outlined btn--style-default btn--size-xl" data-action="clear-answer" ${disabled?'disabled':''}>Очистить</button><span class="status">${status}</span>${disabled?'':reviewControls()}</div>`;
}
function systemOption(key,val,t){return `<button type="button" class="system-option df-radio ${state[key]===val?'is-on':''}" data-system="${key}" data-value="${val}" role="radio" aria-checked="${state[key]===val}"><span class="df-radio__box"></span><span class="df-radio__text">${esc(t)}</span></button>`;}
const block=(title,body)=>`<div class="df-group">${esc(title)}</div><div class="df-options" role="radiogroup" aria-label="${esc(title)}">${body}</div>`;
function renderSystem(){
 $('#system').innerHTML=`<div class="df-panel__top"><section class="df-card df-card--scen">`
 +block('Заполненность',systemOption('example','first','Первый вход')+systemOption('example','typical','Типовая')+systemOption('example','maximum','Максимальная'))
 +block('Состояние ответа',systemOption('view','unanswered','Без ответа')+systemOption('view','readonly','Ответ сдан')+systemOption('view','result','Результат')+systemOption('view','reference','Результат и эталон'))
 +typePanel(state.type)
 +block('КОНТЕКСТ',systemOption('context','isolated','Отдельный виджет')+systemOption('context','assignment','В контексте задания'))
 +(usesVisibilityCondition(current())?`<div class="df-group">УСЛОВИЕ ВИДИМОСТИ</div><div class="df-options"><label class="checkbox checkbox--outlined conditional-control"><input type="checkbox" class="checkbox__input" data-condition ${state.condition?'checked':''}><span class="checkbox__box" aria-hidden="true"></span><span class="checkbox__caption">Условие выполнено</span></label></div>`:'')
 +`</section></div><div class="df-card df-card--bottom"><div class="df-options system-note">Изменения в PropertyGrid сразу отображаются в демо. Смените тип вопроса, чтобы проверить другой виджет.</div></div>`;
 restoreTypePanel($('#system'));
}
function renderAll(){renderWidget();renderSettings();renderSystem();}
function onSettingChange(key,val,redraw=false){
  if(key==='mode'||key==='manualAssessment'){if(current()[key]!==val)criterionEdits.delete(current());current()[key]=val;profile().review[state.type]=null;}else if(key==='difficulty'){
   if(!setDifficultyChoice(current(),val))return;
  }else if(key==='normalizeSpaces'){current().trim=val;current().collapse=val;}else current()[key]=val;
  if(key==='tooltip')state.hint=false;
  if(redraw){state.choice=null;renderSettings();}else{renderConfigError();autoGrow();}
  renderWidget();if(key==='visibility'||key==='visibilityFormula')renderSystem();
}
function closePopups(){state.options=false;state.limitMenu=null;state.choice=null;state.toolbarMenu=false;state.attachMenu=false;}
function switchQuestionType(v){
 if(!Object.hasOwn(TYPES,v))return;
 state.type=v;state.pgOpen=!profile().deleted[v];prepareAnswerState();state.hint=false;state.showValidation=false;closePopups();renderAll();
}

function numericAnswerInput(el){return isNumber()&&el.matches('[data-answer-idx],[data-alternatives]');}
function candidateAllowed(el,value){return isNumericDraft(value,current().format,el.matches('[data-alternatives]'));}
function numericInputNotice(){toast('Введите только числа; варианты разделяйте запятыми.');}
document.addEventListener('beforeinput',e=>{
 const el=e.target;if(!numericAnswerInput(el)||!e.inputType?.startsWith('insert'))return;
 const fragment=e.data??e.dataTransfer?.getData('text/plain')??(e.inputType==='insertLineBreak'?'\n':null);
 if(fragment===null)return; // Autofill/IME fallback is checked again on input.
 const start=el.selectionStart??el.value.length,end=el.selectionEnd??start;
 const candidate=el.value.slice(0,start)+fragment+el.value.slice(end);
 if(!candidateAllowed(el,candidate)){e.preventDefault();if(e.inputType==='insertFromPaste')numericInputNotice();}
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(numericAnswerInput(el)&&!candidateAllowed(el,el.value)&&!e.inputType?.startsWith('delete')){
  const old=el.matches('[data-alternatives]')?current().alternativesText:current().answers[Number(el.dataset.answerIdx)]??'';
  const caret=Math.max(0,Math.min(old.length,el.selectionStart??old.length));el.value=old;el.setSelectionRange?.(caret,caret);numericInputNotice();return;
 }
 if(el.matches('[data-icon-search]')){iconQuery=el.value;refreshIconPicker();return;}
 if(el.matches('[data-unit-search]')){$('#unit-catalog-results').innerHTML=unitCatalogResults(el.value);return;}
 if(isNumber()&&el.matches('[data-alternatives]')){
  const normalized=normalizeNumericAlternativesDraft(el.value);
  if(normalized!==el.value){const caret=numericAlternativeCaret(el.value,normalized,el.selectionStart??el.value.length);el.value=normalized;el.setSelectionRange?.(caret,caret);}
 }
 if(el.id==='learner-comment'&&!isLocked()){answerExtras().comment=el.value;return;}
 if(el.id==='learner-answer'){
  profile().runtime[state.type]=el.value;profile().review[state.type]=null;state.showValidation=false;
  $('#answer-line')?.classList.remove('invalid');const v=$('#runtime-validation');if(v)v.innerHTML='';return;
 }
 if(el.matches('[data-dialog-setting]')){const key=el.dataset.dialogSetting;onSettingChange(key,el.value);const inline=$(`.pg [data-setting="${key}"]`);if(inline)inline.value=el.value;autoGrow();renderFormulaStatus($('#formula-dialog dialog')?.dataset.formulaId);return;}
 if(el.matches('[data-custom-points]')){current().customPoints=el.value;syncPointEditor();syncOutcomeUI();renderConfigError();renderWidget();return;}
 if(el.matches('[data-edit-name],[data-criterion-percent],[data-criterion-condition]')){
  const edit=currentCriterionEdit();if(!edit)return;
  const key=el.hasAttribute('data-edit-name')?'name':el.hasAttribute('data-criterion-percent')?'percent':'condition';
  edit.items[edit.index][key]=el.value;
  if(key==='name')el.closest('.criterion-edit-title').querySelector('span').textContent=el.value||el.placeholder;
  $('[data-criterion-error]').hidden=true;syncResetButton();autoGrow();return;
 }
 if(el.matches('[data-setting]')&&el.type!=='checkbox'){onSettingChange(el.dataset.setting,el.value);return;}
 if(el.matches('[data-answer-idx]')){current().answers[Number(el.dataset.answerIdx)]=el.value;renderConfigError();renderWidget();return;}
 if(el.matches('[data-alternatives]')){const c=current();c.alternativesText=el.value;c.answers=[c.answers[0]??'',...parseAlternatives(el.value).values];renderConfigError();autoGrow();renderWidget();return;}
});
document.addEventListener('focusin',e=>{
 if(e.target.matches('[data-new-criterion-name]'))openCriterion();
});
document.addEventListener('focusout',e=>{
 const el=e.target;if(!isNumber()||!el.matches('[data-alternatives]')||!candidateAllowed(el,el.value))return;
 const normalized=normalizeNumericAlternativesDraft(el.value,true);
 if(normalized!==el.value){el.value=normalized;const c=current();c.alternativesText=normalized;c.answers=[c.answers[0]??'',...parseAlternatives(normalized).values];renderConfigError();renderWidget();}
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='answer-file-picker'){
  if(answerPickerTarget===answerExtras()&&!isLocked()&&current().optional.includes('answerFiles')){
   answerPickerTarget.files.push(...localAttachments(el.files));renderWidget();
   $('[data-action="attach-answer-file"]')?.focus();
  }
  answerPickerTarget=null;el.value='';return;
 }
 if(el.id==='attachment-picker'){const target=pickerTarget||current();addFiles(el.files,target);el.value='';pickerTarget=null;return;}
 if(el.matches('input[type="checkbox"][data-setting]'))onSettingChange(el.dataset.setting,el.checked);
 if(el.matches('[data-condition]')){state.condition=el.checked;renderWidget();}
});
document.addEventListener('keydown',e=>{
 if($('#material-viewer dialog[open]')){
  if(e.key==='Escape'){e.preventDefault();closeViewer();}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){if(!e.target.closest('video,audio,object')){e.preventDefault();navigateViewer(e.key==='ArrowLeft'?-1:1);}}return;
 }
 if($('#attachment-dialog dialog[open]'))return;
 if($('#unit-dialog dialog[open]')){if(e.target.matches('[data-custom-unit]')&&e.key==='Enter'){e.preventDefault();applyCustomUnit();}return;}
 const source=e.target.closest('[data-source],[data-recent-material]'),attach=e.target.closest('[data-action="attachment-menu"]');
 if(attach&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();closePopups();state.attachMenu=true;renderSettings();$('[data-source]')?.focus();return;}
 if(source&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const items=[...document.querySelectorAll('[data-source],[data-recent-material]')],i=items.indexOf(source);items[e.key==='Home'?0:e.key==='End'?items.length-1:e.key==='ArrowDown'?(i+1)%items.length:(i+items.length-1)%items.length]?.focus();return;}
 if(e.key==='Escape'&&state.attachMenu){e.preventDefault();state.attachMenu=false;renderSettings();$('[data-action="attachment-menu"]')?.focus();return;}
 const trigger=e.target.closest('[data-choice]'), option=e.target.closest('.choice-menu .option');
 if(currentCriterionEdit()&&e.target.closest('.criterion-detail')&&!state.choice){
  if(e.key==='Escape'){e.preventDefault();finishCriterion(false);return;}
  if(e.key==='Enter'&&(e.target.matches('[data-edit-name],[data-criterion-percent]')||(e.ctrlKey&&e.target.matches('[data-criterion-condition]')))){e.preventDefault();finishCriterion(true);return;}
 }
 if(e.target.matches('[data-custom-unit]')&&e.key==='Enter'){e.preventDefault();applyCustomUnit();return;}
 if(trigger&&['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault();const id=trigger.dataset.choice;state.choice=id;state.options=false;state.limitMenu=null;renderSettings();
  const menu=$(`#choice-${id}`);(menu?.querySelector('.selected')||menu?.querySelector('.option'))?.focus();return;
 }
 if(option&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
  e.preventDefault();const opts=[...option.parentElement.querySelectorAll('.option')];const i=opts.indexOf(option);
  opts[e.key==='Home'?0:e.key==='End'?opts.length-1:e.key==='ArrowDown'?(i+1)%opts.length:(i+opts.length-1)%opts.length]?.focus();return;
 }
 if(e.key==='Enter'&&e.target.id==='learner-answer'&&!isLocked()){e.preventDefault();doCheck();}
 if(e.key==='Escape'){if(state.choice||state.options||state.limitMenu||state.toolbarMenu||state.hint){const id=state.choice, toolbar=state.toolbarMenu;closePopups();state.hint=false;renderSettings();renderWidget();if(toolbar)$('[data-action="toolbar-'+(toolbar==='type'?'type':'menu')+'"]')?.focus();if(id)$(`[data-choice="${id}"]`)?.focus();}}
});
function applyCustomUnit(){const val=$('#unit-dialog [data-custom-unit]')?.value.trim();if(val)chooseUnit(val);else toast('Введите единицу измерения.');}
function doCheck(){
 const r=evaluate(state.type,current(),value(),state.condition);
 if(r.kind==='invalid'){state.showValidation=true;state.view='unanswered';renderWidget();renderSystem();$('#learner-answer')?.focus();return;}
 if(r.kind==='config'){profile().configAttempted[state.type]=true;toast('Уточните настройки вопроса');renderConfigError();return;}
 if(r.kind==='hidden')return;
 profile().review[state.type]=null;state.showValidation=false;state.view='result';renderWidget();renderSystem();
}
document.addEventListener('paste',e=>{
 if(!e.target.closest('#paste-zone'))return;
 e.preventDefault();const files=Array.from(e.clipboardData?.files||[]);
 if(!files.length){const text=e.clipboardData?.getData('text/plain');if(text)files.push(new File([text],'Текст из буфера.txt',{type:'text/plain'}));}
 if(files.length){const target=pasteTarget||current();closeSourceDialog();const added=addFiles(files,target);clipboardRecent=[...added,...clipboardRecent].slice(0,8);}else toast('В буфере нет доступного файла или текста');
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='link-form')return;
 e.preventDefault();const url=validLink($('#link-value').value);
 if(!url){$('#link-error').textContent='Укажите корректный адрес http:// или https://';return;}
 const target=pasteTarget||current();target.materials.push({kind:'link',name:url,size:0,url,mime:''});closeSourceDialog();renderSettings();renderWidget();toast('Ссылка прикреплена');
});
document.addEventListener('click',e=>{
 const jumpField=e.target.closest('.pg-jump-right .pg-editor');if(jumpField&&!e.target.closest('input,textarea,button'))jumpField.querySelector('.input__control')?.focus();
 if(state.attachMenu&&!e.target.closest('.attachment-menu-anchor')){
  state.attachMenu=false;$('#attachment-menu')?.remove();$('[data-action="attachment-menu"]')?.setAttribute('aria-expanded','false');
 }
 if((state.options||state.limitMenu)&&!e.target.closest('.pg-option-menu,.pg-footer')){
  document.querySelectorAll('.pg-option-menu').forEach(el=>el.remove());state.options=false;state.limitMenu=null;
  document.querySelectorAll('.pg-footer [aria-expanded]').forEach(el=>{el.setAttribute('aria-expanded','false');el.classList.remove('is-hover');});
 }
 if(state.choice&&!e.target.closest('.pg-select-wrap')){
  const trigger=$(`[data-choice="${state.choice}"]`);
  trigger?.closest('.combobox')?.classList.remove('is-open');trigger?.setAttribute('aria-expanded','false');trigger?.removeAttribute('aria-controls');
  $(`#choice-${state.choice}`)?.remove();state.choice=null;
 }
 if(state.toolbarMenu&&!e.target.closest('.widget-toolbar')){
  state.toolbarMenu=false;$('.widget-toolbar .toolbar-menu')?.remove();document.querySelectorAll('.widget-toolbar [aria-expanded]').forEach(el=>el.setAttribute('aria-expanded','false'));
 }
 const btn=e.target.closest('button');
 if(btn){
  if(btn.dataset.reviewPercent!==undefined){submitReview(btn.dataset.reviewPercent);return;}
  if(btn.dataset.unitPick!==undefined){chooseUnit(btn.dataset.unitPick);return;}
  if(btn.dataset.iconCategory){iconCategory=btn.dataset.iconCategory;iconQuery='';const search=$('[data-icon-search]');if(search)search.value='';refreshIconPicker();return;}
  if(btn.dataset.outcomeIcon!==undefined){
   const id=state.choice,i=Number(btn.dataset.outcomeIcon),list=currentCriterionEdit()?.items;
   if(list?.[i]&&validOutcomeIcon(btn.dataset.value))list[i].icon=btn.dataset.value;
   closePopups();renderSettings();renderWidget();if(id)$('[data-choice="'+id+'"]')?.focus();return;
  }
  if(btn.hasAttribute('data-new-criterion-icon')){openCriterion(null,true);return;}
  if(btn.dataset.editCriterion!==undefined){openCriterion(Number(btn.dataset.editCriterion));return;}
  if(btn.hasAttribute('data-open-answer-file')){openViewer(Number(btn.dataset.openAnswerFile),btn,answerExtras().files,'Файл ответа');return;}
  if(btn.hasAttribute('data-remove-answer-file')&&!isLocked()){
   answerExtras().files.splice(Number(btn.dataset.removeAnswerFile),1);renderWidget();$('[data-action="attach-answer-file"]')?.focus();return;
  }
  if(btn.dataset.openMaterial!==undefined){openViewer(Number(btn.dataset.openMaterial),btn);return;}
  if(btn.dataset.viewerNav!==undefined){navigateViewer(Number(btn.dataset.viewerNav));return;}
  if(btn.dataset.recentMaterial!==undefined){
   const item=clipboardRecent[Number(btn.dataset.recentMaterial)];if(item&&!current().materials.some(m=>m.url===item.url)){current().materials.push({...item});toast('Материал прикреплён');}else toast('Материал уже прикреплён');
   closePopups();renderSettings();renderWidget();$('[data-action="attachment-menu"]')?.focus();return;
  }
  if(btn.dataset.source){const source=btn.dataset.source;state.attachMenu=false;renderSettings();if(source==='computer')chooseFiles();else openSourceDialog(source);return;}
  if(btn.dataset.sourcePicker){const source=btn.dataset.sourcePicker;closeSourceDialog();chooseFiles(source);return;}
  if(btn.dataset.system){
   const k=btn.dataset.system,v=btn.dataset.value;
   if(k==='example'&&CONFIG_VIEWS.includes(v)){
    if(state.example===v)return;
    if(v==='maximum'&&state.example!==v)state.condition=true;
    state.example=v;state.pgOpen=!profile().deleted[state.type];prepareAnswerState();
    state.showValidation=false;state.hint=false;closePopups();renderAll();return;
   }
   if(k==='view'&&ANSWER_VIEWS.includes(v)){
    state.view=v;prepareAnswerState();
    state.showValidation=false;state.hint=false;closePopups();renderAll();return;
   }
   state[k]=v;state.showValidation=false;state.hint=false;renderWidget();renderSystem();return;
  }
  if(btn.dataset.addProp){addOptional(btn.dataset.addProp,btn.dataset.optionValue);return;}
  if(btn.dataset.removeProp){removeOptional(btn.dataset.removeProp);return;}
  if(btn.dataset.expandFormula){openFormula(btn.dataset.expandFormula);return;}
  if(btn.dataset.choice){const id=btn.dataset.choice;if(id.startsWith('outcome-color-')&&state.choice!==id){iconQuery='';iconCategory='featured';}state.choice=state.choice===id?null:id;state.options=false;state.limitMenu=null;renderSettings();$(`[data-choice="${id}"]`)?.focus();return;}
  if(btn.dataset.set){const id=state.choice,key=btn.dataset.set,val=btn.dataset.value;state.choice=null;onSettingChange(key,val,true);if(key==='difficulty'&&val==='custom'){$('[data-custom-points]')?.focus();$('[data-custom-points]')?.select();}else if(id)$('[data-choice="'+id+'"]')?.focus();return;}
  if(btn.dataset.deleteMaterial!==undefined){current().materials.splice(Number(btn.dataset.deleteMaterial),1);renderSettings();renderWidget();return;}
  const a=btn.dataset.action;
  if(a){
   switch(a){
    case 'close-formula':closeFormula();break;
    case 'open-settings':state.pgOpen=true;closePopups();renderAll();break;
    case 'toggle-options':state.options=!state.options;state.limitMenu=null;state.choice=null;renderSettings();break;
    case 'close-options':state.options=false;state.limitMenu=null;renderSettings();break;
    case 'nested-options':
    case 'direct-options':{const placement=a==='nested-options'?'nested':'direct',id=btn.dataset.optionGroup;state.limitMenu=state.limitMenu?.id===id&&state.limitMenu?.placement===placement?null:{id,placement};if(placement==='direct')state.options=false;state.choice=null;renderSettings();$('.pg-limit-menu .pg-limit-item')?.focus();break;}
    case 'save-custom-unit':applyCustomUnit();break;
    case 'show-all-units':showUnitCatalog();break;
    case 'close-unit-catalog':closeUnitCatalog();break;
    case 'close-unit-menu':{const id=state.choice;state.choice=null;renderSettings();if(id)$('[data-choice="'+id+'"]')?.focus();break;}
    case 'close-icon-picker':{const id=state.choice;state.choice=null;renderSettings();if(id)$('[data-choice="'+id+'"]')?.focus();break;}
    case 'apply-criterion':finishCriterion(true);break;
    case 'cancel-criterion':finishCriterion(false);break;
    case 'delete-criterion':deleteCriterion();break;
    case 'attachment-menu':{const open=!state.attachMenu;closePopups();state.attachMenu=open;renderSettings();$('[data-action="attachment-menu"]')?.focus();break;}
    case 'close-viewer':closeViewer();break;
    case 'close-source':closeSourceDialog();break;
    case 'reset-settings':profile().review[state.type]=null;profile().draft[state.type]=baseConfig();if(state.example==='maximum')state.condition=true;profile().configAttempted[state.type]=false;state.hint=false;state.showValidation=false;closePopups();renderAll();toast('Настройки по умолчанию восстановлены');break;
    case 'revert-settings':if(settingsDirty()){profile().draft[state.type]=clone(profile().saved[state.type]);profile().configAttempted[state.type]=false;state.hint=false;state.showValidation=false;closePopups();renderAll();toast('Изменения сброшены');$('[data-action="save-settings"]')?.focus();}break;
    case 'save-settings':{if(currentCriterionEdit()&&!finishCriterion(true))return;const err=checkConfig(state.type,current());if(err){profile().configAttempted[state.type]=true;renderConfigError();toast(err);return;}profile().saved[state.type]=clone(current());state.pgOpen=false;closePopups();renderAll();toast('Настройки сохранены');break;}
    case 'cancel-settings':profile().draft[state.type]=clone(profile().saved[state.type]);profile().configAttempted[state.type]=false;state.pgOpen=false;closePopups();renderAll();break;
    case 'delete-widget':profile().deleted[state.type]=true;state.pgOpen=false;closePopups();renderAll();break;
    case 'restore-widget':profile().deleted[state.type]=false;state.pgOpen=true;renderAll();break;
    case 'toolbar-back':state.pgOpen=false;closePopups();renderAll();$('[data-action="open-settings"]')?.focus();break;
    case 'toolbar-menu':{const open=state.toolbarMenu!=='actions';closePopups();state.toolbarMenu=open?'actions':false;renderWidget();$('[data-action="toolbar-menu"]')?.focus();break;}
    case 'hint':state.hint=!state.hint;renderWidget();$('.hint-btn')?.focus({preventScroll:true});break;
    case 'check-answer':closePopups();renderSettings();doCheck();break;
    case 'toggle-answer-comment':
     if(isLocked())return;
     answerExtras().commentOpen=!answerExtras().commentOpen;renderWidget();
     ($('#learner-comment')||$('[data-action="toggle-answer-comment"]'))?.focus();break;
    case 'attach-answer-file':
     if(isLocked())return;
     answerPickerTarget=answerExtras();$('#answer-file-picker').click();break;
    case 'clear-answer':profile().extras[state.type]=emptyExtras();profile().review[state.type]=null;profile().runtime[state.type]='';state.view='unanswered';state.showValidation=false;state.toolbarMenu=false;renderWidget();renderSystem();$('#learner-answer')?.focus();break;
   }return;
  }
 }
 if(!e.target.closest('.pg-option-menu,.pg-footer,.pg-select-wrap')&&(state.choice||state.options||state.limitMenu)){state.choice=null;state.options=false;state.limitMenu=null;renderSettings();}
 if(!e.target.closest('.hint-btn,#learner-hint')&&state.hint){state.hint=false;renderWidget();}
 if(!e.target.closest('.widget-toolbar')&&state.toolbarMenu){state.toolbarMenu=false;renderWidget();}
});
renderAll();
if(document.fonts?.ready)document.fonts.ready.then(()=>{layoutOptionalFooter();refreshPgGeometry();});
window.addEventListener('resize',()=>{autoGrow();layoutOptionalFooter();refreshPgGeometry();});
$('.layout').addEventListener('scroll',refreshPgGeometry,{passive:true});
window.addEventListener('resize',positionHint);
document.addEventListener('scroll',positionHint,{capture:true,passive:true});

import {mountBank} from './question-bank.mjs';
mountBank(switchQuestionType);
