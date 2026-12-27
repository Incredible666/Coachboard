/* ============================================================
   CoachBoard v0.5 · файл 9: editor.js
   Интерактивный редактор схем: холст, инструменты, инвентарь,
   поворот/масштаб любого объекта, undo/redo, стилус с нажимом.
   Зависит от: core.js, draw.js, data.js, forms.js, views.js
   ============================================================ */
"use strict";

/* ---------- ИНСТРУМЕНТЫ ----------
   id совпадает с типом фигуры: p/l/d/a/r/e/t, плюс cur/txt/era
   и ключи инвентаря из IK. */
var DT=[["cur","cur","Выбор: тяните объект. Зелёная ручка — поворот, голубая — размер."],
["p","pen","Перо: у стилуса толщина зависит от нажима."],
["l","line","Линия: тяните от точки к точке."],
["d","dash","Пунктир — передача без мяча."],
["a","arrow","Стрелка — направление движения."],
["r","rect","Зона. Shift — квадрат."],
["e","ell","Эллипс. Shift — круг."],
["t","tri","Треугольник — ориентир."],
["txt","txt","Подпись: клик — текст (метры)."],
["era","era","Ластик: проведите по объекту."]];

/* ---------- СОСТОЯНИЕ РЕДАКТОРА ---------- */
var E={on:0,tg:null,dr:null,tool:"cur",c:BL,c2:BL,w:3,size:1,rot:0,num:"",snap:0,
sel:null,un:[],re:[],g:null,pid:null,raf:0,sc:1,ch:0,adj:0,rel:1,last:null};
var cv=$("#cv"),cx=cv.getContext("2d");

/* ---------- ПАНЕЛЬ ИНСТРУМЕНТОВ И ПАЛИТРЫ ---------- */
function rail(){
$("#tools").innerHTML=DT.map(function(t){
return '<button class="tool'+(E.tool==t[0]?" on":"")+'" data-a="e-tool" data-t="'+t[0]+'" title="'+t[2]+'">'+ic(t[1],"i l")+"</button>"}).join("")+
'<div class="sep">ИНВЕНТАРЬ</div>'+
IK.map(function(k){
return '<button class="tool'+(E.tool==k?" on":"")+'" data-a="e-tool" data-t="'+k+'" title="'+INV[k].n+'">'+
prev(k,k=="cone"?OR:k=="ladder"?YL:k=="barrier"?RD:GY,E.c2)+
'<span class="lb">'+INV[k].n.split(" ")[0]+"</span></button>"}).join("");
$("#swatches").innerHTML=[[BL,"Синий"],[RD,"Красный"],["#111111","Чёрный"],[OR,"Оранжевый"],[YL,"Жёлтый"],["#25c39a","Зелёный"]].map(function(c){
return '<button class="sw'+(E.c==c[0]?" on":"")+'" style="background:'+c[0]+'" data-a="e-col" data-c="'+c[0]+'" title="'+c[1]+'"></button>'}).join("");
$("#swatches2").innerHTML=[[BL,"Синяя"],[RD,"Красная"],["#ffffff","Белая"],["#111111","Чёрная"],[YL,"Жёлтая"],["#25c39a","Зелёная"]].map(function(c){
return '<button class="sw'+(E.c2==c[0]?" on":"")+'" style="background:'+c[0]+'" data-a="e-col2" data-c="'+c[0]+'" title="'+c[1]+' футболка"></button>'}).join("")}

/* ---------- ЦЕЛЬ РЕДАКТИРОВАНИЯ ----------
   k:"card" — карточка занятия, k:"ex" — упражнение библиотеки. */
function tgt(){var t=E.tg,d,c;
if(!t)return null;
if(t.k=="ex"){var e=S.ex.filter(function(x){return x.id==t.id})[0];return e?e.dr:null}
d=S.docs.filter(function(x){return x.id==t.d})[0];if(!d)return null;
c=d.cards.filter(function(x){return x.id==t.c})[0];return c?c.dr:null}
function setT(v){var t=E.tg,d,c;
if(!t)return;
if(t.k=="ex"){var e=S.ex.filter(function(x){return x.id==t.id})[0];if(e)e.dr=v;return}
d=S.docs.filter(function(x){return x.id==t.d})[0];if(!d)return;
c=d.cards.filter(function(x){return x.id==t.c})[0];if(c)c.dr=v}

