/* Сетка мезоцикла. Дни храним относительно начала недели,
   мероприятия всегда читаем из календаря по фактической дате. */
"use strict";
const Meso=(()=>{
  const patterns=[
    ["dribbling-ball-sole","Ведение по сигналу в квадрате\nСмена направления в парах\nИгра на удержание 3 × 3"],
    ["attack-move-12-center-any","Передача через линию в тройках\nВыход из-под давления 4 × 3\nИгра через три зоны"],
    ["agility","Повороты по цвету ворот\nЗеркальное движение в парах\nЭстафета с мячом"],
    ["kicks-control-chest","Приём после наброса\nПервое касание в свободную зону\nПриём и передача под давлением"],
    ["oa-counter-2-plus","Быстрый выход после отбора\nАтака с численным преимуществом\nИгра с двумя целевыми зонами"],
    ["kicks-shot-inner","Удары после передачи назад\nУдар с ходу после открывания\nИгра на двое ворот"],
    ["communication","Передачи по команде партнёра\nСмена ролей в парах\nИгра с капитанами"]
  ];
  const weekday=(date)=>(new Date(date+"T12:00:00").getDay()+6)%7;
  const dates=(m,i)=>Array.from({length:7},(_,j)=>microDate(m.from,i*7+j)).filter(date=>date<=m.to);
  const number=(m,date)=>Math.round((Date.parse(date)-Date.parse(m.from))/86400000);
  const rows=(m,date)=>Calendar.records().filter(e=>e.date===date && Calendar.applies(m,e) && e.eventStatus!=="cancel");
  const blocked=events=>events.some(e=>e.type==="off" || Calendar.isMatch(e)) && !events.some(e=>e.type==="training");
  const titles=(x,map)=>Themes.selected(x,map).map(t=>Themes.caption(t,map)).join("; ");
  const text=(...values)=>[...new Set(values.filter(Boolean))].join(" · ");
  function suggested(ids,date){
    const cards=S.ex.filter(c=>c.themeIds?.some(id=>ids.includes(id)))
      .map(c=>c.name || c.title).filter(Boolean).slice(0,3);
    if(cards.length)return cards.join("\n");
    const exact=patterns.find(([id])=>ids.includes(id));
    if(exact)return exact[1];
    const map=Themes.index(S.club.themes),topic=map.get(ids[0]);
    const family=topic && Themes.path(topic,map)[0].id;
    if(family==="defence" || family==="ao")return "Перекрытие линии передачи в парах\nОтбор в коридоре\nЗащита двух мини-ворот";
    if(family==="attack")return patterns[1][1];
    if(family==="kicks")return patterns[5][1];
    if(family==="dribbling")return patterns[0][1];
    if(topic?.kind==="physical")return "Координационная разминка\nСмена направления по сигналу\nЭстафета в парах";
    if(topic?.kind==="mental")return patterns[6][1];
    if(topic?.kind==="theory")return "Разбор игрового эпизода\nПоиск вариантов на доске\nОбсуждение решений в группах";
    return patterns[weekday(date)][1];
  }
  function details(m,i,j,events,map=Themes.index(S.club.themes)){
    const w=m.weeks[i],day=w.days?.[j] || {},date=microDate(m.from,i*7+j);
    const topic=text(w.focus,titles(w,map),titles(m,map));
    const hideSample=day.sample && blocked(events);
    const focus=hideSample?"":text(day.focus,titles(day,map));
    const ids=[...day.themeIds || [],...w.themeIds || [],...m.themeIds];
    const exercises=hideSample?"":day.exercises || (!blocked(events) && (focus || topic)?suggested(ids,date):"");
    return {topic,focus,exercises,extra:day.extra,date,day,w};
  }
  function ensure(w,j){
    w.days ||= [];
    while(w.days.length<=j)w.days.push({themeIds:[]});
    return w.days[j];
  }
  function populate(m){
    const map=Themes.index(S.club.themes);
    const schedule=Calendar.records().filter(e=>Calendar.applies(m,e) && e.eventStatus!=="cancel");
    m.weeks.forEach((w,i)=>{
      if(!w.themeIds?.length && !w.focus)w.themeIds=[patterns[(1+i*3)%patterns.length][0]];
      w.regime ||= S.club.regimes[0];
      w.principle ||= map.get(i%2?"initiative":"communication").name;
      dates(m,i).forEach((date,j)=>{
        if(blocked(schedule.filter(e=>e.date===date)))return;
        const day=ensure(w,j);
        if(day.focus || day.themeIds.length || day.exercises || day.extra)return;
        day.themeIds=[patterns[(weekday(date)+i)%patterns.length][0]];
        day.exercises=suggested(day.themeIds,date);
        day.sample=true;
      });
    });
  }
  function match(date,age,teamId,micro){
    const choices=S.meso.filter(m=>date>=m.from && date<=m.to && Sessions.compatible(m,age,teamId));
    const priority=m=>{
      const w=m.weeks[Math.floor(number(m,date)/7)];
      return (micro && w?.microId===micro.id?4:0)+(m.teamId?2:0)+(m.age===age?1:0);
    };
    return choices.sort((a,b)=>priority(b)-priority(a))[0];
  }
  function hint(date,age,teamId,micro){
    const m=match(date,age,teamId,micro);
    if(!m)return "";
    const n=number(m,date),i=Math.floor(n/7),events=rows(m,date);
    if(!m.weeks[i])return "";
    const {w,topic,focus,exercises,extra}=details(m,i,n%7,events);
    const list=[["Тема",topic],["Цели",m.goals],["Режим и нагрузка",text(w.regime,w.load)],["Принцип",w.principle],
      ["По календарю",events.filter(e=>e.type!=="training").map(Sessions.eventTitle).join(", ")],
      ["Задача дня",focus],["Пример упражнений",exercises],["Дополнительно",extra]];
    return `<aside class="meso-hint"><strong>Из мезоцикла · ${es(m.name)} · ${sd(date)}</strong>
      ${list.filter(([,v])=>v).map(([label,v])=>`<div><b>${label}</b><span>${es(v)}</span></div>`).join("")}</aside>`;
  }
  function openTopics(m,i,j){
    const weeks=cl(m.weeks),w=weeks[i];
    const record=j===undefined?w:ensure(w,j);
    record.themeIds ||= [];
    delete record.sample;
    TopicUI.open("meso",m.id,null,null,{weeks,record,title:j===undefined?"Темы недели":"Темы на "+sd(microDate(m.from,7*i+j))});
  }
  function editDay(m,i,j){
    const date=microDate(m.from,7*i+j),events=rows(m,date);
    const {day,exercises}=details(m,i,j,events);
    modal(`<form id="mesoDay"><h3>${microWeekday(date)} · ${sd(date)}</h3>
      ${TopicUI.summary({themeIds:day.themeIds || []})}
      <label class="f">Задача дня<textarea class="in" rows="2" name="focus">${es(day.focus)}</textarea></label>
      <label class="f">Пример упражнений<textarea class="in" rows="5" name="exercises" placeholder="${es(exercises)}">${es(day.exercises)}</textarea></label>
      <label class="f">Дополнительная работа<input class="in" name="extra" value="${es(day.extra)}"></label>
      <p class="ms">План появится в подсказках нового ТЗ. Состав и упражнения конспекта остаются на выбор тренера.</p>
      <div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button><button class="btn p">Сохранить</button></div></form>`);
    $("#mesoDay").onsubmit=async ev=>{
      ev.preventDefault();
      const f=ev.target,weeks=cl(m.weeks);
      if(f.inert || !S.meso.includes(m))return;
      const edited=ensure(weeks[i],j);
      Object.assign(edited,Object.fromEntries(new FormData(f)));
      delete edited.sample;
      const meso=S.meso.map(x=>x===m?{...m,weeks,upd:Date.now()}:x);
      if(await Calendar.commit({...S,meso},f)){mclose();render(1)}
    };
  }
  function grid(m,print=false){
    const map=Themes.index(S.club.themes),byDate=new Map();
    for(const e of Calendar.records()){
      if(!Calendar.applies(m,e) || e.eventStatus==="cancel")continue;
      if(!byDate.has(e.date))byDate.set(e.date,[]);
      byDate.get(e.date).push(e);
    }
    const option=(v,label,chosen)=>`<option value="${es(v)}" ${chosen===v?"selected":""}>${es(label)}</option>`;
    return m.weeks.map((w,i)=>{
      const days=dates(m,i);
      if(!days.length)return "";
      const start=days[0],finish=days.at(-1),b="me|"+m.id+"|w|"+i+"|";
      const current=S.micro.find(o=>o.id===w.microId);
      const fits=o=>o.from<=finish && o.to>=start && Sessions.compatible(m,o.age,o.teamId);
      const sorted=S.micro.slice().sort((a,b)=>Number(fits(b))-Number(fits(a)));
      const attrs=`data-id="${m.id}" data-i="${i}"`;
      const topic=titles(w,map);
      const heads=days.map(date=>`<th scope="col">${microWeekday(date)} · ${sd(date).slice(0,5)}</th>`).join("");
      const cells=days.map((date,j)=>{
        const events=byDate.get(date) || [];
        const {focus,exercises,extra,day}=details(m,i,j,events,map);
        const info=events.map(e=>{
          const cls=Calendar.isMatch(e)?"game":e.type==="off"?"rest":"training";
          const label=es(text(e.type==="off"?"Выходной":"",Sessions.eventTitle(e),e.place));
          return print?`<b class="${cls}">${label}</b>`:`<button class="${cls}" data-event="${Calendar.key(e)}">${label}</button>`;
        }).join("");
        const plan=current && fits(current) && current.days.find(d=>d.date===date);
        const times=plan && daySessions(plan).filter(Sessions.training).map(s=>s.time).filter(t=>t && t!=="–" && !events.some(e=>e.time===t));
        return `<td class="${blocked(events)?"reserved":""}">${info}
          ${times?.length?`<small>МЦ · ${es(times.join(" / "))}</small>`:""}
          ${focus?`<strong>${es(focus)}</strong>`:""}
          ${exercises?`<div class="meso-ex">${!day.exercises?"<small>Вариант</small>":""}${es(exercises)}</div>`:""}
          ${extra?`<div class="meso-extra">${es(extra)}</div>`:""}
          ${print?"":`<div class="meso-actions">
            <button data-a="mesTopics" ${attrs} data-j="${j}">Темы</button>
            <button data-a="mesDay" ${attrs} data-j="${j}">План дня</button>
            <button data-a="mesEvent" ${attrs} data-j="${j}" aria-label="Событие на ${sd(date)}">＋</button></div>`}
        </td>`;
      }).join("");
      const table=`<div class="meso-scroll"><table class="meso-grid" style="--days:${days.length}"><thead><tr>${heads}</tr></thead><tbody><tr>${cells}</tr></tbody></table></div>`;
      if(print)return `<section class="meso-paper"><b>${es(text(w.name,w.focus,topic))}</b>
        <div>${es(text(w.regime,w.load,w.principle,current?.name))}</div>${table}</section>`;
      return `<article class="pn"><div class="week-head"><strong>${sd(start)} – ${sd(finish)}</strong>
        <button class="btn sm" data-a="mesTopics" ${attrs}>Темы недели</button><span>${es(topic)}</span></div>
        <div class="cycle-row">
          <label>Неделя<input class="in" data-b="${b}name" value="${es(w.name)}"></label>
          <label>Тема / фокус<input class="in" data-b="${b}focus" value="${es(w.focus)}"></label>
          <label>Режим<select class="in" data-b="${b}regime">${["",...S.club.regimes].map(v=>option(v,v || "Не задан",w.regime)).join("")}</select></label>
          <label>Нагрузка<select class="in" data-b="${b}load">${S.club.loads.map(v=>option(v,v,w.load)).join("")}</select></label>
          <label>Принцип<input class="in" data-b="${b}principle" value="${es(w.principle)}"></label>
        </div>${table}
        <div class="week-link"><label>Микроцикл<select class="in" data-b="${b}microId"><option value="">Не привязан</option>
          ${sorted.map(o=>option(o.id,text(o.age,Season.teamName(o.teamId),sd(o.from)+" – "+sd(o.to),o.name),w.microId)).join("")}</select></label>
          ${current?`<a class="btn sm" href="#miedit/${current.id}">Открыть микроцикл</a>
          <button class="btn sm" data-a="mtransfer" ${attrs}>Передать задачи</button>
          ${fits(current)?"":'<small class="shared">Проверьте даты, команду и возраст микроцикла</small>'}`:
          `<button class="btn sm" data-a="mesMicro" ${attrs}>＋ Создать микроцикл</button>`}</div></article>`;
    }).join("");
  }

  // Новые микроциклы можно создавать до появления конспектов.
  // При переносе копируем только план, без создания календарных событий.
  function connect(micro,preferred){
    const m=preferred || match(micro.from,micro.age,micro.teamId);
    if(!m || !Sessions.compatible(m,micro.age,micro.teamId))return;
    const weeks=cl(m.weeks),map=Themes.index(S.club.themes);
    const events=Calendar.week(micro);
    const linked=new Set(),goals=[];
    micro.days.forEach((day,k)=>{
      if(day.date<m.from || day.date>m.to)return;
      const n=number(m,day.date),i=Math.floor(n/7),j=n%7,w=weeks[i];
      if(!w || w.microId && w.microId!==micro.id)return;
      w.microId=micro.id;
      linked.add(i);
      if(w.focus)goals.push(w.focus);
      const active=events[k].filter(e=>e.eventStatus!=="cancel");
      const sessions=active.filter(e=>e.type==="training" && (e.teamId || "")===(micro.teamId || "") && !["Теория","Физподготовка"].includes(e.subject));
      const info=details(m,i,j,active,map);
      if(!sessions.length && blocked(active)){
        const game=active.find(Calendar.isMatch);
        day.magnitude=game?"Игра":"Выходной";
        if(game){day.nature="Игровой";day.time=game.time;day.place=game.place || Calendar.name(game)}
        return;
      }
      const tasks=Object.entries(Themes.grouped(info.day,map)).filter(([,v])=>v).map(([k,v])=>Themes.kinds[k]+" · "+v);
      if(info.day.focus)tasks.push(info.day.focus);
      if(sessions.length>1)day.second=blankDay();
      daySessions(day).forEach((s,l)=>{
        const e=sessions[l];
        s.nature=w.regime || "–";
        s.magnitude=w.load || "–";
        if(!l){s.tasks=tasks.join("\n");s.pre=info.extra || ""}
        if(e)Object.assign(s,{docId:e.id,place:e.place,time:e.time,subject:e.subject});
      });
    });
    if(!linked.size)return;
    micro.taskSource={mesoId:m.id,week:[...linked][0]};
    for(const t of new Set([...goals,m.goals].filter(Boolean))){
      const free=micro.goals.find(g=>!g.t);
      if(free)free.t=t;
    }
    micro.themeIds=[...new Set([...micro.themeIds,...m.themeIds,...[...linked].flatMap(i=>weeks[i].themeIds || [])])];
    return S.meso.map(o=>o===m?{...m,weeks,upd:Date.now()}:o);
  }
  return {hint,openTopics,editDay,grid,populate,connect,dates,match};
})();
