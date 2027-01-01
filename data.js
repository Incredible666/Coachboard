/* ============================================================
   Модель данных, демо-набор, хранилище, тосты/модалки,
   помощники полей бланка (F/CK) с режимом печати.
   Зависит от: core.js, draw.js
   ============================================================ */
"use strict";

// Версия данных независима от версии хранилищ IndexedDB.
var DATA_VERSION=10;
const defaultRegimes=["Развивающий","Поддерживающий"];

/* ---------- СПРАВОЧНИКИ БЛАНКА ---------- */
var PAR=[["key","Key Players"],["phase","Фаза игры"],["total","Общее время"],["series","Серии"],["reps","Повторы"],["pause","Паузы"],["pchar","Х-р паузы"],["vol","Объем (м)"],["int","Инт-ть (1-5)"]];
var AN=[["struct","Структура (инвентарь, организация)"],["coop","Взаимодействие тренеров"],["disc","Дисциплина"],["match","Соответствие теме занятия|Соотв. задаче"],["means","|Подбор средств"],["coach","Коучинг (стоп-кадр, примеры, понимание задачи игроками)"],["real","Реалистичность (футбольно ли?)"],["int","Интенсивность"],["benefit","Польза для игроков (научились ли, получили ли удовольствие)"]];

/* ---------- КОНСТРУКТОРЫ ЗАПИСЕЙ ---------- */
function nc(t){return{id:uid(),themeIds:[],title:t,desc:"",mu:"",p:{key:"",phase:"",total:"",series:"",reps:"",pause:"",pchar:"",vol:"",int:""},dr:{or:"v",pitch:true,dg:0,shapes:[]}}}
// Дата без часового пояса обозначает местный календарный день.
function microDate(start,offset){
  const day=new Date(start+"T12:00:00");
  day.setDate(day.getDate()+offset);
  return iso(day);
}
function microWeekday(date){
  return WD[(new Date(date+"T12:00:00").getDay()+6)%7];
}
function blankDay(){
  return {md:"",nature:"–",place:"",time:"",pre:"",magnitude:"–",volume:"",theory:"",tasks:"",docId:null};
}
// Первое занятие остаётся в полях дня, чтобы старые планы открывались без конвертации.
function daySessions(day){return day.second?[day,day.second]:[day]}
function unlinkDay(day){
  for(const slot of daySessions(day)){
    slot.docId=null;
    for(const k of ["pre","theory"]){
      if(slot[k+"Ref"]){delete slot[k+"Ref"];slot[k]=""}
    }
  }
}
const MAIN_AGE="U13";
function mainGroup(club=S.club){
  const age=club.ages.includes(MAIN_AGE)?MAIN_AGE:club.ages[0] || "Все возрасты";
  const team=club.planTeams?.find(t=>t.name.trim().toUpperCase()===age);
  return {age,teamId:team?.id || ""};
}
// В старых копиях у клуба могли быть только возрасты без команд.
function ensureMainTeam(club){
  if(club.ages.includes(MAIN_AGE) && !club.planTeams?.length)
    club.planTeams=[{id:"u13",name:MAIN_AGE}];
}
function newMicro(){
  const from=microDate(td(),-((new Date().getDay()+6)%7));
  const days=Array.from({length:7},blankDay);
  const cycle={id:uid(),themeIds:[],mc:1,name:"Тренировочный микроцикл",
    ...mainGroup(),
    weekNo:1,from,amplua:"",goals:GC.map(c=>({t:"",c})),days,notes:"",upd:Date.now()};
  redate(cycle);
  return cycle;
}
function blankWeek(index){
  return {name:"Неделя "+(index+1),focus:"",regime:defaultRegimes[0],principle:"",microId:null};
}
function periodWeeks(from,to){
  return Math.ceil(((Date.parse(to)-Date.parse(from))/86400000+1)/7);
}
function newMeso(club=S.club){
  const d=new Date(),from=iso(new Date(d.getFullYear(),d.getMonth(),1)),to=iso(new Date(d.getFullYear(),d.getMonth()+1,0));
  return {id:uid(),themeIds:[],name:MON[d.getMonth()]+" · мезоцикл",
    ...mainGroup(club),from,to,goals:"",notes:"",
    weeks:Array.from({length:periodWeeks(from,to)},(_,i)=>blankWeek(i)),upd:Date.now()};
}

