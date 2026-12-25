/* ============================================================
   CoachBoard v0.5 · файл 4: draw.js
   Геометрия и отрисовка схем: поле, фигуры, инвентарь,
   поворот/масштаб любого объекта,_hit-тест, нормализация.
   Зависит от: core.js
   ------------------------------------------------------------
   Один источник геометрии обслуживает три потребителя:
   • SVG  — миниатюры в списках и печать A4
   • Canvas — интерактивный редактор
   • hit/bbox — выделение, ластик, ручки поворота и размера
   ============================================================ */
"use strict";

/* ---------- РАЗМЕРЫ ПОЛЯ ----------
   Логические единицы: 1050×680 (105×68 м ×10).
   or:"v" — вертикальная ориентация (680×1050), "h" — горизонтальная. */
function DIM(d){return d.or=="h"?[1050,680]:[680,1050]}

/* ---------- ПРЕОБРАЗОВАНИЯ ---------- */
function tw(s,lx,ly){var a=(s.r||0)*Math.PI/180,k=s.s||1;
return{x:s.x+(lx*Math.cos(a)-ly*Math.sin(a))*k,y:s.y+(lx*Math.sin(a)+ly*Math.cos(a))*k}}
function tl(s,x,y){var a=-(s.r||0)*Math.PI/180,dx=x-s.x,dy=y-s.y,k=s.s||1;
return{x:(dx*Math.cos(a)-dy*Math.sin(a))/k,y:(dx*Math.sin(a)+dy*Math.cos(a))/k}}
function rotP(px,py,c,a){var co=Math.cos(a),si=Math.sin(a),dx=px-c.x,dy=py-c.y;
return{x:c.x+dx*co-dy*si,y:c.y+dx*si+dy*co}}

/* ---------- ГАБАРИТЫ ---------- */
function bb0(s){var d,c,xs,ys,a,b,e,f;
if(s.t=="i"){d=INV[s.k]||INV.ball;
c=[tw(s,-d.w/2,-d.h/2),tw(s,d.w/2,-d.h/2),tw(s,d.w/2,d.h/2),tw(s,-d.w/2,d.h/2)];
xs=c.map(function(p){return p.x});ys=c.map(function(p){return p.y});
return{x:Math.min.apply(0,xs),y:Math.min.apply(0,ys),w:Math.max.apply(0,xs)-Math.min.apply(0,xs),h:Math.max.apply(0,ys)-Math.min.apply(0,ys)}}
if(s.t=="p"){if(!s.p.length)return null;a=b=1e9;e=f=-1e9;
s.p.forEach(function(p){a=Math.min(a,p.x);b=Math.min(b,p.y);e=Math.max(e,p.x);f=Math.max(f,p.y)});
return{x:a,y:b,w:e-a,h:f-b}}
if(s.a)return{x:Math.min(s.a[0],s.b[0]),y:Math.min(s.a[1],s.b[1]),w:Math.abs(s.b[0]-s.a[0]),h:Math.abs(s.b[1]-s.a[1])};
if(s.t=="x")return{x:s.x,y:s.y-s.sz,w:String(s.tx).length*s.sz*.55,h:s.sz*1.2};
return{x:Math.min(s.x,s.x+s.w2),y:Math.min(s.y,s.y+s.h2),w:Math.abs(s.w2),h:Math.abs(s.h2)}}
function ctr0(s){var b=bb0(s);return b?{x:b.x+b.w/2,y:b.y+b.h/2}:{x:s.x||0,y:s.y||0}}
function bb(s){if(s.t=="i"||!s.r)return bb0(s);var b=bb0(s);if(!b)return null;
var c={x:b.x+b.w/2,y:b.y+b.h/2},a=s.r*Math.PI/180,
p=[rotP(b.x,b.y,c,a),rotP(b.x+b.w,b.y,c,a),rotP(b.x+b.w,b.y+b.h,c,a),rotP(b.x,b.y+b.h,c,a)],
xs=p.map(function(q){return q.x}),ys=p.map(function(q){return q.y});
return{x:Math.min.apply(0,xs),y:Math.min.apply(0,ys),w:Math.max.apply(0,xs)-Math.min.apply(0,xs),h:Math.max.apply(0,ys)-Math.min.apply(0,ys)}}