/* ---------- ОТКРЫТЬ / ЗАКРЫТЬ ---------- */
// При увеличении страницы весь редактор должен уместиться в видимой
// части окна, включая кнопки «Готово» и отмены.
function editorViewport(){
  if(!E.on)return;
  const vv=window.visualViewport;
  const style=$("#ed").style;
  if(vv){
    style.transform="translate("+vv.offsetLeft+"px,"+vv.offsetTop+"px) scale("+(1/vv.scale)+")";
    style.width=vv.width*vv.scale+"px";
    style.height=vv.height*vv.scale+"px";
  }
  fit();
}
if(window.visualViewport){
  visualViewport.addEventListener("resize",editorViewport);
  visualViewport.addEventListener("scroll",editorViewport);
}

// После быстрого движения на увеличенном холсте Chrome иногда
// пропускает click. У короткого касания оставляем один источник действия.
for(const button of [$("#okBtn"),$("#cancelBtn"),$("#rlBtn"),$("#rrBtn")]){
  let start;
  button.addEventListener("touchstart",e=>{
    start=e.touches.length===1 ? e.touches[0] : null;
  },{passive:true});
  button.addEventListener("touchend",e=>{
    const t=e.changedTouches[0],r=button.getBoundingClientRect();
    if(!start || !e.cancelable || e.touches.length || t.identifier!==start.identifier ||
       Math.hypot(t.clientX-start.clientX,t.clientY-start.clientY)>8 ||
       t.clientX<r.left || t.clientX>r.right || t.clientY<r.top || t.clientY>r.bottom)return;
    e.preventDefault();
    button.click();
  },{passive:false});
}

function eopen(tg,ti){
  if(E.on)return;
  resetCamera();
  E.tg=tg;
  E.dr=norm(tgt());
  addGoals(E.dr);
  E.pitchBase=null;E.sel=null;E.un=[];E.re=[];E.g=null;E.pid=null;E.ch=0;E.on=1;E.tool="cur";E.last=null;
  history.pushState({drawing:true},"",location.href);
  $("#edTitle").textContent=ti;
  $("#ed").classList.add("on");
  document.body.style.overflow="hidden";
  $("#app").inert=true;
  rail();eui();editorViewport();
}
function eclose(commit,fromHistory=false){
  if(!E.on)return;
  if(commit){
    setT(cl(E.dr));
    save();
  }
  E.on=0;E.g=null;E.pid=null;
  $("#ed").classList.remove("on");
  document.body.style.overflow="";
  $("#app").inert=false;
  if(E.tg.k==="card"){
    // Не пересоздаём конспект и его прокручиваемую область после увеличения.
    const picture=$('.fdr[data-id="'+E.tg.c+'"] svg');
    if(commit && picture)picture.outerHTML=svgOf(E.dr);
  }else{
    render(1);
    if(U.lib)ledit(U.lib);
  }
  if(!fromHistory && history.state?.drawing)history.back();
  if(commit)toast("Схема сохранена");
}
addEventListener("popstate",()=>{
  if(E.on)eclose(true,true);
});
function toolSize(tool){
  return tool==="player"?Pitch.playerSize(E.dr):INV[tool].ds;
}
function historyStep(redo){
  const from=redo?E.re:E.un,to=redo?E.un:E.re;
  if(!from.length)return;
  to.push(JSON.stringify(E.dr));
  E.dr=JSON.parse(from.pop());
  if(E.tool==="player")E.size=toolSize(E.tool);
  E.pitchBase=null;
  E.sel=null;
  eui();fit();
}
$("#pitchBtn").addEventListener("change",event=>{
  if(!E.on || event.target.value===Pitch.type(E.dr))return;
  // При переборе вариантов пересчитываем рисунок от исходного размера.
  // Любая правка объектов сбрасывает эту точку отсчёта через push().
  const base=E.pitchBase || E.dr;
  push();
  E.pitchBase=base;
  E.dr=cl(event.target.value==="blank"?E.dr:base);
  Pitch.change(E.dr,event.target.value);
  if(E.tool==="player")E.size=toolSize(E.tool);
  resetCamera();
  E.sel=null;
  eui();fit();
});
function push(){
// До второго касания сохраняем историю для отмены случайного штриха.
if(touchEdit && E.un===touchEdit.undo)E.un=E.un.slice();
E.pitchBase=null;E.un.push(JSON.stringify(E.dr));if(E.un.length>80)E.un.shift();E.re=[];E.ch=1}

