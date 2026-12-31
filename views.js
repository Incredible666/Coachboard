/* ============================================================
   Роутер, все экраны, список/архив, модальные окна создания.
   Зависит от: core.js, draw.js, data.js, forms.js
   ============================================================ */
"use strict";

/* ---------- РОУТЕР ---------- */
function rt(){var h=location.hash.replace(/^#\/?/,"").split("/");return{p:h[0]||"home",id:h[1]}}
function doc(){var r=rt();return S.docs.filter(function(x){return x.id==r.id})[0]}
/* ---------- СПИСОК ЗАНЯТИЙ ---------- */
function grid(){var q=Themes.fold(U.q),map=Themes.index(S.club.themes),
a=S.docs.filter(function(d){return(!q||Themes.fold([d.date,d.age,d.place,d.eventTitle,d.subject,...Themes.taskLines(d),...Themes.selected(d,map).map(t=>Themes.searchText(t,map))].join(" ")).includes(q))&&(!U.age||d.age==U.age)});
a.sort(function(x,y){return U.sort=="date"?(y.date||"").localeCompare(x.date||""):U.sort=="upd"?y.upd-x.upd:x.age.localeCompare(y.age)});
if(!a.length)return '<div class="empty rv">'+ic("practice","i x")+'<b>Занятий не найдено</b><span>Измените фильтры или создайте занятие.</span></div>';
return '<div class="g sessions-list">'+a.map(d=>{
  const pr=d.roster.filter(r=>r.was).length,tag=d.eventStatus || "unknown";
  const label=d.taskSource?.microId?"ТЗ "+(d.taskSource.slot===1?2:1)+" · ":"";
  const topics=Themes.taskLines(d);
  return `<article class="card pc session-row">
    <div class="session-copy">
      <div class="r1"><span>${sd(d.date)} · ${es(d.time || "Время не указано")}</span>
        <span class="session-status" data-status="${tag}">${Calendar.statuses[tag]}</span></div>
      <h3><a href="#doc/${d.id}">${label}${es(d.eventTitle || d.subject || "Тренировка")}</a></h3>
      <div class="mt">${es([Season.teamName(d.teamId),d.age,d.place].filter(Boolean).join(" · "))}</div>
      <div class="mt"><span>${ic("users","i s")}${pr}/${d.roster.length}</span>
        <span>${ic("layers","i s")}${d.cards.length} ${pl(d.cards.length,"карточка","карточки","карточек")}</span>
        ${d.load?`<span>${ic("analytics","i s")}${es(d.load)}</span>`:""}</div>
    </div>
    ${d.cards[0]?`<a href="#doc/${d.id}" class="th" aria-label="Открыть схему занятия от ${sd(d.date)}">${svgOf(d.cards[0].dr)}</a>`:""}
    ${topics.length?`<div class="sc">${topics.slice(0,3).map((t,j)=>`<span class="tg" title="${es(t)}">${j+1}. ${es(t.slice(0,28))}${t.length>28?"…":""}</span>`).join("")}</div>`:""}
    <div class="ca"><a class="btn sm" href="#doc/${d.id}">${ic("edit","i s")}Открыть</a>
      <button class="btn sm" data-a="pdf" data-id="${d.id}">${ic("print","i s")}PDF</button>
      <button class="ib" data-a="ddup" data-id="${d.id}" title="Дублировать">${ic("copy","i s")}</button>
      <button class="ib dg" data-a="ddel" data-id="${d.id}" title="Удалить">${ic("trash","i s")}</button></div></article>`;
}).join("")+"</div>"}
function vrow(){return '<span class="gl">'+ic("mark","i s")+" Виды</span>"+
S.views.map(function(v){return '<span class="chip'+(U.view==v.id?" on":"")+'"><button data-a="vapply" data-id="'+v.id+'">'+es(v.name)+'</button><button class="vx" data-a="vdel" data-id="'+v.id+'">'+ic("x","i s")+"</button></span>"}).join("")+
'<button class="chip" data-a="vsave">'+ic("plus","i s")+"Сохранить вид</button>"}
function vDocs(){return '<div class="vh"><div><h2>Тренировки</h2><div class="sub">Конспекты тренировочных занятий</div></div>'+
'<button class="btn p" data-a="newdoc">'+ic("plus","i s")+'Новое занятие</button></div>'+
'<div class="tb"><div class="sr">'+ic("search")+'<input class="in" id="q" placeholder="Поиск по дате, задачам, темам, М+ или М−…" value="'+es(U.q)+'"></div>'+
'<select class="in" data-c="age"><option value="">Все возрасты</option>'+S.club.ages.map(function(a){return "<option"+(U.age==a?" selected":"")+">"+es(a)+"</option>"}).join("")+"</select>"+
'<select class="in" data-c="sort"><option value="date"'+(U.sort=="date"?" selected":"")+'>Сначала новые</option><option value="upd"'+(U.sort=="upd"?" selected":"")+'>По изменению</option><option value="age"'+(U.sort=="age"?" selected":"")+'>По возрасту</option></select></div>'+
'<div class="tb" style="margin-top:-4px">'+vrow()+'</div><div id="dg">'+grid()+"</div>"}

/* ---------- МИКРОЦИКЛЫ ---------- */
function vMicro(){var a=S.micro;a.forEach(m=>mcNorm(m));
return '<div class="vh rv"><div><div class="ab t"></div><h2>Микроциклы</h2><div class="sub">Цели, характер нагрузки, объём и задачи по дням</div></div><button class="btn p" data-a="micnew">'+ic("plus","i s")+"Новый микроцикл</button></div>"+
(a.length?'<div class="g cycle-list">'+a.map(function(m,i){
var sessions=Cycles.documents(m),lk=sessions.flat().length,
gm=Calendar.week(m).reduce((sum,day,i)=>{
  const games=day.filter(Calendar.isMatch);
  return sum+(games.length?games.filter(e=>e.eventStatus!=="cancel").length:Number(m.days[i].magnitude==="Игра"));
},0),
of=m.days.filter(function(d){return d.magnitude=="Выходной"}).length;
return '<article class="card pc rv" style="--d:'+Math.min(i*.05,.3)+'s"><div class="r1"><h3><a href="#miedit/'+m.id+'">'+es(m.name)+" · №"+m.weekNo+'</a></h3><span class="db">'+sd(m.from)+" – "+sd(m.to)+"</span></div>"+
'<div class="mt"><span>'+ic("users","i s")+es([m.age,Season.teamName(m.teamId)].filter(Boolean).join(" · "))+"</span><span>"+ic("board","i s")+lk+" "+pl(lk,"конспект","конспекта","конспектов")+"</span><span>"+ic("trophy","i s")+gm+" "+pl(gm,"игра","игры","игр")+"</span><span>"+ic("clock","i s")+of+" "+pl(of,"выходной","выходных","выходных")+"</span></div>"+
'<div class="cycle-strip">'+m.days.map(function(d,j){
const tone=d.magnitude==="Игра"?"match":d.magnitude==="Выходной"?"rest":sessions[j].length?"session":"";
return `<span class="${tone}">${es(d.wd)}<b>${es(d.md||"—")}</b></span>`;
}).join("")+"</div>"+
'<div style="font-size:12px;color:var(--mu)">'+es((m.goals[0]&&m.goals[0].t)||"Цели не заданы")+"</div>"+TopicUI.summary(m)+
'<div class="ca"><a class="btn sm" href="#miedit/'+m.id+'">'+ic("edit","i s")+'Редактировать</a><button class="btn sm" data-a="micprint" data-id="'+m.id+'">'+ic("print","i s")+'PDF</button><button class="ib" title="Копировать план на другие даты" data-a="micdup" data-id="'+m.id+'">'+ic("copy","i s")+'</button><button class="ib dg" data-a="micdel" data-id="'+m.id+'">'+ic("trash","i s")+"</button></div></article>"}).join("")+"</div>"
:'<div class="empty rv">'+ic("clock","i x")+'<b>Микроциклов пока нет</b><span>Выберите дату и темы нового микроцикла.</span></div>')}
function vMicroEdit(m){mcNorm(m);
return '<div class="dt"><a class="btn sm gh" href="#micro">'+ic("lf","i s")+'К микроциклам</a><b class="d" id="microTitle" style="font-size:15px">'+es(m.name)+" · №"+m.weekNo+'</b><span style="flex:1"></span><span class="sd" id="sv"><i></i>Сохранено</span>'+
'<button class="btn sm" data-a="mcfill" data-id="'+m.id+'">'+ic("dl","i s")+'Заполнить из конспектов</button><button class="btn sm p" data-a="micprint" data-id="'+m.id+'">'+ic("print","i s")+'PDF · A4</button><button class="btn sm dg" data-a="micdel" data-id="'+m.id+'">'+ic("trash","i s")+"</button></div>"+
'<div class="pn rv" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:12px">'+
'<div class="f" style="min-width:200px;flex:1"><label>Название</label><input class="in" data-b="mi|'+m.id+'|name" value="'+es(m.name)+'"></div>'+
'<div class="f" style="width:110px"><label>Возраст</label><select class="in" data-b="mi|'+m.id+'|age">'+Planning.ageOptions(m.age)+"</select></div>"+
'<div class="f" style="width:158px"><label>Дата начала</label><input class="in" type="date" min="1001-01-01" max="9998-12-31" data-b="mf|'+m.id+'" value="'+m.from+'"></div>'+
'<div class="f" style="width:100px"><label>Неделя №</label><input class="in" type="number" min="1" data-b="mi|'+m.id+'|weekNo" value="'+m.weekNo+'"></div>'+
`<button class="btn sm" data-a="micsetup" data-id="${m.id}">${ic("edit","i s")} Дней · ${m.days.length} · Настроить</button>
<button class="btn sm" data-a="mcshift" data-id="${m.id}" data-v="-${m.days.length}">${ic("lf","i s")} Сдвинуть назад</button>
<button class="btn sm" data-a="mcshift" data-id="${m.id}" data-v="${m.days.length}">Вперёд на ${m.days.length} дн. ${ic("chevron","i s")}</button></div>`+
TopicUI.panel('micro',m)+'<div class="mcw rv">'+sheet(m)+"</div>"}

/* ---------- МЕЗОЦИКЛЫ ---------- */
function vMeso(){var a=S.meso;
return '<div class="vh rv"><div><div class="ab a"></div><h2>Мезоциклы</h2><div class="sub">Цели, недельные задачи и нагрузка</div></div><button class="btn p" data-a="mesnew">'+ic("plus","i s")+"Новый мезоцикл</button></div>"+
(a.length?'<div class="g cycle-list">'+a.map(function(m,i){var lk=m.weeks.filter(function(w){return w.microId}).length;
return '<article class="card pc rv" style="--d:'+Math.min(i*.05,.3)+'s"><div class="r1"><h3><a href="#meedit/'+m.id+'">'+es(m.name)+'</a></h3><span class="db">'+sd(m.from)+" – "+sd(m.to)+"</span></div>"+
'<div class="mt"><span>'+ic("users","i s")+es([m.age,Season.teamName(m.teamId)].filter(Boolean).join(" · "))+"</span><span>"+ic("lib","i s")+m.weeks.length+" нед.</span><span>"+ic("clock","i s")+lk+" "+pl(lk,"микроцикл","микроцикла","микроциклов")+"</span></div>"+
'<p style="font-size:12px;color:var(--mu)">'+es((m.goals||"").slice(0,120))+"</p>"+
'<div class="ca"><a class="btn sm" href="#meedit/'+m.id+'">'+ic("edit","i s")+'Открыть</a><button class="btn sm" data-a="mesprint" data-id="'+m.id+'">'+ic("print","i s")+'PDF</button><button class="ib" title="Копировать план на другие даты" data-a="mesdup" data-id="'+m.id+'">'+ic("copy","i s")+'</button><button class="ib dg" data-a="mesdel" data-id="'+m.id+'">'+ic("trash","i s")+"</button></div></article>"}).join("")+"</div>"
:'<div class="empty rv">'+ic("lib","i x")+'<b>Мезоциклов нет</b><span>Соберите месяц из микроциклов и задайте цели блока.</span></div>')}
function vMesoEdit(m){
  const button=(a,title)=>`<button class="btn sm" data-a="${a}" data-id="${m.id}">${title}</button>`;
  return `<div class="dt"><a class="btn sm gh" href="#meso">${ic("lf","i s")}К мезоциклам</a>
    <b class="d">${es(m.name)}</b><span style="flex:1"></span><span class="sd" id="sv"><i></i>Сохранено</span>
    ${button("messetup","Настроить мезоцикл")}${button("mesprint","PDF · A4")}</div>
    <div class="pn cycle-summary"><strong>${es(Season.teamName(m.teamId))} ${es(m.age)} · ${sd(m.from)} – ${sd(m.to)} · ${m.weeks.length} нед.</strong>
    <div class="mg"><label>Цели блока<textarea class="in" rows="3" data-b="me|${m.id}|goals">${es(m.goals)}</textarea></label>
    <label>Примечания<textarea class="in" rows="3" data-b="me|${m.id}|notes">${es(m.notes)}</textarea></label></div></div>
    ${TopicUI.panel("meso",m)}
    <div class="week-head"><b>План по дням</b><button class="btn sm" data-a="mesSample" data-id="${m.id}">Заполнить свободные дни по образцу</button></div>
    <div class="cycle-weeks">${Meso.grid(m)}</div>`;
}

function vClub(){if(rt().id==="tactics")return Tactics.view();
if(rt().id==="depth")return Depth.view();
var f=S.players.filter(function(p){return!p.gk}),g=S.players.filter(function(p){return p.gk}),n=Object.keys(U.sel).length;
function tb(a,t,ig){return '<div class="pn rv"><h4>'+t+" · "+a.length+'</h4><table class="pt"><thead><tr><th style="width:32px"></th><th>Игрок</th><th style="width:88px">Год</th><th style="width:110px">Амплуа</th><th style="width:50px"></th></tr></thead><tbody>'+
a.map(function(p){return '<tr><td><input type="checkbox" class="ck" data-c="sel" data-id="'+p.id+'"'+(U.sel[p.id]?" checked":"")+'></td><td><input class="in" data-b="p|'+p.id+'|name" value="'+es(p.name)+'"></td><td><input class="in" data-b="p|'+p.id+'|year" value="'+es(p.year||"")+'" placeholder="2014"></td><td><button class="chip'+(p.gk?" on":"")+'" data-a="gk" data-id="'+p.id+'">'+(p.gk?"Вратарь":"Полевой")+'</button></td><td><button class="ib dg" data-a="pdel" data-id="'+p.id+'">'+ic("trash","i s")+"</button></td></tr>"}).join("")+
'</tbody></table><button class="btn sm" style="margin-top:10px" data-a="padd" data-gk="'+(ig?1:0)+'">'+ic("plus","i s")+"Добавить</button></div>"}
return Tactics.tabs(false)+'<div class="vh rv"><div><div class="ab t"></div><h2>Состав клуба</h2><div class="sub">Общий список — переносится в бланк при создании занятия</div></div><button class="btn p" data-a="padd">'+ic("plus","i s")+"Игрок</button></div>"+
(n?'<div class="bb" style="margin-top:14px"><b>'+n+'</b> выбрано<button class="btn sm p" data-a="to-board">На доску</button><button class="btn sm dg" data-a="bdel">'+ic("trash","i s")+'Удалить</button><button class="btn sm gh" data-a="bclr">Снять</button></div>':"")+
'<div class="g g2" style="margin-top:15px">'+tb(f,"Полевые",0)+tb(g,"Вратари",1)+"</div>"}

/* ---------- БИБЛИОТЕКА ---------- */
function libraryFilters(){
  if(!S.ex.length)return "";
  const map=Themes.index(S.club.themes),branches=new Map();
  for(const e of S.ex)for(const t of Themes.selected(e,map)){
    for(const node of Themes.path(t,map)){
      if(!branches.has(node.id))branches.set(node.id,
        [Themes.kinds[node.kind],...Themes.path(node,map).map(n=>n.name)].join(" › "));
    }
  }
  return '<div class="lib-filters"><input type="search" class="in" data-library-filter="q" placeholder="Поиск по названию, описанию или теме" aria-label="Поиск упражнений">'+
    '<select class="in" data-library-filter="theme" aria-label="Фильтр по теме"><option value="">Все темы</option>'+
    [...branches].sort((a,b)=>a[1].localeCompare(b[1],"ru")).map(([id,path])=>'<option value="'+id+'">'+es(path)+'</option>').join("")+
    '</select></div><p class="topic-muted lib-empty" hidden>Упражнений не найдено</p>';
}
function filterLibrary(input){
  const filters=input.closest(".lib-filters"),query=Themes.fold(filters.querySelector("input").value);
  const theme=filters.querySelector("select").value;
  const map=Themes.index(S.club.themes),items=new Map(S.ex.map(e=>[e.id,e]));
  const scope=filters.parentElement;
  let found=false;
  for(const el of scope.querySelectorAll("[data-ex]")){
    const e=items.get(el.dataset.ex),topics=Themes.selected(e,map);
    const matches=!theme || topics.some(t=>Themes.path(t,map).some(n=>n.id===theme));
    const text=[e.name,e.title,e.desc,...topics.map(t=>Themes.searchText(t,map))].join(" ");
    el.hidden=!(matches && Themes.fold(text).includes(query));
    if(!el.hidden)found=true;
  }
  scope.querySelector(".lib-empty").hidden=found;
}
function libraryTags(e,map){
  if(!e.themeIds.length)return "";
  const tags=Themes.selected(e,map).map(t=>Themes.caption(t,map));
  return '<span class="lib-tags">'+tags.slice(0,3).map(text=>'<span class="tg">'+es(text)+'</span>').join("")+
    (tags.length>3?'<span class="tg">+'+(tags.length-3)+'</span>':'')+'</span>';
}

function vLib(){const map=Themes.index(S.club.themes);return '<div class="vh rv"><div><div class="ab a"></div><h2>Библиотека упражнений</h2><div class="sub">Готовые карточки: схема, описание, параметры, М.У.</div></div>'+
'<div style="display:flex;gap:7px;flex-wrap:wrap"><button class="btn" data-a="explib">'+ic("dl","i s")+'Экспорт</button><button class="btn" data-a="imp">'+ic("ul","i s")+'Импорт</button><button class="btn p" data-a="lnew">'+ic("plus","i s")+"Упражнение</button></div></div>"+
libraryFilters()+'<div class="g g3" style="margin-top:15px">'+(S.ex.map(function(e,i){
return '<article data-ex="'+e.id+'" class="card pc rv" style="--d:'+Math.min(i*.04,.3)+'s"><h3>'+es(e.name||e.title)+'</h3>'+
'<div class="th" data-a="ldraw" data-id="'+e.id+'" style="cursor:pointer;aspect-ratio:680/520" title="Открыть схему">'+svgOf(e.dr)+'</div>'+
'<div class="mt"><span>'+ic("clock","i s")+es(e.p.total||"—")+"</span><span>"+ic("pen","i s")+e.dr.shapes.length+" объектов</span></div>"+
'<p style="font-size:12px;color:var(--mu)">'+es(e.desc.slice(0,110))+"</p>"+
libraryTags(e,map)+'<div class="ca"><button class="btn sm" data-a="ledit" data-id="'+e.id+'">'+ic("edit","i s")+'Открыть</button><button class="btn sm" data-a="ldraw" data-id="'+e.id+'">'+ic("pen","i s")+'Схема</button><button class="ib dg" data-a="ldel" data-id="'+e.id+'">'+ic("trash","i s")+"</button></div></article>"}).join("")||
'<div class="empty">'+ic("lib","i x")+"<b>Библиотека пуста</b><span>Сохраните карточку из занятия или создайте новую.</span></div>")+"</div>"}

/* ---------- НАСТРОЙКИ ---------- */
function vSet(){var c=S.club;
function ls(k,l){return '<div class="f"><label>'+l+'</label><input class="in" data-b="club|'+k+'" value="'+es(c[k].join(", "))+'"></div>'}
return '<div class="vh rv"><div><div class="ab s"></div><h2>Настройки клуба</h2><div class="sub">Справочники бланка, данные, импорт и экспорт</div></div></div>'+
'<section class="release" aria-label="Этап разработки">'+
'<strong>'+es(RELEASE.title)+'</strong><span>Готово · '+es(RELEASE.completed)+'</span>'+
'<span>Далее · <b>'+RELEASE.next+'</b> · '+es(RELEASE.upcoming)+'</span></section>'+
'<div class="g g2" style="margin-top:15px">'+
'<div class="card pc rv" style="gap:12px"><h4 class="d" style="font-size:13px;color:var(--li)">Клуб</h4>'+
'<div class="f"><label>Название в шапке бланка</label><input class="in" data-b="club|name" value="'+es(c.name)+'"></div>'+
ls("ages","Возрасты")+ls("places","Места")+ls("loads","Нагрузка")+ls("regimes","Режим")+ls("periods","Период цикла")+'<button class="btn" data-a="topics" data-list="catalog">'+ic("mark","i s")+' Справочник тем</button></div>'+
'<div class="card pc rv" style="--d:.05s;gap:12px"><h4 class="d" style="font-size:13px;color:var(--li)">Данные</h4>'+
'<p style="font-size:12.5px;color:var(--mu)">Всё хранится в этом браузере. Резервная копия переносит занятия, циклы, состав и библиотеку на другой компьютер.</p>'+
'<div class="ca"><button class="btn p" data-a="expall">'+ic("dl","i s")+'Скачать копию</button><button class="btn" data-a="imp">'+ic("ul","i s")+'Импорт JSON</button><button class="btn" data-a="backups">Автокопии</button><button class="btn" data-a="expdocs">'+ic("dl","i s")+'Занятия</button><button class="btn" data-a="explib">'+ic("dl","i s")+'Библиотека</button></div>'+
'<div style="border-top:1px dashed var(--ln);padding-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn dg" data-a="reset">'+ic("alert","i s")+'Сбросить к демо</button><button class="btn" data-a="theme">'+ic("sun","i s")+"Тема</button></div></div>"+(typeof GitBackup!=="undefined"?GitBackup.panel():"")+
(typeof CB_CLOUD!=="undefined"?CB_CLOUD.panel():"")+
'<div class="card pc rv" style="--d:.1s;gap:10px"><h4 class="d" style="font-size:13px;color:var(--li)">Инвентарь редактора</h4>'+
'<div style="display:flex;flex-wrap:wrap;gap:10px">'+IK.map(function(k){
return '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;width:74px"><div style="width:50px;height:50px;background:#fff;border-radius:10px;display:grid;place-items:center;border:1px solid var(--ln)">'+prev(k,k=="cone"?OR:k=="ladder"?YL:k=="barrier"?RD:GY,BL)+'</div><span style="font-size:10px;color:var(--mu);text-align:center">'+INV[k].n+"</span></div>"}).join("")+"</div>"+
'<p style="font-size:12px;color:var(--mu)">Каждый объект: размер 0,3–4×, поворот 0–360°, свой цвет. У футболиста отдельно цвет футболки и номер. Линии и фигуры тоже вращаются и масштабируются.</p></div></div>'}

/* ---------- РОУТЕР-РЕНДЕР ---------- */
function render(keep){var y=scrollY,r=rt(),v=$("#app"),d,m,pw=document.querySelector(".mcw");
if(pw)U.sl=pw.scrollLeft;
var oldGrid=keep && v.querySelector(".season-scroll"),gridX=oldGrid?.scrollLeft,gridY=oldGrid?.scrollTop;
Layout.select(r);
if(r.p==="home")v.innerHTML=Home.view();
else if(r.p==="archive")v.innerHTML=Archive.view();
else if(r.p==="planned")v.innerHTML=Planned.view(r.id);
else if(r.p=="docs")v.innerHTML=vDocs();
else if(r.p=="calendar")v.innerHTML=Calendar.view();
else if(r.p=="matches")v.innerHTML=Matches.view(r.id);
else if(r.p=="club")v.innerHTML=vClub();
else if(r.p=="lib")v.innerHTML=vLib();
else if(r.p=="set")v.innerHTML=vSet();
else if(r.p=="annual")v.innerHTML=r.id?Season.view(r.id):Planning.annual();
else if(r.p=="micro")v.innerHTML=vMicro();
else if(r.p=="meso")v.innerHTML=vMeso();
else if(r.p=="miedit"){m=S.micro.filter(function(x){return x.id==r.id})[0];if(!m){location.hash="#micro";return}v.innerHTML=vMicroEdit(m)}
else if(r.p=="meedit"){m=S.meso.filter(function(x){return x.id==r.id})[0];if(!m){location.hash="#meso";return}v.innerHTML=vMesoEdit(m)}
else if(r.p=="doc"){d=doc();if(!d){location.hash="#docs";return}
Home.remember(d);
const oldSheet=keep && v.querySelector(".pw");
const view=oldSheet && {left:oldSheet.scrollLeft,scale:Number(oldSheet.querySelector(".fp").style.zoom)};
v.innerHTML='<div class="dt"><a class="btn sm gh" href="#docs">'+ic("lf","i s")+'К занятиям</a><b class="d" style="font-size:15px">'+es(d.age)+" · "+sd(d.date)+'</b><span class="tg" style="color:var(--sk)">'+es(d.md)+'</span><span class="tg" style="color:var(--am)">'+es(d.load)+'</span><span class="tg">'+es(d.period)+'</span><span style="flex:1"></span><button id="sheetZoom" hidden class="btn sm" title="Сбросить масштаб конспекта"></button><span class="sd" id="sv"><i></i>Сохранено</span>'+
'<button class="btn sm" data-a="cadd">'+ic("plus","i s")+'Карточка</button><button class="btn sm p" data-a="pdf" data-id="'+d.id+'">'+ic("print","i s")+'PDF · A4</button><button class="btn sm" data-a="dexp" data-id="'+d.id+'">'+ic("dl","i s")+'JSON</button><button class="btn sm dg" data-a="ddel" data-id="'+d.id+'">'+ic("trash","i s")+"</button></div>"+
Sessions.banner(d)+TopicUI.panel('docs',d)+'<div class="pw rv">'+form(d)+"</div>";
bindSheetZoom(v.querySelector(".pw"),view)}
else{location.hash="#home";return}
if(oldGrid && v.querySelector(".season-scroll"))v.querySelector(".season-scroll").scrollTo(gridX,gridY);
fst();scrollTo(0,keep?y:0);
var n=document.querySelector(".mcw");if(n&&U.sl)n.scrollLeft=U.sl}
addEventListener("hashchange",function(){if(S)render()});

/* ---------- СОЗДАНИЕ ЗАНЯТИЯ ---------- */
function mkDoc(date,age,md,load,tasks,place,time){var c=S.club,
n={id:uid(),type:"training",eventStatus:"plan",subject:"Поле",themeIds:[],prepTasks:{},taskFormat:1,date:date,age:age,stage:"Тренировочный",time:time||"15:30 – 17:00",place:place||c.places[0],club:c.name,
coaches:"Безумов Е.С.\nМусагалиев Д.Р.\nКуфин Д.В.",load:load||"Высокая",regime:defaultRegimes[0],vol:"",md:md||"MD",
gk:String(S.players.filter(function(x){return x.gk}).length),field:String(S.players.filter(function(x){return!x.gk}).length),period:c.periods[0],
tasks:[],
roster:S.players.map(function(x){return{pid:x.id,name:x.name,gk:x.gk,was:true,not:false,grp:false,reh:false,inj:false,ill:false,ivn:"",subj:"",t1:false,t2:false}}),
cards:[nc("П.Ч."),nc("О.Ч.1."),nc("О.Ч.2. – Основное упражнение"),nc("О.Ч.3.")],pre:"",post:"",
an:{struct:"",coop:"",disc:"",match:"",means:"",coach:"",real:"",int:"",benefit:"",out:""},upd:Date.now()};
for(const line of tasks || []){
  const key=Object.keys(Themes.kinds).find(k=>line.startsWith(Themes.kinds[k]+" · "));
  if(key)n.prepTasks[key]=[n.prepTasks[key],line.slice(Themes.kinds[key].length+3)].filter(Boolean).join("; ");
  else if(line)n.tasks.push(line);
}
n.cards.forEach(function(x){addGoals(x.dr)});
return n}
function newDoc(){var c=S.club;U.draft={topicList:"docs",stage:"Тренировочный",themeIds:[],prepTasks:{}};
modal('<form id="newSession"><h3>Новое занятие</h3><p class="ms">Состав ('+S.players.length+' чел.) переносится в бланк автоматически</p><div class="mg">'+
'<div class="f"><label>Дата</label><input class="in" type="date" id="nd" required value="'+td()+'"></div>'+
'<div class="f"><label>Возраст</label><select class="in" id="na">'+c.ages.map(function(a){return "<option"+(a=="U12"?" selected":"")+">"+es(a)+"</option>"}).join("")+"</select></div>"+
'<div class="f"><label>Место</label><select class="in" id="np">'+c.places.map(function(a){return "<option>"+es(a)+"</option>"}).join("")+"</select></div>"+
'<div class="f"><label>Время</label><input class="in" id="nt" value="15:30 – 17:00"></div>'+
'<div class="f"><label>День по МЦ</label><input class="in" id="nm" value="MD-5"></div>'+
'<div class="f"><label>Нагрузка</label><select class="in" id="nl">'+c.loads.map(function(a){return "<option"+(a=="Высокая"?" selected":"")+">"+es(a)+"</option>"}).join("")+"</select></div></div>"+
Planning.teamField()+'<label class="f">Вид занятия<select class="in" id="ns">'+Calendar.subjects.training.map(v=>'<option>'+es(v)+'</option>').join("")+'</select></label><div class="day-plan"></div>'+
'<div class="f"><label for="draftStage">Этап подготовки</label><select class="in" id="draftStage"><option>Тренировочный</option><option>Начальная подготовка</option><option>Совершенствование спортивного мастерства</option><option>Высшее спортивное мастерство</option></select></div>'+
'<div id="draftThemes">'+TopicUI.panel("draft",U.draft)+'</div><div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button><button class="btn p" type="submit" data-a="dcreate">'+ic("check","i s")+"Создать бланк</button></div></form>");
const form=$("#newSession");
if(rt().p==="home")Home.prefill(form);
const applyPlan=Sessions.bind(form),source=S;
form.onsubmit=async ev=>{
  ev.preventDefault();
  if(form.inert || source!==S)return;
  const d=mkDoc($("#nd").value,$("#na").value,$("#nm").value,$("#nl").value,[],$("#np").value,$("#nt").value);
  d.teamId=form.elements.teamId?.value || "";
  d.subject=$("#ns").value;
  applyPlan(d);
  d.stage=U.draft.stage;
  if(U.draft.taskOrder)d.taskOrder=U.draft.taskOrder;
  d.themeIds=U.draft.themeIds;
  d.prepTasks=U.draft.prepTasks;
  if(!await Calendar.commit({...S,docs:[d,...S.docs]},form))return;
  mclose();location.hash="#doc/"+d.id;toast("Бланк создан");
};
}

/* ---------- МОДАЛКИ БИБЛИОТЕКИ И СОСТАВА ---------- */
function pick(cid){U.pick=cid;const map=Themes.index(S.club.themes);
modal('<h3>Вставить из библиотеки</h3><p class="ms">Содержимое и теги карточки заменятся. Порядок задач будет как в ТЗ.</p>'+libraryFilters()+'<div class="pl">'+
(S.ex.map(function(e){return '<button class="pi" data-ex="'+e.id+'" data-a="pkuse" data-id="'+e.id+'"><span class="th">'+svgOf(e.dr)+'</span><span style="flex:1;min-width:0"><b>'+es(e.name||e.title)+"</b><small>"+es(e.p.total||"—")+" · "+e.dr.shapes.length+" объектов</small>"+libraryTags(e,map)+"</span>"+ic("plus","i s")+"</button>"}).join("")||'<div class="empty" style="padding:20px">Библиотека пуста</div>')+
'</div><div class="ma"><button class="btn gh" data-a="mclose">Закрыть</button></div>')}
function ledit(id){var e=S.ex.filter(function(x){return x.id==id})[0];if(!e)return;U.lib=id;
modal("<h3>"+es(e.name||"Упражнение")+'</h3><p class="ms">Карточка библиотеки — вставляется в любое занятие</p><div id="libraryTopics">'+TopicUI.panel("ex",e)+'</div><div class="mg"><div>'+
'<div class="th" data-a="ldraw" data-id="'+e.id+'" style="cursor:pointer;aspect-ratio:680/1050;max-height:330px">'+svgOf(e.dr)+'</div>'+
'<button class="btn sm p" style="width:100%;justify-content:center;margin-top:8px" data-a="ldraw" data-id="'+e.id+'">'+ic("pen","i s")+'Рисовать схему</button></div>'+
'<div style="display:flex;flex-direction:column;gap:10px">'+
'<div class="f"><label>Название</label><input class="in" data-b="e|'+e.id+'|name" value="'+es(e.name||"")+'"></div>'+
'<div class="f"><label>Заголовок карточки</label><input class="in" data-b="e|'+e.id+'|title" value="'+es(e.title)+'"></div>'+
'<div class="f"><label>Описание</label><textarea class="in" rows="4" data-b="e|'+e.id+'|desc">'+es(e.desc)+"</textarea></div>"+
'<div class="f"><label>М.У.</label><textarea class="in" rows="4" data-b="e|'+e.id+'|mu">'+es(e.mu)+"</textarea></div></div></div>"+
'<div class="mg3" style="margin-top:12px">'+PAR.map(function(p){return '<div class="f"><label>'+p[1]+'</label><input class="in" data-b="e|'+e.id+"|p."+p[0]+'" value="'+es(e.p[p[0]])+'"></div>'}).join("")+"</div>"+
'<div class="ma"><button class="btn dg" data-a="ldel" data-id="'+e.id+'">'+ic("trash","i s")+'Удалить</button><button class="btn p" data-a="mclose">Готово</button></div>',1)}
function rowAdd(){var d=doc();if(!d)return;var hv={};d.roster.forEach(function(r){hv[r.pid]=1});
var av=S.players.filter(function(p){return!hv[p.id]});
modal('<h3>Добавить в состав занятия</h3><p class="ms">Из списка клуба или новый игрок разово</p><div class="pl">'+
(av.map(function(p){return '<button class="pi" data-a="rowuse" data-id="'+p.id+'"><span style="flex:1"><b>'+es(p.name)+"</b><small>"+(p.gk?"Вратарь":"Полевой")+"</small></span>"+ic("plus","i s")+"</button>"}).join("")||'<div class="empty" style="padding:18px">Все игроки клуба уже в составе</div>')+
'</div><div class="f" style="margin-top:12px"><label>Новый игрок</label><input class="in" id="rn" placeholder="Фамилия Имя"></div>'+
'<div class="ma"><button class="btn" data-a="mclose">Отмена</button><button class="btn p" data-a="rownew">Добавить</button></div>')}