/* ---------- МИГРАЦИЯ СТАРЫХ МИКРОЦИКЛОВ ---------- */
function mcNorm(m){
if(!m.mc){m.mc=1;m.weekNo=m.weekNo||1;m.amplua=m.amplua||"–";
if(!Array.isArray(m.goals)||typeof m.goals[0]=="string")m.goals=[0,1,2,3].map(function(i){return{t:(m.goals&&m.goals[i])||"",c:GC[i]}});
(m.days||[]).forEach(function(d,i){if(d.magnitude===undefined){
d.wd=WD[i%7];d.nature=d.load&&d.load!="–"?"Развивающий":"–";d.magnitude=d.load||"–";
d.tasks=d.focus||"–";d.place=d.place||"–";d.time=d.time||"–";d.pre=d.pre||"–";d.volume=d.volume||"–";d.theory=d.theory||"–"}})}
m.goals=m.goals||[];while(m.goals.length<4)m.goals.push({t:"",c:GC[m.goals.length]});
m.days=m.days||[];
m.days.forEach(function(day,i){
  if(!day.date && m.from)day.date=microDate(m.from,i);
  day.wd=microWeekday(day.date) || WD[i%7];
});
return m}
function redate(m){
  if(!m.from)return;
  m.days.forEach((day,i)=>{
    day.date=microDate(m.from,i);
    day.wd=microWeekday(day.date);
  });
  m.to=microDate(m.from,m.days.length-1);
}

/* Ссылки хранятся на стороне дня и недели. Даты и названия могут
   повторяться, поэтому не пытаемся угадать утраченные ID. */
function missingLinks(state){
  var docs=new Set(state.docs.map(d=>d.id)),micro=new Set(state.micro.map(m=>m.id));
  var missing=0;
  state.micro.forEach(m=>m.days.flatMap(daySessions).forEach(d=>{if(d.docId && !docs.has(d.docId))missing++}));
  state.meso.forEach(m=>m.weeks.forEach(w=>{if(w.microId && !micro.has(w.microId))missing++}));
  return missing;
}

function detachLinks(rows,field,id){
  var linked=rows.filter(row=>row[field]===id);
  linked.forEach(row=>{row[field]=null});
  return function(){
    linked.forEach(row=>{if(!row[field])row[field]=id});
  };
}

