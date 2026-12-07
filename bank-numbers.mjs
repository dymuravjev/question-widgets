import {isNumericDraft,parseNumber} from './logic.mjs';

import {multipleChoice} from './question-catalog.mjs';

const integer = (min = 0,max = Number.MAX_SAFE_INTEGER) => ({format:'integer',min,max});
const decimal = (min = -Infinity,max = Infinity) => ({format:'decimal',min,max});
const positive = {...decimal(0),positive:true};
const percent = integer(0,100);
const shared = {count:integer(1,20),mb:positive,seconds:positive,depth:integer(1),
 size:integer(2,6),width:integer(120,1600),height:integer(100,1000),timeout:integer(50,2000),tolerance:decimal(0)};

export function numberRule(id,path,d){
 if(path==='points')return positive;
 if(/^criteria\.\d+\.percent$/.test(path))return percent;
 const [root,group,index,key]=path.split('.');
 if(root!=='d')return null;
 if(!key){
  if(['min','max','from','to'].includes(group)){
   if(id==='essay')return d.limitLength===false?null:{...integer(),optional:true};
   if(multipleChoice(id,d))return d.limitChoices===false?null:{...integer(group==='max'?1:0,d.items.length),optional:true};
   if(id==='scale')return integer(-Number.MAX_SAFE_INTEGER);
  }
  return shared[group]||null;
 }
 if(group==='zones')return key==='r'?decimal(1,60):['x','y'].includes(key)?decimal(0,100):null;
 if(group==='vars')return key==='step'?positive:['min','max'].includes(key)?decimal():null;
 if(group==='nodes'&&path.endsWith('.points'))return decimal(0);
 if(['gaps','steps'].includes(group)&&key==='key'&&d[group]?.[index]?.kind==='число')return {...decimal(),asText:true};
 if(id==='table'&&group==='rows'&&key==='editable')return {list:true,max:d.cols.length,optional:true};
 return null;
}

export function acceptsDraft(rule,value){
 const s=String(value??'');
 if(rule.list)return /^\s*\d*(?:\s*,\s*\d*)*\s*$/.test(s);
 if(!isNumericDraft(s,rule.format)||(rule.min>=0&&/^[+-]/.test(s)))return false;
 const n=parseNumber(s,rule.format);
 if(n===null)return !/\d/.test(s);
 return n<=rule.max&&(rule.format!=='integer'||Number.isSafeInteger(n));
}

export function validNumber(rule,value){
 if(value==null||value==='')return !!rule.optional;
 if(rule.list){
  // An empty row may have no editable cells. Other rows can contain the learner inputs.
  return String(value).split(',').every(v=>/^\d+$/.test(v.trim())&&Number(v)>=1&&Number(v)<=rule.max);
 }
 const n=parseNumber(value,rule.format);
 return n!==null&&acceptsDraft(rule,value)&&n>=rule.min&&(!rule.positive||n>0);
}

export function numberIssue(id,path,value,d){
 if(value&&typeof value==='object'){
  for(const [key,child] of Object.entries(value)){
   const issue=numberIssue(id,path?path+'.'+key:key,child,d);
   if(issue)return issue;
  }
  return '';
 }
 const rule=numberRule(id,path,d);
 if(!rule||validNumber(rule,value))return '';
 if(path.endsWith('.percent'))return 'Введите целый процент от 0 до 100.';
 if(rule.list)return 'Введите номера столбцов через запятую.';
 if(rule.positive)return 'Введите число больше нуля.';
 const kind=rule.format==='integer'?'целое число':'число';
 const min=Number.isFinite(rule.min)&&rule.min!==-Number.MAX_SAFE_INTEGER?' от '+rule.min:'';
 const max=Number.isFinite(rule.max)&&rule.max!==Number.MAX_SAFE_INTEGER?' до '+rule.max:'';
 return 'Введите '+kind+min+max+'.';
}

export function learnerNumberRule(id,el,d){
 if(el.hasAttribute('data-coordinate'))return decimal(0,100);
 if(!el.hasAttribute('data-ans'))return null;
 const key=el.dataset.ans;
 if(id==='calculated'&&key==='value')return decimal();
 if((id==='steps'||id==='gaps')&&d[id].some(row=>row.id===key&&row.kind==='число'))return decimal();
 return null;
}

// beforeinput preserves the selection on rejected keystrokes. The input fallback also covers
// paste, drop, composition and browsers which do not provide the inserted text in beforeinput.
export function guardNumbers(root,getRule){
 const previous=new WeakMap();
 root.addEventListener('focusin',({target})=>{
  if(getRule(target))previous.set(target,target.value);
 });
 root.addEventListener('beforeinput',e=>{
  const el=e.target,rule=getRule(el);
  if(!rule||e.data==null||!e.inputType.startsWith('insert')||el.selectionStart==null)return;
  const next=el.value.slice(0,el.selectionStart)+e.data+el.value.slice(el.selectionEnd);
  if(!acceptsDraft(rule,next))e.preventDefault();
 });
 root.addEventListener('input',e=>{
  const el=e.target,rule=getRule(el);
  if(!rule)return;
  if(!acceptsDraft(rule,el.value)){
   el.value=previous.get(el)??el.defaultValue??'';
   e.stopImmediatePropagation();
  }else previous.set(el,el.value);
 },true);
}