/* ---------- СИНХРОНИЗАЦИЯ ПАНЕЛИ С ВЫДЕЛЕНИЕМ ---------- */
function sync(){var s=E.sel,icn=s&&s.t=="i",
im=!!s||IK.indexOf(E.tool)>=0,
p2=icn?s.k=="player":E.tool=="player";
if(s!==E.last){E.last=s;E.rel=1}
var sv=icn?s.s:(s?E.rel:E.size);
$("#size").value=sv;$("#sizeV").textContent=(+sv).toFixed(2)+"×";
$("#rot").value=Math.round(s?s.r||0:E.rot);$("#rotV").textContent=Math.round(s?s.r||0:E.rot)+"°";
$("#num").value=icn?(s.n||""):E.num;
$("#col").value=s?s.c:E.c;$("#shirt").value=icn?(s.c2||E.c2):E.c2;
$("#gSize").classList.toggle("dis",!im);
$("#gRot").classList.toggle("dis",!im);
$("#gNum").classList.toggle("dis",!p2);
$("#gShirt").classList.toggle("dis",!p2)}
function eui(){$("#undoBtn").disabled=!E.un.length;$("#redoBtn").disabled=!E.re.length;$("#delBtn").disabled=!E.sel;
$("#count").textContent=E.dr.shapes.length+" объектов";
const field=Pitch.type(E.dr);
$("#pitchBtn").value=field;
$("#pitchBtn").parentElement.dataset.short=({blank:"Пустое",full:"Всё",futsal:"40×20"})[field] || Pitch.names[field].split(" ")[0];
$("#snapBtn").classList.toggle("on",!!E.snap);$("#widthV").textContent=E.w;
var t=DT.filter(function(x){return x[0]==E.tool})[0];
$("#hint").innerHTML=E.sel?.a?"Тяните за <b>концы</b>, чтобы менять направление и длину. За <b>середину</b> — чтобы переместить.":E.sel?"<b>"+(E.sel.t=="i"?INV[E.sel.k].n:"Фигура")+"</b> · зелёная ручка — поворот, голубая — размер. <b>[ ]</b> ±15°, <b>+ −</b> размер, стрелки — сдвиг, <b>Del</b>.":t?t[2]:"Клик — поставить объект. <b>Shift</b> — серия.";
cv.className=E.tool=="cur"?"sel":E.tool=="era"?"era":"";sync()}

/* ---------- ХОЛСТ: РАЗМЕР И ОТРИСОВКА ---------- */
// Внутри iframe visualViewport не отражает масштаб внешней страницы.
// Обрабатываем только два пальца, оставляя обычную прокрутку бланка браузеру.
function bindPinch(node,begin){
  let update;
  function pair(touches){
    const [a,b]=touches;
    return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
      distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
  }
  node.addEventListener("touchstart",e=>{
    if(e.touches.length!==2)return;
    e.preventDefault();
    update=begin(pair(e.touches));
  },{passive:false});
  node.addEventListener("touchmove",e=>{
    if(!update || e.touches.length!==2)return;
    e.preventDefault();
    update(pair(e.touches));
  },{passive:false});
  for(const name of ["touchend","touchcancel"])
    node.addEventListener(name,()=>{update=null});
}

function bindSheetZoom(wrapper,previous){
  const sheet=wrapper.querySelector(".fp"),reset=$("#sheetZoom");
  let scale=previous?.scale || 1;
  function showScale(){
    sheet.style.zoom=scale;
    reset.hidden=scale===1;
    reset.textContent=Math.round(100*scale)+"% · Сбросить";
  }
  if(previous){
    showScale();
    wrapper.scrollLeft=previous.left;
  }
  function anchor(start){
    const rect=sheet.getBoundingClientRect(),initial=scale;
    // Относительная позиция сохраняется и при переходе от центрирования
    // бланка к горизонтальной прокрутке.
    const u=(start.x-rect.left)/rect.width,v=(start.y-rect.top)/rect.height;
    return point=>{
      scale=cp(initial*point.distance/start.distance,1,4);
      showScale();
      const r=sheet.getBoundingClientRect();
      wrapper.scrollLeft+=r.left+r.width*u-point.x;
      window.scrollBy(0,r.top+r.height*v-point.y);
    };
  }
  bindPinch(wrapper,anchor);
  reset.onclick=()=>{
    const center={x:innerWidth/2,y:innerHeight/2,distance:scale};
    anchor(center)({...center,distance:1});
  };
}