/* ---------- ПОПАДАНИЕ И ВЫДЕЛЕНИЕ ---------- */
function dseg(px,py,x1,y1,x2,y2){var dx=x2-x1,dy=y2-y1,l=dx*dx+dy*dy,t;
if(!l)return Math.hypot(px-x1,py-y1);
t=cp(((px-x1)*dx+(py-y1)*dy)/l,0,1);return Math.hypot(px-(x1+t*dx),py-(y1+t*dy))}
function hit0(s,x,y){var t=Math.max(9,(s.w||3)+5),d,l,b,i;
if(s.t=="i"){d=INV[s.k]||INV.ball;l=tl(s,x,y);return Math.abs(l.x)<=d.w/2+4&&Math.abs(l.y)<=d.h/2+4}
if(s.t=="p"){if(s.p.length==1)return Math.hypot(x-s.p[0].x,y-s.p[0].y)<t;
for(i=1;i<s.p.length;i++)if(dseg(x,y,s.p[i-1].x,s.p[i-1].y,s.p[i].x,s.p[i].y)<t)return true;return false}
if(s.a)return dseg(x,y,s.a[0],s.a[1],s.b[0],s.b[1])<t;
b=bb0(s);return b&&x>=b.x-t&&x<=b.x+b.w+t&&y>=b.y-t&&y<=b.y+b.h+t}
function hit(s,x,y){if(s.t=="i"||!s.r)return hit0(s,x,y);
var b=bb0(s);if(!b)return false;
var q=rotP(x,y,{x:b.x+b.w/2,y:b.y+b.h/2},-s.r*Math.PI/180);return hit0(s,q.x,q.y)}
function hnd(s){if(s.t=="i"){var d=INV[s.k]||INV.ball,k=s.s||1;
return{rot:tw(s,0,-d.h/2-20/k),sc:tw(s,d.w/2+6/k,d.h/2+6/k)}}
var b=bb(s);return{rot:{x:b.x+b.w/2,y:b.y-24},sc:{x:b.x+b.w+9,y:b.y+b.h+9}}}

/* ---------- СДВИГ И МАСШТАБ (для всех типов) ---------- */
function mv(s,dx,dy){
if(s.t=="p")s.p.forEach(function(p){p.x+=dx;p.y+=dy});
else if(s.a){s.a[0]+=dx;s.a[1]+=dy;s.b[0]+=dx;s.b[1]+=dy}
else{s.x+=dx;s.y+=dy}}
function scaleS(s,k){var c=ctr0(s);
if(s.t=="p")s.p.forEach(function(p){p.x=c.x+(p.x-c.x)*k;p.y=c.y+(p.y-c.y)*k});
else if(s.a){s.a[0]=c.x+(s.a[0]-c.x)*k;s.a[1]=c.y+(s.a[1]-c.y)*k;s.b[0]=c.x+(s.b[0]-c.x)*k;s.b[1]=c.y+(s.b[1]-c.y)*k}
else if(s.t=="x"){s.sz=cp(s.sz*k,6,120);s.x=c.x+(s.x-c.x)*k;s.y=c.y+(s.y-c.y)*k}
else if(s.t=="i")s.s=cp(s.s*k,.3,4);
else{s.w2*=k;s.h2*=k;s.x=c.x-s.w2/2;s.y=c.y-s.h2/2}}

/* ---------- ПОЛЕ (без боковых прямоугольников) ---------- */
function pitchG(){return '<rect width="1050" height="680" fill="#fff"/><g fill="none" stroke="#666" stroke-width="2.4"><rect x="28" y="28" width="994" height="624"/><path d="M525 28v624"/><circle cx="525" cy="340" r="73"/><rect x="28" y="179" width="132" height="322"/><rect x="890" y="179" width="132" height="322"/><rect x="28" y="267" width="44" height="146"/><rect x="978" y="267" width="44" height="146"/><path d="M123 288a66 66 0 010 104M927 288a66 66 0 000 104"/><path d="M28 40a12 12 0 0012-12M1022 40a12 12 0 01-12-12M28 640a12 12 0 0112 12M1022 640a12 12 0 00-12 12"/></g><g fill="#555"><circle cx="525" cy="340" r="3.5"/><circle cx="123" cy="340" r="3"/><circle cx="927" cy="340" r="3"/></g>'}
function pitchC(x){x.fillStyle="#fff";x.fillRect(0,0,1050,680);
x.strokeStyle="#666";x.lineWidth=2.4;x.strokeRect(28,28,994,624);
x.beginPath();x.moveTo(525,28);x.lineTo(525,652);x.stroke();
x.beginPath();x.arc(525,340,73,0,7);x.stroke();
x.strokeRect(28,179,132,322);x.strokeRect(890,179,132,322);
x.strokeRect(28,267,44,146);x.strokeRect(978,267,44,146);
x.beginPath();x.arc(123,340,66,-.94,.94);x.stroke();
x.beginPath();x.arc(927,340,66,Math.PI-.94,Math.PI+.94);x.stroke();
x.beginPath();x.arc(28,28,12,0,Math.PI/2);x.stroke();
x.beginPath();x.arc(1022,28,12,Math.PI/2,Math.PI);x.stroke();
x.beginPath();x.arc(1022,652,12,Math.PI,Math.PI*1.5);x.stroke();
x.beginPath();x.arc(28,652,12,Math.PI*1.5,Math.PI*2);x.stroke();
x.fillStyle="#555";[[525,340,3.5],[123,340,3],[927,340,3]].forEach(function(a){x.beginPath();x.arc(a[0],a[1],a[2],0,7);x.fill()})}

