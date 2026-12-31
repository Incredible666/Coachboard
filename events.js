/* ============================================================
   Все обработчики событий (клик / ввод / изменение / файл /
   перетаскивание / клавиатура), тема и запуск приложения.
   Зависит от: core.js, draw.js, data.js, storage.js, forms.js,
               views.js, io.js, editor.js
   ВАЖНО: рядом должен лежать storage.js — без него bootLoad()
   и persistNow() не определены и приложение не запустится.
   ============================================================ */
"use strict";

/* ---------- КЛИКИ (делегирование по data-a) ---------- */
document.addEventListener("click",function(ev){
var el=ev.target.closest("[data-a]");if(!el || !S)return;
var a=el.dataset.a,id=el.dataset.id,i=+el.dataset.i,
d=doc(),c,m,n,ix,rm,f,v,p,q,e2,j,nn,rv,mo,dy,dc,k,f2;
function cd(){return d?d.cards.filter(function(x){return x.id==id})[0]:null}

if(a=="theme"){S.set.theme=S.set.theme=="light"?"dark":"light";save();theme();if(rt().p=="set")render(1);return}
if(typeof CB_CLOUD!=="undefined"){
if(a=="cbkey"){CB_CLOUD.actSaveKey();return}
if(a=="cbcreate"){CB_CLOUD.actCreate();return}
if(a=="cbconnect"){CB_CLOUD.actConnect();return}
if(a=="cbcdone"){CB_CLOUD.actConnectDone();return}
if(a=="cbpush"){CB_CLOUD.actPush();return}
if(a=="cbpull"){CB_CLOUD.actPull();return}
if(a=="cboff"){CB_CLOUD.actOff();return}}
if(a=="mclose"){if($("#modal [inert]"))return;mclose();if(U.lib){U.lib=null;render(1)}return}
if(a=="cfyes"){f=U.cf;U.cf=null;mclose();if(f)f();return}
if(a=="tclose"){tclose(id);return}
if(a=="undo"){f=U.tc[id];tclose(id);if(f)f();return}
if(a=="ay"){U.year=el.dataset.y?+el.dataset.y:null;U.month=null;render(1);return}
if(a=="am"){mo=+el.dataset.m;U.month=U.month==mo?null:mo;render(1);return}
if(a=="aclear"){U.year=null;U.month=null;render(1);return}
if(a==="rankTasks"){Priorities.open(id?d:U.draft);return}
if(a==="rankCard"){c=cd();if(c)Priorities.open(d,c);return}
if(a==="topics"){TopicUI.open(el.dataset.list,id);return}
if(a==="transferTasks" && d){TopicUI.transferTasks(d);return}
if(a==="taskTopics"){TopicUI.open(id?"docs":"draft",id,el.dataset.kind);return}
if(a==="annualAdd" || a==="annualEdit"){Planning.edit("annual",id);return}
if(a==="annualDel"){Planning.removePlan(id);return}
if(a=="newdoc"){newDoc();return}
if(a=="pdf"){pdf(id);return}
if(a=="dexp"){p=S.docs.filter(function(x){return x.id==id})[0];if(p)dl("tz-"+p.date+"-"+p.age+".json",Themes.exportDocs([p]));return}
if(a=="ddup"){p=S.docs.filter(function(x){return x.id==id})[0];if(!p)return;
q=cl(p);q.id=uid();delete q.taskSource;q.eventStatus="plan";q.upd=Date.now();q.cards.forEach(function(x){x.id=uid()});S.docs.unshift(q);save();render(1);toast("Занятие продублировано");return}
if(a=="ddel"){p=S.docs.filter(function(x){return x.id==id})[0];if(!p)return;
conf("Удалить занятие вместе с конспектом?",p.age+" · "+sd(p.date),"Удалить",function(){
var relink=detachLinks(S.micro.flatMap(m=>m.days.flatMap(daySessions)),"docId",p.id);
ix=S.docs.indexOf(p);rm=S.docs.splice(ix,1)[0];save();
if(rt().p=="doc")location.hash="#docs";else render(1);
undot("Занятие удалено",function(){S.docs.splice(Math.min(ix,S.docs.length),0,rm);relink()})});return}
if(a=="cadd"){if(d){n=nc(d.cards.length?"О.Ч."+d.cards.length:"П.Ч.");addGoals(n.dr);d.cards.push(n);save();render(1)}return}
if(a=="cdel"){if(!d)return;i=d.cards.map(function(x){return x.id}).indexOf(id);if(i<0)return;
rm=d.cards.splice(i,1)[0];save();render(1);
undot("Карточка удалена",function(){var dd=S.docs.filter(function(x){return x.id==d.id})[0];if(dd)dd.cards.splice(Math.min(i,dd.cards.length),0,rm)});return}
if(a=="cdup"){c=cd();if(c){n=cl(c);n.id=uid();d.cards.splice(d.cards.indexOf(c)+1,0,n);save();render(1)}return}
if(a=="cleft"||a=="cright"){if(!d)return;i=d.cards.map(function(x){return x.id}).indexOf(id);j=a=="cleft"?i-1:i+1;
if(i<0||j<0||j>=d.cards.length)return;n=d.cards[i];d.cards[i]=d.cards[j];d.cards[j]=n;save();render(1);return}
if(a=="cflip"){c=cd();if(c){c.dr=norm(c.dr);Pitch.rotate(c.dr);save();
const svg=$('.fdr[data-id="'+id+'"] svg');if(svg)svg.outerHTML=svgOf(c.dr)}return}
if(a=="draw"){c=cd();if(c)eopen({k:"card",d:d.id,c:c.id},c.title);return}
if(a=="cpick"){pick(id);return}
if(a=="pkuse"){e2=S.ex.filter(function(x){return x.id==id})[0];c=d?d.cards.filter(function(x){return x.id==U.pick})[0]:null;
if(e2&&c){delete c.taskOrder;c.themeIds=e2.themeIds.slice();c.desc=e2.desc;c.mu=e2.mu;c.p=cl(e2.p);c.dr=cl(e2.dr);save();mclose();render(1);toast("Карточка заполнена")}return}
if(a=="csave"){c=cd();if(c){e2=cl(c);delete e2.taskOrder;e2.id=uid();e2.name=c.title+" · "+(c.desc.split("\n")[0]||"упражнение");S.ex.push(e2);save();toast("Сохранено в библиотеку")}return}
if(a=="rowadd"){rowAdd();return}
if(a=="rowuse"){p=S.players.filter(function(x){return x.id==id})[0];
if(p&&d){d.roster.push({pid:p.id,name:p.name,gk:p.gk,was:true,not:false,grp:false,reh:false,inj:false,ill:false,ivn:"",subj:"",t1:false,t2:false});save();mclose();render(1)}return}
if(a=="rownew"){nn=($("#rn").value||"").trim();if(!nn||!d){toast("Введите имя","err");return}
d.roster.push({pid:uid(),name:nn,gk:false,was:true,not:false,grp:false,reh:false,inj:false,ill:false,ivn:"",subj:"",t1:false,t2:false});save();mclose();render(1);return}
if(a=="rowdel"){if(!d)return;i=d.roster.map(function(x){return x.pid}).indexOf(id);if(i<0)return;
rm=d.roster.splice(i,1)[0];save();render(1);
undot("Игрок убран",function(){var dd=S.docs.filter(function(x){return x.id==d.id})[0];if(dd)dd.roster.splice(Math.min(i,dd.roster.length),0,rm)});return}
if(a==="to-board")return Tactics.fromRoster();
if(a=="padd"){S.players.push({id:uid(),name:el.dataset.gk=="1"?"Новый вратарь":"Новый игрок",gk:el.dataset.gk=="1",year:""});save();render(1);return}
if(a=="gk"){p=S.players.filter(function(x){return x.id==id})[0];if(p){p.gk=!p.gk;save();render(1)}return}
if(a=="pdel"){p=S.players.filter(function(x){return x.id==id})[0];if(!p)return;
conf("Удалить игрока?",p.name,"Удалить",function(){
ix=S.players.indexOf(p);rm=S.players.splice(ix,1)[0];delete U.sel[id];save();render(1);
undot("Игрок удалён",function(){S.players.splice(Math.min(ix,S.players.length),0,rm)})});return}
if(a=="bclr"){U.sel={};render(1);return}
if(a=="bdel"){nn=Object.keys(U.sel).length;if(!nn)return;
conf("Удалить выбранных?",nn+" "+pl(nn,"игрок","игрока","игроков"),"Удалить",function(){
rv=[];S.players=S.players.filter(function(x){if(U.sel[x.id]){rv.push(x);return false}return true});
U.sel={};save();render(1);undot("Удалено: "+rv.length,function(){S.players=S.players.concat(rv)})});return}
if(a=="lnew"){e2=nc("Новое упражнение");e2.name="Новое упражнение";addGoals(e2.dr);S.ex.unshift(e2);save();render(1);ledit(e2.id);return}
if(a=="ledit"){ledit(id);return}
if(a=="ldraw"){e2=S.ex.filter(function(x){return x.id==id})[0];if(e2)eopen({k:"ex",id:id},e2.name||e2.title);return}
if(a=="ldel"){e2=S.ex.filter(function(x){return x.id==id})[0];if(!e2)return;
i=S.ex.indexOf(e2);S.ex.splice(i,1);save();mclose();U.lib=null;render(1);
undot("Упражнение удалено",function(){S.ex.splice(Math.min(i,S.ex.length),0,e2)});return}
if(a=="explib"){dl("coachboard-lib.json",{format:"cb.lib",v:DATA_VERSION,items:S.ex,themes:Themes.usedThemes(S.ex)});return}
if(a=="expdocs"){dl("coachboard-docs.json",Themes.exportDocs(S.docs));return}
if(a=="expall"){dl("coachboard-backup.json",fullBackup());return}
if(a=="backups"){showBackups();return}
if(a=="restore"){var key=$("#backupDate").value;mclose();restoreBackup(key);return}
if(a=="imp"){$("#file").click();return}
if(a=="reset"){conf("Сбросить данные?","Всё будет заменено демо-набором. Необратимо.","Сбросить",function(){
S=seed();save();theme();U.sel={};location.hash="#docs";render();toast("Демо восстановлено")});return}
if(a=="vapply"){v=S.views.filter(function(x){return x.id==id})[0];if(v){U.q=v.q;U.age=v.age;U.sort=v.sort;U.view=id;render(1)}return}
if(a=="vsave"){modal('<h3>Сохранить вид</h3><div class="f" style="margin-top:10px"><label>Название</label><input class="in" id="svn" value="'+es(U.age||U.q||"Все занятия")+'"></div><div class="ma"><button class="btn" data-a="mclose">Отмена</button><button class="btn p" data-a="vok">Сохранить</button></div>');return}
if(a=="vok"){nn=($("#svn").value||"").trim()||"Вид";v={id:uid(),name:nn.slice(0,50),q:U.q,age:U.age,sort:U.sort};
S.views.push(v);U.view=v.id;save();mclose();render(1);toast("Вид сохранён");return}
if(a=="vdel"){i=S.views.map(function(x){return x.id}).indexOf(id);if(i<0)return;
rm=S.views.splice(i,1)[0];U.view=null;save();render(1);
undot("Вид удалён",function(){S.views.splice(Math.min(i,S.views.length),0,rm)});return}
if(a=="micnew"){Planning.edit("micro");return}
if(a=="mesnew"){Planning.edit("meso");return}
if(a=="micsetup" || a=="micdup"){Planning.edit("micro",id,a=="micdup");return}
if(a=="messetup" || a=="mesdup"){Planning.edit("meso",id,a=="mesdup");return}
if(a=="micdel"){m=S.micro.filter(function(x){return x.id==id})[0];if(!m)return;
conf("Удалить микроцикл?",m.name,"Удалить",function(){
var relink=detachLinks(S.meso.flatMap(m=>m.weeks),"microId",m.id);
ix=S.micro.indexOf(m);rm=S.micro.splice(ix,1)[0];save();
if(rt().p=="miedit")location.hash="#micro";else render(1);
undot("Микроцикл удалён",function(){S.micro.splice(ix,0,rm);relink()})});return}
if(a=="mesdel"){m=S.meso.filter(function(x){return x.id==id})[0];if(!m)return;
conf("Удалить мезоцикл?",m.name,"Удалить",function(){
ix=S.meso.indexOf(m);rm=S.meso.splice(ix,1)[0];save();
if(rt().p=="meedit")location.hash="#meso";else render(1);
undot("Мезоцикл удалён",function(){S.meso.splice(ix,0,rm)})});return}
if(a=="micprint"){micPrint(id);return}
if(a=="mesprint"){mesPrint(id);return}
if(a=="mcshift"){m=S.micro.filter(function(x){return x.id==id})[0];if(!m)return;
if(!m.from){toast("Сначала укажите дату начала недели","err");return}
const nextFrom=microDate(m.from,+el.dataset.v);
if(nextFrom<"1001-01-01" || nextFrom>"9998-12-31")return toast("Проверьте дату начала","err");
m.weekNo=Math.max(1,(Number(m.weekNo)||1)+Math.sign(+el.dataset.v));
Cycles.redatePlan(m,nextFrom);toast("Микроцикл сдвинут");return}
if(a==="mesAddCards" && d)return Meso.addMissing(d);
if(a==="compareSession")return Sessions.compare(S.docs.find(x=>x.id===id));
if(["mesRegime","mesTopics","mesDay","mesEvent","mesMicro","mesSample"].includes(a)){
  const block=S.meso.find(x=>x.id===id),j=el.dataset.j===undefined?undefined:Number(el.dataset.j);
  if(!block)return;
  if(a==="mesRegime")return Meso.chooseRegime(block,i,el);
  if(a==="mesTopics")return Meso.openTopics(block,i,j,el.dataset.field);
  if(a==="mesDay")return Meso.editDay(block,i,j);
  if(a==="mesEvent")return Calendar.edit(null,microDate(block.from,i*7+j),block.age,block.teamId);
  if(a==="mesMicro")return Planning.edit("micro",null,false,false,{block,index:i});
  return conf("Заполнить свободные дни?","Добавим темы, режим и примеры упражнений. Сохраним ваши записи, матчи и выходные.","Заполнить",async()=>{
    if(!S.meso.includes(block))return;
    const copy=cl(block);
    Meso.populate(copy);copy.upd=Date.now();
    if(await Calendar.commit({...S,meso:S.meso.map(x=>x===block?copy:x)}))render(1);
  });
}
if(a==="mcSlot" || a==="mcSecond" || a==="mcRemove"){
  m=S.micro.find(x=>x.id===id);if(!m?.days[i])return;
  if(a==="mcSlot")return Cycles.select(m,i,+el.dataset.slot);
  return Cycles.toggle(m,i,a==="mcRemove");
}
if(a=="mcfill" || a=="mcdaynew" || a=="mctasks" || a=="dayGoals" || a=="mcevent"){
  m=S.micro.find(x=>x.id===id);if(!m)return;
  if(a=="mcfill")return Cycles.fill(m);
  if(!m.days[i])return;
  if(a=="dayGoals")return Cycles.chooseGoals(m,i);
  if(a=="mcevent")return Calendar.edit(null,m.days[i].date,m.age,m.teamId);
  return Cycles.dayTasks(m,i,el.dataset.doc);
}
if(a=="mtransfer"){
  m=S.meso.find(x=>x.id===id);
  if(m)Cycles.transfer(m,i);
  return;
}
/* --- редактор схем --- */
if(a=="e-tool"){E.tool=el.dataset.t;E.sel=null;
if(IK.indexOf(E.tool)>=0){E.size=toolSize(E.tool);E.c=E.tool=="cone"?OR:E.tool=="ladder"?YL:E.tool=="barrier"?RD:GY}
rail();eui();paint();return}
if(a=="e-col"){E.c=el.dataset.c;if(E.sel){push();E.sel.c=E.c}rail();eui();paint();return}
if(a=="e-col2"){E.c2=el.dataset.c;if(E.sel&&E.sel.t=="i"){push();E.sel.c2=E.c2}rail();eui();paint();return}
if(a=="e-snap"){E.snap=!E.snap;eui();return}
if(a=="e-rl"||a=="e-rr"){j=a=="e-rl"?-15:15;
if(E.sel){push();E.sel.r=((E.sel.r||0)+j+360)%360}else E.rot=(E.rot+j+360)%360;eui();paint();return}
if(a=="e-flip"){push();Pitch.rotate(E.dr);fit();eui();return}
if(a=="e-undo" || a=="e-redo"){historyStep(a=="e-redo");return}
if(a=="e-clear"){if(E.dr.shapes.length){push();E.dr.shapes=[];E.sel=null;eui();paint();toast("Очищено — Ctrl+Z вернёт","info")}return}
if(a=="e-del"){if(E.sel){push();E.dr.shapes=E.dr.shapes.filter(function(s2){return s2!=E.sel});E.sel=null;eui();paint()}return}
if(a=="e-cancel"){
  if(!E.ch || window.confirm("Отменить изменения схемы?"))eclose(false);
  return;
}
if(a=="e-ok"){eclose(true);return}
});