const stage=$("#stage");
let camera={zoom:1,x:0,y:0},pendingTouch=null,touchEdit=null;
function resetCamera(){
  camera={zoom:1,x:0,y:0};
  pendingTouch=touchEdit=null;
}
function stagePoint(point){
  const r=stage.getBoundingClientRect();
  return {x:((point.x-r.left)/r.width-.5)*stage.clientWidth,
          y:((point.y-r.top)/r.height-.5)*stage.clientHeight};
}
function zoomStage(start){
  // Если первый палец успел начать штрих, отменяем только этот жест.
  pendingTouch=null;
  if(touchEdit){
    const {undo,redo,sel,changed,base,tool}=touchEdit;
    if(E.un!==undo){
      E.dr=JSON.parse(E.un[E.un.length-1]);
      E.un=undo;E.re=redo;E.ch=changed;E.pitchBase=base;
    }
    E.sel=E.dr.shapes[sel] || null;
    E.num=touchEdit.num;E.size=touchEdit.size;
    E.g=null;E.pid=null;touchEdit=null;
    E.tool=tool;rail();eui();paint();
  }
  const initial={...camera},origin=stagePoint(start);
  // С пустого места рядом с полем приближаем центр поля.
  const inside=Math.abs(origin.x-initial.x)<=cv.offsetWidth/2 &&
    Math.abs(origin.y-initial.y)<=cv.offsetHeight/2;
  return point=>{
    const current=stagePoint(point);
    camera.zoom=cp(initial.zoom*point.distance/start.distance,1,5);
    const k=camera.zoom/initial.zoom;
    camera.x=(initial.x-(inside?origin.x:0))*k+current.x-(inside?0:origin.x);
    camera.y=(initial.y-(inside?origin.y:0))*k+current.y-(inside?0:origin.y);
    fit();
  };
}
bindPinch(stage,zoomStage);
function zoomBy(factor){
  const next=cp(camera.zoom*factor,1,5);
  camera.x*=next/camera.zoom;
  camera.y*=next/camera.zoom;
  camera.zoom=next;
  fit();
}
$("#zoomIn").onclick=()=>zoomBy(1.4);
$("#zoomOut").onclick=()=>zoomBy(1/1.4);
$("#zoomFit").onclick=()=>zoomBy(1/camera.zoom);

function fit(){
  if(!E.on)return;
  const [mw,mh]=DIM(E.dr),w=stage.clientWidth-16,h=stage.clientHeight-16;
  if(w<10||h<10)return;
  E.sc=Math.min(w/mw,h/mh)*camera.zoom;
  const cw=Math.floor(mw*E.sc),ch=Math.floor(mh*E.sc);
  const maxX=Math.max(0,(cw-w)/2),maxY=Math.max(0,(ch-h)/2);
  camera.x=cp(camera.x,-maxX,maxX);
  camera.y=cp(camera.y,-maxY,maxY);
  cv.style.left=((stage.clientWidth-cw)/2+camera.x)+"px";
  cv.style.top=((stage.clientHeight-ch)/2+camera.y)+"px";
  cv.style.width=cw+"px";cv.style.height=ch+"px";
  $("#zoomFit").textContent=Math.round(camera.zoom*100)+"%";
  $("#zoomOut").disabled=camera.zoom<=1;
  $("#zoomIn").disabled=camera.zoom>=5;
  paint();
}
// Меняем размер буфера в том же кадре, в котором рисуем поле.
// Иначе между очисткой холста и отрисовкой виден белый прямоугольник.
function resizeBuffer(){
  const [mw,mh]=DIM(E.dr),cw=Math.floor(mw*E.sc),ch=Math.floor(mh*E.sc);
  // Ограничиваем размер буфера на мобильных устройствах.
  const dp=Math.min(devicePixelRatio||1,2,4096/Math.max(cw,ch),Math.sqrt(8000000/(cw*ch)));
  const width=Math.round(cw*dp),height=Math.round(ch*dp);
  if(cv.width!==width)cv.width=width;
  if(cv.height!==height)cv.height=height;
  cx.setTransform(width/mw,0,0,height/mh,0,0);
}
if(window.ResizeObserver)new ResizeObserver(function(){fit()}).observe($("#stage"));
function paint(){if(E.raf)return;
E.raf=requestAnimationFrame(function(){E.raf=0;if(!E.on)return;
resizeBuffer();
scene(cx,E.dr,E.sel,E.g?E.g.tmp:null,E.sc)})}
function pos(e){var r=cv.getBoundingClientRect(),m=DIM(E.dr);
return{x:cp((e.clientX-r.left)*m[0]/r.width,0,m[0]),y:cp((e.clientY-r.top)*m[1]/r.height,0,m[1])}}
function prs(e){return e.pointerType=="pen"?cp(e.pressure||.5,.05,1):.5}
function near(p,q){return Math.hypot(p.x-q.x,p.y-q.y)<16}

