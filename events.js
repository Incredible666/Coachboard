/* ============================================================
   CoachBoard v0.5 · файл 10 (ПОСЛЕДНИЙ): events.js (ИСПРАВЛЕНО)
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
d=doc(),c,m,n,ix,rm,f,v,p,q,e2,j,nn,rv,mo,dy,dc,k,f2,fin;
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
if(a=="mbg"){if(ev.target==el && !$("#planForm"))mclose();return}
if(a=="mclose"){mclose();if(U.lib){U.lib=null;render(1)}return}
if(a=="cfyes"){f=U.cf;U.cf=null;mclose();if(f)f();return}
if(a=="tclose"){tclose(id);return}
if(a=="undo"){f=U.tc[id];tclose(id);if(f)f();return}
if(a=="ay"){U.year=el.dataset.y?+el.dataset.y:null;U.month=null;render(1);return}
if(a=="am"){mo=+el.dataset.m;U.month=U.month==mo?null:mo;render(1);return}
if(a=="aclear"){U.year=null;U.month=null;render(1);return}
if(a==="topics"){TopicUI.open(el.dataset.list,id);return}
if(a==="transferTasks" && d){TopicUI.transferTasks(d);return}
if(a==="taskTopics"){TopicUI.open(id?"docs":"draft",id,el.dataset.kind);return}
if(a==="annualAdd" || a==="annualEdit"){Planning.edit("annual",id);return}
if(a==="annualDel"){Planning.removePlan(id);return}
if(a=="newdoc"){newDoc();return}
if(a=="dcreate"){n=mkDoc($("#nd").value||td(),$("#na").value,$("#nm").value,$("#nl").value,[],$("#np").value,$("#nt").value);
n.themeIds=U.draft.themeIds;n.prepTasks=U.draft.prepTasks;S.docs.unshift(n);save();mclose();location.hash="#doc/"+n.id;toast("Бланк создан");return}
if(a=="pdf"){pdf(id);return}
if(a=="dexp"){p=S.docs.filter(function(x){return x.id==id})[0];if(p)dl("tz-"+p.date+"-"+p.age+".json",Themes.exportDocs([p]));return}
if(a=="ddup"){p=S.docs.filter(function(x){return x.id==id})[0];if(!p)return;
q=cl(p);q.id=uid();q.upd=Date.now();q.cards.forEach(function(x){x.id=uid()});S.docs.unshift(q);save();render(1);toast("Занятие продублировано");return}
if(a=="ddel"){p=S.docs.filter(function(x){return x.id==id})[0];if(!p)return;
conf("Удалить занятие?",p.age+" · "+sd(p.date),"Удалить",function(){
var relink=detachLinks(S.micro.flatMap(m=>m.days),"docId",p.id);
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
if(a=="cflip"){c=cd();if(c){c.dr=norm(c.dr);c.dr.or=c.dr.or=="h"?"v":"h";save();render(1)}return}
if(a=="draw"){c=cd();if(c)eopen({k:"card",d:d.id,c:c.id},c.title);return}
if(a=="cpick"){pick(id);return}
if(a=="pkuse"){e2=S.ex.filter(function(x){return x.id==id})[0];c=d?d.cards.filter(function(x){return x.id==U.pick})[0]:null;
if(e2&&c){c.desc=e2.desc;c.mu=e2.mu;c.p=cl(e2.p);c.dr=cl(e2.dr);save();mclose();render(1);toast("Карточка заполнена")}return}
if(a=="csave"){c=cd();if(c){e2=cl(c);e2.id=uid();e2.name=c.title+" · "+(c.desc.split("\n")[0]||"упражнение");S.ex.push(e2);save();toast("Сохранено в библиотеку")}return}
if(a=="rowadd"){rowAdd();return}
if(a=="rowuse"){p=S.players.filter(function(x){return x.id==id})[0];
if(p&&d){d.roster.push({pid:p.id,name:p.name,gk:p.gk,was:true,not:false,grp:false,reh:false,inj:false,ill:false,ivn:"",subj:"",t1:false,t2:false});save();mclose();render(1)}return}
if(a=="rownew"){nn=($("#rn").value||"").trim();if(!nn||!d){toast("Введите имя","err");return}
d.roster.push({pid:uid(),name:nn,gk:false,was:true,not:false,grp:false,reh:false,inj:false,ill:false,ivn:"",subj:"",t1:false,t2:false});save();mclose();render(1);return}
if(a=="rowdel"){if(!d)return;i=d.roster.map(function(x){return x.pid}).indexOf(id);if(i<0)return;
rm=d.roster.splice(i,1)[0];save();render(1);
undot("Игрок убран",function(){var dd=S.docs.filter(function(x){return x.id==d.id})[0];if(dd)dd.roster.splice(Math.min(i,dd.roster.length),0,rm)});return}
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
if(a=="explib"){dl("coachboard-lib.json",{format:"cb.lib",v:DATA_VERSION,items:S.ex});return}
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
if(a=="mesnew"){n=newMeso();S.meso.unshift(n);save();location.hash="#meedit/"+n.id;toast("Мезоцикл создан");return}
if(a=="micdup"){m=S.micro.filter(function(x){return x.id==id})[0];if(m){n=cl(m);n.id=uid();n.name=m.name+" (копия)";S.micro.unshift(n);save();render(1);toast("Скопировано")}return}
if(a=="mesdup"){m=S.meso.filter(function(x){return x.id==id})[0];if(m){n=cl(m);n.id=uid();n.name=m.name+" (копия)";S.meso.unshift(n);save();render(1);toast("Скопировано")}return}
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
m.from=microDate(m.from,+el.dataset.v);redate(m);
if(!inPeriod(m.from))U.year=U.month=null;
m.upd=Date.now();
m.weekNo=Math.max(1,(Number(m.weekNo)||1)+(+el.dataset.v>0?1:-1));save();render(1);toast("Неделя сдвинута");return}
if(a=="mcfill"){m=S.micro.filter(function(x){return x.id==id})[0];if(!m)return;k=0;
m.days.forEach(function(dd){dc=S.docs.filter(function(x){return x.id==dd.docId})[0];if(!dc)return;k++;
dd.place=dc.place||dd.place;dd.time=dc.time||dd.time;
dd.tasks=Themes.taskLines(dc).map(function(t,j2){return (j2+1)+". "+t}).join("\n")||dd.tasks;
dd.pre=dc.pre||dc.pre;dd.md=dc.md||dd.md;dd.magnitude=dc.load||dd.magnitude;dd.nature=dc.regime||dd.nature;
dd.volume=dc.cards.reduce(function(s2,c2){return s2+(parseInt(c2.p.total)||0)},0)+"'"});
save();render(1);toast(k?"Заполнено из "+k+" конспектов":"Нет привязанных конспектов",k?"ok":"err");return}
if(a=="mcdaynew"){m=S.micro.filter(function(x){return x.id==id})[0];if(!m||!m.days[i])return;dy=m.days[i];
if(dy.magnitude=="Выходной"||dy.magnitude=="Игра"){toast("Для этого дня задан «"+dy.magnitude+"»","err");return}
n=mkDoc(dy.date,m.age,dy.md,dy.magnitude!="–"?dy.magnitude:"Высокая",
dy.tasks!="–"?dy.tasks.split("\n").map(function(s2){return s2.replace(/^\d+\.\s*/,"")}):[],
dy.place!="–"?dy.place:null,dy.time!="–"?dy.time:null);
n.pre=dy.pre!="–"?dy.pre:"";S.docs.unshift(n);dy.docId=n.id;save();location.hash="#doc/"+n.id;
toast("Конспект создан и привязан к "+dy.wd);return}
if(a=="mweekadd"){m=S.meso.filter(function(x){return x.id==id})[0];if(m){m.weeks.push({name:"Неделя "+(m.weeks.length+1),focus:"",load:"Средняя",microId:null});save();render(1)}return}
if(a=="mweekdel"){m=S.meso.filter(function(x){return x.id==id})[0];if(m&&m.weeks[i]!==undefined){rm=m.weeks.splice(i,1)[0];save();render(1);undot("Неделя удалена",function(){m.weeks.splice(i,0,rm)})}return}
/* --- редактор схем --- */
if(a=="e-tool"){E.tool=el.dataset.t;E.sel=null;
if(IK.indexOf(E.tool)>=0){E.size=INV[E.tool].ds;E.c=E.tool=="cone"?OR:E.tool=="ladder"?YL:E.tool=="barrier"?RD:GY}
rail();eui();paint();return}
if(a=="e-col"){E.c=el.dataset.c;if(E.sel){push();E.sel.c=E.c}rail();eui();paint();return}
if(a=="e-col2"){E.c2=el.dataset.c;if(E.sel&&E.sel.t=="i"){push();E.sel.c2=E.c2}rail();eui();paint();return}
if(a=="e-snap"){E.snap=!E.snap;eui();return}
if(a=="e-rl"||a=="e-rr"){j=a=="e-rl"?-15:15;
if(E.sel){push();E.sel.r=((E.sel.r||0)+j+360)%360}else E.rot=(E.rot+j+360)%360;eui();paint();return}
if(a=="e-pitch"){push();E.dr.pitch=!E.dr.pitch;eui();paint();return}
if(a=="e-flip"){push();E.dr.or=E.dr.or=="h"?"v":"h";
E.dr.shapes.forEach(function(s2){var t2;
if(s2.t=="p")s2.p.forEach(function(q2){t2=q2.x;q2.x=q2.y;q2.y=t2});
else if(s2.a){t2=s2.a[0];s2.a[0]=s2.a[1];s2.a[1]=t2;t2=s2.b[0];s2.b[0]=s2.b[1];s2.b[1]=t2}
else if(s2.w2!==undefined){t2=s2.x;s2.x=s2.y;s2.y=t2;t2=s2.w2;s2.w2=s2.h2;s2.h2=t2}
else{t2=s2.x;s2.x=s2.y;s2.y=t2}
s2.r=((s2.r||0)+90)%360});
fit();eui();paint();return}
if(a=="e-undo"){if(E.un.length){E.re.push(JSON.stringify(E.dr));E.dr=JSON.parse(E.un.pop());E.sel=null;eui();paint()}return}
if(a=="e-redo"){if(E.re.length){E.un.push(JSON.stringify(E.dr));E.dr=JSON.parse(E.re.pop());E.sel=null;eui();paint()}return}
if(a=="e-clear"){if(E.dr.shapes.length){push();E.dr.shapes=[];E.sel=null;eui();paint();toast("Очищено — Ctrl+Z вернёт","info")}return}
if(a=="e-del"){if(E.sel){push();E.dr.shapes=E.dr.shapes.filter(function(s2){return s2!=E.sel});E.sel=null;eui();paint()}return}
if(a=="e-cancel"){fin=function(){eclose();render(1);if(U.lib)ledit(U.lib)};
if(E.ch){if(window.confirm("Отменить изменения схемы?"))fin()}else fin();return}
if(a=="e-ok"){setT(cl(E.dr));save();eclose();render(1);if(U.lib)ledit(U.lib);toast("Схема сохранена");return}});

