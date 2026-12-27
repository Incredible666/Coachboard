/* ============================================================
   CoachBoard v0.5 · файл 3: core.js
   Утилиты, константы, иконки интерфейса, инвентарь для схем.
   ------------------------------------------------------------
   ВАЖНО: файлов получилось 10, а не 7 — так каждый гарантированно
   влезает в одно сообщение. Замените блок <script> в конце
   index.html на этот (порядок обязателен):

   <script src="core.js"></script>
   <script src="draw.js"></script>
   <script src="data.js"></script>
   <script src="forms.js"></script>
   <script src="views.js"></script>
   <script src="io.js"></script>
   <script src="editor.js"></script>
   <script src="events.js"></script>

   Список файлов проекта:
   index.html · style.css · core.js · draw.js · data.js ·
   forms.js · views.js · io.js · editor.js · events.js
   ============================================================ */
"use strict";

/* ---------- УТИЛИТЫ ---------- */
var $=function(s){return document.querySelector(s)},$$=function(s){return [].slice.call(document.querySelectorAll(s))};
function uid(){return Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3)}
function cl(o){return JSON.parse(JSON.stringify(o))}
function es(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function cp(v,a,b){return Math.max(a,Math.min(b,v))}
function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function td(){return iso(new Date())}
function sd(s){var p=String(s||"").split("-");return p.length==3&&p[0]?p[2]+"."+p[1]+"."+p[0].slice(2):"—"}
function ym(s){var p=String(s||"").split("-");return{y:+p[0]||0,m:cp((+p[1]||1)-1,0,11)}}
function dv(d){return d.date||d.from||""}
function pl(n,a,b,c){var m=n%100;if(m>10&&m<15)return c;var k=n%10;return k==1?a:k>1&&k<5?b:c}
function lum(h){var x=String(h||"").replace("#","");return x.length<6?0:(.299*parseInt(x.slice(0,2),16)+.587*parseInt(x.slice(2,4),16)+.114*parseInt(x.slice(4,6),16))/255}
function chunks(a,n){var o=[],i;for(i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o.length?o:[[]]}

/* ---------- КОНСТАНТЫ ---------- */
var BL="#1f4fd8",RD="#e8384f",OR="#ff8a1f",GY="#3a3a3a",YL="#ffd21f",
MON=["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"],
WD=["Пн","Вт","Ср","Чт","Пт","Сб","Вс"],GC=["#8CFF3D","#FFE83D","#FF3D3D","#FF3DCB"],
MAG=["–","Низкая","Средняя","Высокая","Игра","Выходной"],NAT=["–","Развивающий","Игровой","Восстановительный","Поддерживающий"];

/* ---------- ИКОНКИ ИНТЕРФЕЙСА ---------- */
var IP={folder:'<path d="M3 7V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zm0 2h18"/>',chevron:'<path d="m9 6 6 6-6 6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2"/>',logo:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M3 9h3v6H3M21 9h-3v6h3"/><circle cx="12" cy="12" r="3"/>',plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.4 3.4-5 6.5-5s5.7 1.6 6.5 5"/><circle cx="17" cy="9" r="2.6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',check:'<path d="M4 12.5l5 5L20 6.5"/>',lf:'<path d="M14 6l-6 6 6 6"/>',cur:'<path d="M5 3l14 8.5-6.3 1.6L9 19.5 5 3z"/>',pen:'<path d="M4 20l1.2-4.2L16.5 4.5a2.1 2.1 0 013 3L8.2 18.8 4 20z"/>',line:'<path d="M5 19L19 5"/>',dash:'<path d="M5 19l3.5-3.5M11 13l2.5-2.5M16 8l3-3"/>',arrow:'<path d="M5 19L19 5M19 5h-8M19 5v8"/>',rect:'<rect x="4" y="6" width="16" height="12" rx="1"/>',ell:'<ellipse cx="12" cy="12" rx="8" ry="6"/>',tri:'<path d="M12 5l8 14H4z"/>',txt:'<path d="M5 6h14M12 6v13M9 19h6"/>',era:'<path d="M7.5 20h13"/><path d="M5 15.5L13.5 7a2 2 0 012.8 0l3.2 3.2a2 2 0 010 2.8L13 19.5H9L5 15.5z"/>',undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 016 6v2"/>',redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 00-6 6v2"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',clear:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8l8 8M16 8l-8 8"/>',pitch:'<rect x="2.5" y="4.5" width="19" height="15" rx="1.5"/><path d="M12 4.5v15M2.5 9h3v6h-3M21.5 9h-3v6h3"/><circle cx="12" cy="12" r="2.6"/>',rot:'<path d="M4 9a8 8 0 0113-3l3 3"/><path d="M20 4v5h-5"/><rect x="4" y="12" width="9" height="8" rx="1"/>',rl:'<path d="M3 3v6h6M3 9l2.7-2.7A9 9 0 1 1 3.5 15"/>',rr:'<path transform="translate(24 0) scale(-1 1)" d="M3 3v6h6M3 9l2.7-2.7A9 9 0 1 1 3.5 15"/>',dl:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',ul:'<path d="M12 15V3M7 8l5-5 5 5M4 21h16"/>',print:'<path d="M7 8V3h10v5"/><rect x="4" y="8" width="16" height="9" rx="2"/><path d="M7 14h10v7H7z"/>',set:'<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h9M17 17h3"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="17" r="2"/>',lib:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',board:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18"/>',copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 4H5a2 2 0 00-2 2v11"/>',edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.5 4.5l1.8 1.8M17.7 17.7l1.8 1.8M19.5 4.5l-1.8 1.8M6.3 17.7l-1.8 1.8"/>',moon:'<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/>',alert:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18.2v.1"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.2v.1"/>',ball:'<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 3-1.5 4.8h-5L8 10.5z"/>',mark:'<path d="M6 3h12v18l-6-4.5L6 21z"/>'};
function ic(n,c){return '<svg class="'+(c||"i")+'" viewBox="0 0 24 24">'+(IP[n]||"")+"</svg>"}

/* ---------- ИНВЕНТАРЬ: единое описание для холста и SVG ----------
   Формат операции: [путь, заливка, обводка, толщина]
   "@c" — основной цвет объекта, "@s" — цвет футболки. */
function goalOps(w,h){var a=w/2,b=h/2,n="",x,y;
for(x=-a+4;x<a;x+=5)n+="M"+x+","+(-b)+"L"+x+","+b;
for(y=-b+4;y<b;y+=4.5)n+="M"+(-a)+","+y+"L"+a+","+y;
return[["M"+(-a)+","+b+"L"+(-a)+","+(-b)+"L"+a+","+(-b)+"L"+a+","+b+"Z","#fff","",0],[n,"","#9aa6b2",.7],["M"+(-a)+","+b+"L"+(-a)+","+(-b)+"L"+a+","+(-b)+"L"+a+","+b,"","@c",2.8],["M"+(-a-3)+","+b+"L"+(a+3)+","+b,"","@c",1.5]]}
function rungOps(){var r="",y;for(y=-32;y<=32;y+=13)r+="M-11,"+y+"L11,"+y;return r}
var INV={
ball:{n:"Мяч",w:26,h:26,ds:.8,o:[["M-12,0a12,12 0 1,0 24,0a12,12 0 1,0 -24,0","#fff","#141414",1.6],["M0,-6L5.7,-1.9L3.5,4.9L-3.5,4.9L-5.7,-1.9Z","#141414","",0],["M0,-12L0,-6M11.4,-3.7L5.7,-1.9M7,9.7L3.5,4.9M-7,9.7L-3.5,4.9M-11.4,-3.7L-5.7,-1.9","","#141414",1.2]]},
goalS:{n:"Ворота 2м",w:52,h:25,ds:1,o:goalOps(44,17)},
goalF:{n:"Ворота 3м",w:74,h:30,ds:1,o:goalOps(66,22)},
goalM:{n:"Ворота 5м",w:74,h:30,ds:1,o:goalOps(66,22)},
goalL:{n:"Ворота 7,32",w:102,h:35,ds:1,o:goalOps(94,27)},
cone:{n:"Конус",w:26,h:26,ds:.85,o:[["M0,-14L9,7L-9,7Z","@c","#141414",1.2],["M-4.6,-3L4.6,-3","","#fff",2.2],["M-12,9.5L12,9.5","","#141414",2.6]]},
pole:{n:"Стойка",w:20,h:36,ds:.9,o:[["M-9,14a9,3.4 0 1,0 18,0a9,3.4 0 1,0 -18,0","#2b2b2b","",0],["M0,14L0,-16","","@c",3.2],["M-3.4,-16L3.4,-16","","@c",3.2],["M0,-11L0,-6M0,-1L0,4","","#fff",1.4]]},
mannequin:{n:"Манекен",w:32,h:46,ds:.95,o:[["M-6,17L6,17L8,20L-8,20Z","#2b2b2b","",0],["M-5,2L5,2L6,17L-6,17Z","#3a3a3a","",0],["M-9,-12L9,-12L11,3L-11,3Z","@c","#141414",1.3],["M-9,-11L-15,-1M9,-11L15,-1","","@c",4],["M-5.2,-22a5.2,5.2 0 1,0 10.4,0a5.2,5.2 0 1,0 -10.4,0","@c","#141414",1.3]]},
ladder:{n:"Лестница",w:26,h:80,ds:1,o:[["M-11,-38L-11,38M11,-38L11,38","","@c",2.6],[rungOps(),"","@c",2.2]]},
barrier:{n:"Барьер",w:52,h:28,ds:.95,o:[["M-18,-9L-18,12M18,-9L18,12","","#2b2b2b",2.6],["M-24,12L-12,12M12,12L24,12","","#2b2b2b",2.6],["M-22,-11L22,-11L22,-5L-22,-5Z","@c","#141414",1.2],["M-11,-11L-11,-5M0,-11L0,-5M11,-11L11,-5","","#fff",1.6]]},
player:{n:"Футболист",w:58,h:38,ds:1,o:[
  ["M-13 10L-26 -10M13 10L26 -10","","#14263c55",7],
  ["M-18 0a18 18 0 1 0 36 0a18 18 0 1 0 -36 0","@s","#14263c55",1.5],
  ["M-13 10L-26 -10M13 10L26 -10","","@s",5]
]}},
IK=Object.keys(INV);
function cc(v,s){return v=="@c"?s.c:v=="@s"?(s.c2||BL):v}
// Чёрточки показывают направление, номер всегда читается горизонтально.
function playerLabel(s){
  const size=String(s.n).length===1?22:19;
  return {size,y:size*.36,color:lum(s.c2)>.6?"#101820":"#fff"};
}
function invG(s){var d=INV[s.k]||INV.ball,o,i,r='<g transform="translate('+s.x+','+s.y+') rotate('+(s.r||0)+') scale('+(s.s||1)+')">';
for(i=0;i<d.o.length;i++){o=d.o[i];r+='<path d="'+o[0]+'" fill="'+(o[1]?cc(o[1],s):"none")+'" stroke="'+(o[2]?cc(o[2],s):"none")+'" stroke-width="'+(o[3]||1.5)+'" stroke-linecap="round" stroke-linejoin="round"/>'}
if(s.k==="player" && s.n){
  const label=playerLabel(s);
  r+='<text transform="rotate('+(-s.r||0)+')" x="0" y="'+label.y+'" text-anchor="middle" font-size="'+label.size+'" font-weight="700" font-family="Segoe UI,system-ui" fill="'+label.color+'">'+es(s.n)+'</text>';
}
return r+"</g>"}
function invC(x,s){var d=INV[s.k]||INV.ball,i,o,p;if(!window.Path2D)return;
x.save();x.translate(s.x,s.y);x.rotate((s.r||0)*Math.PI/180);x.scale(s.s||1,s.s||1);x.lineCap=x.lineJoin="round";
for(i=0;i<d.o.length;i++){o=d.o[i];p=new Path2D(o[0]);if(o[1]){x.fillStyle=cc(o[1],s);x.fill(p)}if(o[2]){x.strokeStyle=cc(o[2],s);x.lineWidth=o[3]||1.5;x.stroke(p)}}
if(s.k==="player" && s.n){
  const label=playerLabel(s);
  x.rotate(-(s.r||0)*Math.PI/180);
  x.fillStyle=label.color;
  x.font="700 "+label.size+"px Segoe UI,system-ui";
  x.textAlign="center";
  x.fillText(s.n,0,label.y);
}
x.restore()}
function prev(k,c,c2){var d=INV[k];return '<svg viewBox="-16 -16 32 32">'+invG({k:k,x:0,y:0,s:25/Math.max(d.w,d.h),r:0,c:c,c2:c2,n:k=="player"?"7":""})+"</svg>"}

/* ---------- КОНСТРУКТОРЫ ОБЪЕКТОВ СХЕМЫ ----------
   t: "i" инвентарь · "p" перо · "l" линия · "d" пунктир ·
      "a" стрелка · "r" прямоугольник · "e" эллипс ·
      "t" треугольник · "x" подпись                        */
function I(k,x,y,o){o=o||{};return{t:"i",k:k,x:x,y:y,s:o.s==null?INV[k].ds:o.s,r:o.r||0,c:o.c||BL,c2:o.c2||BL,n:o.n==null?"":String(o.n),w:3}}
function sg(t,x1,y1,x2,y2,c,w){return{t:t,c:c,w:w,a:[x1,y1],b:[x2,y2]}}
function bx(t,x,y,w,h,c,l){return{t:t,c:c,w:l,x:x,y:y,w2:w,h2:h}}
function tx(x,y,s,c,z){return{t:"x",c:c||"#1436c8",w:2,x:x,y:y,tx:s,sz:z||24}}