/* ---------- ВВОД ТЕКСТА (автосохранение без перерисовки) ---------- */
document.addEventListener("input",function(e){var t=e.target,b=t.dataset.b,k,d,c,p,x,m,g,dy,w;
if(t.id==="draftStage"){U.draft.stage=t.value;Priorities.refresh(U.draft);return}
if(t.matches("[data-library-filter]")){filterLibrary(t);return}
if(t.id=="q"){U.q=t.value;U.view=null;g=$("#dg");if(g)g.innerHTML=grid();return}
if(!b)return;k=b.split("|");
function st(o,pa,v){var pp=pa.split("."),y=o,i;for(i=0;i<pp.length-1;i++)y=y[pp[i]];y[pp[pp.length-1]]=v}
if(k[0]==="draft"){TopicUI.editTask(t,U.draft,k[1]);return}
if(k[0]=="s"){d=doc();if(!d)return;
if(k[1].startsWith("prepTasks."))TopicUI.editTask(t,d,k[1].split(".")[1]);
else st(d,k[1],t.value);
if(k[1]==="stage")Priorities.refresh(d);
if(k[1]==="date" || k[1]==="age"){
  const old=$("#app .meso-hint"),link=$("#app .plan-link");
  old?.remove();link?.remove();
  $("#app .dt").insertAdjacentHTML("afterend",Sessions.banner(d));
}
Sessions.refresh();
autos();return}
if(k[0]=="r"){d=doc();if(!d)return;p=d.roster.filter(function(y){return y.pid==k[1]})[0];if(p){p[k[2]]=t.value;autos()}return}
if(k[0]=="c"){d=doc();if(!d)return;c=d.cards.filter(function(y){return y.id==k[1]})[0];if(c){st(c,k[2],t.value);autos()}return}
if(k[0]=="p"){p=S.players.filter(function(y){return y.id==k[1]})[0];if(p){p[k[2]]=t.value;autos()}return}
if(k[0]=="e"){x=S.ex.filter(function(y){return y.id==k[1]})[0];if(x){st(x,k[2],t.value);autos()}return}
if(k[0]=="club"){if(Array.isArray(S.club[k[1]]))S.club[k[1]]=t.value.split(",").map(function(s2){return s2.trim()}).filter(Boolean);else S.club[k[1]]=t.value;autos();return}
if(k[0]=="mg"){m=S.micro.filter(function(y){return y.id==k[1]})[0];if(m&&m.goals[+k[2]]){m.goals[+k[2]].t=t.value;Sessions.refresh();autos()}return}
if(k[0]=="mi"){if(t.tagName==="SELECT")return;m=S.micro.filter(function(y){return y.id==k[1]})[0];if(!m)return;
if(k[2]==="weekNo"){
  if(!t.value || !t.validity.valid)return;
  m.weekNo=t.valueAsNumber;
  for(const field of $$('[data-b="mi|'+m.id+'|weekNo"]'))if(field!==t)field.value=t.value;
}else if(k[2]=="d" || k[2]==="second"){
  dy=Sessions.at(m,+k[3],k[2]==="second"?1:0).s;
  if(dy)Sessions.write(dy,k[4],t.value);
}
else m[k[2]]=t.value;
if(k[2]==="weekNo" || k[2]==="name")$("#microTitle").textContent=m.name+" · №"+m.weekNo;
Sessions.refresh();autos();return}
if(k[0]=="me"){m=S.meso.filter(function(y){return y.id==k[1]})[0];if(!m)return;
if(k[2]=="w"){w=m.weeks[+k[3]];if(w)Meso.writeWeek(w,k[4],t.value)}else m[k[2]]=t.value;
m.upd=Date.now();autos()}});

