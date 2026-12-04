import {KIT_GLYPHS} from './kit-glyphs.mjs';

const colors={black:'#2d2d2d',blue:'#079af3',green:'#0aaa28',red:'#ed101a',gray:'#e9e9e9',yellow:'#f8bd34',purple:'#7961f1',silver:'#b7b7b7',bronze:'#a46045'};
const colorNames={black:'чёрный',blue:'синий',green:'зелёный',red:'красный',gray:'серый',yellow:'жёлтый',purple:'фиолетовый',silver:'серебряный',bronze:'бронзовый'};
const glyph=(id,name,code,color='#68738c')=>({id,name,kind:'glyph',code,color});
const badge=(id,name,kind,color,number)=>({id,name,kind,color,number});
export const STATUS_ICONS=[
 glyph('status:check-green','Галочка, зелёная','e75e','#0a9f15'),glyph('status:check-yellow','Галочка, жёлтая','e75e','#e7ae00'),glyph('status:double-check','Двойная галочка','e644','#0a9f15'),
 glyph('status:alert-red','Восклицательный знак, красный','ea67','#e00000'),glyph('status:alert-yellow','Восклицательный знак, жёлтый','ea67','#e9b900'),
 glyph('status:thumb-up','Одобрение, палец вверх','e60f','#0a9f15'),glyph('status:thumb-down','Не одобрено, палец вниз','e611','#e00000'),glyph('status:minus','Минус','eb6e','#e00000'),
 ...[['green','Зелёный круг'],['yellow','Жёлтый круг'],['red','Красный круг'],['blue','Синий круг'],['gray','Серый круг']].map(([id,name])=>({id:'circle:'+id,name,kind:'circle',legacyColor:id}))
];
export const NUMBER_ICONS=['black','blue','green','red','gray','yellow'].flatMap(c=>Array.from({length:5},(_,i)=>badge('number:'+c+':'+(i+1),'Цифра '+(i+1)+', '+colorNames[c],'number',colors[c],i+1)));
export const AWARD_ICONS=[
 ...Array.from({length:5},(_,i)=>badge('star:yellow:'+String(i+1),'Золотая звезда '+(i+1),'star','#f8cf46',i+1)),
 ...['black','blue','green','red','gray','yellow','purple'].map(c=>badge('star:'+c,'Звезда, '+colorNames[c],'star',colors[c])),
 ...[['yellow',1],['silver',2],['bronze',3],['purple',0]].map(([c,n])=>badge('medal:'+c+':'+n,'Медаль '+colorNames[c]+(n?' '+n:''),'medal',colors[c],n||undefined)),
 glyph('award:cup','Кубок','ec72','#d6a000')
];
export const KIT_ICONS=KIT_GLYPHS.map(({name,code,mask})=>({...glyph('kit:'+code,name,code),font:mask===2?'cbuc-icons24':'cbuc-icons'}));
export const ICON_GROUPS=[{id:'status',name:'Статусы',items:STATUS_ICONS},{id:'number',name:'Цифры',items:NUMBER_ICONS},{id:'award',name:'Награды',items:AWARD_ICONS},{id:'all',name:'Все иконки',items:KIT_ICONS}];
export const ALL_OUTCOME_ICONS=ICON_GROUPS.flatMap(g=>g.items);
const lookup=new Map(ALL_OUTCOME_ICONS.map(v=>[v.id,v]));
export function getOutcomeIcon(id){return lookup.get(id);}
export function validOutcomeIcon(id){return lookup.has(id);}
export function searchOutcomeIcons(query){
 const q=String(query??'').trim().toLocaleLowerCase('ru');return q?ICON_GROUPS.map(g=>({...g,items:g.items.filter(i=>[i.name,i.id,i.code??''].some(v=>v.toLocaleLowerCase('ru').includes(q)))})).filter(g=>g.items.length):ICON_GROUPS.slice(0,3);
}
