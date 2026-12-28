/* ============================================================
   Печать / PDF (A4 альбомный) и импорт-экспорт JSON.
   Зависит от: core.js, draw.js, data.js, forms.js, views.js
   ------------------------------------------------------------
   Печать устроена так: весь CSS приложения копируется в новое
   окно, поверх добавляются правила @page A4 landscape и режим
   .fp.pr (уплотнение). Бланк ТЗ = 2+ листа (карточки по 4 на
   лист), микроцикл и мезоцикл = 1 лист.
   ============================================================ */
"use strict";

/* ---------- ОБЩЕЕ ОКНО ПЕЧАТИ ---------- */
function openPrint(title,body,extra){
var w=window.open("","_blank");
if(!w){toast("Разрешите всплывающие окна для PDF","err");return}
var stylesheet=document.querySelector('link[rel="stylesheet"]')?.href || '';
var css=$$("style").map(function(s){return s.textContent}).join("\n");
w.document.write('<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>'+es(title)+'</title><link rel="stylesheet" href="'+es(stylesheet)+'"><style>'+css+
"@page{size:A4 landscape;margin:6mm}html,body{background:#e9eee6}body::after{display:none!important}"+
".bar{position:fixed;top:0;left:0;right:0;background:#1f7a4a;color:#fff;padding:9px 16px;display:flex;gap:12px;align-items:center;font:600 13px system-ui;z-index:9}"+
".bar button{background:#aef03c;color:#08150f;border:none;padding:8px 16px;border-radius:8px;font:700 13px system-ui;cursor:pointer}"+
".bar span{opacity:.9;font-weight:400}"+
".wrap{padding:54px 8px 18px}"+
".fp{width:285mm;border:none;padding:0;margin:0 auto;background:transparent}"+
".fpg{border:1.2px solid #111;background:#fff;padding:2mm;margin:0 0 4mm;min-height:198mm;page-break-after:always;break-after:page;page-break-inside:avoid;break-inside:avoid}"+
".fpg:last-child{page-break-after:auto;break-after:auto;margin-bottom:0}"+
".feo,.fct,.fhi{display:none!important}"+(extra||"")+
"@media print{html,body{background:#fff}.bar{display:none!important}.wrap{padding:0}.fp,.mc{width:auto;min-width:0;margin:0}.fpg{min-height:198mm;margin:0}.mc{border:none;padding:0}}"+
"</style></head><body>"+
'<div class="bar"><button onclick="window.print()">Печать / Сохранить как PDF</button><span>'+es(title)+"</span></div>"+
'<div class="wrap">'+body+"</div>"+
"<script>setTimeout(function(){window.print()},700)<\/script></body></html>");
w.document.close()}

/* ---------- ПЕЧАТЬ ЗАНЯТИЯ (2+ листа A4) ---------- */
function pdf(id){var d=S.docs.filter(function(x){return x.id==id})[0];if(!d)return;
PR=true;var h=form(d);PR=false;
openPrint(d.age+" "+sd(d.date)+" · A4 альбомный · лист 1 — задачи и состав, далее — упражнения ("+(1+Math.max(1,Math.ceil(d.cards.length/4)))+" листа)",h)}

/* ---------- ПЕЧАТЬ МИКРОЦИКЛА (до 7 дней на лист) ---------- */
function micPrint(id){var m=S.micro.filter(function(x){return x.id==id})[0];if(!m)return;
mcNorm(m);MP=true;var h="";
try{
  const columns=Math.ceil(m.days.length/Math.ceil(m.days.length/7));
  for(let i=0;i<m.days.length;i+=columns)h+=sheet({...m,days:m.days.slice(i,i+columns)});
}finally{MP=false}
openPrint("Микроцикл №"+m.weekNo+" · "+sd(m.from)+" – "+sd(m.to)+" · A4 альбомный",h,
".mc{width:281mm;min-width:0}.mc+.mc{break-before:page}.mc-t tr{break-inside:avoid}.mc-gv,.mc-sv,.mc-t td{overflow-wrap:anywhere;white-space:normal}.mc-t td,.mc-t th{padding:.9mm 1.2mm;font-size:8pt}.mc-lab{font-size:7.6pt}textarea.mc-in{min-height:24mm}")}