// На узком холсте линия может быть тоньше пикселя. При промахе пальцем
// ищем ближайший отрезок, не перехватывая нажатия на другие объекты.
function nearestSegment(p){
  let nearest=null,limit=14/E.sc;
  for(const s of E.dr.shapes){
    if(!s.a)continue;
    const {a,b}=endpoints(s);
    const distance=dseg(p.x,p.y,a.x,a.y,b.x,b.y);
    if(distance<=limit){nearest=s;limit=distance}
  }
  return nearest;
}
function grabEnd(s,p,pointerType){
  if(!s?.a)return false;
  const ends=endpoints(s);
  const dist=q=>Math.hypot(p.x-q.x,p.y-q.y);
  const key=dist(ends.a)<dist(ends.b)?"a":"b";
  const length=Math.hypot(ends.a.x-ends.b.x,ends.a.y-ends.b.y);
  const reach=(pointerType==="touch"?21:12)/E.sc;
  if(dist(ends[key])>Math.min(reach,length*.4))return false;
  E.sel=s;
  E.g={k:"end",s,key,ends,start:p,moved:false};
  eui();paint();
  return true;
}
function moveEnd(g,p){
  if(!g.moved){
    if(Math.hypot(p.x-g.start.x,p.y-g.start.y)*E.sc<1)return;
    push();
    g.moved=true;
  }
  const fixed=g.ends[g.key==="a"?"b":"a"];
  const dx=p.x-fixed.x,dy=p.y-fixed.y,length=Math.hypot(dx,dy);
  if(length<3/E.sc)return;
  if(E.snap){
    const step=Math.PI/12,angle=Math.round(Math.atan2(dy,dx)/step)*step;
    p={x:fixed.x+length*Math.cos(angle),y:fixed.y+length*Math.sin(angle)};
  }
  // Вычисляем координаты до поворота вокруг нового центра отрезка.
  // Это сохраняет и неподвижный конец, и значение ползунка поворота.
  const center={x:(p.x+fixed.x)/2,y:(p.y+fixed.y)/2};
  for(const key of ["a","b"]){
    const q=key===g.key?p:fixed;
    const local=rotP(q.x,q.y,center,-(g.s.r||0)*Math.PI/180);
    g.s[key]=[local.x,local.y];
  }
  paint();
}