/* ---------- ВВОД ТЕКСТА (автосохранение без перерисовки) ---------- */
document.addEventListener("input",function(e){var t=e.target,b=t.dataset.b,k,d,c,p,x,m,g,dy,w;
if(t.id=="q"){U.q=t.value;U.view=null;g=$("#dg");if(g)g.innerHTML=grid();return}
if(!b)return;k=b.split("|");
function st(o,pa,v){var pp=pa.split("."),y=o,i;for(i=0;i<pp.length-1;i++)y=y[pp[i]];y[pp[pp.length-1]]=v}
if(k[0]==="draft"){TopicUI.editTask(t,U.draft,k[1]);return}
if(k[0]=="s"){d=doc();if(!d)return;
if(k[1].startsWith("prepTasks."))TopicUI.editTask(t,d,k[1].split(".")[1]);
else st(d,k[1],t.value);
autos();return}
if(k[0]=="r"){d=doc();if(!d)return;p=d.roster.filter(function(y){return y.pid==k[1]})[0];if(p){p[k[2]]=t.value;autos()}return}
if(k[0]=="c"){d=doc();if(!d)return;c=d.cards.filter(function(y){return y.id==k[1]})[0];if(c){st(c,k[2],t.value);autos()}return}
if(k[0]=="p"){p=S.players.filter(function(y){return y.id==k[1]})[0];if(p){p[k[2]]=t.value;autos()}return}
if(k[0]=="e"){x=S.ex.filter(function(y){return y.id==k[1]})[0];if(x){st(x,k[2],t.value);autos()}return}
if(k[0]=="club"){if(Array.isArray(S.club[k[1]]))S.club[k[1]]=t.value.split(",").map(function(s2){return s2.trim()}).filter(Boolean);else S.club[k[1]]=t.value;autos();return}
if(k[0]=="mg"){m=S.micro.filter(function(y){return y.id==k[1]})[0];if(m&&m.goals[+k[2]]){m.goals[+k[2]].t=t.value;autos()}return}
if(k[0]=="mi"){m=S.micro.filter(function(y){return y.id==k[1]})[0];if(!m)return;
if(k[2]==="weekNo"){
  if(!t.value || !t.validity.valid)return;
  m.weekNo=t.valueAsNumber;
  for(const field of $$('[data-b="mi|'+m.id+'|weekNo"]'))if(field!==t)field.value=t.value;
}else if(k[2]=="d"){dy=m.days[+k[3]];if(dy)dy[k[4]]=t.value}
else m[k[2]]=t.value;
if(k[2]==="weekNo" || k[2]==="name")$("#microTitle").textContent=m.name+" · №"+m.weekNo;
autos();return}
if(k[0]=="me"){m=S.meso.filter(function(y){return y.id==k[1]})[0];if(!m)return;
if(k[2]=="w"){w=m.weeks[+k[3]];if(w)w[k[4]]=t.value}else m[k[2]]=t.value;autos()}});

