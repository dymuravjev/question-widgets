import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults, maximumDefaults, availableQuestionOptions, addQuestionOption, removeQuestionOption, answerOptionOrder, validateAnswer, evaluate} from '../logic.mjs';
import {countLength, lengthOptions, essayCounter, essayLengthUnit} from '../text-length.mjs';
import {byId, makeConfig, visibleTypes, manualOnly} from '../question-catalog.mjs';
import {grade, blank, demoAnswer, mediaAllowed, markChoiceCorrect} from '../question-model.mjs';
import {author,criterionIcon} from '../question-author.mjs';
import {numberRule,numberIssue,acceptsDraft,validNumber} from '../bank-numbers.mjs';
import {learner,reference} from '../question-learner.mjs';
import {mountInlineAuthor} from '../inline-author.mjs';

test('Два подключённых правила работают независимо, снятое возвращается в меню', () => {
 const config=defaults('text');
 config.answers=['Моя Ёлка'];
 assert.ok(addQuestionOption('text',config,'norm-case'));
 assert.ok(addQuestionOption('text',config,'norm-spaces'));
 assert.equal(evaluate('text',config,' моя   ёлка ').kind,'correct');
 assert.ok(removeQuestionOption('text',config,'norm-case'));
 assert.equal(evaluate('text',config,' моя   ёлка ').kind,'incorrect');
 assert.equal(evaluate('text',config,' Моя   Ёлка ').kind,'correct');
 assert.ok(availableQuestionOptions('text',config).includes('norm-case'));
 assert.ok(!availableQuestionOptions('text',config).includes('norm-spaces'));
});
test('Старое групповое свойство отображает только действующие правила', () => {
 const config=defaults('text');
 Object.assign(config,{optional:['normalization'],ignoreCase:true,trim:true,collapse:true,replaceYo:false});
 assert.deepEqual(answerOptionOrder('text',config),['norm-spaces','norm-case']);
 assert.ok(addQuestionOption('text',config,'norm-yo'));
 assert.ok(removeQuestionOption('text',config,'norm-spaces'));
 assert.equal(config.trim,false);assert.equal(config.ignoreCase,true);assert.equal(config.replaceYo,true);
 assert.deepEqual(availableQuestionOptions('text',maximumDefaults('text')),[]);
});
test('Слова, символы, предложения и абзацы считаются в выбранной единице', () => {
 assert.deepEqual(lengthOptions().map(([unit])=>unit),['chars','words']);
 assert.deepEqual(lengthOptions(true).map(([unit])=>unit),['chars','words','sentences','paragraphs']);
 const text='Один, два. Три!\n\nЧетыре.';
 assert.equal(countLength(text,'words'),4);assert.equal(countLength(text,'sentences'),3);
 assert.equal(countLength(text,'paragraphs'),2);assert.equal(countLength('Я🙂','chars'),2);
 const config={...defaults('text'),minLen:'2',maxLen:'8',minLenUnit:'words',maxLenUnit:'chars'};
 assert.equal(validateAnswer('text',config,'один').ok,false);
 assert.equal(validateAnswer('text',config,'я и ты').ok,true);
 assert.equal(validateAnswer('text',config,'раз два три').ok,false);
});
test('Ограничение объёма действует до передачи развёрнутого ответа на ручную проверку',()=>{
 const c=makeConfig('essay');
 Object.assign(c.d,{limitLength:true,min:2,max:3,lengthUnit:'paragraphs'});
 const a=blank('essay',c);Object.assign(a,{value:'Один абзац',touched:true});
 assert.equal(grade('essay',c,a).status,'invalid');
 a.value='Один.\nДва.';assert.equal(grade('essay',c,a).status,'pending');
 assert.equal(essayCounter(a.value,c.d),'2 абз. · 2–3');
 a.value+='\nТри.\nЧетыре.';assert.equal(grade('essay',c,a).status,'invalid');
 c.d.min='';assert.equal(essayCounter(a.value,c.d),'4 абз. · макс. 3');
 c.d.max='';assert.equal(essayCounter(a.value,c.d),'4 абз.');
 assert.equal(grade('essay',c,a).status,'pending');
 Object.assign(c.d,{min:5,max:2});assert.equal(grade('essay',c,a).status,'config');
 assert.equal(essayLengthUnit({min:1,minUnit:'sentences',maxUnit:'words'}),'sentences');
 assert.equal(essayLengthUnit({min:'',minUnit:'sentences',maxUnit:'words'}),'words');
});
test('Общие панели всех типов используют эталонные компоненты при каждой заполненности',()=>{
 assert.deepEqual(visibleTypes.map(t=>t.id),['number','text','essay','file','single','boolean','image-choice']);
 const ids=Object.keys(byId).filter(id=>!['text','number'].includes(id));
 assert.equal(ids.length,30);
 for(const id of ids)for(const level of ['first','typical','maximum']){
  const c=makeConfig(id,level),html=author(id,c,{choice:'difficulty'});
  for(const key of ['pe__head','pg-jump-content','combobox__menu','difficulty-menu-points','criterion-summary']) {
   assert.ok(html.includes(key),id+' / '+level+' / '+key);
  }
  assert.doesNotMatch(html,/<select\b|type="number"/);
  if(level==='typical')assert.notEqual(grade(id,c,demoAnswer(id,c)).status,'config',id);
 }
});
test('Ввод автора изменяет черновик. Выбор ученика, Enter и Tab не дублируют варианты',()=>{
 const listeners=new Map(),root={ownerDocument:{},querySelectorAll:()=>[],addEventListener:(type,fn)=>listeners.set(type,fn)};
 const draft=makeConfig('single','first'),changes=[],answers=[],state={type:'single',draft,enabled:true,selected:[]};
 const inline=mountInlineAuthor(root,{read:()=>state,onEdit:change=>changes.push(change),onPick:id=>answers.push(id)});
 const row={insertAdjacentHTML(){},querySelector(){return {setAttribute(){}}}};
 const control=dataset=>({dataset,value:'',placeholder:'',matches:()=>true,hasAttribute:k=>Object.hasOwn(dataset,({'data-ia-new':'iaNew','data-ia-field':'iaField','data-ia-pick':'iaPick'})[k]),closest:()=>row});
 const title=control({iaField:'title'});title.value='<Тест>';listeners.get('input')({target:title});
 assert.equal(draft.title,'<Тест>');assert.match(inline.field('title'),/&lt;Тест&gt;/);
 const add=control({iaNew:''});
 for(const key of ['Enter','Tab']){
  add.value=key;listeners.get('input')({target:add});listeners.get('keydown')({target:add,key,preventDefault(){}});
  listeners.get('focusout')({target:add});
 }
 assert.deepEqual(draft.d.items.map(i=>i.label),['Вариант 1','Enter','Tab']);
 const renamed=control({iaItem:draft.d.items[1].id});renamed.value='Обувь';listeners.get('input')({target:renamed});
 assert.equal(draft.d.items[1].label,'Обувь');
 const pick={dataset:{iaPick:draft.d.items[1].id},getAttribute:()=>null};listeners.get('click')({target:{closest:()=>pick}});
 assert.deepEqual(answers,[draft.d.items[1].id]);assert.equal(changes.length,4);
 state.enabled=false;assert.equal(inline.choices(),null);assert.equal(inline.field('title'),null);
});

