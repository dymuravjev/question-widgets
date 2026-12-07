import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults, maximumDefaults, availableQuestionOptions, addQuestionOption, removeQuestionOption, answerOptionOrder, validateAnswer, evaluate} from '../logic.mjs';
import {countLength, lengthOptions, essayCounter} from '../text-length.mjs';
import {byId, makeConfig, visibleTypes} from '../question-catalog.mjs';
import {grade, blank, demoAnswer} from '../question-model.mjs';
import {author} from '../question-author.mjs';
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
 Object.assign(c.d,{min:2,max:4,minUnit:'paragraphs',maxUnit:'words'});
 const a=blank('essay',c);Object.assign(a,{value:'Один абзац',touched:true});
 assert.equal(grade('essay',c,a).status,'invalid');
 a.value='Один.\nДва.';assert.equal(grade('essay',c,a).status,'pending');
 assert.match(essayCounter(a.value,c.d),/^2 абз\..*2 слов/);
 a.value+=' Три четыре пять.';assert.equal(grade('essay',c,a).status,'invalid');
});
test('Общие панели всех типов используют эталонные компоненты при каждой заполненности',()=>{
 assert.equal(visibleTypes.length,7);
 const ids=Object.keys(byId).filter(id=>!['text','number'].includes(id));
 assert.equal(ids.length,29);
 for(const id of ids)for(const level of ['first','typical','maximum']){
  const c=makeConfig(id,level),html=author(id,c,{choice:'difficulty'});
  for(const key of ['pe__head','pg-jump-content','combobox__menu','difficulty-menu-points','criterion-summary']) {
   if(key==='criterion-summary'&&c.score==='без оценки')continue;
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
