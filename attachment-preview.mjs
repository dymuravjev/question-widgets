// Local, read-only preview helpers. No third-party upload, macros, or external links are executed.
const imageExt=new Set(['png','jpg','jpeg','gif','webp','bmp','svg','avif','ico']);
const videoExt=new Set(['mp4','webm','mov','m4v','ogv']);
const audioExt=new Set(['mp3','wav','ogg','oga','m4a','aac','flac']);
const docExt=new Set(['doc','docx','odt','rtf']);
const sheetExt=new Set(['xls','xlsx','ods','csv','tsv']);
const slidesExt=new Set(['ppt','pptx','odp']);
const archiveExt=new Set(['zip','rar','7z','tar','gz','tgz','bz2']);
export function fileKind(name='',mime='',kind='file'){
 if(kind==='link')return 'link';
 const ext=extension(name);
 if(imageExt.has(ext)||mime.startsWith('image/'))return 'image';
 if(videoExt.has(ext)||mime.startsWith('video/'))return 'video';
 if(audioExt.has(ext)||mime.startsWith('audio/'))return 'audio';
 if(ext==='pdf'||mime==='application/pdf')return 'pdf';
 if(docExt.has(ext))return 'document';
 if(sheetExt.has(ext))return 'spreadsheet';
 if(slidesExt.has(ext))return 'presentation';
 if(archiveExt.has(ext))return 'archive';
 if(['txt','md','log','json','xml','html','htm','css','js'].includes(ext)||mime.startsWith('text/'))return 'text';
 return 'file';
}
export function extension(name=''){return (name.split('.').length>1?name.split('.').at(-1):'').toLowerCase();}
export function validLink(value){try{const u=new URL(value.trim());return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}}
export const typeNames={image:'Изображение',video:'Видео',audio:'Аудио',pdf:'PDF',document:'Документ',spreadsheet:'Таблица',presentation:'Презентация',archive:'Архив',text:'Текст',file:'Файл',link:'Ссылка'};
export async function zipDirectory(blob){
 // ZIP central directory only. Limits protect a static demo from accidental oversized files.
 if(blob.size<22)throw new Error('Файл ZIP повреждён.');
 const tailStart=Math.max(0,blob.size-65557),tail=new Uint8Array(await blob.slice(tailStart).arrayBuffer()),v=new DataView(tail.buffer);
 let i=tail.length-22;
 for(;i>=0;i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===tail.length)break;
 if(i<0)throw new Error('Каталог ZIP не найден.');
 const count=v.getUint16(i+10,true),length=v.getUint32(i+12,true),start=v.getUint32(i+16,true);
 if(count===65535||length>8*1024*1024||count>5000||start+length>blob.size)throw new Error('Слишком большой или неподдерживаемый каталог ZIP.');
 const data=new Uint8Array(await blob.slice(start,start+length).arrayBuffer()),d=new DataView(data.buffer),files=[];
 let p=0;
 for(let k=0;k<count;k++){
  if(p+46>data.length||d.getUint32(p,true)!==0x02014b50)throw new Error('Каталог ZIP повреждён.');
  const n=d.getUint16(p+28,true),x=d.getUint16(p+30,true),c=d.getUint16(p+32,true);
  if(p+46+n+x+c>data.length)throw new Error('Каталог ZIP повреждён.');
  files.push({name:new TextDecoder().decode(data.subarray(p+46,p+46+n)),size:d.getUint32(p+24,true),compressed:d.getUint32(p+20,true),method:d.getUint16(p+10,true),flags:d.getUint16(p+8,true),offset:d.getUint32(p+42,true)});
  p+=46+n+x+c;
 }
 return files;
}
export async function readZipText(blob,entry){
 if(!entry)return '';
 const limit=4*1024*1024;
 if(entry.flags&1||entry.size>limit||entry.compressed>limit)throw new Error('Элемент архива защищён или слишком велик для просмотра.');
 const header=new DataView(await blob.slice(entry.offset,entry.offset+30).arrayBuffer());
 if(header.byteLength!==30||header.getUint32(0,true)!==0x04034b50)throw new Error('Элемент ZIP повреждён.');
 const start=entry.offset+30+header.getUint16(26,true)+header.getUint16(28,true);
 if(start+entry.compressed>blob.size)throw new Error('Элемент ZIP повреждён.');
 const part=blob.slice(start,start+entry.compressed);
 if(entry.method===0)return part.text();
 if(entry.method!==8)throw new Error('Метод сжатия не поддерживается.');
 const reader=part.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
 const decoder=new TextDecoder();let total=0,result='';
 try{for(;;){const {value,done}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit)throw new Error('Лимит размера просмотра.');result+=decoder.decode(value,{stream:true});}return result+decoder.decode();}
 finally{await reader.cancel().catch(()=>{});}
}
function parseXml(xml){const doc=new DOMParser().parseFromString(xml,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw new Error('Документ повреждён.');return doc;}
const nodes=(el,name)=>Array.from(el.getElementsByTagNameNS('*',name));
const textNodes=(el,name)=>nodes(el,name).map(x=>x.textContent??'').join('');
export async function readOffice(blob,ext){
 const entries=await zipDirectory(blob),read=async name=>readZipText(blob,entries.find(e=>e.name===name));
 if(ext==='docx'){
  const xml=await read('word/document.xml');if(!xml)throw new Error('Не найден текст документа.');
  return {kind:'paragraphs',label:'Текст документа',lines:nodes(parseXml(xml),'p').slice(0,1500).map(p=>textNodes(p,'t'))};
 }
 if(ext==='xlsx'){
  const sharedXml=await read('xl/sharedStrings.xml'),shared=sharedXml?nodes(parseXml(sharedXml),'si').map(n=>textNodes(n,'t')):[];
  const wbXml=await read('xl/workbook.xml'),relXml=await read('xl/_rels/workbook.xml.rels');
  const wb=wbXml?nodes(parseXml(wbXml),'sheet'):[],rels=relXml?nodes(parseXml(relXml),'Relationship'):[];
  const match=wb.map(s=>{
   const id=s.getAttribute('r:id')||s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
   const rel=rels.find(r=>r.getAttribute('Id')===id),target=rel?.getAttribute('Target')||'';
   return {name:s.getAttribute('name')||'Лист',path:target.startsWith('/')?target.slice(1):'xl/'+target};
  }).filter(s=>entries.some(e=>e.name===s.path));
  const sheets=match.length?match:entries.filter(e=>/^xl\/worksheets\/sheet\d+\.xml$/.test(e.name)).map((e,i)=>({name:'Лист '+(i+1),path:e.name}));
  if(!sheets.length)throw new Error('Листы не найдены.');
  const result=[];
  for(const sheet of sheets.slice(0,20)){
   const xml=await read(sheet.path),doc=parseXml(xml);
   const rows=nodes(doc,'row').slice(0,200).map(row=>{
    const output=[];
    for(const c of nodes(row,'c').slice(0,40)){
     const ref=c.getAttribute('r')||'',letters=ref.match(/^[A-Z]+/)?.[0]||'',index=letters?Array.from(letters).reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0)-1:output.length;
     if(index>=40)continue;
     const val=textNodes(c,'v'),t=c.getAttribute('t');output[index]=t==='s'?(shared[Number(val)]??''):t==='inlineStr'?textNodes(c,'t'):val;
    }
    return Array.from({length:output.length},(_,i)=>output[i]??'');
   });result.push({name:sheet.name,rows});
  }
  return {kind:'sheets',sheets:result};
 }
 if(ext==='pptx'){
  const slides=entries.filter(e=>/^ppt\/slides\/slide\d+\.xml$/.test(e.name)).sort((a,b)=>Number(a.name.match(/slide(\d+)/)[1])-Number(b.name.match(/slide(\d+)/)[1]));
  return {kind:'slides',slides:await Promise.all(slides.slice(0,100).map(async(s,i)=>({name:'Слайд '+(i+1),lines:nodes(parseXml(await readZipText(blob,s)),'p').map(p=>textNodes(p,'t'))})))};
 }
 throw new Error('Этот формат требует отдельного редактора.');
}
