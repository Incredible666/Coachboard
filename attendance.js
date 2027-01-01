/* Посещаемость. Старые бланки читаем без перезаписи, новые отметки храним в строке занятия. */
"use strict";
const Attendance=(()=>{
  const states={unset:"Не отмечено",full:"Полностью",partial:"Частично",absent:"Отсутствовал",excused:"Не привлекался"};
  const modes={group:"Общая группа",individual:"Индивидуально",rehab:"Реабилитация"};
  const reasons={none:"Причина не указана",injury:"Травма",illness:"Болезнь",valid:"Уважительная",invalid:"Неуважительная"};
  const participated=s=>s==="full" || s==="partial";
  const minutes=n=>Number.isInteger(n) && n>0 && n<=1440;
  const percent=(n,d)=>d?(100*n/d).toLocaleString("ru-RU",{maximumFractionDigits:1})+"%":"Нет данных";
  const range=(from,to)=>sd(from)+" – "+sd(to);
  const option=(value,label,current)=>`<option value="${es(value)}" ${value===current?"selected":""}>${es(label)}</option>`;
  const options=(set,current)=>Object.entries(set).map(([v,label])=>option(v,label,current)).join("");
  function valid(a){
    if(a===undefined)return true;
    if(!isRecord(a) || typeof a.status!=="string" || !Object.hasOwn(states,a.status) ||
        (a.plan!==undefined && !minutes(a.plan)))return false;
    const present=participated(a.status);
    return (present?a.mode===undefined || typeof a.mode==="string" && Object.hasOwn(modes,a.mode):a.mode===undefined) &&
      (a.status==="absent"?typeof a.reason==="string" && Object.hasOwn(reasons,a.reason):a.reason===undefined) &&
      (a.status==="partial"?minutes(a.actual):a.actual===undefined);
  }
  function mark(r){
    if(r.attendance)return r.attendance;
    if(r.was && (r.not || r.inj || r.ill || r.grp && r.reh) ||
        r.not && (r.grp || r.reh || r.inj && r.ill) ||
        !r.was && !r.not && (r.grp || r.reh || r.inj || r.ill))return {status:"conflict"};
    if(r.was)return {status:"full",mode:r.reh?"rehab":r.grp?"group":undefined};
    if(r.not)return {status:"absent",reason:r.inj?"injury":r.ill?"illness":"none"};
    return {status:"unset"};
  }
  function write(r,a){
    // Совместимые флаги остаются доступны прежним версиям приложения.
    r.was=participated(a.status);r.not=a.status==="absent";
    r.grp=a.mode==="group";r.reh=a.mode==="rehab";
    r.inj=a.reason==="injury";r.ill=a.reason==="illness";
    r.attendance=a;
  }
  function reset(r){
    write(r,{status:"unset"});
    delete r.attendance;
    r.ivn=r.subj="";
  }
  function duration(d){
    const value=String(d.duration ?? "").trim();
    if(value){
      const n=Number(value.match(/^(\d+)\s*(?:['’′]|мин\.?|минут[ыа]?)?$/i)?.[1]);
      return minutes(n)?n:undefined;
    }
    const match=String(d.time).match(/^\s*(\d{1,2}):([0-5]\d)\s*[–—-]\s*(\d{1,2}):([0-5]\d)\s*$/);
    if(!match || +match[1]>23 || +match[3]>23)return;
    const n=(match[3]-match[1])*60+(match[4]-match[2]);
    return minutes(n)?n:undefined;
  }
  function entry(d,r){
    const a=mark(r),plan=a.plan || duration(d),s=a.status;
    const actual=s==="full"?plan:s==="partial"?a.actual:s==="absent"?0:undefined;
    return {d,r,a,plan,actual};
  }
  const done=(d,today)=>d.eventStatus==="done" && Season.validDay(d.date) && d.date<=today;
  const eligible=(p,d)=>!p?.stays?.length || p.stays.some(t=>
    (!t.teamId || !d.teamId || t.teamId===d.teamId) && (!t.from || t.from<=d.date) && (!t.to || t.to>=d.date));
  function entries(d,players){
    return d.roster.filter(r=>eligible(players.get(r.pid),d)).map(r=>entry(d,r));
  }
  function totals(items){
    let visits=0,missed=0,unset=0,conflict=0,plan=0,actual=0,incomplete=0;
    const why={};
    for(const row of items){
      const {status,reason}=row.a;
      if(status==="excused")continue;
      if(status==="conflict"){conflict++;continue}
      if(status==="unset"){unset++;continue}
      if(status==="absent"){
        missed++;why[reason]=(why[reason] || 0)+1;
      }else visits++;
      if(!row.plan){incomplete++;continue}
      plan+=row.plan;actual+=row.actual;
    }
    const total=visits+missed,pending=unset+conflict;
    return {visits,missed,why,unset,conflict,total,pending,plan,actual,incomplete,
      rate:percent(visits,total),volume:percent(actual,plan)};
  }
  function last(docs){
    const today=td(),players=new Map(S.players.map(p=>[p.id,p]));
    const recent=docs.filter(d=>done(d,today)).slice(-5).filter(d=>d.roster.length);
    return {recent,...totals(recent.flatMap(d=>entries(d,players)))};
  }
  let period="month",anchor="",seasonId="";
  function selectSeason(id){
    seasonId=id;period=id?"season":"month";
    const a=S.annual.find(x=>x.id===id);
    anchor=a && !Season.includes(a,td())?Season.start(a):td();
  }
  function bounds(unit,date,season){
    if(unit==="season")return {from:Season.start(season),to:Season.end(season)};
    if(unit==="week"){
      const from=microDate(date,-WD.indexOf(microWeekday(date)));
      return {from,to:microDate(from,6)};
    }
    if(unit==="year")return {from:date.slice(0,4)+"-01-01",to:date.slice(0,4)+"-12-31"};
    const from=date.slice(0,7)+"-01";
    return {from,to:microDate(microDate(from,31).slice(0,7)+"-01",-1)};
  }
  function scope(filter){
    const selected=S.annual.find(a=>a.id===filter);
    const season=selected || S.annual.find(a=>a.id===seasonId) || S.annual.find(a=>Season.includes(a,td())) || S.annual[0];
    if(period==="season" && !season)period="month";
    const {from,to}=bounds(period,anchor || td(),season);
    const plan=period==="season"?season:selected;
    const today=td(),byPlayer=new Map(),players=new Map(S.players.map(p=>[p.id,p]));
    for(const d of S.docs){
      if(!done(d,today) || d.date<from || d.date>to || plan && !(Season.includes(plan,d.date) && Season.belongs(plan,d)))continue;
      for(const row of entries(d,players)){
        if(row.a.status==="excused")continue;
        if(!byPlayer.has(row.r.pid))byPlayer.set(row.r.pid,[]);
        byPlayer.get(row.r.pid).push(row);
      }
    }
    return {from,to,season,selected,byPlayer};
  }
  function filters(ctx){
    const units={week:"Неделя",month:"Месяц",year:"Календарный год"};
    if(ctx.season)units.season="Сезон";
    const selector=period==="season"?ctx.selected?"":
      `<select id="attSeason" class="in" aria-label="Сезон посещаемости">
        ${S.annual.map(a=>option(a.id,Season.caption(a),ctx.season.id)).join("")}</select>`:
      `<input class="in" type="date" id="attDate" aria-label="Дата внутри периода" value="${anchor || td()}">`;
    return `<div class="att-filter"><b>Посещаемость</b>
      <select class="in" id="attPeriod" aria-label="Период посещаемости">${options(units,period)}</select>${selector}
      ${period==="season" && !ctx.selected?"":`<small>${range(ctx.from,ctx.to)}${ctx.selected?" · "+es(Season.teamName(ctx.selected.teamId)):""}</small>`}</div>`;
  }
  function chip(p,ctx){
    const t=totals(ctx.byPlayer.get(p.id) || []);
    return `<button type="button" class="att-chip" data-att-player="${p.id}" title="Посещаемость · ${es(p.name)}">
      <b>${t.rate}</b>${ic("chevron","i s")}<small>${t.plan?t.actual+" / "+t.plan+" мин":t.incomplete?"Нет плана":""}${t.incomplete && t.plan?" *":""}</small>
      ${t.pending?`<em>Уточнить · ${t.pending}</em>`:""}</button>`;
  }
  const label=a=>a.status==="conflict"?"Проверить отметки":states[a.status];
  const detail=a=>modes[a.mode] || reasons[a.reason] || "";
  function summary(p,ctx){
    const rows=ctx.byPlayer.get(p.id) || [],t=totals(rows);
    const causes=Object.entries(t.why).map(([reason,n])=>reasons[reason]+" · "+n);
    return `<div class="att-metrics">
      <div>Посещаемость<strong>${t.rate}</strong>${t.visits} из ${t.total} занятий</div>
      <div>Объём<strong>${t.volume}</strong>${t.plan?t.actual+" из "+t.plan+" мин":"Минуты не указаны"}</div>
      <div>Пропуски<strong>${t.missed}</strong>${causes.join("<br>")}</div></div>
      ${t.pending?`<p class="att-note">Предварительно. Не отмечено · ${t.unset}. Проверить отметки · ${t.conflict}.</p>`:""}
      ${t.incomplete?`<p class="att-note">Объём рассчитан по известным парам минут. Без плана · ${t.incomplete}.</p>`:""}
      ${rows.length?`<details class="att-log"><summary>Занятия за период · ${rows.length}</summary>${rows.sort((a,b)=>b.d.date.localeCompare(a.d.date)).map(({d,r,a,plan,actual})=>
        `<button type="button" data-att-doc="${d.id}" data-pid="${r.pid}"><span>${sd(d.date)} · ${es(d.eventTitle || d.subject || d.age)}</span>
        <span>${[label(a),detail(a)].filter(Boolean).join(" · ")}</span><b>${actual ?? "—"} / ${plan ?? "—"} мин ${ic("chevron","i s")}</b></button>`).join("")}</details>`:
       '<p class="player-empty">За этот период нет проведённых занятий с игроком.</p>'}`;
  }
  function profile(p,filter){
    const ctx=scope(filter);
    return `<section class="att-profile">${filters(ctx)}${summary(p,ctx)}</section>`;
  }
  function breakdown(p,filter){
    const ctx=scope(filter),plan=period==="season"?ctx.season:ctx.selected;
    modal(`<h3>${es(p.name)}</h3><p class="ms">${range(ctx.from,ctx.to)} ${plan?" · "+es(Season.teamName(plan.teamId) || plan.age):""}</p>
      ${summary(p,ctx)}`,true);
  }
  document.addEventListener("change",e=>{
    const t=e.target;
    if(t.id==="attPeriod")period=t.value;
    else if(t.id==="attDate" && Season.validDay(t.value))anchor=t.value;
    else if(t.id==="attSeason")seasonId=t.value;
    else return;
    render(1);
  });

  function timeText(d,r){
    const {a,plan,actual}=entry(d,r);
    return a.status==="excused"?"—":(actual ?? "—")+" / "+(plan ?? "—");
  }
  function sheet(d,r,print){
    const a=mark(r);
    const status=a.status==="unset"?"—":a.status==="conflict"?"Проверить":label(a);
    const text=print?status:`<button type="button" class="att-sheet" data-att-doc="${d.id}" data-pid="${es(r.pid)}">${status}</button>`;
    const mode=a.reason==="none"?"":detail(a);
    return `<td colspan="2">${text}</td><td colspan="2">${mode}</td><td colspan="2" class="att-time">${timeText(d,r)}</td>`;
  }
  function refreshMinutes(d){
    const rows=new Map(d.roster.map(r=>[r.pid,r]));
    for(const button of $$(".att-sheet")){
      const r=rows.get(button.dataset.pid);
      if(!r)continue;
      button.closest("tr").querySelector(".att-time").textContent=timeText(d,r);
    }
  }
  function editor(d,pid){
    const source=S,players=new Map(S.players.map(p=>[p.id,p]));
    const base=duration(d),roster=cl(d.roster),rows=roster.map((r,i)=>{
      const p=players.get(r.pid);
      return {i,r,name:p?.name || r.name,number:p && Players.numberAt(p,d.teamId,d.date),enabled:eligible(p,d)};
    });
    function line({i,r,name,number,enabled}){
      const a=mark(r),s=a.status,present=participated(s),absent=s==="absent";
      const warn=s==="conflict",title=es(name || "Без имени");
      const extra=absent?reasons:modes;
      const hint=warn?[r.was && "Был",r.not && "Не был",r.grp && "Группа",r.reh && "Реабилитация",r.inj && "Травма",r.ill && "Болезнь"].filter(Boolean).join(" · "):"";
      const fact=s==="full"?a.plan || base:absent?0:a.actual;
      return `<div class="att-row" data-index="${i}" data-state="${s}">
        <div class="att-name">${number?`<span class="jersey">${number}</span>`:""}<b>${title}</b></div>
        ${!enabled?'<span class="att-out">Вне периода в команде</span>':`
        ${warn?`<small class="att-warning">${hint}</small>`:""}
        <select class="in" data-field="status" aria-label="Участие · ${title}">
          ${warn?'<option value="conflict" selected>Проверить</option>':""}${options(states,s)}</select>
        <select class="in" data-field="detail" aria-label="${absent?"Причина":"Режим"} · ${title}" ${!absent && !present?"disabled":""}>
          ${absent || a.mode?"":'<option value="">—</option>'}${present || absent?options(extra,absent?a.reason:a.mode):""}</select>
        <label>План<input class="in" type="number" inputmode="numeric" min="1" max="1440" data-field="plan" aria-label="План, мин · ${title}"
          value="${a.plan ?? ""}" placeholder="${base ?? "—"}" ${s==="excused" || warn?"disabled":""}></label>
        <label>Факт<input class="in" type="number" inputmode="numeric" min="1" max="1440" data-field="actual" aria-label="Факт, мин · ${title}"
          value="${fact ?? ""}" placeholder="—" ${s==="partial"?"required":"disabled"}></label>`}
      </div>`;
    }
    const future=d.date>td();
    modal(`<form id="attForm">
      <div class="att-head"><h3>Посещаемость</h3>
        <p>${es([sd(d.date),Season.teamName(d.teamId),d.age,d.eventTitle || d.subject,base && base+" мин"].filter(Boolean).join(" · "))}</p>
        <div class="att-tools"><select class="in" name="eventStatus" aria-label="Статус занятия">${options(Calendar.statuses,d.eventStatus || "unknown")}</select>
          <button type="button" class="btn sm" id="attBulk">${ic("users","i s")}Остальные были</button></div>
        <p id="attHint"></p></div>
      <div class="att-table"><div class="att-columns"><span>Игрок</span><span>Участие</span><span>Режим / причина</span><span>План, мин</span><span>Факт, мин</span></div>
        ${rows.map(line).join("") || '<p class="player-empty">Добавьте игроков в состав на бланке занятия.</p>'}</div>
      <div class="att-actions"><div role="alert"></div><span id="attCount"></span>
        <button type="button" class="btn gh" data-a="mclose">Отмена</button>
        <button type="submit" class="btn p">Сохранить</button></div></form>`,true);
    const form=$("#attForm"),status=form.elements.eventStatus,error=form.querySelector("[role=alert]");
    const rowNode=i=>form.querySelector(`[data-index="${i}"]`);
    if(future && status.value!=="done")status.querySelector('[value=done]').disabled=true;
    function update(){
      const marks=rows.filter(x=>x.enabled).map(x=>mark(x.r).status);
      const empty=marks.filter(s=>s==="unset").length,conflicts=marks.filter(s=>s==="conflict").length;
      $("#attCount").textContent="Были · "+marks.filter(participated).length+"  /  Пропуски · "+marks.filter(s=>s==="absent").length+
        (empty?"  /  Не отмечено · "+empty:"")+(conflicts?"  /  Проверить · "+conflicts:"");
      $("#attBulk").disabled=!empty;
      $("#attHint").textContent=future?"Будущее занятие в статистику пока не входит.":status.value!=="done"?
        "Для учёта в статистике выберите «Проведено».":"Полностью — все минуты по плану. Для другого времени выберите «Частично».";
    }
    function refresh(x,a){
      write(x.r,a);
      rowNode(x.i).outerHTML=line(x);
    }
    $("#attBulk").onclick=()=>{
      for(const x of rows){
        const a=mark(x.r);
        if(x.enabled && a.status==="unset")refresh(x,{...a,status:"full",mode:"group"});
      }
      update();
    };
    form.onchange=e=>{
      const t=e.target,field=t.dataset.field;
      if(field==="status" || field==="detail"){
        const x=rows[t.closest(".att-row").dataset.index],a=mark(x.r);
        if(field==="status"){
          const next={status:t.value};
          if(a.plan)next.plan=a.plan;
          if(participated(t.value))next.mode=a.mode || "group";
          if(t.value==="absent")next.reason="none";
          refresh(x,next);
        }else if(a.status==="absent")write(x.r,{...a,reason:t.value});
        else if(t.value)refresh(x,{...a,mode:t.value});
      }
      update();
    };
    form.oninput=e=>{
      const t=e.target,field=t.dataset.field;
      error.textContent="";
      if(field!=="plan" && field!=="actual")return;
      const node=t.closest(".att-row"),x=rows[node.dataset.index],a={...mark(x.r)};
      if(t.value)a[field]=t.valueAsNumber;
      else delete a[field];
      write(x.r,a);
      if(a.status==="full")node.querySelector('[data-field=actual]').value=a.plan || base || "";
    };
    form.onsubmit=async e=>{
      e.preventDefault();
      if(form.inert || source!==S || !S.docs.includes(d))return;
      for(const {i,r,name} of rows){
        if(!valid(r.attendance)){error.textContent="Проверьте отметку и минуты · "+name;return}
        const a=mark(r);
        if(rows[i].enabled && a.status==="partial" && a.actual>=(a.plan || base)){
          error.textContent=name+" · При частичном участии факт должен быть меньше плана.";
          rowNode(i).querySelector('[data-field=actual]').focus();
          return;
        }
      }
      const upd=Date.now(),next={...d,roster,eventStatus:status.value,upd};
      const docs=S.docs.map(item=>item===d?next:item);
      form.inert=true;
      const ok=await persistDraft({...S,docs,updAll:upd});
      form.inert=false;
      if(!ok){error.textContent="Не удалось сохранить. Повторите попытку.";return}
      if(source!==S)return;
      S.docs=docs;S.updAll=upd;
      if(typeof CB_CLOUD!=="undefined")CB_CLOUD.queue();
      mclose();render(1);toast("Посещаемость сохранена");
    };
    update();
    const target=pid && rows.find(x=>x.r.pid===pid);
    if(target){
      const node=rowNode(target.i);
      node.classList.add("att-target");
      node.scrollIntoView({block:"center"});
    }
  }
  document.addEventListener("click",e=>{
    const button=e.target.closest("[data-att-doc]");
    if(!button)return;
    const d=S.docs.find(x=>x.id===button.dataset.attDoc);
    if(d)editor(d,button.dataset.pid);
  });
  return {valid,eligible,mark,reset,duration,scope,filters,selectSeason,chip,profile,breakdown,last,sheet,refreshMinutes,bounds};
})();
