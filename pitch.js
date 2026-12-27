/* Разметка в метрах. Поле строится от левых ворот, для вертикального
   вида разметка и координаты объектов поворачиваются по часовой стрелке. */
"use strict";
const Pitch=(()=>{
  const names={
    full:"Всё поле",half:"1/2 поля",quarter:"1/4 поля",twoThirds:"2/3 поля",
    futsal:"Мини-футбол 40×20 м",blank:"Без разметки"
  };
  const presets={
    full:[105,68],half:[52.5,68],quarter:[52.5,34],twoThirds:[70,68],futsal:[40,20]
  };
  const cache=new Map();
  function type(d){return d.pitch===false?"blank":Object.hasOwn(presets,d.field)?d.field:"full"}

  // Один и тот же путь отрисовывается как SVG и как Canvas Path2D.
  function geometry(id){
    if(cache.has(id))return cache.get(id);
    const [length,width]=presets[id],mini=id==="futsal",quarter=id==="quarter";
    const both=id==="full" || mini,mid=mini?20:52.5,y=mini?10:34;
    const unit=994/Math.max(length,width),goalWidth=mini?3:7.32;
    const netScale=unit*goalWidth/(mini?66:94);
    const depth=netScale*(mini?22:27);
    const left=Math.max(28,Math.ceil(depth+5)),top=(680-68*994/105)/2;
    const w=left+length*unit+(both?left:top);
    const h=top+width*unit+(quarter?goalWidth*unit/2+8:top);
    const lines=[],dots=[],cut=[];
    function circle(paths,x,y,r){
      paths.push('M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0');
    }
    function arc(x,y,r,start,end){
      lines.push('M'+(x+r*Math.cos(start))+' '+(y+r*Math.sin(start))+
        'A'+r+' '+r+' 0 0 '+(end>start?1:0)+' '+(x+r*Math.cos(end))+' '+(y+r*Math.sin(end)));
    }
    const pi=Math.PI;
    lines.push('M0 '+width+'V0H'+length,'M'+mid+' 0V'+width);
    if(both)lines.push('M'+length+' 0V'+width);
    if(id==="twoThirds")cut.push('M70 0V68');
    (quarter?cut:lines).push('M0 '+width+'H'+length);
    if(length===mid)arc(mid,y,9.15,quarter?pi:pi/2,1.5*pi);
    else circle(lines,mid,y,mini?3:9.15);
    circle(dots,mid,y,3.5/unit);
    for(const dir of both?[1,-1]:[1]){
      const x=dir===1?0:length;
      const turn=dir===1?0:pi,corner=mini ? .25 : 1;
      arc(x,0,corner,turn,pi/2);
      if(!quarter)arc(x,width,corner,turn,dir===1?-pi/2:1.5*pi);
      if(mini){
        // Две дуги по 6 м от стоек ворот и прямая между ними.
        arc(x,y-1.5,6,-pi/2,dir===1?0:-pi);
        arc(x,y+1.5,6,pi/2,turn);
        lines.push('M'+(x+dir*6)+' '+(y-1.5)+'v3');
        for(const distance of [6,10])circle(dots,x+dir*distance,y,3.5/unit);
      }else{
        for(const depth of [16.5,5.5]){
          const half=depth+goalWidth/2;
          lines.push('M'+x+' '+(y-half)+'h'+dir*depth+'v'+(quarter?half:2*half)+(quarter?'':'H'+x));
        }
        // Концы дуги радиуса 9,15 м лежат точно на линии штрафной.
        const spot=x+dir*11,angle=Math.acos((16.5-11)/9.15);
        arc(spot,y,9.15,turn-angle,quarter?turn:turn+angle);
        circle(dots,spot,y,3/unit);
      }
    }
    const result={w,h,left,top,unit,length,width,both,depth,netScale,y,
      lines:lines.join(""),dots:dots.join(""),cut:cut.join("")};
    cache.set(id,result);
    return result;
  }

  function layout(d){return geometry(Object.hasOwn(presets,d.field)?d.field:"full")}
  // На меньших полях фишки немного крупнее. Масштаб окна и поворот
  // на размер игрока не влияют. Пустой холст наследует размеры поля.
  function playerSize(d){
    const g=layout(d);
    const ratio=Math.sqrt(105/Math.max(g.length,g.width));
    return Math.min(1.45,Math.round(ratio*20)/20);
  }
  function size(d){
    const {w,h}=layout(d);
    return d.or==="h"?[w,h]:[h,w];
  }
  function svg(d){
    const g=layout(d);
    const rotate=d.or==="h"?"":"translate("+g.h+" 0) rotate(90) ";
    return '<g transform="'+rotate+'translate('+g.left+' '+g.top+') scale('+g.unit+')" stroke="#666" stroke-width="'+2.4/g.unit+'" fill="none">'+
      '<path d="'+g.lines+'"/>'+(g.cut?'<path d="'+g.cut+'" stroke-dasharray=".65 .5"/>':"")+
      '<path d="'+g.dots+'" fill="#555" stroke="none"/></g>';
  }
  function paint(ctx,d){
    const g=layout(d);
    ctx.save();
    if(d.or!=="h"){ctx.translate(g.h,0);ctx.rotate(Math.PI/2)}
    ctx.translate(g.left,g.top);
    ctx.scale(g.unit,g.unit);
    ctx.lineWidth=2.4/g.unit;
    ctx.strokeStyle="#666";
    ctx.lineCap="butt";
    ctx.setLineDash([]);
    ctx.stroke(new Path2D(g.lines));
    if(g.cut){ctx.setLineDash([.65,.5]);ctx.stroke(new Path2D(g.cut))}
    ctx.fillStyle="#555";
    ctx.fill(new Path2D(g.dots));
    ctx.restore();
  }

  function goals(d){
    const g=layout(d),y=g.top+g.y*g.unit;
    return (g.both?[0,1]:[0]).map(end=>{
      const x=g.left+(end?g.length*g.unit+g.depth/2:-g.depth/2);
      const vertical=d.or!=="h";
      return I(d.field==="futsal"?"goalF":"goalL",vertical?g.h-y:x,vertical?x:y,
        {c:GY,s:g.netScale,r:(vertical?0:270)+end*(vertical?180:-180)});
    });
  }
  function isGoal(s,list){
    return list.some(g=>s.k===g.k && Math.abs(s.x-g.x)<.001 && Math.abs(s.y-g.y)<.001 &&
      Math.abs(s.s-g.s)<.001 && s.r%360===g.r);
  }
  function addGoals(d){
    if(!d || d.dg || d.pitch===false)return;
    d.field=type(d);
    d.shapes.unshift(...goals(d).filter(g=>!d.shapes.some(s=>isGoal(s,[g]))));
    d.dg=1;
  }
  function rotate(d){
    const [w,h]=size(d),cw=d.or==="h";
    const turn=(x,y)=>cw?[h-y,x]:[y,w-x];
    for(const s of d.shapes){
      if(s.a){
        s.a=turn(...s.a);
        s.b=turn(...s.b);
      }else if(s.t==="p"){
        for(const p of s.p)[p.x,p.y]=turn(p.x,p.y);
      }else{
        const center=s.t==="i"?s:ctr0(s);
        const [x,y]=turn(center.x,center.y);
        mv(s,x-center.x,y-center.y);
        s.r=((s.r||0)+(cw?90:270))%360;
      }
    }
    d.or=cw?"v":"h";
  }
  function change(d,id){
    if(!Object.hasOwn(names,id) || type(d)===id)return;
    const old=size(d),defaults=goals(d),oldPlayerSize=playerSize(d);
    d.shapes=d.shapes.filter(s=>!isGoal(s,defaults));
    d.pitch=id!=="blank";
    if(d.pitch){
      d.field=id;
      const g=layout(d);
      // В бланке место для рисунка выше, чем шире.
      d.or=g.w>g.h?"v":"h";
      const [w,h]=size(d),k=Math.min(w/old[0],h/old[1]);
      const playerRatio=playerSize(d)/oldPlayerSize;
      for(const s of d.shapes){
        const c=ctr0(s);
        mv(s,(c.x-old[0]/2)*k+w/2-c.x,(c.y-old[1]/2)*k+h/2-c.y);
        const factor=s.k==="player"?playerRatio:k;
        if(factor!==1)scaleS(s,factor);
      }
      d.shapes.unshift(...goals(d));
    }
    d.dg=1;
  }

  // У старой кнопки в карточке менялся только фон. Чиним лишь точные
  // позиции заводских ворот, не переносим расставленный тренером инвентарь.
  function upgrade(d){
    if(d.field || !d.dg)return;
    const legacy=s=>s.k==="goalL" && s.c===GY && s.s===.68;
    const old=d.shapes.filter(legacy);
    const horizontal=old.filter(s=>s.y===340 && (s.x===16 || s.x===1034));
    const vertical=old.filter(s=>s.x===340 && (s.y===16 || s.y===1034));
    const h=d.or==="h";
    const flipped=(h?vertical:horizontal).length===2 && !(h?horizontal:vertical).length;
    if(flipped){
      d.or=h?"v":"h";
      rotate(d);
    }
    const replacements=goals(d);
    const original=flipped?(h?vertical:horizontal):(h?horizontal:vertical);
    for(const s of original){
      Object.assign(s,replacements[(h?s.x:s.y)===16?0:1]);
    }
    if(old.length)d.field="full";
  }
  return {names,type,size,playerSize,svg,paint,change,rotate,upgrade,addGoals};
})();
function DIM(d){return Pitch.size(d)}
function addGoals(d){Pitch.addGoals(d)}