/* ---------- ДЕМО-НАБОР ---------- */
function seed(){
const club={ages:["U10","U11","U12",MAIN_AGE,"U14","U15"]};
ensureMainTeam(club);
var nm="Аглямзянов Михаил;Баранов Иван;Баркенхоев Мухаммад;Беляев Савелий;Волощенко Иван;Иванов Константин;Иванчук Глеб;Кассихин Александр;Мартюхов Тимофей;Махматов Алексей;Охенхен Данила;Педан Кирилл;Пинчук Даниил;Прасолов Максим;Сафин Марат;Суджашвили Давид;Толстых Владислав;Утин Артемий;Халилов Кирилл;Шабаев Сергей".split(";"),
gk="Краснокутский Матвей;Сухарев Герман".split(";");
var ps=nm.map(function(n){return{id:uid(),name:n,gk:false,year:""}}).concat(gk.map(function(n){return{id:uid(),name:n,gk:true,year:""}}));
function ro(abs){return ps.map(function(p){var a=abs.indexOf(p.name)>=0;return{pid:p.id,name:p.name,gk:p.gk,was:!a,not:a,grp:false,reh:false,inj:false,ill:false,ivn:"",subj:"",t1:false,t2:false}})}
var c1=nc("П.Ч.");c1.desc="Тех. комплекс\nПереход как указано цифрами на рисунке.\nЛестница — координация, барьеры — прыжки, пас в мини-ворота.";c1.mu="– сильные передачи\n– максимальная скорость при открываниях\n– сброс дальней ногой под удобную ногу\n– своевременность";c1.p={key:"",phase:"Разминка",total:"15 мин",series:"2",reps:"6 повторов",pause:"45 сек",pchar:"",vol:"",int:"2"};
c1.dr.shapes=[I("player",150,230,{c2:BL,n:6}),I("player",245,300,{c2:BL,n:5}),I("player",390,275,{c2:BL,n:3}),I("player",470,360,{c2:RD,n:4}),I("player",140,470,{c2:BL,n:7}),I("cone",210,380,{c:OR}),I("cone",330,400,{c:OR}),I("ball",196,262,{s:.7}),I("ladder",110,730,{c:YL,s:.9}),I("barrier",300,730,{c:RD,s:.85}),I("pole",520,690,{c:OR}),I("goalS",340,180,{c:GY,s:.9}),sg("d",245,300,390,275,BL,2),sg("a",390,275,470,360,BL,2.4)];
var c2=nc("О.Ч.1.");c2.desc="4х4\nЗадача атаки — выйти за конусы, задача обороны — отобрать и проатаковать пространство за спиной у обороны.";c2.mu="– создавать 2х1 на фланге\n– реагировать на потерю\n– угрожать отдать за спину на открытом мяче";c2.p={key:"",phase:"Атака / переход",total:"20 мин",series:"1",reps:"8х1,5 мин",pause:"30 сек",pchar:"",vol:"",int:"4"};
c2.dr.shapes=[bx("r",60,250,220,300,BL,2),bx("r",400,250,220,300,BL,2),I("player",120,310,{c2:BL,n:2}),I("player",200,380,{c2:RD,n:5}),I("player",150,470,{c2:BL,n:3}),I("player",460,310,{c2:RD,n:8}),I("player",540,380,{c2:BL,n:9}),I("goalS",170,290,{c:GY,s:.85}),I("goalS",510,290,{c:GY,s:.85}),I("ball",196,352,{s:.7}),I("cone",60,250,{c:OR,s:.7}),I("cone",280,550,{c:OR,s:.7}),I("cone",400,250,{c:OR,s:.7}),I("cone",620,550,{c:OR,s:.7}),tx(20,300,"10 м"),tx(130,590,"24 м")];
var c3=nc("О.Ч.2. – Основное упражнение");c3.desc="6+вр х 6+Н за оборону\nЗадача атаки — выйти за линию конусов.\nМанекены — пассивная линия обороны.";c3.mu="– создавать 2х1 на фланге\n– реагировать на потерю\n– угрожать отдать за спину";c3.p={key:"",phase:"Атака",total:"25 мин",series:"2х12 мин",reps:"2х6 мин",pause:"2 мин",pchar:"",vol:"",int:"4"};
c3.dr.shapes=[bx("r",60,120,560,430,BL,2.2),I("player",160,190,{c2:BL,n:7}),I("player",300,250,{c2:RD,n:4}),I("player",430,300,{c2:BL,n:10}),I("player",250,380,{c2:RD,n:5}),I("player",340,180,{c2:"#111111",n:1}),I("mannequin",480,200,{c:"#c9d2da",r:12}),I("mannequin",520,270,{c:"#c9d2da",r:-8}),I("mannequin",560,340,{c:"#c9d2da",r:16}),I("goalM",340,150,{c:GY,s:.9}),I("ball",300,282,{s:.7}),tx(520,400,"52 м"),sg("a",300,250,430,300,BL,2.2)];
var c4=nc("О.Ч.3.");c4.desc="Футбол 9+1\nОфсайды по линиям\nГол после длинной передачи по центру за спину — за 2.\nНачало всегда от ворот, аутов нет.";c4.mu="– искать, где преимущество\n– открываться под партнеров\n– реагировать на потерю\n– играть вперёд\n– играть надёжно";c4.p={key:"",phase:"Игра",total:"30 мин",series:"2 тайма по 15",reps:"Смена по 3 мин",pause:"",pchar:"",vol:"",int:"5"};
c4.dr.shapes=[sg("l",40,500,640,500,BL,2.2),I("player",120,230,{c2:BL,n:2}),I("player",250,270,{c2:RD,n:3}),I("player",390,240,{c2:BL,n:4}),I("player",510,280,{c2:RD,n:5}),I("player",180,390,{c2:BL,n:6}),I("player",310,430,{c2:RD,n:7}),I("player",440,410,{c2:BL,n:8}),I("player",350,540,{c2:RD,n:11}),I("player",340,180,{c2:"#111111",n:1}),I("ball",345,505,{s:.75}),tx(520,320,"43 м"),tx(540,545,"9 м")];
[c1,c2,c3,c4].forEach(function(c){addGoals(c.dr)});
function mk(date,cards,tasks,abs){return{id:uid(),date:date,...mainGroup(club),stage:"Тренировочный",time:"15:30 – 17:00",place:"Салют 1/2",club:"Академия ФК Космос",coaches:"Безумов Е.С.\nМусагалиев Д.Р.\nКуфин Д.В.",load:"Высокая",regime:"Развивающий",vol:"",md:"MD-5",gk:"0",field:"17+6",period:"Соревновательный",tasks:tasks,roster:ro(abs),cards:cards,pre:"",post:"",an:{struct:"",coop:"",disc:"",match:"",means:"",coach:"",real:"",int:"",benefit:"",out:""},upd:Date.now()}}
var d1=mk("2026-12-01",[c1,c2,c3,c4],["Продвижение из зоны 1 в зону 2 по флангу","Техника удара по мячу различными способами","Развитие координационных способностей",""],["Баркенхоев Мухаммад","Кассихин Александр","Педан Кирилл","Сафин Марат"]);
var c5=cl(c1);c5.id=uid();c5.desc="Разминочный бег + мобильность\nЛестница, барьеры, ускорения 60% по сигналу.";
var c6=cl(c4);c6.id=uid();c6.title="О.Ч.1.";c6.desc="Игра 8х8 на 4 ворот\nСмена направления после отбора.";c6.p.total="24 мин";
var d2=mk("2026-11-27",[c5,c6],["Ведение со сменой ритма","Завершение атаки после отбора",""],["Утин Артемий"]);d2.md="MD-3";d2.load="Средняя";d2.field="14+4";d2.place="Салют 2";
var mi={id:uid(),mc:1,name:"Тренировочный микроцикл",...mainGroup(club),weekNo:1,from:"2026-11-23",to:"2026-11-29",amplua:"–",notes:"",upd:Date.now(),
goals:[{t:"Продвижение мяча во всех зонах по флангу",c:GC[0]},{t:"Техника удара по мячу различными способами",c:GC[1]},{t:"Развитие координационных и скоростных способностей",c:GC[2]},{t:"Развитие всех свойств внимания",c:GC[3]}],
days:[["2026-11-23","MD-4","Развивающий","Салют 1/2","15:30 – 17:00","–","Высокая","90'","Теория 20'","1. Продвижение зона 1–2 по флангу\n2. Техника удара по мячу различными способами\n3. Развитие координационных способностей"],
["2026-11-24","MD-3","Развивающий","Салют 1/2","15:30 – 17:00","Спринты 8х20м, 15'","Высокая","20+90'","–","1. Продвижение зона 2–3 по флангу\n2. Техника удара по мячу различными способами\n3. Развитие скоростных способностей"],
["2026-11-25","MD-2","–","–","–","–","Выходной","–","–","–"],
["2026-11-26","MD-1","Развивающий","Парковая 1/2","16:00 – 17:30","Теория 15'","Высокая","15+90'","–","1. Завершение атаки по флангу\n2. Техника удара по мячу различными способами\n3. Развитие координационных способностей"],
["2026-11-27","MD","Игровой","Игра с Динамо","16:00 – 17:30","–","Игра","–","–","Победить"],
["2026-11-28","MD-1","–","–","–","–","Выходной","–","–","–"],
["2026-11-29","MD","Игровой","Игра с Красногвардейцем","–","–","Игра","–","–","Победить"]].map(function(a,i){
return{date:a[0],wd:WD[i],md:a[1],nature:a[2],place:a[3],time:a[4],pre:a[5],magnitude:a[6],volume:a[7],theory:a[8],tasks:a[9],docId:null}})};
[d1,d2].forEach(function(d){mi.days.forEach(function(x){if(x.date==d.date&&!x.docId)x.docId=d.id})});
var me=newMeso(club);me.name="Декабрь · соревновательный";me.from="2026-11-30";me.to="2026-12-27";me.goals="Стабильность владения под давлением, реализация моментов";me.weeks.length=4;me.weeks[0].microId=mi.id;
var state={v:DATA_VERSION,club:{name:"Академия ФК Космос",...club,places:["Салют 1/2","Салют 2","Парковая 1/2","Манеж"],loads:["Низкая","Средняя","Высокая"],regimes:defaultRegimes.slice(),weeklyRegimes:true,periods:["Соревновательный","Подготовительный","Переходный"]},
players:ps,docs:[d1,d2],micro:[mi],meso:[me],ex:[c1,c2,c3,c4].map(function(c){var e=cl(c);e.id=uid();e.name=c.title+" · "+c.desc.split("\n")[0];return e}),views:[],set:{theme:"dark"}};
Themes.normalize(state);
return state}