/* ---------- ПЕЧАТЬ МЕЗОЦИКЛА (1 лист A4) ---------- */
function mesPrint(id){var m=S.meso.filter(function(x){return x.id==id})[0];if(!m)return;
var rows='<tr><th>Неделя</th><th>Фокус</th><th>Нагрузка</th><th>Микроцикл</th><th>Дней / тренировок</th></tr>'+
m.weeks.map(function(w){var mi=S.micro.filter(function(x){return x.id==w.microId})[0];
return '<tr><td class="fl">'+es(w.name)+'</td><td class="fl">'+es(w.focus)+'</td><td class="fc">'+es(w.load)+"</td><td>"+
(mi?es(mi.name)+" ("+sd(mi.from)+")":"—")+'</td><td class="fc">'+
(mi?mi.days.length+" / "+Cycles.documents(mi).flat().length:"—")+"</td></tr>"}).join("");
openPrint("Мезоцикл · "+m.name,
'<div class="fp" style="border:1.5px solid #111;padding:5mm;background:#fff">'+
'<h1 style="font:700 16pt Georgia,serif;margin-bottom:3mm">'+es(m.name)+"</h1>"+
'<table class="ft" style="margin-bottom:3mm"><tr><td class="fl">Возраст: '+es(m.age)+'</td><td class="fl">Период: '+sd(m.from)+" – "+sd(m.to)+"</td></tr>"+
'<tr><td class="fl" colspan="2">Цели: '+es(m.goals)+"</td></tr><tr><td colspan=\"2\">Примечания: "+es(m.notes)+"</td></tr></table>"+TopicUI.summary(m)+
'<table class="ft">'+rows+"</table></div>",".ft{table-layout:fixed}.ft td,.ft th{overflow-wrap:anywhere;white-space:pre-wrap}.ft tr{break-inside:avoid}")}

/* ---------- СКАЧИВАНИЕ ФАЙЛА ---------- */
function dl(n,o){var b=new Blob([JSON.stringify(o,null,2)],{type:"application/json"}),
u=URL.createObjectURL(b),a=document.createElement("a");
a.href=u;a.download=n;a.click();setTimeout(function(){URL.revokeObjectURL(u)},3000);toast("Скачан "+n)}

/* ---------- САНИТАЙЗ ПРИ ИМПОРТЕ ---------- */
function sCard(r){if(!r||typeof r!="object")return null;
var c=nc(String(r.title||"Упражнение").slice(0,120));
if(r.themeIds!==undefined)c.themeIds=r.themeIds;
if(r.taskOrder!==undefined)c.taskOrder=r.taskOrder;
c.desc=String(r.desc||"").slice(0,4000);c.mu=String(r.mu||"").slice(0,4000);
c.dr=norm(r.dr);addGoals(c.dr);
PAR.forEach(function(p){c.p[p[0]]=String((r.p&&r.p[p[0]])||"").slice(0,120)});
if(r.name)c.name=String(r.name).slice(0,160);
return c}
function sDoc(r){if(!r||!Array.isArray(r.cards))return null;
var d=cl(r);d.id=uid();d.cards=r.cards.map(sCard);
d.roster=(Array.isArray(r.roster)?r.roster:[]).map(function(x){return{pid:String(x.pid||uid()),name:String(x.name||""),gk:!!x.gk,was:!!x.was,not:!!x.not,grp:!!x.grp,reh:!!x.reh,inj:!!x.inj,ill:!!x.ill,ivn:String(x.ivn||""),subj:String(x.subj||""),t1:!!x.t1,t2:!!x.t2}});
d.tasks=(Array.isArray(r.tasks)?r.tasks:[]).map(String);
d.an=Object.assign({struct:"",coop:"",disc:"",match:"",means:"",coach:"",real:"",int:"",benefit:"",out:""},r.an||{});
d.date=/^\d{4}-\d{2}-\d{2}$/.test(r.date)?r.date:td();d.upd=Date.now();
return d}

