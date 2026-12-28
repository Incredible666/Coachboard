/* Связи по расписанию вычисляются заново. Поля тренера меняются только по его команде. */
"use strict";
const Cycles=(()=>{
  const distinct=values=>[...new Set(values.filter(s=>s && s!=="–"))];
  const join=values=>distinct(values).join(" / ");
  function documents(m){
    const map=new Map(S.docs.map(d=>[d.id,d]));
    return Calendar.week(m).map(day=>day.filter(e=>e.type==="training" && e.eventStatus!=="cancel").map(e=>map.get(e.id)));
  }
  function redatePlan(m,from){
    if(m.from!==from)m.days.forEach(d=>d.docId=null);
    m.from=from;
    redate(m);
    if(!inPeriod(m.from))U.year=U.month=null;
    m.upd=Date.now();
    save();render(1);
  }
  function fields(docs){
    const data={};
    for(const k of ["time","place","pre","md"])data[k]=join(docs.map(d=>d[k]));
    data.tasks=distinct(docs.flatMap(d=>Themes.taskLines(d))).join("\n");
    const minutes=docs.reduce((sum,d)=>sum+d.cards.reduce((s,c)=>s+(parseInt(c.p.total,10)||0),0),0);
    if(minutes)data.volume=minutes+"′";
    for(const [key,field,options] of [["magnitude","load",MAG],["nature","regime",NAT]]){
      const values=distinct(docs.map(d=>d[field]));
      if(values.length===1 && options.includes(values[0]))data[key]=values[0];
    }
    return Object.fromEntries(Object.entries(data).filter(([,v])=>v));
  }
  function fill(m){
    const groups=documents(m);
    if(!groups.some(d=>d.length))return toast("В эти даты нет занятий выбранного возраста","info");
    const labels={time:"Время",place:"Место",pre:"До тренировки",md:"MD",tasks:"Задачи",volume:"Объём",magnitude:"Нагрузка",nature:"Режим"};
    const changes=[];
    const rows=groups.map((docs,i)=>{
      if(!docs.length)return "";
      const day=m.days[i],data=fields(docs);
      const lines=Object.entries(data).map(([field,value])=>{
        if(day[field]===value)return "";
        const old=day[field] && day[field]!=="–"?day[field]:"";
        changes.push({day,field,value});
        return `<label class="cycle-option"><input type="checkbox" name="field" value="${changes.length-1}" ${old?"":"checked"}>
          <span><b>${labels[field]}</b> ${old?es(old)+" → ":""}${es(value)}</span></label>`;
      }).join("");
      return lines?`<h4>${sd(day.date)} · ${docs.length} ${pl(docs.length,"занятие","занятия","занятий")}</h4>${lines}`:"";
    }).join("");
    if(!changes.length)return toast("Данные уже совпадают","info");
    modal(`<form id="fillCycle"><h3>Заполнить из конспектов</h3>
      <p class="ms">Только занятия подходящего возраста и даты. Отменённые пропущены. Для замены заполненных полей отметьте их вручную.</p>
      ${rows}<div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button><button class="btn p">Применить выбранное</button></div></form>`);
    $("#fillCycle").onsubmit=ev=>{
      ev.preventDefault();
      for(const index of new FormData(ev.target).getAll("field")){
        const {day,field,value}=changes[index];
        day[field]=value;
      }
      m.upd=Date.now();save();mclose();render(1);
    };
  }
  function transfer(block,index){
    const w=block.weeks[index],m=S.micro.find(x=>x.id===w.microId);
    if(!m)return toast("Сначала выберите микроцикл","info");
    const goals=distinct([w.focus,block.goals]).filter(t=>!m.goals.some(g=>g.t===t));
    const suggested=m.goals.map(g=>g.t || goals.shift() || "");
    if(goals.length)suggested[0]=[suggested[0],...goals].join(" · ");
    modal(`<form id="toMicro"><h3>Задачи микроцикла</h3><p class="ms">${es(m.name)} · ${sd(m.from)} – ${sd(m.to)} · ${es(m.age)}</p>
      <p>Фокус · ${es(w.focus || "—")}</p><p>Цели блока · ${es(block.goals || "—")}</p>
      ${suggested.map((s,i)=>`<label class="f">Цель ${i+1}<textarea class="in" name="goal" rows="2">${es(s)}</textarea></label>`).join("")}
      ${block.themeIds.length?`<label><input name="topics" type="checkbox" checked> Добавить темы блока</label>${TopicUI.summary(block)}`:""}
      <div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button><button class="btn p">Применить и открыть</button></div></form>`);
    $("#toMicro").onsubmit=ev=>{
      ev.preventDefault();
      const data=new FormData(ev.target);
      data.getAll("goal").forEach((value,i)=>m.goals[i].t=value);
      if(data.has("topics"))m.themeIds=distinct([...m.themeIds,...block.themeIds]);
      m.taskSource={mesoId:block.id,week:index};
      m.upd=Date.now();save();mclose();location.hash="#miedit/"+m.id;
    };
  }
  function chooseGoals(m,i){
    const day=m.days[i],kinds=Object.entries(Themes.kinds);
    const goals=distinct(m.goals.map(g=>g.t?.trim()));
    if(!goals.length)return toast("Сначала впишите цели в шапке микроцикла","info");
    modal(`<form id="dayGoals"><h3>Задачи на ${sd(day.date)}</h3>
      <p class="ms">Выберите цели и вид подготовки. Задачи дня можно уточнить до переноса в конспект.</p>
      ${goals.map(goal=>`<label class="goal-choice">${es(goal)}
        <select class="in" name="kind"><option value="">Не добавлять</option>
          ${kinds.map(([key,title])=>`<option value="${key}">${title}</option>`).join("")}</select></label>`).join("")}
      <label class="f">Текущие задачи дня<textarea class="in" rows="3" name="tasks">${es(day.tasks==="–"?"":day.tasks)}</textarea></label>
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
    const day=m.days[i];
    const current=id && documents(m)[i].find(d=>d.id===id);
    if(id && !current)return;
    const d=current?cl(current):mkDoc(day.date,m.age,day.md,MAG.slice(1,4).includes(day.magnitude)?day.magnitude:"",
      [],day.place==="–"?"":day.place,day.time==="–"?"":day.time);
    if(!current){
      d.pre=day.pre==="–"?"":day.pre;
      if(NAT.includes(day.nature) && day.nature!=="–")d.regime=day.nature;
      for(const row of d.roster)row.was=false;
    }
    const ids=distinct([...d.themeIds,...m.themeIds]);
    const tasks=Themes.withTopics(d,ids).prepTasks;
    const kinds=Object.keys(Themes.kinds);
    const add=(k,text)=>{
      if(text && !(tasks[k]||"").includes(text))tasks[k]=[tasks[k],text].filter(Boolean).join(" — ");
    };
    const primary=Themes.taskOrder({...d,prepTasks:tasks})[0];
    const text=day.tasks && day.tasks!=="–"?day.tasks:m.goals[0]?.t;
    for(const s of (text||"").split("\n")){
      const line=s.replace(/^\d+\.\s*/,"").trim();
      const k=kinds.find(key=>line.startsWith(Themes.kinds[key]+" · "));
      add(k || primary,k?line.slice(Themes.kinds[k].length+3):line);
    }
    modal(`<form id="toSession"><h3>${current?"Передать задачи в ТЗ":"Новое занятие"}</h3>
      <p class="ms">${es(m.age)} · ${sd(day.date)} · Проверьте и уточните задачи перед переносом.</p>
      ${!current?`<div class="mg"><label>Время<input name="time" class="in" value="${es(d.time)}"></label>
      <label>Место<input name="place" class="in" value="${es(d.place)}"></label></div>`:""}
      ${TopicUI.summary({themeIds:ids})}
      ${Themes.taskOrder({...d,prepTasks:tasks}).map(k=>`<label class="f">${Themes.kinds[k]}<textarea name="${k}" rows="2" class="in">${es(tasks[k])}</textarea></label>`).join("")}
      <div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button>
      <button class="btn p">${current?"Сохранить":"Создать"} и открыть ТЗ</button></div></form>`);
    $("#toSession").onsubmit=ev=>{
      ev.preventDefault();
      const form=new FormData(ev.target);
      d.prepTasks=Object.fromEntries(kinds.map(k=>[k,form.get(k)]));
      const map=Themes.index(S.club.themes);
      d.themeIds=ids.filter(id=>d.prepTasks[map.get(id).kind].trim());
      d.taskSource={microId:m.id,date:day.date};
      d.upd=Date.now();
      if(current)Object.assign(current,d);
      else{
        d.time=form.get("time");d.place=form.get("place");
        S.docs.unshift(d);
        m.upd=d.upd;
      }
      save();mclose();location.hash="#doc/"+d.id;
    };
  }
  return {documents,redatePlan,fill,transfer,chooseGoals,dayTasks};
})();