/* ---------- SVG-ОТРИСОВКА (миниатюры и печать) ---------- */
function shG0(s){if(s.t=="i")return invG(s);
var st='fill="none" stroke="'+s.c+'" stroke-width="'+s.w+'" stroke-linecap="round" stroke-linejoin="round"',i,o="",a,h;
if(s.t=="p"){if(!s.p.length)return"";
if(s.p.length<2)return '<circle cx="'+s.p[0].x+'" cy="'+s.p[0].y+'" r="'+s.w*.75+'" fill="'+s.c+'"/>';
for(i=1;i<s.p.length;i++)o+='<line x1="'+s.p[i-1].x+'" y1="'+s.p[i-1].y+'" x2="'+s.p[i].x+'" y2="'+s.p[i].y+'" stroke="'+s.c+'" stroke-width="'+(s.w*(.5+s.p[i].p)).toFixed(2)+'" stroke-linecap="round"/>';
return o}
if(s.t=="l"||s.t=="d")return '<line x1="'+s.a[0]+'" y1="'+s.a[1]+'" x2="'+s.b[0]+'" y2="'+s.b[1]+'" '+st+(s.t=="d"?' stroke-dasharray="12 8"':"")+"/>";
if(s.t=="a"){a=Math.atan2(s.b[1]-s.a[1],s.b[0]-s.a[0]);h=Math.max(12,s.w*4);
return '<line x1="'+s.a[0]+'" y1="'+s.a[1]+'" x2="'+s.b[0]+'" y2="'+s.b[1]+'" '+st+'/><path d="M'+s.b[0]+" "+s.b[1]+"L"+(s.b[0]-h*Math.cos(a-.45))+" "+(s.b[1]-h*Math.sin(a-.45))+"M"+s.b[0]+" "+s.b[1]+"L"+(s.b[0]-h*Math.cos(a+.45))+" "+(s.b[1]-h*Math.sin(a+.45))+'" '+st+"/>"}
if(s.t=="r")return '<rect x="'+s.x+'" y="'+s.y+'" width="'+s.w2+'" height="'+s.h2+'" '+st+"/>";
if(s.t=="e")return '<ellipse cx="'+(s.x+s.w2/2)+'" cy="'+(s.y+s.h2/2)+'" rx="'+Math.abs(s.w2/2)+'" ry="'+Math.abs(s.h2/2)+'" '+st+"/>";
if(s.t=="t")return '<path d="M'+(s.x+s.w2/2)+" "+s.y+"L"+(s.x+s.w2)+" "+(s.y+s.h2)+"L"+s.x+" "+(s.y+s.h2)+'Z" '+st+"/>";
if(s.t=="x")return '<text x="'+s.x+'" y="'+s.y+'" font-size="'+s.sz+'" font-weight="600" font-family="Segoe UI,system-ui" fill="'+s.c+'">'+es(s.tx)+"</text>";
return""}
function shG(s){if(s.t=="i"||!s.r)return shG0(s);var c=ctr0(s);
return '<g transform="rotate('+s.r+" "+c.x+" "+c.y+')">'+shG0(s)+"</g>"}
function svgOf(dr){var d=dr||{or:"v",pitch:true,shapes:[]},m=DIM(d),
s=d.pitch?'<g transform="'+(d.or=="h"?"":"translate(680,0) rotate(90)")+'">'+pitchG()+"</g>":'<rect width="'+m[0]+'" height="'+m[1]+'" fill="#fff"/>';
d.shapes.forEach(function(o){s+=shG(o)});
return '<svg viewBox="0 0 '+m[0]+" "+m[1]+'" xmlns="http://www.w3.org/2000/svg">'+s+"</svg>"}

