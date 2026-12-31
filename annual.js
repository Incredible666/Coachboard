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
    const [direction,moment,pace,position]=Themes.principleNames.map(principle);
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
  const events=p=>Calendar.records().filter(e=>includes(p,e.date) && belongs(p,e));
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
    // Учитываем старые месячные отметки по исходным датам, до изменения сезона.
    p.periods=periodsOf(p);
    p.from=$("#seasonFrom").value;
    p.to=$("#seasonTo").value;
    p.year=Number(p.from.slice(0,4));
    if(p.to<p.from || Number(p.to.slice(0,4))>p.year+1)
      return "Выберите окончание не раньше начала, в том же или следующем году.";
    const outside=p.periods.find(r=>!includes(p,r.from) || !includes(p,r.to));
    if(outside)return "Сначала измените даты периода «"+outside.name+"» ("+dates(outside)+"). Он выходит за границы сезона.";
    syncMonthLabels(p);
    const name=$("#planTeam").value.trim();
    p.teamId=findTeam()?.id || (name?uid():"");
    p.seasonId ||= S.annual.some(q=>q.id===p.id)?p.id:uid();
    if(S.players.some(player=>player.numbers?.some(n=>n.planId===p.id &&
      (n.teamId!==p.teamId || n.from<p.from || n.to>p.to))))
      return "В этом сезоне назначены игровые номера. Проверьте команду и даты в профилях игроков.";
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

  const dates=r=>sd(r.from)+(r.from===r.to?"":" – "+sd(r.to));
  function periodColor(r){
    const index=S.club.periods.indexOf(r.name);
    return ["te","sk","am","mg"][index<0?3:index%4];
  }
  const overlaps=(a,b)=>a.from<=b.to && b.from<=a.to;
  const byDate=(a,b)=>a.from.localeCompare(b.from);
  function monthRange(p,{key,m,y}){
    const first=key+"-01",last=iso(new Date(y,m+1,0));
    return {from:first<start(p)?start(p):first,to:last>end(p)?end(p):last};
  }
  function periodsOf(p){
    if(p.periods)return p.periods.slice().sort(byDate);
    if(!p.months)return [];
    return slots(p).flatMap(slot=>{
      const name=p.months[slot.i]?.period.trim();
      return name?[{id:"month-"+slot.key,name,goals:"",...monthRange(p,slot)}]:[];
    });
  }
  // Поле старого формата заполняем только при точном совпадении с месяцем.
  function syncMonthLabels(p){
    if(!p.months)return;
    for(const slot of slots(p)){
      const {from,to}=monthRange(p,slot);
      const exact=p.periods.find(r=>r.from===from && r.to===to);
      if(p.months[slot.i])p.months[slot.i].period=exact?.name || "";
    }
  }
  const validDay=d=>typeof d==="string" && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
  function validPeriods(p){
    if(p.periods===undefined)return true;
    if(!validCollection(p.periods,r=>typeof r.name==="string" && r.name.trim() && typeof r.goals==="string" &&
      validDay(r.from) && validDay(r.to) && r.from<=r.to && includes(p,r.from) && includes(p,r.to)))return false;
    return periodsOf(p).every((r,i,rows)=>!i || !overlaps(rows[i-1],r));
  }
  // Первое свободное окно в выбранном месяце или во всём сезоне.
  function gap({from,to},periods){
    for(const r of periods){
      if(r.to<from)continue;
      if(r.from>to)break;
      if(r.from>from)return {from,to:microDate(r.from,-1)};
      if(r.to>=to)return null;
      from=microDate(r.to,1);
    }
    return {from,to};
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
  const modes={month:"Месяц",year:"Весь год"};
  const monthButton=(i,label)=>`<button data-month="${i}" aria-pressed="${mode==="month" && month===i}">${label}</button>`;
  const activeMonth=p=>slots(p).find(v=>v.i===month);
  const windowFor=p=>mode==="month"?monthRange(p,activeMonth(p)):{from:start(p),to:end(p)};
  function selectDay(plan,date){
    current=plan.id;mode="month";focusWeek=0;
    month=slots(plan).find(v=>date.startsWith(v.key)).i;
  }

  function periodPanel(plan,rows){
    const range=windowFor(plan),all=periodsOf(plan),periods=all.filter(r=>overlaps(r,range));
    const blocks=S.meso.filter(m=>m.periodSource?.annualId===plan.id && overlaps(m,range)).sort(byDate);
    return `<section class="season-periods pn">
      <div class="season-line"><strong>Периоды сезона</strong>
        <div class="season-line">
        ${all.length?'<button class="btn sm p" data-season="meso">Создать мезоциклы</button>':""}
        <button class="btn sm gh" data-season="calendar">${ic("calendar","i s")}В календарь</button>
        ${gap(range,periods)?'<button class="btn sm" data-season="period">'+ic("plus","i s")+'Период</button>':""}</div>
      </div>
      ${periods.length?`<div class="period-list">${periods.map(r=>`
        <button data-season="period" data-period="${r.id}" class="period-item" style="--period-color:var(--${periodColor(r)})">
          <span>${dates(r)} ${ic("edit","i s")}</span><b>${es(r.name)}</b>
          ${r.goals?`<small>${es(r.goals)}</small>`:""}
        </button>`).join("")}</div>`:`<small>На ${mode==="month"?"этот месяц":"этот сезон"} периоды пока не заданы.</small>`}
      ${blocks.length?`<div class="season-blocks">${blocks.map(m=>
        `<a class="btn sm" href="#meedit/${m.id}">${es(m.name)} · ${dates(m)} ${ic("chevron","i s")}</a>`).join("")}</div>`:""}
      ${mode==="year"?`<small>Игры и матчи · ${rows.filter(Calendar.isMatch).length} &nbsp; Выходные и отпуска · ${rows.filter(e=>e.type==="off").length}</small>`:""}
    </section>`;
  }

  // Даты отрезков нужны и после изменения годового плана, до новой сверки.
  function periodGoals(parts){
    return parts.filter(r=>r.goals).map(r=>parts.length===1?r.goals:
      dates(r)+" · "+r.name+" — "+r.goals).join("\n");
  }
  function goalsFor(m,range){
    const parts=m.periodSource?.periods;
    if(!parts || m.goals!==periodGoals(parts))return m.goals;
    return periodGoals(parts.filter(r=>overlaps(r,range)));
  }
  function blockRanges(plan){
    const periods=periodsOf(plan),blocks=[];
    let from;
    for(const period of periods){
      // Не начинаем новый блок в свободном промежутке. Начатый всегда длится 28 дней.
      if(!from || from<period.from)from=period.from;
      while(from<=period.to){
        const to=microDate(from,27);
        if(to.length!==10)return null;
        const parts=periods.filter(r=>overlaps(r,{from,to})).map(r=>({
          id:r.id,name:r.name,goals:r.goals,from:r.from<from?from:r.from,to:r.to>to?to:r.to
        }));
        blocks.push({from,to,periodSource:{annualId:plan.id,periods:parts}});
        if(to>=periods.at(-1).to)return blocks;
        from=microDate(to,1);
      }
    }
    return blocks;
  }
  function generateBlocks(plan){
    const ranges=blockRanges(plan);
    if(!ranges)return toast("Последний мезоцикл выходит за пределы 9999 года.","err");
    const existing=S.meso.filter(m=>plan.teamId?m.teamId===plan.teamId:!m.teamId && m.age===plan.age);
    const additions=[],updates=new Map();
    const cards=ranges.map((range,i)=>{
      const {from,to,periodSource}=range,parts=periodSource.periods;
      const goals=periodGoals(parts),busy=existing.filter(m=>overlaps(m,range));
      const old=busy[0],name="Мезоцикл "+(i+1);
      let status;
      if(!old){
        additions.push({...newMeso(),...range,name,goals,age:plan.age,teamId:plan.teamId || "",
          weeks:Array.from({length:4},(_,j)=>blankWeek(j))});
        status="Создать";
      }else if(busy.length===1 && old.from===from && old.to===to && old.periodSource?.annualId===plan.id){
        const manual=old.goals!==periodGoals(old.periodSource.periods);
        const changed=JSON.stringify(old.periodSource.periods)!==JSON.stringify(parts) || old.age!==plan.age;
        if(changed)updates.set(old,{...old,periodSource,age:plan.age,goals:manual?old.goals:goals,upd:Date.now()});
        status=(changed?"Обновить":"Без изменений")+(manual?" · цели тренера сохранятся":"");
      }else{
        status="Пропустить · занято";
      }
      return `<li class="period-item" style="--period-color:var(--${periodColor(parts[0])})">
        <span>№ ${i+1} · ${dates(range)} <strong>${status}</strong></span>
        ${parts.map(r=>`<div><b>${es(r.name)}</b> · ${dates(r)}${r.goals?`<small>${es(r.goals)}</small>`:""}</div>`).join("")}
        ${to>end(plan)?"<b>Окончание за пределами сезона</b>":""}
        ${busy.map(m=>`<small>В плане · ${es(m.name)} · ${dates(m)}${m.goals && m.goals!==goals?"\n"+es(m.goals):""}</small>`).join("")}
      </li>`;
    });
    const changes=additions.length+updates.size;
    modal(`<form id="seasonBlocks"><h3>Мезоциклы на сезон</h3>
      <p class="ms">${es(caption(plan))} · По 4 недели с начала первого периода. Смена периода не прерывает блок. Занятия и связи с микроциклами сохранятся.</p>
      <ol>${cards.join("")}</ol>
      <p role="alert"></p>
      <div class="ma"><b>Новых · ${additions.length} &nbsp; Обновить · ${updates.size}</b>
        <button type="button" class="btn gh" data-a="mclose">${changes?"Отмена":"Закрыть"}</button>
        ${changes?'<button class="btn p" type="submit">Применить</button>':""}</div></form>`);
    const form=$("#seasonBlocks"),source=S.meso;
    form.onsubmit=async ev=>{
      ev.preventDefault();
      if(!changes || form.inert)return;
      if(source!==S.meso || !S.annual.includes(plan))return toast("Откройте расчёт заново. Данные изменились.","err");
      const meso=[...additions,...S.meso.map(m=>updates.get(m) || m)];
      if(!await Calendar.commit({...S,meso},form)){
        form.querySelector("[role=alert]").textContent="Не удалось сохранить мезоциклы. Повторите попытку.";
        return;
      }
      mclose();
      mode="year";
      render(1);
      toast("Мезоциклы сохранены");
    };
  }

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
    const monthly=mode==="month";
    const rows=preview?fixtures():events(plan);
    const selected=data.months[month];
    const title=preview?"Шаблон подготовки · 2026":es(caption(plan))+(plan.name?" · "+es(plan.name):"");
    return `<section id="season">
      <div class="season-line"><a class="btn sm gh" href="#annual">${ic("lf","i s")}Годовые планы</a>
      ${preview?'<button class="btn p" data-season="use">'+ic("plus","i s")+'Создать по шаблону</button>':
        '<button class="btn sm" data-a="annualEdit" data-id="'+id+'">'+ic("edit","i s")+'Параметры года</button>'}</div>
      <div class="vh"><div><h2>${title}</h2><div class="sub">${preview?"Предпросмотр. Выберите год и возраст при создании плана.":es(plan.goals)}</div></div>
        <div class="season-tabs">${Object.entries(modes).map(([k,v])=>`<button data-mode="${k}" aria-pressed="${mode===k}">${v}</button>`).join("")}</div></div>
      ${monthly?`<nav class="season-months">${visible.map(({label,i})=>monthButton(i,label)).join("")}</nav>
        <div class="season-line"><strong>${MON[active.m]} ${active.y}</strong>
        ${preview?"":'<button class="btn sm" data-season="goals">'+ic("edit","i s")+'Цели месяца</button>'}</div>
        ${selected.goals?'<div class="season-goals">'+es(selected.goals)+'</div>':""}`:""}
      ${preview?"":periodPanel(plan,rows)}
      ${matrix(data.months,Themes.index(data.items),preview,visible)}
      ${!preview?'<small>Нажмите на ячейку, чтобы выбрать темы недели. Учебные недели не меняют даты микроциклов.</small>':""}
      ${monthly?schedule(rows.filter(e=>e.date.startsWith(active.key+"-")),preview):""}
    </section>`;
  }
  function periodOptions(current=""){
    return [...new Set(["",...S.club.periods,"Межсезонье",current])].map(name=>
      `<option value="${es(name)}" ${name===current?"selected":""}>${es(name)||"Не указан"}</option>`).join("");
  }
  async function savePeriods(plan,periods,{form,months=plan.months,changed}={}){
    if(form?.inert || !S.annual.includes(plan))return;
    const updated={...plan,months:months && cl(months),periods:periods.sort(byDate),upd:Date.now()};
    syncMonthLabels(updated);
    const annual=S.annual.map(p=>p===plan?updated:p);
    if(!await Calendar.commit({...S,annual},form)){
      const message="Не удалось сохранить изменения. Повторите попытку.";
      if(form)form.querySelector('[role="alert"]').textContent=message;
      else toast(message,"err");
      return;
    }
    if(changed && mode==="month" && !overlaps(windowFor(plan),changed))selectDay(plan,changed.from);
    mclose();
    render(1);
  }
  function goals(plan){
    const slot=activeMonth(plan),range=monthRange(plan,slot),periods=periodsOf(plan);
    const free=!periods.some(r=>overlaps(r,range));
    const months=cl(grid(plan)),m=months[slot.i];
    modal(`<form id="monthForm"><h3>${slot.label}</h3>
      <label class="f">Цели месяца<textarea rows="4" name="goals" class="in">${es(m.goals)}</textarea></label>
      ${free?`<label class="f">Период на весь месяц · ${dates(range)}
        <select class="in" name="period">${periodOptions()}</select></label>`:""}
      <p role="alert"></p><div class="ma"><button type="button" class="btn gh" data-a="mclose">Отмена</button>
      <button type="submit" class="btn p">Сохранить</button></div></form>`);
    const form=$("#monthForm");
    form.onsubmit=ev=>{
      ev.preventDefault();
      const name=form.elements.period?.value;
      m.goals=form.elements.goals.value.trim();
      savePeriods(plan,name?[...periods,{id:uid(),name,goals:"",...range}]:periods,{form,months});
    };
  }
  function editPeriod(plan,id){
    const periods=periodsOf(plan),existing=periods.find(r=>r.id===id);
    const range=existing || gap(windowFor(plan),periods);
    if(!range)return;
    const others=periods.filter(r=>r!==existing);
    const limits=`type="date" required min="${start(plan)}" max="${end(plan)}"`;
    modal(`<form id="periodForm"><h3>${existing?"Изменить период":"Новый период"}</h3>
      <p class="ms">${es(caption(plan))}</p>
      <label class="f">Период подготовки<select class="in" name="period" required>${periodOptions(existing?.name)}</select></label>
      <div class="mg"><label class="f">Начало<input class="in" name="from" ${limits} value="${range.from}"></label>
      <label class="f">Окончание<input class="in" name="to" ${limits} value="${range.to}"></label></div>
      <p class="ms">Обе даты входят в период. Между периодами можно оставлять свободные дни.</p>
      <label class="f">Цели периода<textarea rows="3" name="goals" class="in">${es(existing?.goals)}</textarea></label>
      <p role="alert"></p><div class="ma">
      ${existing?'<button class="ib dg" type="button" aria-label="Удалить период" data-delete-period>'+ic("trash","i s")+'</button>':""}
      <button type="button" class="btn gh" data-a="mclose">Отмена</button>
      <button type="submit" class="btn p">Сохранить</button></div></form>`);
    const form=$("#periodForm"),fields=form.elements,error=form.querySelector('[role="alert"]');
    if(existing)form.querySelector("[data-delete-period]").onclick=()=>conf("Удалить период?",
      existing.name+" · "+dates(existing)+". Цели месяца и события календаря сохранятся.","Удалить",
      ()=>savePeriods(plan,others));
    form.onsubmit=ev=>{
      ev.preventDefault();
      const record={id:existing?.id || uid(),name:fields.period.value,goals:fields.goals.value.trim(),
        from:fields.from.value,to:fields.to.value};
      if(record.from>record.to){error.textContent="Окончание не может быть раньше начала.";return}
      const conflict=others.find(r=>overlaps(r,record));
      if(conflict){error.textContent="Пересечение с периодом «"+conflict.name+"» ("+dates(conflict)+"). Измените даты.";return}
      savePeriods(plan,[...others,record],{form,changed:record});
    };
  }
  document.addEventListener("click",ev=>{
    const link=ev.target.closest("#schedule a[data-season-day]");
    if(link){
      const plan=S.annual.find(p=>p.id===link.dataset.plan);
      if(plan)selectDay(plan,link.dataset.seasonDay);
      return;
    }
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
    if(season==="meso")return generateBlocks(plan);
    if(season==="period")return editPeriod(plan,button.dataset.period);
    if(season==="calendar")return Calendar.openSeason(plan,windowFor(plan).from);
    if(season==="add"){
      return Calendar.edit(null,windowFor(plan).from,plan.age,plan.teamId);
    }
    if(slot!==undefined){
      focusWeek=Number(week);
      const months=cl(grid(plan));
      TopicUI.open("annual",plan.id,kind,null,{months,record:months[slot].weeks[week],defaults:plan.themeIds,
        title:MON[slot%12]+" · Неделя "+(+week+1)});
    }
  });
  return {start,end,currentMonth:(p,date)=>grid(p)[slots(p).find(slot=>date.startsWith(slot.key))?.i],fields,configure,withTeam,caption,teams,teamName,view,options,bindOptions,populate,weeks,
    selectDay,periodsOf,validDay,validPeriods,dates,periodColor,includes,belongs,goalsFor};
})();
