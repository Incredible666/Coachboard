/* Годовой план. Учебные недели не задают даты микроциклов и матчей. */
"use strict";
const Season=(()=>{
  const kinds=["tactical","technical","physical","mental","theory"];
  const numbers=[0,1,2,3];
  const empty=()=>MON.map(()=>({goals:"",period:"",weeks:numbers.map(()=>({themeIds:[]}))}));
  const pad=n=>String(n).padStart(2,"0");
  const weeks=plan=>(plan.months || []).flatMap(m=>m.weeks);

  // Лист 2026. Сохраняем ID клуба, в том числе для уже созданных вручную подтем.
  // Недостающие темы добавляются в копию справочника до успешной записи плана.
  function template(){
    const items=S.club.themes.slice(),map=Themes.index(items);
    function topic(kind,name,parentId=null,ball=""){
      const spec={kind,name,parentId,ball:map.get(parentId)?.ball || ball};
      const found=items.find(t=>!t.archived && !Themes.detail(t) && Themes.same(t,spec));
      if(found)return found.id;
      const t={...spec,id:"custom-"+uid()};
      items.push(t);
      map.set(t.id,t);
      return t.id;
    }
    const attack=name=>topic("tactical",name,"attack");
    const defence=name=>topic("tactical",name,"defence");
    const tech=name=>topic("technical",name);
    const mind=name=>topic("mental",name);
    const principle=name=>topic("theory",name,"principles");
    const press=defence("Прессинг"),flank=attack("Продвижение атаки по флангу"),
      center=attack("Продвижение атаки по центру"),accelerate=attack("Ускорение атаки"),
      delay=defence("Замедление атаки соперника"),cover=defence("Страховка"),
      compact=defence("Компактность"),read=topic("tactical","Открытый и закрытый мяч"),
      escape=topic("tactical","Выход из-под контрпрессинга","oa","М+"),
      counter=topic("tactical","Контрпрессинг","ao","М-");
    const sole=["dribbling-ball-sole",tech("Игра на противоходе")],
      high=tech("Приём и скидка верхового мяча"),throwIn=[tech("Вбрасывание мяча из-за боковой линии"),high],
      tackle=[tech("Отбор мяча толчком плеча"),tech("Проникающая передача")],
      lunge=[tech("Отбор мяча в выпаде"),topic("technical","Короткое и длинное ведение","dribbling")],
      touch=tech("Игра в одно касание"),cross=tech("Подача мяча"),duel=tech("Единоборства");
    const gpp=topic("physical","Общая физическая подготовка"),
      flow=topic("physical","Прогрессия Animal Flow",gpp),
      weight=topic("physical","ФДН с отягощением",gpp);
    const drive=mind("Спортивная агрессивность"),support=mind("Взаимопомощь"),
      effort=mind("Самоотдача"),predict=mind("Антиципация"),purpose=mind("Целеустремлённость");
    const direction=principle("Направление"),moment=principle("Момент"),
      pace=principle("Скорость"),position=principle("Позиция");
    // В каждой паре первая строка относится к неделям 1–2, вторая к 3–4.
    const pairs=[
      [[press,sole,flow,drive,direction],[delay,tackle,flow,effort,pace]],
      [[flank,throwIn,flow,"communication",moment],[cover,lunge,flow,support,position]],
      [[accelerate,tackle,flow,purpose,pace],[center,high,flow,mind("Тактильность"),position]],
      [[read,tech("Длинная передача"),flow,predict,moment],[counter,duel,flow,drive,pace]],
      [[flank,cross,flow,"courage",direction],[compact,tech("Короткая передача"),flow,"communication",position]],
      [[escape,touch,flow,mind("Игра под давлением"),pace],[center,touch,flow,support,moment]],
      [[],[]],
      [[center,tech("Игра корпусом"),weight,support,moment],[press,sole,weight,drive,direction]],
      [[delay,tackle,weight,effort,pace],[flank,throwIn,weight,"communication",moment]],
      [[cover,lunge,weight,support,position],[accelerate,tackle,weight,purpose,pace]],
      [[center,touch,weight,"communication",position],[read,"kicks-shot-head",weight,predict,moment]],
      [[counter,duel,flow,drive,pace],[flank,cross,weight,"courage",direction]]
    ];
    const months=empty();
    months.forEach((m,i)=>m.weeks.forEach((w,j)=>w.themeIds=pairs[i][Math.floor(j/2)].flat()));
    return {months,items};
  }

  // Даты по цветовой легенде календаря соревнований, только для 2026 года.
  function fixtures(){
    const official=[[17,24,31],[7,14,21,28],[7],[11,18,25],[2,9,16,23,30],[6,13,20,27],[],[22,29],[5,12,19,26],[3,10,17,24],[],[]];
    const friendly=[[],[],[14,21,28],[4],[],[],[],[1,8,15],[],[31],[7,14,21,28],[5,12,19]];
    return MON.flatMap((_,i)=>[official,friendly].flatMap((group,j)=>group[i].map(day=>({
      date:"2026-"+pad(i+1)+"-"+pad(day),type:"match",subject:j?"Товарищеский":"Официальный",
      eventTitle:"",time:"",place:"",eventNotes:"",eventStatus:"plan"
    }))));
  }
  const fits=(e,age)=>age==="Все возрасты" || e.age==="Все возрасты" || e.age===age;
  const start=p=>p.from || p.year+"-01-01";
  const end=p=>p.to || p.year+"-12-31";
  const teams=()=>S.club.planTeams || [];
  const teamName=id=>teams().find(t=>t.id===id)?.name || "";
  const caption=p=>[start(p)===p.year+"-01-01" && end(p)===p.year+"-12-31"?p.year:
    sd(start(p))+" – "+sd(end(p)),p.age,teamName(p.teamId)].filter(Boolean).join(" · ");
  const includes=(p,date)=>date>=start(p) && date<=end(p);
  const belongs=(p,e)=>e.teamId?e.teamId===p.teamId:fits(e,p.age);
  function missing(p){
    const busy=new Set((S.club.schedule || []).filter(e=>Calendar.isMatch(e) && belongs(p,e)).map(e=>e.date));
    return fixtures().filter(e=>includes(p,e.date) && !busy.has(e.date));
  }
  function fields(p){
    return `<div class="f"><label for="planTeam">Команда</label>
      <input class="in" id="planTeam" list="planTeams" maxlength="80" placeholder="Название или пусто для всего возраста" value="${es(teamName(p.teamId))}">
      <datalist id="planTeams">${teams().map(t=>'<option value="'+es(t.name)+'"></option>').join("")}</datalist></div>
      <div class="mg"><label class="f">Начало сезона<input class="in" id="seasonFrom" type="date" required min="1000-01-01" max="9999-12-31" value="${start(p)}"></label>
      <label class="f">Конец сезона<input class="in" id="seasonTo" type="date" required min="1000-01-01" max="9999-12-31" value="${end(p)}"></label></div>`;
  }
  const findTeam=()=>teams().find(t=>t.name.toLowerCase()===$("#planTeam").value.trim().toLowerCase());
  function configure(p){
    p.from=$("#seasonFrom").value;
    p.to=$("#seasonTo").value;
    p.year=Number(p.from.slice(0,4));
    if(p.to<p.from || Number(p.to.slice(0,4))>p.year+1)
      return "Выберите окончание не раньше начала, в том же или следующем году.";
    const name=$("#planTeam").value.trim();
    p.teamId=findTeam()?.id || (name?uid():"");
    p.seasonId ||= uid();
    if(S.annual.some(q=>q.id!==p.id && (p.teamId?q.teamId===p.teamId:!q.teamId && q.age===p.age)
      && start(q)<=p.to && end(q)>=p.from))return "На этот период уже есть план команды или возрастной группы.";
  }
  function withTeam(club,p){
    if(!p.teamId || teamName(p.teamId))return club;
    return {...club,planTeams:[...teams(),{id:p.teamId,name:$("#planTeam").value.trim()}]};
  }
  // В старой сетке январь всегда имеет индекс 0. Повторные месяцы
  // длинного сезона храним во втором блоке, не сдвигая прежние темы.
  function slots(p){
    const first=ym(start(p)).m,last=ym(end(p)).m+12*(Number(end(p).slice(0,4))-p.year);
    return Array.from({length:last-first+1},(_,n)=>{
      const index=first+n,m=index%12,y=p.year+Math.floor(index/12);
      return {i:n<12?m:m+12,m,y,key:y+"-"+pad(m+1),label:MON[m]+(last>=12?" "+y:"")};
    });
  }
  function grid(p){
    const months=p.months || empty();
    return months.length===12 && slots(p).length>12?months.concat(empty()):months;
  }
  function options(plan,fromTemplate){
    if(weeks(plan).some(w=>w.themeIds.length) || plan.months?.some(m=>m.goals || m.period))return "";
    return `<div class="season-options">
      <label><input type="checkbox" class="ck" id="useSeason" ${fromTemplate?"checked":""}> Заполнить недели по шаблону 2026</label>
      <small>11 месяцев подготовки, июль свободен. Недостающие темы добавятся в справочник клуба.</small>
      <label hidden id="seasonGames"><input class="ck" type="checkbox" id="addFixtures"> <span></span></label>
    </div>`;
  }
  function bindOptions(){
    const year=$("#planYear"),from=$("#seasonFrom"),to=$("#seasonTo");
    year.oninput=()=>{
      if(year.value.length!==4)return;
      from.value=year.value+"-01-01";
      to.value=year.value+"-12-31";
    };
    from.oninput=()=>{if(from.value)year.value=from.value.slice(0,4)};
    const toggle=$("#useSeason");
    if(!toggle)return;
    const update=()=>{
      const count=missing({age:$("#planAge").value,teamId:findTeam()?.id,from:from.value,to:to.value}).length;
      $("#seasonGames").hidden=!toggle.checked || !count;
      $("#addFixtures").checked=false;
      $("#seasonGames span").textContent="Добавить в общий календарь матчи 2026 без соперников ("+count+"). Даты с играми пропускаются.";
    };
    for(const field of [toggle,year,from,to,$("#planTeam"),$("#planAge")])field.addEventListener("input",update);
    update();
  }
  function populate(plan){
    const {months,items}=template();
    plan.months=months;
    const club={...S.club,themes:items};
    if($("#addFixtures").checked){
      club.schedule=[...club.schedule || [],...missing(plan).map(e=>({...e,id:uid(),age:plan.age,teamId:plan.teamId}))];
    }
    return club;
  }

  let current,month=0,mode="month",focusWeek=0;
  const modes={month:"Месяц",year:"Весь год",calendar:"Календарь соревнований"};
  const monthButton=(i,label)=>`<button data-month="${i}" aria-pressed="${mode==="month" && month===i}">${label}</button>`;

  function matrix(months,map,preview,visible){
    const year=mode==="year";
    function cell(i,j,k){
      const text=Themes.grouped(months[i].weeks[j],map)[k];
      const label=MON[i%12]+", неделя "+(j+1)+", "+Themes.kinds[k];
      return `<td>${preview?es(text)||"—":`<button data-slot="${i}" data-week="${j}" data-kind="${k}"
        aria-label="${label} · ${es(text)||"Выбрать темы"}">${es(text)||"+ Тема"}</button>`}</td>`;
    }
    const rows=j=>kinds.map((k,n)=>`<tr class="season-${k}">
      ${year && !n?`<th rowspan="5" scope="rowgroup">${j+1}</th>`:""}
      <th scope="row">${Themes.kinds[k]}</th>
      ${(year?visible.map(({i})=>cell(i,j,k)):numbers.map(w=>cell(month,w,k))).join("")}</tr>`).join("");
    const tabs=numbers.map(j=>`<button data-focus-week="${j}" aria-pressed="${focusWeek===j}">Нед. ${j+1}</button>`).join("");
    return `${year?"":'<div class="season-tabs season-weeks">'+tabs+'</div>'}
      <div class="season-scroll ${year?"season-year":"week-"+focusWeek}" tabindex="0">
      <table><thead><tr>${year?"<th>Нед.</th>":""}<th>Вид подготовки</th>
      ${(year?visible.map(({label,i})=>"<th>"+monthButton(i,label)+"</th>"):numbers.map(w=>"<th>Неделя "+(w+1)+"</th>")).join("")}
      </tr></thead>${(year?numbers:[0]).map(j=>"<tbody>"+rows(j)+"</tbody>").join("")}</table></div>`;
  }
  function eventClass(e){
    if(!Calendar.isMatch(e))return "other";
    return e.subject==="Товарищеский" || e.type==="game"?"friendly":"match";
  }
  function calendar(visible,months,events,scope){
    return `<div class="season-key"><span class="match">Официальный матч / турнир</span>
      <span class="friendly">Товарищеский матч / игра</span><span class="other">Другие события</span></div>
      <div class="season-calendar">${visible.map(({label:name,i,m,y:year})=>{
        const date=year+"-"+pad(m+1)+"-01",offset=WD.indexOf(microWeekday(date));
        const count=new Date(year,m+1,0).getDate();
        const active=events[i].filter(e=>e.eventStatus!=="cancel");
        const days=Array.from({length:count},(_,d)=>{
          if(!includes(scope,date.slice(0,8)+pad(d+1)))return `<span aria-hidden="true" ${d?"":'style="grid-column:'+(offset+1)+'"'}></span>`;
          const rows=active.filter(e=>Number(e.date.slice(-2))===d+1);
          const cls=rows.map(eventClass);
          return `<span class="${cls.includes("match")?"match":cls.includes("friendly")?"friendly":cls[0]||""}"
            title="${es(rows.map(Calendar.name).join(" · "))}" ${d?"":'style="grid-column:'+(offset+1)+'"'}>${d+1}</span>`;
        });
        return `<article class="pn">${monthButton(i,name+ic("chevron","i s"))}
          <small>${months[i].period?es(months[i].period)+" · ":""}Игры и матчи · ${active.filter(Calendar.isMatch).length}</small>
          <div>${WD.map(w=>"<b>"+w+"</b>").join("")}${days.join("")}</div></article>`;
      }).join("")}</div>`;
  }
  function schedule(rows,preview){
    return `<section class="season-events pn"><div class="season-line"><strong>${preview?"Матчи шаблона":"Общий календарь"} · ${rows.length}</strong>
      ${preview?"":'<button class="btn sm" data-season="add">'+ic("plus","i s")+'Событие</button>'}</div>
      ${rows.map(e=>{
        const text=[sd(e.date),e.time,Calendar.name(e),e.eventTitle && e.subject,e.eventStatus==="cancel"?"Отменено":""].filter(Boolean).join(" · ");
        return preview?`<span class="${eventClass(e)}">${es(text)}</span>`:
          `<button data-event="${Calendar.key(e)}" class="${eventClass(e)}">${es(text)}</button>`;
      }).join("")}</section>`;
  }

  function view(id){
    const plan=S.annual.find(p=>p.id===id);
    const preview=!plan && id==="template";
    if(!preview && !plan)return Planning.annual();
    const scope=preview?{year:2026}:plan,visible=slots(scope);
    if(current!==id){current=id;mode="month";month=visible[0].i;focusWeek=0}
    const active=visible.find(v=>v.i===month) || visible[0];
    month=active.i;
    const data=preview?template():{months:grid(plan),items:S.club.themes};
    const records=preview?fixtures():Calendar.records().filter(e=>belongs(plan,e) && includes(plan,e.date));
    const events=Object.fromEntries(visible.map(v=>[v.i,records.filter(e=>e.date.startsWith(v.key+"-"))]));
    const selected=data.months[month];
    const title=preview?"Шаблон подготовки · 2026":es(caption(plan))+(plan.name?" · "+es(plan.name):"");
    const monthly=mode==="month";
    return `<section id="season">
      <div class="season-line"><a class="btn sm gh" href="#annual">${ic("lf","i s")}Годовые планы</a>
      ${preview?'<button class="btn p" data-season="use">'+ic("plus","i s")+'Создать по шаблону</button>':
        '<button class="btn sm" data-a="annualEdit" data-id="'+id+'">'+ic("edit","i s")+'Параметры года</button>'}</div>
      <div class="vh"><div><h2>${title}</h2><div class="sub">${preview?"Предпросмотр. Выберите год и возраст при создании плана.":es(plan.goals)}</div></div>
        <div class="season-tabs">${Object.entries(modes).map(([k,v])=>`<button data-mode="${k}" aria-pressed="${mode===k}">${v}</button>`).join("")}</div></div>
      ${monthly?`<nav class="season-months">${visible.map(({label,i})=>monthButton(i,label)).join("")}</nav>
        <div class="season-line"><strong>${MON[active.m]} ${active.y} ${selected.period?" · "+es(selected.period):""}</strong>
        ${preview?"":'<button class="btn sm" data-season="goals">'+ic("edit","i s")+'Период и цели месяца</button>'}</div>
        ${selected.goals?'<div class="season-goals">'+es(selected.goals)+'</div>':""}`:""}
      ${mode==="calendar"?calendar(visible,data.months,events,scope):
        matrix(data.months,Themes.index(data.items),preview,visible)}
      ${mode!=="calendar" && !preview?'<small>Нажмите на ячейку, чтобы выбрать темы недели. Учебные недели не меняют даты микроциклов.</small>':""}
      ${monthly?schedule(events[month],preview):""}
    </section>`;
  }
  function goals(plan){
    const source=S,i=month,months=cl(grid(plan)),m=months[i];
    const periods=new Set(["",...S.club.periods,"Межсезонье",m.period]);
    modal(`<form id="monthForm"><h3>${slots(plan).find(v=>v.i===i).label}</h3>
      <label class="f">Период<select class="in" name="period">${[...periods].map(p=>
        `<option value="${es(p)}" ${p===m.period?"selected":""}>${es(p)||"Не указан"}</option>`).join("")}</select></label>
      <label class="f">Цели месяца<textarea rows="4" name="goals" class="in">${es(m.goals)}</textarea></label>
      <p role="alert"></p><div class="ma"><button type="button" class="btn gh" data-a="mclose">Отмена</button>
      <button type="submit" class="btn p">Сохранить</button></div></form>`);
    const form=$("#monthForm");
    form.onsubmit=async ev=>{
      ev.preventDefault();
      if(source!==S || form.inert)return;
      m.period=form.elements.period.value;
      m.goals=form.elements.goals.value.trim();
      const upd=Date.now(),annual=S.annual.map(p=>p===plan?{...plan,months,upd}:p);
      form.inert=true;
      const ok=await persistDraft({...S,annual,updAll:upd});
      form.inert=false;
      if(!ok || source!==S){form.querySelector("p").textContent="Не удалось сохранить цели месяца.";return}
      S.annual=annual;
      S.updAll=upd;
      CB_CLOUD.queue();
      mclose();
      render(1);
    };
  }
  document.addEventListener("click",ev=>{
    const button=ev.target.closest("#season button");
    if(!button)return;
    const {mode:tab,month:index,season,slot,week,kind}=button.dataset;
    if(button.dataset.focusWeek!==undefined){focusWeek=Number(button.dataset.focusWeek);render(1);return}
    if(tab){mode=tab;render();return}
    if(index!==undefined){month=Number(index);mode="month";render();return}
    if(season==="use")return Planning.edit("annual",null,false,true);
    const plan=S.annual.find(p=>p.id===rt().id);
    if(!plan)return;
    if(season==="goals")return goals(plan);
    if(season==="add"){
      const day=slots(plan).find(v=>v.i===month).key+"-01";
      return Calendar.edit(null,day<start(plan)?start(plan):day,plan.age,plan.teamId);
    }
    if(slot!==undefined){
      focusWeek=Number(week);
      const months=cl(grid(plan));
      TopicUI.open("annual",plan.id,kind,null,{months,record:months[slot].weeks[week],
        title:MON[slot%12]+" · Неделя "+(+week+1)});
    }
  });
  return {fields,configure,withTeam,caption,teams,teamName,view,options,bindOptions,populate,weeks};
})();