/* ---------- УКАЗАТЕЛЬ: НАЧАЛО ---------- */
cv.addEventListener("pointerdown",e=>{
  if(!E.on || E.pid!==null || !e.isPrimary)return;
  e.preventDefault();
  cv.setPointerCapture(e.pointerId);
  if(e.pointerType==="touch"){
    pendingTouch=e;
    return;
  }
  startPointer(e);
});
function nextPlayerNumber(){
  if(E.num)return E.num;
  const used=new Set(E.dr.shapes.filter(s=>s.k==="player" && s.c2===E.c2).map(s=>Number(s.n)));
  for(let n=1;n<=99;n++)if(!used.has(n))return String(n);
  return "";
}
function startPointer(e){var p,q,h,n,s,t,c;
if(!E.on||E.pid!==null)return;
E.pid=e.pointerId;p=pos(e);q=prs(e);
if(E.tool=="cur"){
if(grabEnd(E.sel,p,e.pointerType))return;
if(E.sel && !E.sel.a){h=hnd(E.sel);c=E.sel.t=="i"?{x:E.sel.x,y:E.sel.y}:ctr0(E.sel);
if(near(p,h.rot)){push();E.g={k:"rot",s:E.sel,c:c,r0:E.sel.r||0,a0:Math.atan2(p.y-c.y,p.x-c.x)};return}
if(near(p,h.sc)){push();E.g={k:"sc",s:E.sel,c:c,snap:cl(E.sel),d0:Math.max(6,Math.hypot(p.x-c.x,p.y-c.y))};return}}
const topFirst=E.dr.shapes.slice().reverse();
s=topFirst.find(o=>o.k==="player" && hit(o,p.x,p.y)) || topFirst.find(o=>hit(o,p.x,p.y)) || null;
if(!s && e.pointerType==="touch")s=nearestSegment(p);
if(grabEnd(s,p,e.pointerType))return;
E.sel=s;E.g=s?{k:"mv",s:s,last:p,moved:0}:null;eui();paint();return}
if(E.tool=="era"){E.g={k:"er",pushed:0};erase(p);return}
if(E.tool=="p"){push();s={t:"p",c:E.c,w:E.w,r:0,p:[{x:p.x,y:p.y,p:q}]};E.dr.shapes.push(s);E.g={k:"pen",s:s};paint();return}
if(E.tool=="txt"){t=prompt("Текст подписи:","52 м");
if(t){push();E.dr.shapes.push(tx(p.x,p.y,t,E.c,Math.round(E.w*8+10)))}
E.pid=null;E.g=null;eui();paint();return}
if(IK.indexOf(E.tool)>=0){push();
n=E.tool==="player"?nextPlayerNumber():"";
s=I(E.tool,p.x,p.y,{s:E.size,r:E.rot,c:E.c,c2:E.c2,n:n});
E.dr.shapes.push(s);E.sel=s;
if(E.tool==="player"){E.size=toolSize(E.tool);E.num=""}
if(!e.shiftKey)E.tool="cur";
rail();eui();paint();return}
E.g={k:"sh",t:E.tool,st:p,tmp:null}}
function beginTouch(e){
  if(e.pointerId!==pendingTouch?.pointerId)return;
  const down=pendingTouch;
  pendingTouch=null;
  if(e.type==="pointercancel")return;
  touchEdit={undo:E.un,redo:E.re,sel:E.dr.shapes.indexOf(E.sel),changed:E.ch,base:E.pitchBase,tool:E.tool,num:E.num,size:E.size};
  startPointer(down);
}

/* ---------- УКАЗАТЕЛЬ: ДВИЖЕНИЕ ---------- */
cv.addEventListener("pointermove",function(e){var g,ev,p,dx,dy,x,y,w,h,m,a,k,sn,r;
if(pendingTouch && Math.hypot(e.clientX-pendingTouch.clientX,e.clientY-pendingTouch.clientY)>3)beginTouch(e);
if(!E.on||e.pointerId!==E.pid||!E.g)return;
e.preventDefault();g=E.g;ev=e.getCoalescedEvents?e.getCoalescedEvents():[e];
if(g.k=="pen"){ev.forEach(function(v){var q=pos(v);g.s.p.push({x:q.x,y:q.y,p:prs(v)})});paint();return}
if(g.k==="end"){moveEnd(g,pos(e));return}
if(g.k=="mv"){p=pos(e);dx=p.x-g.last.x;dy=p.y-g.last.y;
if(!g.moved&&(Math.abs(dx)>.5||Math.abs(dy)>.5)){push();g.moved=1}
if(g.moved){mv(g.s,dx,dy);g.last=p;paint()}return}
if(g.k=="rot"){p=pos(e);a=Math.atan2(p.y-g.c.y,p.x-g.c.x);
r=g.r0+(a-g.a0)*180/Math.PI;r=((r%360)+360)%360;
g.s.r=E.snap?Math.round(r/15)*15%360:Math.round(r);eui();paint();return}
if(g.k=="sc"){p=pos(e);k=cp(Math.hypot(p.x-g.c.x,p.y-g.c.y)/g.d0,.15,6);sn=g.snap;
if(sn.p)g.s.p=cl(sn.p);
if(sn.a){g.s.a=sn.a.slice();g.s.b=sn.b.slice()}
if(sn.w2!==undefined){g.s.w2=sn.w2;g.s.h2=sn.h2;g.s.x=sn.x;g.s.y=sn.y}
if(sn.sz)g.s.sz=sn.sz;
if(sn.s)g.s.s=sn.s;
scaleS(g.s,k);eui();paint();return}
if(g.k=="er"){erase(pos(e));return}
if(g.k=="sh"){p=pos(e);
if("l d a".split(" ").indexOf(g.t)>=0)g.tmp={t:g.t,c:E.c,w:E.w,r:0,a:[g.st.x,g.st.y],b:[p.x,p.y]};
else{x=Math.min(g.st.x,p.x);y=Math.min(g.st.y,p.y);w=Math.abs(p.x-g.st.x);h=Math.abs(p.y-g.st.y);
if(e.shiftKey){m=Math.max(w,h);w=h=m;x=p.x<g.st.x?g.st.x-m:g.st.x;y=p.y<g.st.y?g.st.y-m:g.st.y}
g.tmp={t:g.t,c:E.c,w:E.w,r:0,x:x,y:y,w2:w,h2:h}}
paint()}},{passive:false});