/* ---------- ИЗМЕНЕНИЯ (селекты и чекбоксы) ---------- */
document.addEventListener("change",function(e){var t=e.target,k,d,r,m,tr,ix,tb,cl2,mc2,o2,other,dy,w;
if(t.dataset.activity){
  m=S.micro.find(x=>x.id===t.dataset.id);if(!m)return;
  const i=+t.dataset.i,ctx=Sessions.at(m,i,Cycles.active(m,i)),key=t.dataset.activity;
  ctx.s[key+"Ref"]=t.value;
  ctx.s[key]=t.value?Sessions.value(ctx,key):"";
  m.upd=Date.now();save();render(1);return;
}
if(t.dataset.c=="sort"){U.sort=t.value;U.view=null;render(1);return}
if(t.dataset.c=="age"){U.age=t.value;U.view=null;render(1);return}
if(t.dataset.c=="sel"){if(t.checked)U.sel[t.dataset.id]=1;else delete U.sel[t.dataset.id];render(1);return}
if(t.dataset.k){k=t.dataset.k.split("|");if(k[0]!="r")return;
d=doc();if(!d)return;r=d.roster.filter(function(x){return x.pid==k[1]})[0];if(!r)return;
r[k[2]]=t.checked;tr=t.closest("tr");
if(k[2]=="was"&&t.checked){r.not=false;o2=tr&&tr.querySelector('[data-k="r|'+k[1]+'|not"]');if(o2)o2.checked=false}
if(k[2]=="not"&&t.checked){r.was=false;o2=tr&&tr.querySelector('[data-k="r|'+k[1]+'|was"]');if(o2)o2.checked=false}
if(k[2]=="t1"||k[2]=="t2"){other=k[2]=="t1"?"t2":"t1";
if(t.checked){r[other]=false;o2=tr&&tr.querySelector('[data-k="r|'+k[1]+"|"+other+'"]');if(o2){o2.checked=false;o2.parentNode.className=""}}
t.parentNode.className=t.checked?k[2]:""}
autos();return}
var b=t.dataset.b;if(!b)return;k=b.split("|");
if(k[0]==="mi" && k[2]==="weekNo"){
  m=S.micro.find(y=>y.id===k[1]);
  if(m)t.value=m.weekNo;
  return;
}
if(k[0]==="mf"){
  m=S.micro.find(y=>y.id===k[1]);
  if(!m)return;
  if(!t.value || !t.validity.valid){t.value=m.from;return}
  Cycles.redatePlan(m,t.value);return;
}
if(t.tagName!=="SELECT")return;
if(k[0]=="mi"){m=S.micro.filter(function(x){return x.id==k[1]})[0];if(!m)return;
if(k[2]==="d" || k[2]==="second"){
  dy=Sessions.at(m,+k[3],k[2]==="second"?1:0).s;if(!dy)return;
  dy[k[4]]=t.value||null;
}else{
  m[k[2]]=t.value;
  if(k[2]==="age"){m.days.forEach(unlinkDay);delete m.taskSource}
}
m.upd=Date.now();save();render(1);return}
if(k[0]=="me"){m=S.meso.filter(function(x){return x.id==k[1]})[0];if(!m)return;
if(k[2]=="w"){w=m.weeks[+k[3]];if(w)w[k[4]]=t.value||null}else m[k[2]]=t.value;save();render(1)}});