/* ---------- ИЗМЕНЕНИЯ (селекты и чекбоксы) ---------- */
document.addEventListener("change",function(e){var t=e.target,k,d,r,m,tr,ix,tb,cl2,mc2,o2,other,dy,w;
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
  if(!t.value){t.value=m.from;return}
  m.from=t.value;
  if(!inPeriod(m.from))U.year=U.month=null;
  redate(m);
  m.upd=Date.now();
  save();render(1);return;
}
if(t.tagName!=="SELECT")return;
if(k[0]=="mi"){m=S.micro.filter(function(x){return x.id==k[1]})[0];if(!m)return;
if(k[2]=="d"){dy=m.days[+k[3]];if(!dy)return;dy[k[4]]=t.value||null;
if(k[4]=="magnitude"){tb=t.closest("table");ix=+k[3]+1;cl2=dayCls(dy.magnitude);
if(tb)[].slice.call(tb.rows).forEach(function(row){var cell=row.cells[ix];
if(cell&&cell.className.indexOf("mc-lab")<0){cell.classList.remove("mc-doff","mc-dgame");if(cl2)cell.classList.add(cl2)}});
t.classList.remove("mc-off","mc-game");mc2=magCls(dy.magnitude);if(mc2)t.classList.add(mc2);save();return}}
else m[k[2]]=t.value;save();render(1);return}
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
if(m&&e.key.toLowerCase()=="z"){e.preventDefault();
if(e.shiftKey){if(E.re.length){E.un.push(JSON.stringify(E.dr));E.dr=JSON.parse(E.re.pop());E.sel=null;eui();paint()}}
else if(E.un.length){E.re.push(JSON.stringify(E.dr));E.dr=JSON.parse(E.un.pop());E.sel=null;eui();paint()}return}
if(m&&e.key.toLowerCase()=="y"){e.preventDefault();if(E.re.length){E.un.push(JSON.stringify(E.dr));E.dr=JSON.parse(E.re.pop());E.sel=null;eui();paint()}return}
if(ty)return;
if((e.key=="Delete"||e.key=="Backspace")&&E.sel){e.preventDefault();push();E.dr.shapes=E.dr.shapes.filter(function(x){return x!=E.sel});E.sel=null;eui();paint();return}
if(E.sel){
if(e.key=="["||e.key=="]"){e.preventDefault();push();E.sel.r=((E.sel.r||0)+(e.key=="["?-15:15)+360)%360;eui();paint();return}
if(e.key=="+"||e.key=="="){e.preventDefault();push();scaleS(E.sel,1.12);eui();paint();return}
if(e.key=="-"){e.preventDefault();push();scaleS(E.sel,1/1.12);eui();paint();return}
if(e.key.indexOf("Arrow")==0){e.preventDefault();s=e.shiftKey?10:2;push();
mv(E.sel,e.key=="ArrowLeft"?-s:e.key=="ArrowRight"?s:0,e.key=="ArrowUp"?-s:e.key=="ArrowDown"?s:0);eui();paint();return}}
if(e.key=="Escape"){e.preventDefault();setT(cl(E.dr));save();eclose();render(1);if(U.lib)ledit(U.lib);return}
K={v:"cur",p:"p",l:"l",d:"d",a:"a",r:"r",o:"e",t:"t",s:"txt",x:"era",b:"ball",c:"cone",f:"player",m:"mannequin",g:"goalM",w:"ladder",h:"barrier",k:"pole"};
if(!m&&K[e.key.toLowerCase()]){E.tool=K[e.key.toLowerCase()];E.sel=null;if(IK.indexOf(E.tool)>=0)E.size=INV[E.tool].ds;rail();eui();paint()}
return}
if(e.key=="Escape"&&$("#modal").children.length){mclose();if(U.lib){U.lib=null;render(1)}}
if(m&&e.key.toLowerCase()=="p"&&rt().p=="doc"){e.preventDefault();pdf(rt().id)}});

