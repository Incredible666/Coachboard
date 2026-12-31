/* Связи по расписанию вычисляются заново. Поля тренера меняются только по его команде. */
"use strict";
const Cycles=(()=>{
  const distinct=values=>[...new Set(values.filter(s=>s && s!=="–"))];
  const tabs=new Map();
  function active(m,i){
    return m.days[i].second && tabs.get(m.id+"-"+i)===1?1:0;
  }
  function select(m,i,n){
    tabs.set(m.id+"-"+i,n);
    render(1);
  }
  function toggle(m,i,remove){
    const day=m.days[i];
    if(remove){
      conf("Убрать ТЗ 2 из плана?","Поля второго занятия будут убраны из этой колонки. Конспект и события останутся в календаре.","Убрать",()=>{
        delete day.second;
        const d=S.docs.find(x=>x.taskSource?.microId===m.id && x.taskSource.date===day.date && x.taskSource.slot===1);
        if(d)delete d.taskSource;
        m.upd=Date.now();save();select(m,i,0);
      });
    }else{
      if(!day.second)day.second={...blankDay(),md:day.md};
      m.upd=Date.now();save();select(m,i,1);
    }
  }
  function documents(m){
    const map=new Map(S.docs.map(d=>[d.id,d]));
    return Calendar.week(m).map(day=>day.filter(e=>e.type==="training" && e.eventStatus!=="cancel").map(e=>map.get(e.id)));
  }
  function redatePlan(m,from){
    if(m.from!==from){m.days.forEach(unlinkDay);delete m.taskSource}
    m.from=from;
    redate(m);
    if(!inPeriod(m.from))U.year=U.month=null;
    m.upd=Date.now();
    save();render(1);
  }
  function fill(m){
    const groups=documents(m);
    if(!groups.some(d=>d.length))return toast("В эти даты нет занятий выбранного возраста","info");
    const labels={subject:"Вид",time:"Время",place:"Место",pre:"До тренировки",theory:"Теория",md:"MD",tasks:"Задачи",volume:"Объём",magnitude:"Нагрузка",nature:"Режим"};
    const changes=[],rows=[];
    groups.forEach((docs,i)=>{
      const day=m.days[i],used=new Set();
      const paired=[0,1].map(n=>Sessions.linked(Sessions.at(m,i,n)));
      for(const d of paired)if(d)used.add(d);
      for(const n of [0,1]){
        const ctx=Sessions.at(m,i,n);
        const pool=docs.filter(d=>!used.has(d.id) && !d.taskSource?.microId &&
          (!["Теория","Физподготовка"].includes(d.subject) || ctx.s?.subject===d.subject));
        const doc=paired[n] || pool.find(d=>d.time && d.time===ctx.s?.time) || pool[0];
        if(!doc || (ctx.s && !Sessions.training(ctx.s)))continue;
        used.add(doc.id);
        const lines=Object.entries(labels).map(([field,label])=>{
          const value=Sessions.fromDoc(doc,field),old=ctx.s?Sessions.value(ctx,field):"";
          if(!value || old===value)return "";
          changes.push({i,n,field,value,id:doc.id});
          return `<label class="cycle-option"><input type="checkbox" name="field" value="${changes.length-1}" ${old?"":"checked"}>
            <span><b>${label}</b> ${old?es(old)+" → ":""}${es(value)}</span></label>`;
        }).join("");
        if(lines)rows.push(`<h4>${sd(day.date)} · ТЗ ${n+1} · ${es(doc.time)}</h4>${lines}`);
      }
    });
    if(!changes.length)return toast("Нет различий для переноса","info");
    modal(`<form id="fillCycle"><h3>Заполнить из конспектов</h3>
      <p class="ms">Проверьте каждое занятие отдельно. Заполненные поля заменятся только по вашей отметке.</p>
      ${rows.join("")}<div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button><button class="btn p">Применить выбранное</button></div></form>`);
    $("#fillCycle").onsubmit=async ev=>{
      ev.preventDefault();
      const next=cl(m);
      for(const index of new FormData(ev.target).getAll("field")){
        const {i,n,field,value,id}=changes[index],day=next.days[i];
        if(n && !day.second)day.second=blankDay();
        const slot=n?day.second:day;
        Sessions.write(slot,field,value);
        if(!slot.docId)slot.docId=id;
      }
      next.upd=Date.now();
      if(await Calendar.commit({...S,micro:S.micro.map(x=>x===m?next:x)},ev.target)){mclose();render(1)}
    };
  }
  function transfer(block,index){
    const w=block.weeks[index],m=S.micro.find(x=>x.id===w.microId);
    if(!m)return toast("Сначала выберите микроцикл","info");
    const topics={themeIds:distinct([...block.themeIds,...w.themeIds || []])};
    const blockGoals=Season.goalsFor(block,m);
    const goals=distinct([w.focus,blockGoals]).filter(t=>!m.goals.some(g=>g.t===t));
    const suggested=m.goals.map(g=>g.t || goals.shift() || "");
    if(goals.length)suggested[0]=[suggested[0],...goals].join(" · ");
    modal(`<form id="toMicro"><h3>Задачи микроцикла</h3><p class="ms">${es(m.name)} · ${sd(m.from)} – ${sd(m.to)} · ${es(m.age)}</p>
      <p>Тема недели · ${es(Meso.weekValue(w,"focus") || "—")}</p><p>Цели блока · ${es(blockGoals || "—")}</p>
      ${suggested.map((s,i)=>`<label class="f">Цель ${i+1}<textarea class="in" name="goal" rows="2">${es(s)}</textarea></label>`).join("")}
      ${topics.themeIds.length?`<label><input name="topics" type="checkbox" checked> Добавить темы блока</label>${TopicUI.summary(topics)}`:""}
      <div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button><button class="btn p">Применить и открыть</button></div></form>`);
    $("#toMicro").onsubmit=ev=>{
      ev.preventDefault();
      const data=new FormData(ev.target);
      data.getAll("goal").forEach((value,i)=>m.goals[i].t=value);
      if(data.has("topics")){
        m.themeIds=distinct([...m.themeIds,...topics.themeIds]);
        m.goals=Themes.microGoals(m,m.themeIds);
        m.goalsFromTopics=true;
      }
      m.taskSource={mesoId:block.id,week:index};
      m.upd=Date.now();save();mclose();location.hash="#miedit/"+m.id;
    };
  }
  function chooseGoals(m,i){
    const n=active(m,i),day=Sessions.at(m,i,n).s,kinds=Object.entries(Themes.kinds);
    const goals=distinct(m.goals.map(g=>g.t?.trim()));
    if(!goals.length)return toast("Сначала впишите цели в шапке микроцикла","info");
    modal(`<form id="dayGoals"><h3>ТЗ ${n+1} · ${sd(m.days[i].date)}</h3>
      <p class="ms">Выберите цели и вид подготовки. Задачи дня можно уточнить до переноса в конспект.</p>
      ${goals.map(goal=>`<label class="goal-choice">${es(goal)}
        <select class="in" name="kind"><option value="">Не добавлять</option>
          ${kinds.map(([key,title])=>`<option value="${key}">${title}</option>`).join("")}</select></label>`).join("")}
      <label class="f">Задачи занятия<textarea class="in" rows="3" name="tasks">${es(day.tasks==="–"?"":day.tasks)}</textarea></label>
      <div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button><button class="btn p">Сохранить задачи</button></div></form>`);
    $("#dayGoals").onsubmit=ev=>{
      ev.preventDefault();
      const data=new FormData(ev.target);
      const lines=data.get("tasks").split("\n").map(line=>line.trim());
      data.getAll("kind").forEach((key,j)=>{
        if(key)lines.push(Themes.kinds[key]+" · "+goals[j]);
      });
      day.tasks=distinct(lines).join("\n");
      m.upd=Date.now();save();mclose();render(1);
    };
  }
  function dayTasks(m,i,id){
    let n=active(m,i),ctx=Sessions.at(m,i,n);
    const current=id && documents(m)[i].find(d=>d.id===id);
    if(id && !current)return;
    if(current){
      const linked=Sessions.source(current);
      if(linked?.m===m){ctx=linked;n=ctx.n}
      else if(linked || Sessions.linked(ctx))return;
    }else if(Sessions.linked(ctx)){
      n=1-n;ctx=Sessions.at(m,i,n);
      if(Sessions.linked(ctx))return;
    }
    const add=!ctx.s;
    if(add)ctx.s={...blankDay(),md:ctx.day.md};
    if(!Sessions.training(ctx.s))return;
    const plan=Sessions.plan(ctx);
    const d=current?cl(current):Object.assign(mkDoc(ctx.day.date,m.age,"","",[]),plan);
    if(!current)for(const r of d.roster)r.was=false;
    const ids=distinct([...d.themeIds,...plan.themeIds]);
    const tasks={...d.prepTasks};
    for(const [k,text] of Object.entries(plan.prepTasks)){
      if(!(tasks[k] || "").includes(text))tasks[k]=[tasks[k],text].filter(Boolean).join(" — ");
    }
    const fields=[["subject","Вид занятия"],["time","Время"],["place","Место / размер поля"],["md","День по МЦ"],
      ["regime","Режим"],["load","Величина нагрузки"],["duration","Объём (мин)"],["pre","Работа до тренировки"],["theory","Теория"]];
    modal(`<form id="toSession"><h3>${current?"Передать задачи":"Новое занятие"} · ТЗ ${n+1}</h3>
      <p class="ms">${es(m.age)} · ${sd(ctx.day.date)} · ${es(m.name)}</p>
      ${Meso.hint(ctx.day.date,m.age,m.teamId,m,!current)}
      ${!current?`<div class="mg">${fields.map(([key,title])=>`<label>${title}${key==="subject"?
        `<select class="in" name="subject">${Calendar.subjects.training.map(v=>`<option ${v===d.subject?"selected":""}>${es(v)}</option>`).join("")}</select>`:
        `<input name="${key}" class="in" value="${es(d[key])}">`}</label>`).join("")}</div>`:""}
      ${Themes.taskOrder({...d,prepTasks:tasks}).map(k=>`<label class="f">${Themes.kinds[k]}<textarea name="${k}" rows="2" class="in">${es(tasks[k])}</textarea></label>`).join("")}
      <div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button>
      <button class="btn p">${current?"Сохранить":"Создать"} и открыть ТЗ</button></div></form>`);
    $("#toSession").onsubmit=async ev=>{
      ev.preventDefault();
      if(!S.micro.includes(m) || ev.target.inert)return;
      const form=new FormData(ev.target);
      d.prepTasks=Object.fromEntries(Object.keys(Themes.kinds).map(k=>[k,form.get(k)]));
      const map=Themes.index(S.club.themes);
      d.themeIds=ids.filter(id=>d.prepTasks[map.get(id).kind].trim());
      if(!current){
        for(const [field] of fields)d[field]=form.get(field);
        Meso.fillCards(d,m,ev.target);
      }
      if(current && !Sessions.source(current))d.taskSource=plan.taskSource;
      d.upd=Date.now();
      const next={...S,docs:current?S.docs.map(x=>x===current?d:x):[d,...S.docs]};
      if(add){
        const copy=cl(m);
        copy.days[i].second=ctx.s;
        copy.upd=d.upd;
        next.micro=S.micro.map(x=>x===m?copy:x);
      }
      if(!await Calendar.commit(next,ev.target))return;
      tabs.set(m.id+"-"+i,n);
      mclose();location.hash="#doc/"+d.id;
    };
  }
  return {documents,redatePlan,fill,transfer,chooseGoals,dayTasks,active,select,toggle};
})();
