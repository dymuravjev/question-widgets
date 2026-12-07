// The catalogue order follows «Сценарии настройки вопросов корпоративной LMS».
export const sections = ['Текст и файлы','Выбор и шкалы','Связи и порядок','Текст с разметкой','Изображение и рисунок','Расчёты и код','Составные вопросы'];
const types = [
 ['number','Числовой ответ',5],['text','Простой текст',0],
 ['essay','Развернутый ответ',0],['file','Загрузка файла',0],
 ['single','Выбор из списка',1],['multi','Множественный выбор',1],['boolean','Верно / Неверно',1],
 ['calculated','Вычисляемое',5],['audio','Аудиоответ',0],['video','Видеоответ',0],['scale','Оценочная шкала',1],
 ['matrix','Матрица ответов',1],['match','Соответствие',2],['order','Осмысленный порядок элементов',2],
 ['gaps','Заполнение пропусков в тексте',3],['highlight','Подсветка ошибки в тексте',3],['point','Выбор точки на изображении',4],
 ['table','Заполнение таблицы',1],['steps','Многошаговый вопрос',6],['formula','Ввод формулы',5],['code','Ввод программного кода',5],
 ['algorithm','Построение алгоритма',2],['tree','Построение структуры (иерархии)',2],['worddrop','Перетаскивание элемента в текст',3],
 ['markers','Перетаскивание маркеров на изображение',4],['objects','Перетаскивание элементов на изображение',4],['puzzle','Пазл',4],
 ['sketch','Дополнение рисунка (свободное рисование)',4],['canvas','Рисование на холсте',4],['diagram','Дополнение схемы',2],['branch','Ветвящийся сценарий',6],
 ['image-choice','Выбор изображения',4]
];
export const catalog = types.map(([id,name,section],index)=>({id,name,section,index:index+1}));
export const byId = Object.fromEntries(catalog.map(t=>[t.id,t]));
// «Делаем сразу» по ТЗ. Остальные виджеты доступны по прежним прямым ссылкам.
const currentStageIds = new Set(['number', 'text', 'essay', 'file', 'single', 'boolean', 'image-choice']);
export const visibleTypes = catalog.filter(type => currentStageIds.has(type.id));
export const manualOnly = new Set(['essay','file','audio','video','formula','sketch','canvas']);
export const art = './question-media/plan.png';
const labels = list=>list.map((label,i)=>({id:'i'+(i+1),label}));
const choices=()=>labels(['Открыть карточку заявки','Удалить заявку','Сообщить ответственному']).map((item,i)=>({...item,key:i===0,chosen:i===0?1:0,otherwise:0,violation:'без нарушения'}));
const zones=()=>[{id:'i1',label:'Переговорная',x:27,y:28,r:15},{id:'i2',label:'Архив',x:74,y:72,r:15}];
const structure=()=>[{id:'i1',label:'Проект',parent:''},{id:'i2',label:'Аналитика',parent:'i1'},{id:'i3',label:'Отчёт',parent:'i2'}];
const nodes=()=>[{id:'i1',label:'Принять заявку',target:'i2'},{id:'i2',label:'Проверить данные',target:'i3'},{id:'i3',label:'Передать в работу',target:''}];
const gaps=()=>[{id:'i1',label:'Кто проверяет заявку',kind:'текст',key:'координатор',choices:'координатор | диспетчер'},{id:'i2',label:'Срок в днях',kind:'число',key:'2',choices:'1 | 2 | 3'}];
export const optionChoice=id=>['single','multi','image-choice'].includes(id);
export const multipleChoice=(id,d)=>optionChoice(id)&&(d.multiple??(id==='multi'));
export const singleChoice=(id,d)=>optionChoice(id)&&!multipleChoice(id,d);
export const truthButtons=d=>['верно','неверно'].map((value,index)=>[value,d.labels?.[index]?.trim()||value]);
export const fileLimitDefaults={formats:'*',count:1,mb:10};

