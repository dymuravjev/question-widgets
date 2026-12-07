import {lengthError} from './text-length.mjs';
import {validOutcomeIcon} from './outcome-icons.mjs';
export const TYPES = {number:'Числовой ответ', text:'Простой текст'};
export const DIFFICULTIES = [['veryEasy','очень легко',1],['easy','легко',2],['normal','нормально',3],['hard','сложно',4],['veryHard','очень сложно',5]];
export const clone = obj => JSON.parse(JSON.stringify(obj));

export function defaults(type){
  return {
    title:type==='number'?'Сколько дней в високосном году?':'Назовите столицу Франции.',
    description:type==='number'?'Введите целое число':'Введите название города',
    mode:'auto', difficulty:'veryEasy', customPoints:null, wholeOutcomes:null, manualAssessment:'whole', manualWhole:null, manualCriteria:null, answers:type==='number'?['366']:['Париж','Paris'], alternativesText:type==='number'?'':'Paris',
    format:type==='number'?'integer':'decimal', unit:type==='number'?'дней':'', min:'', max:'',
    match:'exact', tolerance:'0', minLen:'', maxLen:'', minLenUnit:'chars', maxLenUnit:'chars', ignoreCase:false, trim:false,
    collapse:false, replaceYo:false, required:true, variable:type==='number'?'numeric_answer':'short_text_answer',
    tooltip:'', visibility:'always', visibilityFormula:'', materials:[], validation:'none', validationFormula:'', validationMessage:'', optional:type==='number'?['materials','required','limit-format']:['alternatives','required']
  };
}
export function emptyDefaults(type){
  return {...defaults(type),title:'',description:'',answers:[''],alternativesText:'',format:'decimal',unit:'',variable:'',minLen:'',maxLen:'',required:false,optional:[]};
}
// Independent, coherent examples exposing all compatible optional editors.
// Automatic mode retains tolerance/normalization controls. Manual mode is selected explicitly.
export function maximumDefaults(type){
  const numeric=type==='number';
  const common={
    mode:'auto',difficulty:'hard',customPoints:'6',
    wholeOutcomes:[
      {name:'Правильно',color:'green',icon:'status:check-green'},
      {name:'Неправильно',color:'red',icon:'status:alert-red'}
    ],
    required:true,visibility:'condition',visibilityFormula:'condition',
    optional:['variable','materials','alternatives',
      ...(numeric?['tolerance','limit-format','limit-range']:['limit-minLen','limit-maxLen',...Object.keys(NORMALIZATION)]),
      'required','comment','answerFiles','tooltip','visibility','validation']
  };
  return {...defaults(type),...common,...(numeric?{
    title:'Сколько дней в среднем в месяце високосного года?',
    description:'Введите число с точностью до десятых или округлите результат до целых.',
    answers:['30.5','31'],alternativesText:'31',format:'decimal',unit:'дней',
    match:'absolute',tolerance:'0.05',min:'28',max:'31',variable:'average_days_per_month',
    tooltip:'Разделите число дней в високосном году на 12.',
    validation:'positive',validationFormula:'value > 0',validationMessage:'Введите положительное число.',
    manualCriteria:defaultManualCriteria(['Число соответствует верному результату.','Число близко к верному, но вне заданной точности.','Результат неверный.'])
  }:{
    title:'Как называется год, в котором 366 дней?',
    description:'Введите полное или краткое название такого года.',
    answers:['Високосный год','Високосный'],alternativesText:'Високосный',minLen:'5',maxLen:'32',
    ignoreCase:true,trim:true,collapse:true,replaceYo:true,variable:'leap_year_name',
    tooltip:'Вспомните, как называют год с 29 февраля.',
    validation:'letters',validationFormula:'letters',validationMessage:'Используйте только буквы и пробелы.',
    manualCriteria:defaultManualCriteria(['Название указано верно.','Смысл верный, но допущена ошибка в названии.','Название неверное.'])
  })};
}

