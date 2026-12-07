import {byId,manualOnly,optNames,keyList,choiceCountLimits,choicePresentation,optionChoice,singleChoice,multipleChoice,truthButtons,fileLimitDefaults} from './question-catalog.mjs';
import {words,orderedChoices,choiceOrder,assessmentCriteria} from './question-model.mjs';
import {DIFFICULTIES} from './logic.mjs';
import {
  esc as h, cloud, row as propertyRow, rows as propertyRows, heading, pgInput, pgChoice,
  criterionSummary, criterionDivider, resetButton, closeButton, panelHeader, pgOutcomeIcon, indicatorMarkup, glyph as kitGlyph
} from './pg-kit.mjs';
import {lengthOptions, lengthUnitLabel, essayLengthUnit, hasEssayLimit} from './text-length.mjs';
export {h};
export const act=(action,label,content,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-b="'+action+'" aria-label="'+h(label)+'" title="'+h(label)+'" '+attrs+'>'+content+'</button>';
export const glyph=(code)=>'<i class="kit-icon" aria-hidden="true">&#x'+code+';</i>';
export const criterionIcon = item => indicatorMarkup(outcomeSpec(item));

function input(path, value, label, opts = {}) {
  const numeric = Boolean(opts.inputmode);
  return pgInput(path, {value, label, attr: 'data-path="'+h(path)+'"'+(numeric?' data-number':''), ...opts});
}

function select(u, path, value, label, options, config = {}) {
  const items = options.map(option => Array.isArray(option) ? option : [option, option]);
  return pgChoice(path, items, label, {selected:value, open:u.choice===path, idPrefix:'bank-choice-', ...config});
}

function checkbox(label, attrs, value) {
  return '<label class="checkbox checkbox--outlined"><input type="checkbox" class="checkbox__input" '+attrs+' aria-label="'+h(label)+'" '+(value?'checked':'')+'><span class="checkbox__box" aria-hidden="true"></span></label>';
}

function field(u, label, path, value, type='text', options = []) {
  if(type==='check') return propertyRow(label, checkbox(label, 'data-path="'+h(path)+'"', value));
  if(type==='select') return propertyRow(label, select(u,path,value,label,options));
  return propertyRow(label, input(path,value,label,{multiline:type==='area', minRows:1,
    inputmode:type==='number'?'decimal':undefined, width:type==='number'?88:undefined}));
}

const key=['Эталон','key'],name=['Название','label'], rows=['Строки','rows'],columns=['Столбцы','cols'];
const choice=[name,['Переменная варианта','variable']];
export const tables={
 single:[['Варианты','items',choice]],multi:[['Варианты','items',choice]],
 calculated:[['Переменные','vars',[name,['От','min','number'],['До','max','number'],['Шаг','step','number']]]],
 matrix:[[...columns,[name]],[...rows,[name,['Верные столбцы','key','columnKeys']]]],
 match:[['Пары','pairs',[['Левая часть','label'],['Правая часть','key']]]],
 order:[['Правильный порядок','items',[name]]],
 gaps:[['Пропуски','gaps',[name,['Ввод','kind','select',['текст','число','список']],key,['Варианты через |','choices']]]],
 worddrop:[['Карточки и пропуски','gaps',[name,['Текст карточки','key']]]],
 point:[['Области ответа','zones',[]]],markers:[['Маркеры и зоны','zones',[]]],objects:[['Элементы и зоны','zones',[]]] ,
 table:[[...columns,[name]],[...rows,[name,['Значения через |','key'],['Номера полей ввода','editable']]]],
 steps:[['Шаги','steps',[['Задание','label'],['Тип ответа','kind','select',['выбор','текст','число','развёрнутый']],['Варианты через |','choices'],key]]],
 code:[['Тесты','tests',[name,['Вход (JSON)','input','area'],['Результат (JSON)','key','area'],['Скрытый тест','hidden','check']]]],
 algorithm:[['Блоки и переходы','nodes',[name,['Условие перехода','condition'],['Следующий блок / да','target','node'],['Иначе','alt','node']]]],
 tree:[['Узлы','nodes',[name,['Родитель','parent','node']]]],
 diagram:[['Узлы и связи','nodes',[name,['Следующий блок','target','node'],['Ученик вводит название','editLabel','check'],['Ученик задаёт переход','editTarget','check']]]],
 branch:[['Узлы сценария','nodes',[['Ситуация','label']]]]
};
const imageIds=['point','markers','objects','puzzle','sketch'];
const props={
 audio:[['Источник','source','select',['запись или файл','только запись','только файл']],['Форматы','formats'],['Длительность, с','seconds','number'],['Размер файла, МБ','mb','number']],
 calculated:[['Формула','expression'],['Допуск ±','tolerance','number'],['ед. изм.','unit']],
 scale:[['Начало','min','number'],['Конец','max','number'],['Левая подпись','low'],['Правая подпись','high'],['Верно от','from','number'],['Верно до','to','number']],
 matrix:[['Несколько значений в строке','multiple','check']],
 match:[['Лишние ответы через |','extra'],['Повторять правые ответы','reuse','check']],
 gaps:[['Текст с пропусками','passage','area']],highlight:[['Текст','passage','area']],
 steps:[['Разрешить возврат к шагам','back','check']],formula:[['Переменные','variables'],['Область определения','domain'],['Эталон','reference']],
 code:[['Язык','language','select',['JavaScript']],['Шаблон кода','starter','area'],['Эталонный код','reference','area'],['Время на тест, мс','timeout','number']],
 order:[['Другой верный порядок через |','alternative','area']],algorithm:[['Старт','start','start'],['Разрешить циклы','allowCycles','check'],['Эталон','reference','area']],tree:[['Максимальная глубина','depth','number']],
 puzzle:[['Сторона сетки','size','number'],['Поворачивать фрагменты','rotate','check']],
 sketch:[['Эталон','reference','area']],canvas:[['Ширина','width','number'],['Высота','height','number'],['Сетка','grid','check'],['Эталон','reference','area']],
 branch:[['Первый узел','start','start']]
};
props.video=props.audio;props.worddrop=[...props.gaps,['Лишние карточки через |','extra']];
const zn=[name,['Центр X, %','x','number'],['Центр Y, %','y','number'],['Радиус, %','r','number']];
for(const k of ['point','markers','objects'])tables[k][0][2]=zn;
export function getPath(o,path){return path.split('.').reduce((out,k)=>out?.[k],o)}
export function putPath(o,path,value){const parts=path.split('.'),key=parts.pop();let n=o;for(const k of parts)n=n[k];n[key]=value}
export const freshRow=(id,key,c)=>{
 let row={id:'u'+crypto.randomUUID().slice(0,8),label:''};
 const defaults={items:{...(optionChoice(id)?{variable:''}:{}),key:false,chosen:0,otherwise:0,violation:'без нарушения'},rows:id==='table'?{key:c.d.cols.map(()=> '—').join(' | '),editable:'1'}:{key:c.d.cols?.[0]?.id||''},vars:{min:1,max:10,step:1},pairs:{key:''},gaps:{key:'',kind:'текст',choices:''},zones:{x:50,y:50,r:12},nodes:id==='branch'?{options:[{label:'',next:'',points:1},{label:'',next:'',points:0}]}:{parent:'',target:'',editLabel:true,editTarget:false},steps:{kind:'текст',key:'',choices:'',weight:1},tests:{input:'[]',key:'[]',weight:1,hidden:false}};
 return {...row,...defaults[key]};
};
function annotated(c,u,base,[label,key,type,options]) {
  const d=c.d, path=base+'.'+key, value=getPath(c,path);
  if(type==='node'||type==='start') {
    const list=d.nodes.filter(n=>type==='start'||d.allowCycles||n.id!==getPath(c,base+'.id')).map(n=>[n.id,n.label||n.id]);
    return field(u,label,path,value,'select',type==='start'?list:[['',key==='parent'?'корень':'завершение'],...list]);
  }
  if(type==='columnKeys') {
    return d.cols.map(col=>propertyRow(col.label||label,checkbox(label+' · '+col.label,
      'data-colkey="'+h(path)+'" value="'+h(col.id)+'"',keyList(value).includes(col.id)))).join('');
  }
  return field(u,label,path,value,type,options);
}

function editControls(canRemove=true) {
  const remove=canRemove?act('row-remove','Удалить',kitGlyph('e65c','btn__icon'),'btn btn--ghost btn--style-danger btn--icon btn--size-m'):'';
  const save=act('row-save','Применить',kitGlyph('e75e','btn__icon'),'btn btn--filled btn--style-success btn--icon btn--size-m pe__done');
  return '<div class="criterion-commands">'+remove+save+closeButton('data-b="row-cancel"','Отменить правку')+'</div>';
}

export function optionSummary(row,path,sub='') {
 const label=row.label||'Новый пункт';
 return act('row-open',label,'<span>'+h(label)+'</span><small>'+h(sub)+'</small>','bk-summary','data-loc="'+h(path)+'"');
}
const orderModes=[['manual','В заданном порядке'],['asc','По алфавиту А–Я'],['desc','По алфавиту Я–А'],['shuffle','Перемешивать варианты']];
const viewModes=['список','кнопки'];

function correctMarker(id,d,item){
 const single=singleChoice(id,d),type=single?'radio':'checkbox',label='Правильный ответ: '+(item.label||'Новый вариант');
 const attrs='data-option-key="'+h(item.id)+'"';
 if(!single)return '<span class="choice-key">'+checkbox(label,attrs,item.key)+'</span>';
 return `<label class="choice-key df-radio ${item.key?'is-on':''}"><input type="${type}" name="author-correct-option" ${attrs} aria-label="${h(label)}" ${item.key?'checked':''}><span class="df-radio__box" aria-hidden="true"></span></label>`;
}

export function choiceOption(id,c,u,item,i){
 const path='d.items.'+i,open=u.edit===path, label=item.label||'Новый вариант';
 const key=correctMarker(id,c.d,item);
 if(!open){
  const caption=id==='image-choice'?'<img class="choice-thumbnail" src="'+h(item.image)+'" alt=""><span data-choice-label>'+h(label)+'</span>':h(label);
  const title=act('row-open',label,caption,'choice-label','data-loc="'+path+'"');
  const remove=act('drop-choice','Удалить вариант '+label,kitGlyph('e65c','btn__icon'),'choice-delete btn btn--ghost btn--style-danger btn--icon btn--size-m','data-id="'+h(item.id)+'"');
  return `<div class="choice-option" data-choice-item="${h(item.id)}">${key}${title}${remove}</div>`;
 }
 const name=input(path+'.label',item.label,'Название',{placeholder:'Название варианта'});
 const variable=u.editVariable||item.variable
  ? input(path+'.variable',item.variable??'','Переменная варианта',{top:true,topLabel:'Переменная'})
  : act('option-variable','Задать переменную варианта',kitGlyph('e971','btn__icon'),'btn btn--ghost btn--style-label btn--icon btn--size-m');
 const picture=id==='image-choice'?'<div class="choice-picture-edit"><img class="choice-thumbnail" src="'+h(item.image)+'" alt="">'+upload('Заменить изображение','image-option:'+item.id,'image/*')+'</div>':'';
 return `<div class="choice-option is-editing bk-editor" data-choice-item="${h(item.id)}">${key}<div class="choice-name">${name}</div>${picture}<div class="choice-fields">${variable}${editControls()}</div></div>`;
}

function choiceSettings(id,c,u){
 const d=c.d,add=id==='image-choice'?upload('Добавить изображения','image-options','image/*',true,'btn btn--ghost btn--icon btn--size-m choice-add image-add'):act('row-add','Добавить вариант',kitGlyph('e95d','btn__icon'),'btn btn--ghost btn--icon btn--size-m choice-add','data-key="items"');
 const order=select(u,'choiceOrder',choiceOrder(d),'Порядок вариантов',orderModes,{triggerIcon:'e909',active:choiceOrder(d)!=='manual'});
 const header='<div class="choice-list-head">'+heading('Варианты')+add+order+'</div>';
 const indices=new Map(d.items.map((item,i)=>[item,i]));
 const items=orderedChoices(d).map(item=>choiceOption(id,c,u,item,indices.get(item))).join('');
 const group='<div class="choice-list" role="'+(singleChoice(id,d)?'radiogroup':'group')+'" aria-label="Правильные варианты">'+items+'</div>';
 const mode=multipleChoice(id,d)?'<div class="pg-present-option"><span>'+optNames.multiple+'</span>'+removeOption('multiple')+'</div>':'';
 const view=id==='image-choice'?'':field(u,'Вид','d.presentation',choicePresentation(d.presentation),'select',viewModes);
 let limits='';
 if(multipleChoice(id,d)&&choiceCountLimits(d)){
  const min=input('d.min',d.min,'Минимум ответов',{inputmode:'numeric',width:48,placeholder:'от'});
  const max=input('d.max',d.max,'Максимум ответов',{inputmode:'numeric',width:48,placeholder:'до'});
  const range='<div class="choice-count-range">'+min+'<span aria-hidden="true">–</span>'+max+'</div>';
  limits=propertyRow('Количество ответов',range+removeOption('choiceCount'));
 }
 return cloud(header+group,'choice-settings')+(view||mode||limits?cloud(propertyRows(view,mode,limits),'choice-view'):'');
}

function group(id,c,u,[title,key,schema]){
 const arr=c.d[key],parts=arr.map((row,i)=>{
 const path='d.'+key+'.'+i,open=u.edit===path;let sub=key==='gaps'?' {'+row.id+'}':key==='vars'?' · '+row.min+'…'+row.max:key==='items'&&'key' in row&&row.key?' ✓':'';
 if(!open)return optionSummary(row,path,sub);
 let body=schema.filter(s=>!(id==='algorithm'&&s[1]==='alt'&&!row.condition)).map(s=>annotated(c,u,path,s)).join('');
 body=propertyRows(body);
 if(key==='zones')body+='<div class="bk-map bk-author-map" data-zone-edit="'+i+'" role="button" tabindex="0" aria-label="Задать центр области на плане"><img src="'+h(c.d.image)+'" alt=""><i style="left:'+Number(row.x)+'%;top:'+Number(row.y)+'%;width:'+2*Number(row.r)+'%;height:'+2*Number(row.r)+'%"></i></div>'+(id==='objects'?upload('Изображение элемента',path+'.image','image/*'):'');
 if(key==='gaps')body+=act('insert-gap','Вставить в текст','Вставить {'+h(row.id)+'} в текст','bk-link','data-id="'+h(row.id)+'"');
 if(key==='nodes'&&id==='branch')body+=row.options.map((o,j)=>'<div class="bk-branch-option">'+propertyRows(field(u,'Действие',path+'.options.'+j+'.label',o.label)+field(u,'Перейти к',path+'.options.'+j+'.next',o.next,'select',[['','завершение'],...c.d.nodes.filter(n=>n.id!==row.id).map(n=>[n.id,n.label])])+field(u,'Баллы',path+'.options.'+j+'.points',o.points,'number'))+act('drop-option','Убрать действие','Убрать действие','bk-link','data-index="'+j+'"')+'</div>').join('')+act('add-option','Добавить действие','Добавить действие','bk-link');
 if(['items','steps','cols','rows'].includes(key))body+='<div class="bk-move">'+act('row-up','Выше','↑')+act('row-down','Ниже','↓')+'</div>';
 return '<div class="bk-editor">'+body+editControls()+'</div>';
 }).join('');
 return cloud(heading(title)+parts+act('row-add','Добавить пункт','＋ <span>Новый пункт</span>','bk-add','data-key="'+h(key)+'"'));
}
export function upload(label,path,accept,multiple=false,cls=''){
 const iconOnly=cls.includes('choice-add');
 return '<label class="bk-upload'+(cls?' '+cls:'')+'"'+(iconOnly?' title="'+h(label)+'"':'')+'>'+(iconOnly?kitGlyph('e95d','btn__icon'):h(label))+'<input '+(iconOnly?'aria-label="'+h(label)+'" ':'')+'type="file" data-upload="'+h(path)+'" accept="'+h(accept)+'" '+(multiple?'multiple':'')+'></label>';
}

const actionAttrs = (name, key) => 'data-b="'+name+'"'+(key?' data-key="'+h(key)+'"':'');
const removeOption = key => resetButton(actionAttrs('toggle-opt',key),'Убрать свойство «'+optNames[key]+'»');
const floating = (path,value,label,opts={}) => input(path,value,label,{top:true,topLabel:label,...opts});

function questionFields(c,u) {
  let body=floating('title',c.title,'Текст вопроса',{multiline:true})+floating('description',c.description,'Описание',{multiline:true});
  if(c.opts.includes('variable')) body+=floating('variable',c.variable,'Переменная',{clear:actionAttrs('toggle-opt','variable'),clearLabel:'Убрать свойство «Переменная»'});
  if(c.opts.includes('materials')) {
    const trigger='<div class="attachment-menu-anchor">'+act('material-menu','Прикрепить',glyph('e671')+'<span class="btn__caption">Прикрепить</span>','btn btn--link btn--style-label btn--size-m attach-trigger','aria-haspopup="menu" aria-expanded="'+(u.materialPlace==='card')+'"')+(u.materialPlace==='card'?u.materialMenu:'')+'</div>';
    const list=c.materials.map((m,i)=>'<div class="attachment-file"><a class="attachment-name" href="'+h(m.url)+'" target="_blank" rel="noopener">'+h(m.name)+'</a>'+resetButton('data-b="rm-material" data-i="'+i+'"','Удалить вложение '+m.name)+'</div>').join('');
    body+='<div class="attachments-editor"><div class="attachment-actions">'+heading('Материалы',removeOption('materials'))+trigger+'</div>'+(list?'<div class="materials-list">'+list+'</div>':'')+'</div>';
  }
  return cloud(body,'primary-card');
}

const pointPlural=new Intl.PluralRules('ru');
const pointUnit=v=>({one:'балл',few:'балла',many:'баллов',other:'балла'})[pointPlural.select(v)];
function difficultyRow(c,u) {
  const custom=c.difficulty==='свой балл';
  const options=[...DIFFICULTIES.map(([,label,points])=>[label,label,points]), ['свой балл','задать свой балл']];
  const choose=select(u,'difficulty',c.difficulty,'Сложность',options,{triggerLabel:c.difficulty,points:true});
  const score=custom?input('points',c.points,'Свой балл',{inputmode:'decimal',width:56}):'<span class="pg-readonly score-value">'+h(c.points)+'</span>';
  return '<div class="pe__row difficulty-score-row"><span class="pe__label">Сложность</span><div class="pe__row-body pg-cell"><div class="difficulty-editor">'+choose+(custom?'':criterionDivider)+'<span class="points-editor '+(custom?'custom-score':'preset-score')+'">'+score+'<span class="pe__label score-unit">'+pointUnit(c.points)+'</span></span></div></div></div>';
}

const legacyColors={'#0b9e31':'green','#eeba55':'yellow','#da261c':'red','#559bd2':'blue','#848aa3':'gray'};
function outcomeSpec(item) {
  const color=legacyColors[item.color]||'gray';
  const previous=item.symbol?'kit:'+item.symbol:'circle:'+color;
  return {icon:item.icon||previous,color,dotColor:item.icon?undefined:item.color};
}
function outcomeEditor(u,k,i,byCriteria,endpoint) {
  const path='criteria.'+i, noun=byCriteria?'критерий':'результат', fixed=!byCriteria||endpoint;
  const title=byCriteria?'Название критерия':'Название результата';
  const name=input(path+'.name',k.name,title,{placeholder:title});
  const condition=byCriteria?'<div class="criterion-fields">'+floating(path+'.condition',k.condition,'Условие',{multiline:true,minRows:2,maxRows:5,label:'Условие критерия'})+'</div>':'';
  const percent=fixed?'<span class="criterion-value">'+h(k.percent)+'%</span>':input(path+'.percent',k.percent,'Процент выполнения',{inputmode:'numeric',width:56,suffix:'%'});
  const id='outcome-color-'+i;
  const picker=pgOutcomeIcon(outcomeSpec(k),i,{id,open:u.choice===id,query:u.iconQuery||'',category:u.iconCategory||'featured',closeAttrs:'data-b="close-bank-choice"'});
  return '<section class="criterion-detail bk-editor" aria-label="Редактировать '+noun+'"><div class="criterion-head criterion-detail-name">'+picker+'<div class="criterion-pair"><div class="criterion-edit-title"><span aria-hidden="true">'+h(k.name||title)+'</span>'+name+'</div>'+criterionDivider+percent+'</div></div>'+condition+editControls(!fixed)+'</section>';
}

function assessment(id,c,u) {
  const manual=manualOnly.has(id)||c.mode==='ручная', byCriteria=manual&&c.rubric==='по критериям';
  const method=manualOnly.has(id)
    ? '<span class="points-editor preset-score"><span class="pg-readonly score-value">ручная</span></span>'
    : select(u,'mode',c.mode,'Способ проверки',['автоматическая','ручная']);
  const header='<div class="checking-header">'+heading('Проверка')+method+'</div>';
  const rubric=manual?select(u,'rubric',c.rubric,'Оценка',['целостно','по критериям']):'';
  const endpoints=assessmentCriteria(id,{...c,mode:'автоматическая',rubric:'целостно'});
  const list=assessmentCriteria(id,c).map(k=>{
    const i=c.criteria.indexOf(k),path='criteria.'+i;
    if(u.edit===path)return outcomeEditor(u,k,i,byCriteria,endpoints.includes(k));
    const attrs='data-b="row-open" data-loc="'+path+'" aria-label="Редактировать '+h(k.name)+'"';
    const note=byCriteria?{id:'bank-criterion-condition-'+i,text:k.condition}:null;
    return criterionSummary(criterionIcon(k),k.name,k.percent,attrs,'',note);
  }).join('');
  const entry=byCriteria&&!c.criteria.some(k=>!k.name)?'<div class="criterion-head criterion-new">'+act('criterion-add','Добавить критерий','<span class="criterion-empty-icon" aria-hidden="true"></span>','outcome-color-trigger')+pgInput('newCriterion',{attr:'data-new-criterion',label:'Название нового критерия',placeholder:'Название критерия'})+'</div>':'';
  const outcomes='<section class="outcome-section '+(byCriteria?'criterion-section':'')+'"><div class="checking-header outcome-header"><span class="pe__label outcome-label">Оценка</span>'+rubric+'</div><div class="outcome-list">'+list+entry+'</div></section>';
  return cloud(header+'<div class="pe__rows pg-rows checking-grid">'+difficultyRow(c,u)+'</div>'+outcomes);
}

function essaySettings(d,u) {
  const min=input('d.min',d.min,'Минимальная длина',{inputmode:'numeric',width:48,placeholder:'от'});
  const max=input('d.max',d.max,'Максимальная длина',{inputmode:'numeric',width:48,placeholder:'до'});
  const unit=essayLengthUnit(d);
  const choose=select(u,'d.lengthUnit',unit,'Единица длины',lengthOptions(true),{triggerLabel:lengthUnitLabel(unit)});
  const range='<div class="essay-length-range">'+min+'<span aria-hidden="true">–</span>'+max+choose+'</div>';
  return cloud(heading('Ответ')+propertyRows(propertyRow('Длина',range+removeOption('length'))),'answer-card');
}

function typeSettings(id,c,u) {
  if(optionChoice(id))return choiceSettings(id,c,u);
  if(id==='boolean'){
   const truth=select(u,'d.truth',c.d.truth,'Правильный ответ',truthButtons(c.d));
   const labels=c.d.labels?'<div class="truth-labels">'+
    floating('d.labels.0',c.d.labels[0],'Верно')+
    floating('d.labels.1',c.d.labels[1],'Неверно')+
    removeOption('labels')+'</div>':'';
   return cloud('<div class="checking-header">'+heading('Правильный ответ')+truth+'</div>'+labels,'answer-card');
  }
  let fields='', extras='';
  if(id==='essay')return hasEssayLimit(c.d)?essaySettings(c.d,u):'';
  if(id==='file'){
   const fields=Object.keys(fileLimitDefaults).filter(k=>Object.hasOwn(c.d,k)).map(k=>{
    const opts=k==='formats'?{}:{inputmode:k==='count'?'numeric':'decimal',width:88};
    return propertyRow(optNames[k],input('d.'+k,c.d[k],optNames[k],opts)+removeOption(k));
   });
   return fields.length?cloud(heading('Ответ')+propertyRows(fields.join('')),'answer-card'):'';
  }
  for(const s of props[id]||[]) fields+=annotated(c,u,'d',s);
  if(imageIds.includes(id))extras+='<img class="bk-thumb" src="'+h(c.d.image)+'" alt="Исходное изображение">'+upload('Заменить изображение','d.image','image/*');
  if(id==='highlight')extras+='<div class="bk-tools">'+words(c.d).map((w,i)=>act('target',w,h(w),'bk-token '+(keyList(c.d.targets).includes(String(i+1))?'chosen':''),'data-i="'+(i+1)+'"')).join(' ')+'</div>';
  if(id==='calculated')extras+=act('generate','Сгенерировать другой вариант','Другой набор значений','bk-link');
  if(id==='code')extras+=act('test-reference','Проверить эталонный код','Проверить эталон','bk-link');
  return (fields||extras?cloud(heading('Ответ')+(fields?propertyRows(fields):'')+extras,'answer-card'):'')+(tables[id]||[]).map(t=>group(id,c,u,t)).join('');
}

const optionIcons={multiple:'eab0',labels:'ec12',formats:'ec31',count:'eac2',mb:'eac2',variable:'e971',materials:'e671',required:'eae0',comment:'e65d',attach:'e671',hint:'e64b',visible:'e9f1',validation:'e675',length:'eac2',choiceCount:'eac2'};
function extraOptions(c,u) {
  const flags=['required','comment','attach'].filter(k=>c.opts.includes(k)).map(k=>'<div class="pg-present-option"><span>'+h(optNames[k])+'</span>'+removeOption(k)+'</div>').join('');
  let result=flags?cloud(flags,'answer-card'):'';
  for(const k of ['hint','visible','validation']) {
    if(!c.opts.includes(k))continue;
    let body;
    if(k==='hint')body=input('hint',c.hint,'Текст подсказки',{multiline:true,minRows:3,placeholder:'Введите текст подсказки'});
    if(k==='visible')body=select(u,'visibleWhen',c.visibleWhen,'Показывать при',[['true','всегда'],['false','никогда'],['condition','условие выполнено'],['!condition','условие не выполнено']]);
    if(k==='validation')body=propertyRows(field(u,'Условие','validation',c.validation)+field(u,'Сообщение','validationMessage',c.validationMessage));
    result+=cloud(heading(optNames[k],removeOption(k))+body);
  }
  return result;
}

function footer(id,c,u) {
  const available=['variable','materials','required',...(singleChoice(id,c.d)?['multiple']:[]),'comment','attach','hint','visible','validation'].filter(k=>!c.opts.includes(k));
  if(id==='boolean'&&!c.d.labels)available.push('labels');
  if(id==='file')available.push(...Object.keys(fileLimitDefaults).filter(k=>!Object.hasOwn(c.d,k)));
  if(id==='essay'&&!hasEssayLimit(c.d))available.push('length');
  if(multipleChoice(id,c.d)&&!choiceCountLimits(c.d))available.push('choiceCount');
  if(!available.length)return '';
  const item=k=>{
    const materials=k==='materials',open=materials&&u.materialPlace==='nested';
    const attrs='data-key="'+k+'"'+(materials?' data-option-group="materials" aria-haspopup="menu" aria-expanded="'+open+'"':'');
    const caption='<span class="ui-menu__choice-icon">'+glyph(optionIcons[k])+'</span><span class="item-name">'+h(optNames[k])+'</span>';
    return act('toggle-opt',optNames[k],caption+(materials?'<span class="submenu-arrow">'+glyph('e9ab')+'</span>':''),
      'ui-menu__item pg-option-item'+(open?' is-hover':''),attrs);
  };
  const menu=u.opts?'<div class="pg-option-menu pg-main-menu ui-menu">'+closeButton('data-b="opt-menu"','Закрыть меню','close-button--external ui-menu__external-close menu-close')+'<div class="ui-menu__list">'+available.map(item).join('')+'</div></div>':'';
  const chips=available.map(k=>act('toggle-opt',optNames[k],kitGlyph(optionIcons[k],'chips__icon')+'<span class="chips__caption">'+h(optNames[k])+'</span>','chips chips--optional','data-key="'+k+'" data-footer-option="'+k+'"'+(k==='materials'?' aria-haspopup="menu" aria-expanded="'+(u.materialPlace==='chip')+'"':''))).join('');
  const more=act('opt-menu','Дополнительные свойства',kitGlyph('eab4','chips__icon'),'chips chips--optional chips--icon '+(u.opts?'is-hover':''),'aria-expanded="'+Boolean(u.opts)+'" hidden');
  const sources=u.materialPlace&&u.materialPlace!=='card'?u.materialMenu:'';
  return '<div class="pg-bottom"><div class="footer-wrap"><div class="pe__chips pg-footer">'+chips+more+'</div>'+menu+sources+'</div></div>';
}

export function author(id,c,u={}) {
  const header=panelHeader(byId[id].name,{reset:'data-b="reset"',save:'data-b="save"',cancel:'data-b="cancel"',dirty:u.dirty});
  const contents=questionFields(c,u)+assessment(id,c,u)+typeSettings(id,c,u)+extraOptions(c,u);
  const error=u.error?'<div class="field-error" role="alert">'+h(u.error)+'</div>':'';
  return '<div class="pg pe">'+header+'<div class="pg-scroll" role="region" aria-label="Параметры вопроса"><div class="pe__body">'+contents+error+'</div></div>'+footer(id,c,u)+'</div>';
}
