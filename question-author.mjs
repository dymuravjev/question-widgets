import {byId,difficulty,manualOnly,optNames,keyList} from './question-catalog.mjs';
import {words} from './question-model.mjs';
export const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const field=(label,path,value,type='text',opts=[])=>{
 const attr='data-path="'+h(path)+'" aria-label="'+h(label)+'"';
 if(type==='check')return '<label class="bk-check"><input type="checkbox" '+attr+(value?' checked':'')+'>'+h(label)+'</label>';
 let input=type==='area'?'<textarea rows="2" '+attr+'>'+h(value)+'</textarea>':type==='select'?'<select '+attr+'>'+opts.map(o=>{const [v,s]=Array.isArray(o)?o:[o,o];return '<option value="'+h(v)+'" '+(String(v)===String(value)?'selected':'')+'>'+h(s)+'</option>'}).join('')+'</select>':'<input '+attr+' type="'+(type==='number'?'number" step="any':'text')+'" value="'+h(value)+'">';
 return '<label class="bk-field"><span>'+h(label)+'</span>'+input+'</label>';
};
export const act=(action,label,content,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-b="'+action+'" aria-label="'+h(label)+'" title="'+h(label)+'" '+attrs+'>'+content+'</button>';
export const glyph=(code)=>'<i class="kit-icon" aria-hidden="true">&#x'+code+';</i>';
export const criterionIcon=k=>k.symbol?'<i class="kit-icon" style="color:'+h(k.color)+'" aria-hidden="true">&#x'+h(k.symbol)+';</i>':'<i class="bk-dot" style="background:'+h(k.color)+'"></i>';
function criterionSymbols(k){
 const symbols=[['','Круг'],['e75e','Галочка'],['e675','Предупреждение'],['e66c','Крестик'],['e64b','Информация']];
 return '<details class="bk-symbols"><summary>'+criterionIcon(k)+' Значок</summary><div class="bk-tools">'+symbols.map(([code,label])=>act('symbol-choice',label,criterionIcon({...k,symbol:code}),'bk-token','data-symbol="'+code+'"')).join('')+'</div><div class="bk-tools">'+[['#0b9e31','Зелёный'],['#eeba55','Жёлтый'],['#da261c','Красный'],['#559bd2','Синий'],['#848aa3','Серый']].map(([color,label])=>act('symbol-color',label,criterionIcon({color}),'bk-token','data-color="'+color+'"')).join('')+'</div></details>';
}
export const card=(body)=>'<div class="pe__card bk-card">'+body+'</div>';
const line=(label,key,type='text',opts)=>({label,key,type,opts});
const ls=(...defs)=>defs.map(d=>Array.isArray(d)?line(...d):line(d,d));
const key=['Эталон','key'],name=['Название','label'], rows=['Строки','rows'],columns=['Столбцы','cols'];
const ct=['Текст','label'], choice=[name,['Правильный вариант','key','check']];
export const tables={
 single:[['Варианты','items',[...choice,['Баллы за выбор','chosen','number']]]],multi:[['Варианты','items',[...choice,['Если выбран, баллов','chosen','number'],['Иначе, баллов','otherwise','number'],['При ошибке','violation','select',['без нарушения','нарушение','критическое']]]]],
 calculated:[['Переменные','vars',[name,['От','min','number'],['До','max','number'],['Шаг','step','number']]]],
 matrix:[[...columns,[name]],[...rows,[name,['Верные столбцы','key','columnKeys']]]],
 match:[['Пары','pairs',[['Левая часть','label'],['Правая часть','key']]]],
 order:[['Правильный порядок','items',[name]]],
 gaps:[['Пропуски','gaps',[name,['Ввод','kind','select',['текст','число','список']],key,['Варианты через |','choices']]]],
 worddrop:[['Карточки и пропуски','gaps',[name,['Текст карточки','key']]]],
 point:[['Области ответа','zones',[]]],markers:[['Маркеры и зоны','zones',[]]],objects:[['Элементы и зоны','zones',[]]] ,
 table:[[...columns,[name]],[...rows,[name,['Значения через |','key'],['Номера полей ввода','editable']]]],
 steps:[['Шаги','steps',[['Задание','label'],['Тип ответа','kind','select',['выбор','текст','число','развёрнутый']],['Варианты через |','choices'],key,['Вес','weight','number']]]],
 code:[['Тесты','tests',[name,['Вход (JSON)','input','area'],['Результат (JSON)','key','area'],['Вес','weight','number'],['Скрытый тест','hidden','check']]]],
 algorithm:[['Блоки и переходы','nodes',[name,['Условие перехода','condition'],['Следующий блок / да','target','node'],['Иначе','alt','node']]]],
 tree:[['Узлы','nodes',[name,['Родитель','parent','node']]]],
 diagram:[['Узлы и связи','nodes',[name,['Следующий блок','target','node'],['Ученик вводит название','editLabel','check'],['Ученик задаёт переход','editTarget','check']]]],
 branch:[['Узлы сценария','nodes',[['Ситуация','label']]]]
};
const imageIds=['point','markers','objects','puzzle','sketch'];
const props={
 essay:[['Минимум слов','min','number'],['Максимум слов','max','number'],['Шаблон ответа','template','area'],['Эталон','reference','area']],
 file:[['Форматы','formats'],['Количество файлов','count','number'],['Размер файла, МБ','mb','number']],
 audio:[['Источник','source','select',['запись или файл','только запись','только файл']],['Форматы','formats'],['Длительность, с','seconds','number'],['Размер файла, МБ','mb','number']],
 boolean:[['Эталон','truth','select',['верно','неверно']]],
 calculated:[['Формула','expression'],['Допуск ±','tolerance','number'],['Ед. изм.','unit']],
 scale:[['Начало','min','number'],['Конец','max','number'],['Левая подпись','low'],['Правая подпись','high'],['Верно от','from','number'],['Верно до','to','number']],
 matrix:[['Несколько значений в строке','multiple','check']],
 single:[['Вид','presentation','select',['список','карточки','выпадающий список']],['Перемешивать варианты','shuffle','check']],
 match:[['Лишние ответы через |','extra'],['Повторять правые ответы','reuse','check']],
 gaps:[['Текст с пропусками','passage','area']],highlight:[['Текст','passage','area'],['Штраф за лишнее слово','penalty','number']],
 steps:[['Разрешить возврат к шагам','back','check']],formula:[['Переменные','variables'],['Область определения','domain'],['Эталон','reference']],
 code:[['Язык','language','select',['JavaScript']],['Шаблон кода','starter','area'],['Эталонный код','reference','area'],['Время на тест, мс','timeout','number']],
 order:[['Другой верный порядок через |','alternative','area']],algorithm:[['Старт','start','start'],['Разрешить циклы','allowCycles','check'],['Эталон','reference','area']],tree:[['Максимальная глубина','depth','number']],
 puzzle:[['Сторона сетки','size','number'],['Поворачивать фрагменты','rotate','check']],
 sketch:[['Эталон','reference','area']],canvas:[['Ширина','width','number'],['Высота','height','number'],['Сетка','grid','check'],['Эталон','reference','area']],
 branch:[['Первый узел','start','start']]
};
props.multi=[...props.single,['Минимум ответов','min','number'],['Максимум ответов','max','number']];
props.single=[...props.single,['Учитывать баллы варианта','weighted','check']];props.video=props.audio;props.worddrop=[...props.gaps,['Лишние карточки через |','extra']];
const zn=[name,['Центр X, %','x','number'],['Центр Y, %','y','number'],['Радиус, %','r','number']];
for(const k of ['point','markers','objects'])tables[k][0][2]=zn;
export function getPath(o,path){return path.split('.').reduce((out,k)=>out?.[k],o)}
export function putPath(o,path,value){const parts=path.split('.'),key=parts.pop();let n=o;for(const k of parts)n=n[k];n[key]=value}
export const freshRow=(id,key,c)=>{
 let row={id:'u'+crypto.randomUUID().slice(0,8),label:''};
 const defaults={items:{key:false,chosen:0,otherwise:0,violation:'без нарушения'},rows:id==='table'?{key:c.d.cols.map(()=> '—').join(' | '),editable:'1'}:{key:c.d.cols?.[0]?.id||''},vars:{min:1,max:10,step:1},pairs:{key:''},gaps:{key:'',kind:'текст',choices:''},zones:{x:50,y:50,r:12},nodes:id==='branch'?{options:[{label:'',next:'',points:1},{label:'',next:'',points:0}]}:{parent:'',target:'',editLabel:true,editTarget:false},steps:{kind:'текст',key:'',choices:'',weight:1},tests:{input:'[]',key:'[]',weight:1,hidden:false}};
 return {...row,...defaults[key]};
};
function annotated(c,base,[label,key,type,options]){
 const d=c.d,path=base+'.'+key,value=getPath(c,path);
 if(type==='node'||type==='start'){const list=d.nodes.filter(n=>type==='start'||d.allowCycles||n.id!==getPath(c,base+'.id')).map(n=>[n.id,n.label||n.id]);return field(label,path,value,'select',type==='start'?list:[['',key==='parent'?'корень':'завершение'],...list])}
 if(type==='columnKeys')return '<div class="bk-sub">'+h(label)+'</div>'+d.cols.map(col=>'<label class="bk-check"><input type="checkbox" data-colkey="'+h(path)+'" value="'+h(col.id)+'" '+(keyList(value).includes(col.id)?'checked':'')+'>'+h(col.label)+'</label>').join('');
 return field(label,path,value,type||'text',options);
}
const editControls=(canRemove=true)=>'<div class="bk-edit-actions">'+(canRemove?act('row-remove','Удалить',glyph('e65c'),'bk-remove'):'')+act('row-save','Применить',glyph('e75e'),'bk-apply')+act('row-cancel','Отменить',glyph('e66c'),'bk-cancel')+'</div>';
function group(id,c,u,[title,key,schema]){
 const arr=c.d[key],parts=arr.map((row,i)=>{
 const path='d.'+key+'.'+i,open=u.edit===path;let sub=key==='gaps'?' {'+row.id+'}':key==='vars'?' · '+row.min+'…'+row.max:key==='tests'?' · '+row.weight+' б.':key==='items'&&'key' in row&&row.key?' ✓':'';
 const summary=act('row-open',row.label||'Новый пункт','<span>'+h(row.label||'Новый пункт')+'</span><small>'+h(sub)+'</small>','bk-summary','data-loc="'+path+'"');
 if(!open)return summary;
 let body=schema.filter(s=>!(id==='single'&&s[1]==='chosen'&&!c.d.weighted)&&!(id==='algorithm'&&s[1]==='alt'&&!row.condition)).map(s=>annotated(c,path,s)).join('');
 if(key==='zones')body+='<div class="bk-map bk-author-map" data-zone-edit="'+i+'" role="button" tabindex="0" aria-label="Задать центр области на плане"><img src="'+h(c.d.image)+'" alt=""><i style="left:'+Number(row.x)+'%;top:'+Number(row.y)+'%;width:'+2*Number(row.r)+'%;height:'+2*Number(row.r)+'%"></i></div>'+(id==='objects'?upload('Изображение элемента',path+'.image','image/*'):'');
 if(key==='gaps')body+=act('insert-gap','Вставить в текст','Вставить {'+h(row.id)+'} в текст','bk-link','data-id="'+h(row.id)+'"');
 if(key==='nodes'&&id==='branch')body+=row.options.map((o,j)=>'<div class="bk-branch-option">'+field('Действие',path+'.options.'+j+'.label',o.label)+field('Перейти к',path+'.options.'+j+'.next',o.next,'select',[['','завершение'],...c.d.nodes.filter(n=>n.id!==row.id).map(n=>[n.id,n.label])])+field('Баллы',path+'.options.'+j+'.points',o.points,'number')+act('drop-option','Убрать действие','Убрать действие','bk-link','data-index="'+j+'"')+'</div>').join('')+act('add-option','Добавить действие','Добавить действие','bk-link');
 if(['items','steps','cols','rows'].includes(key))body+='<div class="bk-move">'+act('row-up','Выше','↑')+act('row-down','Ниже','↓')+'</div>';
 return '<div class="bk-editor">'+body+editControls()+'</div>';
 }).join('');
 return card('<strong>'+h(title)+'</strong>'+parts+act('row-add','Добавить пункт','＋ <span>Новый пункт</span>','bk-add','data-key="'+h(key)+'"'));
}
export const upload=(label,path,accept,multiple=false)=>'<label class="bk-upload">'+h(label)+'<input type="file" data-upload="'+h(path)+'" accept="'+h(accept)+'" '+(multiple?'multiple':'')+'></label>';
export function author(id,c,u){
 let common=field('Проверка','mode',c.mode,'select',manualOnly.has(id)?['ручная']:['автоматическая','ручная'])+'<div class="bk-difficulty">'+field('Сложность','difficulty',c.difficulty,'select',difficulty)+(c.difficulty==='свой балл'?field('Балл','points',c.points,'number'):'<small>· '+h(c.points)+' '+(c.points===1?'балл':c.points<5?'балла':'баллов')+'</small>')+'</div>'+field('Результат','score',c.score,'select',['баллы','зачёт','без оценки']);
 if(c.score==='зачёт')common+=field('Порог зачёта','threshold',c.threshold,'number');
 if(c.score!=='без оценки')common+=(c.mode==='ручная'?field('Оценка','rubric',c.rubric,'select',['целостно','по критериям']):'')+c.criteria.map((k,i)=>{
 if((c.mode==='ручная'&&c.rubric==='целостно'||c.mode==='автоматическая'&&!c.partial)&&![0,100].includes(k.percent))return '';
 const p='criteria.'+i;
 return u.edit===p?'<div class="bk-editor">'+criterionSymbols(k)+field('Название',p+'.name',k.name)+field('Условие',p+'.condition',k.condition,'area')+(c.mode==='ручная'&&c.rubric==='по критериям'&&![0,100].includes(k.percent)?field('Выполнение, %',p+'.percent',k.percent,'number'):'')+editControls(c.mode==='ручная'&&![0,100].includes(k.percent))+'</div>':act('row-open',k.name,criterionIcon(k)+h(k.name)+' <small>· '+h(k.percent)+'%</small>','bk-criterion','data-loc="'+p+'"')
 }).join('')+(c.mode==='ручная'&&c.rubric==='по критериям'?'<div class="bk-new-criterion">'+act('criterion-add','Значок нового критерия','◌','bk-add')+'<input data-new-criterion aria-label="Новый критерий" placeholder="Название критерия"></div>':'');
 if(c.mode==='автоматическая'&&c.score!=='без оценки'&&['multi','matrix','match','order','gaps','worddrop','highlight','markers','objects','puzzle','tree','diagram','table','steps','code','algorithm'].includes(id))common+=field('Частичное выполнение','partial',c.partial,'check');
 let sp=(props[id]||[]).map(s=>annotated(c,'d',s)).join('');
 if(imageIds.includes(id))sp+='<img class="bk-thumb" src="'+h(c.d.image)+'" alt="Исходное изображение">'+upload('Заменить изображение','d.image','image/*');
 if(id==='highlight')sp+='<div class="bk-entry">'+words(c.d).map((w,i)=>act('target',w,h(w),'bk-token '+(keyList(c.d.targets).includes(String(i+1))?'chosen':''),'data-i="'+(i+1)+'"')).join(' ')+'</div>';
 if(id==='calculated')sp+=act('generate','Сгенерировать другой вариант','Другой набор значений','bk-link');
 if(id==='code')sp+=act('test-reference','Проверить эталонный код','Проверить эталон','bk-link');
 const optional=c.opts.map(k=>k==='hint'?field('Подсказка','hint',c.hint):k==='visible'?field('Показывать при','visibleWhen',c.visibleWhen,'select',[['true','всегда'],['false','никогда'],['condition','условие выполнено'],['!condition','условие не выполнено']]):k==='validation'?field('Условие','validation',c.validation)+field('Сообщение','validationMessage',c.validationMessage)+'<small class="bk-muted">'+(id==='essay'||id==='code'||id==='formula'?'value — длина текста':id==='scale'||id==='calculated'?'value — число в ответе':'value — количество элементов ответа')+'</small>':k==='variable'?field('Переменная','variable',c.variable):k==='materials'?upload('Прикрепить материал','materials','*/*',true)+c.materials.map((m,i)=>'<div class="bk-pair">'+h(m.name)+act('rm-material','Убрать материал','×','','data-i="'+i+'"')+'</div>').join(''):'').join('');

 const icons={variable:'e971',materials:'e671',required:'eae0',hint:'e64b',visible:'e9f1',validation:'e675',comment:'e65d',attach:'e671'};
 const footer='<div class="pg-bottom"><div class="pg-footer pe__chips bk-opts">'+Object.keys(optNames).filter(k=>!c.opts.includes(k)).slice(0,4).map(k=>act('toggle-opt',optNames[k],glyph(icons[k]),'chips chips--optional chips--icon','data-key="'+k+'"')).join('')+act('opt-menu','Дополнительные свойства',glyph('eab4'),'chips chips--optional chips--icon')+'</div>'+(u.opts?'<div class="bk-menu">'+Object.entries(optNames).map(([k,v])=>act('toggle-opt',v,glyph(icons[k])+' '+h(v)+(c.opts.includes(k)?' ✓':''),'','data-key="'+k+'"')).join('')+'</div>':'')+'</div>';
 return '<div class="pg pe"><div class="pg-header pe__head"><h2 class="pe__name pe__name--static">'+h(byId[id].name)+'</h2><div class="pe__cmds">'+act('reset','Сбросить изменения',glyph('e62c'),'btn btn--link btn--style-label btn--icon btn--size-m')+act('save','Сохранить настройки',glyph('e75e'),'btn btn--filled btn--style-success btn--icon btn--size-m')+act('cancel','Закрыть настройки','','close-button close-button--link-button pe__close')+'</div></div><div class="pg-scroll"><div class="pe__body">'+card('<input class="bk-title-field" aria-label="Текст вопроса" data-path="title" placeholder="Текст вопроса" value="'+h(c.title)+'"><input class="bk-title-field" data-path="description" aria-label="Описание" placeholder="Описание" value="'+h(c.description)+'">')+card(common)+(sp?card(sp):'')+(tables[id]||[]).map(t=>group(id,c,u,t)).join('')+(optional?card(optional):'')+(u.error?'<div class="field-error" role="alert">'+h(u.error)+'</div>':'')+'</div></div>'+footer+'</div>';
}