export const NORMALIZATION={
 'norm-spaces':{label:'Удалять лишние пробелы',keys:['trim','collapse']},
 'norm-case':{label:'Не учитывать регистр',keys:['ignoreCase']},
 'norm-yo':{label:'Считать «ё» и «е» одинаковыми',keys:['replaceYo']}
};
function expandedOptions(c){
 return c.optional.flatMap(id=>id==='normalization'
  ? Object.keys(NORMALIZATION).filter(rule=>NORMALIZATION[rule].keys.some(k=>c[k]))
  : [id]);
}
export const QUESTION_OPTIONAL_KEYS={
 materials:['materials'],variable:['variable'],tooltip:['tooltip'],visibility:['visibility','visibilityFormula'],
 validation:['validation','validationFormula','validationMessage'],
 alternatives:['alternativesText'],tolerance:['match','tolerance'],
 'limit-format':['format'],'limit-range':['min','max'],'limit-minLen':['minLen','minLenUnit'],'limit-maxLen':['maxLen','maxLenUnit'],
 comment:[],answerFiles:[],...Object.fromEntries(Object.entries(NORMALIZATION).map(([id,rule])=>[id,rule.keys])),required:['required']
};
export const ANSWER_OPTION_IDS=['alternatives','tolerance','limit-format','limit-range','limit-minLen','limit-maxLen',...Object.keys(NORMALIZATION),'required','comment','answerFiles'];
export function availableQuestionOptions(type,c){
 const ids=['variable','materials','tooltip','visibility','validation','alternatives',
  ...(type==='number'?[...(c.mode==='auto'?['tolerance']:[]),'limit-format','limit-range']:['limit-minLen','limit-maxLen',...Object.keys(NORMALIZATION)]),
  'required','comment','answerFiles'];
 const active=expandedOptions(c);
 return ids.filter(id=>!active.includes(id));
}
export const FORMAT_CHOICE_LABELS={integer:'Целое число',decimal:'Дробное число'};
export const TOLERANCE_CHOICE_LABELS={absolute:'Абсолютная погрешность',relative:'Относительная погрешность'};
export function addQuestionOption(type,c,id,value){
 if(!availableQuestionOptions(type,c).includes(id))return false;
 if(id==='limit-format'){
  if(!Object.hasOwn(FORMAT_CHOICE_LABELS,value))return false;
  c.format=value;
 }else if(id==='tolerance'){
  if(!Object.hasOwn(TOLERANCE_CHOICE_LABELS,value))return false;
  c.match=value;c.tolerance='0';
 }else if(NORMALIZATION[id]){
  c.optional=expandedOptions(c);
  for(const key of NORMALIZATION[id].keys)c[key]=true;
 }else if(id==='required')c.required=true;
 c.optional.push(id);
 return true;
}
export function removeQuestionOption(type,c,id){
 if(!Object.hasOwn(QUESTION_OPTIONAL_KEYS,id)||!expandedOptions(c).includes(id))return false;
 c.optional=expandedOptions(c);
 c.optional=c.optional.filter(k=>k!==id);
 const base=emptyDefaults(type);
 for(const key of QUESTION_OPTIONAL_KEYS[id])c[key]=clone(base[key]);
 if(id==='alternatives')c.answers=[c.answers[0]??''];
 if(id==='tolerance'){c.match='exact';c.tolerance='0';}
 return true;
}
export function answerOptionOrder(type,c){
 const active=expandedOptions(c).filter(id=>ANSWER_OPTION_IDS.includes(id)&&!(id==='tolerance'&&(type!=='number'||c.mode!=='auto')));
 const pinned=['alternatives','limit-range'];
 return [...pinned.filter(id=>active.includes(id)),...active.filter(id=>!pinned.includes(id))];
}
export function demoAnswerFor(type,c){
 return c.answers.find(a=>String(a??'').trim())??defaults(type).answers[0];
}
// Match the order of CSS flex wrapping: captions are shown if they need at most
// two rows; otherwise use one row of up to five quick icon slots.
export function optionalChipLayout(widths,width,gap=8,maxIcons=5,iconWidth=28){
  if(!widths.length)return {mode:'labels',visible:0};
  let rows=1,used=0;
  for(const value of widths){const w=Math.min(value,width);if(used&&used+gap+w>width+.5){rows++;used=0;}used+=(used?gap:0)+w;}
  if(rows<=2)return {mode:'labels',visible:widths.length};
  const capacity=Math.max(1,Math.min(maxIcons,Math.floor((width+gap)/(iconWidth+gap))));
  return widths.length<=capacity?{mode:'icons',visible:widths.length}:{mode:'overflow',visible:capacity-1};
}
// Commas delimit alternatives; double quotes retain literal commas in one answer.
export function parseAlternatives(text){
  const values=[];let token='',quoted=false,closed=false;
  const finish=()=>{const v=token.trim();if(v)values.push(v);token='';closed=false;};
  const input=String(text??'');
  for(let i=0;i<input.length;i++){
    const ch=input[i];
    if(quoted){
      if(ch==='"'&&input[i+1]==='"'){token+='"';i++;}
      else if(ch==='"'){quoted=false;closed=true;}
      else token+=ch;
      continue;
    }
    if(ch===','){finish();continue;}
    if(closed){if(ch.trim())return {values,error:'После закрывающей кавычки нужна запятая.'};continue;}
    if(ch==='"'&&!token.trim()){token='';quoted=true;continue;}
    token+=ch;
  }
  if(quoted)return {values,error:'Закройте кавычки в допустимом ответе.'};
  finish();return {values,error:''};
}
export function normalizeText(v,c){
  let t=String(v??'');
  if(c.trim)t=t.trim();
  if(c.collapse)t=t.replace(/\s+/gu,' ');
  if(c.ignoreCase)t=t.toLocaleLowerCase('ru');
  if(c.replaceYo)t=t.replace(/ё/g,'е').replace(/Ё/g,'Е');
  return t;
}
export function parseNumber(v,format='decimal'){
  const s=String(v??'').trim().replace(',','.');
  if(!s||!(format==='integer'?/^[+-]?\d+$/:/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/).test(s)) return null;
  const n=Number(s); return Number.isFinite(n)?n:null;
}
// Difficulty supplies a default weight; a manual maximum is an independent override.
export function dictionaryPoints(c){return DIFFICULTIES.find(d=>d[0]===c.difficulty)?.[2]??1;}
// The difficulty control chooses a preset or explicitly switches to custom scoring.
export function setDifficultyChoice(c,choice){
  if(choice==='custom'){
    if(c.customPoints==null)c.customPoints=String(dictionaryPoints(c));
    return true;
  }
  if(!DIFFICULTIES.some(d=>d[0]===choice))return false;
  c.difficulty=choice;c.customPoints=null;return true;
}
export function questionPoints(c){
  if(c.customPoints==null)return dictionaryPoints(c);
  const n=parseNumber(c.customPoints);
  return n!==null&&n>=0?n:null;
}
// Outcome classification is independent of answer matching and the maximum awarded points.
export const OUTCOME_COLORS=['green','yellow','red','blue','gray'];
export const WHOLE_OUTCOMES=[{name:'Правильно',color:'green'},{name:'Неправильно',color:'red'}];
export function decimalText(n){
 const text=String(n);if(!/[eE]/.test(text))return text;
 const [mantissa,rawExp]=text.toLowerCase().split('e'),exp=Number(rawExp),negative=mantissa.startsWith('-'),parts=mantissa.replace('-','').split('.'),digits=parts.join(''),point=parts[0].length+exp;
 const plain=point<=0?'0.'+'0'.repeat(-point)+digits:point>=digits.length?digits+'0'.repeat(point-digits.length):digits.slice(0,point)+'.'+digits.slice(point);
 return (negative?'-':'')+plain;
}
// Manual criteria are discrete, mutually exclusive reviewer decisions, never score thresholds.
export function defaultManualCriteria(conditions=['Ответ полностью выполнен.','Ответ выполнен частично.','Ответ не соответствует требованиям.']){
 return [
  {name:'Правильно',color:'green',icon:'circle:green',percent:'100',condition:conditions[0]},
  {name:'Частично правильно',color:'yellow',icon:'circle:yellow',percent:'50',condition:conditions[1]},
  {name:'Неправильно',color:'red',icon:'circle:red',percent:'0',condition:conditions[2]}
 ];
}
export function manualAssessment(c){
 return c.manualAssessment??(c.manualCriteria?'criteria':'whole');
}
export function usesCriteria(c){
 return c.mode==='manual'&&manualAssessment(c)==='criteria';
}
export function effectiveOutcomes(c){
 if(c.mode!=='manual')return c.wholeOutcomes??WHOLE_OUTCOMES;
 if(usesCriteria(c))return c.manualCriteria??defaultManualCriteria();
 return c.manualWhole??WHOLE_OUTCOMES.map((item,i)=>({...item,percent:i===0?'100':'0'}));
}
export function checkOutcomeConfig(c){
 const items=effectiveOutcomes(c);
 if(items.some(r=>!String(r.name??'').trim()))return 'Оценка: укажите название каждого результата.';
 if(items.some(r=>r.icon!=null?!validOutcomeIcon(r.icon):!OUTCOME_COLORS.includes(r.color)))return 'Оценка: выберите индикатор результата.';
 if(!usesCriteria(c))return '';
 if(items.length<2)return 'Критерии: нужны минимум два результата.';
 const bounds=items.map(r=>parseNumber(r.percent,'integer'));
 if(bounds.some(n=>n===null||n<0||n>100))return 'Критерии: укажите целый процент от 0 до 100.';
 if(bounds[0]!==100||bounds.at(-1)!==0)return 'Критерии: первый процент должен быть 100, последний должен быть 0.';
 if(bounds.some((n,i)=>i>0&&n>=bounds[i-1]))return 'Критерии: проценты должны убывать и не повторяться.';
 if(items.some(r=>!String(r.condition??'').trim()))return 'Критерии: заполните условия каждого результата.';
 return '';
}
export function outcomeFor(c,points,matched){
 return (c.wholeOutcomes??WHOLE_OUTCOMES)[matched?0:1];
}
export function insertCriterion(c,name=''){
 if(!usesCriteria(c)||checkOutcomeConfig(c))return -1;
 const list=effectiveOutcomes(c).map(r=>({...r}));
 let best=-1,biggest=1,percent=null;
 for(let i=1;i<list.length;i++){
  const upper=Number(list[i-1].percent),lower=Number(list[i].percent),gap=upper-lower;
  if(gap>biggest){best=i;biggest=gap;percent=Math.floor((upper+lower)/2);}
 }
 if(best<0)return -1;
 list.splice(best,0,{name:String(name??'').trim()||'Новый критерий',color:'blue',percent:String(percent),condition:''});
 c.manualCriteria=list;return best;
}
// Opening a row never mutates the question. The checker uses only applied criteria.
export function createCriterionEdit(c,index=null){
 if(!usesCriteria(c)){
  const items=effectiveOutcomes(c).map(item=>({...item}));
  return Number.isInteger(index)&&items[index]?{index,items,adding:false}:null;
 }
 const copy={...c,manualCriteria:effectiveOutcomes(c).map(item=>({...item}))};
 const adding=index===null;
 if(adding){
  index=insertCriterion(copy);
  if(index<0)return null;
  const [item]=copy.manualCriteria.splice(index,1);
  item.name='';
  index=copy.manualCriteria.push(item)-1;
 }
 if(!Number.isInteger(index)||!copy.manualCriteria[index])return null;
 return {index,items:copy.manualCriteria,adding};
}
export function applyCriterionEdit(c,edit){
 const criteria=usesCriteria(c);
 const rows=edit.items.map(item=>({...item}));
 const key=criteria?'manualCriteria':c.mode==='manual'?'manualWhole':'wholeOutcomes';
 if(criteria)rows.sort((a,b)=>Number(b.percent)-Number(a.percent));
 const error=checkOutcomeConfig({...c,[key]:rows});
 if(error)return error;
 c[key]=rows;
 return '';
}
export function manualPoints(max,percent){return Math.round(max*percent/100);}
function withOutcome(c,result){
 if(c.wholeOutcomes!=null)return {...result,outcome:outcomeFor(c,result.points,result.kind==='correct')};
 return result;
}
export function evaluateReview(type,c,answer,review,condition=true){
 const base=evaluate(type,c,answer,condition);
 if(base.kind!=='manual'||!review)return base;
 const percent=parseNumber(review.percent,'integer');
 const outcome=effectiveOutcomes(c).find(row=>parseNumber(row.percent,'integer')===percent);
 if(percent===null||!outcome)return base;
 const max=base.max;
 return {kind:'reviewed',points:manualPoints(max,percent),max,percent,outcome,reviewed:true};
}