/* ---------- CANVAS-ОТРИСОВКА (редактор) ---------- */
function shC0(x,s){var i,a,h;
if(s.t=="i"){invC(x,s);return}
x.strokeStyle=x.fillStyle=s.c;x.lineWidth=s.w;x.lineCap=x.lineJoin="round";
x.setLineDash(s.t=="d"?[12,8]:[]);
if(s.t=="p"){if(!s.p.length)return;
if(s.p.length<2){x.beginPath();x.arc(s.p[0].x,s.p[0].y,s.w*.75,0,7);x.fill();return}
for(i=1;i<s.p.length;i++){x.lineWidth=s.w*(.5+s.p[i].p);x.beginPath();x.moveTo(s.p[i-1].x,s.p[i-1].y);x.lineTo(s.p[i].x,s.p[i].y);x.stroke()}
x.setLineDash([]);return}
if(s.t=="l"||s.t=="d"){x.beginPath();x.moveTo(s.a[0],s.a[1]);x.lineTo(s.b[0],s.b[1]);x.stroke();x.setLineDash([]);return}
if(s.t=="a"){a=Math.atan2(s.b[1]-s.a[1],s.b[0]-s.a[0]);h=Math.max(12,s.w*4);
x.beginPath();x.moveTo(s.a[0],s.a[1]);x.lineTo(s.b[0],s.b[1]);x.stroke();x.setLineDash([]);
x.beginPath();x.moveTo(s.b[0],s.b[1]);x.lineTo(s.b[0]-h*Math.cos(a-.45),s.b[1]-h*Math.sin(a-.45));
x.moveTo(s.b[0],s.b[1]);x.lineTo(s.b[0]-h*Math.cos(a+.45),s.b[1]-h*Math.sin(a+.45));x.stroke();return}
if(s.t=="r"){x.strokeRect(s.x,s.y,s.w2,s.h2);return}
if(s.t=="e"){if(Math.abs(s.w2)<1||Math.abs(s.h2)<1)return;
x.beginPath();x.ellipse(s.x+s.w2/2,s.y+s.h2/2,Math.abs(s.w2/2),Math.abs(s.h2/2),0,0,7);x.stroke();return}
if(s.t=="t"){x.beginPath();x.moveTo(s.x+s.w2/2,s.y);x.lineTo(s.x+s.w2,s.y+s.h2);x.lineTo(s.x,s.y+s.h2);x.closePath();x.stroke();return}
x.setLineDash([]);
if(s.t=="x"){x.font="600 "+s.sz+"px Segoe UI,system-ui";x.fillText(s.tx,s.x,s.y)}}
function shC(x,s){if(s.t=="i"||!s.r){shC0(x,s);return}
var c=ctr0(s);x.save();x.translate(c.x,c.y);x.rotate(s.r*Math.PI/180);x.translate(-c.x,-c.y);shC0(x,s);x.restore()}

/* ---------- СЦЕНА + РАМКА ВЫДЕЛЕНИЯ С РУЧКАМИ ---------- */
function scene(x,d,sel,tmp){var m=DIM(d),b,h,k,hw,hh,c,t;
x.fillStyle="#fff";x.fillRect(0,0,m[0],m[1]);
if(d.pitch){x.save();if(d.or!="h"){x.translate(680,0);x.rotate(Math.PI/2)}pitchC(x);x.restore()}
d.shapes.forEach(function(s){shC(x,s)});
if(tmp)shC(x,tmp);
if(!sel)return;
x.strokeStyle="#1436c8";x.lineWidth=1.7;x.setLineDash([7,5]);
if(sel.t=="i"){k=sel.s||1;hw=(INV[sel.k]||INV.ball).w/2+6/k;hh=(INV[sel.k]||INV.ball).h/2+6/k;
c=[tw(sel,-hw,-hh),tw(sel,hw,-hh),tw(sel,hw,hh),tw(sel,-hw,hh)];
x.beginPath();x.moveTo(c[0].x,c[0].y);x.lineTo(c[1].x,c[1].y);x.lineTo(c[2].x,c[2].y);x.lineTo(c[3].x,c[3].y);x.closePath();x.stroke();
x.setLineDash([]);h=hnd(sel);t=tw(sel,0,-hh);
x.beginPath();x.moveTo(t.x,t.y);x.lineTo(h.rot.x,h.rot.y);x.stroke()}
else{b=bb(sel);if(!b)return;
x.strokeRect(b.x-9,b.y-9,b.w+18,b.h+18);x.setLineDash([]);h=hnd(sel);
x.beginPath();x.moveTo(b.x+b.w/2,b.y-9);x.lineTo(h.rot.x,h.rot.y);x.stroke()}
x.lineWidth=2;
x.fillStyle="#aef03c";x.beginPath();x.arc(h.rot.x,h.rot.y,7,0,7);x.fill();x.stroke();
x.fillStyle="#37c8ff";x.beginPath();x.arc(h.sc.x,h.sc.y,6.5,0,7);x.fill();x.stroke();
x.setLineDash([])}