/* ---------- ТЕМА И ЗАПУСК ---------- */
function theme(){document.documentElement.dataset.theme=S.set.theme;
$("#themeBtn").innerHTML=ic(S.set.theme=="light"?"moon":"sun")}
$("#logoIco").innerHTML=ic("logo");
$("#newBtn").innerHTML=ic("plus","i s")+'<span class="bt">Новое занятие</span>';
$("#footIco").innerHTML=ic("ball","i s")+" CoachBoard v0.8 · планирование тренировок";
$("#nav").innerHTML=[["docs","board","Тренировки"],["micro","clock","Микроциклы"],["meso","lib","Мезоциклы"],["annual","calendar","Годовой план"],["club","users","Состав"],["lib","board","Упражнения"],["set","set","Настройки"]].map(function(n){
return '<a href="#'+n[0]+'" aria-label="'+n[2]+'" data-n="'+n[0]+'">'+ic(n[1],"i s")+"<span>"+n[2]+"</span></a>"}).join("");
$("#edIco").innerHTML=ic("pitch","i l");
$("#pitchBtn").innerHTML=ic("pitch","i s")+'<span class="bt">Поле</span>';
$("#flipBtn").innerHTML=ic("rot","i s")+'<span class="bt">Поворот поля</span>';
$("#undoBtn").innerHTML=ic("undo");$("#undoBtn").title="Отменить (Ctrl+Z)";
$("#redoBtn").innerHTML=ic("redo");$("#redoBtn").title="Повторить (Ctrl+Y)";
$("#clearBtn").innerHTML=ic("clear");$("#clearBtn").title="Очистить холст";
$("#cancelBtn").innerHTML=ic("x","i s")+'<span class="bt">Отмена</span>';
$("#okBtn").innerHTML=ic("check","i s")+"Готово";
$("#rlBtn").innerHTML=ic("rl","i s");$("#rlBtn").title="−15°";
$("#rrBtn").innerHTML=ic("rr","i s");$("#rrBtn").title="+15°";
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
},function(){
  $("#app").innerHTML='<div class="pn" role="alert"><h2>Не удалось открыть данные</h2>'+
    '<p>Проверьте доступ к хранилищу и версию приложения. Данные в браузере не заменены. Не очищайте хранилище.</p></div>';
});
addEventListener("resize",function(){if(E.on)fit()});