/* ---------- ФАЙЛ ИМПОРТА ---------- */
$("#file").addEventListener("change",function(e){var f=e.target.files[0];e.target.value="";if(f)imp(f)});

/* ---------- ПЕРЕТАСКИВАНИЕ КАРТОЧЕК ---------- */
document.addEventListener("dragstart",function(e){var el=e.target.closest("[data-dc]");if(!el)return;
U.drag=el.dataset.dc;e.dataTransfer.setData("text/plain",U.drag);e.dataTransfer.effectAllowed="move";el.style.opacity=".4"});
document.addEventListener("dragend",function(){$$("[data-dc]").forEach(function(x){x.style.opacity="";x.style.outline=""});U.drag=null});
document.addEventListener("dragover",function(e){if(!U.drag)return;var z=e.target.closest("[data-dc]");if(!z)return;
e.preventDefault();e.dataTransfer.dropEffect="move";$$("[data-dc]").forEach(function(x){x.style.outline=""});z.style.outline="2px dashed #1436c8"});
document.addEventListener("drop",function(e){if(!U.drag)return;var z=e.target.closest("[data-dc]");if(!z)return;
e.preventDefault();var d=doc();if(!d)return;
var i=d.cards.map(function(c){return c.id}).indexOf(U.drag),j=d.cards.map(function(c){return c.id}).indexOf(z.dataset.dc);
if(i<0||j<0||i==j)return;var c=d.cards.splice(i,1)[0];d.cards.splice(j,0,c);U.drag=null;save();render(1);toast("Порядок карточек изменён")});

