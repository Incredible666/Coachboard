/* Общий указатель на оригиналы. Фильтры архива не меняют списки планирования. */
"use strict";
const Archive=(()=>{
  const kinds={
    docs:["Тренировки","Тренировка","practice","doc"],
    micro:["Микроциклы","Микроцикл","week","miedit"],
    meso:["Мезоциклы","Мезоцикл","layers","meedit"],
    annual:["Годовые планы","Годовой план","annual","annual"],
    matches:["Матчи","Матч","trophy","matches"],
    lib:["Упражнения","Упражнение","book"]
  };
  const filter={q:"",kind:"",year:"",month:""};
  let rows=[];
  const date=d=>d?d.split("-").reverse().join("."):"Без даты";
  const join=items=>items.filter(Boolean).join(" · ");

  function collect(){
    const map=Themes.index(S.club.themes),items=[];
    function add(kind,item,name,detail,extra){
      const from=dv(item) || (kind==="annual"?item.year+"-01-01":"");
      const to=item.to || (kind==="annual"?item.year+"-12-31":from);
      const team=join([Season.teamName(item.teamId),item.age]);
      const title=name || kinds[kind][1];
      const dates=from===to?date(from):date(from)+" – "+date(to);
      const tags=Themes.selected(item,map).map(t=>Themes.searchText(t,map));
      const text=Themes.fold([title,detail,team,dates,from,to,kinds[kind][1],extra,...tags].join(" "));
      items.push({id:item.id,kind,title,detail,team,from,to,dates,text});
    }
    for(const d of S.docs){
      const tasks=Themes.taskLines(d);
      add("docs",d,d.eventTitle || tasks[0]?.replace(/^[^·]+ · /,"") || d.tasks.find(t=>t.trim()) || d.subject,
        join([d.time,d.place]),[d.subject,...tasks,...d.tasks].join(" "));
    }
    for(const m of S.micro)add("micro",m,m.name,join(["Неделя №"+m.weekNo,m.goals.find(g=>g.t)?.t]),m.goals.map(g=>g.t).join(" "));
    for(const m of S.meso)add("meso",m,m.name,m.goals,m.notes);
    for(const a of S.annual)add("annual",a,a.name || "Сезон "+a.year,a.goals);
    for(const e of (S.club.schedule || []).filter(Calendar.isMatch)){
      add("matches",e,Calendar.name(e),join([e.time,e.place,Calendar.statuses[e.eventStatus]]),e.subject);
    }
    for(const e of S.ex){
      const title=e.name || e.title,first=e.desc.split("\n")[0];
      add("lib",e,title,title?.endsWith(first)?e.desc.slice(first.length).trim():e.desc,e.title);
    }
    return items.sort((a,b)=>b.from.localeCompare(a.from) || a.title.localeCompare(b.title,"ru",{numeric:true}));
  }

  // Достаточно пересечения с выбранным периодом, в том числе на стыке сезонов.
  function inRange({from,to}){
    const {year,month}=filter;
    if(year==="none")return !from;
    if(!from)return !year && !month;
    if(year){
      const prefix=month?year+"-"+month:year;
      return from.slice(0,prefix.length)<=prefix && prefix<=to.slice(0,prefix.length);
    }
    if(!month)return true;
    const start=from.slice(0,4)+"-"+month;
    const point=start>=from.slice(0,7)?start:(Number(from.slice(0,4))+1)+"-"+month;
    return point<=to.slice(0,7);
  }
  function row(r){
    const [,label,icon,route]=kinds[r.kind];
    const tag=route?"a":"button";
    const action=route?`href="#${route}/${r.id}"`:`type="button" data-a="ledit" data-id="${r.id}"`;
    return `<${tag} class="archive-line" data-kind="${r.kind}" ${action}>
      <span class="archive-icon">${ic(icon)}</span>
      <span class="archive-name"><b>${es(r.title)}</b>${r.detail?`<small>${es(r.detail)}</small>`:""}</span>
      <span class="archive-type">${label}</span>
      <span class="archive-team">${es(r.team || "—")}</span>
      <span class="archive-date">${es(r.dates)}</span>${ic("chevron","i s")}
    </${tag}>`;
  }
  function results(){
    const query=Themes.fold(filter.q).trim();
    const found=rows.filter(r=>(!filter.kind || r.kind===filter.kind) && inRange(r) && r.text.includes(query));
    if(!found.length)return `<div class="empty" role="status">${ic("folder","i x")}
      <b>${rows.length?"По этим условиям ничего не найдено":"В архиве пока нет материалов"}</b>
      ${rows.length?'<button class="btn sm" data-archive-reset>Сбросить фильтры</button>':""}</div>`;
    return `<div class="archive-table">
      <div class="archive-line archive-head"><span role="status">Материалы · ${found.length}</span>
        <span>Вид</span><span>Команда</span><span>Дата или период</span></div>
      ${found.map(row).join("")}</div>`;
  }
  function select(key,label,options){
    return `<select class="in" data-archive="${key}" aria-label="${label}">
      <option value="">${label}</option>${options.map(([value,name])=>
        `<option value="${es(value)}"${filter[key]===value?" selected":""}>${es(name)}</option>`).join("")}</select>`;
  }
  function view(){
    rows=collect();
    const years=[...new Set(rows.flatMap(r=>[r.from.slice(0,4),r.to.slice(0,4)]).filter(Boolean))]
      .sort().reverse().map(y=>[y,y]);
    if(rows.some(r=>!r.from))years.push(["none","Без даты"]);
    if(!years.some(([y])=>y===filter.year))filter.year="";
    return `<section id="archive">
      <div class="vh"><h2>Архив</h2></div>
      <div class="archive-tools">
        <label class="sr">${ic("search")}<input type="search" class="in" aria-label="Поиск в архиве"
           data-archive="q" value="${es(filter.q)}" placeholder="Название, тема или команда"></label>
        ${select("kind","Все виды",Object.entries(kinds).map(([k,v])=>[k,v[0]]))}
        ${select("year","Все годы",years)}
        ${select("month","Все месяцы",MON.map((m,i)=>[String(i+1).padStart(2,"0"),m]))}
        <button class="ib" data-archive-reset title="Сбросить фильтры" aria-label="Сбросить фильтры">${ic("undo")}</button>
      </div>
      <div id="archiveResults">${results()}</div></section>`;
  }
  function apply(input){
    const field=input.dataset.archive;
    filter[field]=input.value;
    if(field==="year" && filter.year==="none")filter.month="";
    if(field==="month" && filter.month && filter.year==="none")filter.year="";
    for(const el of $$("#archive select"))el.value=filter[el.dataset.archive];
    $("#archiveResults").innerHTML=results();
  }
  document.addEventListener("input",e=>{if(e.target.matches("#archive input[data-archive]"))apply(e.target)});
  document.addEventListener("change",e=>{if(e.target.matches("#archive select[data-archive]"))apply(e.target)});
  document.addEventListener("click",e=>{
    if(!e.target.closest("#archive [data-archive-reset]"))return;
    for(const input of $$("#archive [data-archive]"))input.value=filter[input.dataset.archive]="";
    $("#archiveResults").innerHTML=results();
    $("#archive input").focus();
  });
  return {view};
})();
