/* ============================================================
   Два бумажных бланка: тренировочное занятие (form) и
   микроцикл (sheet). Один код рисует и экран, и печать A4:
   режимы переключаются флагами PR / MP из data.js.
   Зависит от: core.js, draw.js, data.js
   ============================================================ */
"use strict";

/* ============================================================
   БЛАНК ТРЕНИРОВОЧНОГО ЗАНЯТИЯ
   Стр.1: шапка + задачи, состав с присутствием, анализ ТЗ
   Стр.2+: карточки упражнений (по 4 на лист при печати)
   ============================================================ */
function form(d){
var fl=d.roster.filter(function(r){return!r.gk}),
    gk=d.roster.filter(function(r){return r.gk}),
    i,tk="",dense=d.roster.length>26;

function row(r,n){return '<tr><td class="fnm">'+(n+1)+") "+es(r.name)+
(PR?"":' <button data-a="rowdel" data-id="'+r.pid+'" style="color:#c00;border:none;background:none;cursor:pointer;font-size:7pt">×</button>')+
"</td><td>"+CK(r.was,"r|"+r.pid+"|was")+"</td><td>"+CK(r.not,"r|"+r.pid+"|not")+"</td><td>"+CK(r.grp,"r|"+r.pid+"|grp")+"</td><td>"+CK(r.reh,"r|"+r.pid+"|reh")+"</td><td>"+CK(r.inj,"r|"+r.pid+"|inj")+"</td><td>"+CK(r.ill,"r|"+r.pid+"|ill")+"</td><td>"+F(r.ivn,"r|"+r.pid+"|ivn")+"</td><td>"+F(r.subj,"r|"+r.pid+"|subj")+'</td><td class="'+(r.t1?"t1":"")+'">'+CK(r.t1,"r|"+r.pid+"|t1")+'</td><td class="'+(r.t2?"t2":"")+'">'+CK(r.t2,"r|"+r.pid+"|t2")+"</td></tr>"}

function sp(n,k){var o="",j;for(j=0;j<n;j++)o+='<tr><td class="fnm">'+(k+j+1)+")</td>"+"<td></td>".repeat(10)+"</tr>";return o}

var an=AN.map(function(a){var p;
if(a[1].indexOf("|")>=0){p=a[1].split("|");
return '<tr><td class="fl" style="width:38mm">'+es(p[0])+'</td><td class="fl" style="width:26mm">'+es(p[1])+"</td><td>"+F(d.an[a[0]],"s|an."+a[0],0,0,1)+"</td></tr>"}
return '<tr><td class="fl" colspan="2">'+es(a[1])+"</td><td>"+F(d.an[a[0]],"s|an."+a[0],0,0,1)+"</td></tr>"}).join("");

function card(c,ci){
var pm=PAR.map(function(p){return '<tr><td class="lab">'+p[1]+"</td><td>"+F(c.p[p[0]],"c|"+c.id+"|p."+p[0],0,0,1)+"</td></tr>"}).join("");
return '<div class="fcd" draggable="'+(PR?"false":"true")+'" data-dc="'+c.id+'">'+
'<div class="fch">'+F(c.title,"c|"+c.id+"|title")+'</div>'+
'<div class="fcb"><div class="fdr"'+(PR?"":' data-a="draw" data-id="'+c.id+'"')+">"+svgOf(c.dr)+(PR?"":'<span class="fhi">рисовать</span>')+"</div>"+
'<div><table class="fst">'+
'<tr><td class="lab fc" style="height:'+(PR?"13mm":"16mm")+'">Описание<br>упражнения</td><td>'+F(c.desc,"c|"+c.id+"|desc",1,PR?3:4)+"</td></tr>"+pm+
'<tr><td class="lab fc" style="height:'+(PR?"15mm":"18mm")+'">М.У.</td><td>'+F(c.mu,"c|"+c.id+"|mu",1,PR?4:5)+"</td></tr>"+
"</table></div></div>"+
(PR?"":'<div class="fct">'+
'<button data-a="rankCard" data-id="'+c.id+'" title="Приоритеты и теги упражнения">Темы'+(c.themeIds.length?' · '+c.themeIds.length:'')+(c.taskOrder?' · свой порядок':'')+'</button>'+
'<button data-a="draw" data-id="'+c.id+'">✎ схема</button>'+
'<button title="Повернуть схему на 90°" data-a="cflip" data-id="'+c.id+'">↻ Повернуть</button>'+
'<button data-a="cpick" data-id="'+c.id+'">↑ библиотека</button>'+
'<button data-a="csave" data-id="'+c.id+'">↓ в библиотеку</button>'+
'<button data-a="cleft" data-id="'+c.id+'"'+(ci==0?" disabled":"")+'>←</button>'+
'<button data-a="cright" data-id="'+c.id+'"'+(ci==d.cards.length-1?" disabled":"")+'>→</button>'+
'<button data-a="cdup" data-id="'+c.id+'">копия</button>'+
'<button class="dg" data-a="cdel" data-id="'+c.id+'">удалить</button></div>')+"</div>"}

tk=TopicUI.taskFields(d);

var p1='<div class="fpg">'+
'<table class="ft" style="margin-bottom:1.6mm"><colgroup><col style="width:44%"><col style="width:7%"><col style="width:11%"><col style="width:8%"><col style="width:8%"><col style="width:6%"><col style="width:8%"><col style="width:8%"></colgroup>'+
'<tr><td rowspan="6" class="fl" style="vertical-align:top;padding:1mm;font-size:'+(PR?"7pt":"8.5pt")+'"><div style="margin-bottom:.5mm">Задачи ТЗ:</div>'+tk+'</td>'+
'<td class="fc">Этап</td><td>'+F(d.stage,"s|stage")+'</td><td class="fc">Возраст</td><td>'+F(d.age,"s|age")+'</td><td class="fc">Дата</td><td>'+(PR?'<div class="fv">'+sd(d.date)+"</div>":'<input type="date" class="fi" data-b="s|date" value="'+d.date+'">')+'</td><td class="fc">Время</td></tr>'+
'<tr><td colspan="6" class="fc">'+F(d.club,"s|club")+"</td><td>"+F(d.time,"s|time")+"</td></tr>"+
'<tr><td colspan="2" class="fc">Тренеры</td><td colspan="2" class="fc">Нагрузка</td><td colspan="2" class="fc">Объем (метры)</td><td class="fc">Вратарей</td></tr>'+
'<tr><td colspan="2" rowspan="3" style="vertical-align:top">'+F(d.coaches,"s|coaches",1,PR?2:3)+'</td><td colspan="2">'+F(d.load,"s|load")+'</td><td colspan="2">'+F(d.vol,"s|vol")+"</td><td>"+F(d.gk,"s|gk")+"</td></tr>"+
'<tr><td colspan="2" class="fc">Режим</td><td colspan="2" class="fc">День по МЦ</td><td class="fc">Полевых</td></tr>'+
'<tr><td colspan="2">'+F(d.regime,"s|regime")+'</td><td colspan="2">'+F(d.md,"s|md")+"</td><td>"+F(d.field,"s|field")+"</td></tr></table>"+
'<table class="ft fti" style="margin-bottom:1.6mm"><colgroup><col style="width:26%"><col style="width:6%"><col style="width:6%"><col style="width:7%"><col style="width:8%"><col style="width:6%"><col style="width:6%"><col style="width:12%"><col style="width:12%"><col style="width:5.5%"><col style="width:5.5%"></colgroup>'+
'<tr><th rowspan="2" style="font-size:'+(PR?"7pt":"9pt")+'">Игроки</th><th colspan="2">Присутствие на занятии</th><th rowspan="2">Общая<br>группа</th><th rowspan="2">Реабилита-<br>ция</th><th rowspan="2">Травма</th><th rowspan="2">Болезнь</th><th rowspan="2">ИВН на последней<br>тренировке</th><th rowspan="2">Субъективное<br>состояние</th><th colspan="2" style="font-size:'+(PR?"7pt":"9pt")+'">Команды</th></tr><tr><th>Был</th><th>Не был</th></tr>'+
'<tr><td colspan="11" class="fgr">Полевые</td></tr>'+fl.map(row).join("")+sp(Math.max(0,23-fl.length),fl.length)+
'<tr><td colspan="11" class="fgr">Вратари</td></tr>'+gk.map(row).join("")+sp(Math.max(0,4-gk.length),gk.length)+"</table>"+
'<table class="ft fti"><tr><td colspan="3" class="fgr" style="font-size:'+(PR?"6.6pt":"8pt")+'">Анализ ТЗ</td></tr>'+an+
'<tr><td colspan="2" class="fc" style="font-size:'+(PR?"7pt":"9pt")+';height:'+(PR?"7mm":"9mm")+'">Вывод</td><td>'+F(d.an.out,"s|an.out",1,PR?1:2)+"</td></tr></table>"+
(PR?"":'<div class="feo" style="margin-top:2mm"><button class="fbtn" data-a="rowadd">+ игрок в состав занятия</button></div>')+"</div>";

var bottom='<div class="fbo"><div class="fc">До тренировки</div><div>'+F(d.pre,"s|pre",1,PR?2:3)+'</div><div class="fc">Заключительная<br>часть</div><div>'+F(d.post,"s|post",1,PR?2:3)+"</div></div>",pages="";

if(PR){var gr=chunks(d.cards,4);
gr.forEach(function(g,k){var idx=k*4;
pages+='<div class="fpg"><div class="fcs">'+g.map(function(c,j){return card(c,idx+j)}).join("")+"</div>"+(k==gr.length-1?bottom:"")+"</div>"})}
else pages='<div class="fpg"><div class="fcs">'+d.cards.map(card).join("")+"</div>"+bottom+
'<div class="feo" style="margin-top:2mm"><button class="fbtn" data-a="cadd">+ карточка упражнения</button></div></div>';

return '<div class="fp'+(PR?" pr":" ed")+(dense?" dense":"")+'">'+p1+pages+"</div>"}