/* ---------- КЛАВИАТУРА ---------- */
document.addEventListener("keydown",function(e){
var ty=/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName),m=e.ctrlKey||e.metaKey,K,s;
if(E.on){
if(m&&["z","y"].includes(e.key.toLowerCase())){
  e.preventDefault();historyStep(e.shiftKey || e.key.toLowerCase()==="y");return;
}
if(e.key==="Escape"){e.preventDefault();eclose(true);return}
if(ty)return;
if((e.key=="Delete"||e.key=="Backspace")&&E.sel){e.preventDefault();push();E.dr.shapes=E.dr.shapes.filter(function(x){return x!=E.sel});E.sel=null;eui();paint();return}
if(E.sel){
if(e.key=="["||e.key=="]"){e.preventDefault();push();E.sel.r=((E.sel.r||0)+(e.key=="["?-15:15)+360)%360;eui();paint();return}
if(e.key=="+"||e.key=="="){e.preventDefault();push();scaleS(E.sel,1.12);eui();paint();return}
if(e.key=="-"){e.preventDefault();push();scaleS(E.sel,1/1.12);eui();paint();return}
if(e.key.indexOf("Arrow")==0){e.preventDefault();s=e.shiftKey?10:2;push();
mv(E.sel,e.key=="ArrowLeft"?-s:e.key=="ArrowRight"?s:0,e.key=="ArrowUp"?-s:e.key=="ArrowDown"?s:0);eui();paint();return}}
K={v:"cur",p:"p",l:"l",d:"d",a:"a",r:"r",o:"e",t:"t",s:"txt",x:"era",b:"ball",c:"cone",f:"player",m:"mannequin",g:"goalM",w:"ladder",h:"barrier",k:"pole"};
if(!m&&K[e.key.toLowerCase()]){E.tool=K[e.key.toLowerCase()];E.sel=null;if(IK.indexOf(E.tool)>=0)E.size=toolSize(E.tool);rail();eui();paint()}
return}
if($("#modal").children.length){
  if(e.key==="Escape" && !e.repeat && !$("dialog[open]") && !$("#modal [inert]")){
    e.preventDefault();
    $("#modal button[data-a=mclose]")?.click();
  }
  return;
}
if(m&&e.key.toLowerCase()=="p"&&rt().p=="doc"){e.preventDefault();pdf(rt().id)}});