const example={
 'image-choice':['На каком изображении показан монитор?',{shuffle:false,items:[
  {id:'i1',label:'Шкаф',image:'./question-media/cabinet.png',key:false},
  {id:'i2',label:'Монитор',image:'./question-media/screen.png',key:true},
  {id:'i3',label:'План помещения',image:'./question-media/plan.png',key:false}
 ]}],

 essay:['Как вы передадите смену коллеге?',{min:3,max:200,lengthUnit:'words'}],
 file:['Приложите отчёт о передаче смены',{}],
 audio:['Запишите сообщение о передаче смены иностранному коллеге',{formats:'audio/*',count:1,mb:25,seconds:90,source:'запись или файл'}],
 video:['Покажите на видео, где на плане находится переговорная',{formats:'video/*',count:1,mb:50,seconds:90,source:'запись или файл'}],
 single:['Что нужно сделать сначала при получении заявки?',{items:choices(),weighted:false,presentation:'список',shuffle:false}],
 multi:['Какие действия нужны для обработки заявки?',{items:choices().map((v,i)=>({...v,key:i!==1,chosen:i!==1?1:-1})),presentation:'список',shuffle:false,min:1,max:3}],
 boolean:['У каждой заявки должен быть ответственный',{truth:'верно'}],
 calculated:['Заказ стоит {price} ₽. Скидка {discount}%. Какова сумма к оплате?',{expression:'price * (1 - discount / 100)',vars:[{id:'p',label:'price',min:100,max:900,step:100},{id:'d',label:'discount',min:10,max:30,step:10}],tolerance:0.01,unit:'₽'}],
 scale:['Насколько уверенно вы работаете с заявками?',{min:1,max:5,low:'Нужна помощь',high:'Самостоятельно',from:4,to:5}],
 matrix:['Распределите действия по этапам',{cols:labels(['Приём','Закрытие']),rows:[{id:'r1',label:'Уточнить задачу',key:'i1'},{id:'r2',label:'Зафиксировать результат',key:'i2'}],multiple:false}],
 match:['Соотнесите роли и обязанности',{pairs:[{id:'i1',label:'Автор',key:'Создаёт заявку'},{id:'i2',label:'Исполнитель',key:'Выполняет работу'},{id:'i3',label:'Проверяющий',key:'Принимает результат'}],extra:'',reuse:false}],
 order:['Восстановите порядок обработки заявки',{alternative:'',items:labels(['Принять заявку','Проверить данные','Передать в работу','Закрыть заявку'])}],
 gaps:['Заполните пропуски в инструкции',{passage:'Заявку проверяет {i1}. Срок проверки — {i2} дня.',gaps:gaps()}],
 worddrop:['Перетащите карточки в пропуски',{passage:'Заявку проверяет {i1}. Срок проверки — {i2} дня.',gaps:gaps(),extra:'директор | 10'}],
 highlight:['Отметьте ошибки в утверждении',{passage:'Любую заявку можно закрыть без проверки',targets:'5, 6',penalty:1}],
 point:['Укажите переговорную на плане этажа',{image:art,zones:zones().slice(0,1)}],
 markers:['Отметьте помещения на плане',{image:art,zones:zones()}],
 objects:['Разместите предметы на плане',{image:art,zones:zones().map((z,i)=>({...z,label:i?'Шкаф для документов':'Экран',image:''}))}],
 table:['Заполните сроки выполнения работ',{cols:labels(['Этап','Дни']),rows:[{id:'r1',label:'Приём',key:'Заявка | 1',editable:'2'},{id:'r2',label:'Проверка',key:'Сверка | 2',editable:'2'}]}],
 steps:['Обработайте заявку по шагам',{back:true,steps:[{id:'s1',label:'Кто принимает заявку?',kind:'выбор',choices:'Координатор | Курьер',key:'Координатор',weight:1},{id:'s2',label:'Сколько дней длится проверка?',kind:'число',choices:'',key:'2',weight:2}]}],
 formula:['Запишите формулу площади круга',{variables:'r, π',domain:'r > 0',reference:'πr²'}],
 code:['Напишите функцию solve, которая сортирует числа по возрастанию',{language:'JavaScript',starter:'function solve(values) {\n  \n}',reference:'function solve(values) { return [...values].sort((a,b) => a-b); }',timeout:700,tests:[{id:'t1',label:'Два числа',input:'[4,1]',key:'[1,4]',weight:1,hidden:false},{id:'t2',label:'Повторения',input:'[2,1,2]',key:'[1,2,2]',weight:2,hidden:false},{id:'t3',label:'Пустой массив',input:'[]',key:'[]',weight:2,hidden:true}]}],
 algorithm:['Соберите алгоритм обработки заявки',{start:'i1',allowCycles:false,nodes:nodes().map(n=>({...n,condition:'',alt:''})),reference:'Принять заявку → Проверить данные → Передать в работу.'}],
 tree:['Соберите структуру проекта',{nodes:structure(),depth:4}],
 puzzle:['Соберите план этажа из фрагментов',{image:art,size:3,rotate:false}],
 sketch:['Отметьте на плане путь от входа к переговорной',{image:art,reference:'Путь проходит через вход и заканчивается в переговорной.'}],
 canvas:['Нарисуйте схему передачи заявки',{grid:true,width:640,height:360,reference:'Показаны автор, координатор и исполнитель.'}],
 diagram:['Дополните схему обработки заявки',{nodes:nodes().map((n,i)=>({...n,editLabel:i===1,editTarget:i===0}))}],
 branch:['Выберите действия при поступлении заявки',{start:'n1',nodes:[{id:'n1',label:'Данные в заявке неполные. Что делать?',options:[{label:'Запросить уточнение',next:'n2',points:1},{label:'Передать дальше',next:'n3',points:0}]},{id:'n2',label:'Данные получены. Следующий шаг?',options:[{label:'Назначить исполнителя',next:'',points:1},{label:'Оставить без ответа',next:'',points:0}]},{id:'n3',label:'Исполнитель вернул заявку. Что делать?',options:[{label:'Уточнить данные и назначить исполнителя',next:'',points:1},{label:'Закрыть заявку',next:'',points:0}]}]}]
};
export const optNames={multiple:'Множественный выбор',labels:'Текст кнопок',formats:'Форматы',count:'Количество файлов',mb:'Размер файла, МБ',choiceCount:'Лимит',length:'Длина ответа',variable:'Переменная',materials:'Материалы',required:'Заполнять обязательно',hint:'Всплывающая подсказка',visible:'Видимость',validation:'Валидация',comment:'Можно комментировать',attach:'Можно приложить файл'};
export function choicePresentation(value){
 return value==='кнопки'||value==='карточки'?'кнопки':'список';
}
const hasCount=value=>value!==''&&value!=null;
export function choiceCountLimits(d){
 const enabled=d.limitChoices??(hasCount(d.min)||hasCount(d.max));
 if(!enabled)return null;
 return {min:hasCount(d.min)?Number(d.min):0,max:hasCount(d.max)?Number(d.max):d.items.length};
}
export function makeConfig(id,level='typical'){
 const [title,params]=example[id],manual=manualOnly.has(id)||id==='algorithm';
 const config={title:level==='first'?'':title,description:level==='maximum'?'Выполните задание и отправьте ответ на проверку.':'',d:structuredClone(params),
  mode:manual?'ручная':'автоматическая',difficulty:'легко',points:2, rubric:'целостно',
  criteria:[{endpoint:'correct',name:'Правильно',percent:100,condition:'Все требования выполнены.',color:'#0b9e31'},{name:'Частично правильно',percent:50,condition:'Ответ выполнен частично.',color:'#eeba55'},{endpoint:'incorrect',name:'Неправильно',percent:0,condition:'Ответ не соответствует требованиям.',color:'#da261c'}],
  opts:level==='maximum'?['required','comment','attach','hint','materials']:[],hint:'Проверьте ответ перед отправкой.',variable:'answer',visibleWhen:'condition',validation:'value > 0',validationMessage:'Ответ не соответствует условию.',materials:level==='maximum'?[{name:'Памятка по передаче смены',url:'./question-media/handover.txt'}]:[]};
 if(optionChoice(id))config.d.multiple=id==='multi';
 if(id==='file'&&level==='maximum')Object.assign(config.d,fileLimitDefaults,{count:2});
 if(id==='multi'){
  config.d.limitChoices=level==='maximum';
  if(!config.d.limitChoices){config.d.min='';config.d.max=''}
 }
 if(id==='essay'){
  config.d.limitLength=level==='maximum';
  if(!config.d.limitLength){config.d.min='';config.d.max=''}
 }
 if(level==='first'){
  if(id==='image-choice')config.d.items=[];
  if(id==='single')config.d.items=config.d.items.slice(0,1);
  config.difficulty='очень легко';config.points=1;
  for(const key of ['reference','passage','extra','template'])if(key in config.d)config.d[key]='';
  for(const key of ['items','pairs','rows','cols','gaps','nodes','zones','steps','tests'])for(const [i,row] of (config.d[key]||[]).entries()){
   row.label=({items:'Вариант',pairs:'Пара',rows:'Строка',cols:'Столбец',gaps:'Пропуск',nodes:'Узел',zones:'Зона',steps:'Шаг',tests:'Тест'})[key]+' '+(i+1);
   if('key' in row)row.key=typeof row.key==='boolean'?false:'';
  }
 }
 if(level==='maximum'){
  config.difficulty='сложно';config.points=4;config.rubric='по критериям';
  if('shuffle' in config.d)config.d.shuffle=true;
  if('presentation' in config.d)config.d.presentation='кнопки';
  if(id==='puzzle')config.d.rotate=true;
  if(id==='algorithm'){config.d.nodes[1].condition='Данные полные';config.d.nodes[1].alt='i1';config.d.allowCycles=true}
  if(id==='order')config.d.alternative='Принять заявку | Передать в работу | Проверить данные | Закрыть заявку';
  if(id==='matrix'){config.d.multiple=true;config.d.rows[0].key='i1,i2'}
  if(id==='steps')config.d.steps.push({id:'s3',label:'Обоснуйте решение',kind:'развёрнутый',choices:'',key:'Объяснены срок и роль координатора.',weight:2});
 }
 return config;
}
export const splitList=value=>String(value??'').split('|').map(v=>v.trim()).filter(Boolean);
export const keyList=value=>String(value??'').split(',').map(v=>v.trim()).filter(Boolean);
export const norm=value=>String(value??'').trim().toLocaleLowerCase('ru').replace(/\s+/g,' ');
export const difficulty=['очень легко','легко','нормально','сложно','очень сложно','свой балл'];
