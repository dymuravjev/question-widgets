import {numberIssue} from './bank-numbers.mjs';
import {parseNumber} from './logic.mjs';
import {lengthError,essayLengthUnit,hasEssayLimit} from './text-length.mjs';
import {validationFormula,visibilityFormula} from './logic.mjs';
import {byId,manualOnly,choiceCountLimits,singleChoice,multipleChoice,truthButtons,norm,splitList,keyList} from './question-catalog.mjs';
export const bounded=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const cells=d=>d.rows.flatMap(row=>d.cols.map((col,i)=>({id:row.id+'.'+col.id,editable:keyList(row.editable).includes(String(i+1)),key:String(row.key).split('|')[i]?.trim()??''})));
export const words=d=>d.passage.trim().split(/\s+/).filter(Boolean);
export const selectedKeys=s=>keyList(s).sort().join(',');
const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
export function arithmetic(expression,vars={}){
 const src=String(expression).trim(), tokens=src.match(/(?:\d+(?:\.\d*)?|\.\d+)|[a-zA-Z_]\w*|[()+*/^%-]/g)||[];
 if(!src||src.length>300||tokens.join('')!==src.replace(/\s/g,''))throw Error('Проверьте формулу.');
 let i=0;
 function atom(){const t=tokens[i++];if(t==='('){const v=sum();if(tokens[i++]!==')')throw Error('Проверьте скобки.');return v}
 if(t==='-')return -power();if(t==='+')return power();if(Object.hasOwn(vars,t))return Number(vars[t]);if(!t||!/^\d|^\.\d/.test(t))throw Error('Неизвестная переменная или операция.');return Number(t)}
 function power(){let v=atom();if(tokens[i]==='^'){i++;v=v**power()}return v}
 function product(){let v=power();while(['*','/','%'].includes(tokens[i])){const op=tokens[i++],r=power();v=op==='*'?v*r:op==='/'?v/r:v%r}return v}
 function sum(){let v=product();while(['+','-'].includes(tokens[i])){const op=tokens[i++],r=product();v=op==='+'?v+r:v-r}return v}
 const out=sum();if(i!==tokens.length||!Number.isFinite(out))throw Error('Формула не даёт конечного числа.');return out;
}
export function generate(d,seed=1){let s=Math.imul(seed+1009,2654435761)>>>0;return Object.fromEntries(d.vars.map(v=>{s=(Math.imul(s,1664525)+1013904223)>>>0;const n=Math.floor((v.max-v.min)/Number(v.step)+1e-8)+1;return [v.label,Number((Number(v.min)+Math.floor(s/4294967296*n)*Number(v.step)).toFixed(8))]}))}
export function shuffled(list,seed){let n=seed+99;const out=[...list];for(let i=out.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[out[i],out[j]]=[out[j],out[i]]}return out}
const alphabet = new Intl.Collator('ru', {numeric:true, sensitivity:'base'});
export const choiceOrder = d => d.shuffle ? 'shuffle' : d.sort || 'manual';

// The authored sequence is also the fallback for older questions and equal labels.
export function orderedChoices(d, seed) {
 const order=choiceOrder(d);
 if(order==='shuffle' && seed!=null)return shuffled(d.items,seed);
 if(order==='asc'||order==='desc'){
  const direction=order==='asc'?1:-1;
  return [...d.items].sort((a,b)=>direction*alphabet.compare(a.label,b.label));
 }
 return d.items;
}

export function markChoiceCorrect(type,d,id,checked) {
 const item=d.items.find(option=>option.id===id);
 if(!item||item.key===checked)return;
 if(singleChoice(type,d)){
  if(!checked)return;
  for(const row of d.items)row.key=row===item;
 }else item.key=checked;
}

