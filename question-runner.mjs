function sandboxMain() {
  // Loaded only in an opaque sandbox. The worker is terminated after each case.
  addEventListener('message',async event=>{
   if(event.source!==parent||!event.ports[0])return;
   const port=event.ports[0],{source,tests,timeout}=event.data;
   for(const t of tests){
    const script="self.onmessage = async function(ev){try {const solveTask = (function(){\n"+source+"\n;return solve;})();const result=await solveTask(ev.data);self.postMessage({out:JSON.stringify(result)});}catch(e){self.postMessage({error:String(e.message).slice(0,160)});}};";
    const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
    const result=await new Promise(resolve=>{
     let worker,timer;
     function done(value){clearTimeout(timer);worker?.terminate();resolve(value)}
     try{worker=new Worker(url);timer=setTimeout(()=>done({error:'Превышено время'}),timeout);
      worker.onmessage=e=>done(e.data);worker.onerror=()=>done({error:'Ошибка выполнения'});worker.postMessage(JSON.parse(t.input));
     }catch{done({error:'Не удалось запустить тест'})}
    });
    URL.revokeObjectURL(url);port.postMessage({index:t.index,...result});
   }
   port.postMessage({done:true});port.close();
  },{once:true});
}

const policy = "default-src 'none'; script-src 'sha256-U+XAuAaosWESeBxMqKrUZl402v/enTV3MxBklpZuZf4=' blob:; worker-src blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
export const runnerDocument = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><script>(${sandboxMain.toString()})();</script>`;