/* ---------- НОРМАЛИЗАЦИЯ (импорт, миграции) ----------
   Сохраняет поворот каждого объекта и флаг установленных ворот. */
function norm(d){var o={or:d&&d.or=="h"?"h":"v",pitch:!d||d.pitch!==false,dg:d&&d.dg?1:0,shapes:[]},i,s,c;
if(!d||!Array.isArray(d.shapes))return o;
for(i=0;i<d.shapes.length;i++){s=d.shapes[i];
if(!s||"p l d a r e t x i".split(" ").indexOf(s.t)<0)continue;
c={t:s.t,c:typeof s.c=="string"?s.c:BL,w:cp(+s.w||3,.5,30),r:((+s.r||0)%360+360)%360};
if(s.t=="i"){if(IK.indexOf(s.k)<0)continue;
c.k=s.k;c.x=+s.x||0;c.y=+s.y||0;c.s=cp(+s.s||1,.2,5);
c.c2=typeof s.c2=="string"?s.c2:BL;c.n=String(s.n==null?"":s.n).slice(0,2);o.shapes.push(c);continue}
if(s.t=="p"){c.p=(Array.isArray(s.p)?s.p:[]).filter(function(p){return p&&isFinite(+p.x)&&isFinite(+p.y)}).map(function(p){return{x:+p.x,y:+p.y,p:cp(+p.p||.5,0,1)}});
if(!c.p.length)continue}
else if(s.a){if(!Array.isArray(s.a)||!Array.isArray(s.b))continue;c.a=s.a.map(Number);c.b=s.b.map(Number)}
else if(s.t=="x"){c.x=+s.x||0;c.y=+s.y||0;c.tx=String(s.tx==null?"":s.tx).slice(0,40);c.sz=cp(+s.sz||22,8,80)}
else{c.x=+s.x||0;c.y=+s.y||0;c.w2=+s.w2||0;c.h2=+s.h2||0}
o.shapes.push(c)}
return o}

/* ---------- СТАЦИОНАРНЫЕ ВОРОТА ПО УМОЛЧАНИЮ ----------
   Ставятся один раз (флаг dg), остаются обычными объектами:
   их можно выделить, повернуть, увеличить или удалить. */
function addGoals(dr){if(!dr||dr.dg)return;var v=dr.or!="h";
dr.shapes=dr.shapes.filter(function(s){
if(s.t!="i"||s.k.indexOf("goal")!==0)return true;
return !(v?Math.abs(s.x-340)<70&&(s.y<150||s.y>900):Math.abs(s.y-340)<70&&(s.x<150||s.x>900))});
(v?[I("goalL",340,16,{c:GY,s:.68}),I("goalL",340,1034,{c:GY,s:.68,r:180})]
:[I("goalL",16,340,{c:GY,s:.68,r:270}),I("goalL",1034,340,{c:GY,s:.68,r:90})]).forEach(function(g){dr.shapes.unshift(g)});
dr.dg=1}
// При полном восстановлении проверяем параметры SVG без округления,
// обрезки подписей и повторной установки ворот.
function validShape(s){
  if(!s || !["p","l","d","a","r","e","t","x","i"].includes(s.t))return false;
  if(["w","r","s","sz","w2","h2"].some(k=>s[k]!==undefined && !Number.isFinite(s[k])))return false;
  if([s.c,s.c2].some(c=>c!==undefined && (typeof c!=="string" || !/^#[a-f0-9]{3,8}$/i.test(c))))return false;
  function point(p){return p && Number.isFinite(p.x) && Number.isFinite(p.y)}
  function pair(p){return Array.isArray(p) && p.length===2 && p.every(Number.isFinite)}
  if(s.t==="p")return Array.isArray(s.p) && s.p.every(point);
  if(["l","d","a"].includes(s.t))return pair(s.a) && pair(s.b);
  return point(s) && (s.t!=="i" || IK.includes(s.k));
}
