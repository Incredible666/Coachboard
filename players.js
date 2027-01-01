/* Профиль один на игрока. Номер действует в команде с первой по последнюю дату включительно. */
"use strict";
const Players=(()=>{
  let query="",planFilter="";
  const position=p=>p.position || (p.gk?"ВР":"");
  const positions=p=>[position(p),...p.extraPositions || []].filter(Boolean).join(" · ") || "Полевой";
  const member=id=>S.players.find(p=>p.id===id);
  const plans=()=>S.annual.filter(a=>a.teamId).sort((a,b)=>Season.start(b).localeCompare(Season.start(a)));
  const active=(n,date)=>n.from<=date && date<=n.to;
  const overlaps=(n,m)=>n.teamId===m.teamId && n.from<=m.to && m.from<=n.to;
  const numberAt=(p,teamId,date)=>p.numbers?.find(n=>n.teamId===teamId && active(n,date))?.number;
  const fmt=d=>d.split("-").reverse().join(".");
  const range=n=>fmt(n.from)+" – "+fmt(n.to);
  const team=n=>Season.teamName(n.teamId) || n.team;
  const seasonChoice=a=>[Season.teamName(a.teamId),a.age,sd(Season.start(a))+" – "+sd(Season.end(a))].filter(Boolean).join(" · ");
  const byDate=(a,b)=>b.from.localeCompare(a.from);
  const shirt=n=>`<span class="jersey">${n || "–"}</span>`;
  const empty=t=>`<p class="player-empty">${t}</p>`;
  const option=(value,label,current)=>`<option value="${es(value)}" ${value===current?"selected":""}>${es(label)}</option>`;
  function valid(p){
    return (p.avatar===undefined || typeof p.avatar==="string" && p.avatar.length<40000 &&
      /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(p.avatar)) && Medical.valid(p.medical) && (p.stays===undefined || Array.isArray(p.stays) && p.stays.every(t=>isRecord(t) &&
      (t.teamId==="" || validId(t.teamId)) && (t.from==="" || Season.validDay(t.from)) &&
      (t.to==="" || Season.validDay(t.to)) && (!t.to || t.from<=t.to))) &&
      (!p.birthDate || Season.validDay(p.birthDate)) &&
      (!p.position || Object.hasOwn(Depth.labels,p.position)) &&
      (p.extraPositions===undefined || Array.isArray(p.extraPositions) &&
        p.extraPositions.every(k=>Object.hasOwn(Depth.labels,k) && k!==position(p)) &&
        new Set(p.extraPositions).size===p.extraPositions.length) &&
      (p.numbers===undefined || validCollection(p.numbers,(n)=>
        validId(n.teamId) && validId(n.planId) && validId(n.seasonId) &&
        typeof n.team==="string" && typeof n.season==="string" &&
        Number.isInteger(n.number) && n.number>=1 && n.number<=99 &&
        Season.validDay(n.from) && Season.validDay(n.to) && n.from<=n.to) &&
        p.numbers.every((n,i)=>!p.numbers.slice(0,i).some(m=>overlaps(n,m))));
  }
  function validRoster(players){
    if(!validCollection(players,valid))return false;
    const groups=new Map();
    for(const p of players)for(const n of p.numbers || []){
      const key=n.teamId+"/"+n.number;
      if(!groups.has(key))groups.set(key,[]);
      const periods=groups.get(key);
      if(periods.some(previous=>overlaps(previous,n)))return false;
      periods.push(n);
    }
    return true;
  }
  function age(p){
    if(!p.birthDate)return p.year?p.year+" г. р.":"—";
    const now=td(),years=+now.slice(0,4)-Number(p.birthDate.slice(0,4))-Number(now.slice(5)<p.birthDate.slice(5));
    return years+" "+pl(years,"год","года","лет");
  }
  function rows(ctx=Attendance.scope(planFilter)){
    const today=td(),q=Themes.fold(query).trim();
    const lines=S.players.slice().sort((a,b)=>Number(!!a.gk)-Number(!!b.gk)).map(p=>{
      const numbers=(p.numbers || []).filter(n=>planFilter?n.planId===planFilter:active(n,today)).sort(byDate);
      const plan=ctx.selected;
      if(plan && !numbers.length && !p.stays?.some(t=>t.teamId===plan.teamId &&
          (!t.to || t.to>=Season.start(plan)) && (!t.from || t.from<=Season.end(plan))))return "";
      if(q){
        const fields=[p.name,positions(p),Depth.labels[position(p)],...(p.extraPositions || []).map(k=>Depth.labels[k]),...numbers.map(n=>team(n))];
        if(/^№?\d+$/.test(q)?!numbers.some(n=>n.number===Number(q.replace("№",""))):!Themes.fold(fields.join(" ")).includes(q))return "";
      }
      return `<div class="player-line">
        <input type="checkbox" class="ck" data-c="sel" data-id="${p.id}" aria-label="Выбрать · ${es(p.name)}" ${U.sel[p.id]?"checked":""}>
        <a href="#player/${p.id}">${shirt(numbers[0]?.number)}<span><b>${es(p.name || "Без имени")}</b>
          <small>${numbers.map((n,i)=>es(team(n))+(i?" · № "+n.number:"")+(planFilter?" · "+range(n):"")).join("<br>") || "Без номера"}</small></span></a>
        <span class="player-role">${es(positions(p))}</span><span class="player-age">${es(age(p))}</span>
        <span class="player-foot">${es(Depth.profile(p).foot)}</span>${MedicalUI.chip(p)}${Attendance.chip(p,ctx)}
        <button class="ib dg" data-a="pdel" data-id="${p.id}" aria-label="Удалить · ${es(p.name)}">${ic("trash","i s")}</button>
      </div>`;
    }).filter(Boolean);
    return lines.length?`<div class="player-line player-columns"><span></span><span>Игрок · ${lines.length}</span><span>Позиции</span><span>Возраст</span><span class="player-foot">Нога</span><span>Допуск сегодня</span><span>Посещаемость</span></div>`+lines.join(""):empty(S.players.length?"По этим условиям игроков нет.":"Добавьте первого игрока.");
  }
  function list(){
    const count=Object.keys(U.sel).length,choices=plans();
    if(!choices.some(a=>a.id===planFilter))planFilter="";
    const ctx=Attendance.scope(planFilter);
    return Tactics.tabs(false)+`<section id="players">
      <div class="vh"><h2>Состав клуба</h2><button class="btn p" data-a="padd">${ic("plus","i s")}Игрок</button></div>
      <div class="player-filter"><label class="sr">${ic("search")}<input type="search" class="in" id="playerQuery" value="${es(query)}" placeholder="Игрок, команда, позиция или номер" aria-label="Поиск игрока"></label>
      <select class="in" aria-label="Команда и сезон" id="playerSeason"><option value="">Все игроки · номера на сегодня</option>
       ${choices.map(a=>option(a.id,seasonChoice(a),planFilter)).join("")}</select></div>
      ${count?`<div class="bb"><b>Выбрано · ${count}</b><button class="btn sm p" data-a="to-board">На доску</button>
        <button class="btn sm dg" data-a="bdel">Удалить</button><button class="btn sm gh" data-a="bclr">Снять</button></div>`:""}
      ${Attendance.filters(ctx)}<div id="playerRows">${rows(ctx)}</div></section>`;
  }
  function view(id){
    const p=member(id);
    if(!p)return '<a href="#club" class="btn">Игрок не найден · К составу</a>';
    const source=S.docs.find(d=>d.id===location.hash.split("/")[2] && d.roster.some(r=>r.pid===id));
    const numbers=(p.numbers || []).slice().sort(byDate),today=td(),s=Depth.profile(p);
    const current=numbers.filter(n=>active(n,today));
    const details=[["Дата рождения",p.birthDate?fmt(p.birthDate):p.year?p.year+" г.":"—"],["Возраст",age(p)],
      ["Основная позиция",Depth.labels[position(p)] || "Полевой"],["Другие позиции",p.extraPositions?.join(", ") || "—"],
      ["Ведущая нога",s.foot],["По оценке тренера",s.available && p.scout?s.available:"Не указана"]];
    for(const t of p.stays || [])details.push([Season.teamName(t.teamId) || "Клуб",
      [t.from && "с "+fmt(t.from),t.to && "по "+fmt(t.to)].filter(Boolean).join(" ") || "Все даты"]);
    const history=numbers.map(n=>{
      const a=S.annual.find(x=>x.id===n.planId);
      return `<div class="number-line">${shirt(n.number)}<div><b>${es(team(n))}</b>
        ${active(n,today)?'<span class="number-live">Сейчас</span>':""}
        <small>${es(n.season)}<span class="number-dates">${range(n)}</span></small></div>
        <div class="number-actions">${n.from<n.to && a?`<button class="btn sm" data-player-action="change" data-number="${n.id}">Сменить</button>`:""}
          <button class="ib" data-player-action="correct" data-number="${n.id}" title="Исправить запись" aria-label="Исправить запись">${ic("edit","i s")}</button></div></div>`;
    }).join("");
    const entries=[...S.docs.filter(d=>d.roster.some(r=>r.pid===id)),
      ...(S.club.schedule || []).filter(e=>e.matchData?.squad?.some(x=>x.id===id))]
      .sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
    return `<section id="playerProfile">
      <div class="player-back"><a href="#club">${ic("lf","i s")}К составу</a>${source?`<a href="#doc/${source.id}">К занятию · ${sd(source.date)}</a>`:""}</div>
      <div class="profile-top">${p.avatar?`<img class="player-avatar" alt="" src="${p.avatar}">`:shirt(current[0]?.number)}<div><h2>${es(p.name || "Без имени")}</h2>
      <p>${es([positions(p),...current.map((n,i)=>team(n)+(i?" · № "+n.number:""))].join(" · "))}</p></div>
      <button class="btn" data-player-action="edit">${ic("edit","i s")}Изменить профиль</button></div>
      ${MedicalUI.profile(p)}
      ${Attendance.profile(p,planFilter)}
      <div class="profile-grid">
        <section><h3>Об игроке</h3><dl>${details.map(([label,value])=>`<div><dt>${label}</dt><dd>${es(value)}</dd></div>`).join("")}</dl></section>
        <section><div class="number-head"><h3>История номеров</h3>
        ${plans().length?'<button class="btn sm p" data-player-action="add">'+ic("plus","i s")+'Добавить номер</button>':'<a class="btn sm" href="#annual">Годовые планы</a>'}</div>
        ${history || empty("Игровой номер пока не назначен.")}
        ${plans().length?"":empty("Создайте годовой план с названием команды и датами сезона, чтобы назначить номер.")}</section>
        <section><h3>Оценка тренера</h3><dl><div><dt>Уровень</dt><dd>${s.level?s.level+" / 5":"—"}</dd></div>
        <div><dt>Потенциал</dt><dd>${s.potential?s.potential+" / 5":"—"}</dd></div></dl>
        <p class="player-note">${es(s.note || "Заметок пока нет.")}</p></section>
        <section><h3>Занятия и заявки</h3>${entries.map(e=>{
          const game=Calendar.isMatch(e),num=game?Matches.number(e,p):numberAt(p,e.teamId,e.date);
          return `<a class="player-event" href="#${game?"matches":"doc"}/${e.id}"><span>${sd(e.date)}</span><b>${es(e.eventTitle || (game?"Матч":"Тренировка"))}</b>${num?"№ "+num:""}${ic("chevron","i s")}</a>`;
        }).join("") || empty("Здесь появятся последние пять записей с игроком.")}</section>
      </div></section>`;
  }
  async function commit(form,p,next){
    const source=S;
    if(form.inert || (p && member(p.id)!==p))return;
    const players=p?S.players.map(x=>x===p?next:x):[...S.players,next],updAll=Date.now();
    const error=form.querySelector("[role=alert]");
    if(!valid(next)){error.textContent="Проверьте поля и даты профиля.";return}
    form.inert=true;
    const ok=await persistDraft({...S,players,updAll});
    form.inert=false;
    if(!ok){error.textContent="Не удалось сохранить. Повторите попытку.";return}
    if(source!==S)return;
    S.players=players;S.updAll=updAll;
    if(typeof CB_CLOUD!=="undefined")CB_CLOUD.queue();
    mclose();
    if(p)render(1);
    else{query=planFilter="";location.hash="player/"+next.id}
  }
  const controls=`<p role="alert"></p><div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button>
    <button type="submit" class="btn p">Сохранить</button></div>`;
  async function thumbnail(file){
    const image=await createImageBitmap(file);
    const canvas=document.createElement("canvas"),side=Math.min(image.width,image.height);
    canvas.width=canvas.height=96;
    canvas.getContext("2d").drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,96,96);
    image.close();
    return canvas.toDataURL("image/jpeg",.8);
  }
  function edit(p){
    const item=p || {},s=Depth.profile(item),roles=Object.entries(Depth.labels);
    const select=(k,label,options)=>`<label>${label}<select class="in" name="${k}">${options.map(x=>option(x,typeof x==="number"?(x?x+" / 5":"Без оценки"):x,s[k])).join("")}</select></label>`;
    const scale=[0,1,2,3,4,5];
    function tenure(t={}){
      return `<div class="att-stay"><label>Команда<select class="in" name="team">
        <option value="">Весь клуб</option>${Season.teams().map(x=>option(x.id,x.name,t.teamId)).join("")}
        ${t.teamId && !Season.teamName(t.teamId)?option(t.teamId,"Прежняя команда",t.teamId):""}</select></label>
        <label>Дата прихода<input class="in" name="from" type="date" value="${es(t.from)}"></label>
        <label>Последний день<input class="in" name="to" type="date" value="${es(t.to)}"></label>
        <button type="button" class="ib dg" aria-label="Убрать период">${ic("trash","i s")}</button></div>`;
    }
    modal(`<form id="playerForm"><h3>${p?"Изменить профиль":"Новый игрок"}</h3>
      <label class="f">Фамилия и имя<input name="name" class="in" required value="${es(item.name)}"></label>
      <label class="f">Фото для доски · только вымышленные данные<input class="in" type="file" name="portrait" accept="image/jpeg,image/png,image/webp"></label>
      <p class="ms">Миниатюра попадёт в полные и настроенные облачные копии.</p>
      ${item.avatar?'<label><input type="checkbox" name="removePhoto"> Удалить фото</label>':""}
      <div class="mg"><label>Дата рождения<input class="in" type="date" name="birth" min="1900-01-01" max="${td()}" value="${es(item.birthDate)}"></label>
      <label>Если известен только год<input class="in" type="number" name="year" min="1900" max="${td().slice(0,4)}" value="${es(item.year)}"></label>
      <label>Основная позиция<select class="in" name="position"><option value="">Полевой</option>
      ${roles.map(([k,label])=>option(k,k+" · "+label,position(item))).join("")}</select></label>
      ${select("foot","Ведущая нога",Depth.feet)}
      </div><fieldset><legend>Другие позиции</legend>${roles.map(([k,label])=>`<label title="${label}"><input type="checkbox" name="extra" value="${k}" ${item.extraPositions?.includes(k)?"checked":""}>${k}</label>`).join("")}</fieldset>
      <div class="mg">${select("available","По оценке тренера",Depth.readiness)}${select("level","Уровень",scale)}${select("potential","Потенциал",scale)}</div>
      <div id="attStays"><div class="number-head">Периоды в команде<button type="button" class="btn sm" id="attAddStay">${ic("plus","i s")}Период</button></div>
        <p class="ms">Если указать периоды, посещаемость будет учитываться только в их пределах. Для действующего игрока оставьте последний день пустым.</p>
        ${(item.stays || []).map(tenure).join("")}</div>
      <label class="f">Наблюдения тренера<textarea class="in" name="note" maxlength="400">${es(s.note)}</textarea></label>${controls}</form>`,true);
    const form=$("#playerForm"),f=form.elements;
    function update(){
      f.year.disabled=!!f.birth.value;
      if(f.birth.value)f.year.value=f.birth.value.slice(0,4);
      for(const field of form.querySelectorAll("[name=extra]")){
        field.disabled=field.value===f.position.value;
        if(field.disabled)field.checked=false;
      }
    }
    $("#attAddStay").onclick=()=>$("#attStays").insertAdjacentHTML("beforeend",tenure());
    $("#attStays").onclick=e=>e.target.closest(".ib")?.closest(".att-stay").remove();
    form.onchange=update;update();
    form.onsubmit=async e=>{
      e.preventDefault();
      const name=f.namedItem("name").value.trim();
      if(!name){form.querySelector("[role=alert]").textContent="Укажите имя игрока.";return}
      const stays=$$(".att-stay").map(row=>({teamId:row.querySelector("select").value,
        from:row.querySelector("[name=from]").value,to:row.querySelector("[name=to]").value}));
      if(stays.some(t=>t.to && t.from>t.to)){
        form.querySelector("[role=alert]").textContent="Последний день в команде раньше даты прихода.";return;
      }
      let avatar=item.avatar;
      if(f.removePhoto?.checked)avatar=undefined;
      else if(f.portrait.files.length){
        try{avatar=await thumbnail(f.portrait.files[0])}
        catch{form.querySelector("[role=alert]").textContent="Не удалось прочитать фото.";return}
        if(!form.isConnected)return;
      }
      commit(form,p,{...item,avatar,stays,id:item.id || uid(),name,birthDate:f.birth.value,year:f.birth.value.slice(0,4) || f.year.value,
        position:f.position.value,gk:f.position.value==="ВР",extraPositions:new FormData(form).getAll("extra"),
        scout:{...s,foot:f.foot.value,available:f.available.value,level:+f.level.value,potential:+f.potential.value,note:f.note.value}});
    };
  }
  function assign(p,old,change){
    const choices=plans(),correct=old && !change;
    const plan=choices.find(a=>a.id===(old?.planId || planFilter)) || choices.find(a=>Season.includes(a,td())) || choices[0];
    const label=correct?"Исправить запись":change?"Сменить номер или команду":"Добавить номер";
    modal(`<form id="numberForm"><h3>${label}</h3>
      <p class="ms">${es(p.name)}${old?" · № "+old.number+" · "+es(team(old)):""}</p>
      ${correct?`<p>${es(old.season)}</p>`:`<label class="f">Команда и сезон<select class="in" name="plan">
        ${choices.map(a=>option(a.id,seasonChoice(a),plan.id)).join("")}</select></label>`}
      <label class="f">Игровой номер<input class="in" type="number" required name="number" min="1" max="99" inputmode="numeric" placeholder="1–99" value="${correct?old.number:""}"></label>
      <div class="mg"><label>С даты<input class="in" type="date" name="from" required></label>
      <label>По дату включительно<input class="in" type="date" name="to" required></label></div>
      <p class="ms" id="numberHint"></p>
      ${correct?'<button class="btn sm dg" type="button" id="removeNumber">Удалить ошибочную запись</button>':""}${controls}</form>`);
    const form=$("#numberForm"),f=form.elements,error=form.querySelector("[role=alert]");
    const selected=()=>S.annual.find(a=>a.id===(correct?old.planId:f.plan.value));
    function hint(){
      $("#numberHint").textContent=change && f.from.value && f.from.value>old.from?
        "№ "+old.number+" останется в истории до "+fmt(f.from.value<=old.to?microDate(f.from.value,-1):old.to)+" включительно.":
        correct?"Для смены номера с сохранением прошлого используйте «Сменить».":"Даты должны входить в выбранный сезон.";
    }
    function dates(){
      const a=selected();
      const start=a?Season.start(a):old.from,end=a?Season.end(a):old.to;
      f.from.min=f.to.min=start;f.from.max=f.to.max=end;
      f.to.value=correct?old.to:change && a.id===old.planId?old.to:end;
      f.from.value=correct?old.from:start;
      if(change){
        const earliest=microDate(old.from,1);
        f.from.min=earliest>start?earliest:start;
        f.from.value=td()>=f.from.min && td()<=f.to.value?td():f.from.min;
      }
      hint();
    }
    dates();f.from.onchange=hint;
    if(!correct)f.plan.onchange=dates;
    else $("#removeNumber").onclick=()=>conf("Удалить запись о номере?","№ "+old.number+" · "+range(old)+". Номер исчезнет и из истории игрока.","Удалить",
      ()=>commit(form,p,{...p,numbers:p.numbers.filter(n=>n!==old)}));
    form.onsubmit=e=>{
      e.preventDefault();
      const a=selected(),from=f.from.value,to=f.to.value,number=f.number.valueAsNumber;
      const fail=msg=>error.textContent=msg;
      if(from>to)return fail("Окончание периода раньше начала.");
      if(change && from<=old.from)return fail("Начало должно быть позже "+fmt(old.from)+".");
      if(change && a.id===old.planId && number===old.number)return fail("Выберите другой номер или команду.");
      const record={...(correct?old:{id:uid(),planId:a.id,seasonId:a.seasonId || a.id,teamId:a.teamId,
        team:Season.teamName(a.teamId),season:[a.name || a.year,a.age].filter(Boolean).join(" · ")}),from,to,number};
      const numbers=(p.numbers || []).filter(n=>!correct || n!==old).map(n=>
        change && n===old && from<=old.to?{...n,to:microDate(from,-1)}:n);
      if(numbers.some(n=>overlaps(n,record)))return fail("На эти даты у игрока уже есть номер в команде. Выберите «Сменить» у прежнего номера или уточните даты.");
      const other=S.players.find(x=>x!==p && x.numbers?.some(n=>number===n.number && overlaps(n,record)));
      if(other)return fail("№ "+number+" уже занят в этой команде на выбранные даты. Игрок — "+other.name+".");
      commit(form,p,{...p,numbers:[...numbers,record]});
    };
  }
  document.addEventListener("input",e=>{
    if(e.target.id!=="playerQuery")return;
    query=e.target.value;$("#playerRows").innerHTML=rows();
  });
  document.addEventListener("change",e=>{
    if(e.target.id!=="playerSeason")return;
    planFilter=e.target.value;Attendance.selectSeason(planFilter);render(1);
  });
  document.addEventListener("click",e=>{
    const chip=e.target.closest("[data-att-player]");
    if(chip)return Attendance.breakdown(member(chip.dataset.attPlayer),planFilter);
    const button=e.target.closest("[data-player-action]");
    if(!button)return;
    const p=member(rt().id),action=button.dataset.playerAction;
    if(!p)return;
    if(action==="edit")return edit(p);
    assign(p,p.numbers?.find(n=>n.id===button.dataset.number),action==="change");
  });
  return {list,view,edit,numberAt,validRoster};
})();
