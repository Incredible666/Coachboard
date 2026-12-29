/* Единое расписание. Конспект сам служит записью тренировки. */
"use strict";
const Calendar=(()=>{
  const types={training:"Тренировка",match:"Матч",game:"Игра",other:"Мероприятие",off:"Выходной"};
  const subjects={
    training:["Поле","Зал","Индивидуальная работа","Теория","Восстановление","Реабилитация"],
    match:["Официальный","Товарищеский","Кубковый","Турнир"],
    game:["Контрольная","Двусторонняя","Учебная"],
    other:["Собрание","Тестирование","Обследование","Сборы","Другое"],off:["Отдых","Отпуск"]
  };
  const statuses={plan:"Запланировано",done:"Проведено",cancel:"Отменено",unknown:"Без статуса"};
  const periods={month:"Месяц",week:"Неделя",day:"День",year:"Год"};
  const state={date:td(),period:"month",view:"grid",age:"",type:"",status:""};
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
      id:d.id,teamId:d.teamId,type:"training",age:d.age,date:d.date,place:d.place,time:d.time,subject:d.subject || "Поле",
      eventTitle:d.eventTitle || "",eventNotes:d.eventNotes || "",eventStatus:d.eventStatus || "unknown"
    })),...S.club.schedule || []].sort((a,b)=>a.date.localeCompare(b.date) ||
      String(a.time || "").localeCompare(String(b.time || ""),"ru",{numeric:true}));
  }
  const key=e=>(e.type==="training"?"d-":"e-")+e.id;
  const name=e=>e.eventTitle || (e.type==="training" && e.subject==="Поле"?types.training:e.subject || types[e.type]);
  const options=(values,current)=>Object.entries(values).map(([v,n])=>
    `<option value="${es(v)}" ${v===current?"selected":""}>${es(n)}</option>`).join("");
  const names=a=>Object.fromEntries(a.map(v=>[v,v]));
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
    const status=e.eventStatus,desc=[e.time,e.age,Season.teamName(e.teamId),types[e.type],name(e),e.place,statuses[status]].filter(Boolean).join(" · ");
    return `<button type="button" class="cal-event ${e.type} ${status}" draggable="true" data-event="${key(e)}" title="${es(desc)}" aria-label="${es(desc)}">
      ${wide?`<span>${sd(e.date)}<br>${es(e.time)}</span>`:""}
      <span><b>${status==="done"?"✓ ":status==="cancel"?"× ":""}${wide?"":es((e.time||"").split(/[–—-]/)[0])+" "}${es(name(e))}</b>
      <small>${es([e.age,Season.teamName(e.teamId),wide?types[e.type]:"",e.subject===name(e)?"":e.subject,e.place].filter(Boolean).join(" · "))}</small></span>
      ${wide?`<span>${statuses[status]}</span>`:""}</button>`;
  }
  function grid(items,start,end){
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
      html+=`<div class="cal-day ${day<start || day>=end?"outside":""} ${day===td()?"today":""}" data-day="${day}">
        <div><button data-cal="day" title="Открыть день">${Number(day.slice(-2))}</button>
        <button data-cal="new" aria-label="Добавить на ${sd(day)}">+</button></div>
        ${rows.slice(0,n).map(e=>eventButton(e)).join("")}
        ${rows.length>n?`<button class="cal-more" data-cal="day">Ещё ${rows.length-n}</button>`:""}</div>`;
    }
    return '<div class="cal-grid '+state.period+'">'+html+'</div>';
  }
  function view(){
    const {date,period,age,type,status,view}=state;
    const {start,end}=range(),all=records();
    const ages=[...new Set([...S.club.ages,...all.map(e=>e.age)].filter(Boolean))];
    const visible=all.filter(e=>(!age || e.age===age) && (!status || e.eventStatus===status) &&
      (!type || e.type===type));
    const rows=visible.filter(e=>e.date>=start && e.date<end);
    const label=period==="year"?date.slice(0,4):period==="week"?sd(start)+" — "+sd(microDate(end,-1)):
      period==="day"?sd(date):MON[ym(date).m]+" "+date.slice(0,4);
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
      <select class="in" data-calendar="status" aria-label="Статус">${options({"":"Все статусы",...statuses},status)}</select>
      <span>Событий · ${rows.length}</span></div>
      ${list?'<div class="cal-list">'+(rows.map(e=>eventButton(e,true)).join("") || '<p class="topic-muted">Нет событий по выбранным условиям</p>')+'</div>':
        grid(period==="month"?visible:rows,start,end)}</section>`;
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
  function edit(e,day,cycleAge,teamId){
    const source=S,match=rt().p==="matches";
    const type=e?.type || (match || cycleAge?"match":state.type || "training");
    const ages=[...new Set([...S.club.ages,e?.age,cycleAge].filter(Boolean))];
    const age=e?.age || cycleAge || (!match && state.age) || (ages.includes("U12")?"U12":ages[0]);
    modal(`<form id="calForm"><h3>${e?"Событие календаря":"Новое событие"}</h3>
      <div class="mg"><label>Тип<select class="in" name="type" ${e?"disabled":""}>${options(match?{match:types.match,game:types.game}:types,type)}</select></label>
      <label>Вид<select class="in" name="subject"></select></label>
      <label class="cal-wide"><span id="eventLabel">Название</span><input class="in" name="eventTitle" maxlength="160" value="${es(e?.eventTitle)}"></label>
      <label>Дата<input class="in" type="date" name="date" required min="1001-01-01" max="9998-12-31" value="${e?.date || day || state.date}"></label>
      <label>Время<input class="in" name="time" placeholder="15:30 – 17:00" value="${es(e?.time)}"></label>
      <label>Возраст<select class="in" name="age">${options(names(ages.length?ages:["Все возрасты"]),age)}</select></label>
      ${Season.teams().length?`<label>Команда<select class="in" name="teamId">${options({"":"Все команды возраста",...Object.fromEntries(Season.teams().map(t=>[t.id,t.name]))},e?.teamId || teamId)}</select></label>`:""}
      <label>Статус<select class="in" name="eventStatus">${options(statuses,e?.eventStatus || "plan")}</select></label>
      <label class="cal-wide">Место<input class="in" name="place" list="calPlaces" value="${es(e?.place)}"></label>
      <datalist id="calPlaces">${options(names(S.club.places))}</datalist>
      <label class="cal-wide">Заметки<textarea class="in" name="eventNotes" rows="2">${es(e?.eventNotes)}</textarea></label></div>
      <div class="ma">${e?.type==="training"?`<a class="btn sm" href="#doc/${e.id}" data-a="mclose">Открыть конспект</a>`:""}
      ${e && isMatch(e) && !match?`<a class="btn sm" href="#matches/${e.id}" data-a="mclose">Карточка матча</a>`:""}
      ${e?'<button type="button" class="ib dg" '+(e.type==="training"?'data-a="ddel" data-id="'+e.id+'"':'data-cal="delete"')+' title="Удалить">'+ic("trash","i s")+'</button>':""}
      <button class="btn gh" type="button" data-a="mclose">Отмена</button>
      <button class="btn p" type="submit">Сохранить</button></div></form>`);
    const form=$("#calForm"),fields=form.elements;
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
        next={...S,docs:[d,...S.docs]};
      }else{
        const record={...data,id:uid(),upd:Date.now()};
        next={...S,club:{...S.club,schedule:[...S.club.schedule || [],record]}};
      }
      if(!await commit(next,form))return;
      state.date=data.date;
      if(state.age && state.age!==data.age)state.age="";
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
    const el=ev.target.closest("#schedule [data-cal],#schedule [data-event],.micro-events [data-event],.season-events [data-event]");
    if(!el)return;
    const {cal,value,event}=el.dataset;
    const day=el.closest("[data-day]")?.dataset.day;
    if(event)return edit(records().find(e=>key(e)===event));
    switch(cal){
      case "new":return edit(null,day);
      case "view":state.view=value;break;
      case "filter":state.type=value;break;
      case "today":state.date=td();break;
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
  function week(m){
    const items=records().filter(e=>e.age===m.age || m.age==="Все возрасты");
    return m.days.map(day=>items.filter(e=>e.date===day.date));
  }
  function microRow(m,print){
    const days=week(m);
    if(!days.some(day=>day.length))return "";
    return '<tr class="micro-events"><td class="mc-lab">Календарь</td>'+days.map(day=>
      '<td>'+day.map(e=>{
        const text=es([e.time,name(e),statuses[e.eventStatus]].filter(Boolean).join(" · "));
        if(print)return "<div>"+text+"</div>";
        return `<button data-event="${key(e)}">${text}</button>`+
          (isMatch(e)?`<a class="mc-mini" href="#matches/${e.id}">Карточка матча</a>`:"");
      }).join("")+'</td>'
    ).join("")+'</tr>';
  }
  return {view,valid,validDoc,microRow,week,isMatch,types,statuses,edit,name,records,key};
})();
