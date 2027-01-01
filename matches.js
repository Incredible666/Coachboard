/* Одна карточка на событие календаря. Сведения об игре перемещаются вместе с ним. */
"use strict";
const Matches=(()=>{
  const sections={prepare:"Подготовка",squad:"Заявка",review:"Итоги"};
  const groups={prepare:{opponent:"Особенности соперника",plan:"План игры",standards:"Стандартные положения"},
    review:{principles:"Выполнение игровых принципов",report:"Разбор матча",next:"Задачи следующего микроцикла"}};
  const roles={start:"Старт",bench:"Запас"};
  let filter="",tab="prepare",selected;
  function valid(e){
    const d=e.matchData;
    return d===undefined || (Calendar.isMatch(e) && isRecord(d) &&
      [...Object.keys(groups.prepare),...Object.keys(groups.review)].every(k=>d[k]===undefined || typeof d[k]==="string") &&
      ["ours","theirs"].every(k=>d[k]===undefined || d[k]==="" || (Number.isInteger(d[k]) && d[k]>=0 && d[k]<=999)) &&
      (d.squad===undefined || validCollection(d.squad,p=>typeof p.name==="string" && ["start","bench"].includes(p.role) &&
        (p.shirt===undefined || Number.isInteger(p.shirt) && p.shirt>=1 && p.shirt<=99))));
  }
  const score=d=>Number.isInteger(d?.ours) && Number.isInteger(d?.theirs)?d.ours+" : "+d.theirs:"";
  function summary(e){
    const d=e.matchData || {},roster=d.squad || [];
    const start=roster.filter(p=>p.role==="start").length;
    const goal=d.plan || d.opponent;
    const info=e.eventStatus==="done"?d.report:goal;
    const link=(key,label,value)=>`<a href="#matches/${e.id}" data-game-tab="${key}">
      <small>${label}</small><b>${value}</b>${ic("chevron","i s")}</a>`;
    return `<article class="game-tile"><a class="game-card" href="#matches/${e.id}">
      <span>${sd(e.date)} · ${es(e.time)}<small>${es(e.age)}</small></span>
      <strong>${es(Calendar.name(e))}<small>${es([e.subject,e.place].filter(Boolean).join(" · "))}</small></strong>
      <span>${score(d) || Calendar.statuses[e.eventStatus]}</span>${ic("chevron","i s")}</a>
      ${info?`<p>${es(info)}</p>`:""}
      ${e.eventStatus==="cancel"?"":`<div class="game-actions">
        ${link("prepare","Подготовка",d.plan?"План игры":"Составить план")}
        ${link("squad","Заявка",roster.length?`Старт · ${start} &nbsp; Запас · ${roster.length-start}`:"Выбрать игроков")}
        ${link("review","Итоги",d.report?"Открыть разбор":"Счёт и разбор")}
      </div>`}</article>`;
  }
  function list(){
    const games=Calendar.records().filter(Calendar.isMatch);
    const ages=[...new Set(games.map(e=>e.age))];
    if(!ages.includes(filter))filter="";
    const rows=games.filter(e=>!filter || e.age===filter);
    const done=rows.filter(e=>e.eventStatus==="done").reverse();
    const planned=rows.filter(e=>!["cancel","done"].includes(e.eventStatus));
    const upcoming=planned.filter(e=>e.date>=td());
    const outstanding=planned.filter(e=>e.date<td()).reverse();
    const section=(label,items)=>items.length?`<section class="game-group"><h3>${label} · ${items.length}</h3>${items.map(summary).join("")}</section>`:"";
    return `<section id="matches"><div class="vh"><div><div class="ab s"></div><h2>Матчевая деятельность</h2>
      <p class="sub">Подготовка к игре, заявка и разбор</p></div>
      <div class="ca"><select class="in" id="gameAge" aria-label="Возраст"><option value="">Все возрасты</option>
      ${ages.map(a=>`<option ${a===filter?"selected":""}>${es(a)}</option>`).join("")}</select>
      <button class="btn p" data-game="new">${ic("plus","i s")}Добавить игру</button></div></div>
      ${!rows.length?'<div class="empty"><b>Пока нет игр</b>Добавьте матч здесь или в календаре.</div>':""}
      ${section("Предстоящие игры",upcoming)}${section("Ждут результата",outstanding)}
      ${section("Сыграно",done)}${section("Отменено",rows.filter(e=>e.eventStatus==="cancel").reverse())}</section>`;
  }
  function number(e,p){
    return e.matchData?.squad?.find(x=>x.id===p.id)?.shirt ?? Players.numberAt(p,e.teamId,e.date);
  }
  function duplicates(e){
    const used=new Set(),repeat=new Set();
    for(const entry of e.matchData?.squad || []){
      const n=number(e,S.players.find(p=>p.id===entry.id) || entry);
      if(n && used.has(n))repeat.add(n);
      used.add(n);
    }
    return [...repeat];
  }
  function roster(d,e){
    const squad=d.squad || [];
    const live=new Map(S.players.map(p=>[p.id,p]));
    const all=[...S.players,...squad.filter(p=>!live.has(p.id))];
    const repeated=duplicates(e);
    return `${squad.length?Medical.warnings(e):""}<h3>Старт · ${squad.filter(p=>p.role==="start").length} &nbsp; Запас · ${squad.filter(p=>p.role==="bench").length}</h3>
      ${squad.length?`<div class="t-bar"><span class="sub">№ на матч · оставьте пустым для номера из профиля</span>
      <button class="btn sm p" data-game="board">На доску</button></div>`:""}
      <p id="shirtWarning" role="alert">${repeated.length?"Повторяются номера в заявке · "+repeated.join(", "):""}</p>
      <div class="game-roster">${all.map(p=>{
        const entry=squad.find(x=>x.id===p.id);
        const info=!live.has(p.id)?"Вне текущего состава":p.scout?.available;
        const base=Players.numberAt(p,e.teamId,e.date),number=entry?.shirt ?? base;
        return `<div class="game-member"><label class="${entry?"picked":""}"><span><b data-game-number="${p.id}">${number?"№ "+number+" · ":""}</b>${es(p.name)}${p.gk?" · ВР":""}
          ${info && info!=="Доступен"?`<small class="shared">${live.has(p.id)?"Тренер · ":""}${es(info)}</small>`:""}
          ${live.has(p.id) && e.eventStatus!=="cancel"?Medical.coach(p,e.date,true):""}</span>
          <select class="in" data-roster="${p.id}"><option value="">Вне заявки</option>
          ${Object.entries(roles).map(([v,n])=>`<option value="${v}" ${entry?.role===v?"selected":""}>${n}</option>`).join("")}</select></label>
          ${entry?`<label class="game-shirt">№ на матч<input type="number" class="in" min="1" max="99" data-shirt="${p.id}"
            aria-label="Номер на матч · ${es(p.name)}" placeholder="${base || '—'}" value="${entry.shirt ?? ''}"></label>`:""}</div>`;
      }).join("") || '<a href="#club">Добавьте игроков в состав</a>'}</div>`;
  }
  function view(id){
    if(!id){selected=null;return list()}
    const e=S.club.schedule?.find(x=>x.id===id && Calendar.isMatch(x));
    if(!e)return '<a class="btn" href="#matches">Игра не найдена · К матчам</a>';
    if(selected!==id){selected=id;tab=e.eventStatus==="done"?"review":"prepare"}
    const d=e.matchData || {};
    const scoreField=(key,name)=>`<label>${name}<input class="in" type="number" min="0" max="999" data-result="${key}" value="${d[key]??""}"></label>`;
    return `<section id="game" data-id="${id}">
      <div class="dt"><a class="btn sm" href="#matches">${ic("lf","i s")}К матчам</a><span style="flex:1"></span>
        <span class="sd" id="sv"><i></i>Сохранено</span><button class="btn sm" data-game="edit">${ic("calendar","i s")}Изменить событие</button></div>
      <div class="pn game-hero"><div><small>${es(e.subject)} · ${es(e.age)} · ${Calendar.statuses[e.eventStatus]}</small>
        <h2>${es(Calendar.name(e))}</h2><p>${es([sd(e.date),e.time,e.place].filter(Boolean).join(" · "))}</p></div>
        <strong id="gameScore">${score(d) || "— : —"}</strong></div>
      ${e.eventNotes?`<p class="game-notes">${es(e.eventNotes)}</p>`:""}
      <div class="switcher">${Object.entries(sections).map(([key,title])=>`<button data-game="${key}" aria-pressed="${tab===key}">${title}</button>`).join("")}</div>
      <div class="pn game-body">${tab==="review"?`<div class="ca">${scoreField("ours","Наши голы")}${scoreField("theirs","Голы соперника")}
        ${e.eventStatus!=="done" && e.eventStatus!=="cancel"?'<button class="btn sm p" data-game="finish">Отметить проведённой</button>':""}</div>`:""}
        ${tab==="squad"?roster(d,e):Object.entries(groups[tab]).map(([key,title])=>
          `<label class="f">${title}<textarea class="in" data-game-text="${key}" rows="4">${es(d[key])}</textarea></label>`).join("")}</div></section>`;
  }
  const current=()=>S.club.schedule?.find(e=>e.id===$("#game")?.dataset.id);
  document.addEventListener("click",ev=>{
    const nav=ev.target.closest("[data-game-tab]");
    if(nav){
      selected=nav.hash.split("/")[1];
      tab=nav.dataset.gameTab;
      return;
    }
    const action=ev.target.closest("[data-game]")?.dataset.game;
    if(!action)return;
    if(action==="new")return Calendar.edit(null,td(),undefined,undefined,filter);
    const e=current();
    if(!e)return;
    if(action==="board")return Tactics.fromMatch(e);
    if(action==="edit")return Calendar.edit(e);
    if(action==="finish"){
      e.eventStatus="done";e.upd=Date.now();save();
    }else tab=action;
    render(1);
  });
  document.addEventListener("input",ev=>{
    const t=ev.target,{result,gameText}=t.dataset;
    if(t.dataset.shirt){
      const e=current(),entry=e.matchData.squad.find(x=>x.id===t.dataset.shirt);
      if(!t.validity.valid)return;
      if(t.value)entry.shirt=t.valueAsNumber;
      else delete entry.shirt;
      const n=entry.shirt ?? Players.numberAt(S.players.find(p=>p.id===entry.id) || entry,e.teamId,e.date);
      $(`[data-game-number="${entry.id}"]`).textContent=n?"№ "+n+" · ":"";
      const repeated=duplicates(e);
      $("#shirtWarning").textContent=repeated.length?"Повторяются номера в заявке · "+repeated.join(", "):"";
      e.upd=Date.now();autos();
      return;
    }
    if(!result && !gameText)return;
    const e=current(),d=e.matchData ||= {};
    if(result){
      if(!t.validity.valid)return;
      d[result]=t.value===""?"":t.valueAsNumber;
      $("#gameScore").textContent=score(d)||"— : —";
    }else d[gameText]=t.value;
    e.upd=Date.now();autos();
  });
  document.addEventListener("change",ev=>{
    const t=ev.target;
    if(t.dataset.result && !t.validity.valid){
      t.value=current()?.matchData?.[t.dataset.result]??"";
      toast("Укажите целое число голов от 0 до 999","err");
      return;
    }
    if(t.id==="gameAge"){filter=t.value;render(1);return}
    if(t.dataset.shirt && !t.validity.valid){
      t.value=current().matchData.squad.find(x=>x.id===t.dataset.shirt).shirt ?? "";
      return toast("Укажите целый номер от 1 до 99","err");
    }
    const id=t.dataset.roster;
    if(!id)return;
    const e=current(),d=e.matchData ||= {},squad=d.squad ||= [];
    const member=squad.find(p=>p.id===id);
    if(!t.value)d.squad=squad.filter(p=>p.id!==id);
    else if(member)member.role=t.value;
    else squad.push({id,role:t.value,name:S.players.find(p=>p.id===id).name});
    e.upd=Date.now();save();render(1);
  });
  return {valid,view,number,duplicates};
})();