/* ---------- УКАЗАТЕЛЬ: КОНЕЦ ---------- */
function pup(e){var g,t,ok;
beginTouch(e);
if(e.pointerType==="touch" && e.isPrimary)touchEdit=null;
if(e.pointerId!==E.pid)return;
E.pid=null;g=E.g;E.g=null;
if(g?.k==="end" && e.type==="pointerup")moveEnd(g,pos(e));
if(g&&g.k=="sh"&&g.tmp){t=g.tmp;
ok=t.a?Math.hypot(t.b[0]-t.a[0],t.b[1]-t.a[1])>4:Math.abs(t.w2)>4&&Math.abs(t.h2)>4;
if(ok){
  push();E.dr.shapes.push(t);
  if(t.a && !e.shiftKey){E.sel=t;E.tool="cur";rail()}
}}
eui();paint()}
cv.addEventListener("pointerup",pup);
cv.addEventListener("pointercancel",pup);

/* ---------- ЛАСТИК ---------- */
function erase(p){var g=E.g,i=-1,j;
for(j=0;j<E.dr.shapes.length;j++)if(hit(E.dr.shapes[j],p.x,p.y)){i=j;break}
if(i>=0){if(g&&!g.pushed){push();g.pushed=1}
E.dr.shapes.splice(i,1);
if(E.sel&&E.dr.shapes.indexOf(E.sel)<0)E.sel=null;
eui();paint()}}

/* ---------- СЛАЙДЕРЫ (undo одним жестом) ---------- */
function adj(f){if(!E.adj){push();E.adj=1}f();eui();paint()}
$("#size").addEventListener("input",function(e){var v=+e.target.value,k;
if(E.sel&&E.sel.t=="i")adj(function(){E.sel.s=v});
else if(E.sel){k=v/(E.rel||1);E.rel=v;if(k>0)adj(function(){scaleS(E.sel,k)})}
else{E.size=v;eui()}});
$("#rot").addEventListener("input",function(e){var v=+e.target.value;
adj(function(){if(E.sel)E.sel.r=v;else E.rot=v})});
$("#num").addEventListener("input",function(e){var v=e.target.value.replace(/\D/g,"").slice(0,2);e.target.value=v;
adj(function(){if(E.sel&&E.sel.k=="player")E.sel.n=v;else E.num=v})});
$("#width").addEventListener("input",function(e){E.w=+e.target.value;
if(E.sel&&E.sel.t!="i"){push();E.sel.w=E.w}eui();paint()});
$("#col").addEventListener("input",function(e){E.c=e.target.value;
if(E.sel){push();E.sel.c=E.c}rail();eui();paint()});
$("#shirt").addEventListener("input",function(e){E.c2=e.target.value;
if(E.sel&&E.sel.t=="i"){push();E.sel.c2=E.c2}rail();eui();paint()});
["change","pointerup","blur"].forEach(function(v){
["size","rot","num"].forEach(function(id){$("#"+id).addEventListener(v,function(){E.adj=0})})});