/* ---------- ХРАНИЛИЩЕ ---------- */
var KEY="coachboard.v"+DATA_VERSION,S=null,
U={q:"",sort:"date",age:"",sel:{},cf:null,tc:{},tm:null,pick:null,lib:null,drag:null,view:null,sl:0};
async function save(){
  fst();
  if(typeof CB_CLOUD!=="undefined")CB_CLOUD.queue();
  const ok=await persistNow(S);
  if(ok && typeof GitBackup!=="undefined")GitBackup.queue();
  return ok;
}
// Снимок формы уже содержит последние правки. Отложенная запись старого S
// во время транзакции могла перезаписать только что сохранённую форму.
async function persistDraft(next){
  const pending=U.tm;
  clearTimeout(pending);
  U.tm=null;
  const ok=await persistNow(next);
  if(ok && typeof GitBackup!=="undefined")GitBackup.queue();
  if(!ok && pending && !U.tm)autos();
  return ok;
}
// Полное восстановление применяется только после успешной записи.
// Оставлять активными таймер и «Вернуть» от прежней базы нельзя.
async function applySnapshot(state,openDocs){
  clearTimeout(U.tm);
  U.tm=null;
  document.body.inert=true;
  try{
    if(!await persistNow(state))return false;
    S=state;
    U.sel={};
    U.tc={};
    U.q=U.age="";
    U.view=null;
    theme();
    if(openDocs)location.hash="#docs";
    render();
    return true;
  }finally{
    document.body.inert=false;
  }
}

