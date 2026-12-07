import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults, maximumDefaults, availableQuestionOptions, addQuestionOption, removeQuestionOption, answerOptionOrder, validateAnswer, evaluate} from '../logic.mjs';
import {countLength, lengthOptions, essayCounter, essayLengthUnit} from '../text-length.mjs';
import {byId, makeConfig, visibleTypes, manualOnly} from '../question-catalog.mjs';
import {grade, blank, demoAnswer} from '../question-model.mjs';
import {author} from '../question-author.mjs';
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
 Object.assign(c.d,{min:2,max:3,lengthUnit:'paragraphs'});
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
 assert.equal(visibleTypes.length,7);
 const ids=Object.keys(byId).filter(id=>!['text','number'].includes(id));
 assert.equal(ids.length,29);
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
 const listeners=new Map(),root={ownerDocument:{},addEventListener:(type,fn)=>listeners.set(type,fn)};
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
 const pick=control({iaPick:draft.d.items[1].id});pick.checked=true;listeners.get('change')({target:pick});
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
 Object.assign(c.d,{template:'Старый шаблон',reference:'Старый эталон'});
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