/* ---------- ТЕМА И ЗАПУСК ---------- */
function theme(){document.documentElement.dataset.theme=S.set.theme;
$("#themeBtn").innerHTML=ic(S.set.theme=="light"?"moon":"sun")}
$("#logoIco").innerHTML=ic("logo");
$("#newBtn").innerHTML=ic("plus","i s")+'<span class="bt">Новое занятие</span>';
document.title=RELEASE.title;
$("#footIco").innerHTML=ic("ball","i s")+" "+es(RELEASE.title);
$("#nav").innerHTML=[["docs","board","Тренировки"],["calendar","calendar","Календарь"],["matches","ball","Матчи"],["micro","clock","Микроциклы"],["meso","lib","Мезоциклы"],["annual","calendar","Годовой план"],["club","users","Состав"],["lib","board","Упражнения"],["set","set","Настройки"]].map(function(n){
return '<a href="#'+n[0]+'" aria-label="'+n[2]+'" data-n="'+n[0]+'">'+ic(n[1],"i s")+"<span>"+n[2]+"</span></a>"}).join("");
$("#edIco").innerHTML=ic("pitch","i l");
$("#pitchIcon").innerHTML=ic("pitch","i s");
$("#pitchBtn").innerHTML=Object.entries(Pitch.names).map(([id,name])=>
  '<option value="'+id+'">'+name+'</option>').join("");