/* ============================================================
   БЛАНК МИКРОЦИКЛА (недельная сетка 7 дней)
   ============================================================ */
function mIn(v,b,ta){
if(MP){var s=es(v||"–");
return ta?'<div class="mc-sv" style="text-align:left;font-size:7.4pt">'+s.replace(/\n/g,"<br>")+"</div>":'<div class="mc-sv">'+s+"</div>"}
return ta?'<textarea class="mc-in" data-b="'+b+'">'+es(v)+"</textarea>":'<input class="mc-in" data-b="'+b+'" value="'+es(v)+'">'}
function mSel(v,b,opts,cls){
if(MP)return '<div class="mc-sv '+cls+'">'+es(v||"–")+"</div>";
return '<select class="mc-in '+cls+'" data-b="'+b+'">'+opts.map(function(o){return "<option"+(v==o?" selected":"")+">"+o+"</option>"}).join("")+"</select>"}
function magCls(v){return v=="Выходной"?"mc-off":v=="Игра"?"mc-game":""}
function dayCls(v){return v=="Выходной"?"mc-doff":v=="Игра"?"mc-dgame":""}

function sheet(m){
var g=m.goals.map(function(x,i){
return '<div class="mc-g"><span class="mc-gn" style="background:'+GC[i]+'">'+(i+1)+".</span>"+
(MP?'<span class="mc-gv">'+es(x.t||"–")+"</span>":'<input class="mc-gi" data-b="mg|'+m.id+"|"+i+'" value="'+es(x.t)+'" placeholder="Цель микроцикла №'+(i+1)+'">')+"</div>"}).join("");
function cells(fn){return m.days.map(fn).join("")}
var rows=
'<tr><td colspan="'+(m.days.length+1)+'" class="mc-hd">Неделя № '+(MP?m.weekNo:'<input class="mc-wk" type="number" min="1" data-b="mi|'+m.id+'|weekNo" value="'+m.weekNo+'">')+"</td></tr>"+
'<tr><td colspan="'+(m.days.length+1)+'" class="mc-hd" style="font-size:9pt">Работа по амплуа: '+(MP?es(m.amplua||"–"):'<input class="mc-am" data-b="mi|'+m.id+'|amplua" value="'+es(m.amplua)+'">')+"</td></tr>"+
'<tr><td class="mc-lab">Характер физической<br>нагрузки</td>'+cells(function(d,i){return '<td class="'+dayCls(d.magnitude)+'">'+mSel(d.nature,"mi|"+m.id+"|d|"+i+"|nature",NAT,"")+"</td>"})+"</tr>"+
'<tr><td class="mc-lab">Даты:</td>'+cells(function(d){return '<td style="font-family:Segoe UI,system-ui;font-size:10pt">'+sd(d.date)+"</td>"})+"</tr>"+
'<tr><td class="mc-lab">День недели</td>'+cells(function(d,i){return '<td class="'+dayCls(d.magnitude)+'"><span>'+d.wd+". </span>"+(MP?'<span class="mc-sv" style="display:inline">'+es(d.md)+"</span>":'<input class="mc-md" data-b="mi|'+m.id+"|d|"+i+'|md" value="'+es(d.md)+'">')+"</td>"})+"</tr>"+
["place|Место тренировки /<br>Размер поля","time|Время","pre|Работа ДО тренировки"].map(function(f){var k=f.split("|");
return '<tr><td class="mc-lab">'+k[1]+"</td>"+cells(function(d,i){return '<td class="'+dayCls(d.magnitude)+'">'+mIn(d[k[0]],"mi|"+m.id+"|d|"+i+"|"+k[0])+"</td>"})+"</tr>"}).join("")+
'<tr><td class="mc-lab">Величина</td>'+cells(function(d,i){return '<td class="'+dayCls(d.magnitude)+'">'+mSel(d.magnitude,"mi|"+m.id+"|d|"+i+"|magnitude",MAG,magCls(d.magnitude))+"</td>"})+"</tr>"+
["volume|Объем","theory|Теоретические занятия"].map(function(f){var k=f.split("|");
return '<tr><td class="mc-lab">'+k[1]+"</td>"+cells(function(d,i){return '<td class="'+dayCls(d.magnitude)+'">'+mIn(d[k[0]],"mi|"+m.id+"|d|"+i+"|"+k[0])+"</td>"})+"</tr>"}).join("")+
'<tr><td class="mc-lab">Задачи:</td>'+cells(function(d,i){return '<td class="'+dayCls(d.magnitude)+'" style="vertical-align:top">'+mIn(d.tasks,"mi|"+m.id+"|d|"+i+"|tasks",1)+(MP?"":`<button class="mc-mini" data-a="dayGoals" data-id="${m.id}" data-i="${i}">Из целей цикла</button>`)+"</td>"})+"</tr>";
rows+=Calendar.microRow(m,MP);
if(!MP){
  const groups=Cycles.documents(m);
  const refs=S.docs.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(o=>
    [o.id,sd(o.date)+" · "+o.age+" · "+(o.eventTitle || o.time || "Тренировка")]);
  rows+='<tr class="mc-app"><td class="mc-lab">Занятия дня</td>'+cells((day,i)=>{
    const attrs=`data-id="${m.id}" data-i="${i}"`;
    const links=groups[i].map(d=>`<div class="cycle-doc"><a class="mc-mini" href="#doc/${d.id}">${es(d.time || "Открыть ТЗ")}</a>
      <button class="mc-mini" data-a="mctasks" data-doc="${d.id}" ${attrs}>Передать задачи</button></div>`).join("");
    const manual=day.docId && !groups[i].some(d=>d.id===day.docId);
    return `<td>${links}<button class="mc-mini" data-a="mcdaynew" ${attrs}>＋ Занятие</button>
      <button class="mc-mini" data-a="mcevent" ${attrs}>＋ Событие</button>
      <div class="cycle-ref">Ссылка на ТЗ
      <select class="mc-sel" data-b="mi|${m.id}|d|${i}|docId"><option value="">Не выбрано</option>
      ${refs.map(([id,text])=>`<option value="${id}" ${id===day.docId?"selected":""}>${es(text)}</option>`).join("")}</select>
      ${day.docId?S.docs.some(d=>d.id===day.docId)?`<a class="mc-mini" href="#doc/${day.docId}">Открыть</a>${manual?"Вне расписания дня. В расчёт не входит.":""}`:"Занятие не найдено":""}</div></td>`;
  })+"</tr>";
}
return '<div class="mc"'+(MP?"":' style="min-width:'+Math.max(1090,250+148*m.days.length)+'px"')+'><h1>'+es(m.name)+' · '+es(m.age)+' · '+sd(m.days[0]?.date)+' – '+sd(m.days.at(-1)?.date)+'</h1>'+TopicUI.summary(m)+'<div class="mc-gb"><b>Цели:</b>'+g+"</div>"+
'<table class="mc-t"><colgroup><col style="width:52mm">'+m.days.map(function(){return "<col>"}).join("")+"</colgroup>"+rows+"</table></div>"}