/* Ф2.3. Сроки и решения специалиста. Сведения о диагнозах и файлы не принимаем. */
"use strict";
const Medical=(()=>{
  const kinds={certificate:"Справка",exam:"УМО"};
  const decisions={review:"Уточнить",group:"Общая группа",individual:"Индивидуально",out:"Недоступен"};
  const reasons={injury:"Травма",illness:"Болезнь",restriction:"Временное ограничение"};
  const stages={out:"Вне занятий",rehab:"Реабилитация",individual:"Индивидуальная работа",group:"Возврат в группу"};
  const limits={match:"Без матчей",contact:"Без контакта",sprint:"Без ускорений",jump:"Без прыжков",
    strength:"Без силовой нагрузки",light:"Сниженная нагрузка"};
  const priority={group:0,individual:1,review:2,out:3};
  const fields=(v,allowed)=>isRecord(v) && Object.keys(v).every(k=>allowed.includes(k));
  const known=(codes,k)=>typeof k==="string" && Object.hasOwn(codes,k);
  const optional=d=>d==="" || Season.validDay(d);
  const dated=(x)=>Season.validDay(x.from) && optional(x.to) && (!x.to || x.to>=x.from) &&
    Array.isArray(x.limits) && x.limits.every(v=>known(limits,v)) && new Set(x.limits).size===x.limits.length;
  const uniqueDates=rows=>new Set(rows.map(x=>x.from)).size===rows.length;
  const chronological=(a,b)=>a.from.localeCompare(b.from);
  const latest=(rows,date)=>rows.reduce((last,x)=>x.from<=date && (!last || last.from<x.from)?x:last,null);
  function valid(m){
    if(m===undefined)return true;
    return fields(m,["documents","cases"]) &&
      validCollection(m.documents,d=>fields(d,["id","kind","from","to","next","decision","limits","read"]) &&
        known(kinds,d.kind) && known(decisions,d.decision) && dated(d) && optional(d.next) &&
        (!d.next || d.next>=d.from) && (d.read===undefined || fields(d.read,["to","next"]) &&
          Object.values(d.read).every(n=>[30,14,7,0].includes(n)))) && uniqueDates(m.documents) &&
      validCollection(m.cases,c=>fields(c,["id","kind","steps"]) && known(reasons,c.kind) &&
        validCollection(c.steps,s=>fields(s,["id","from","to","stage","limits"]) &&
          known(stages,s.stage) && dated(s) && (s.stage!=="group" || !s.to && !s.limits.length)) &&
        c.steps.length>0 && c.steps.every((s,i)=>
          (!i || c.steps[i-1].from<s.from) && (s.stage!=="group" || i>0 && i===c.steps.length-1)));
  }
  const days=(to,date)=>(Date.parse(to)-Date.parse(date))/86400000;
  // Один сигнал на срок и текущий интервал. Ничего не создаём при открытии страницы.
  function reminders(d,date,replacement){
    if(!d)return [];
    const result=[];
    for(const key of ["to","next"]){
      const target=d[key];
      if(!target || replacement && days(replacement.from,target)<=(key==="to"?1:0))continue;
      const left=days(target,date),bucket=left<0?0:left<=7?7:left<=14?14:left<=30?30:null;
      if(bucket===null || d.read?.[key]===bucket)continue;
      const title=key==="to"?(left<0?"Допуск истёк":"Допуск истекает"):(left<0?"Срок осмотра прошёл":"Осмотр");
      const when=left<0?sd(target):left===0?"сегодня":left===1?"завтра":
        "через "+left+" "+pl(left,"день","дня","дней");
      result.push({key,bucket,date:target,text:title+" "+when});
    }
    return result.sort((a,b)=>a.date.localeCompare(b.date));
  }
  function assess(p,date=td(),game=false){
    const docs=p.medical?.documents || [],doc=latest(docs,date);
    const replacement=docs.filter(d=>d.from>date).sort(chronological)[0];
    const alerts=reminders(doc,date,replacement);
    const expired=!!doc?.to && doc.to<date;
    const pending=!doc || !doc.to;
    const notes=[],rules=new Set();
    let status=expired?"out":pending?"review":doc.decision;
    let restrictionTo="";
    const restrict=code=>{if(priority[code]>priority[status])status=code};
    if(expired)notes.push("Нет действующего допуска");
    else if(!doc)notes.push(replacement?"Допуск с "+sd(replacement.from):"Нет сведений о допуске");
    else{
      if(!doc.to)notes.push("Срок не указан");
      restrict(doc.decision);
      for(const rule of doc.limits)rules.add(rule);
    }
    for(const c of p.medical?.cases || []){
      const step=latest(c.steps,date);
      if(!step || step.stage==="group")continue;
      if(step.to && step.to<date){
        // Истечение ограничения само по себе не подтверждает возврат в группу.
        restrict("review");notes.push("Нужно решение о возврате");continue;
      }
      if(step.to && (!restrictionTo || step.to<restrictionTo))restrictionTo=step.to;
      restrict(step.stage==="out"?"out":"individual");
      if(step.stage==="rehab")notes.push("Только реабилитация");
      for(const rule of step.limits)rules.add(rule);
    }
    if(game && rules.has("match"))restrict("out");
    const details=[...new Set(notes),...Array.from(rules,v=>limits[v])];
    if(restrictionTo)details.push("Ограничение по "+sd(restrictionTo));
    return {status,doc,expired,details,alerts,label:decisions[status],
      warn:status!=="group" || details.length>0};
  }
  // За пределами журнала — только доступность, срок и допустимая нагрузка.
  function badge(a){
    return `<span class="med-badge" data-status="${a.status}">${a.label}</span>`;
  }
  const term=a=>a.expired?"Истёк "+sd(a.doc.to):a.doc?.to?"По "+sd(a.doc.to):a.doc?"Срок не указан":"Нет сведений";
  function summary(a){
    const text=[...a.details];
    if(a.doc?.to && !a.expired)text.push("Допуск по "+sd(a.doc.to));
    return text.join(" · ");
  }
  function coach(p,date,game=false){
    const a=assess(p,date,game);
    return `<span class="med-coach">${badge(a)}<span>${summary(a)}</span></span>`;
  }
  function flagged({date,teamId,type="training",eventStatus,roster,matchData},knownOnly=false){
    if(!Season.validDay(date) || eventStatus==="cancel" || !["match","game","training"].includes(type))return [];
    const game=type!=="training",squad=matchData?.squad;
    const ids=game?(squad?.length?new Set(squad.map(x=>x.id)):null):
      roster && new Set(roster.filter(r=>Attendance.mark(r).status!=="excused").map(r=>r.pid));
    return S.players.filter(p=>(!knownOnly || p.medical) && (!ids || ids.has(p.id)) &&
      (game && ids || Attendance.eligible(p,{date,teamId})))
      .map(p=>({p,a:assess(p,date,game)}))
      .filter(x=>x.a.warn && (!knownOnly || x.a.doc || x.p.medical.cases.some(c=>latest(c.steps,date))));
  }
  function warnings(event){
    const {date,matchData}=event;
    const issues=flagged(event).sort((x,y)=>priority[y.a.status]-priority[x.a.status]);
    if(!issues.length)return "";
    const counts=["out","individual","group","review"].map(k=>{
      const n=issues.filter(x=>x.a.status===k).length;
      return n?({out:"Недоступны",individual:"Индивидуально",group:"Ограничения",review:"Уточнить"})[k]+" · "+n:"";
    }).filter(Boolean);
    return `<details class="med-warnings" data-severity="${issues[0].a.status}">
      <summary>${ic("alert","i s")}<span>Допуск на ${sd(date)}${matchData?.squad?.length?" · заявка":""}</span><b>${counts.join(" / ")}</b>${ic("chevron","i s")}</summary>
      <div>${issues.map(({p,a})=>`<div><b>${es(p.name)}</b>${badge(a)}<span>${summary(a)}</span></div>`).join("")}</div></details>`;
  }
  function bind(form,event){
    const date=form.querySelector("[name=date],#nd"),f=form.elements;
    const box=document.createElement("div");
    box.className="med-event";
    form.querySelector(".mg").after(box);
    function refresh(){
      box.innerHTML=warnings({...event,type:f.type?.value || "training",date:date.value,teamId:f.teamId?.value,
        eventStatus:f.eventStatus?.value,roster:event?.roster});
    }
    for(const control of [date,f.teamId,f.type,f.eventStatus])control?.addEventListener("change",refresh);
    refresh();
  }
  return {kinds,decisions,reasons,stages,limits,valid,chronological,latest,assess,badge,term,summary,coach,warnings,flagged,bind};
})();
