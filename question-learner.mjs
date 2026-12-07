import {essayCounter,hasEssayLimit} from './text-length.mjs';
import {h,act,upload} from './question-author.mjs';
import {splitList,keyList,choicePresentation,truthButtons} from './question-catalog.mjs';
import {generate,shuffled,orderedChoices,words,cells} from './question-model.mjs';
export const sel=(label,path,value,opts)=>'<select aria-label="'+h(label)+'" data-ans="'+h(path)+'"><option value="">Выберите</option>'+opts.map(o=>{const [v,s]=Array.isArray(o)?o:[o,o];return '<option value="'+h(v)+'" '+(String(value)===String(v)?'selected':'')+'>'+h(s)+'</option>'}).join('')+'</select>';
const input=(label,path,value,placeholder='Ответ',type='text')=>'<input type="text" '+(type==='number'?'inputmode="decimal" ':'')+'data-ans="'+h(path)+'" value="'+h(value)+'" placeholder="'+h(placeholder)+'" aria-label="'+h(label)+'">';
const area=(label,path,value,placeholder,extra='')=>'<textarea rows="4" '+extra+' data-ans="'+h(path)+'" placeholder="'+h(placeholder)+'" aria-label="'+h(label)+'">'+h(value)+'</textarea>';
const listFile=(files,id)=>files.map((f,i)=>'<div class="bk-file"><a href="'+h(f.url)+'" target="_blank" rel="noopener">'+h(f.name)+'</a>'+act('remove-file','Убрать файл','×','bk-remove','data-i="'+i+'"')+(id==='audio'||id==='video'?'<'+id+' controls preload="metadata" src="'+h(f.url)+'"></'+id+'>':'')+'</div>').join('');
function choiceButtons(items,a,presentation,locked){
 const wrap=choicePresentation(presentation)==='кнопки'?' ia-buttons':'';
 const buttons=items.map(item=>act('pick-answer',item.label,h(item.label),'ia-answer','data-id="'+h(item.id)+'" aria-pressed="'+a.sels.includes(item.id)+'"'+(locked?' disabled':''))).join('');
 return '<div class="ia-choices'+wrap+'" role="group" aria-label="Варианты ответа">'+buttons+'</div>';
}
const txt=(k,mark='')=>'<span class="bk-muted">'+h(k)+'</span>'+mark;
export const titleText=(id,c,a)=>id==='calculated'?c.title.replace(/\{(\w+)\}/g,(m,k)=>generate(c.d,a.seed)[k]??m):c.title;
export const objectImg=(z,i)=>z.image||'./question-media/'+(i%2?'cabinet':'screen')+'.png';
function graphView(id,d,a){
 const tree=id==='tree',diagram=id==='diagram',dict=new Map(d.nodes.map(n=>[n.id,n]));
 const display=n=>diagram&&n.editLabel?(a.map[n.id+':label']||'…'):n.label;
 const children=n=>tree?d.nodes.filter(k=>a.map[k.id]===n.id).map(k=>[k.id,'']):[
  [!diagram||n.editTarget?a.map[n.id]:n.target,n.condition?'да':''],
  ...(n.condition?[[a.map[n.id+':alt'],'нет']]:[])].filter(([key])=>key&&dict.has(key));
 const visited=new Set();
 function item(n,edge=''){
  if(!n)return '';if(visited.has(n.id))return '<li><small>'+h(edge)+'</small> ↪ '+h(display(n))+'</li>';
  visited.add(n.id);const kids=children(n);
  return '<li>'+(edge?'<small>'+h(edge)+'</small> ':'')+'<span>'+h(display(n))+'</span>'+(kids.length?'<ul>'+kids.map(([key,lab])=>item(dict.get(key),lab)).join('')+'</ul>':'')+'</li>';
 }
 const roots=tree?d.nodes.filter(n=>a.map[n.id]==='root'):d.nodes.filter(n=>n.id===(d.start||d.nodes[0]?.id));
 if(!roots.length||!Object.values(a.map).some(Boolean))return '';
 return '<div class="bk-tree-view" aria-label="Собранная структура"><ul>'+roots.map(n=>item(n)).join('')+'</ul></div>';
}
export function learner(id,c,a,u){
 const d=c.d,lock=u.view!=='unanswered';let body='';
 if(id==='essay'||id==='code'||id==='formula'){
 const ph=id==='essay'?'Введите ответ':id==='code'?d.starter:'Введите формулу';
 body=area(id==='code'?'Программный код':'Ответ','value',a.value,ph,id==='code'?'class="bk-code" spellcheck="false"':'');
 if(id==='code')body=txt(d.language)+body+d.tests.filter(t=>!t.hidden).map(t=>'<div class="bk-test">'+h(t.label)+'<code>'+h(t.input)+' → '+h(t.key)+'</code></div>').join('');
 if(id==='formula')body=txt([d.variables,d.domain].filter(Boolean).join(' · '))+body+'<div class="bk-tools">'+['π','²','³','√','×','÷','(',')'].map(k=>act('symbol',k,k,'bk-chip','data-value="'+k+'"')).join('')+'</div>';
 if(id==='essay'&&hasEssayLimit(d))body+='<small class="bk-muted" data-word-count>'+h(essayCounter(a.value,d))+'</small>';
 }else if(['file','audio','video'].includes(id)){
 body=listFile(a.files,id);
 if(!lock){
  const formats=!d.formats||keyList(d.formats).includes('*')?'':d.formats;
  const picker=id==='file'||d.source!=='только запись'?upload('Выбрать файл','answer',formats,d.count==null||d.count>1):'';
  const record=id!=='file'&&d.source!=='только файл'?act('record',u.recording?'Остановить запись':'Начать запись',u.recording?'■ Остановить':'● Записать','bk-link'):'';
  const limits=id==='file'?[formats,d.count?'Файлов до '+d.count:'',d.mb?'до '+d.mb+' МБ':''].filter(Boolean).join(' · '):(formats||'Любой формат')+' · до '+d.mb+' МБ'+(d.seconds?' · до '+d.seconds+' с':'');
  body+='<div class="bk-tools">'+picker+record+'</div>'+(limits?txt(limits):'');
 }
 }else if(id==='single'||id==='multi'){
 const items=orderedChoices(d,a.seed);
 body=choiceButtons(items,a,d.presentation,lock);
 }else if(id==='image-choice'){
  const items=orderedChoices(d,a.seed);
  body='<div class="image-choice-grid" role="group" aria-label="Варианты ответа">'+items.map(item=>act('pick-answer',item.label,'<img src="'+h(item.image)+'" alt=""><span>'+h(item.label)+'</span>','image-choice-button','data-id="'+h(item.id)+'" aria-pressed="'+a.sels.includes(item.id)+'"'+(lock?' disabled':''))).join('')+'</div>';
 }else if(id==='boolean'||id==='scale'){const values=id==='boolean'?truthButtons(d):Array.from({length:Math.max(0,Math.min(21,d.max-d.min+1))},(_,i)=>{const v=String(Number(d.min)+i);return [v,v]});body='<div class="bk-tools">'+values.map(([v,label])=>act('value',label,h(label),'bk-token '+(a.value===v?'chosen':''),'data-value="'+h(v)+'" aria-pressed="'+(a.value===v)+'"')).join('')+'</div>'+(id==='scale'?'<div class="bk-pair bk-muted">'+h(d.low)+'<span>'+h(d.high)+'</span></div>':'');
 }else if(id==='calculated'){body='<div class="bk-inline">'+input('Числовой ответ','value',a.value,'Введите число','number')+txt(d.unit)+'</div>';
 }else if(id==='matrix'||id==='table'){
 const cellMap=new Map(id==='table'?cells(d).map(x=>[x.id,x]):[]);
 body='<div class="bk-overflow"><table class="bk-grid"><thead><tr><th></th>'+d.cols.map(col=>'<th scope="col">'+h(col.label)+'</th>').join('')+'</tr></thead><tbody>'+d.rows.map(r=>'<tr><th scope="row">'+h(r.label)+'</th>'+d.cols.map(col=>{const k=r.id+'.'+col.id,cell=cellMap.get(k),label=r.label+' · '+col.label;
 return '<td>'+(id==='table'?(cell.editable?input(label,k,a.map[k],'…'):h(cell.key)):'<input aria-label="'+h(label)+'" type="'+(d.multiple?'checkbox':'radio')+'" name="matrix-'+h(r.id)+'" data-matrix="'+h(r.id)+'" value="'+h(col.id)+'" '+((a.map[r.id]||[]).includes(col.id)?'checked':'')+'>')+'</td>'}).join('')+'</tr>').join('')+'</tbody></table></div>';
 }else if(id==='match'){const opts=shuffled([...new Set([...d.pairs.map(p=>p.key),...splitList(d.extra)])],a.seed);
 body=d.pairs.map(p=>'<label class="bk-match"><b>'+h(p.label)+'</b>'+sel(p.label,p.id,a.map[p.id],opts.filter(k=>d.reuse||k===a.map[p.id]||!Object.values(a.map).includes(k)))+'</label>').join('');
 }else if(id==='order'){body=a.order.map((o,i)=>'<div class="bk-sort" draggable="'+!lock+'" data-drag="'+i+'" data-drop="'+i+'"><span class="bk-grip">⠿</span><span>'+h(d.items.find(r=>r.id===o)?.label)+'</span><span>'+act('move-up','Выше','↑','','data-i="'+i+'"')+act('move-down','Ниже','↓','','data-i="'+i+'"')+'</span></div>').join('');
 }else if(id==='gaps'||id==='worddrop'){
 const tokens=[...d.gaps.map(g=>[g.id,g.key]),...splitList(d.extra).map((w,i)=>['extra'+i,w])],dict=Object.fromEntries(tokens);
 body='<div class="bk-passage">'+d.passage.split(/(\{[^{}]+\})/).map(piece=>{const g=d.gaps.find(g=>piece==='{'+g.id+'}');if(!g)return h(piece);
 if(id==='worddrop')return act('place-word',g.label,h(dict[a.map[g.id]]||'…'),'bk-slot','data-drop="'+h(g.id)+'" data-id="'+h(g.id)+'"');
 return g.kind==='список'?sel(g.label,g.id,a.map[g.id],splitList(g.choices)):input(g.label,g.id,a.map[g.id],'…',g.kind==='число'?'number':'text')}).join('')+'</div>';
 if(id==='worddrop')body+='<div class="bk-tools">'+shuffled(tokens,a.seed).filter(([k])=>!Object.values(a.map).includes(k)).map(([k,t])=>act('arm',t,h(t),'bk-token '+(u.armed===k?'chosen':''),'draggable="'+!lock+'" data-drag="'+h(k)+'" data-id="'+h(k)+'"')).join('')+'</div>';
 }else if(id==='highlight'){body='<div class="bk-passage">'+words(d).map((w,i)=>act('highlight',w,h(w),'bk-token '+(a.sels.includes(String(i+1))?'chosen':''),'data-id="'+(i+1)+'"')).join(' ')+'</div>';
 }else if(['point','markers','objects'].includes(id)){
 const active=u.armed||d.zones[0]?.id;
 body='<div class="bk-tools">'+d.zones.map((z,i)=>act('arm',z.label,(id==='objects'?'<img src="'+h(objectImg(z,i))+'" alt="">':'')+h(z.label),'bk-token '+(z.id===active?'chosen':''),'data-id="'+h(z.id)+'" draggable="'+!lock+'" data-drag="'+h(z.id)+'"')).join('')+'</div>';
 body+='<div class="bk-map" tabindex="0" role="button" aria-label="Поставить выбранную метку на план" data-map data-drop="map"><img src="'+h(d.image)+'" alt="План для ответа">'+d.zones.map((z,i)=>{const p=a.map[z.id];return p?'<span class="bk-pin" style="left:'+Number(p[0])+'%;top:'+Number(p[1])+'%" title="'+h(z.label)+'">'+(id==='objects'?'<img src="'+h(objectImg(z,i))+'" alt="'+h(z.label)+'">':i+1)+'</span>':''}).join('')+'</div>';
 if(!lock)body+='<details><summary>Координаты метки</summary><div class="bk-tools">'+['X','Y'].map((l,i)=>'<label>'+l+', % <input type="text" inputmode="decimal" data-coordinate="'+i+'" value="'+h((a.map[active]||[])[i])+'"></label>').join('')+'</div></details>';
 }else if(id==='puzzle'){
 const n=Number(d.size);body='<div class="bk-puzzle" style="--n:'+n+'">'+a.order.map((p,i)=>{const row=Math.floor(p/n),col=p%n;
 return act('tile','Фрагмент '+(i+1),'<span style="background-image:url(&quot;'+h(d.image)+'&quot;);background-size:'+n*100+'% '+n*100+'%;background-position:'+100*col/(n-1)+'% '+100*row/(n-1)+'%;transform:rotate('+90*(a.turns[p]||0)+'deg)"></span>','bk-tile '+(u.armed===String(i)?'chosen':''),'draggable="'+!lock+'" data-i="'+i+'" data-drop="'+i+'" data-drag="'+i+'"')}).join('')+'</div>'+(d.rotate?act('rotate','Повернуть выбранный фрагмент','↻ Повернуть','bk-link'):'');
 }else if(id==='sketch'||id==='canvas'){
 body='<canvas class="bk-draw '+(id==='canvas'&&d.grid?'grid':'')+'" style="'+(id==='sketch'?'background-image:url(&quot;'+h(d.image)+'&quot;);':'')+'" width="'+(id==='sketch'?800:d.width)+'" height="'+(id==='sketch'?480:d.height)+'" aria-label="Холст для рисования"></canvas>';
 if(!lock)body+='<div class="bk-tools">'+['#245e9c','#c3433f','#313842'].map(k=>act('color','Цвет '+k,'<i class="bk-dot" style="background:'+k+'"></i>','bk-token '+(u.ink===k?'chosen':''),'data-id="'+k+'"')).join('')+act('undo','Отменить линию','↶ Отменить','bk-link')+act('erase','Очистить холст','Очистить','bk-link')+'</div>';
 }else if(['tree','algorithm','diagram'].includes(id)){
 const tree=id==='tree',diagram=id==='diagram',list=shuffled(d.nodes,a.seed);
 body='<div class="bk-graph">'+list.map(n=>{const choices=[[''+(tree?'root':'end'),tree?'корень':'завершение'],...d.nodes.filter(p=>d.allowCycles||p.id!==n.id).map(p=>[p.id,diagram&&p.editLabel?(a.map[p.id+':label']||'Блок '+(d.nodes.indexOf(p)+1)):p.label])];
 const val=(!diagram||n.editTarget)?sel((tree?'Родитель: ':'Переход: ')+n.label,n.id,a.map[n.id],choices):h(choices.find(p=>p[0]===(n.target||'end'))?.[1]);
 const alt=id==='algorithm'&&n.condition?'<div class="bk-fork"><small>'+h(n.condition)+' · иначе → </small>'+sel('Иначе: '+n.label,n.id+':alt',a.map[n.id+':alt'],choices)+'</div>':'';
 return '<div class="bk-graph-row" data-node-target="'+h(n.id)+'"><div '+(!diagram?'draggable="'+!lock+'" data-node-source="'+h(n.id)+'"':'')+'>'+(diagram&&n.editLabel?input('Название блока',n.id+':label',a.map[n.id+':label'],'Название блока'):h(n.label))+'</div><small>'+ (tree?'родитель':n.condition?'да':'переход')+' →</small>'+val+alt+'</div>'}).join('')+'</div>'+graphView(id,d,a);
 }else if(id==='steps'){
 const idx=Math.min(a.step,d.steps.length-1),s=d.steps[idx];if(!s)return '';
 body='<div class="bk-step-count">Шаг '+(idx+1)+' из '+d.steps.length+'</div><strong>'+h(s.label)+'</strong>'+(s.kind==='выбор'?sel(s.label,s.id,a.map[s.id],splitList(s.choices)):s.kind==='развёрнутый'?area(s.label,s.id,a.map[s.id],'Введите ответ'):input(s.label,s.id,a.map[s.id],'Введите ответ',s.kind==='число'?'number':'text'))+'<div class="bk-tools">'+(idx>0&&(d.back||lock)?act('step-prev','Предыдущий шаг','← Назад','bk-link'):'')+(idx<d.steps.length-1?act('step-next','Следующий шаг','Далее →','bk-link'):'')+'</div>';
 }else if(id==='branch'){
 const last=a.route.at(-1),nid=last?d.nodes.find(n=>n.id===last.id)?.options[last.i]?.next:d.start;
 body=a.route.map(r=>{const n=d.nodes.find(k=>k.id===r.id);return '<div class="bk-route"><small>'+h(n?.label)+'</small>'+h(n?.options[r.i]?.label)+'</div>'}).join('');
 const n=d.nodes.find(n=>n.id===nid);if(n)body+='<strong>'+h(n.label)+'</strong><div class="bk-options">'+n.options.map((o,i)=>act('route',o.label,h(o.label),'bk-token','data-i="'+i+'" data-id="'+h(n.id)+'"')).join('')+'</div>';
 else body+='<div class="bk-muted">Сценарий завершён</div>';
 if(!lock&&a.route.length)body+=act('route-back','Вернуться к предыдущему выбору','← Назад','bk-link');
 }
 return '<div class="bk-entry">'+body+'</div>';
}
export function reference(id,d,a){
 if(id==='essay')return '';
 if(d.reference)return d.reference;
 const names=(rows,key)=>rows.map(r=>r[key]).join(' · ');
 switch(id){
 case 'image-choice':case 'single':case 'multi':return names(d.items.filter(r=>r.key),'label');case 'boolean':return truthButtons(d).find(([value])=>value===d.truth)?.[1]||'';
 case 'scale':return d.from+'–'+d.to;case 'calculated':return a.value+' '+d.unit;
 case 'matrix':return d.rows.map(r=>r.label+' → '+d.cols.filter(c=>keyList(r.key).includes(c.id)).map(c=>c.label).join(', ')).join('\n');
 case 'match':return d.pairs.map(p=>p.label+' → '+p.key).join('\n');
 case 'order':return d.items.map(r=>r.label).join(' → ');
 case 'gaps':case 'worddrop':return d.passage.replace(/\{([^{}]+)\}/g,(m,k)=>d.gaps.find(g=>g.id===k)?.key||m);
 case 'highlight':return keyList(d.targets).map(k=>words(d)[Number(k)-1]).join(', ');
 case 'point':case 'markers':case 'objects':return d.zones.map(z=>z.label+' · '+z.x+'%, '+z.y+'%').join('\n');
 case 'table':return d.rows.map(r=>r.label+' · '+r.key).join('\n');case 'steps':return d.steps.map(s=>s.label+' → '+s.key).join('\n');
 case 'branch':return a.route.map(r=>d.nodes.find(n=>n.id===r.id).options[r.i].label).join(' → ');
 case 'tree':case 'diagram':return d.nodes.map(n=>n.label+' → '+(d.nodes.find(r=>r.id===(n.parent||n.target))?.label||(id==='tree'?'корень':'завершение'))).join('\n');
 default:return '';
 }
}