export function blank(id,c,seed=1){
 const d=c.d, refOrder=id==='puzzle'?Array.from({length:bounded(Math.trunc(Number(d.size)||2),2,6)**2},(_,i)=>String(i)):id==='order'?d.items.map(v=>v.id):[];
 let order=shuffled(refOrder,seed);if(order.length>1&&equal(order,refOrder))order.push(order.shift());
 return {value:'',sels:[],map:{},order,turns:{},files:[],drawing:[],route:[],step:0,seed,touched:false,comment:'',attachments:[],reviews:{},review:null};
}
export function branchMax(d){
 const dict=new Map(d.nodes.map(n=>[n.id,n])),done=new Map(),active=new Set();
 function visit(id){if(!id)return 0;if(done.has(id))return done.get(id);const n=dict.get(id);
 if(!n||active.has(id)||!n.options.length||active.size>=100)throw Error('Проверьте переходы и завершение каждой ветки.');
 active.add(id);const max=Math.max(...n.options.map(o=>Number(o.points)+visit(o.next)));active.delete(id);done.set(id,max);return max}
 const max=visit(d.start);if(done.size!==dict.size)throw Error('Есть узлы, недоступные из начала.');return max;
}
export function graphIssue(nodes,field,depth=Infinity){
 const ids=new Map(nodes.map(n=>[n.id,n]));
 for(const n of nodes){let curr=n;const seen=new Set();while(curr){if(seen.has(curr.id)||seen.size>=depth)return true;seen.add(curr.id);if(!curr[field])break;curr=ids.get(curr[field]);if(!curr)return true}}return false;
}
export function algorithmIssue(d){
 const nodes=new Map(d.nodes.map(n=>[n.id,n])),seen=new Set(),active=new Set();
 function visit(id){if(!id)return false;if(!nodes.has(id)||active.has(id)&&!d.allowCycles)return true;if(seen.has(id))return false;
 seen.add(id);active.add(id);const n=nodes.get(id),bad=visit(n.target)||(n.condition&&visit(n.alt));active.delete(id);return bad}
 if(!d.start||visit(d.start)||seen.size!==nodes.size)return true;
 const finish=new Set();for(let i=0;i<d.nodes.length;i++)for(const n of d.nodes){const outs=n.condition?[n.target,n.alt]:[n.target];if(outs.some(k=>!k||finish.has(k)))finish.add(n.id)}
 return finish.size!==nodes.size;
}
export function comparablePaths(d){
 const nodes=new Map(d.nodes.map(n=>[n.id,n])),memo=new Map();
 function visit(id){if(!id)return [0,0];if(memo.has(id))return memo.get(id);const n=nodes.get(id),weight=Math.max(...n.options.map(o=>o.points)),tails=n.options.map(o=>visit(o.next));
 const bounds=[weight+Math.min(...tails.map(x=>x[0])),weight+Math.max(...tails.map(x=>x[1]))];memo.set(id,bounds);return bounds}
 const [lo,hi]=visit(d.start);return Math.abs(lo-hi)<1e-8;
}
const finite=v=>v!==''&&v!=null&&Number.isFinite(Number(v));
const between=(v,lo,hi)=>finite(v)&&Number(v)>=lo&&Number(v)<=hi;
export function assessmentCriteria(id,c) {
 const manual=manualOnly.has(id)||c.mode==='ручная';
 if(manual&&c.rubric==='по критериям')return c.criteria;
 return ['correct','incorrect'].map((endpoint,i)=>c.criteria.find(k=>k.endpoint===endpoint)
  ?? c.criteria.find(k=>!k.endpoint&&Number(k.percent)===(i===0?100:0))).filter(Boolean);
}
export function problem(id,c){
 const d=c.d;if(!c.title.trim())return 'Введите текст вопроса.';
 if(!finite(c.points)||c.points<=0)return 'Проверьте баллы сложности.';
 if(c.opts.includes('visible')&&visibilityFormula(c.visibleWhen).error)return 'Проверьте формулу видимости.';
 if(c.opts.includes('validation')&&validationFormula(c.validation,'number',1).error)return 'Проверьте формулу валидации (например, value >= 1).';
 const activeCriteria=assessmentCriteria(id,c);
 const numericError=numberIssue(id,'points',c.points,d)||numberIssue(id,'d',d,d)||numberIssue(id,'criteria',activeCriteria,d);
 if(numericError)return numericError;
 if(activeCriteria.some(k=>!k.name.trim()||!between(k.percent,0,100)))return 'Проверьте названия критериев и проценты.';
 for(const key of ['items','cols','rows','pairs','gaps','nodes','zones','steps','tests','vars'])if(d[key]&&(!d[key].length||d[key].some(x=>!String(x.label??'').trim())))return 'Заполните названия всех элементов.';
 if(d.items&&d.items.length<2)return 'Добавьте минимум два варианта.';
 if(singleChoice(id,d)&&d.items.filter(x=>x.key).length!==1||multipleChoice(id,d)&&!d.items.some(x=>x.key))return 'Отметьте верные варианты.';
 if(multipleChoice(id,d)){
  const limits=choiceCountLimits(d);
  if(limits&&(limits.min>limits.max||!between(d.items.filter(x=>x.key).length,limits.min,limits.max)))return 'Проверьте ограничения количества ответов и правильные варианты.';
 }
 if(['audio','video'].includes(id)&&(!between(d.count,1,20)||!(d.mb>0)||('seconds' in d&&!(d.seconds>0))||!d.formats.trim()))return 'Проверьте форматы и ограничения файла.';
 if(id==='file'&&'formats' in d&&!keyList(d.formats).length)return 'Укажите хотя бы один формат файла.';
 if(id==='boolean'&&d.labels){
  const [[,yes],[,no]]=truthButtons(d);
  if(d.labels.some(label=>!label.trim())||yes===no)return 'Введите две разные непустые подписи кнопок.';
 }
 if(id==='essay'&&hasEssayLimit(d)&&([d.min,d.max].some(n=>n!==''&&n!=null&&(!Number.isSafeInteger(Number(n))||Number(n)<0))||(finite(d.min)&&finite(d.max)&&Number(d.min)>Number(d.max))))return 'Проверьте ограничения объёма.';
 if(id==='image-choice'&&d.items.some(item=>!item.image))return 'Добавьте изображение к каждому варианту.';
 if(id==='scale'&&(!Number.isInteger(d.min)||!Number.isInteger(d.max)||d.min>=d.max||d.max-d.min>20||!between(d.from,d.min,d.max)||!between(d.to,d.from,d.max)))return 'Проверьте границы шкалы и принимаемый диапазон.';
 if(id==='calculated'){if(d.vars.some(v=>!/^\w+$/.test(v.label)||!(/^[a-zA-Z_]/.test(v.label))||!(v.step>0)||!finite(v.min)||!finite(v.max)||v.min>v.max)||new Set(d.vars.map(v=>v.label)).size!==d.vars.length||!(d.tolerance>=0))return 'Проверьте имена и диапазоны переменных.';
 try{arithmetic(d.expression,generate(d));}catch(e){return e.message}}
 if(id==='matrix'&&d.rows.some(r=>!keyList(r.key).length||!d.multiple&&keyList(r.key).length!==1||keyList(r.key).some(k=>!d.cols.some(col=>col.id===k))))return 'Укажите ключ для каждой строки матрицы.';
 if(id==='match'&&d.pairs.some(p=>!p.key.trim())||id==='match'&&!d.reuse&&new Set(d.pairs.map(p=>norm(p.key))).size!==d.pairs.length)return 'Проверьте правые части пар и разрешение повторов.';
 if(['gaps','worddrop'].includes(id)){const ids=[...d.passage.matchAll(/\{([^{}]+)\}/g)].map(m=>m[1]);if(ids.length!==d.gaps.length||d.gaps.some(g=>!ids.includes(g.id)||!g.key.trim()||g.kind==='список'&&!splitList(g.choices).includes(g.key)||g.kind==='число'&&!finite(g.key)))return 'Вставьте каждый пропуск в текст один раз и заполните его эталон.';}
 if(id==='highlight'&&(!keyList(d.targets).length||keyList(d.targets).some(v=>!Number.isInteger(Number(v))||!between(v,1,words(d).length))))return 'Отметьте слова в тексте.';
 if(d.zones&&d.zones.some(z=>!between(z.x,0,100)||!between(z.y,0,100)||!between(z.r,1,60)))return 'Проверьте положение и радиус зон.';
 if(id==='table'&&(!cells(d).some(x=>x.editable)||d.rows.some(r=>String(r.key).split('|').length!==d.cols.length||keyList(r.editable).some(n=>!between(n,1,d.cols.length)))))return 'Укажите значения столбцов и номера редактируемых ячеек.';
 if(id==='tree'&&(d.nodes.filter(n=>!n.parent).length!==1||graphIssue(d.nodes,'parent',d.depth)))return 'У дерева должен быть один корень. Проверьте вложенность и циклы.';
 if(id==='order'&&d.alternative&&(splitList(d.alternative).length!==d.items.length||new Set(splitList(d.alternative)).size!==d.items.length||splitList(d.alternative).some(v=>!d.items.some(i=>i.label===v))))return 'Альтернативный порядок должен содержать все элементы по одному разу.';
 if(id==='algorithm'&&algorithmIssue(d))return 'Проверьте старт, достижимость узлов и выход из алгоритма.';
 if(id==='diagram'&&(graphIssue(d.nodes,'target')||id==='diagram'&&!d.nodes.some(n=>n.editLabel||n.editTarget)))return 'Проверьте переходы и редактируемые элементы.';
 if(id==='steps'&&(d.steps.length<2||d.steps.some(s=>!s.key.trim()||s.kind==='выбор'&&!splitList(s.choices).includes(s.key))))return 'Добавьте минимум два шага с корректными эталонами.';
 if(id==='branch'){try{if(!d.start||d.nodes.some(n=>n.options.length<2||n.options.some(o=>!o.label.trim()||!finite(o.points)||o.points<0))||!(branchMax(d)>0)||!comparablePaths(d))return 'Проверьте переходы и равенство максимальных баллов веток.';}catch(e){return e.message}}
 if(id==='puzzle'&&(!Number.isInteger(d.size)||!between(d.size,2,6)))return 'Размер пазла — от 2 до 6.';
 if(id==='code'){
  if(!between(d.timeout,50,2000))return 'Укажите лимит времени от 50 до 2000 мс.';
  try{for(const t of d.tests){JSON.parse(t.input);JSON.parse(t.key)}}catch{return 'Проверьте JSON тестов.'}
 }
 if(id==='canvas'&&(!between(d.width,120,1600)||!between(d.height,100,1000)))return 'Проверьте размеры холста.';
 return '';
}
export function demoAnswer(id,c,seed=1){
 const a=blank(id,c,seed),d=c.d;a.touched=true;
 switch(id){
 case 'image-choice':case 'single':case 'multi':a.sels=d.items.filter(i=>i.key).map(i=>i.id);break;
 case 'boolean':a.value=d.truth;break;case 'scale':a.value=String(d.from);break;
 case 'calculated':a.value=String(arithmetic(d.expression,generate(d,seed)));break;
 case 'essay':a.value='Перечислю открытые заявки, сроки и ответственных.';break;
 case 'formula':case 'code':a.value=d.reference;break;
 case 'audio':case 'video':case 'file':{const f=id==='audio'?['Передача смены.ogg','./question-media/handover.ogg']:id==='video'?['План этажа.webm','./question-media/route.webm']:['Передача смены.txt','./question-media/handover.txt'];a.files=[{name:f[0],url:f[1]}];break}
 case 'matrix':d.rows.forEach(r=>a.map[r.id]=keyList(r.key));break;
 case 'match':d.pairs.forEach(r=>a.map[r.id]=r.key);break;
 case 'order':a.order=d.items.map(i=>i.id);break;
 case 'gaps':case 'worddrop':d.gaps.forEach(g=>a.map[g.id]=id==='gaps'?g.key:g.id);break;
 case 'highlight':a.sels=keyList(d.targets);break;
 case 'point':case 'markers':case 'objects':d.zones.forEach(z=>a.map[z.id]=[z.x,z.y]);break;
 case 'puzzle':a.order.sort((u,v)=>u-v);break;
 case 'table':cells(d).filter(x=>x.editable).forEach(x=>a.map[x.id]=x.key);break;
 case 'tree':d.nodes.forEach(n=>a.map[n.id]=n.parent||'root');break;
 case 'algorithm':case 'diagram':d.nodes.forEach(n=>{a.map[n.id]=n.target||'end';a.map[n.id+':label']=n.label;if(n.condition)a.map[n.id+':alt']=n.alt||'end'});break;
 case 'sketch':case 'canvas':a.drawing=[{color:'#245e9c',points:[[.08,.50],[.24,.50],[.24,.27]]}];break;
 case 'steps':d.steps.forEach(s=>a.map[s.id]=s.key);break;
 case 'branch':{
  const memo=new Map(),best=id=>{if(!id)return {points:0};if(memo.has(id))return memo.get(id);const n=d.nodes.find(node=>node.id===id);
   const options=n.options.map((o,i)=>({i,points:Number(o.points)+best(o.next).points}));const pick=options.reduce((l,r)=>r.points>l.points?r:l);memo.set(id,pick);return pick};
  let next=d.start;while(next){const n=d.nodes.find(n=>n.id===next),{i}=best(next);a.route.push({id:n.id,i});next=n.options[i].next}break}
 }
 return a;
}
export function fractions(id,d,a){
 const bool=val=>val?1:0, eq=(p,q)=>norm(p)===norm(q), numeric=(p,q)=>String(p??'').trim()!==''&&Number(String(p).replace(',','.'))===Number(q);
 switch(id){
 case 'image-choice':case 'single':case 'multi':return [bool(equal([...a.sels].sort(),d.items.filter(i=>i.key).map(i=>i.id).sort()))];
 case 'boolean':return [bool(a.value===d.truth)];case 'scale':return [bool(between(a.value,d.from,d.to))];
 case 'calculated':return [bool(a.value.trim()!==''&&Math.abs(Number(a.value.replace(',','.'))-arithmetic(d.expression,generate(d,a.seed)))<=Number(d.tolerance)+1e-9)];
 case 'matrix':return d.rows.map(r=>bool(selectedKeys(r.key)===[...(a.map[r.id]||[])].sort().join(',')));
 case 'match':return d.pairs.map(p=>bool(eq(a.map[p.id],p.key)));case 'order':{const orders=[d.items.map(i=>i.id)];if(d.alternative)orders.push(splitList(d.alternative).map(l=>d.items.find(i=>i.label===l)?.id));return [bool(orders.some(order=>equal(order,a.order)))]}
 case 'gaps':case 'worddrop':return d.gaps.map(g=>bool(id==='worddrop'?a.map[g.id]===g.id:g.kind==='число'?numeric(a.map[g.id],g.key):splitList(g.key).some(v=>eq(a.map[g.id],v))));
 case 'highlight':return [bool(equal([...a.sels].sort(),keyList(d.targets).sort()))];
 case 'point':case 'markers':case 'objects':return d.zones.map(z=>{const p=a.map[z.id];return bool(p&&Math.hypot(p[0]-z.x,p[1]-z.y)<=Number(z.r)+1e-6)});
 case 'puzzle':return a.order.map((p,i)=>bool(Number(p)===i&&(!d.rotate||!(a.turns[p]%4))));
 case 'table':return cells(d).filter(x=>x.editable).map(x=>bool(eq(a.map[x.id],x.key)));
 case 'tree':return d.nodes.map(n=>bool((n.parent||'root')===a.map[n.id]));
 case 'algorithm':return d.nodes.flatMap(n=>[bool((n.target||'end')===a.map[n.id]),...(n.condition?[bool((n.alt||'end')===a.map[n.id+':alt'])]:[])]);
 case 'diagram':return d.nodes.flatMap(n=>[...(n.editLabel?[bool(eq(a.map[n.id+':label'],n.label))]:[]),...(n.editTarget?[bool((n.target||'end')===a.map[n.id])]:[])]);
 case 'steps':return d.steps.map(n=>bool(n.kind==='развёрнутый'?a.reviews[n.id]===100:n.kind==='число'?numeric(a.map[n.id],n.key):eq(a.map[n.id],n.key)));
 case 'branch':{
  const maximum=branchMax(d);
  const score=a.route.reduceRight((total,r)=>Number(d.nodes.find(n=>n.id===r.id).options[r.i].points)+total,0);
  return [bool(score===maximum)];
 }
 case 'code':return [a.testRatio??0];
 default:return [0]}
}
export function incomplete(id,d,a){
 if(['essay','formula','code','calculated','boolean','scale'].includes(id))return !a.value.trim();
 if(['file','audio','video'].includes(id))return !a.files.length;
 if(['sketch','canvas'].includes(id))return !a.drawing.length;
 if(['single','multi','image-choice','highlight'].includes(id))return !a.sels.length;

 if(id==='branch'){const last=a.route.at(-1);return !last||!!d.nodes.find(n=>n.id===last.id)?.options[last.i]?.next}
 if(['puzzle','order'].includes(id))return !a.touched;
 const req=id==='algorithm'?d.nodes.flatMap(n=>[n.id,...(n.condition?[n.id+':alt']:[])]):id==='matrix'?d.rows.map(r=>r.id):id==='match'?d.pairs.map(r=>r.id):id==='table'?cells(d).filter(x=>x.editable).map(x=>x.id):id==='diagram'?d.nodes.flatMap(n=>[...(n.editLabel?[n.id+':label']:[]),...(n.editTarget?[n.id]:[])]):(d.gaps||d.zones||d.nodes||d.steps||[]).map(x=>x.id);
 return req.some(k=>a.map[k]==null||!String(a.map[k]).trim());
}
export function grade(id,c,a){
 const d=c.d,err=problem(id,c);if(err)return {status:'config',message:err};
 if(!a.touched&&!c.opts.includes('required')&&incomplete(id,d,a))return {status:'skipped',message:'Ответ не дан.'};
 if(incomplete(id,d,a))return {status:'invalid',message:'Заполните ответ.'};
 if(id==='essay'&&hasEssayLimit(d)){const message=lengthError(a.value,d.min,d.max,essayLengthUnit(d));if(message)return {status:'invalid',message}}
 if(id==='calculated'&&parseNumber(a.value)===null)return {status:'invalid',message:'Введите число.'};
 const numericRows=id==='steps'?d.steps:id==='gaps'?d.gaps:[];
 if(numericRows.some(row=>row.kind==='число'&&parseNumber(a.map[row.id])===null))return {status:'invalid',message:'Заполните числовой ответ.'};
 if(multipleChoice(id,d)){
  const limits=choiceCountLimits(d);
  if(limits&&!between(a.sels.length,limits.min,limits.max))return {status:'invalid',message:'Выберите от '+limits.min+' до '+limits.max+' вариантов.'};
 }
 if(c.opts.includes('validation')){const count=id==='essay'||id==='formula'||id==='code'?a.value.length:id==='scale'||id==='calculated'?Number(a.value.replace(',','.')):a.sels.length||a.files.length||a.drawing.length||a.route.length||Object.keys(a.map).length||a.order.length||Number(!!a.value);if(!validationFormula(c.validation,'number',count).value)return {status:'invalid',message:c.validationMessage}}
 if(id==='tree'){const nodes=d.nodes.map(n=>({...n,parent:a.map[n.id]==='root'?'':a.map[n.id]}));if(nodes.filter(n=>!n.parent).length!==1||graphIssue(nodes,'parent',d.depth))return {status:'invalid',message:'Соберите дерево с одним корнем, без циклов, в пределах заданной глубины.'}}
 let ratio;
 const manual=manualOnly.has(id)||c.mode==='ручная';
 if(manual){if(a.review==null)return {status:'pending',message:'Ожидает ручной проверки'};ratio=a.review/100}
 else if(id==='steps'&&d.steps.some(s=>s.kind==='развёрнутый'&&a.reviews[s.id]==null))return {status:'pending',message:'Ожидает проверки развёрнутого ответа на шаге.'};
 else if(id==='code'&&a.testRatio==null)return {status:'run',message:'Выполняются тесты…'};
 else {const parts=fractions(id,d,a);ratio=Number(parts.length>0&&parts.every(value=>value===1))}
 ratio=bounded(ratio,0,1);const points=Math.round(c.points*ratio*100)/100;
 const reviewed=manual&&Number.isInteger(a.reviewIndex)?c.criteria[a.reviewIndex]:null;
 const label=reviewed&&Number(reviewed.percent)===a.review?reviewed.name:assessmentCriteria(id,c).find(k=>Number(k.percent)===Number(manual?a.review:ratio*100))?.name;
 return {status:'graded',ratio,points,message:(label||'Проверено')+' · '+String(points).replace('.',',')+' из '+String(c.points).replace('.',',')+' баллов'};
}
export function mediaAllowed(file,d){
 const patterns=keyList(d.formats??'*').map(p=>p.toLowerCase());const mime=(file.type||'').toLowerCase();
 return (d.mb==null||file.size<=d.mb*1024*1024)&&patterns.some(p=>p==='*'||p.startsWith('.')&&file.name.toLowerCase().endsWith(p)||p.endsWith('/*')&&mime.startsWith(p.slice(0,-1))||p===mime);
}