test('Порядок показа сохраняет запись варианта, переменную, ключ и авторскую последовательность',async()=>{
 const {orderedChoices,choiceOrder}=await import('../question-model.mjs');
 const items=['Яблоки','Апельсины','Груши'].map((label,i)=>({id:'i'+i,label,key:i===0,variable:'position_'+(i+1)}));
 const d={items};
 assert.equal(choiceOrder(d),'manual');
 for(const [sort,names] of [['asc',['Апельсины','Груши','Яблоки']],['desc',['Яблоки','Груши','Апельсины']]]){
  d.sort=sort;
  const rows=orderedChoices(d);assert.deepEqual(rows.map(i=>i.label),names);
  assert.strictEqual(rows.find(i=>i.variable==='position_1'),items[0]);
 }
 assert.deepEqual(items.map(i=>i.label),['Яблоки','Апельсины','Груши']);
 const shuffled={...d,shuffle:true};
 assert.equal(choiceOrder(shuffled),'shuffle');assert.strictEqual(orderedChoices(shuffled),items);
 assert.deepEqual(orderedChoices(shuffled,3),orderedChoices(shuffled,3));
 assert.deepEqual(new Set(orderedChoices(shuffled,4)),new Set(items));
});

test('Прямой выбор в настройках изменяет эталон, а ответ ученика хранится отдельно',async()=>{
 const {markChoiceCorrect}=await import('../question-model.mjs');
 for(const level of ['typical','maximum']){
  const c=makeConfig('single',level),a=demoAnswer('single',c);
  const old=a.sels[0],item=c.d.items.find(i=>i.id!==old);
  markChoiceCorrect('single',c.d,item.id,true);
  assert.equal(c.d.items.filter(i=>i.key).length,1);assert.equal(item.key,true);
  assert.deepEqual(a.sels,[old]);assert.equal(grade('single',c,a).ratio,0);
  a.sels=[item.id];assert.equal(grade('single',c,a).ratio,1);
 }
 const c=makeConfig('multi'),items=c.d.items;
 markChoiceCorrect('multi',c.d,items[0].id,false);markChoiceCorrect('multi',c.d,items[1].id,true);
 const answer=demoAnswer('multi',c);
 assert.deepEqual(answer.sels,[items[1].id,items[2].id]);assert.equal(grade('multi',c,answer).ratio,1);
});