function fst(){var e=$("#footStat");if(e&&S)e.textContent="· "+S.docs.length+" "+pl(S.docs.length,"занятие","занятия","занятий")+" · "+S.micro.length+" микро · "+S.meso.length+" мезо · "+(JSON.stringify(S).length/1024).toFixed(0)+" КБ"}

/* ---------- ТОСТЫ И МОДАЛКИ ---------- */
function toast(m,t,u){var id=uid(),b=$("#toasts"),d=u?7000:3200,e=document.createElement("div");
while(b.children.length>3)b.firstChild.remove();
e.className="tt "+(t||"ok");e.id="t"+id;
e.innerHTML=ic(t=="err"?"alert":t=="info"?"info":"check")+'<div class="tx">'+es(m)+"</div>"+(u?'<button class="ta" data-a="undo" data-id="'+id+'">Вернуть</button>':"")+'<button class="tc" data-a="tclose" data-id="'+id+'">'+ic("x","i s")+'</button><div class="br" style="animation-duration:'+d+'ms"></div>';
b.appendChild(e);if(u)U.tc[id]=u;e._t=setTimeout(function(){tclose(id)},d)}
function tclose(id){var e=$("#t"+id);if(e){clearTimeout(e._t);e.remove()}delete U.tc[id]}
function undot(m,f){toast(m,"info",function(){f();save();render(1);toast("Восстановлено")})}
function modal(h,w){
  for(const node of $$("body > header, #app, body > footer"))node.inert=true;
  $("#modal").innerHTML='<div class="mb"><div role="dialog" aria-modal="true" class="mo'+(w?" w":"")+'">'+h+"</div></div>";
  const box=$("#modal .mo");
  if(!box.querySelector('[data-a=mclose][aria-label="Закрыть"]')){
    box.insertAdjacentHTML("beforeend",'<button class="ib modal-cross" type="button" aria-label="Закрыть" data-a="mclose">'+ic("x")+'</button>');
  }
}
function mclose(){
  $("#modal").replaceChildren();
  for(const node of $$("body > header, #app, body > footer"))node.inert=false;
  U.cf=null;
}
function conf(t,x,y,f){
  // Отмена подтверждения возвращает ту же форму вместе с вводом и обработчиками.
  const previous=$("#modal").firstElementChild;
  U.cf=f;
  modal("<h3>"+es(t)+'</h3><p class="ms">'+es(x)+'</p><div class="ma"><button class="btn" data-a="mclose">Отмена</button><button class="btn dg" data-a="cfyes">'+es(y)+"</button></div>");
  if(previous)for(const button of $$("#modal [data-a=mclose]")){
    button.onclick=event=>{
      event.stopPropagation();
      U.cf=null;
      $("#modal").replaceChildren(previous);
    };
  }
}