/* ---------- ВОССТАНОВЛЕНИЕ ПОЛНОЙ КОПИИ ---------- */
function fullBackup(){
  return {format:"cb.full",v:DATA_VERSION,club:S.club,players:S.players,
    docs:S.docs,micro:S.micro,meso:S.meso,annual:S.annual,ex:S.ex,views:S.views,set:S.set};
}

function confirmRestore(snapshot,title){
  var state=normState(snapshot);
  if(!state){
    toast("Копия повреждена или её версия не поддерживается. Данные не изменены.","err");
    return;
  }
  var message="Заменить текущие данные? В копии занятий — "+state.docs.length+
    ", упражнений — "+state.ex.length+", микроциклов — "+state.micro.length+
    ", мезоциклов — "+state.meso.length+", игроков — "+state.players.length+".";
  var missing=missingLinks(state);
  if(missing)message+=" В копии уже есть ссылки без соответствующих записей ("+missing+"). Проверьте привязки вручную.";
  if(typeof CB_CLOUD!=="undefined" && CB_CLOUD.cfg().bin)message+=" Изменения будут отправлены в облако.";
  conf(title,message,"Заменить",async function(){
    state.updAll=Date.now();
    if(!await applySnapshot(state,true))return;
    if(typeof CB_CLOUD!=="undefined")CB_CLOUD.queue();
    toast("Копия восстановлена");
  });
}

async function showBackups(){
  try{
    var keys=await listBackups();
    if(!keys.length){toast("Автокопий пока нет","info");return}
    modal('<h3>Автокопии на этом устройстве</h3><p class="ms">Снимок при первом запуске за день. Хранятся последние 14 дат.</p>'+
      '<div class="f"><label for="backupDate">Дата копии</label><select class="in" id="backupDate">'+
      keys.map(k=>'<option value="'+es(k)+'">'+es(sd(k))+'</option>').join("")+'</select></div>'+
      '<div class="ma"><button class="btn" data-a="mclose">Отмена</button>'+
      '<button class="btn p" data-a="restore">Далее</button></div>');
  }catch(error){toast("Не удалось получить список автокопий","err")}
}

async function restoreBackup(key){
  try{
    var data=await dbGet(ST_BAK,key);
    confirmRestore(data,"Автокопия от "+sd(key));
  }catch(error){toast("Не удалось прочитать автокопию","err")}
}

/* ---------- ИМПОРТ JSON ---------- */
async function imp(f){
  var data;
  try{data=JSON.parse(await f.text())}
  catch(error){toast("Не удалось прочитать JSON","err");return}
  if(!isRecord(data)){toast("Некорректный формат","err");return}

  if(!supportedVersion(data.v)){toast("Версия файла не поддерживается. Данные не изменены.","err");return}
  if(data.format==="cb.full"){
    delete data.format;
    if(data.v!==DATA_VERSION && data.set===undefined)data.set=cl(S.set);
    confirmRestore(data,"Импорт копии");
    return;
  }

  // Отдельные документы и упражнения добавляются к существующим.
  // Они не должны занять ID записей, на которые уже ссылаются циклы.
  var items;
  try{
    if(data.format==="cb.lib" && Array.isArray(data.items)){
      items=data.items.map(sCard);
      if(!items.length || !validCollection(items,validCard))throw new Error();
      const themes=Themes.importLib(data.themes===undefined?[]:data.themes,items);
      if(!themes)throw new Error();
      S.club.themes=themes;
      S.ex=S.ex.concat(items);
    }else if(data.format==="cb.docs" && Array.isArray(data.docs)){
      items=data.docs.map(sDoc);
      if(!items.length || !validCollection(items,validDoc))throw new Error();
      const themes=Themes.importDocs(data.themes===undefined?[]:data.themes,items);
      if(!themes)throw new Error();
      S.club.themes=themes;
      S.docs=items.concat(S.docs);
    }else{
      toast("Неизвестный формат файла","err");
      return;
    }
  }catch(error){toast("В файле нет записей или они повреждены","err");return}
  var saved=await save();
  render(1);
  if(saved)toast((data.format==="cb.lib"?"Импортировано упражнений: ":"Импортировано занятий: ")+items.length);
}
