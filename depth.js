/* Состав по сезонам и схемам. Профиль игрока общий, приоритет на позиции — в плане. */
"use strict";
const Depth=(()=>{
  let position=0,overview=false;
  const shapes=Tactics.formations;
  const season=()=>new Date().getFullYear();
  const base=()=>S.club.depth || {year:season(),shape:"4-3-3",target:2,plans:[]};
  const feet=["Не указана","Правая","Левая","Обе"];
  const readiness=["Доступен","Ограничения","Недоступен"];
  const defaults={foot:feet[0],level:0,potential:0,available:readiness[0],note:""};
  const profile=p=>p.scout || defaults;
  const validYear=v=>Number.isInteger(v) && v>=1900 && v<=9999;
  function valid(club,players){
    if(!players.every(({scout:s})=>s===undefined || (isRecord(s) && feet.includes(s.foot) &&
      readiness.includes(s.available) && typeof s.note==="string" &&
      [s.level,s.potential].every(v=>Number.isInteger(v) && v>=0 && v<=5))))return false;
    const d=club.depth;
    if(d===undefined)return true;
    const seen=new Set();
    return isRecord(d) && validYear(d.year) && shapes.includes(d.shape) &&
      [1,2,3,4].includes(d.target) && Array.isArray(d.plans) && d.plans.every(p=>{
        if(!isRecord(p) || !validYear(p.year) || !shapes.includes(p.shape))return false;
        const key=p.year+"/"+p.shape;
        if(seen.has(key))return false;
        seen.add(key);
        return Array.isArray(p.slots) && p.slots.length===11 && p.slots.every(row=>
          Array.isArray(row) && row.every(validId) && new Set(row).size===row.length);
      });
  }
  const labels={ВР:"Вратарь",ЛЗ:"Левый защитник",ПЗ:"Правый защитник",ЦЗ:"Центральный защитник",
      ОП:"Опорный полузащитник",ЛП:"Левый полузащитник",ПП:"Правый полузащитник",ЦП:"Центральный полузащитник",
      АП:"Атакующий полузащитник",ЛФ:"Левый нападающий",ПФ:"Правый нападающий",ЦФ:"Центральный нападающий"};
  function roles(shape){
    const lines=shape.split("-").map(Number),spots=[{short:"ВР",x:50,y:91,title:labels.ВР}];
    lines.forEach((count,i)=>{
      const last=lines.length-1,wide=count>=4;
      const codes=i===0?(wide?["ЛЗ","ЦЗ","ЦЗ","ПЗ"]:["ЦЗ","ЦЗ","ЦЗ"]):
        i===last?(count===3?["ЛФ","ЦФ","ПФ"]:Array(count).fill("ЦФ")):
        wide?["ЛП",...Array(count-2).fill("ЦП"),"ПП"]:
        Array(count).fill(last===3 && i===2?"АП":last===3 && count<=2?"ОП":"ЦП");
      codes.forEach((code,j)=>{
        const repeated=codes.filter(x=>x===code).length>1;
        const side=j<(count-1)/2?"левее":j>(count-1)/2?"правее":"центр";
        spots.push({short:code,title:labels[code]+(repeated?" · "+side:""),
          x:count===1?50:count===2?31+j*38:12+j*76/(count-1),y:70-i*59/last});
      });
    });
    return spots;
  }
  const planFor=(d,year=d.year)=>d.plans.find(p=>p.year===year && p.shape===d.shape);
  function slotsFor(d){
    const saved=planFor(d),live=new Set(S.players.map(p=>p.id));
    if(saved)return saved.slots.map(row=>row.filter(id=>live.has(id)));
    return Array.from({length:11},(_,i)=>i?[]:S.players.filter(p=>p.gk).map(p=>p.id));
  }
  function analyze(slots,target){
    const people=new Map(S.players.map(p=>[p.id,p]));
    const counts=new Map();
    for(const id of slots.flat())counts.set(id,(counts.get(id)||0)+1);
    return slots.map(ids=>{
      const ready=ids.filter(id=>profile(people.get(id)).available==="Доступен");
      const exclusive=ready.filter(id=>counts.get(id)===1).length;
      const tone=!ready.length?"red":exclusive<target?"amber":"green";
      const label=!ready.length?"Нужен игрок":ready.length<target?"Нужна замена":exclusive<target?"Совмещение":"Закрыта";
      return {ids,ready:ready.length,tone,label,shared:ids.filter(id=>counts.get(id)>1)};
    });
  }
  const options=(values,current)=>values.map(v=>`<option ${v===current?"selected":""}>${es(v)}</option>`).join("");
  const button=(act,content,attrs="",cls="btn sm")=>`<button type="button" class="${cls}" data-depth="${act}" ${attrs}>${content}</button>`;
  function savePlan(d,slots,year=d.year){
    const old=planFor(d,year);
    const plans=d.plans.filter(p=>p!==old);
    plans.push({shape:d.shape,year,slots});
    store({...d,year,plans});
  }
  function store(d){
    S.club.depth=d;save();render(1);
  }
  function rating(n){
    return n?`<span class="score" aria-label="${n} из 5">${"★".repeat(n)}<i>${"★".repeat(5-n)}</i></span>`:"—";
  }
  function table(slot,spots,slots){
    const players=new Map(S.players.map(p=>[p.id,p]));
    if(overview)return `<div class="depth-table"><table><thead><tr><th>Позиция</th><th>Кандидаты по порядку</th><th>Доступны</th><th>Оценка</th></tr></thead><tbody>
      ${spots.map((s,i)=>`<tr><td>${button("slot",s.title,'data-slot="'+i+'"',"role-link")}</td>
      <td>${slots[i].ids.map(id=>es(players.get(id).name)).join(" · ") || "—"}</td><td>${slots[i].ready} / ${slots[i].ids.length}</td>
      <td><b class="depth-status ${slots[i].tone}">${slots[i].label}</b></td></tr>`).join("")}</tbody></table></div>`;
    if(!slot.ids.length)return `<div class="depth-empty">${ic("users","i x")}<h3>Кандидаты не выбраны</h3>
      <p>Добавьте игроков из состава и расставьте их по приоритету.</p>${button("add","Выбрать игроков")}</div>`;
    return `<div class="depth-table"><table><thead><tr><th>Порядок</th><th>Игрок · год</th><th>Нога</th><th>Уровень</th><th>Потенциал</th><th>По оценке тренера</th><th></th></tr></thead><tbody>
      ${slot.ids.map((id,i)=>{
        const p=players.get(id),s=profile(p);
        const shared=slot.shared.includes(id)?slots.flatMap((row,k)=>k!==position && row.ids.includes(id)?[spots[k].title]:[]):[];
        return `<tr data-player="${id}"><td><div class="rank-player"><b>${i+1}</b>
          ${button("up","↑",'aria-label="Поднять" '+(!i?"disabled":""),"ib")}${button("down","↓",'aria-label="Опустить" '+(i===slot.ids.length-1?"disabled":""),"ib")}</div></td>
          <td>${button("edit",es(p.name || "Без имени"),"","role-link")}<small>${es(p.year || "Год не указан")} · ${p.gk?"Вратарь":"Полевой"}</small>
          ${shared.length?`<small class="shared">Также · ${shared.join(", ")}</small>`:""}${s.note?`<small>${es(s.note)}</small>`:""}</td>
          <td>${s.foot===feet[0]?"—":s.foot}</td><td>${rating(s.level)}</td><td>${rating(s.potential)}</td>
          <td><span class="depth-status ${["green","amber","red"][readiness.indexOf(s.available)]}">${s.available}</span></td>
          <td><div class="rank-player">${button("edit",ic("edit","i s"),'title="Оценка игрока"',"ib")}${button("remove",ic("x","i s"),'title="Снять с позиции"',"ib")}</div></td></tr>`;
      }).join("")}</tbody></table></div>`;
  }
  function view(){
    const d=base(),spots=roles(d.shape),rows=analyze(slotsFor(d),d.target),current=rows[position];
    const years=[...new Set([season(),season()+1,season()+2,d.year,...d.plans.map(p=>p.year)])].sort();
    const board=S.club.tactics?.draft;
    return `${Tactics.tabs("depth")}<section id="depth"><div class="vh"><div><div class="ab t"></div><h2>Планировщик состава</h2></div>
      <div class="depth-controls"><label>Сезон <select class="in" data-depth-field="year">${options(years,d.year)}</select></label>
      ${button("copy",ic("copy","i s")+" На следующий сезон")}</div></div>
      <div class="depth-controls depth-tools"><label>Схема <select class="in" data-depth-field="shape">${options(shapes,d.shape)}</select></label>
      <label>Игроков на место <select class="in" data-depth-field="target">${options([1,2,3,4],d.target)}</select></label>
      ${board && shapes.includes(board.kind)?button("board","Из тактической доски · "+board.kind):""}
      ${button("overview",overview?"К позиции":"Все позиции")}</div>
      <div class="depth-layout"><div class="depth-pitch">
        <svg viewBox="0 0 100 130" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="white" stroke-width=".5">
        <path d="M4 4H96V126H4ZM4 65H96M22 4V23H78V4M22 126V107H78V126M37 4V11H63V4M37 126V119H63V126"/>
        <circle cx="50" cy="65" r="13"/><path d="M42 23Q50 31 58 23M42 107Q50 99 58 107"/></g></svg>
        ${spots.map((p,i)=>button("slot",`<b>${p.short}</b><small>${rows[i].ready}/${d.target}</small>`,
          `data-slot="${i}" style="left:${p.x}%;top:${p.y}%" title="${p.title} · ${rows[i].label}" aria-pressed="${!overview && position===i}"`,
          "depth-spot "+rows[i].tone)).join("")}</div>
      <div class="depth-main"><div class="depth-counts">${["green","amber","red"].map((tone,i)=>
        `<span class="${tone}"><b>${rows.filter(r=>r.tone===tone).length}</b>${["Закрыты","Нужна подстраховка","Нет доступных"][i]}</span>`).join("")}</div>
      <div class="depth-box"><div class="depth-head"><div><h3>${overview?"Глубина состава":spots[position].title}</h3>
      ${overview?"":`<span class="depth-status ${current.tone}">${current.label}</span> <small>Доступны · ${current.ready} из ${d.target} необходимых</small>`}</div>
      ${overview?"":button("add",ic("plus","i s")+"Игроки","","btn sm p")}</div>
      ${table(current,spots,rows)}</div>
      <p class="depth-note">Выберите позицию на поле. Цифры показывают, сколько игроков доступно и сколько нужно. Для зелёной отметки нужны отдельные игроки без совмещения.</p>
      <p class="depth-note">Уровень и потенциал оценивает тренер. По умолчанию игрок доступен. Нажмите на имя, чтобы изменить данные во всех планах.</p></div></div></section>`;
  }


  function editPlayer(p){
    const s=profile(p);
    const stars=k=>[0,1,2,3,4,5].map(n=>`<option value="${n}" ${s[k]===n?"selected":""}>${n?"★".repeat(n):"Без оценки"}</option>`).join("");
    modal(`<form id="scoutForm"><h3>${es(p.name)}</h3><p class="ms">Данные игрока для всех позиций и сезонов</p>
      <div class="mg"><label>Ведущая нога<select class="in" name="foot">${options(feet,s.foot)}</select></label>
      <label>По оценке тренера<select class="in" name="available">${options(readiness,s.available)}</select></label>
      <label>Уровень<select class="in" name="level">${stars("level")}</select></label>
      <label>Потенциал<select class="in" name="potential">${stars("potential")}</select></label></div>
      <label>Наблюдения тренера<textarea class="in" name="note" maxlength="400">${es(s.note)}</textarea></label>
      <div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button><button class="btn p">Сохранить</button></div></form>`);
    $("#scoutForm").onsubmit=ev=>{
      ev.preventDefault();
      const scout=Object.fromEntries(new FormData(ev.target));
      scout.level=+scout.level;scout.potential=+scout.potential;
      p.scout=scout;save();mclose();render(1);
    };
  }
  function choose(d,slots){
    const row=slots[position];
    modal(`<form id="depthSelect"><h3>${roles(d.shape)[position].title}</h3>
      <p class="ms">Отметьте всех кандидатов на эту позицию. Порядок уже выбранных игроков сохранится.</p>
      <input class="in" type="search" placeholder="Найти игрока"><div class="depth-choices">${S.players.map(p=>
      `<label><input class="ck" name="candidate" type="checkbox" value="${p.id}" ${row.includes(p.id)?"checked":""}>
      ${es(p.name)}<small>${p.gk?"ВР":"Полевой"} · ${es(p.year || "—")} · ${profile(p).available}</small></label>`).join("") || "Сначала добавьте игроков в состав."}</div>
      <div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button><button class="btn p">Сохранить</button></div></form>`);
    const form=$("#depthSelect");
    form.querySelector("[type=search]").oninput=ev=>{
      for(const label of form.querySelectorAll("label"))label.hidden=!Themes.fold(label.textContent).includes(Themes.fold(ev.target.value));
    };
    form.onsubmit=ev=>{
      ev.preventDefault();
      const ids=new FormData(form).getAll("candidate");
      slots[position]=[...row.filter(id=>ids.includes(id)),...ids.filter(id=>!row.includes(id))];
      mclose();savePlan(d,slots);
    };
  }
  document.addEventListener("change",ev=>{
    const k=ev.target.dataset.depthField;
    if(!k)return;
    const d=base();
    store({...d,[k]:k==="shape"?ev.target.value:Number(ev.target.value)});
  });
  document.addEventListener("click",ev=>{
    const el=ev.target.closest("[data-depth]");
    if(!el)return;
    const d=base(),slots=slotsFor(d),row=slots[position];
    const id=el.closest("[data-player]")?.dataset.player,i=row.indexOf(id);
    switch(el.dataset.depth){
      case "slot":position=Number(el.dataset.slot);overview=false;render(1);return;
      case "overview":overview=!overview;render(1);return;
      case "edit":return editPlayer(S.players.find(p=>p.id===id));
      case "add":return choose(d,slots);
      case "copy":{
        const year=d.year+1;
        if(!validYear(year))return;
        const copy=()=>savePlan(d,slots,year);
        if(planFor(d,year))conf("Заменить план на "+year+"?",d.shape+" · Текущая расстановка этого сезона будет заменена.","Заменить",copy);
        else copy();
        return;
      }
      case "board":{
        const board=S.club.tactics.draft;
        const dest={...d,shape:board.kind};
        const next=slotsFor(dest);
        board.spots.forEach((s,j)=>{
          const pid=s.player?.id;
          if(pid && S.players.some(p=>p.id===pid))next[j]=[pid,...next[j].filter(x=>x!==pid)];
        });
        conf("Взять игроков с доски?",board.kind+" · Игроки с доски станут первыми по номерам позиций. Остальные кандидаты сохранятся.","Применить",()=>savePlan(dest,next));
        return;
      }
      case "remove":row.splice(i,1);break;
      case "up":case "down":{
        const j=i+(el.dataset.depth==="up"?-1:1);
        if(i<0 || j<0 || j>=row.length)return;
        [row[i],row[j]]=[row[j],row[i]];break;
      }
      default:return;
    }
    savePlan(d,slots);
  });
  return {view,valid,labels,feet,readiness,profile};
})();
