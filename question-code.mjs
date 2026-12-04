import {runnerDocument} from './question-runner.mjs';
const canonical=v=>v&&typeof v==='object'?Array.isArray(v)?v.map(canonical):Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
export function checkCode(source,d){
 return new Promise((resolve,reject)=>{
  const frame=document.createElement('iframe'),channel=new MessageChannel(),rows=[];
  frame.sandbox='allow-scripts';frame.hidden=true;frame.srcdoc=runnerDocument;
  const cleanup=()=>{clearTimeout(timer);channel.port1.close();frame.remove()};
  const timer=setTimeout(()=>{cleanup();reject(Error('Среда исполнения не ответила.'))},5000+d.tests.length*(Number(d.timeout)+500));
  channel.port1.onmessage=({data})=>{if(data.done){cleanup();resolve({rows,ratio:rows.reduce((s,r)=>s+(r.ok?r.weight:0),0)/d.tests.reduce((s,t)=>s+Number(t.weight),0)});return}
   const t=d.tests[data.index];if(!t)return;let ok=false;
   try{ok=!data.error&&JSON.stringify(canonical(JSON.parse(data.out)))===JSON.stringify(canonical(JSON.parse(t.key)))}catch{}
   rows.push({label:t.hidden?'Скрытый тест':t.label,ok,weight:t.weight,error:data.error||''});
  };
  frame.onload=()=>frame.contentWindow.postMessage({source,timeout:d.timeout,tests:d.tests.map((t,index)=>({input:t.input,index}))},'*',[channel.port2]);document.body.append(frame);
 });
}
