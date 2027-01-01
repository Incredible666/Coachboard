/* Сводка для тренера. Читаем исходные записи, сохраняем только настройки представления. */
"use strict";
const Home=(()=>{
  const names={week:"План недели",quick:"Быстрые действия",goals:"Цели подготовки",roster:"Посещаемость",attention:"Требуют внимания"};
  const defaults=()=>Object.keys(names).map(id=>({id,wide:["week","quick"].includes(id),show:true,pin:false}));
  let layout=defaults(),scope="",shift=0,lastDay,midnight;
  function read(k){try{return localStorage.getItem("cb.home."+k)}catch{return null}}
  function store(k,value){try{localStorage.setItem("cb.home."+k,value)}catch{toast("Не удалось запомнить настройки главной","err")}}
  try{
    const rows=JSON.parse(read("layout"));
    if(Array.isArray(rows) && rows.length===layout.length && layout.every(w=>rows.some(r=>r.id===w.id)))layout=rows;
  }catch{}
  scope=read("scope") || "";
  const remember=d=>{if(read("recent")!==d.id)store("recent",d.id)};
  const title=d=>d.eventTitle || Themes.taskLines(d)[0]?.replace(/^[^·]+ · /,"") || d.tasks.find(t=>t.trim()) || d.subject || "Тренировка";
  const join=list=>list.filter(Boolean).join(" · ");
  const dateText=(day,options={day:"numeric",month:"long"})=>new Date(day+"T12:00:00").toLocaleDateString("ru-RU",options);
  const diff=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000);
  const relative=(date,today)=>date===today?"Сегодня":diff(date,today)===1?"Завтра":dateText(date);
  const team=()=>scope.startsWith("team:")?scope.slice(5):"";
  const age=()=>scope.startsWith("age:")?scope.slice(4):"";
  function fits(item,date){
    if(!scope)return true;
    if(age())return item.age===age() || item.age==="Все возрасты";
    if(item.teamId)return item.teamId===team();
    return S.annual.some(p=>p.teamId===team() && Season.includes(p,date) && Season.belongs(p,item));
  }
  function choices(){
    const options=[["","Все команды"],...Season.teams().map(t=>["team:"+t.id,t.name]),
      ...[...new Set([...S.club.ages,...S.docs.map(d=>d.age),...S.annual.map(p=>p.age)])]
        .filter(a=>a && a!=="Все возрасты").map(a=>["age:"+a,Season.teams().some(t=>t.name===a)?"Возраст · "+a:a])];
    if(!options.some(([k])=>scope===k))scope="";
    return options.map(([k,label])=>`<option value="${es(k)}" ${scope===k?"selected":""}>${es(label)}</option>`).join("");
  }
  function heading(label,aside=""){
    return `<div class="dash-heading"><h2>${label}</h2>${aside}</div>`;
  }
  function practice(doc,today,following){
    const who=doc?join([Season.teamName(doc.teamId),doc.age]):"";
    const tag=doc?.date===today?"Тренировка сегодня":"Ближайшая тренировка";
    return `<section class="next-session">
      <div class="dash-tag">${ic("practice")}${tag}</div>
      ${doc?`<h2>${es(title(doc))}</h2>
      <p class="session-time">${ic("clock")}${es(join([doc.date!==today?relative(doc.date,today):"",doc.time || "Время не указано"]))}</p>
      <p>${ic("pin")}${es(join([doc.place || "Место не указано",who]))}</p>
      <div class="session-links"><a class="btn p" href="#doc/${doc.id}">Открыть конспект ${ic("go")}</a>
        ${doc.date===today && following?`<a class="following" href="#doc/${following.id}">Далее · ${es(join([relative(following.date,today).toLowerCase(),following.time?.split(/[–—-]/)[0]]))} ${ic("upRight","i s")}</a>`:""}</div>`:
      `<h2>Нет запланированных тренировок</h2><button class="btn p" data-a="newdoc">${ic("plus")}Создать занятие</button>`}
    </section>`;
  }
  // Нейтральные эмблемы с инициалами, пока у команд нет загруженных логотипов.
  function badge(text,away=false){
    const initials=text.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join("").toUpperCase();
    return `<div class="club-badge ${away?"visitor":""}"><svg viewBox="0 0 64 72" aria-hidden="true">
      <path d="M32 2Q46 9 60 9v26Q59 56 32 69 5 56 4 35V9Q18 9 32 2Z" fill="currentColor"/>
      <path d="M32 7q12 6 23 6v22Q54 53 32 64 10 53 9 35V13q11 0 23-6Z" fill="var(--shield)" stroke="var(--shield)" stroke-width="2"/>
      <path d="M13 18 32 12 51 18M18 45l14 10 14-10" fill="none" stroke="currentColor" stroke-width="2.6"/>
      <text x="32" y="39" text-anchor="middle" fill="currentColor" font-size="21" font-weight="830">${es(initials)}</text></svg><b>${es(text)}</b></div>`;
  }
  function match(e,today){
    const n=e && diff(e.date,today);
    if(!e)return `<section class="next-match">${heading("Ближайший матч",ic("trophy"))}
      <p>Пока нет предстоящих игр</p><a href="#matches" class="btn">Открыть матчи ${ic("go")}</a></section>`;
    const home=Season.teamName(e.teamId) || e.age || S.club.name;
    return `<a class="next-match" href="#matches/${e.id}">
      ${heading("Ближайший матч",`<span class="game-days">${n?"Через "+n+" "+pl(n,"день","дня","дней"):"Сегодня"} · MD${n?"−"+n:""}</span>`)}
      <div class="face-off">${badge(home)}<div><span>VS</span><strong>${es(e.time?.split(/[–—-]/)[0] || "—")}</strong></div>${badge(e.eventTitle || "Соперник",true)}</div>
      <div class="game-place">${ic("calendar","i s")} ${es(join([dateText(e.date),e.place]))}${ic("upRight","i s")}</div>
    </a>`;
  }
  function quick(){
    const id=read("recent"),recent=S.docs.find(d=>d.id===id && fits(d,d.date));
    const links=[
      ["calendar","Добавить событие", 'data-home="event"'],
      ["pitch","Тактическая доска",'href="#club/tactics"'],
      ["board","Планировщик состава",'href="#club/depth"'],
      recent?["history","Последний конспект",`href="#doc/${recent.id}" title="${es(title(recent))}"`]:
        ["mark","Справочник тем",'data-a="topics" data-list="catalog"']
    ];
    return `<div class="shortcuts">${links.map(([icon,name,attr])=>{
      const tag=attr.startsWith("href")?"a":"button";
      return `<${tag} ${attr}>${ic(icon)}<span>${name}</span>${ic("upRight","i s")}</${tag}>`;
    }).join("")}</div>`;
  }
  function week(today,events){
    const from=microDate(today,shift*7-WD.indexOf(microWeekday(today))),to=microDate(from,6);
    const range=(from.slice(0,7)===to.slice(0,7)?Number(from.slice(-2)):dateText(from))+" – "+dateText(to);
    const load={"Низкая":1,"Средняя":2,"Высокая":3,"Игра":4,"Выходной":0};
    const cells=WD.map((day,i)=>{
      const date=microDate(from,i),list=events.filter(e=>e.date===date);
      const event=list.find(Calendar.isMatch) || list.find(e=>e.type==="training") || list[0];
      const micro=S.micro.find(m=>fits(m,date) && m.from<=date && m.to>=date &&
        (!event?.teamId || !m.teamId || m.teamId===event.teamId) && (!event || event.age===m.age || m.age==="Все возрасты"));
      const slot=micro?.days.find(d=>d.date===date);
      const doc=event?.type==="training" && S.docs.find(d=>d.id===event.id);
      const value=event && Calendar.isMatch(event)?"Игра":event?.type==="off"?"Выходной":
        (slot?.magnitude && slot.magnitude!=="–"?slot.magnitude:doc?.load);
      const level=load[value] ?? -1;
      const task=slot?.tasks && slot.tasks!=="–"?slot.tasks:"";
      const label=event?(Calendar.isMatch(event)?"Матч":event.type==="training"?(event.eventTitle || task || Calendar.name(event)):Calendar.name(event)):task || (level===0?"Выходной":level===4?"Игра":level>0?"Тренировка":"Нет событий");
      const time=event?.time?.split(/[–—-]/)[0] || (slot?.time!=="–"?slot?.time:"");
      const md=level===4?"MD":slot?.md || doc?.md || "";
      const detail=join([dateText(date),md,task,...list.map(e=>join([e.time,Calendar.name(e)])),value]);
      return `<button class="week-day${date===today?" current":""}" data-open-day="${date}" aria-label="${es(detail)}" title="${es(detail)}" data-level="${level}">
        <span class="day-caption">${day} ${Number(date.slice(-2))} <small>${es(md)}</small></span>
        <span class="day-event">${es(label)}${list.length>1?` +${list.length-1}`:""}</span>
        <span class="day-time">${es(time || (task && event?task:""))}</span>
        <span class="day-plot"><i></i></span>
        <small>${level>=0?es(value):""}</small></button>`;
    }).join("");
    return `${heading("План недели",`<div class="week-nav"><span>${range}</span>
      <button data-week-shift="-1" aria-label="Предыдущая неделя">${ic("chevron")}</button>
      <button data-week-shift="0">Сегодня</button>
      <button data-week-shift="1" aria-label="Следующая неделя">${ic("chevron")}</button></div>`)}
      <div class="week-strip">${cells}</div>`;
  }
  function goals(today){
    const plan=S.annual.find(p=>Season.includes(p,today) && fits(p,today));
    const m=S.meso.find(x=>fits(x,today) && x.from<=today && x.to>=today);
    const month=plan && Season.currentMonth(plan,today);
    const row=(url,label,value)=>`<a class="home-row" href="#${url}"><div><small>${es(label)}</small><b>${es(value || "Цели не указаны")}</b></div>${ic("chevron","i s")}</a>`;
    return heading(names.goals)+row(plan?"annual/"+plan.id:"annual",MON[ym(today).m],plan?month?.goals:"Открыть годовой план")+
      row(m?"meedit/"+m.id:"meso",m?.name || "Мезоцикл",m?Season.goalsFor(m,{from:today,to:today}):"К мезоциклам");
  }
  function attendance(docs){
    const t=Attendance.last(docs);
    return heading(names.roster,ic("users"))+(t.recent.length?`<a class="attendance" href="#doc/${t.recent.at(-1).id}">
      <strong>${t.rate}</strong><small>${t.visits} из ${t.total} посещений</small>
      <div><i style="width:${t.total?t.visits*100/t.total:0}%"></i></div>Последние занятия · ${t.recent.length}${t.pending?" · Предварительно, уточнить "+t.pending:""}</a>`:
      '<p class="dash-empty">Здесь появится сводка по проведённым занятиям с составом.</p>');
  }
  function reminders(docs,events,today){
    const past=docs.filter(d=>d.date<=today && d.eventStatus==="done" && !Object.values(d.an).some(t=>String(t || "").trim())).at(-1);
    const game=events.filter(e=>Calendar.isMatch(e) && e.date<today && e.eventStatus!=="done").at(-1);
    const rows=[];
    if(past)rows.push(["doc/"+past.id,"Заполнить анализ занятия",past.date]);
    if(game)rows.push(["matches/"+game.id,"Внести результат матча",game.date]);
    const alerts=S.players.filter(p=>Attendance.eligible(p,{date:today,teamId:team()}))
      .map(p=>Medical.assess(p,today).alerts[0]).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date));
    if(alerts.length)rows.push(["medical","Проверить допуски · "+alerts.length,alerts[0].date]);
    return rows;
  }
  function attention(rows){
    return heading(names.attention,rows.length?`<span class="game-days">${rows.length}</span>`:ic("check"))+
      (rows.length?rows.map(([link,label,date])=>`<a href="#${link}" ${link==="medical"?`data-med="due" data-team="${es(team())}"`:""} class="home-row"><div><b>${label}</b><small>${dateText(date)}</small></div>${ic("chevron","i s")}</a>`).join(""):
        '<p class="dash-empty">Нет открытых вопросов по занятиям, матчам и допускам.</p>');
  }
  function view(){
    const today=td(),opts=choices();
    lastDay=today;
    clearTimeout(midnight);
    midnight=setTimeout(refreshDate,new Date(microDate(today,1)+"T00:00:00")-Date.now()+100);
    const events=Calendar.records().filter(e=>e.eventStatus!=="cancel" && fits(e,e.date));
    const next=events.filter(e=>e.date>=today && e.eventStatus!=="done");
    const docs=S.docs.filter(d=>d.eventStatus!=="cancel" && fits(d,d.date)).sort((a,b)=>a.date.localeCompare(b.date));
    const sessions=next.filter(e=>e.type==="training");
    const upcoming=docs.find(d=>d.id===sessions[0]?.id);
    const rows=layout.some(w=>w.id==="attention" && w.show)?reminders(docs,events,today):[];
    const widgets={week:()=>week(today,events),quick,goals:()=>goals(today),roster:()=>attendance(docs),attention:()=>attention(rows)};
    const weekday=dateText(today,{weekday:"long"});
    return `<div id="home">
      <div class="home-head">
        <div><h1>Сегодня</h1><p>${weekday[0].toUpperCase()+weekday.slice(1)}, ${dateText(today)} ${today.slice(0,4)}</p></div>
        <div class="home-tools">
        ${rows.length?`<button class="home-alerts" data-home="alerts" aria-label="Требуют внимания · ${rows.length}" title="Требуют внимания">${ic("bell")}<b>${rows.length}</b></button>`:""}
        <label>${ic("users")}<select id="homeScope" aria-label="Команда или возраст">${opts}</select></label>
        <button id="homeSettings" data-home="custom" aria-label="Настроить главную" title="Настроить главную">${ic("sliders")}</button></div>
      </div>
      <div class="upcoming">${practice(upcoming,today,sessions[1])}
        ${match(next.find(Calendar.isMatch),today)}</div>
      <div class="widgets">${layout.filter(w=>w.show).sort((a,b)=>Number(b.pin)-Number(a.pin)).map(w=>
        `<section data-widget="${w.id}" class="${w.wide?"full":""}" aria-label="${names[w.id]}">${widgets[w.id]()}</section>`).join("")}</div>
    </div>`;
  }
  function refreshDate(){
    if(S && rt().p==="home" && td()!==lastDay && !$("#modal").childElementCount)render(1);
  }
  document.addEventListener("visibilitychange",refreshDate);
  function customize(){
    let draft=cl(layout);
    modal(`<form id="homeOptions"><h3>Настроить главную</h3>
      <p class="ms">Закреплённые блоки идут первыми. Настройки сохранятся в этом браузере.</p>
      <div id="widgetList"></div><div class="ma"><button type="button" class="btn gh" data-reset-layout>Сбросить</button>
        <button type="button" class="btn" data-a="mclose">Отмена</button><button type="submit" class="btn p">Готово</button></div></form>`);
    const renderRows=()=>{
      draft.sort((a,b)=>Number(b.pin)-Number(a.pin));
      $("#widgetList").innerHTML=draft.map((w,i)=>`<div data-index="${i}"><label><input type="checkbox" class="ck" ${w.show?"checked":""}>${names[w.id]}</label>
        <div><button type="button" data-option="pin" aria-pressed="${w.pin}" title="Закрепить" aria-label="Закрепить ${names[w.id]}">${ic("mark")}</button>
        <button type="button" data-option="wide" aria-pressed="${w.wide}" title="На всю ширину" aria-label="На всю ширину · ${names[w.id]}">${ic("board")}</button>
        ${[-1,1].map(n=>`<button type="button" data-option="${n}" aria-label="${n<0?"Выше":"Ниже"} · ${names[w.id]}" ${draft[i+n]?.pin!==w.pin?"disabled":""}>${ic("chevron")}</button>`).join("")}</div></div>`).join("");
    };
    renderRows();
    const form=$("#homeOptions");
    form.onchange=ev=>draft[+ev.target.closest("[data-index]").dataset.index].show=ev.target.checked;
    form.onclick=ev=>{
      if(ev.target.closest("[data-reset-layout]")){draft=defaults();renderRows();return}
      const b=ev.target.closest("[data-option]");
      if(!b)return;
      const k=b.dataset.option,i=Number(b.closest("[data-index]").dataset.index),w=draft[i];
      if(k==="wide" || k==="pin")w[k]=!w[k];
      else draft.splice(i+Number(k),0,...draft.splice(i,1));
      renderRows();
      $("#widgetList").children[draft.indexOf(w)].querySelector('[data-option="'+k+'"]').focus();
    };
    form.onsubmit=ev=>{
      ev.preventDefault();layout=draft;store("layout",JSON.stringify(layout));mclose();render(1);
    };
  }
  document.addEventListener("change",ev=>{
    if(ev.target.id!=="homeScope")return;
    scope=ev.target.value;store("scope",scope);shift=0;render(1);
  });
  document.addEventListener("click",ev=>{
    const button=ev.target.closest("#home button");
    if(ev.target.closest("#home a[href^='#annual/']")){
      const p=S.annual.find(p=>"#annual/"+p.id===ev.target.closest("a").hash);
      if(p)Season.selectDay(p,td());
    }
    if(!button)return;
    const {openDay,weekShift,home}=button.dataset;
    if(openDay)Calendar.openDay(openDay,team(),age());
    if(home==="alerts")$('#home [data-widget="attention"] a')?.focus();
    if(weekShift!==undefined){
      shift=+weekShift?shift+Number(weekShift):0;
      render(1);
    }
    if(home==="custom")customize();
    if(home==="event")Calendar.edit(null,td(),undefined,team(),age());
  });
  function prefill(form){
    if(!scope)return;
    const primary=mainGroup();
    if(form.elements.teamId)form.elements.teamId.value=team() || (age()===primary.age?primary.teamId:"");
    const group=age() || S.annual.find(p=>team() && p.teamId===team() && Season.includes(p,td()))?.age;
    if(group && S.club.ages.includes(group))$("#na").value=group;
  }
  return {view,remember,prefill};
})();