/* ---------- АВТОСОХРАНЕНИЕ ---------- */
function autos(){
  const indicator=$("#sv"),r=rt();
  const records={doc:S.docs,miedit:S.micro,meedit:S.meso};
  const item=records[r.p]?.find(x=>x.id===r.id);
  if(item)item.upd=Date.now();
  if(indicator){
    indicator.classList.add("sv");
    indicator.innerHTML="<i></i>Сохранение…";
  }
  clearTimeout(U.tm);
  U.tm=setTimeout(async ()=>{
    const timer=U.tm;
    const ok=await save();
    if(timer!==U.tm)return;
    U.tm=null;
    if(indicator){
      indicator.classList.remove("sv");
      indicator.innerHTML="<i></i>"+(ok?"Сохранено "+new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"}):"Не сохранено");
    }
  },450);
}

// При быстром возврате в список сохраняем последний ввод до открытия другого плана.
addEventListener("hashchange",()=>{
  if(!U.tm)return;
  clearTimeout(U.tm);
  U.tm=null;
  save();
});

/* ---------- ПОЛЯ БЛАНКА ---------- */
var PR=false,MP=false;
function F(v,b,ar,rw,lf){if(PR)return ar?'<div class="fvl">'+es(v).replace(/\n/g,"<br>")+"</div>":'<div class="'+(lf?"fvl":"fv")+'">'+es(v)+"</div>";
return ar?'<textarea class="fi l" data-b="'+b+'" rows="'+(rw||2)+'">'+es(v)+"</textarea>":'<input class="fi'+(lf?" l":"")+'" data-b="'+b+'" value="'+es(v)+'">'}
function CK(v,b){return PR?'<div class="fm">'+(v?"✓":"")+"</div>":'<input type="checkbox" class="fchk" data-k="'+b+'"'+(v?" checked":"")+">"}
