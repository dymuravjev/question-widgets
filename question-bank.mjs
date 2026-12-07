import {guardNumbers,numberRule,learnerNumberRule,numberIssue,validNumber} from './bank-numbers.mjs';
import {mountInlineAuthor} from './inline-author.mjs';
import {positionMenus, layoutChips, positionFooterMenus, reviewRow, refreshOutcomeIcon} from './pg-kit.mjs';
import {essayCounter,hasEssayLimit} from './text-length.mjs';
import {toolbarType, typePanel, restoreTypePanel, installTypeNavigation} from './type-navigation.mjs';
import {visibilityFormula} from './logic.mjs';
import {visibleTypes,sections,byId,makeConfig,difficulty,keyList,manualOnly,choiceCountLimits,singleChoice,optionChoice,multipleChoice,fileLimitDefaults,truthButtons} from './question-catalog.mjs';
import {assessmentCriteria,blank,grade,problem,demoAnswer,words,mediaAllowed,bounded,choiceOrder,orderedChoices,markChoiceCorrect} from './question-model.mjs';
import {author,h,act,glyph,upload,choiceOption,criterionIcon,freshRow,putPath,getPath} from './question-author.mjs';
import {learner,titleText,reference} from './question-learner.mjs';
import {checkCode} from './question-code.mjs';
const clone=structuredClone,legacy=new Set(['number','text']);
const levels={first:'Первый вход',typical:'Типовая',maximum:'Максимальная'};
const views={unanswered:'Без ответа',readonly:'Ответ сдан',result:'Результат',reference:'Результат и эталон'};
const {reference:referenceView,...essayViews}=views;
const radios=(title,axis,values,selected)=>'<div class="df-group">'+h(title)+'</div><div class="df-options" role="radiogroup" aria-label="'+h(title)+'">'+Object.entries(values).map(([v,title])=>act(axis,title,'<span class="df-radio__box"></span><span class="df-radio__text">'+h(title)+'</span>','system-option df-radio '+(selected===v?'is-on':''),'data-value="'+v+'" role="radio" aria-checked="'+(selected===v)+'"')).join('')+'</div>';
export function mountBank(onLegacy,attachments){
 const original=document.querySelector('.demo-frame'),frame=document.createElement('div'),dialog=document.createElement('dialog');
 frame.className='df demo-frame bank';frame.hidden=true;
 frame.innerHTML=original.querySelector('header').outerHTML+'<main class="layout"><section class="demo"><div class="demo-left"><div class="bk-preview"></div><div class="bk-actions"></div></div><div class="demo-right bk-settings"></div></section><aside class="system df-panel bk-system"></aside></main>';
 dialog.className='bk-catalog';dialog.setAttribute('aria-label','Типы вопросов');document.body.append(frame,dialog);
 const $=s=>frame.querySelector(s),profiles=new Map(),urls=new Set();
 let id='number',level='typical',view='unanswered',context='isolated',session,editCopy,editNew=false,ink='#245e9c',armed='',pg=true,opts=false,showHint=false,error='',feedback='',recording=null,runId=0,condition=true,returnFocus,drag='',nodeDrag='',tempLine=null,mediaEpoch=0;
 const tracked=f=>{const url=URL.createObjectURL(f);urls.add(url);return url};
 const get=()=>session,c=()=>get().config,a=()=>get().answer;
 let questions;
 let materialPlace='',choice='',iconQuery='',iconCategory='featured',editVariable=false,keyUndo=null;
 const dirty=()=>JSON.stringify(c())!==JSON.stringify(session.saved);
 const locked=()=>view!=='unanswered',u=()=>({view,materialPlace,materialMenu:materialPlace?attachments.menu(materialPlace!=='card'):'',armed,ink,edit:session.edit,opts,recording,error,choice,editVariable,dirty:dirty(),iconQuery,iconCategory});
 const inlineAuthor=mountInlineAuthor($('.bk-preview'),{
  read:()=>({seed:session?.answer?.seed,enabled:!!session&&!frame.hidden&&!locked()&&!session.deleted,draft:session?.config,type:id,selected:session?.answer?.sels}),
  onEdit(change){
   if(change.kind==='item'&&session.edit.startsWith('d.items.')&&getPath(c(),session.edit)?.id===change.id&&editCopy)editCopy.label=change.value;
   error='';feedback='';
   const index=change.id?c().d.items.findIndex(item=>item.id===change.id):-1,path=index<0?change.key:'d.items.'+index+'.label';
   const field=$('.bk-settings [data-path="'+path+'"]');
   if(field){field.value=change.value;if(field.tagName==='TEXTAREA')grow(field)}
   if(index>=0)syncInlineChoice(c().d.items[index],index);
   $('.bk-settings .field-error')?.remove();
   const reset=$('.bk-settings .pe__reset');if(reset)reset.disabled=!dirty();
   const check=$('[data-b="check"]');if(check)check.disabled=!!problem(id,c());
   const status=$('.bk-actions .status');if(status)status.remove();
  },
  onPick:pickAnswer
 });
 function pickAnswer(key,checked){
  a().sels=singleChoice(id,c().d)?[key]:checked?[...new Set([...a().sels,key])]:a().sels.filter(x=>x!==key);
  changed();
 }
 function syncInlineChoice(item,index){
  const list=$('.choice-list');
  if(!list)return;
  const selector='[data-choice-item="'+CSS.escape(item.id)+'"]';
  let row=list.querySelector(selector);
  if(!row){
   list.insertAdjacentHTML('beforeend',choiceOption(id,c(),u(),item,index));
   row=list.querySelector(selector);
  }else{
   const label=item.label||'Новый вариант';
   const trigger=row.querySelector('[data-b="row-open"]'),remove=row.querySelector('[data-b="drop-choice"]');
   if(trigger){(trigger.querySelector('[data-choice-label]')||trigger).textContent=label;trigger.title=label;trigger.setAttribute('aria-label',label)}
   if(remove){remove.title='Удалить вариант '+label;remove.setAttribute('aria-label',remove.title)}
   row.querySelector('[data-option-key]').setAttribute('aria-label','Правильный ответ: '+label);
  }
  const order=orderedChoices(c().d),following=order[order.indexOf(item)+1];
  const next=following?list.querySelector('[data-choice-item="'+CSS.escape(following.id)+'"]'):null;
  if(row.nextElementSibling!==next)list.insertBefore(row,next);
 }
 const stopRecording=(discard=true)=>{mediaEpoch++;if(recording){const r=recording;recording=null;r.discard=discard;clearTimeout(r.timer);if(r.rec.state!=='inactive')r.rec.stop();r.stream.getTracks().forEach(t=>t.stop())}};
 function clearTransient(){materialPlace='';choice='';stopRecording();runId++;armed='';editCopy=null;editNew=false;error='';feedback='';opts=false;showHint=false;tempLine=null;if(session)session.edit=''}
 function setAnswer(){session.answer=blank(id,c(),(a()?.seed??0)+1);view='unanswered';feedback='';armed='';runId++;tempLine=null}
 function openType(next,push=true){
  if(!Object.hasOwn(byId,next))next='number';
  closeTypeMenu();
  if(session?.edit)cancelRow();clearTransient();dialog.open&&dialog.close();id=next==='multi'?'single':next;
  if(push){const url=new URL(location.href);url.searchParams.delete('catalog');url.searchParams.delete('type');history.pushState({...history.state,widgetType:next},'',url)}
  const old=legacy.has(id);original.hidden=!old;frame.hidden=old;
  if(old){onLegacy(id);return}
  const k=id+'-'+level;
  if(!profiles.has(k)){const first=createQuestion(level,next);profiles.set(k,{items:[first],active:first})}
  questions=profiles.get(k);session=questions.active;pg=true;view='unanswered';condition=true;render();
 }
 function createQuestion(example,sourceType=id){
  const config=makeConfig(sourceType,example);
  return {config,saved:clone(config),answer:blank(id,config),edit:'',comment:false,deleted:false};
 }
 function activateQuestion(next){
  if(session.edit){
   const row=getPath(c(),session.edit);
   if(editNew&&!String(row?.label??row?.name??'').trim())cancelRow();else collapse();
  }
  clearTransient();questions.active=session=next;pg=true;view='unanswered';condition=true;render();
  $('.bk-preview [data-ia-field="title"]')?.focus();
 }
 function inactiveQuestion(question,index){
  const title=question.deleted?'Виджет удалён':question.config.title||'Вопрос';
  return act('activate-question',title,'<strong>'+h(title)+'</strong>'+(question.config.description?'<span>'+h(question.config.description)+'</span>':''),'widget wg inactive-question','data-i="'+index+'"');
 }
 function catalogOpen(){
  if(dialog.open)return;returnFocus=document.activeElement;
  dialog.innerHTML='<header><h2>Типы вопросов</h2><button aria-label="Закрыть" data-close>×</button></header><input aria-label="Найти тип вопроса" placeholder="Найти" type="search"><div class="bk-catalog-list"></div>';
  const list=filter=>{const q=filter.trim().toLocaleLowerCase('ru');dialog.querySelector('.bk-catalog-list').innerHTML=sections.map((s,i)=>{const rows=visibleTypes.filter(t=>t.section===i&&t.name.toLocaleLowerCase('ru').includes(q));return rows.length?'<section><h3>'+h(s)+'</h3>'+rows.map(t=>'<button data-type="'+t.id+'"><span>'+h(t.name)+'</span>'+(id===t.id?'<b>✓</b>':'')+'</button>').join('')+'</section>':''}).join('')||'<p>Ничего не найдено</p>'};list('');dialog.querySelector('input').oninput=e=>list(e.target.value);dialog.showModal();dialog.querySelector('input').focus()
 }
 dialog.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('[data-close]')||e.target===dialog){dialog.close();return}const b=e.target.closest('[data-type]');if(b)openType(b.dataset.type)});
 dialog.addEventListener('close',()=>{if(returnFocus?.isConnected&&returnFocus.getClientRects().length)returnFocus.focus()});
 const closeTypeMenu=installTypeNavigation(openType, catalogOpen);
 function draw(){
  const el=$('.bk-draw');if(!el)return;const ctx=el.getContext('2d');ctx.clearRect(0,0,el.width,el.height);
  for(const line of [...a().drawing,...(tempLine?[tempLine]:[])]){if(!line.points.length)continue;ctx.strokeStyle=line.color;ctx.fillStyle=line.color;ctx.lineWidth=el.width/170;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
  const [[x,y]]=line.points;ctx.moveTo(x*el.width,y*el.height);for(const [x,y] of line.points)ctx.lineTo(x*el.width,y*el.height);ctx.stroke();if(line.points.length===1){ctx.beginPath();ctx.arc(x*el.width,y*el.height,ctx.lineWidth/2,0,Math.PI*2);ctx.fill()}}
 }
 const button=(key,title,content,cls='')=>act(key,title,content,'tb__btn '+cls);
 function left(){
 const cfg=c(),ans=a(),s=u(),hidden=cfg.opts.includes('visible')&&!visibilityFormula(cfg.visibleWhen,condition).value,valid=problem(id,cfg);
 let card='',result='',review='';
 if(session.deleted)card='<div class="widget-placeholder">Виджет удалён '+act('restore','Восстановить виджет','Добавить виджет','bk-link')+'</div>';
 else if(hidden)card='<div class="widget-placeholder">Виджет скрыт по условию видимости.</div>';
 else{
 const inspect=['result','reference'].includes(view),out=inspect?grade(id,cfg,ans):null;
 if(out){result='<div class="bk-result '+(out.status==='graded'&&out.ratio===1?'correct':'')+'" role="status">'+h(out.message)+'</div>';
 if(out.status==='pending'||out.status==='graded'&&ans.review!=null){if(id==='steps'&&cfg.mode==='автоматическая')review=cfg.d.steps.filter(st=>st.kind==='развёрнутый').map(st=>'<div class="bk-sub">'+h(st.label)+'</div>'+[100,0].map(p=>act('review-step',p+'%',p+'%','bk-token','data-key="'+st.id+'" data-value="'+p+'"')).join('')).join('');
 else {
  const criteria=cfg.rubric==='по критериям',items=assessmentCriteria(id,cfg);
  review='<div class="review-criteria" role="radiogroup" aria-label="Результат проверки">'+items.map(item=>reviewRow(item,criterionIcon(item),{attrs:'data-b="review" data-index="'+cfg.criteria.indexOf(item)+'" data-value="'+h(item.percent)+'"',checked:ans.review===Number(item.percent)&&(ans.reviewIndex==null||ans.reviewIndex===cfg.criteria.indexOf(item)),criteria,score:(Math.round(cfg.points*item.percent)/100)+' из '+cfg.points+' баллов'})).join('')+'</div>';
 }}
 if(view==='reference'&&!valid){
  const ref=reference(id,cfg.d,demoAnswer(id,cfg,ans.seed));
  let content=h(ref);
  if(id==='puzzle')content='<img src="'+h(cfg.d.image)+'" alt="Собранный пазл">';
  if(id==='image-choice'){
   content=cfg.d.items.filter(item=>item.key).map(item=>'<div class="reference-choice"><img class="reference-choice-picture" src="'+h(item.image)+'" alt="'+h(item.label)+'"><span title="'+h(item.label)+'">'+h(item.label)+'</span></div>').join('');
  }
  if(content)result+='<div class="bk-reference"><small>Эталон</small>'+content+'</div>';
 }
 }
 let editor='';try{const choices=inlineAuthor.choices();
 editor=choices??learner(id,cfg,ans,s)}catch{editor='<div class="field-error">Проверьте параметры вопроса.</div>'}
 const decorating=!locked(),handles=decorating?['up','left','right'].map(side=>'<span aria-hidden="true" class="wg__plus wg__plus--'+side+'"></span>').join('')+act('add-question','Добавить вопрос',glyph('e95d')+'<span>вопрос</span>','question-add'): '';
 card='<article class="widget wg'+(decorating?' is-active':'')+'">'+handles+'<div class="wg__content widget-content"><h2 class="widget-title">'+(inlineAuthor.field('title') ?? ('<span class="question-label '+(!cfg.title?'question-placeholder':'')+'">'+h(titleText(id,cfg,ans)||'Текст вопроса')+'</span>'))+(cfg.opts.includes('required')?'<sup class="required-star">*</sup>':'')+(cfg.opts.includes('hint')?act('hint','Подсказка','ⓘ','hint-btn'):'')+'</h2>'+(showHint?'<div class="bk-muted">'+h(cfg.hint)+'</div>':'')+(inlineAuthor.field('description') ?? (cfg.description?'<div class="widget-description">'+h(cfg.description)+'</div>':''))+(cfg.opts.includes('materials')?cfg.materials.map(f=>'<a class="bk-material" href="'+h(f.url)+'" target="_blank" rel="noopener">'+h(f.name)+'</a>').join(''):'')+editor+
 '<div class="bk-extra">'+(!locked()&&cfg.opts.includes('comment')?act('comment','Комментировать',glyph('e65d'),'bk-link'):'')+(!locked()&&cfg.opts.includes('attach')?upload('Приложить файл','extras','*/*',true):'')+'</div>'+
 (cfg.opts.includes('comment')&&(ans.comment||session.comment)?'<textarea class="answer-comment" rows="2" placeholder="Комментарий" aria-label="Комментарий" data-comment '+(locked()?'readonly':'')+'>'+h(ans.comment)+'</textarea>':'')+(cfg.opts.includes('attach')?ans.attachments.map(f=>'<a class="bk-material" href="'+h(f.url)+'" target="_blank" rel="noopener">'+h(f.name)+'</a>').join(''):'')+result+'</div></article>'}
 const toolbar='<div class="widget-toolbar tb tb--style-info">'+button('close-pg','Свернуть настройки',glyph('e9a9'))+toolbarType(id,multipleChoice(id,cfg.d))+button('settings','Настроить',glyph('e75d'))+button('delete','Удалить виджет',glyph('eb72'),'tb__btn--delete')+'</div>';
 const stack=questions.items.map((q,i)=>q===session?'<div>'+toolbar+card+'</div>':inactiveQuestion(q,i)).join('');
 $('.bk-preview').innerHTML='<div class="widget-size">'+(context==='assignment'?'<div class="test-context"><div class="context-top">Контрольная работа · Раздел 1</div><div class="context-name">Проверка знаний</div></div>':'')+'<div class="question-stack">'+stack+'</div></div>';
 if(locked())for(const el of $('.bk-preview').querySelectorAll('.bk-entry input,.bk-entry select,.bk-entry textarea,.bk-entry button'))if(!['step-prev','step-next'].includes(el.dataset.b))el.disabled=true;
 $('.bk-actions').innerHTML='<div class="demo-actions">'+act('check','Проверить ответ','Проверить ответ','btn btn--outlined btn--style-primary btn--size-xl',session.deleted||hidden||valid?'disabled':'')+act('clear','Очистить','Очистить','btn btn--outlined btn--style-default btn--size-xl')+(feedback?'<span class="status" role="status">'+h(feedback)+'</span>':'')+(review?'<div class="bk-review">'+review+'</div>':'')+'</div>';draw();
 }
 function grow(el){
  const inset=el.closest('.pg-jump-right')?2:0,min=20*Number(el.dataset.minRows||1)+inset;
  const max=el.dataset.maxRows?20*Number(el.dataset.maxRows)+inset:110;
  const offset=el.scrollTop;el.style.height=min+'px';el.style.height=Math.min(max,Math.max(min,el.scrollHeight))+'px';el.scrollTop=offset;
 }
 function position(){positionMenus($('.bk-settings .pg-scroll'))}
 function arrange(){const foot=$('.bk-settings .pg-footer');if(foot){layoutChips(foot);positionFooterMenus(foot.parentElement,{id:'materials',placement:materialPlace})}position()}
 window.addEventListener('resize',()=>{if(!frame.hidden)arrange()});
 frame.addEventListener('scroll',position,{capture:true,passive:true});
 function right(){
  const target=$('.bk-settings'),offset=target.querySelector('.pg-scroll')?.scrollTop||0;
  target.innerHTML=pg&&!session.deleted?author(id,c(),u()):'';
  target.querySelectorAll('textarea[data-min-rows]').forEach(grow);
  for(const el of target.querySelectorAll('input[data-path]')){
   const rule=fieldRule(el);
   if(rule&&!rule.list)el.inputMode=rule.format==='integer'?'numeric':'decimal';
  }
  const scr=target.querySelector('.pg-scroll');if(scr)scr.scrollTop=offset;
  arrange();
 }
 function closeChoice(focus=false){
  const key=choice;choice='';right();if(focus)$('[data-choice="'+CSS.escape(key)+'"]')?.focus({preventScroll:true});
 }
 function refreshIcons(){refreshOutcomeIcon($('.outcome-icon-picker'),{query:iconQuery,category:iconCategory});position()}
 function side(){ $('.bk-system').innerHTML='<div class="df-panel__top"><section class="df-card df-card--scen">'+radios('Заполненность','level',levels,level)+radios('Состояние ответа','view',id==='essay'?essayViews:views,view)+typePanel(id)+radios('Контекст','context',{isolated:'Отдельный виджет',assignment:'В контексте задания'},context)+(c().opts.includes('visible')?'<label class="bk-check"><input type="checkbox" data-condition-bank '+(condition?'checked':'')+'> Условие выполнено</label>':'')+'</section></div>';restoreTypePanel($('.bk-system'))}
 function render(){if(!id||legacy.has(id))return;left();right();side()}
 function changed(){a().touched=true;a().review=null;a().reviews={};delete a().testRatio;view='unanswered';feedback='';runId++}
 function cancelRow(){
  if(!session.edit)return;
  if(keyUndo)for(const item of c().d.items){
   const before=keyUndo.get(item.id);if(before)Object.assign(item,before);
  }
  if(editNew){
   const parts=session.edit.split('.'),i=Number(parts.pop());getPath(c(),parts.join('.')).splice(i,1);
  }else if(editCopy){
   putPath(c(),session.edit,clone(editCopy));
  }
  collapse();
 }
 function collapse(){session.edit='';editCopy=null;editNew=false;editVariable=false;keyUndo=null}
 function edit(path,added=false){
  if(!added)cancelRow();
  session.edit=path;editCopy=clone(getPath(c(),path));editNew=added;editVariable=Boolean(editCopy.variable);
  right();const el=$('.bk-editor .input__control');el?.focus({preventScroll:true});
 }
 function keyValues(item){return {key:item.key,chosen:item.chosen,otherwise:item.otherwise}}
 function pickCorrect(el){
  const d=c().d,item=d.items.find(row=>row.id===el.dataset.optionKey);
  if(!item)return;
  const edited=getPath(c(),session.edit),inside=edited===item;
  // Changes made to the open row are reversible, including the previous single-choice key.
  if(inside&&singleChoice(id,d)&&!keyUndo)keyUndo=new Map(d.items.filter(row=>row!==item).map(row=>[row.id,keyValues(row)]));
  const before=edited&&keyValues(edited);
  markChoiceCorrect(id,d,item.id,el.checked);
  if(!inside&&editCopy&&before){
   if(singleChoice(id,d))keyUndo=null;
   for(const name of ['key','chosen','otherwise'])if(before[name]!==edited[name])editCopy[name]=edited[name];
   if(multipleChoice(id,d))keyUndo?.delete(item.id);
  }
  error='';resetAfterDraftChange();render();
  $('.choice-list [data-option-key="'+CSS.escape(item.id)+'"]')?.focus({preventScroll:true});
 }
 function newCriterion(){cancelRow();c().criteria.push({name:'',condition:'',percent:25,color:'#eeba55'});edit('criteria.'+(c().criteria.length-1),true)}
 frame.addEventListener('focusin',e=>{if(e.target.hasAttribute('data-new-criterion'))newCriterion()});
 function resetRuntime(){const seed=a().seed;session.answer=blank(id,c(),seed);view='unanswered';feedback='';armed='';runId++}
 function resetAfterDraftChange(){
  if(optionChoice(id)){
   const active=new Set(c().d.items.map(item=>item.id));a().sels=a().sels.filter(key=>active.has(key));
   if(singleChoice(id,c().d))a().sels=a().sels.slice(0,1);
   a().review=null;view='unanswered';feedback='';runId++;
  }else resetRuntime();
 }
 function fieldRule(el){
  if(!session||!el.matches('input:not([type=checkbox],[type=radio],[type=file])'))return null;
  return el.dataset.path?numberRule(id,el.dataset.path,c().d):learnerNumberRule(id,el,c().d);
 }
 guardNumbers(frame,fieldRule);
 function commitProp(el){
 const path=el.dataset.path;if(!path)return;
 const rule=numberRule(id,path,c().d);
 let value=el.type==='checkbox'?el.checked:el.value;
 if(rule&&!rule.list&&value!==''){
  const normalized=value.replace(',','.');
  if(Number.isFinite(Number(normalized)))value=rule.asText?normalized:Number(normalized);
 }
 if(getPath(c(),path)===value)return false;
 putPath(c(),path,value);
 if(path==='difficulty'&&value!=='свой балл')c().points=difficulty.indexOf(value)+1;
 if(path==='points'&&c().points!==difficulty.indexOf(c().difficulty)+1)c().difficulty='свой балл';
 error='';if(path!=='title'&&path!=='description'&&!path.startsWith('d.labels.'))resetAfterDraftChange();
 return true;
 }
 function updateAnswer(el){
 if(locked())return;
 if(el.hasAttribute('data-comment')){a().comment=el.value;return}
 if(el.hasAttribute('data-ans')){const k=el.dataset.ans;if(k==='value')a().value=el.value;else a().map[k]=el.value;changed();const counter=$('[data-word-count]');if(counter)counter.textContent=essayCounter(a().value,c().d)}
 }
 frame.addEventListener('input',e=>{
  e.stopPropagation();const el=e.target;
  if(el.hasAttribute('data-icon-search')){iconQuery=el.value;refreshIcons();return}
  if(el.dataset.path&&el.matches('input:not([type=checkbox]),textarea')){
   commitProp(el);left();
   if(el.dataset.path.startsWith('d.labels.')){
    const trigger=$('[data-choice="d.truth"]');
    const label=truthButtons(c().d).find(([value])=>value===c().d.truth)[1];
    trigger.querySelector('.btn__caption').textContent=label;
    trigger.setAttribute('aria-label','Правильный ответ: '+label);
   }
   if(el.tagName==='TEXTAREA')grow(el);
   const name=el.closest('.criterion-edit-title')?.querySelector('span');if(name)name.textContent=el.value||el.placeholder;
   const reset=$('.bk-settings .pe__reset');if(reset)reset.disabled=!dirty();
  }else updateAnswer(el);
 });
 frame.addEventListener('change',async e=>{e.stopPropagation();const el=e.target;
 if(el.hasAttribute('data-option-key')){pickCorrect(el);return}
 if(el.dataset.upload){await loadFiles(el);return}
 if(el.hasAttribute('data-condition-bank')){condition=el.checked;left();return}
 if(el.dataset.path){if(!commitProp(el))return;if(el.tagName==='SELECT'||el.type==='checkbox')render();else {left();side()}return}
 if(el.dataset.colkey){const key=el.dataset.colkey,prev=keyList(getPath(c(),key));const next=el.checked?(c().d.multiple?[...new Set([...prev,el.value])]:[el.value]):prev.filter(v=>v!==el.value);putPath(c(),key,next.join(','));resetRuntime();render();return}
 if(locked())return;
 if(el.dataset.matrix){const k=el.dataset.matrix,list=a().map[k]||[];a().map[k]=c().d.multiple?(el.checked?[...new Set([...list,el.value])]:list.filter(t=>t!==el.value)):[el.value];changed()}
 else if(el.hasAttribute('data-coordinate')){const k=armed||c().d.zones[0]?.id,p=[...(a().map[k]||[50,50])];if(!validNumber(fieldRule(el),el.value))return;p[el.dataset.coordinate]=Number(el.value.replace(',','.'));a().map[k]=p;changed();left()}
 else if(el.dataset.ans){updateAnswer(el);if(['match','tree','diagram','algorithm'].includes(id))left()}
 });
 const imageReplacements=new WeakMap();
 async function loadChoiceImages(files,path,cfg,owner){
  const append=path==='image-options';
  const item=append?null:cfg.d.items.find(row=>row.id===path.slice('image-option:'.length));
  if(!append&&!item)return;
  const token={};
  if(item)imageReplacements.set(item,token);
  const current=()=>session===owner&&c()===cfg&&(!item||(cfg.d.items.includes(item)&&imageReplacements.get(item)===token));
  const images=[];
  let applied=false;
  try{
   for(const file of files){
    if(!file.type.startsWith('image/'))throw Error('Выберите файл изображения.');
    images.push({image:tracked(file),label:file.name.replace(/\.[^.]+$/,'')||file.name});
   }
   await Promise.all(images.map(async data=>{
    const preview=new Image();preview.src=data.image;
    try{await preview.decode()}catch{throw Error('Не удалось открыть изображение.')}
   }));
   if(!current())return;
   if(append)cfg.d.items.push(...images.map(data=>({...freshRow('image-choice','items',cfg),...data})));
   else item.image=images[0].image;
   applied=true;error='';resetAfterDraftChange();
  }catch(e){if(current())throw e}
  finally{
   if(item&&imageReplacements.get(item)===token)imageReplacements.delete(item);
   if(!applied)for(const data of images){URL.revokeObjectURL(data.image);urls.delete(data.image)}
  }
 }
 async function loadFiles(el){
  const files=[...el.files],path=el.dataset.upload,cfg=c(),owner=session,answer=a(),currentId=id;if(!files.length)return;
  try{if(path==='answer'){
   if((cfg.d.count!=null&&files.length+answer.files.length>cfg.d.count)||files.some(f=>!mediaAllowed(f,cfg.d)))throw Error('Проверьте формат, размер и количество файлов.');
   const incoming=[];
   for(const f of files){const url=tracked(f);if(['audio','video'].includes(currentId)){
    const duration=await new Promise((ok,no)=>{const m=document.createElement(currentId),timer=setTimeout(()=>no(Error('Не удалось прочитать длительность записи.')),6000);m.onloadedmetadata=()=>{clearTimeout(timer);ok(m.duration)};m.onerror=()=>{clearTimeout(timer);no(Error('Не удалось открыть запись.'))};m.src=url});
    if(!Number.isFinite(duration)||duration>cfg.d.seconds)throw Error('Проверьте длительность записи.');
   }incoming.push({url,name:f.name})}
   if(session!==owner||a()!==answer||locked())return;answer.files.push(...incoming);changed()
  }else if(path==='image-options'||path.startsWith('image-option:')){
   await loadChoiceImages(files,path,cfg,owner);
  }else if(path==='extras'){answer.attachments.push(...files.map(f=>({name:f.name,url:tracked(f)})))}
  else {if(!files[0].type.startsWith('image/'))throw Error('Выберите изображение.');putPath(cfg,path,tracked(files[0]));resetRuntime()}
  }catch(e){if(session===owner)feedback=e.message}if(session===owner)render();
 }
 async function startRec(){
 if(recording){stopRecording(false);left();return}
 const owner=session,ans=a(),capture=id,epoch=++mediaEpoch;let stream;
 try{if(!globalThis.MediaRecorder||!navigator.mediaDevices?.getUserMedia)throw Error('Запись недоступна в этом браузере.');
 if(ans.files.length>=c().d.count)throw Error('Сначала уберите предыдущую запись.');
 stream=await navigator.mediaDevices.getUserMedia({audio:true,video:capture==='video'});if(epoch!==mediaEpoch||owner!==session||ans!==a()||locked()){stream.getTracks().forEach(t=>t.stop());return}
 const rec=new MediaRecorder(stream),parts=[],r={rec,stream,discard:false};recording=r;
 rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
 rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(r.discard||session!==owner||a()!==ans)return;const blob=new Blob(parts,{type:rec.mimeType});const ext=rec.mimeType.includes('mp4')?'mp4':rec.mimeType.includes('ogg')?'ogg':'webm';const f=new File([blob],'Запись.'+ext,{type:rec.mimeType});if(mediaAllowed(f,c().d)){ans.files.push({name:f.name,url:tracked(f)});changed()}else feedback='Запись не соответствует ограничениям файла.';left()};
 rec.start();r.timer=setTimeout(()=>stopRecording(false),c().d.seconds*1000);left()
 }catch(e){stream?.getTracks().forEach(t=>t.stop());if(epoch===mediaEpoch){feedback=e.name==='NotAllowedError'?'Нет доступа к микрофону или камере.':e.message;left()}}
 }
 async function check(target='result',sample=false){
 const cfg=c(),ans=a(),invalid=problem(id,cfg);if(invalid){error=invalid;render();return}let r=grade(id,cfg,ans);
 if(r.status==='invalid'||r.status==='config'){feedback=r.message;left();return}
 if(r.status==='run'){const token=++runId;feedback=r.message;left();try{const out=await checkCode(ans.value,cfg.d);if(runId!==token)return;ans.testRatio=out.ratio;feedback=out.rows.map(t=>t.label+' '+(t.ok?'✓':'×')).join(' · ')}catch(e){if(runId===token){feedback=e.message;left()}return}}
 else feedback='';stopRecording();view=target;render();
 }
 function exchange(i,j){const order=a().order;if(i<0||j<0||i>=order.length||j>=order.length)return;if(id==='order'){const [x]=order.splice(i,1);order.splice(j,0,x)}else [order[i],order[j]]=[order[j],order[i]];armed='';changed();left()}
 function placeWord(k,target){if(!k){delete a().map[target]}else{for(const key of Object.keys(a().map))if(a().map[key]===k)delete a().map[key];a().map[target]=k}armed='';changed();left()}
 const coord=(el,event)=>{const b=el.getBoundingClientRect();return [bounded((event.clientX-b.left)/b.width,0,1),bounded((event.clientY-b.top)/b.height,0,1)]};
 function placeMap(el,event,zone){const k=zone||c().d.zones[0]?.id;if(!k)return;const p=coord(el,event).map(x=>Math.round(x*1000)/10);a().map[k]=p;armed=c().d.zones.find(z=>!a().map[z.id])?.id||k;changed();left()}
 frame.addEventListener('dragstart',e=>{if(locked())return;const node=e.target.closest('[data-node-source]');if(node){nodeDrag=node.dataset.nodeSource;e.dataTransfer.setData('text/plain',nodeDrag);return}const el=e.target.closest('[data-drag]');if(!el)return;drag=el.dataset.drag;e.dataTransfer.setData('text/plain',drag);e.dataTransfer.effectAllowed='move'});
 frame.addEventListener('dragover',e=>{if(!locked()&&e.target.closest('[data-drop],[data-node-target]'))e.preventDefault()});
 frame.addEventListener('drop',e=>{const dest=e.target.closest('[data-node-target]');if(nodeDrag&&dest&&!locked()){e.preventDefault();if(nodeDrag!==dest.dataset.nodeTarget||c().d.allowCycles){a().map[nodeDrag]=dest.dataset.nodeTarget;changed();left()}nodeDrag='';return}const el=e.target.closest('[data-drop]');if(!el||locked()||drag==='')return;e.preventDefault();const k=drag;drag='';if(el.dataset.drop==='map')placeMap(el,e,k);else if(id==='worddrop')placeWord(k,el.dataset.drop);else exchange(Number(k),Number(el.dataset.drop))});
 frame.addEventListener('dragend',()=>{drag='';nodeDrag=''});
 frame.addEventListener('pointerdown',e=>{if(e.target.matches('canvas')&&!locked()){const el=e.target;el.setPointerCapture(e.pointerId);tempLine={color:ink,points:[coord(el,e)]};draw()}});
 frame.addEventListener('pointermove',e=>{if(tempLine&&e.target.matches('canvas')){tempLine.points.push(coord(e.target,e));draw()}});
 for(const type of ['pointerup','pointercancel'])frame.addEventListener(type,()=>{if(tempLine){a().drawing.push(tempLine);tempLine=null;changed();draw()}});
 function materialTrigger(place){
  const selector=place==='card'?'[data-b="material-menu"]':place==='nested'?'.pg-main-menu [data-option-group="materials"]':'[data-footer-option="materials"]';
  return $(selector);
 }
 function closeMaterials(focus=false){
  const place=materialPlace;materialPlace='';right();
  if(focus)materialTrigger(place)?.focus({preventScroll:true});
 }
 function openMaterials(place){
  if(materialPlace===place){closeMaterials(true);return}
  choice='';materialPlace=place;opts=place==='nested';right();
  $('#bank-attachment-menu [data-source]')?.focus({preventScroll:true});
 }
 function selectMaterial(source,recent){
  const draft=c(),owner=session,place=materialPlace;
  materialPlace='';opts=false;right();
  const opener=materialTrigger(place)||$('[data-b="opt-menu"]');
  opener?.focus({preventScroll:true});
  const target={restoreFocus(){
   if(owner!==session||frame.hidden)return;
   const button=materialTrigger('card')||materialTrigger('chip');
   (button&&!button.hidden?button:$('[data-b="opt-menu"]'))?.focus({preventScroll:true});
  },receive(items){
   if(!items.length||owner.config!==draft)return;
   for(const item of items)if(!draft.materials.some(m=>m.url===item.url))draft.materials.push(item);
   if(!draft.opts.includes('materials'))draft.opts.push('materials');
   if(owner===session&&!frame.hidden){render();materialTrigger('card')?.focus({preventScroll:true})}
  }};
  if(recent!=null){
   const item=attachments.recent(Number(recent));if(item)target.receive([item]);
  }else attachments.select(source,target,opener);
 }
 frame.addEventListener('click',async e=>{e.stopPropagation();const el=e.target.closest('[data-b]'),action=el?.dataset.b,v=el?.dataset.value,k=el?.dataset.id,i=Number(el?.dataset.i);
 const source=e.target.closest('#bank-attachment-menu [data-source],#bank-attachment-menu [data-recent-material]');
 if(source){selectMaterial(source.dataset.source,source.dataset.recentMaterial);return}
 if(e.target.closest('#bank-attachment-menu .attachment-menu-heading')){closeMaterials(true);return}
 if(action==='material-menu'){openMaterials('card');return}
 if(action==='toggle-opt'&&el.dataset.key==='materials'&&!c().opts.includes('materials')){
  openMaterials(el.closest('.pg-main-menu')?'nested':'chip');return;
 }
 if(materialPlace&&!e.target.closest('#bank-attachment-menu')){
  materialPlace='';$('#bank-attachment-menu')?.remove();
  frame.querySelectorAll('[aria-haspopup="menu"][aria-expanded="true"]').forEach(button=>button.setAttribute('aria-expanded','false'));
 }
 const trigger=e.target.closest('[data-choice]'),option=e.target.closest('[data-set]'),icon=e.target.closest('[data-outcome-icon]'),category=e.target.closest('[data-icon-category]');
 if(trigger){choice=choice===trigger.dataset.choice?'':trigger.dataset.choice;iconQuery='';iconCategory='featured';opts=false;right();const next=$('.choice-menu [data-icon-search]')||$('.choice-menu .is-selected')||$('[data-choice="'+CSS.escape(trigger.dataset.choice)+'"]');next?.focus({preventScroll:true});return}
 if(option){const path=option.dataset.set;
 if(path==='choiceOrder'){
  const order=option.dataset.value;if(order!==choiceOrder(c().d)){c().d.shuffle=order==='shuffle';c().d.sort=order==='asc'||order==='desc'?order:'manual'}
 }else commitProp({dataset:{path},value:option.dataset.value,type:'text'});
 choice='';render();$('[data-choice="'+CSS.escape(path)+'"]')?.focus({preventScroll:true});return}
 if(icon){const row=c().criteria[Number(icon.dataset.outcomeIcon)];if(row)row.icon=icon.dataset.value;closeChoice(true);return}
 if(category){iconCategory=category.dataset.iconCategory;iconQuery='';const input=$('[data-icon-search]');if(input)input.value='';refreshIcons();return}
 if(action==='close-bank-choice'){closeChoice(true);return}
 if(choice&&!e.target.closest('.choice-menu')){
  const button=$('[data-choice="'+CSS.escape(choice)+'"]');button?.setAttribute('aria-expanded','false');button?.removeAttribute('aria-controls');$('.bk-settings .choice-menu')?.remove();choice='';
 }
 if(opts&&!e.target.closest('.pg-footer,.pg-option-menu')){
  opts=false;$('.pg-option-menu')?.remove();const more=$('[data-b="opt-menu"]');more?.setAttribute('aria-expanded','false');more?.classList.remove('is-hover');
 }
 if(!action){const map=e.target.closest('[data-map]'),zone=e.target.closest('[data-zone-edit]');if(map&&!locked())placeMap(map,e,armed);if(zone){const z=c().d.zones[zone.dataset.zoneEdit];[z.x,z.y]=coord(zone,e).map(n=>Math.round(n*100));resetRuntime();render()}return}
 switch(action){
 case 'add-question':{
  const fresh=createQuestion('first'),index=questions.items.indexOf(session);
  questions.items.splice(index+1,0,fresh);activateQuestion(fresh);return;
 }
 case 'activate-question':activateQuestion(questions.items[i]);return;
 case 'settings':pg=true;right();return;case 'close-pg':choice='';opts=false;pg=false;right();return;
 case 'level':level=v;openType(id,false);return;case 'context':context=v;left();side();return;
 case 'view':if(v==='unanswered'){view=v;feedback='';render();return}if(problem(id,c())){error=problem(id,c());right();return}
 if(!a().touched&&!a().files.length)session.answer=demoAnswer(id,c(),a().seed);if(v==='readonly'){view=v;stopRecording();render()}else await check(v,true);return;
 case 'clear':stopRecording();setAnswer();session.comment=false;render();return;
 case 'delete':session.deleted=true;stopRecording();render();return;case 'restore':session.deleted=false;pg=true;render();return;
 case 'reset':case 'cancel':{const modified=JSON.stringify(c().d)!==JSON.stringify(session.saved.d);session.config=clone(session.saved);collapse();if(modified)resetAfterDraftChange();error='';}if(action==='cancel')pg=false;render();return;
 case 'save':error=problem(id,c());if(!error){collapse();session.saved=clone(c());pg=false}render();return;
 case 'check':await check();return;case 'review':a().review=Number(v);a().reviewIndex=Number(el.dataset.index);render();return;case 'review-step':a().reviews[el.dataset.key]=Number(v);render();return;
 case 'hint':showHint=!showHint;left();return;case 'comment':session.comment=!session.comment;left();$('.answer-comment')?.focus();return;
 case 'opt-menu':opts=!opts;right();return;case 'toggle-opt':{
 const k=el.dataset.key;
 if(k==='multiple'){
  const d=c().d;
  collapse();
  d.multiple=!multipleChoice(id,d);
  if(!d.multiple){
   const first=d.items.find(item=>item.key);
   for(const item of d.items)item.key=item===first;
   d.limitChoices=false;delete d.min;delete d.max;
  }
  opts=false;error='';resetAfterDraftChange();render();return;
 }
 if(k==='labels'){
  const d=c().d;
  if(d.labels)delete d.labels;else d.labels=['верно','неверно'];
  error='';opts=false;render();if(d.labels)$('[data-path="d.labels.0"]')?.focus();return;
 }
 if(id==='file'&&Object.hasOwn(fileLimitDefaults,k)){
  const d=c().d,adding=!Object.hasOwn(d,k);
  if(adding)d[k]=fileLimitDefaults[k];else delete d[k];
  opts=false;error='';resetAfterDraftChange();render();if(adding)$('[data-path="d.'+k+'"]')?.focus();return;
 }
 if(k==='materials')c().materials=[];
 if(k==='choiceCount'){
  const d=c().d;d.limitChoices=!choiceCountLimits(d);d.min='';d.max='';
  opts=false;error='';render();if(d.limitChoices)$('[data-path="d.min"]')?.focus();return;
 }
 if(k==='length'){
  const d=c().d;d.limitLength=!hasEssayLimit(d);d.min='';d.max='';
  opts=false;error='';render();if(d.limitLength)$('[data-path="d.min"]')?.focus();return;
 }
 c().opts=c().opts.includes(k)?c().opts.filter(t=>t!==k):[...c().opts,k];opts=false;render();return}
 case 'rm-material':c().materials.splice(i,1);if(!c().materials.length)c().opts=c().opts.filter(k=>k!=='materials');render();return;
 case 'option-variable':{
  editVariable=true;right();
  $('input[data-path="'+CSS.escape(session.edit+'.variable')+'"]')?.focus({preventScroll:true});return;
 }
 case 'drop-choice':{
  const openId=session.edit.startsWith('d.items.')?getPath(c(),session.edit)?.id:null;
  c().d.items=c().d.items.filter(item=>item.id!==k);
  if(openId===k)collapse();
  else if(openId)session.edit='d.items.'+c().d.items.findIndex(item=>item.id===openId);
  error='';resetAfterDraftChange();render();return;
 }
 case 'row-open':{
  const owner=el.closest('[data-choice-item]');
  if(owner){
   const itemId=owner.dataset.choiceItem;cancelRow();
   const index=c().d.items.findIndex(item=>item.id===itemId);
   if(index>=0)edit('d.items.'+index);
   left();
  }else edit(el.dataset.loc);
  return;
 }
 case 'row-add':{cancelRow();const key=el.dataset.key,arr=c().d[key];arr.push(freshRow(id,key,c()));edit('d.'+key+'.'+(arr.length-1),true);if(key==='items'&&optionChoice(id))left();return}
 case 'criterion-add':newCriterion();return;case 'symbol-choice':case 'symbol-color':{const k=getPath(c(),session.edit);if(action==='symbol-color')k.color=el.dataset.color;else k.symbol=el.dataset.symbol;right();const details=$('.bk-symbols');if(details)details.open=true;return}
 case 'row-cancel':cancelRow();error='';resetAfterDraftChange();render();return;
 case 'row-save':{const r=getPath(c(),session.edit);
 const issue=numberIssue(id,session.edit,r,c().d);
 if(issue){error=issue;right();return}
 if(session.edit.startsWith('d.vars.')&&Number(r.min)>Number(r.max)){error='Нижняя граница должна быть меньше или равна верхней.';right();return}
 if(!(r.label??r.name??'').trim()){error='Введите название.';right();return}if(session.edit.startsWith('criteria.'))c().criteria.sort((l,r)=>r.percent-l.percent);collapse();error='';resetAfterDraftChange();render();return}
 case 'row-remove':case 'row-up':case 'row-down':{
  const path=session.edit.split('.'),n=Number(path.pop()),arr=getPath(c(),path.join('.'));
  if(action==='row-remove')arr.splice(n,1);
  else {
   const j=n+(action==='row-up'?-1:1);if(j<0||j>=arr.length)return;
   [arr[n],arr[j]]=[arr[j],arr[n]];

  }
  collapse();resetAfterDraftChange();render();return;
 }
 case 'insert-gap':c().d.passage+=' {'+k+'}';resetRuntime();render();return;
 case 'add-option':getPath(c(),session.edit).options.push({label:'',next:'',points:0});right();return;case 'drop-option':getPath(c(),session.edit).options.splice(Number(el.dataset.index),1);right();return;
 case 'target':{const keys=keyList(c().d.targets),n=String(i);c().d.targets=(keys.includes(n)?keys.filter(x=>x!==n):[...keys,n]).join(',');resetRuntime();render();return}
 case 'generate':setAnswer();left();return;
 case 'test-reference':{const n=++runId;try{const p=problem(id,c());if(p)throw Error(p);const out=await checkCode(c().d.reference,c().d);if(runId!==n)return;feedback='Эталон прошёл тестов: '+out.rows.filter(t=>t.ok).length+' из '+out.rows.length}catch(e){feedback=e.message}left();return}
 case 'step-next':case 'step-prev':{if(!locked()&&action==='step-next'&&!String(a().map[c().d.steps[a().step].id]??'').trim()){feedback='Ответьте на текущий шаг.';left();return}a().step=bounded(a().step+(action==='step-next'?1:-1),0,c().d.steps.length-1);left();return}
 }
 if(locked())return;
 switch(action){case 'pick-answer':pickAnswer(k,!a().sels.includes(k));break;case 'value':a().value=v;changed();break;
 case 'highlight':a().sels=a().sels.includes(k)?a().sels.filter(v=>v!==k):[...a().sels,k];changed();break;
 case 'arm':armed=k;break;case 'tile':if(armed!==''&&armed!==String(i)){exchange(Number(armed),i);return}armed=String(i);break;
 case 'rotate':if(armed!==''){const piece=a().order[Number(armed)];a().turns[piece]=((a().turns[piece]||0)+1)%4;changed()}break;
 case 'place-word':placeWord(armed,k);return;case 'move-up':exchange(i,i-1);return;case 'move-down':exchange(i,i+1);return;
 case 'symbol':{const t=$('.bk-entry textarea'),p=t.selectionStart,q=t.selectionEnd;a().value=t.value.slice(0,p)+v+t.value.slice(q);changed();left();const next=$('.bk-entry textarea');next.focus();next.setSelectionRange(p+v.length,p+v.length);return}
 case 'record':await startRec();return;case 'remove-file':a().files.splice(i,1);changed();break;case 'color':ink=k;break;case 'undo':a().drawing.pop();changed();break;case 'erase':a().drawing=[];changed();break;
 case 'route':a().route.push({id:k,i});changed();break;case 'route-back':a().route.pop();changed();break;default:return}
 left();
 });
 frame.addEventListener('keydown',e=>{
  if(e.target.closest('.bk-settings'))e.stopPropagation();
  if(materialPlace&&['Escape','ArrowLeft'].includes(e.key)){e.preventDefault();closeMaterials(true);return}
  if(e.target.closest('#bank-attachment-menu')&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
   const items=[...frame.querySelectorAll('#bank-attachment-menu [role="menuitem"]')],index=items.indexOf(e.target);
   const next=e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;
   e.preventDefault();items[next]?.focus();return;
  }
  if(['ArrowRight','ArrowDown'].includes(e.key)&&e.target.closest('[aria-haspopup="menu"][data-key="materials"],[data-b="material-menu"]')){
   e.preventDefault();openMaterials(e.target.closest('.pg-main-menu')?'nested':e.target.closest('[data-b="material-menu"]')?'card':'chip');return;
  }
  if(e.key==='Escape'&&choice){e.preventDefault();closeChoice(true);return}
  if(choice&&e.target.closest('.combobox__menu')&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
   const items=[...e.target.closest('.combobox__menu').querySelectorAll('[role=option]')],idx=items.indexOf(e.target);
   if(items.length){e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?items.length-1:(idx+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;items[n].focus()}return;
  }
  if(e.key==='Escape'){if(session.edit){cancelRow();error='';resetAfterDraftChange();render()}else if(opts){opts=false;right()}}
 });
 document.addEventListener('click',e=>{if(!frame.hidden&&(choice||opts||materialPlace)&&!frame.contains(e.target)){choice='';opts=false;materialPlace='';right()}});
 window.addEventListener('pagehide',()=>{stopRecording();if(!document.defaultView)return});
 window.addEventListener('unload',()=>{for(const url of urls)URL.revokeObjectURL(url)});
 function fromUrl(){
  const q=new URLSearchParams(location.search);
  const next=q.get('type') || history.state?.widgetType || 'number';
  if(next!==id)openType(next,false);
  if(q.has('catalog'))catalogOpen();
 }
 window.addEventListener('popstate',fromUrl);fromUrl();
 return used=>{
  for(const group of profiles.values())for(const question of group.items)for(const config of [question.config,question.saved])
   for(const material of config.materials)used.add(material.url);
 };
}

