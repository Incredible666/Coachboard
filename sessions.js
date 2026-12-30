/* Общее сопоставление микроцикла и ТЗ для календаря, бланка и плана.
   Номер занятия сохраняется явно и не зависит от порядка по времени. */
"use strict";
const Sessions=(()=>{
  const fields={
    subject:["subject","Вид занятия"],time:["time","Время"],place:["place","Место / размер поля"],
    md:["md","День по МЦ"],nature:["regime","Режим"],magnitude:["load","Величина нагрузки"],
    volume:["duration","Объём (мин)"],pre:["pre","Работа до тренировки"],theory:["theory","Теория"],
    tasks:["prepTasks","Задачи"]
  };
  const clean=v=>v && v!=="–"?v:"";
  const kinds=Object.keys(Themes.kinds);
  const training=s=>s && !["Игра","Выходной"].includes(s.magnitude);
  const compatible=(m,age,teamId)=>(m.age===age || m.age==="Все возрасты") && (!m.teamId || m.teamId===teamId);
  function at(m,i,n=0){
    const day=m.days[i],s=n?day.second:day;
    return {m,i,n,day,s};
  }
  function matches(ctx,d){
    const {day,m,n,s}=ctx;
    if(!s || d.eventStatus==="cancel" || d.date!==day.date || !compatible(m,d.age,d.teamId) || (d.teamId || "")!==(m.teamId || ""))return false;
    const source=d.taskSource;
    if(source?.microId)return source.microId===m.id && source.date===day.date && (source.slot || 0)===n;
    return s.docId===d.id;
  }
  const linked=ctx=>S.docs.find(d=>matches(ctx,d));
  function source(d){
    if(!d)return;
    for(const m of S.micro){
      if(d.taskSource?.microId && m.id!==d.taskSource.microId)continue;
      const i=m.days.findIndex(day=>day.date===d.date);
      if(i===-1)continue;
      for(const n of [0,1]){
        const ctx=at(m,i,n);
        if(matches(ctx,d) && training(ctx.s))return ctx;
      }
    }
  }
  function available(date,age,teamId){
    const result=[];
    for(const m of S.micro){
      if(!compatible(m,age,teamId) || (teamId || "")!==(m.teamId || ""))continue;
      const i=m.days.findIndex(day=>day.date===date);
      if(i<0)continue;
      daySessions(m.days[i]).forEach((s,n)=>{
        const ctx=at(m,i,n);
        if(training(s) && !linked(ctx))result.push(ctx);
      });
    }
    return result.sort((a,b)=>Number(b.m.age===age)-Number(a.m.age===age));
  }
  function eventTitle(e){
    return [e.time,Calendar.name(e)].filter(Boolean).join(" · ");
  }
  function activities(ctx,events){
    const own=linked(ctx)?.id;
    return (events || Calendar.week(ctx.m)[ctx.i]).filter(e=>e.eventStatus!=="cancel" &&
      (e.type==="other" || (e.type==="training" && e.id!==own)));
  }
  function value(ctx,key,events){
    const s=ctx.s;
    if((key==="pre" || key==="theory") && s[key+"Ref"]){
      const e=activities(ctx,events).find(e=>Calendar.key(e)===s[key+"Ref"]);
      return e?eventTitle(e):"";
    }
    return clean(s[key]);
  }
  // Нумерованные записи старых планов и задачи с явным видом подготовки.
  function tasks(ctx){
    const map=Themes.index(S.club.themes),topics=Themes.selected(ctx.m,map);
    const prepTasks={},themeIds=[];
    for(const raw of value(ctx,"tasks").split("\n")){
      let line=raw.replace(/^\s*\d+[.)]\s*/,"").trim();
      if(!line)continue;
      const explicit=kinds.find(k=>line.startsWith(Themes.kinds[k]+" · "));
      if(explicit)line=line.slice(Themes.kinds[explicit].length+3);
      const goal=ctx.m.goals.find(g=>g.t===line);
      const found=topics.filter(t=>(!explicit || t.kind===explicit) && line.includes(Themes.caption(t,map)));
      if(explicit && !found.length){
        for(const t of map.values()){
          if(t.kind===explicit && !t.archived && line.split("; ").includes(Themes.caption(t,map)))found.push(t);
        }
      }
      const k=explicit || goal?.topicKind || found[0]?.kind || "tactical";
      for(const t of found)if(k===t.kind && !themeIds.includes(t.id))themeIds.push(t.id);
      prepTasks[k]=[prepTasks[k],line].filter(Boolean).join("\n");
    }
    return {prepTasks,themeIds,taskFormat:1};
  }
  function plan(ctx){
    const data=tasks(ctx);
    for(const [key,[field]] of Object.entries(fields)){
      if(key!=="tasks" && value(ctx,key))data[field]=value(ctx,key);
    }
    return {...data,teamId:ctx.m.teamId || "",cycleWeek:String(ctx.m.weekNo),
      amplua:clean(ctx.m.amplua),cycleGoals:ctx.m.goals.map(g=>g.t).filter(Boolean).join("\n"),
      taskSource:{microId:ctx.m.id,date:ctx.day.date,slot:ctx.n}};
  }
  function write(s,key,text){
    if(key==="pre" || key==="theory")delete s[key+"Ref"];
    s[key]=text || (["nature","magnitude"].includes(key)?"–":"");
  }
  function fromDoc(d,key){
    if(key==="tasks")return Themes.taskLines(d).map(line=>{
      const prefix=line.slice(0,line.indexOf(" · ")+3);
      return line.replace(/\n/g,"\n"+prefix);
    }).join("\n");
    if(key==="volume" && !d.duration){
      const minutes=d.cards.reduce((sum,c)=>sum+(parseInt(c.p.total,10)||0),0);
      return minutes?minutes+"′":"";
    }
    return clean(d[fields[key][0]]);
  }
  function differences(ctx,d){
    const lines=[];
    for(const [key,[field,label]] of Object.entries(fields)){
      const a=value(ctx,key) || (key==="subject"?"Поле":""),b=fromDoc(d,key);
      if(key==="tasks"){
        const {prepTasks}=tasks(ctx);
        if(kinds.every(k=>(prepTasks[k]||"").trim()===(d.prepTasks[k]||"").trim()))continue;
      }
      if(a!==b)lines.push({key,field,label,a,b});
    }
    for(const [field,label,a] of [["amplua","Работа по амплуа",clean(ctx.m.amplua)],["cycleWeek","Неделя",String(ctx.m.weekNo)],
        ["cycleGoals","Цели микроцикла",ctx.m.goals.map(g=>g.t).filter(Boolean).join("\n")]]){
      const b=d[field] || "";
      if(a!==b)lines.push({field,label,a,b});
    }
    return lines;
  }
  function compare(d){
    const ctx=source(d);
    if(!ctx)return toast("Проверьте дату и привязку занятия","info");
    const rows=differences(ctx,d);
    if(!rows.length)return toast("Поля совпадают","info");
    modal(`<form id="compareSession"><h3>Сверить ТЗ ${ctx.n+1} · ${sd(d.date)}</h3>
      <p class="ms">Проверьте различия. Общие поля недели меняются в микроцикле. По умолчанию обе версии сохраняются.</p>
      ${rows.map(({label,key,a,b},i)=>`<section class="pair"><b>${label}</b>
        <div><small>Микроцикл</small>${es(a)||"—"}</div><div><small>ТЗ ${ctx.n+1}</small>${es(b)||"—"}</div>
        <select class="in" aria-label="${label}" name="row${i}"><option value="">Не менять</option>
          <option value="doc">Из микроцикла в ТЗ</option>${key?'<option value="plan">Из ТЗ в микроцикл</option>':""}</select>
      </section>`).join("")}
      <div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button>
      <button class="btn p">Применить выбранное</button></div></form>`,true);
    $("#compareSession").onsubmit=async ev=>{
      ev.preventDefault();
      const f=ev.target,data=new FormData(f),m=cl(ctx.m),copy=cl(d),slot=at(m,ctx.i,ctx.n).s;
      if(f.inert || !S.micro.includes(ctx.m) || !S.docs.includes(d))return;
      if(![...data.values()].some(Boolean)){mclose();return}
      rows.forEach(({key,field,a,b},i)=>{
        if(data.get("row"+i)==="doc"){
          if(key==="tasks")Object.assign(copy,tasks(ctx));
          else copy[field]=a;
        }
        if(key && data.get("row"+i)==="plan")write(slot,key,b);
      });
      const now=Date.now();
      m.upd=copy.upd=now;
      const next={...S,micro:S.micro.map(x=>x===ctx.m?m:x),docs:S.docs.map(x=>x===d?copy:x),updAll:now};
      if(await Calendar.commit(next,f)){mclose();render(1)}
    };
  }
  const diffText=(ctx,d)=>{
    const count=differences(ctx,d).length;
    return count?"Сверить · "+count+" "+pl(count,"отличие","отличия","отличий"):"Поля совпадают";
  };
  function button(ctx,d){
    return `<button class="${rt().p==="doc"?"btn sm":"mc-mini"}" data-a="compareSession" data-id="${d.id}">${diffText(ctx,d)}</button>`;
  }
  function refresh(){
    for(const el of $$('[data-a="compareSession"]')){
      const d=S.docs.find(x=>x.id===el.dataset.id),ctx=source(d);
      el.hidden=!ctx;
      if(ctx)el.textContent=diffText(ctx,d);
    }
  }
  function banner(d){
    const ctx=source(d);
    return (ctx?`<div class="plan-link"><a href="#miedit/${ctx.m.id}">Микроцикл №${es(ctx.m.weekNo)} · ТЗ ${ctx.n+1}</a>
      ${button(ctx,d)}</div>`:"")+Meso.hint(d.date,d.age,d.teamId,ctx?.m,false,d);
  }

  // Две точки входа с выбором даты. Меняем только ранее предложенные
  // значения. Введённые вручную время, место и задачи остаются в форме.
  function bind(root,calendar=false){
    const get=sel=>root.querySelector(sel);
    const date=get(calendar?"[name=date]":"#nd"),age=get(calendar?"[name=age]":"#na");
    const type=get("[name=type]"),team=get("[name=teamId]"),box=get(".day-plan");
    const controls=calendar?{time:get("[name=time]"),place:get("[name=place]"),subject:get("[name=subject]")}:
      {time:get("#nt"),place:get("#np"),subject:get("#ns"),md:get("#nm"),load:get("#nl")};
    const defaults=Object.fromEntries(Object.entries(controls).map(([k,input])=>[k,input.value]));
    defaults.subject=Calendar.subjects.training[0];
    let previous={},ctx=null,manual=false;
    function update(choice,changed){
      const active=!type || type.value==="training";
      const choices=active?available(date.value,age.value,team?.value):[];
      // Отдельное теоретическое занятие не занимает место полевого ТЗ.
      const subject=controls.subject.value,time=controls.time.value;
      const sameKind=choices.find(c=>(c.s.subject || "Поле")===subject);
      const sameTime=time && choices.find(c=>c.s.time===time);
      if(choice!==undefined)ctx=choices[choice];
      else if(changed==="subject" || subject!==(previous.subject || defaults.subject)){
        ctx=sameKind || (["Теория","Физподготовка"].includes(subject)?null:choices[0]);
      }else if(changed==="time" || time!==(previous.time || defaults.time))ctx=sameTime || choices[0];
      else ctx=choices[0];
      const data=ctx?plan(ctx):{};
      for(const [key,input] of Object.entries(controls)){
        if(key==="subject" && !active)continue;
        if(input.value!==(previous[key] || defaults[key]) && !(key==="subject" && choice>=0))continue;
        const v=data[key] || defaults[key];
        if(input.tagName==="SELECT" && ![...input.options].some(o=>o.value===v))input.add(new Option(v,v));
        input.value=v;
      }
      if(!calendar){
        const draft=U.draft;
        for(const k of kinds){
          if((draft.prepTasks[k] || "")===(previous.prepTasks?.[k] || ""))draft.prepTasks[k]=data.prepTasks?.[k] || "";
        }
        draft.themeIds=[...new Set([...draft.themeIds.filter(id=>!previous.themeIds?.includes(id)),...data.themeIds || []])];
        $("#draftThemes").innerHTML=TopicUI.panel("draft",draft);
      }
      previous=data;
      const chooser=choices.length?`<label>План занятия<select class="in" id="sessionPlan">
        ${choices.map((c,i)=>`<option value="${i}" ${ctx===c?"selected":""}>${es(c.m.name)} · №${es(c.m.weekNo)} · ТЗ ${c.n+1} · ${es(c.s.subject || "Поле")} ${es(c.s.time)}</option>`).join("")}
        <option value="-1" ${!ctx?"selected":""}>Без привязки</option></select></label>`:"";
      const info=ctx?[data.regime,data.duration,data.pre && "До тренировки · "+data.pre,data.theory && "Теория · "+data.theory,
        calendar && value(ctx,"tasks")].filter(Boolean).join(" · "):"";
      const transfer=changed && get("[data-use-exercises]")?.checked;
      box.innerHTML=chooser+(info?`<small>${es(info)}</small>`:"")+(active?Meso.hint(date.value,age.value,team?.value,ctx?.m,true):"");
      if(transfer!==undefined && get("[data-use-exercises]"))get("[data-use-exercises]").checked=transfer;
      if(get("#sessionPlan"))get("#sessionPlan").onchange=ev=>{
        manual=true;update(+ev.target.value);
      };
    }
    for(const input of [date,age,type,team])input?.addEventListener("change",()=>{
      manual=false;update();
    });
    controls.subject.addEventListener("change",()=>{
      if(!manual && (!type || type.value==="training"))update(undefined,"subject");
    });
    controls.time.addEventListener("change",()=>{
      if(!manual && controls.time.value && (!type || type.value==="training") &&
         available(date.value,age.value,team?.value).some(c=>c.s.time===controls.time.value))update(undefined,"time");
    });
    update();
    return d=>{
      if(ctx){
        const custom=Object.fromEntries(Object.keys(controls).map(k=>[k,controls[k].value]));
        Object.assign(d,plan(ctx),custom);
        if(team)d.teamId=team.value;
        for(const r of d.roster)r.was=false;
      }
      Meso.fillCards(d,ctx?.m,root);
      return d;
    };
  }
  return {at,training,compatible,matches,linked,source,activities,eventTitle,value,write,fromDoc,plan,tasks,compare,button,refresh,banner,bind};
})();
