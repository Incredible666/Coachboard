/* ============================================================
   Роутер, все экраны, список/архив, модальные окна создания.
   Зависит от: core.js, draw.js, data.js, forms.js
   ============================================================ */
"use strict";

/* ---------- РОУТЕР ---------- */
function rt(){var h=location.hash.replace(/^#\/?/,"").split("/");return{p:h[0]||"docs",id:h[1]}}
function doc(){var r=rt();return S.docs.filter(function(x){return x.id==r.id})[0]}
function inPeriod(ds){var t=ym(ds);return(!U.year||t.y==U.year)&&(U.month==null||t.m==U.month)}

/* ---------- АРХИВ ПО ГОДАМ И МЕСЯЦАМ ----------
   Работает с любой коллекцией: берёт d.date или d.from. */
function arch(items){var ys={},list=items||S.docs;
list.forEach(function(d){var t=ym(dv(d));if(t.y)ys[t.y]=(ys[t.y]||0)+1});
var years=Object.keys(ys).map(Number).sort(function(a,b){return b-a});
if(U.year&&years.indexOf(U.year)<0)years.push(U.year);
var counts=new Array(12).fill(0);
list.forEach(function(d){var t=ym(dv(d));if(!U.year||t.y==U.year)counts[t.m]++});
return '<div class="pn rv" style="margin-bottom:14px"><h4>Архив по месяцам и годам</h4>'+
'<div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px"><button class="chip'+(!U.year?" on":"")+'" data-a="ay" data-y="">Все годы</button>'+
years.map(function(y){return '<button class="chip'+(U.year==y?" on":"")+'" data-a="ay" data-y="'+y+'">'+y+' <b style="opacity:.7">'+ys[y]+"</b></button>"}).join("")+"</div>"+
'<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:7px">'+
MON.map(function(m,i){var n=counts[i];
return '<button class="chip'+(U.month==i?" on":"")+'" data-a="am" data-m="'+i+'" style="justify-content:space-between;'+(n?"":"opacity:.42")+'"><span>'+m+"</span><b>"+n+"</b></button>"}).join("")+"</div>"+
((U.year||U.month!=null)?'<div style="margin-top:10px"><button class="btn sm gh" data-a="aclear">'+ic("x","i s")+"Сбросить период</button></div>":"")+"</div>"}

/* ---------- ПЕРЕКЛЮЧАТЕЛЬ РАЗДЕЛОВ ---------- */
function sect(active){var it=[["docs","board","Тренировки","Конспекты занятий по дням",S.docs.length],
["micro","clock","Микроциклы","Цели, MD-дни и занятия",S.micro.length],
["meso","lib","Мезоциклы","Блок микроциклов · цели и нагрузки",S.meso.length],
["annual","calendar","Годовые планы","Год, возраст, цели и темы",S.annual.length]];
return '<div class="g section-links" style="margin:16px 0">'+it.map(function(s,i){var on=active==s[0];
return '<a class="card pc rv" href="#'+s[0]+'" style="--d:'+(i*.05)+"s;"+(on?"border-color:var(--li);box-shadow:var(--gl)":"")+'">'+
'<div style="display:flex;align-items:center;gap:11px"><span style="width:40px;height:40px;border-radius:12px;background:'+(on?"var(--gp)":"var(--s3)")+";display:grid;place-items:center;color:"+(on?"#08150f":"var(--li)")+';flex:none">'+ic(s[1],"i l")+"</span>"+
'<span style="flex:1"><b class="d" style="font-size:16px;display:block">'+s[2]+'</b><span style="font-size:12px;color:var(--mu)">'+s[3]+"</span></span></div>"+
'<div class="mt"><span>'+ic("board","i s")+s[4]+" "+pl(s[4],"запись","записи","записей")+"</span></div></a>"}).join("")+"</div>"}

/* ---------- СПИСОК ЗАНЯТИЙ ---------- */
function grid(){var q=Themes.fold(U.q),map=Themes.index(S.club.themes),
a=S.docs.filter(function(d){return(!q||Themes.fold([d.date,d.age,d.place,d.eventTitle,d.subject,...Themes.taskLines(d),...Themes.selected(d,map).map(t=>Themes.searchText(t,map))].join(" ")).includes(q))&&(!U.age||d.age==U.age)&&inPeriod(d.date)});
a.sort(function(x,y){return U.sort=="date"?(y.date||"").localeCompare(x.date||""):U.sort=="upd"?y.upd-x.upd:x.age.localeCompare(y.age)});
if(!a.length)return '<div class="empty rv">'+ic("board","i x")+'<b>В этом периоде занятий нет</b><span>Выберите другой месяц или создайте занятие.</span><button class="btn p" data-a="newdoc">'+ic("plus","i s")+"Новое занятие</button></div>";
return '<div class="g g3">'+a.map(function(d,i){var pr=d.roster.filter(function(r){return r.was}).length;
return '<article class="card pc rv" style="--d:'+Math.min(i*.05,.4)+'s"><div class="r1"><h3><a href="#doc/'+d.id+'">'+es(d.age)+" · "+es(d.place)+'</a></h3><span class="db">'+sd(d.date)+'</span></div>'+
'<div class="th" style="aspect-ratio:680/420">'+(d.cards[0]?svgOf(d.cards[0].dr):"")+"</div>"+
'<div class="mt"><span>'+ic("clock","i s")+es(d.time)+"</span><span>"+ic("users","i s")+pr+"/"+d.roster.length+"</span><span>"+ic("lib","i s")+d.cards.length+" карт.</span></div>"+
(d.eventStatus?'<div class="sc"><span class="tg">'+es(d.eventTitle || d.subject || "Тренировка")+" · "+Calendar.statuses[d.eventStatus]+'</span></div>':"")+
'<div class="sc">'+Themes.taskLines(d).slice(0,3).map(function(t,j){return '<span class="tg">'+(j+1)+". "+es(t.slice(0,28))+(t.length>28?"…":"")+"</span>"}).join("")+"</div>"+
'<div class="ca"><a class="btn sm" href="#doc/'+d.id+'">'+ic("edit","i s")+'Открыть</a><button class="btn sm" data-a="pdf" data-id="'+d.id+'">'+ic("print","i s")+'PDF</button><button class="ib" data-a="ddup" data-id="'+d.id+'" title="Дублировать">'+ic("copy","i s")+'</button><button class="ib dg" data-a="ddel" data-id="'+d.id+'" title="Удалить">'+ic("trash","i s")+"</button></div></article>"}).join("")+"</div>"}
function vrow(){return '<span class="gl">'+ic("mark","i s")+" Виды</span>"+
S.views.map(function(v){return '<span class="chip'+(U.view==v.id?" on":"")+'"><button data-a="vapply" data-id="'+v.id+'">'+es(v.name)+'</button><button class="vx" data-a="vdel" data-id="'+v.id+'">'+ic("x","i s")+"</button></span>"}).join("")+
'<button class="chip" data-a="vsave">'+ic("plus","i s")+"Сохранить вид</button>"}
function vDocs(){return '<section class="hero rv"><svg class="pm" viewBox="0 0 1050 680" fill="none" stroke="currentColor" stroke-width="3"><rect x="28" y="28" width="994" height="624"/><path d="M525 28v624"/><circle cx="525" cy="340" r="73"/><rect x="28" y="179" width="132" height="322"/><rect x="890" y="179" width="132" height="322"/></svg>'+
'<h1>Планирование<br><em>тренировочного процесса</em></h1><p>Тренировки, микроциклы и мезоциклы в одном месте. Материалы разложены по годам и месяцам: выберите период — и увидите только занятия этого месяца. Схемы рисуются стилусом, пальцем или мышью и печатаются на A4.</p>'+
'<div class="ca" style="margin-top:18px"><button class="btn p" data-a="newdoc">'+ic("plus","i s")+'Новое занятие</button><button class="btn" data-a="micnew">'+ic("plus","i s")+'Микроцикл</button><button class="btn" data-a="mesnew">'+ic("plus","i s")+'Мезоцикл</button><a class="btn" href="#annual">'+ic("calendar","i s")+'Годовой план</a></div></section>'+
sect("docs")+arch(S.docs)+
'<div class="tb"><div class="sr">'+ic("search")+'<input class="in" id="q" placeholder="Поиск по дате, задачам, темам, М+ или М−…" value="'+es(U.q)+'"></div>'+
'<select class="in" data-c="age"><option value="">Все возрасты</option>'+S.club.ages.map(function(a){return "<option"+(U.age==a?" selected":"")+">"+es(a)+"</option>"}).join("")+"</select>"+
'<select class="in" data-c="sort"><option value="date"'+(U.sort=="date"?" selected":"")+'>Сначала новые</option><option value="upd"'+(U.sort=="upd"?" selected":"")+'>По изменению</option><option value="age"'+(U.sort=="age"?" selected":"")+'>По возрасту</option></select></div>'+
'<div class="tb" style="margin-top:-4px">'+vrow()+'</div><div id="dg">'+grid()+"</div>"}

/* ---------- МИКРОЦИКЛЫ ---------- */
function vMicro(){var a=S.micro.filter(function(m){mcNorm(m);return(!U.year||ym(m.from).y==U.year)&&(U.month==null||ym(m.from).m==U.month)});
return '<div class="vh rv"><div><div class="ab t"></div><h2>Микроциклы</h2><div class="sub">Цели, характер нагрузки, объём и задачи по дням</div></div><button class="btn p" data-a="micnew">'+ic("plus","i s")+"Новый микроцикл</button></div>"+
sect("micro")+arch(S.micro)+
(a.length?'<div class="g g2">'+a.map(function(m,i){
var sessions=Cycles.documents(m),lk=sessions.flat().length,
gm=Calendar.week(m).reduce((sum,day,i)=>{
  const games=day.filter(Calendar.isMatch);
  return sum+(games.length?games.filter(e=>e.eventStatus!=="cancel").length:Number(m.days[i].magnitude==="Игра"));
},0),
of=m.days.filter(function(d){return d.magnitude=="Выходной"}).length;
return '<article class="card pc rv" style="--d:'+Math.min(i*.05,.3)+'s"><div class="r1"><h3><a href="#miedit/'+m.id+'">'+es(m.name)+" · №"+m.weekNo+'</a></h3><span class="db">'+sd(m.from)+" – "+sd(m.to)+"</span></div>"+
'<div class="mt"><span>'+ic("users","i s")+es(m.age)+"</span><span>"+ic("board","i s")+lk+" конспектов</span><span>"+ic("alert","i s")+gm+" игр</span><span>"+ic("clock","i s")+of+" выходных</span></div>"+
'<div class="sc">'+m.days.map(function(d,j){
return '<span class="tg" style="'+(d.magnitude=="Игра"?"color:var(--re);border-color:color-mix(in srgb,var(--re) 45%,transparent)":d.magnitude=="Выходной"?"color:var(--te);border-color:color-mix(in srgb,var(--te) 45%,transparent)":sessions[j].length?"color:var(--li);border-color:var(--li)":"")+'">'+d.wd+" "+es(d.md)+"</span>"}).join("")+"</div>"+
'<div style="font-size:12px;color:var(--mu)">'+es((m.goals[0]&&m.goals[0].t)||"Цели не заданы")+"</div>"+TopicUI.summary(m)+
'<div class="ca"><a class="btn sm" href="#miedit/'+m.id+'">'+ic("edit","i s")+'Редактировать</a><button class="btn sm" data-a="micprint" data-id="'+m.id+'">'+ic("print","i s")+'PDF</button><button class="ib" title="Копировать план на другие даты" data-a="micdup" data-id="'+m.id+'">'+ic("copy","i s")+'</button><button class="ib dg" data-a="micdel" data-id="'+m.id+'">'+ic("trash","i s")+"</button></div></article>"}).join("")+"</div>"
:'<div class="empty rv">'+ic("clock","i x")+'<b>В этом периоде микроциклов нет</b><span>Выберите дату и темы нового микроцикла.</span><button class="btn p" data-a="micnew">'+ic("plus","i s")+"Новый микроцикл</button></div>")}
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
function vMeso(){var a=S.meso.filter(function(m){return(!U.year||ym(m.from).y==U.year)&&(U.month==null||ym(m.from).m==U.month)});
return '<div class="vh rv"><div><div class="ab a"></div><h2>Мезоциклы</h2><div class="sub">Блок микроциклов: цели, нагрузки, привязка микроциклов</div></div><button class="btn p" data-a="mesnew">'+ic("plus","i s")+"Новый мезоцикл</button></div>"+
sect("meso")+arch(S.meso)+
(a.length?'<div class="g g2">'+a.map(function(m,i){var lk=m.weeks.filter(function(w){return w.microId}).length;
return '<article class="card pc rv" style="--d:'+Math.min(i*.05,.3)+'s"><div class="r1"><h3><a href="#meedit/'+m.id+'">'+es(m.name)+'</a></h3><span class="db">'+sd(m.from)+" – "+sd(m.to)+"</span></div>"+
'<div class="mt"><span>'+ic("users","i s")+es(m.age)+"</span><span>"+ic("lib","i s")+m.weeks.length+" нед.</span><span>"+ic("clock","i s")+lk+" микроциклов</span></div>"+
'<p style="font-size:12px;color:var(--mu)">'+es((m.goals||"").slice(0,120))+"</p>"+
'<div class="ca"><a class="btn sm" href="#meedit/'+m.id+'">'+ic("edit","i s")+'Открыть</a><button class="btn sm" data-a="mesprint" data-id="'+m.id+'">'+ic("print","i s")+'PDF</button><button class="ib" title="Копировать план на другие даты" data-a="mesdup" data-id="'+m.id+'">'+ic("copy","i s")+'</button><button class="ib dg" data-a="mesdel" data-id="'+m.id+'">'+ic("trash","i s")+"</button></div></article>"}).join("")+"</div>"
:'<div class="empty rv">'+ic("lib","i x")+'<b>Мезоциклов нет</b><span>Соберите месяц из микроциклов и задайте цели блока.</span><button class="btn p" data-a="mesnew">'+ic("plus","i s")+"Новый мезоцикл</button></div>")}
function vMesoEdit(m){
  const button=(a,title)=>`<button class="btn sm" data-a="${a}" data-id="${m.id}">${title}</button>`;
  return `<div class="dt"><a class="btn sm gh" href="#meso">${ic("lf","i s")}К мезоциклам</a>
    <b class="d">${es(m.name)}</b><span style="flex:1"></span><span class="sd" id="sv"><i></i>Сохранено</span>
    ${button("messetup","Настроить мезоцикл")}${button("mesprint","PDF · A4")}</div>
    <div class="pn cycle-summary"><strong>${es(m.age)} · ${sd(m.from)} – ${sd(m.to)} · ${m.weeks.length} нед.</strong>
    <div class="mg"><label>Цели блока<textarea class="in" rows="3" data-b="me|${m.id}|goals">${es(m.goals)}</textarea></label>
    <label>Примечания<textarea class="in" rows="3" data-b="me|${m.id}|notes">${es(m.notes)}</textarea></label></div></div>
    ${TopicUI.panel("meso",m)}
    <div class="cycle-weeks">${m.weeks.map((w,i)=>{
      const b="me|"+m.id+"|w|"+i+"|",start=microDate(m.from,i*7),finish=microDate(start,6);
      const current=S.micro.find(o=>o.id===w.microId);
      const fits=o=>o.from<=finish && o.to>=start && (o.age===m.age || m.age==="Все возрасты");
      const sorted=S.micro.slice().sort((a,b)=>Number(fits(b))-Number(fits(a)));
      return `<article class="pn"><strong>${start<=m.to?sd(start)+" – "+sd(finish>m.to?m.to:finish):"За пределами блока"}</strong>
        <div class="cycle-row">
        <label>Неделя<input class="in" data-b="${b}name" value="${es(w.name)}"></label>
        <label>Фокус<textarea class="in" data-b="${b}focus" rows="2" placeholder="Задачи недели">${es(w.focus)}</textarea></label>
        <label>Нагрузка<select class="in" data-b="${b}load">${S.club.loads.map(l=>`<option ${w.load===l?"selected":""}>${es(l)}</option>`).join("")}</select></label>
        <label>Микроцикл<select class="in" data-b="${b}microId"><option value="">Не привязан</option>
          ${sorted.map(o=>`<option value="${o.id}" ${w.microId===o.id?"selected":""}>${es(o.age)} · ${sd(o.from)} – ${sd(o.to)} · ${es(o.name)}</option>`).join("")}</select></label></div>
        ${current?`<div class="ca"><a class="btn sm" href="#miedit/${current.id}">Открыть микроцикл</a>
        <button class="btn sm" data-a="mtransfer" data-id="${m.id}" data-i="${i}">Передать задачи</button>
        ${fits(current)?"":'<small class="shared">Проверьте даты и возраст микроцикла</small>'}</div>`:w.microId?"Микроцикл не найден":""}</article>`;
    }).join("")}</div>`;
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
'<div style="border-top:1px dashed var(--ln);padding-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn dg" data-a="reset">'+ic("alert","i s")+'Сбросить к демо</button><button class="btn" data-a="theme">'+ic("sun","i s")+"Тема</button></div></div>"+(typeof CB_CLOUD!=="undefined"?CB_CLOUD.panel():"")+
'<div class="card pc rv" style="--d:.1s;gap:10px"><h4 class="d" style="font-size:13px;color:var(--li)">Инвентарь редактора</h4>'+
'<div style="display:flex;flex-wrap:wrap;gap:10px">'+IK.map(function(k){
return '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;width:74px"><div style="width:50px;height:50px;background:#fff;border-radius:10px;display:grid;place-items:center;border:1px solid var(--ln)">'+prev(k,k=="cone"?OR:k=="ladder"?YL:k=="barrier"?RD:GY,BL)+'</div><span style="font-size:10px;color:var(--mu);text-align:center">'+INV[k].n+"</span></div>"}).join("")+"</div>"+
'<p style="font-size:12px;color:var(--mu)">Каждый объект: размер 0,3–4×, поворот 0–360°, свой цвет. У футболиста отдельно цвет футболки и номер. Линии и фигуры тоже вращаются и масштабируются.</p></div></div>'}

/* ---------- РОУТЕР-РЕНДЕР ---------- */
function render(keep){var y=scrollY,r=rt(),v=$("#app"),d,m,pw=document.querySelector(".mcw");
if(pw)U.sl=pw.scrollLeft;
var oldGrid=keep && v.querySelector(".season-scroll"),gridX=oldGrid?.scrollLeft,gridY=oldGrid?.scrollTop;
var nav=r.p=="doc"?"docs":r.p=="miedit"?"micro":r.p=="meedit"?"meso":r.p;
$$("#nav a").forEach(function(a){a.classList.toggle("on",a.dataset.n==nav)});
if(r.p=="docs")v.innerHTML=vDocs();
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
const oldSheet=keep && v.querySelector(".pw");
const view=oldSheet && {left:oldSheet.scrollLeft,scale:Number(oldSheet.querySelector(".fp").style.zoom)};
v.innerHTML='<div class="dt"><a class="btn sm gh" href="#docs">'+ic("lf","i s")+'К занятиям</a><b class="d" style="font-size:15px">'+es(d.age)+" · "+sd(d.date)+'</b><span class="tg" style="color:var(--sk)">'+es(d.md)+'</span><span class="tg" style="color:var(--am)">'+es(d.load)+'</span><span class="tg">'+es(d.period)+'</span><span style="flex:1"></span><button id="sheetZoom" hidden class="btn sm" title="Сбросить масштаб конспекта"></button><span class="sd" id="sv"><i></i>Сохранено</span>'+
'<button class="btn sm" data-a="cadd">'+ic("plus","i s")+'Карточка</button><button class="btn sm p" data-a="pdf" data-id="'+d.id+'">'+ic("print","i s")+'PDF · A4</button><button class="btn sm" data-a="dexp" data-id="'+d.id+'">'+ic("dl","i s")+'JSON</button><button class="btn sm dg" data-a="ddel" data-id="'+d.id+'">'+ic("trash","i s")+"</button></div>"+
TopicUI.panel('docs',d)+'<div class="pw rv">'+form(d)+"</div>";
bindSheetZoom(v.querySelector(".pw"),view)}
else{location.hash="#docs";return}
if(oldGrid && v.querySelector(".season-scroll"))v.querySelector(".season-scroll").scrollTo(gridX,gridY);
fst();scrollTo(0,keep?y:0);
var n=document.querySelector(".mcw");if(n&&U.sl)n.scrollLeft=U.sl}
addEventListener("hashchange",function(){if(S)render()});

/* ---------- СОЗДАНИЕ ЗАНЯТИЯ ---------- */
function mkDoc(date,age,md,load,tasks,place,time){var c=S.club,
n={id:uid(),type:"training",eventStatus:"plan",subject:"Поле",themeIds:[],prepTasks:{},taskFormat:1,date:date,age:age,stage:"Тренировочный",time:time||"15:30 – 17:00",place:place||c.places[0],club:c.name,
coaches:"Безумов Е.С.\nМусагалиев Д.Р.\nКуфин Д.В.",load:load||"Высокая",regime:c.regimes[0],vol:"",md:md||"MD",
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
modal('<h3>Новое занятие</h3><p class="ms">Состав ('+S.players.length+' чел.) переносится в бланк автоматически</p><div class="mg">'+
'<div class="f"><label>Дата</label><input class="in" type="date" id="nd" value="'+td()+'"></div>'+
'<div class="f"><label>Возраст</label><select class="in" id="na">'+c.ages.map(function(a){return "<option"+(a=="U12"?" selected":"")+">"+es(a)+"</option>"}).join("")+"</select></div>"+
'<div class="f"><label>Место</label><select class="in" id="np">'+c.places.map(function(a){return "<option>"+es(a)+"</option>"}).join("")+"</select></div>"+
'<div class="f"><label>Время</label><input class="in" id="nt" value="15:30 – 17:00"></div>'+
'<div class="f"><label>День по МЦ</label><input class="in" id="nm" value="MD-5"></div>'+
'<div class="f"><label>Нагрузка</label><select class="in" id="nl">'+c.loads.map(function(a){return "<option"+(a=="Высокая"?" selected":"")+">"+es(a)+"</option>"}).join("")+"</select></div></div>"+
'<div class="f"><label for="draftStage">Этап подготовки</label><select class="in" id="draftStage"><option>Тренировочный</option><option>Начальная подготовка</option><option>Совершенствование спортивного мастерства</option><option>Высшее спортивное мастерство</option></select></div>'+
'<div id="draftThemes">'+TopicUI.panel("draft",U.draft)+'</div><div class="ma"><button class="btn" data-a="mclose">Отмена</button><button class="btn p" data-a="dcreate">'+ic("check","i s")+"Создать бланк</button></div>");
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