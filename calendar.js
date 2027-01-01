/* Единое расписание. Конспект сам служит записью тренировки. */
"use strict";
const Calendar=(()=>{
  const types={training:"Тренировка",match:"Матч",game:"Игра",other:"Мероприятие",off:"Выходной"};
  const subjects={
    training:["Поле","Зал","Индивидуальная работа","Физподготовка","Теория","Восстановление","Реабилитация"],
    match:["Официальный","Товарищеский","Кубковый","Турнир"],
    game:["Контрольная","Двусторонняя","Учебная"],
    other:["Собрание","Теория","Физподготовка","Тестирование","Обследование","Сборы","Другое"],off:["Отдых","Отпуск"]
  };
  const statuses={plan:"Запланировано",done:"Проведено",cancel:"Отменено",unknown:"Без статуса"};
  const periods={month:"Месяц",week:"Неделя",day:"День",year:"Год"};
  const state={date:td(),period:"month",view:"grid",age:"",teamId:"",type:"",status:""};
  const dateOK=s=>typeof s==="string" && /^\d{4}-\d\d-\d\d$/.test(s) && microDate(s,0)===s;
  const navigable=s=>dateOK(s) && s>="1001-01-01" && s<="9998-12-31";
  const isMatch=e=>e.type==="game" || e.type==="match";
  function validDoc(d){
    return (d.type===undefined || d.type==="training") &&
      (d.eventStatus===undefined || Object.hasOwn(statuses,d.eventStatus)) &&
      [d.eventTitle,d.subject,d.eventNotes].every(s=>s===undefined || typeof s==="string");
  }
  function valid(events){
    return events===undefined || validCollection(events,e=>dateOK(e.date) &&
      Matches.valid(e) && e.type!=="training" && Object.hasOwn(types,e.type) && Object.hasOwn(statuses,e.eventStatus) &&
      [e.eventTitle,e.time,e.place,e.age,e.subject,e.eventNotes].every(s=>typeof s==="string"));
  }
  function records(){
    return [...S.docs.filter(d=>dateOK(d.date)).map(d=>({
      id:d.id,teamId:d.teamId,roster:d.roster,session:d.taskSource?.microId && d.taskSource.date===d.date?"ТЗ "+(d.taskSource.slot===1?2:1):"",type:"training",age:d.age,date:d.date,place:d.place,time:d.time,subject:d.subject || "Поле",
      eventTitle:d.eventTitle || "",eventNotes:d.eventNotes || "",eventStatus:d.eventStatus || "unknown"
    })),...S.club.schedule || []].sort((a,b)=>a.date.localeCompare(b.date) ||
      String(a.time || "").localeCompare(String(b.time || ""),"ru",{numeric:true}));
  }
  const key=e=>(e.type==="training"?"d-":"e-")+e.id;
  const name=e=>e.eventTitle || (e.type==="training" && e.subject==="Поле"?types.training:e.subject || types[e.type]);
  const options=(values,current)=>Object.entries(values).map(([v,n])=>
    `<option value="${es(v)}" ${v===current?"selected":""}>${es(n)}</option>`).join("");
  const names=a=>Object.fromEntries(a.map(v=>[v,v]));
  const teamNames=()=>Object.fromEntries(Season.teams().map(t=>[t.id,t.name]));
  function openDay(date,teamId="",age=""){
    Object.assign(state,{date,period:"day",view:"grid",teamId,age,type:"",status:""});
    location.hash="calendar";
  }
  function openSeason(plan,date){
    Object.assign(state,{date,period:"month",view:"grid",teamId:plan.teamId || "",
      age:plan.teamId || plan.age==="Все возрасты"?"":plan.age,type:"",status:""});
    location.hash="calendar";
  }
  // Именованные события принадлежат команде. Общие сверяем с её возрастом на дату события.
  function forTeam(e){
    if(!state.teamId)return true;
    if(e.teamId)return e.teamId===state.teamId;
    return S.annual.some(p=>p.teamId===state.teamId && Season.includes(p,e.date) && Season.belongs(p,e));
  }
  function seasonPeriods(start,end){
    const {teamId,age}=state;
    return S.annual.filter(p=>(!teamId || p.teamId===teamId) && (!age || p.age===age || p.age==="Все возрасты"))
      .flatMap(plan=>Season.periodsOf(plan).filter(r=>r.from<end && r.to>=start).map(r=>{
        const label=[Season.teamName(plan.teamId),plan.age,r.name].filter(Boolean).join(" · ");
        return {...r,label,planId:plan.id,color:Season.periodColor(r)};
      })).sort((a,b)=>a.from.localeCompare(b.from));
  }
  function periodLinks(ranges,start){
    if(!ranges.length)return "";
    return `<section class="period-list cal-periods" aria-label="Периоды сезона">${ranges.map(r=>`
      <a class="period-item" href="#annual/${r.planId}" data-plan="${r.planId}" data-season-day="${r.from<start?start:r.from}"
         style="--period-color:var(--${r.color})">
        <span>${Season.dates(r)} ${ic("chevron","i s")}</span><b>${es(r.label)}</b>
        ${r.goals?`<small>${es(r.goals)}</small>`:""}
      </a>`).join("")}</section>`;
  }
  const firstDay=s=>s.slice(0,7)+"-01";
  function shiftMonth(date,n){
    const first=new Date(firstDay(date)+"T12:00:00");
    first.setMonth(first.getMonth()+n);
    const target=iso(first);
    first.setMonth(first.getMonth()+1,0);
    return microDate(target,Math.min(first.getDate(),Number(date.slice(-2)))-1);
  }
  function range(){
    const {date,period}=state;
    let start=firstDay(date),end=shiftMonth(start,1);
    if(period==="week"){
      start=microDate(date,-WD.indexOf(microWeekday(date)));end=microDate(start,7);
    }else if(period==="year"){
      start=date.slice(0,4)+"-01-01";end=shiftMonth(start,12);
    }else if(period==="day"){
      start=date;end=microDate(date,1);
    }
    return {start,end};
  }
  function eventButton(e,wide=false){
    const count=Medical.flagged(e,true).length;
    const status=e.eventStatus,desc=[count && "Проверить допуск · "+count,e.time,e.age,Season.teamName(e.teamId),e.session,types[e.type],name(e),e.place,statuses[status]].filter(Boolean).join(" · ");
    return `<button type="button" class="cal-event ${e.type} ${status}" draggable="true" data-event="${key(e)}" title="${es(desc)}" aria-label="${es(desc)}">
      ${wide?`<span>${sd(e.date)}<br>${es(e.time)}</span>`:""}
      <span><b>${count?ic("alert","i s med-indicator"):""}${status==="done"?"✓ ":status==="cancel"?"× ":""}${wide?"":es((e.time||"").split(/[–—-]/)[0])+" "}${es(name(e))}</b>
      <small>${es([e.age,Season.teamName(e.teamId),e.session,wide?types[e.type]:"",e.subject===name(e)?"":e.subject,e.place].filter(Boolean).join(" · "))}</small></span>
      ${wide?`<span>${statuses[status]}</span>`:""}</button>`;
  }
  function grid(items,start,end,ranges){
    if(state.period==="year"){
      return '<div class="cal-year">'+MON.map((month,i)=>{
        const date=shiftMonth(start,i),rows=items.filter(e=>e.date.startsWith(date.slice(0,7)));
        return `<button data-cal="month" data-day="${date}"><b>${month}</b>
          <span>Тренировки · ${rows.filter(e=>e.type==="training").length}</span>
          <span>Игры и матчи · ${rows.filter(isMatch).length}</span><small>Всего · ${rows.length}</small></button>`;
      }).join("")+'</div>';
    }
    const from=microDate(start,-WD.indexOf(microWeekday(start)));
    const until=microDate(end,(7-WD.indexOf(microWeekday(end)))%7);
    let html=WD.map(w=>'<b>'+w+'</b>').join("");
    for(let day=from;day<until;day=microDate(day,1)){
      const rows=items.filter(e=>e.date===day);
      const n=state.period==="month"?3:rows.length;
      const marks=ranges.filter(r=>day>=r.from && day<=r.to).map(r=>
        `<span class="cal-period${day===r.from?" first":""}${day===r.to?" last":""}" role="img"
          style="--period-color:var(--${r.color})" title="${es(r.label)} · ${Season.dates(r)}"
          aria-label="${es(r.label)} · ${Season.dates(r)}"></span>`).join("");
      html+=`<div class="cal-day ${day<start || day>=end?"outside":""} ${day===td()?"today":""}" data-day="${day}">
        <div><button data-cal="day" title="Открыть день">${Number(day.slice(-2))}</button>
        <button data-cal="new" aria-label="Добавить на ${sd(day)}">+</button></div>
        ${marks}
        ${rows.slice(0,n).map(e=>eventButton(e)).join("")}
        ${rows.length>n?`<button class="cal-more" data-cal="day">Ещё ${rows.length-n}</button>`:""}</div>`;
    }
    return '<div class="cal-grid '+state.period+'">'+html+'</div>';
  }
  function view(){
    if(state.teamId && !Season.teamName(state.teamId))state.teamId="";
    const {date,period,age,teamId,type,status,view}=state;
    const {start,end}=range(),all=records();
    const ranges=seasonPeriods(start,end);
    const ages=[...new Set([...S.club.ages,...all.map(e=>e.age),...S.annual.map(p=>p.age)].filter(Boolean))];
    const visible=all.filter(e=>forTeam(e) && (!age || e.age===age) && (!status || e.eventStatus===status) &&
      (!type || e.type===type));
    const rows=visible.filter(e=>e.date>=start && e.date<end);
    const label=period==="year"?date.slice(0,4):period==="week"?sd(start)+" — "+sd(microDate(end,-1)):
      period==="day"?microWeekday(date)+" · "+sd(date):MON[ym(date).m]+" "+date.slice(0,4);
    const list=view!=="grid" || period==="day";
    return `<section id="schedule"><div class="vh"><div><div class="ab s"></div><h2>Календарь</h2></div>
      <button class="btn p" data-cal="new">${ic("plus","i s")}Добавить событие</button></div>
      <div class="cal-controls"><div class="switcher">${Object.entries({grid:"Календарь",list:"Список"}).map(([k,v])=>
        `<button data-cal="view" data-value="${k}" aria-pressed="${view===k}">${v}</button>`).join("")}</div>
      <div class="cal-controls"><button class="btn sm" data-cal="today">Сегодня</button>
        <button class="ib" data-cal="prev" aria-label="Назад">‹</button><b class="cal-label">${label}<input type="date" aria-label="Перейти к дате" min="1001-01-01" max="9998-12-31" data-calendar="date" value="${date}"></b>
        <button class="ib" data-cal="next" aria-label="Вперёд">›</button>
        <select class="in" data-calendar="period" aria-label="Период">${options(periods,period)}</select></div></div>
      <div class="cal-filters">${Object.entries({"":"Все",...types}).map(([k,v])=>`<button class="chip ${type===k?"on":""}" data-cal="filter" data-value="${k}">${k?`<i class="${k}"></i>`:""}${v}</button>`).join("")}
      <select class="in" data-calendar="age" aria-label="Возраст">${options({"":"Все возрасты",...names(ages)},age)}</select>
      ${Season.teams().length?`<select class="in" data-calendar="teamId" aria-label="Команда">${options({"":"Все команды",...teamNames()},teamId)}</select>`:""}
      <select class="in" data-calendar="status" aria-label="Статус">${options({"":"Все статусы",...statuses},status)}</select>
      <span>Событий · ${rows.length}</span></div>
      ${periodLinks(ranges,start)}
      ${list?'<div class="cal-list">'+(rows.map(e=>eventButton(e,true)).join("") || '<p class="topic-muted">Нет событий по выбранным условиям</p>')+'</div>':
        grid(period==="month"?visible:rows,start,end,ranges)}</section>`;
  }


  async function commit(next,form){
    const source=S;
    next.updAll=Date.now();
    if(form)form.inert=true;
    const ok=await persistDraft(next);
    if(form)form.inert=false;
    if(!ok || S!==source)return false;
    Object.assign(S,next);
    if(typeof CB_CLOUD!=="undefined")CB_CLOUD.queue();
    return true;
  }
  function change(e,changes){
    const upd=Date.now();
    if(e.type==="training"){
      return {...S,docs:S.docs.map(d=>d.id===e.id?{...d,...changes,upd}:d)};
    }
    return {...S,club:{...S.club,schedule:S.club.schedule.map(x=>x.id===e.id?{...x,...changes,upd}:x)}};
  }
  function edit(e,day,cycleAge,teamId,selectedAge){
    const source=S,match=rt().p==="matches",calendar=rt().p==="calendar";
    const type=e?.type || (match || cycleAge?"match":(calendar && state.type) || "training");
    const group=mainGroup(),filteredAge=selectedAge || (calendar && state.age);
    if(!e && calendar)teamId=state.teamId;
    const inherit=!!cycleAge;
    if(!e && !inherit && !teamId && (!filteredAge || filteredAge===group.age))teamId=group.teamId;
    const teamAge=teamId && S.annual.find(p=>p.teamId===teamId && Season.includes(p,day || state.date))?.age;
    const ages=[...new Set([...S.club.ages,e?.age,cycleAge,teamAge,filteredAge,group.age].filter(Boolean))];
    const age=e?.age || cycleAge || teamAge || filteredAge || group.age;
    modal(`<form id="calForm"><h3>${e?"Событие календаря":"Новое событие"}</h3>
      <div class="mg"><label>Тип<select class="in" name="type" ${e?"disabled":""}>${options(match?{match:types.match,game:types.game}:types,type)}</select></label>
      <label>Вид<select class="in" name="subject"></select></label>
      <label class="cal-wide"><span id="eventLabel">Название</span><input class="in" name="eventTitle" maxlength="160" value="${es(e?.eventTitle)}"></label>
      <label>Дата<input class="in" type="date" name="date" required min="1001-01-01" max="9998-12-31" value="${e?.date || day || state.date}"></label>
      <label>Время<input class="in" name="time" placeholder="15:30 – 17:00" value="${es(e?.time)}"></label>
      <label>Возраст<select class="in" name="age">${options(names(ages.length?ages:["Все возрасты"]),age)}</select></label>
      ${Season.teams().length?`<label>Команда<select class="in" name="teamId">${options({"":"Все команды возраста",...teamNames()},e?.teamId || teamId)}</select></label>`:""}
      <label>Статус<select class="in" name="eventStatus">${options(statuses,e?.eventStatus || "plan")}</select></label>
      <label class="cal-wide">Место<input class="in" name="place" list="calPlaces" value="${es(e?.place)}"></label>
      <datalist id="calPlaces">${options(names(S.club.places))}</datalist>
      <label class="cal-wide">Заметки<textarea class="in" name="eventNotes" rows="2">${es(e?.eventNotes)}</textarea></label></div>
      ${e?"":'<div class="day-plan"></div>'}
      <div class="ma">${e?.type==="training"?`<a class="btn sm" href="#doc/${e.id}" data-a="mclose">Открыть конспект</a>`:""}
      ${e && isMatch(e) && !match?`<a class="btn sm" href="#matches/${e.id}" data-a="mclose">Карточка матча</a>`:""}
      ${e?'<button type="button" class="ib dg" '+(e.type==="training"?'data-a="ddel" data-id="'+e.id+'"':'data-cal="delete"')+' title="Удалить">'+ic("trash","i s")+'</button>':""}
      <button class="btn gh" type="button" data-a="mclose">Отмена</button>
      <button class="btn p" type="submit">Сохранить</button></div></form>`);
    const form=$("#calForm"),fields=form.elements;
    if(!e && !inherit)Planning.bindGroup(fields.age,fields.teamId);
    const link=form.querySelector("a");
    // При изменении полей переход в карточку не должен сбрасывать ввод.
    if(link)form.oninput=()=>{
      const open=document.createElement("button");
      open.type="submit";
      open.className="btn sm";
      open.dataset.open=link.hash;
      open.textContent=e.type==="training"?"Сохранить и открыть конспект":"Сохранить и открыть матч";
      link.parentElement.append(open);
      link.remove();
      form.oninput=null;
    };
    function update(){
      const kind=fields.type.value,game=isMatch({type:kind});
      fields.subject.innerHTML=options(names(subjects[kind]),e?.subject);
      $("#eventLabel").textContent=game?"Соперник или название игры":"Название";
      fields.eventTitle.placeholder=game?"Команда, турнир":types[kind];
    }
    update();fields.type.onchange=update;
    const applyPlan=e?null:Sessions.bind(form,true);
    Medical.bind(form,e);
    if(e && e.type!=="training")form.querySelector('[data-cal="delete"]').onclick=()=>{
      if(source!==S)return;
      conf(e.matchData?"Удалить игру вместе с заявкой, планом и итогами?":"Удалить событие?",name(e)+" · "+sd(e.date),"Удалить",async()=>{
        if(source!==S)return;
        const schedule=S.club.schedule.filter(x=>x.id!==e.id);
        if(await commit({...S,club:{...S.club,schedule}})){
          if(match && rt().id)location.hash="matches";
          else render(1);
        }
      });
    };
    form.onsubmit=async ev=>{
      ev.preventDefault();
      if(form.inert || source!==S)return;
      const data=Object.fromEntries(new FormData(form));
      data.type=fields.type.value;
      data.eventTitle=data.eventTitle.trim();
      let next;
      if(e)next=change(e,data);
      else if(data.type==="training"){
        const d=Object.assign(mkDoc(data.date,data.age,"","",[],data.place,data.time),data);
        applyPlan(d);
        next={...S,docs:[d,...S.docs]};
      }else{
        const record={...data,id:uid(),upd:Date.now()};
        next={...S,club:{...S.club,schedule:[...S.club.schedule || [],record]}};
      }
      if(!await commit(next,form))return;
      state.date=data.date;
      if(state.age && state.age!==data.age)state.age="";
      if(!forTeam(data))state.teamId="";
      if(state.type!==data.type)state.type="";
      if(state.status!==data.eventStatus)state.status="";
      mclose();
      if(ev.submitter?.dataset.open)location.hash=ev.submitter.dataset.open;
      else if(match && !e)location.hash="matches/"+next.club.schedule.at(-1).id;
      else render(1);
    };
  }
  document.addEventListener("change",ev=>{
    const k=ev.target.dataset.calendar;
    if(!k || (k==="date" && !navigable(ev.target.value)))return;
    state[k]=ev.target.value;
    render(1);
  });
  document.addEventListener("click",ev=>{
    const el=ev.target.closest("#schedule [data-cal],#schedule [data-event],.mc-app [data-event],.meso-grid [data-event],.season-events [data-event]");
    if(!el)return;
    const {cal,value,event}=el.dataset;
    const day=el.closest("[data-day]")?.dataset.day;
    if(event)return edit(records().find(e=>key(e)===event));
    switch(cal){
      case "new":return edit(null,day);
      case "view":state.view=value;break;
      case "filter":state.type=value;break;
      case "today":
        state.date=td();
        state.period="day";
        render();
        return;
      case "month":case "day":if(!navigable(day))return;state.period=cal;state.date=day;break;
      case "prev":case "next":{
        const n=cal==="prev"?-1:1;
        const target=["week","day"].includes(state.period)?microDate(state.date,n*(state.period==="week"?7:1)):
          shiftMonth(state.date,n*(state.period==="year"?12:1));
        if(navigable(target))state.date=target;
        break;
      }
    }
    render(1);
  });
  let dragged;
  document.addEventListener("dragstart",ev=>{
    const b=ev.target.closest(".cal-day [data-event]");
    if(!b)return;
    dragged=b.dataset.event;ev.dataTransfer.setData("text/plain",dragged);
  });
  document.addEventListener("dragend",()=>{dragged=null});
  document.addEventListener("dragover",ev=>{if(dragged && ev.target.closest(".cal-day"))ev.preventDefault()});
  document.addEventListener("drop",async ev=>{
    const day=ev.target.closest(".cal-day")?.dataset.day;
    if(!dragged || !navigable(day))return;
    ev.preventDefault();
    const e=records().find(x=>key(x)===dragged);
    dragged=null;
    if(e && day!==e.date && await commit(change(e,{date:day}))){
      state.date=day;render(1);toast("Перенесено на "+sd(day));
    }
  });
  function applies(m,e){
    return (e.age===m.age || m.age==="Все возрасты" || e.age==="Все возрасты") &&
      (!e.teamId || e.teamId===m.teamId);
  }
  function week(m){
    const items=records().filter(e=>applies(m,e));
    return m.days.map(day=>items.filter(e=>e.date===day.date));
  }
  return {view,valid,validDoc,week,applies,isMatch,types,statuses,subjects,edit,name,records,key,commit,openSeason,openDay};
})();
