/* Отдельный журнал. В общих представлениях используются только сводки Medical. */
"use strict";
const MedicalUI=(()=>{
  const {kinds,decisions,reasons,stages,limits,assess,badge,term,chronological}=Medical;
  const filters={all:"Все игроки",due:"Напоминания",out:"Недоступны",individual:"Индивидуально",review:"Уточнить",group:"Общая группа"};
  const find=id=>S.players.find(p=>p.id===id);
  const name=p=>es(p.name || "Без имени");
  const option=(value,label,current)=>`<option value="${es(value)}" ${value===current?"selected":""}>${es(label)}</option>`;
  const options=(set,v)=>Object.entries(set).map(([k,label])=>option(k,label,v)).join("");
  const empty=text=>`<p class="med-empty">${text}</p>`;
  const period=r=>sd(r.from)+(r.to?" – "+sd(r.to):"");
  const limitText=r=>r.limits.map(k=>limits[k]).join(" · ");
  const statusOrder={out:0,individual:1,review:2,group:3};
  let day="",team="",filter="all",query="";
  const date=()=>day || td();
  function dateControl(){
    return `<div class="med-date"><label>На дату<input class="in" id="medDate" type="date" min="1001-01-01" max="9998-12-31" value="${date()}"></label>
      <button class="btn sm" data-med="today">Сегодня</button></div>`;
  }
  function roster(){
    const at=date(),q=Themes.fold(query).trim();
    const rows=S.players.filter(p=>!team || Attendance.eligible(p,{date:at,teamId:team}))
      .map(p=>({p,a:assess(p,at),number:Players.numberAt(p,team || p.numbers?.find(n=>n.from<=at && at<=n.to)?.teamId,at)}));
    const fits=({a},k)=>k==="all" || (k==="due"?a.alerts.length>0:a.status===k);
    const counts=Object.entries(filters).map(([k,label])=>[k,label,rows.filter(x=>fits(x,k)).length]);
    const tabs=counts.map(([k,label,n])=>
      `<button type="button" data-med-filter="${k}" aria-pressed="${filter===k}">${label}<b>${n}</b></button>`).join("");
    const list=rows.filter(x=>fits(x,filter) && (!q || Themes.fold(String(x.p.name || '')).includes(q) || x.number===Number(q.replace("№",""))))
      .sort((x,y)=>Number(!!y.a.alerts.length)-Number(!!x.a.alerts.length) ||
        statusOrder[x.a.status]-statusOrder[y.a.status] || String(x.p.name).localeCompare(String(y.p.name),"ru"));
    const lines=list.map(({p,a,number})=>{
      const info=a.details.filter(note=>!["Нет сведений о допуске","Срок не указан"].includes(note));
      const alerts=a.alerts.map(x=>x.text);
      return `<a class="med-row" href="#medical/${p.id}">
        <span class="med-name"><span class="jersey">${number || "–"}</span><b>${name(p)}</b></span>
        ${badge(a)}
        <span class="med-term">${a.doc?kinds[a.doc.kind]+" · "+term(a).toLowerCase():term(a)}</span>
        <span class="med-info">${alerts.length?`<span class="med-alert">${ic("bell","i s")}${alerts.join(" · ")}</span>`:""}${info.join(" · ")}</span>
        ${ic("chevron","i s")}</a>`;
    }).join("");
    return `<div class="med-tabs">${tabs}</div>
      <select class="in" id="medFilter" aria-label="Статус или напоминания">${counts.map(([k,label,n])=>option(k,label+" · "+n,filter)).join("")}</select>
      <div class="med-table">
      ${list.length?`<div class="med-row med-header"><span>Игрок</span><span>Доступность</span><span>Допуск</span><span>Сроки и ограничения</span></div>${lines}`:
        empty(S.players.length?"По этим условиям игроков нет.":'Добавьте игроков в <a href="#club">состав клуба</a>.')}</div>`;
  }
  function list(){
    if(!Season.teamName(team))team="";
    return `<section id="medical"><div class="vh"><div><h2>Медицина</h2><p class="sub">Допуски и доступность игроков</p></div>${dateControl()}</div>
      <div class="med-search"><label class="sr">${ic("search")}<input class="in" type="search" id="medSearch" aria-label="Поиск игрока" placeholder="Фамилия или номер" value="${es(query)}"></label>
      ${Season.teams().length?`<select class="in" id="medTeam" aria-label="Команда"><option value="">Все команды</option>${Season.teams().map(t=>option(t.id,t.name,team)).join("")}</select>`:""}</div>
      <div id="medRows">${roster()}</div>${privacy()}</section>`;
  }
  function privacy(){
    return '<p class="med-privacy">Для тестовых данных. Записи доступны всем, у кого есть доступ к этому браузеру или полной копии базы. Не вносите реальные медицинские сведения.</p>';
  }
  const action=(act,text,attr="",cls="btn sm")=>`<button type="button" class="${cls}" data-med="${act}" ${attr}>${text}</button>`;
  const pencil=(act,attr)=>action(act,ic("edit","i s"),attr+' aria-label="Исправить запись" title="Исправить запись"',"ib");
  function documents(p,a){
    const records=(p.medical?.documents || []).slice().sort(chronological).reverse();
    const rows=records.map(d=>`<div class="med-record">
      <div><b>${kinds[d.kind]}</b>${a.doc===d?`<small class="med-current">${a.expired?"Истёк":"На выбранную дату"}</small>`:""}
        <p>${period(d)}${d.to?"":" · Срок не указан"}</p>
        <p>${[decisions[d.decision],limitText(d)].filter(Boolean).join(" · ")}</p>
        ${d.next?`<p>Следующий осмотр · ${sd(d.next)}</p>`:""}</div>${pencil("editDoc",`data-record="${d.id}"`)}</div>`).join("");
    return `<section class="med-panel"><div class="med-title"><h3>Справки и УМО</h3>
      ${action("document",ic("plus","i s")+(records.length?"Продлить":"Добавить допуск"),"","btn sm p")}</div>
      ${rows || empty("Добавьте решение специалиста и укажите срок действия.")}</section>`;
  }
  function journal(p,at){
    const cases=p.medical?.cases || [];
    const rows=cases.slice().sort((x,y)=>chronological(y.steps[0],x.steps[0])).map(c=>{
      const steps=c.steps.slice().sort(chronological),latest=Medical.latest(steps,at);
      const attr=`data-case="${c.id}"`;
      return `<div class="med-case"><div class="med-title"><b>${reasons[c.kind]} · ${sd(steps[0].from)}</b>
        ${steps.at(-1).stage==="group"?"":action("step","Новый этап",attr)}</div>
        ${steps.reverse().map(s=>`<div class="med-record med-step ${s===latest?"active":""}">
          <div><b>${stages[s.stage]}</b>${s===latest && s.to && s.to<at?'<small class="med-alert">Срок прошёл</small>':""}
          <p>${period(s)}${!s.to && s.stage!=="group"?" · До нового решения":""}</p>
          ${s.limits.length?`<p>${limitText(s)}</p>`:""}</div>${pencil("editStep",attr+` data-record="${s.id}"`)}</div>`).join("")}</div>`;
    }).join("");
    return `<section class="med-panel"><div class="med-title"><h3>Журнал и возвращение</h3>
      ${action("case",ic("plus","i s")+"Запись")}</div>
      ${rows || empty("Здесь будут ограничения, этапы реабилитации и возврат в группу.")}</section>`;
  }
  function card(p){
    const at=date(),a=assess(p,at);
    return `<section id="medical"><div class="player-back"><a href="#medical">${ic("lf","i s")}Все игроки</a><a href="#player/${p.id}">Профиль ${ic("upRight","i s")}</a></div>
      <div class="vh"><h2>${name(p)}</h2>${dateControl()}</div>
      <div class="med-current-status">${badge(a)}<span>${Medical.summary(a) || "Без ограничений"}</span>
        ${a.alerts.length?`<div class="med-alert">${ic("bell")}${a.alerts.map(x=>x.text).join(" · ")}
        ${at===td()?action("read","Прочитано"):""}</div>`:""}</div>
      <div class="med-grid">${documents(p,a)}${journal(p,at)}</div>${privacy()}</section>`;
  }
  function view(id){
    if(!id)return list();
    const p=find(id);
    return p?card(p):'<a class="btn" href="#medical">Игрок не найден · К списку</a>';
  }
  function profile(p){
    return `<a class="med-profile" href="#medical/${p.id}" data-med="current"><b>${ic("medical")}Допуск сегодня</b>
      ${Medical.coach(p,td())}${ic("chevron","i s")}</a>`;
  }
  function chip(p){
    const a=assess(p);
    return `<button class="med-chip" data-med="current" data-pid="${p.id}" title="${es([a.label,Medical.summary(a)].filter(Boolean).join(" · "))}">
      ${badge(a)}<small>${term(a)}</small></button>`;
  }
  async function commit(p,m,form){
    if(find(p.id)!==p || form.inert)return;
    const fail=text=>{
      const box=form.querySelector("[role=alert]");
      if(box)box.textContent=text;
      else toast(text,"err");
    };
    if(!Medical.valid(m))return fail("Проверьте даты и порядок решений.");
    const players=S.players.map(x=>x===p?{...p,medical:m}:x);
    if(!await Calendar.commit({...S,players},form))return fail("Изменения не сохранены. Повторите попытку.");
    if(form.id==="medForm")mclose();
    render(1);
  }

  function edit(p,act,caseId,recordId){
    const m=cl(p.medical || {documents:[],cases:[]});
    const doc=act==="document" || act==="editDoc",c=m.cases.find(x=>x.id===caseId);
    const rows=doc?m.documents:c?.steps || [];
    const old=rows.find(x=>x.id===recordId),last=rows.slice().sort(chronological).at(-1);
    const first=!doc && (!c || c.steps[0]===old);
    const title=old?"Исправить запись":doc?(last?"Продлить допуск":"Новый допуск"):c?"Новый этап":"Запись в журнал";
    const field=(k,label,v,required=false)=>`<label>${label}<input class="in" type="date" name="${k}" value="${v || ""}" min="1001-01-01" max="9998-12-31" ${required?"required":""}></label>`;
    const select=(k,label,set,v)=>`<label>${label}<select class="in" name="${k}">${options(set,v)}</select></label>`;
    const initial=old?.from || (last && last.from>=date()?microDate(last.from,1):date());
    const stageChoices={...stages};
    if(first || old && last!==old)delete stageChoices.group;
    modal(`<form id="medForm"><h3>${title}</h3>
      <p class="ms">${name(p)}${!doc && c?" · "+reasons[c.kind]:""}</p>
      <div class="med-fields">
        ${doc?select("kind","Документ",kinds,old?.kind || last?.kind)+select("decision","Решение специалиста",decisions,old?.decision || "review"):
        (first?select("kind","Тип записи",reasons,c?.kind):"")+select("stage","Этап",stageChoices,old?.stage || (c?"individual":"out"))}
        ${field("from",doc?"Действует с":"Начало",initial,true)}
        ${field("to",doc?"По дату включительно":"Ограничение по",old?.to)}
        ${doc?field("next","Следующий осмотр",old?.next):""}
      </div>
      <p class="ms" id="medHint"></p>
      <fieldset><legend>Ограничения нагрузки</legend>${Object.entries(limits).map(([v,label])=>
        `<label><input type="checkbox" name="limit" value="${v}" ${old?.limits.includes(v)?"checked":""}>${label}</label>`).join("")}</fieldset>
      <label id="medConfirm"><input type="checkbox" name="confirmed">Переношу решение медицинского специалиста</label>
      <p role="alert"></p>
      <div class="ma">${old?action("remove","Удалить","","btn dg"):""}
      <button type="button" class="btn gh" data-a="mclose">Отмена</button>
      <button type="submit" class="btn p">Сохранить</button></div></form>`);
    const form=$("#medForm"),f=form.elements,error=form.querySelector("[role=alert]");
    const choose=()=>{
      const close=!doc && f.stage.value==="group";
      const pending=doc && f.decision.value==="review";
      const limited=doc?["individual","group"].includes(f.decision.value):!close && f.stage.value!=="out";
      f.to.disabled=close;f.to.closest("label").hidden=close;
      form.querySelector("fieldset").hidden=!limited;
      form.querySelector("fieldset").disabled=!limited;
      $("#medConfirm").hidden=pending;
      f.confirmed.required=!pending;
      $("#medHint").textContent=doc?
        "Новое заключение заменяет предыдущее с даты начала. Если срок неизвестен, оставьте окончание пустым. Допуск потребуется уточнить.":
        close?"Возврат закрывает эту запись. Для общей группы также нужен действующий допуск.":
        "Без даты окончания ограничение действует до следующего решения. После указанного срока потребуется подтверждение возврата.";
    };
    (doc?f.decision:f.stage).onchange=choose;choose();
    if(old)form.querySelector('[data-med=remove]').onclick=()=>{
      const removePair=c && rows.length===2 && rows[0]===old && rows[1].stage==="group";
      conf("Удалить запись?",removePair?"Будет удалена и связанная отметка о возврате в группу.":"Изменится история доступности игрока на соответствующие даты.","Удалить",()=>{
        rows.splice(rows.indexOf(old),1);
        if(c && (!rows.length || rows[0].stage==="group"))m.cases.splice(m.cases.indexOf(c),1);
        commit(p,m,document.querySelector("#medical"));
      });
    };
    form.onsubmit=ev=>{
      ev.preventDefault();
      const values=new FormData(form),id=old?.id || uid(),from=f.from.value,to=values.get("to") || "";
      const fail=msg=>error.textContent=msg;
      if(to && to<from)return fail("Окончание раньше начала.");
      if(rows.some(r=>r!==old && r.from===from))return fail("На эту дату уже есть запись. Исправьте её или измените дату начала.");
      if(doc && f.next.value && f.next.value<from)return fail("Следующий осмотр раньше начала действия документа.");
      if(!old && last && from<=last.from)return fail("Дата нового решения должна быть позже "+sd(last.from)+".");
      const item={id,from,to,limits:values.getAll("limit")};
      if(doc){
        Object.assign(item,{kind:f.kind.value,next:f.next.value,decision:f.decision.value});
        if(old?.read && old.to===to && old.next===item.next && old.from===from)item.read=old.read;
      }else item.stage=f.stage.value;
      const updated=rows.map(x=>x===old?item:x);
      if(!old)updated.push(item);
      if(!doc && updated.some((x,i)=>i && x.from<=updated[i-1].from))
        return fail("Этапы должны идти по порядку. Проверьте дату начала.");
      // Повторная попытка после ошибки записи не добавляет дубликат.
      const next=cl(m);
      if(doc)next.documents=updated.sort(chronological);
      else{
        const entry={id:c?.id || uid(),kind:f.kind?.value || c.kind,steps:updated};
        if(c)next.cases[m.cases.indexOf(c)]=entry;
        else next.cases.push(entry);
      }
      commit(p,next,form);
    };
  }
  document.addEventListener("input",e=>{
    if(e.target.id!=="medSearch")return;
    query=e.target.value;$("#medRows").innerHTML=roster();
  });
  document.addEventListener("change",e=>{
    const t=e.target;
    if(t.id==="medDate"){
      if(!Season.validDay(t.value) || !t.validity.valid){t.value=date();return}
      day=t.value===td()?"":t.value;
    }else if(t.id==="medTeam")team=t.value;
    else if(t.id==="medFilter")filter=t.value;
    else return;
    render(1);
  });
  document.addEventListener("click",e=>{
    if(e.target.closest('#nav [data-n="medical"]')){
      day=team=query="";filter="all";
      if(location.hash==="#medical")render();
      return;
    }
    const el=e.target.closest("[data-med],[data-med-filter]");
    if(!el)return;
    const {med,medFilter,pid,case:caseId,record}=el.dataset;
    if(medFilter){filter=medFilter;$("#medRows").innerHTML=roster();return}
    if(med==="today"){day="";render(1);return}
    if(med==="current"){day="";if(pid)location.hash="medical/"+pid;return}
    if(med==="due"){filter="due";query="";team=el.dataset.team || "";day="";return}
    const p=find(rt().id);
    if(!p || med==="remove")return;
    if(med==="read"){
      const a=assess(p),m=cl(p.medical);
      const doc=m.documents.find(d=>d.id===a.doc?.id);
      if(!doc || !a.alerts.length)return;
      doc.read ||= {};
      for(const alert of a.alerts)doc.read[alert.key]=alert.bucket;
      return commit(p,m,el);
    }
    edit(p,med,caseId,record);
  });
  return {view,chip,profile};
})();
