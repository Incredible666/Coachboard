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
  // focus сохраняет ручную тему из прежних планов. Режим нагрузки хранится отдельно от тем.
  const weekLabels={focus:"Тема недели",regime:"Режим нагрузки",principle:"Принцип"};
  function weekValue(w,key,map=Themes.index(S.club.themes)){
    if(key==="regime")return w.regime || defaultRegimes[0];
    if(key==="focus")return text(w.focus,titles(w,map));
    const chosen=Themes.selected(w.principleTopics || {},map).map(t=>t.parentId==="principles"?t.name:Themes.caption(t,map));
    return text(w.principle,chosen.join("; "));
  }
  function writeWeek(w,key,value){
    w[key]=value;
    if(key==="focus")w.themeIds=[];
    else if(key==="principle")delete w.principleTopics;
  }
  function regimes(){
    const choices=new Map();
    for(const entry of [...defaultRegimes,...S.club.regimes]){
      const key=Themes.fold(entry);
      if(key && !choices.has(key))choices.set(key,Themes.clean(entry));
    }
    return [...choices.values()];
  }
  function regimeField(value,attrs,binding){
    const choice=v=>`<button type="button" data-a="mesRegime" ${attrs} data-value="${es(v)}"
      aria-pressed="${v===value}">${es(v)}${v===value?ic("check","i s"):""}</button>`;
    return `<div class="week-field regime"><div><b>Режим нагрузки</b></div>
      <details class="regime-menu" name="week-regime">
        <summary ${binding}>${es(value)}${ic("chevron","i s")}</summary>
        <div>${regimes().map(choice).join("")}
          <button type="button" data-a="mesRegime" ${attrs}>${ic("plus","i s")}Добавить свой режим</button>
        </div>
      </details></div>`;
  }
  document.addEventListener("click",ev=>{
    for(const menu of $$(".regime-menu[open]"))if(!menu.contains(ev.target))menu.open=false;
  });
  document.addEventListener("keydown",ev=>{
    if(ev.key!=="Escape")return;
    const menu=$(".regime-menu[open]");
    if(menu){menu.open=false;menu.querySelector("summary").focus()}
  });
  function chooseRegime(m,i,button){
    const menu=button.closest("details"),choices=regimes();
    menu.open=false;
    const saveChoice=async (name,form)=>{
      if(!S.meso.includes(m) || form?.inert)return;
      const weeks=m.weeks.slice();
      weeks[i]={...weeks[i],regime:name};
      const meso=S.meso.map(x=>x===m?{...m,weeks,upd:Date.now()}:x);
      const club=form?{...S.club,regimes:[...choices,name]}:S.club;
      if(!await Calendar.commit({...S,club,meso},form)){
        toast("Не удалось сохранить режим. Повторите попытку.","err");return;
      }
      if(form)mclose();
      render(1);
    };
    if(button.dataset.value!==undefined)return saveChoice(button.dataset.value);
    modal(`<form id="regimeForm"><h3>Добавить свой режим</h3>
      <label class="f">Название режима<input class="in" name="regime" required maxlength="80"></label>
      <p class="topic-error" role="alert"></p>
      <div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button>
      <button type="submit" class="btn p">Добавить и выбрать</button></div></form>`);
    const form=$("#regimeForm"),field=form.elements.regime;
    field.focus();
    form.onsubmit=ev=>{
      ev.preventDefault();
      const name=Themes.clean(field.value);
      const error=form.querySelector("[role=alert]");
      if(!name){error.textContent="Введите название режима.";return}
      if(choices.some(v=>Themes.fold(v)===Themes.fold(name))){error.textContent="Такой режим уже есть в списке.";return}
      saveChoice(name,form);
    };
  }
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
      w.regime ||= defaultRegimes[0];
      if(!weekValue(w,"principle",map))w.principle=Themes.principleNames[i%Themes.principleNames.length];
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
  const lines=value=>(value || "").split("\n").map(v=>v.trim()).filter(Boolean);
  const exerciseName=c=>(c.name || c.title || "").replace(/[\r\n]+/g," ").trim();
  // Упражнение из библиотеки копируем вместе со схемой. Если оно удалено, остаётся название.
  function makeCard({title,ref}){
    const library=ref && S.ex.find(c=>c.id===ref);
    if(library)return {...cl(library),id:uid(),title};
    const card=nc(title);
    addGoals(card.dr);
    return card;
  }
  function planned(day,exercises,existing=[]){
    const used=existing.map(c=>String(c.title || "").trim().toLowerCase());
    return lines(exercises).flatMap((title,index)=>{
      const k=used.indexOf(title.toLowerCase());
      if(k<0)return [{title,ref:day.exerciseRefs?.[index]}];
      used.splice(k,1);
      return [];
    });
  }
  function exercisesFor(doc,micro){
    const m=match(doc.date,doc.age,doc.teamId,micro);
    if(!m)return;
    const n=number(m,doc.date),i=Math.floor(n/7);
    if(m.weeks[i])return details(m,i,n%7,rows(m,doc.date));
  }
  function fillCards(doc,micro,root){
    if(!root.querySelector("[data-use-exercises]:checked"))return;
    const info=exercisesFor(doc,micro);
    if(info)planned(info.day,info.exercises).forEach((item,i)=>doc.cards[i]=makeCard(item));
  }
  function addMissing(d){
    const info=exercisesFor(d,Sessions.source(d)?.m);
    if(!info?.day.exercises)return;
    const missing=planned(info.day,info.exercises,d.cards);
    if(!missing.length)return render(1);
    modal(`<form id="mesoTransfer"><h3>Упражнения на ${sd(d.date)}</h3>
      <p class="ms">Этих названий ещё нет в конспекте. Выбранные карточки добавятся в конец. Существующие останутся на месте.</p>
      ${missing.map(({title},i)=>`<label class="meso-copy"><input class="ck" name="add" type="checkbox" value="${i}" checked>${es(title)}</label>`).join("")}
      <div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button>
      <button class="btn p" type="submit">Добавить выбранные</button></div></form>`);
    $("#mesoTransfer").onsubmit=async ev=>{
      ev.preventDefault();
      const f=ev.target;
      if(f.inert || !S.docs.includes(d))return;
      const add=new FormData(f).getAll("add").map(i=>makeCard(missing[i]));
      if(!add.length)return mclose();
      const copy={...d,cards:[...d.cards,...add],upd:Date.now()};
      if(await Calendar.commit({...S,docs:S.docs.map(x=>x===d?copy:x)},f)){mclose();render(1)}
    };
  }
  function hint(date,age,teamId,micro,creating=false,existing){
    const m=match(date,age,teamId,micro);
    if(!m)return "";
    const n=number(m,date),i=Math.floor(n/7),events=rows(m,date);
    if(!m.weeks[i])return "";
    const {w,topic,focus,exercises,extra,day}=details(m,i,n%7,events);
    const list=[["Тема недели",topic],["Цели",Season.goalsFor(m,{from:date,to:date})],["Режим нагрузки",weekValue(w,"regime")],["Принцип",weekValue(w,"principle")],
      ["По календарю",events.filter(e=>e.type!=="training").map(Sessions.eventTitle).join(", ")],
      ["Задача дня",focus],[day.exercises?"Упражнения":"Вариант упражнений",exercises],["Дополнительно",extra]];
    const count=existing && day.exercises && planned(day,exercises,existing.cards).length;
    return `<aside class="meso-hint"><strong>Из мезоцикла · ${es(m.name)} · ${sd(date)}</strong>
      ${list.filter(([,v])=>v).map(([label,v])=>`<div><b>${label}</b><span>${es(v)}</span></div>`).join("")}
      ${creating && exercises?`<label class="meso-copy"><input class="ck" type="checkbox" data-use-exercises ${day.exercises?"checked":""}>
        Перенести в карточки ТЗ · ${lines(exercises).length}</label>`:""}
      ${count?`<button class="btn sm" data-a="mesAddCards">Добавить недостающие упражнения · ${count}</button>`:""}</aside>`;
  }
  function openTopics(m,i,j,field="focus"){
    const weeks=cl(m.weeks),w=weeks[i];
    if(j!==undefined){
      const record=ensure(w,j);
      delete record.sample;
      return TopicUI.open("meso",m.id,null,null,{weeks,record,defaults:[...w.themeIds || [],...m.themeIds],title:"Темы на "+sd(microDate(m.from,7*i+j))});
    }
    const principle=field==="principle";
    const record=principle?(w.principleTopics ||= {themeIds:[]}):w;
    record.themeIds ||= [];
    const prev=record.themeIds.join(",");
    TopicUI.open("meso",m.id,principle?"theory":null,null,{
      folder:principle?"principles":null,defaults:m.themeIds,
      weeks,record,title:weekLabels[field],onPick(ids){if(ids.length && ids.join(",")!==prev)w[field]=""}
    });
  }
  function editDay(m,i,j){
    const date=microDate(m.from,7*i+j),events=rows(m,date);
    const {day,exercises}=details(m,i,j,events);
    modal(`<form id="mesoDay"><h3>${microWeekday(date)} · ${sd(date)}</h3>
      ${TopicUI.summary({themeIds:day.themeIds || []})}
      <label class="f">Задача дня<textarea class="in" rows="2" name="focus">${es(day.focus)}</textarea></label>
      <label class="f">Примерные упражнения<textarea class="in" rows="4" name="exercises"
        placeholder="По одному названию в строке">${es(day.exercises)}</textarea></label>
      <div class="exercise-tools">
        <button type="button" class="btn sm" data-library aria-expanded="false">${ic("lib","i s")}Из библиотеки</button>
        ${!day.exercises && exercises?'<button type="button" class="btn sm" data-example>Вставить вариант</button>':""}
      </div>
      <section class="exercise-library" hidden>
        <input class="in" type="search" aria-label="Поиск упражнений" placeholder="Найти по названию или описанию">
        <div></div>
      </section>
      <small>Каждая строка станет отдельной карточкой нового ТЗ. У выбранных из библиотеки упражнений сохранятся схемы и описание.</small>
      <label class="f">Дополнительная работа<input class="in" name="extra" value="${es(day.extra)}"></label>

      <div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button><button class="btn p">Сохранить</button></div></form>`);
    const form=$("#mesoDay"),input=form.elements.exercises;
    const pane=form.querySelector(".exercise-library"),search=pane.querySelector("input");
    const refs=lines(day.exercises).map((name,k)=>({name,id:day.exerciseRefs?.[k]}));
    function append(name,id){
      input.value=[input.value.trimEnd(),name].filter(Boolean).join("\n");
      refs.push({name,id});
      input.scrollTop=input.scrollHeight;
    }
    const example=form.querySelector("[data-example]");
    if(example)example.onclick=()=>{append(exercises);example.hidden=true};
    function drawLibrary(){
      const q=search.value.toLowerCase().trim();
      pane.querySelector("div").innerHTML=S.ex.filter(c=>exerciseName(c) &&
        (exerciseName(c)+" "+c.desc).toLowerCase().includes(q)).map(c=>
        `<button type="button" data-exercise="${c.id}">${ic("plus","i s")}<span><b>${es(exerciseName(c))}</b>
          <small>${es(c.desc.slice(0,100))}</small></span></button>`).join("") ||
        (S.ex.length?"Нет совпадений":"Библиотека пуста. Впишите названия вручную.");
    }
    form.querySelector("[data-library]").onclick=ev=>{
      pane.hidden=!pane.hidden;
      ev.currentTarget.setAttribute("aria-expanded",!pane.hidden);
      if(!pane.hidden){drawLibrary();search.focus()}
    };
    search.oninput=drawLibrary;
    search.onkeydown=e=>{if(e.key==="Enter")e.preventDefault()};
    pane.onclick=e=>{
      const button=e.target.closest("[data-exercise]");
      if(!button)return;
      const card=S.ex.find(c=>c.id===button.dataset.exercise);
      if(card)append(exerciseName(card),card.id);
    };
    form.onsubmit=async ev=>{
      ev.preventDefault();
      const f=ev.target,weeks=cl(m.weeks);
      if(f.inert || !S.meso.includes(m))return;
      const edited=ensure(weeks[i],j);
      Object.assign(edited,Object.fromEntries(new FormData(f)));
      const remaining=refs.slice();
      const names=lines(edited.exercises);
      edited.exercises=names.join("\n");
      edited.exerciseRefs=names.map(name=>{
        const k=remaining.findIndex(r=>r.name===name);
        return k<0?null:remaining.splice(k,1)[0].id || null;
      });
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
      const topic=weekValue(w,"focus",map);
      const field=key=>{
        const label=weekLabels[key],value=weekValue(w,key,map);
        const binding=`class="in" data-b="${b+key}" aria-label="${label}"`;
        if(key==="regime")return regimeField(value,attrs,binding);
        return `<div class="week-field ${key}">
          <div><b>${label}</b><button data-a="mesTopics" ${attrs} data-field="${key}"
            aria-label="${label} из библиотеки тем">${ic("lib","i s")} Из тем</button></div>
          <textarea ${binding} rows="2" placeholder="Выберите тему или впишите текст">${es(value)}</textarea>
        </div>`;
      };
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
          ${print?(exercises?`<div class="meso-ex">${es(exercises)}</div>`:""):
            !blocked(events) || exercises?`<button class="meso-entry" data-a="mesDay" ${attrs} data-j="${j}" aria-label="Упражнения на ${sd(date)}">
              <small>${day.exercises?"Упражнения":exercises?"Вариант упражнений":"＋ Упражнения"}</small>${exercises?`<span class="meso-ex">${es(exercises)}</span>`:""}</button>`:""}
          ${extra?`<div class="meso-extra">${es(extra)}</div>`:""}
          ${print?"":`<div class="meso-actions">
            <button data-a="mesTopics" ${attrs} data-j="${j}">Темы</button>
            ${blocked(events) && !exercises?`<button data-a="mesDay" ${attrs} data-j="${j}">План дня</button>`:""}
            <button data-a="mesEvent" ${attrs} data-j="${j}" aria-label="Событие на ${sd(date)}">＋</button></div>`}
        </td>`;
      }).join("");
      const table=`<div class="meso-scroll"><table class="meso-grid" style="--days:${days.length}"><thead><tr>${heads}</tr></thead><tbody><tr>${cells}</tr></tbody></table></div>`;
      if(print)return `<section class="meso-paper"><b>${es(text(w.name,current?.name))}</b>
        <div>Тема недели · ${es(topic || "—")}</div>
        <div class="week-pair"><span>Режим нагрузки · ${es(weekValue(w,"regime",map) || "—")}</span>
          <span>Принцип · ${es(weekValue(w,"principle",map) || "—")}</span></div>${table}</section>`;
      return `<article class="pn"><div class="week-head"><strong>${sd(start)} – ${sd(finish)}</strong>
        <input class="in week-name" aria-label="Название недели" data-b="${b}name" value="${es(w.name)}"></div>
        <div class="cycle-row">${field("focus")}${field("regime")}${field("principle")}</div>${table}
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
        s.nature=weekValue(w,"regime",map);
        s.magnitude=w.load || "–";
        if(!l){s.tasks=tasks.join("\n");s.pre=info.extra || ""}
        if(e)Object.assign(s,{docId:e.id,place:e.place,time:e.time,subject:e.subject});
      });
    });
    if(!linked.size)return;
    micro.taskSource={mesoId:m.id,week:[...linked][0]};
    for(const t of new Set([...goals,Season.goalsFor(m,micro)].filter(Boolean))){
      const free=micro.goals.find(g=>!g.t);
      if(free)free.t=t;
    }
    micro.themeIds=[...new Set([...micro.themeIds,...m.themeIds,...[...linked].flatMap(i=>weeks[i].themeIds || [])])];
    return S.meso.map(o=>o===m?{...m,weeks,upd:Date.now()}:o);
  }
  return {fillCards,addMissing,chooseRegime,weekValue,writeWeek,hint,openTopics,editDay,grid,populate,connect,dates,match};
})();