$("#flipBtn").title="Повернуть схему на 90°";
$("#flipBtn").innerHTML=ic("rot","i s")+'<span class="bt">Поворот поля</span>';
$("#undoBtn").innerHTML=ic("undo");$("#undoBtn").title="Отменить (Ctrl+Z)";
$("#redoBtn").innerHTML=ic("redo");$("#redoBtn").title="Повторить (Ctrl+Y)";
$("#clearBtn").innerHTML=ic("clear");$("#clearBtn").title="Очистить холст";
$("#cancelBtn").innerHTML=ic("x","i s")+'<span class="bt">Отмена</span>';
$("#okBtn").innerHTML=ic("check","i s")+"Готово";
for(const [id,icon,label] of [["rlBtn","rl","Повернуть влево на 15°"],["rrBtn","rr","Повернуть вправо на 15°"]]){
  const button=$("#"+id);
  button.innerHTML=ic(icon);
  button.title=label;
  button.setAttribute("aria-label",label);
}
$("#delBtn").innerHTML=ic("trash");$("#delBtn").title="Удалить (Del)";
bootLoad().then(function(st){
  S=st;
  theme();
  render();
  var missing=missingLinks(S);
  if(missing)toast("Не найдены записи для "+missing+" привязок. Проверьте циклы.","err");
  dailyBackup(S).then(storageBadge).catch(function(){
    toast("Не удалось создать ежедневную автокопию. Скачайте копию в настройках.","err");
  });
  if(typeof CB_CLOUD!=="undefined")CB_CLOUD.init();
  if(typeof GitBackup!=="undefined")GitBackup.init();
},function(){
  $("#app").innerHTML='<div class="pn" role="alert"><h2>Не удалось открыть данные</h2>'+
    '<p>Проверьте доступ к хранилищу и версию приложения. Данные в браузере не заменены. Не очищайте хранилище.</p></div>';
});
addEventListener("resize",editorViewport);