// Numeric editor grammar permits in-progress signs/decimals, but never letters or arbitrary symbols.
// The reference is a single number; alternatives use comma separators and dot decimals.
export function isNumericDraft(value,format='decimal',alternatives=false){
 const s=String(value??'');
 if(!alternatives)return (format==='integer'?/^[+-]?\d*$/:/^[+-]?(?:\d*(?:[.,]\d*)?)$/).test(s);
 const grammar=format==='integer'?/^\s*[+-]?\d*\s*$/:/^\s*[+-]?\d*(?:\.\d*)?\s*$/;
 return s.split(',').every(token=>grammar.test(token));
}
// Only formatting whitespace is normalised; never merge digits separated by invalid whitespace.
export function normalizeNumericAlternativesDraft(value,final=false){
 const tokens=String(value??'').split(',').map(t=>t.trim());
 return (final?tokens.filter(Boolean):tokens).join(', ').trimEnd();
}
export function numericAlternativeCaret(raw,normalized,position){
 const count=String(raw).slice(0,position).replace(/\s/g,'').length;
 if(!count)return 0;
 let seen=0,index=0;
 for(;index<normalized.length;index++){if(!/\s/.test(normalized[index])&&++seen===count){index++;break;}}
 return index;
}
function optionalNumber(v){return v===''||String(v).trim()===''?null:parseNumber(v);}
// Small, explicit expression subset for the interactive demo. No eval or executable source.
export function visibilityFormula(expression,condition=true){
  const formula=String(expression??'').trim();
  if(!formula||formula==='true')return {value:true,error:''};
  if(formula==='false')return {value:false,error:''};
  if(formula==='condition')return {value:!!condition,error:''};
  if(formula==='!condition')return {value:!condition,error:''};
  return {value:true,error:'Видимость: используйте true, false, condition или !condition.'};
}
export function usesVisibilityCondition(c){
  const formula=String(c.visibilityFormula??'').trim();
  return formula==='condition'||formula==='!condition'||(!formula&&c.visibility==='condition');
}
export function isVisible(c,condition){
  const formula=String(c.visibilityFormula??'').trim();
  return formula?visibilityFormula(formula,condition).value:c.visibility==='always'||condition;
}
export function validationFormula(expression,type,value){
  const formula=String(expression??'').trim();
  if(!formula||formula==='true')return {value:true,error:''};
  if(formula==='false')return {value:false,error:''};
  if(type==='text'&&formula==='letters')return {value:/^[\p{L}\s]+$/u.test(String(value)),error:''};
  if(type==='text'&&formula==='noDigits')return {value:!/\p{N}/u.test(String(value)),error:''};
  const m=/^(value(?:\.length)?)\s*(===|!==|==|!=|>=|<=|>|<)\s*([+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+))$/.exec(formula);
  if(m&&((type==='number'&&m[1]==='value')||(type==='text'&&m[1]==='value.length'))){
    const a=type==='number'?Number(value):[...String(value)].length,b=parseNumber(m[3]);
    if(b!==null&&Number.isFinite(a)){
      const ops={'===':()=>a===b,'==':()=>a===b,'!==':()=>a!==b,'!=':()=>a!==b,'>':()=>a>b,'<':()=>a<b,'>=':()=>a>=b,'<=':()=>a<=b};
      return {value:ops[m[2]](),error:''};
    }
  }
  return {value:true,error:type==='number'?'Валидация: используйте сравнение, например value > 0.':'Валидация: используйте value.length >= 3, letters или noDigits.'};
}
export function checkConfig(type,c){
  if(!c.title.trim())return 'Введите текст вопроса.';
  if(questionPoints(c)===null)return 'Баллы: укажите неотрицательное число.';
  if(c.mode==='manual'&&!Number.isSafeInteger(questionPoints(c)))return 'Для ручной проверки максимальный балл должен быть целым.';
  const outcomeError=checkOutcomeConfig(c);if(outcomeError)return outcomeError;
  const alternativesError=parseAlternatives(c.alternativesText).error;
  if(alternativesError)return alternativesError;
  const visibilityError=visibilityFormula(c.visibilityFormula).error;
  if(visibilityError)return visibilityError;
  const validationError=validationFormula(c.validationFormula,type,type==='number'?0:'').error;
  if(validationError)return validationError;
  if(type==='number'){
    for(const [v,label] of [[c.min,'Минимум'],[c.max,'Максимум']])if(v!==''&&parseNumber(v,c.format)===null)return `${label}: укажите корректное число.`;
    const min=optionalNumber(c.min),max=optionalNumber(c.max);
    if(min!==null&&max!==null&&min>max)return 'Минимум диапазона больше максимума.';
    if(c.mode==='auto'&&c.match!=='exact'){
      const t=optionalNumber(c.tolerance);
      if(t===null||t<0)return 'Укажите неотрицательную величину погрешности.';
    }
    if(c.answers.some(x=>x!==''&&parseNumber(x,c.format)===null))return 'Эталонные ответы должны соответствовать формату числа.';
  }else{
    for(const [v,label] of [[c.minLen,'Минимальная длина'],[c.maxLen,'Максимальная длина']])if(v!==''&&(!/^\d+$/.test(v)||!Number.isSafeInteger(Number(v))||Number(v)<0))return `${label}: укажите целое неотрицательное число.`;
    if((c.minLenUnit||'chars')===(c.maxLenUnit||'chars')&&c.minLen!==''&&c.maxLen!==''&&Number(c.minLen)>Number(c.maxLen))return 'Минимальная длина больше максимальной.';
  }
  if(c.mode==='auto'&&!c.answers.some(x=>type==='number'?parseNumber(x,c.format)!==null:normalizeText(x,c).length>0))return 'Укажите хотя бы один эталонный ответ.';
  return '';
}
export function validateAnswer(type,c,answer){
  const raw=String(answer??'');
  if(raw.trim()==='')return c.required?{ok:false,error:'Введите ответ.'}:{ok:true,empty:true};
  if(type==='number'){
    const n=parseNumber(raw,c.format);
    if(n===null)return {ok:false,error:c.format==='integer'?'Введите целое число.':'Введите число.'};
    const min=optionalNumber(c.min),max=optionalNumber(c.max);
    if(min!==null&&n<min)return {ok:false,error:`Значение должно быть не меньше ${c.min}.`};
    if(max!==null&&n>max)return {ok:false,error:`Значение должно быть не больше ${c.max}.`};
    if(c.validation==='positive'&&n<=0)return {ok:false,error:c.validationMessage||'Введите положительное число.'};
    if(c.validation==='nonzero'&&n===0)return {ok:false,error:c.validationMessage||'Число не должно быть равно нулю.'};
    if(!validationFormula(c.validationFormula,type,n).value)return {ok:false,error:c.validationMessage||'Ответ не прошёл валидацию.'};
    return {ok:true,value:n};
  }
  const n=normalizeText(raw,c);
  if(n.length===0)return c.required?{ok:false,error:'Введите ответ.'}:{ok:true,empty:true};
  const lengthIssue=lengthError(n,c.minLen,c.maxLen,c.minLenUnit||'chars',c.maxLenUnit||'chars');
  if(lengthIssue)return {ok:false,error:lengthIssue};
  if(c.validation==='letters'&&!/^[\p{L}\s]+$/u.test(n))return {ok:false,error:c.validationMessage||'Допустимы только буквы и пробелы.'};
  if(c.validation==='nodigits'&&/\p{N}/u.test(n))return {ok:false,error:c.validationMessage||'В ответе не должно быть цифр.'};
  if(!validationFormula(c.validationFormula,type,n).value)return {ok:false,error:c.validationMessage||'Ответ не прошёл валидацию.'};
  return {ok:true,value:n};
}
export function evaluate(type,c,answer,condition=true){
  if(!isVisible(c,condition))return {kind:'hidden'};
  const problem=checkConfig(type,c); if(problem)return {kind:'config',message:problem};
  const v=validateAnswer(type,c,answer);
  if(!v.ok)return {kind:'invalid',message:v.error};
  if(v.empty)return {kind:'skipped'};
  if(c.mode==='manual')return {kind:'manual',max:questionPoints(c)};
  let match=false;
  if(type==='number'){
    const eps=parseNumber(c.tolerance||'0')??0;const targets=c.answers.map(t=>parseNumber(t,c.format)).filter(t=>t!==null);
    match=targets.some(t=>{
      if(c.match==='exact')return v.value===t;
      const limit=c.match==='absolute'?eps:Math.abs(t)*eps/100;
      return Math.abs(v.value-t)<=limit+Number.EPSILON*Math.max(1,Math.abs(t),Math.abs(v.value));
    });
  }else{match=c.answers.some(t=>normalizeText(t,c)===v.value);}
  const points=questionPoints(c);
  return withOutcome(c,{kind:match?'correct':'incorrect',percent:match?100:0,points:match?points:0,max:points});
}