test('Оба типа показывают команды в списке, переменную в редакторе и вид отдельным блоком ниже',()=>{
 for(const id of ['single','multi']){
  const c=makeConfig(id);c.d.items[1].variable='position_2';
  const html=author(id,c,{edit:'d.items.1',choice:'choiceOrder'});
  assert.ok(html.indexOf('choice-list-head')<html.indexOf('data-option-key'));
  assert.ok(html.lastIndexOf('data-option-key')<html.indexOf('data-choice="d.presentation"'));
  assert.match(html,/data-value="shuffle"/);
  assert.doesNotMatch(html,/data-path="d.shuffle"/);
  assert.match(html,/data-path="d.items.1.variable" value="position_2"/);
  const group=id==='single'?'radiogroup':'group';assert.ok(html.includes('role="'+group+'" aria-label="Правильные варианты"'));
  assert.equal((html.match(/data-option-key=/g)||[]).length,c.d.items.length);
 }
});

test('Развернутый ответ содержит один диапазон без шаблона и эталона',()=>{
 const c=makeConfig('essay');
 Object.assign(c.d,{limitLength:true,template:'Старый шаблон',reference:'Старый эталон'});
 const html=author('essay',c),answer=demoAnswer('essay',c);
 assert.match(html,/answer-card"><div class="pe__title group-heading"><span>Ответ/);
 assert.equal((html.match(/data-choice="d.lengthUnit"/g)||[]).length,1);
 assert.doesNotMatch(html,/data-choice="mode"|data-path="d\.(template|reference)"|Старый эталон/);
 assert.match(html,/score-value">ручная</);
 assert.doesNotMatch(learner('essay',c,answer,{view:'unanswered'}),/Старый шаблон|Старый эталон/);
 assert.equal(reference('essay',c.d,answer),'');
 c.rubric='по критериям';answer.review=50;assert.equal(grade('essay',c,answer).points,1);
});

test('Каждый новый тип исключает итог задания, автоматическая проверка даёт только два исхода',()=>{
 for(const id of Object.keys(byId).filter(id=>!['number','text'].includes(id))){
  const c=makeConfig(id);
  Object.assign(c,{score:'зачёт',threshold:999,partial:true});
  if(!manualOnly.has(id))c.mode='автоматическая';
  const html=author(id,c);
  assert.doesNotMatch(html,/data-choice="score"|data-path="threshold"|data-path="partial"/,id);
  if(manualOnly.has(id)){assert.doesNotMatch(html,/data-choice="mode"/,id);continue}
  assert.equal((html.match(/data-loc="criteria\./g)||[]).length,2,id);
  assert.doesNotMatch(html,/Частично правильно/,id);
  const a=demoAnswer(id,c);if(id==='code')a.testRatio=1;
  assert.equal(grade(id,c,a).ratio,1,id);
 }
});

test('Неполное совпадение даёт ноль даже со старыми весами, штрафами и настройками зачёта',()=>{
 for(const id of ['single','multi','highlight','matrix','table','steps','order','code','scale']){
  const c=makeConfig(id);Object.assign(c,{score:'без оценки',partial:true});const a=demoAnswer(id,c);
  switch(id){
   case 'single':c.d.weighted=true;c.d.items[1].chosen=1;a.sels=[c.d.items[1].id];break;
   case 'multi':a.sels.pop();break;
   case 'highlight':c.d.penalty=0;a.sels.push('8');break;
   case 'matrix':a.map[c.d.rows[0].id]=['wrong'];break;
   case 'table':a.map[Object.keys(a.map)[0]]='ошибка';break;
   case 'steps':a.map[c.d.steps[0].id]='ошибка';break;
   case 'order':a.order.reverse();break;
   case 'code':a.testRatio=.99999999;break;
   case 'scale':a.value=String(c.d.min);break;
  }
  const result=grade(id,c,a);
  assert.equal(result.status,'graded',id);assert.equal(result.points,0,id);assert.match(result.message,/^Неправильно/,id);
 }
 const c=makeConfig('order','maximum');const a=demoAnswer('order',c);
 a.order=c.d.alternative.split(' | ').map(label=>c.d.items.find(i=>i.label===label).id);
 assert.equal(grade('order',c,a).ratio,1);
});

test('Длина ответа подключается отдельно и действует только при включённом ограничении',()=>{
 for(const level of ['first','typical','maximum']){
  const c=makeConfig('essay',level),html=author('essay',c),enabled=level==='maximum';
  assert.equal(html.includes('data-path="d.min"'),enabled);
  assert.equal(html.includes('data-footer-option="length"'),!enabled);
  assert.equal(learner('essay',c,blank('essay',c),{view:'unanswered'}).includes('data-word-count'),enabled);
 }
 const c=makeConfig('essay'),a=demoAnswer('essay',c);
 Object.assign(c.d,{min:100,max:5});
 assert.equal(grade('essay',c,a).status,'pending');
 c.d.limitLength=true;assert.equal(grade('essay',c,a).status,'config');
 delete c.d.limitLength;
 assert.equal(grade('essay',c,a).status,'config');
});

test('Индикатор принадлежит результату в обоих режимах, включая пользовательский критерий с 0%',async()=>{
 const {assessmentCriteria}=await import('../question-model.mjs');
 const c=makeConfig('essay'),incorrect=c.criteria.at(-1),correct=c.criteria[0];
 incorrect.icon='circle:blue';
 c.criteria.unshift({name:'Особый случай',percent:0,color:'#eeba55'});
 c.rubric='по критериям';const icon=criterionIcon(incorrect);
 c.rubric='целостно';assert.deepEqual(assessmentCriteria('essay',c),[correct,incorrect]);
 assert.equal(criterionIcon(assessmentCriteria('essay',c)[1]),icon);
 c.rubric='по критериям';assert.equal(criterionIcon(c.criteria.at(-1)),icon);
});

test('Числовые поля учитывают назначение, формат и диапазон при вводе и сохранении',()=>{
 const cases=[
  ['essay','criteria.1.percent',['0','75','100'],['75abc','101','-1','1,5','1e2']],
  ['essay','d.min',['0','123'],['3кк','1.5','-1']],
  ['multi','d.max',['1','3'],['4','1.5','-2']],
  ['file','d.count',['1','20'],['0','21','2,5']],
  ['file','d.mb',['0,5','2.3'],['0','-1','10MB']],
  ['audio','d.seconds',['0.1','10'],['0','-1']],
  ['scale','d.min',['-3','0'],['3.5','10а']],
  ['calculated','d.vars.0.min',['-2,5','3.75'],['1e2','0x10']],
  ['calculated','d.vars.0.step',['.25','2'],['0','-1']],
  ['point','d.zones.0.x',['0','99.5','100'],['101','-1']],
  ['point','d.zones.0.r',['1','60'],['0','61']],
  ['table','d.rows.0.editable',['1,2','2'],['1а','0','3','1,,2']],
  ['code','d.timeout',['50','2000'],['0','2001','50.5']],
  ['puzzle','d.size',['2','6'],['1','7','2.2']],
  ['tree','d.depth',['1','4'],['0','2.5']],
  ['canvas','d.width',['120','1600'],['100','1601']],
  ['branch','d.nodes.0.options.0.points',['0','1,5'],['-2','абв']],
  ['steps','d.steps.1.key',['-3','2.5'],['минус','1e3']]
 ];
 for(const [id,path,good,bad] of cases){
  const c=makeConfig(id,'maximum'),rule=numberRule(id,path,c.d);assert.ok(rule,path);
  for(const value of good){assert.ok(acceptsDraft(rule,value),path+' '+value);assert.ok(validNumber(rule,value),path+' '+value)}
  for(const value of bad)assert.ok(numberIssue(id,path,value,c.d),path+' '+value);
 }
 const pct=numberRule('essay','criteria.1.percent',{});
 for(const v of ['101','25%','7q','-1','+1','0.5'])assert.equal(acceptsDraft(pct,v),false);
 assert.equal(acceptsDraft(pct,''),true);assert.equal(validNumber(pct,''),false);
 const c=makeConfig('essay','maximum');c.criteria[1].percent='75rr';
 assert.equal(grade('essay',c,demoAnswer('essay',c)).status,'config');
});

test('Пустая переменная варианта открывается командой и показывает плавающую метку',()=>{
 for(const id of ['single','multi']){
  const c=makeConfig(id),state={edit:'d.items.0'};
  const command=author(id,c,state);
  assert.match(command,/data-b="option-variable"/);
  assert.doesNotMatch(command,/data-path="d.items.0.variable"/);
  const empty=author(id,c,{...state,editVariable:true});
  assert.match(empty,/data-path="d.items.0.variable" value=""/);
  assert.match(empty,/pg-jump-label-text">Переменная</);
  c.d.items[0].variable='position_1';
  const filled=author(id,c,state);
  assert.match(filled,/data-path="d.items.0.variable" value="position_1"/);
  assert.doesNotMatch(filled,/data-b="option-variable"/);
 }
});

test('Количество ответов подключается отдельно и поддерживает каждую границу независимо',()=>{
 for(const level of ['first','typical','maximum']){
  const html=author('multi',makeConfig('multi',level));
  assert.equal(html.includes('data-path="d.min"'),level==='maximum');
  assert.equal(html.includes('data-path="d.max"'),level==='maximum');
  assert.equal(html.includes('data-footer-option="choiceCount"'),level!=='maximum');
 }
 assert.doesNotMatch(author('single',makeConfig('single')),/data-footer-option="choiceCount"/);
 const c=makeConfig('multi'),key=demoAnswer('multi',c);
 const one={...key,sels:key.sels.slice(0,1)},all={...key,sels:c.d.items.map(i=>i.id)};
 Object.assign(c.d,{limitChoices:true,min:2,max:''});
 assert.equal(grade('multi',c,one).status,'invalid');
 assert.equal(grade('multi',c,key).ratio,1);
 Object.assign(c.d,{min:'',max:2});
 assert.equal(grade('multi',c,all).status,'invalid');
 assert.equal(grade('multi',c,one).ratio,0);
 c.d.limitChoices=false;
 assert.equal(grade('multi',c,all).status,'graded');
 delete c.d.limitChoices;
 assert.equal(grade('multi',c,all).status,'invalid');
});

test('Утверждение использует редактор правильного ответа в строке заголовка',()=>{
 const c=makeConfig('boolean'),answer=demoAnswer('boolean',c);
 const html=author('boolean',c);
 assert.match(html,/answer-card"><div class="checking-header">[^<]*<[^>]+group-heading[^>]*><span>Правильный ответ<\/span>.*?data-choice="d.truth"/);
 assert.doesNotMatch(html,/>Эталон</);
 assert.equal(grade('boolean',c,answer).ratio,1);
 c.d.truth=c.d.truth==='верно'?'неверно':'верно';
 assert.equal(grade('boolean',c,answer).ratio,0);
 answer.value=c.d.truth;
 assert.equal(grade('boolean',c,answer).ratio,1);
});

test('Виды выбора, включая ранее сохранённые значения, дают один набор вариантов',()=>{
 for(const id of ['single','multi']){
  const c=makeConfig(id),state={type:id,draft:c,enabled:true};
  const inline=mountInlineAuthor({addEventListener(){}},{read:()=>state});
  for(const [old,wrap] of [['список',false],['выпадающий список',false],['карточки',true],['кнопки',true]]){
   c.d.presentation=old;
   const editor=inline.choices(),submitted=learner(id,c,demoAnswer(id,c),{view:'readonly'});
   assert.equal(editor.includes('ia-buttons'),wrap);
   assert.equal(submitted.includes('ia-buttons'),wrap);
   assert.doesNotMatch(editor+submitted,/<select|type="(?:radio|checkbox)"/);
   assert.equal((editor.match(/class="ia-remove"/g)||[]).length,c.d.items.length);
   const html=author(id,c,{edit:'d.items.0',choice:'d.presentation'});
   assert.doesNotMatch(html,/data-b="(?:option-details|row-up|row-down)"|data-value="(?:карточки|выпадающий список)"/);
   assert.match(html,/data-value="кнопки"/);
  }
  inline.destroy();
 }
});

test('Условие видно под критерием ручной оценки, пустой комментарий не выводится',()=>{
 const c=makeConfig('essay');
 c.criteria[1].condition='Указать <этап> & срок';
 c.criteria[0].condition='  ';
 c.rubric='по критериям';
 const html=author('essay',c);
 assert.match(html,/class="criterion-comment" id="bank-criterion-condition-1">Указать &lt;этап&gt; &amp; срок</);
 assert.doesNotMatch(html,/bank-criterion-condition-0/);
 c.rubric='целостно';
 assert.doesNotMatch(author('essay',c),/class="criterion-comment"/);
 const automatic=makeConfig('multi');
 automatic.rubric='по критериям';
 assert.doesNotMatch(author('multi',automatic),/class="criterion-comment"/);
});

test('Выбор изображения оценивается по ID независимо от подписи и порядка',async()=>{
 const {markChoiceCorrect}=await import('../question-model.mjs');
 const c=makeConfig('image-choice'),a=demoAnswer('image-choice',c);
 c.d.items.forEach(item=>item.label='Фото');c.d.shuffle=true;
 assert.equal(grade('image-choice',c,a).ratio,1);
 markChoiceCorrect('image-choice',c.d,c.d.items[0].id,true);
 assert.equal(c.d.items.filter(i=>i.key).length,1);
 assert.equal(grade('image-choice',c,a).ratio,0);
 a.sels=[c.d.items[0].id];assert.equal(grade('image-choice',c,a).ratio,1);
 delete c.d.items[0].image;assert.equal(grade('image-choice',c,a).status,'config');
});

test('Файл без ограничений принимает любые форматы и размеры, а правила включаются по одному',()=>{
 const c=makeConfig('file'),a=blank('file',c),file={name:'фото.PNG',type:'image/png',size:2*1024*1024};
 const render=()=>author('file',c);
 for(const key of ['formats','mb','count']){
  assert.ok(render().includes('data-footer-option="'+key+'"'));
  assert.ok(!render().includes('data-path="d.'+key+'"'));
 }
 assert.ok(mediaAllowed(file,c.d));
 c.d.formats='.txt';assert.ok(!mediaAllowed(file,c.d));
 c.d.formats='.png';assert.ok(mediaAllowed(file,c.d));
 c.d.mb=1;assert.ok(!mediaAllowed(file,c.d));
 delete c.d.formats;assert.ok(!mediaAllowed(file,c.d));
 delete c.d.mb;c.d.count=1;
 assert.ok(mediaAllowed(file,c.d));
 assert.doesNotMatch(learner('file',c,a,{view:'unanswered'}),/type="file"[^>]+multiple/);
 delete c.d.count;
 assert.match(learner('file',c,a,{view:'unanswered'}),/type="file"[^>]+multiple/);
});

test('Список и изображения переключают ключи, проверку и редактор лимита вместе',()=>{
 for(const id of ['single','image-choice']){
  const c=makeConfig(id);c.d.multiple=true;
  const items=c.d.items;for(const item of items)item.key=false;
  for(const item of [items[0],items[2]])markChoiceCorrect(id,c.d,item.id,true);
  const a=demoAnswer(id,c);assert.deepEqual(a.sels,[items[0].id,items[2].id]);
  assert.match(author(id,c),/data-footer-option="choiceCount"/);
  assert.equal(grade(id,c,a).ratio,1);
  a.sels.pop();assert.equal(grade(id,c,a).ratio,0);
  c.d.limitChoices=true;c.d.min=2;
  assert.equal(grade(id,c,a).status,'invalid');
 }
});

test('Произвольные подписи логического вопроса применяются к обеим кнопкам и эталону',()=>{
 const c=makeConfig('boolean');c.d.truth='неверно';
 const a=demoAnswer('boolean',c);
 c.d.labels=['Действует','Истёк'];
 assert.equal(reference('boolean',c.d,a),'Истёк');
 assert.match(learner('boolean',c,a,{view:'unanswered'}),/aria-label="Истёк"[^>]+data-value="неверно"/);
 assert.equal(grade('boolean',c,a).ratio,1);
 c.d.labels=['да','да'];assert.equal(grade('boolean',c,a).status,'config');
 delete c.d.labels;assert.equal(reference('boolean',c.d,a),'неверно');
});
