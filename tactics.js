/* Тактическая доска. Позиции в процентах от поля, номера из профиля или заявки.
   У каждого шаблона своя копия расстановки, включая имена на момент сохранения. */
"use strict";
const Tactics=(()=>{
  const formations=["4-4-2","4-3-3","4-2-3-1","3-5-2","4-5-1","3-4-3","4-3-2-1","4-3-1-2","3-4-2-1","3-4-1-2"];
  const formats={5:["2-2","1-2-1"],6:["2-2-1","3-2"],7:["2-3-1","3-2-1"],
    8:["3-3-1","2-3-2"],9:["3-3-2","3-2-3"],11:formations};
  const sizes=Object.keys(formats).map(Number);
  const plays={
    corner:["Угловой",[97,3],[[8,50],[37,32],[42,57],[63,26],[67,73],[76,45],[85,34],[89,57],[82,67],[91,44],[91,10]]],
    free:["Штрафной",[73,38],[[8,50],[35,35],[38,63],[56,50],[62,75],[67,29],[68,43],[80,20],[82,45],[84,58],[82,75]]],
    throw:["Аут",[65,3],[[8,50],[28,29],[27,64],[41,80],[58,38],[50,15],[65,9],[77,17],[70,55],[81,38],[76,76]]],
    penalty:["Пенальти",[87,50],[[8,50],[30,29],[30,71],[49,40],[49,60],[71,17],[73,30],[72,69],[80,50],[62,50],[73,82]]],
    goal:["От ворот",[8,42],[[7,53],[18,12],[15,32],[15,65],[18,85],[31,33],[28,51],[31,70],[48,16],[54,50],[48,83]]],
    kickoff:["С центра поля",[50,50],[[8,50],[19,16],[18,38],[18,62],[19,84],[30,24],[31,50],[30,76],[45,14],[45,50],[45,85]]]
  };
  const xy=([x,y])=>({x,y});
  function positions(kind,size=11){
    if(Object.hasOwn(plays,kind))return Array.from({length:size},(_,i)=>
      xy(plays[kind][2][Math.round(i*10/(size-1))]));
    const lines=kind.split("-").map(Number),result=[xy([8,50])];
    lines.forEach((count,i)=>{
      for(let j=0;j<count;j++)result.push(xy([lines.length===3 && i===1?57:26+i*54/(lines.length-1),100*(j+1)/(count+1)]));
    });
    return result;
  }
  function player(p){return {id:p.id,name:String(p.name||"Без имени"),gk:!!p.gk}}
  function initial(members){
    const spots=positions("4-3-3");
    const lineup=members ? members.slice().sort((a,b)=>Number(!!b.gk)-Number(!!a.gk)) :
      [...S.players.filter(p=>p.gk).slice(0,1),...S.players.filter(p=>!p.gk)];
    const first=lineup.length<=10 && !lineup[0]?.gk?1:0;
    lineup.slice(0,11).forEach((p,i)=>spots[first+i].player=player(p));
    return {date:td(),teamId:defaultTeam(),kind:"4-3-3",spots,rivals:[],ball:xy([50,50])};
  }
  const defaultTeam=()=>mainGroup().teamId || (Season.teams().length===1?Season.teams()[0].id:"");
  function fromMatch(e){
    const squad=e.matchData.squad;
    if(Matches.duplicates(e).length)return toast("Исправьте повторяющиеся номера в заявке","err");
    const start=squad.filter(p=>p.role==="start");
    if(start.length>11)return toast("Оставьте в старте до 11 игроков","err");
    function load(){
      const pool=squad.map(entry=>{
        const p=S.players.find(x=>x.id===entry.id) || entry;
        return {...player(p),shirt:Matches.number(e,p)};
      });
      const d=initial(start.map(x=>pool.find(p=>p.id===x.id)));
      Object.assign(d,{date:e.date,teamId:e.teamId || "",game:e.id,pool});
      S.club.tactics={draft:d,saved:book()?.saved || [],active:null};
      save();
      location.hash="#club/tactics";
    }
    if(book())conf("Взять заявку на доску?","Черновик заменится. Сохранённые схемы и заявка останутся без изменений.","На доску",load);
    else load();
  }
  function fromRoster(){
    const members=S.players.filter(p=>Object.hasOwn(U.sel,p.id));
    if(members.length>11)return toast("Выберите до 11 игроков","info");
    const plan=S.annual?.find(a=>a.id===$("#playerSeason")?.value);
    function start(){
      const d=initial(members);
      if(plan?.teamId){
        d.teamId=plan.teamId;
        if(!Season.includes(plan,d.date))d.date=Season.start(plan);
      }
      S.club.tactics={draft:d,saved:book()?.saved || [],active:null};
      U.sel={};
      save();
      location.hash="#club/tactics";
    }
    if(book())conf("Новая расстановка","Заменить черновик? Сохранённые схемы останутся в библиотеке.","На доску",start);
    else start();
  }
  const point=p=>isRecord(p) && [p.x,p.y].every(v=>Number.isFinite(v) && v>=0 && v<=100);
  const person=p=>typeof p.name==="string" && typeof p.gk==="boolean";
  function validScene(d,pool){
    if(!isRecord(d) || !Array.isArray(d.spots) || !sizes.includes(d.spots.length) ||
       typeof d.kind!=="string" || !(formats[d.spots.length].includes(d.kind) || Object.hasOwn(plays,d.kind)) ||
       !point(d.ball) || !d.spots.every(point) || !Array.isArray(d.rivals) ||
       d.rivals.length>d.spots.length || !d.rivals.every(point))return false;
    const people=d.spots.filter(s=>s.player!==undefined).map(s=>s.player);
    return validCollection(people,p=>person(p) && (!pool || pool.some(x=>x.id===p.id))) &&
      (d.arrows===undefined || Array.isArray(d.arrows) && d.arrows.every(a=>isRecord(a) &&
        ["run","pass"].includes(a.type) && point(a.from) && point(a.to)));
  }
  function validDraft(d){
    if(!isRecord(d))return false;
    return (d.date===undefined || Season.validDay(d.date)) &&
      (!Object.hasOwn(d,"teamId") || d.teamId==="" || validId(d.teamId)) &&
      (d.game===undefined && d.pool===undefined || validId(d.game) && validCollection(d.pool,p=>person(p) &&
        (p.shirt===undefined || Number.isInteger(p.shirt) && p.shirt>=1 && p.shirt<=99))) &&
      [d.home,d.away].every(c=>c===undefined || typeof c==="string" && /^#[a-f0-9]{6}$/i.test(c)) &&
      (d.photos===undefined || typeof d.photos==="boolean") && validScene(d,d.pool) &&
      (d.frames===undefined || Array.isArray(d.frames) && d.frames.every(f=>validScene(f,d.pool)));
  }
  function valid(data){
    return data===undefined || (isRecord(data) && validDraft(data.draft) &&
      validCollection(data.saved,s=>typeof s.name==="string" && validDraft(s.board) &&
        (s.phase===undefined || ["Атака","Оборона"].includes(s.phase)) &&
        (s.executor===undefined || typeof s.executor==="string" && s.executor.length<=90)) &&
      (data.active===null || data.saved.some(s=>s.id===data.active)));
  }
  const book=()=>S.club.tactics;
  const draft=()=>book().draft;
  const active=()=>book().saved.find(s=>s.id===book().active);
  const title=kind=>plays[kind]?.[0] || kind;
  const count=d=>d.spots.filter(s=>s.player).length;
  function resize(d,kind){
    const next=positions(kind);
    const lineup=d.spots.filter(s=>s.player).map(s=>s.player);
    lineup.slice(0,next.length).forEach((p,i)=>next[i].player=p);
    d.spots=next;
    d.rivals=d.rivals.slice(0,next.length);
    d.kind=kind;
    d.ball=xy([50,50]);
    d.arrows=[];
  }
  function preset(kind){
    const d=draft();
    d.kind=kind;
    d.arrows=[];
    positions(kind,d.spots.length).forEach((point,i)=>Object.assign(d.spots[i],point));
    d.ball=xy(plays[kind]?.[1] || [50,50]);
    mclose();
    selected=null;
    refresh();
  }
  function tabs(board){
    return '<div class="t-tabs"><a href="#club" '+(!board?'aria-current="page"':'')+'>'+ic("users","i s")+
      'Игроки</a><a href="#club/tactics" '+(board===true?'aria-current="page"':'')+'>'+ic("pitch","i s")+'Тактическая доска</a>'+
      '<a href="#club/depth" '+(board==="depth"?'aria-current="page"':'')+'>'+ic("board","i s")+'Планировщик состава</a></div>';
  }
  function button(action,label,icon,cls="btn sm"){
    return '<button class="'+cls+'" data-tactic="'+action+'">'+(icon?ic(icon,"i s"):"")+label+'</button>';
  }
  function pitch(){
    return '<svg class="t-grass" aria-hidden="true" viewBox="0 0 1050 680">'+Pitch.svg({or:"h"})+
      '<path d="M28 305H6V375H28 M1022 305H1044V375H1022" fill="none" stroke="white" stroke-width="3"/></svg>';
  }
  let selected=null,drawing=null;
  function view(){
    selected=drawing=null;
    if(!book())S.club.tactics={draft:initial(),saved:[],active:null};
    return '<section id="tactics" style="'+kit(draft())+'"><div class="t-bar">'+tabs(true)+
      '<div class="t-actions">'+button("library","Мои схемы","folder","btn")+button("save","Сохранить","check","btn p")+button("empty","Пустой шаблон","pitch","btn")+'</div></div>'+
      '<div class="t-layout"><div class="t-main"><div class="t-tools" id="tTools">'+tools()+'</div>'+
      '<div id="tField" aria-label="Футбольное поле">'+pitch()+tokens()+'</div>'+
      '<div id="tInfo">'+info()+'</div></div>'+
      '<aside class="pn t-side"><div class="t-bar"><strong>Состав</strong><b id="tCount">'+count(draft())+' / '+draft().spots.length+'</b></div>'+
      '<input type="search" class="in" id="tSearch" aria-label="Поиск игрока" placeholder="Найти игрока">'+
      '<div id="tRoster">'+roster("")+'</div>'+button("clear","Убрать всех с поля","clear","btn sm gh")+
      '</aside></div></section>';
  }
  function tools(){
    const d=draft();
    const n=d.spots.length;
    const context=d.game?`<a href="#matches/${d.game}" data-game-tab="squad" class="btn sm">Заявка · ${sd(d.date)}</a>`+
      button("context","Весь клуб"):
      button("context",es(Season.teamName(d.teamId ?? defaultTeam()) || "Команда")+" · "+sd(d.date || td()),"calendar");
    return context+button("settings",n+"×"+n+" · Форма")+
      button("formation",plays[d.kind]?"Расстановка":d.kind,"pitch")+
      button("play",plays[d.kind]?title(d.kind):"Стандарты","mark")+
      button("rival","Соперник","plus")+button("mirror","Сменить фланг","rot")+
      button("arrows","Стрелки")+button("frames","Анимация · "+(d.frames?.length || 0));
  }
  function name(p){return String(draft().pool?p.name:S.players.find(x=>x.id===p.id)?.name || p.name)}
  function number(p){
    const d=draft();
    if(d.pool)return d.pool.find(x=>x.id===p.id)?.shirt;
    return Players.numberAt(S.players.find(x=>x.id===p.id) || p,d.teamId ?? defaultTeam(),d.date || td());
  }
  function locate(key){
    const d=draft();
    if(key==="ball")return d.ball;
    return (key[0]==="p"?d.spots:d.rivals)[Number(key.slice(1))];
  }
  function token(key,p,number,caption,label,style){
    return '<button class="t-token '+style+(p.y>89?' high-label':'')+'" data-piece="'+key+'" aria-label="'+es(label)+'" title="'+es(label)+
      '" aria-pressed="'+(key===selected)+'" style="left:'+p.x+'%;top:'+p.y+'%">'+number+
      (caption?'<span>'+es(caption)+'</span>':"")+'</button>';
  }
  function tokens(d=draft()){
    return arrows(d)+d.spots.map((s,i)=>{
      if(!s.player)return "";
      const text=name(s.player),n=number(s.player) || "–";
      const photo=draft().photos && S.players.find(x=>x.id===s.player.id)?.avatar;
      const face=photo?`<img alt="" src="${photo}"><b>${n}</b>`:n;
      return token("p"+i,s,face,text.trim().split(/\s+/)[0],n+" · "+text,(s.player.gk?"keeper":"own")+(plays[d.kind]?" set-piece":""));
    }).join("")+d.rivals.map((r,i)=>token("r"+i,r,i+1,"","Соперник "+(i+1),"rival")).join("")+
      token("ball",d.ball,ic("ball"),"","Мяч","football");
  }
  function info(){
    if(drawing)return `<strong>${drawing.from?"Укажите конец стрелки":"Укажите начало стрелки на поле"}</strong>${button("cancel","Отмена")}`;
    const saved=active();
    let detail="Перетаскивайте фишки и мяч по полю";
    if(selected==="ball")detail="Мяч";
    else if(selected){
      const s=locate(selected);
      const label=s.player?name(s.player):"Соперник "+(Number(selected.slice(1))+1);
      detail='<strong>'+es(label)+'</strong>'+button("remove",s.player?"На скамейку":"Убрать","x")+
        (s.player?button("swap","Заменить"):"");
    }
    return '<span>'+es(saved?.name || "Черновик")+' · '+title(draft().kind)+'</span><div>'+detail+'</div>';
  }
  let replacing=false;
  function roster(query){
    const d=draft(),term=query.trim().toLowerCase(),on=d.spots.filter(s=>s.player).map(s=>s.player);
    const bench=(d.pool || S.players).filter(p=>!on.some(x=>x.id===p.id));
    const swap=selected?.startsWith("p") && (replacing || on.length===d.spots.length);
    const section=(title,rows,placed)=>{
      const filtered=rows.filter(p=>name(p).toLowerCase().includes(term) || String(number(p) || "").includes(term.replace(/^№/,"")));
      if(!filtered.length)return "";
      return `<h4>${title} · ${filtered.length}</h4>`+filtered.map(p=>{
        const action=placed?"На скамейку":swap?"Вместо "+name(locate(selected).player):"На поле";
        return `<button data-member="${p.id}" aria-label="${es(action+" · "+name(p))}" aria-pressed="${placed}">
          <b class="${p.gk?"keeper":"own"}">${number(p) || (p.gk?"ВР":"–")}</b><span>${es(name(p))}</span>
          ${!placed && swap?'<small>Замена ↔</small>':ic(placed?"check":"plus","i s")}</button>`;
      }).join("");
    };
    return (section("Скамейка",bench,false)+section("На поле",on,true)) ||
      '<p class="sub">'+(term?"Игрок не найден":"Состав пуст")+'</p>';
  }
  function selection(key){
    replacing=false;
    selected=key;
    $$("#tField [data-piece]").forEach(el=>el.setAttribute("aria-pressed",el.dataset.piece===key));
    $("#tInfo").innerHTML=info();
    $("#tRoster").innerHTML=roster($("#tSearch").value);
  }
  function refresh(){
    drawing=null;
    $("#tactics").style.cssText=kit(draft());
    $("#tTools").innerHTML=tools();
    $("#tField").innerHTML=pitch()+tokens();
    $("#tCount").textContent=count(draft())+" / "+draft().spots.length;
    selection(selected);
    return save();
  }
  function toggleMember(id){
    const d=draft(),p=(d.pool || S.players).find(x=>x.id===id);
    const placed=d.spots.find(s=>s.player?.id===id);
    if(placed){
      delete placed.player;
      selected=null;
    }else{
      let i=replacing?Number(selected.slice(1)):d.spots.findIndex((s,j)=>!s.player && (p.gk?j===0:j>0));
      if(i<0)i=d.spots.findIndex(s=>!s.player);
      if(i<0){
        if(!selected?.startsWith("p"))return toast("Выберите фишку на поле для замены","info");
        i=Number(selected.slice(1));
      }
      d.spots[i].player=player(p);
      selected="p"+i;
    }
    refresh();
  }
  function addRival(){
    const d=draft();
    if(d.rivals.length===d.spots.length)return toast("Все соперники уже на поле","info");
    const pieces=[...d.spots.filter(s=>s.player),...d.rivals,d.ball];
    let best,clearance=-1;
    for(const x of [91,72,60,48,35,18]){
      for(const y of [50,25,75,12,88]){
        const gap=Math.min(...pieces.map(p=>Math.hypot((p.x-x)*1.54,p.y-y)));
        if(gap>clearance){best={x,y};clearance=gap}
      }
    }
    selected="r"+d.rivals.length;
    d.rivals.push(best);
    refresh();
  }
  function remove(){
    if(selected?.startsWith("p"))delete locate(selected).player;
    else if(selected?.startsWith("r"))draft().rivals.splice(Number(selected.slice(1)),1);
    else return;
    selected=null;
    refresh();
  }
  function closeButton(){
    return '<button type="button" class="ib" data-a="mclose" aria-label="Закрыть">'+ic("x")+'</button>';
  }
  function choose(play){
    const size=draft().spots.length,kinds=play?Object.keys(plays):formats[size];
    modal('<div class="t-bar"><h3>'+(play?"Стандартные положения":"Расстановки")+'</h3>'+closeButton()+'</div>'+
      '<p class="ms">Выбранные игроки сохранятся. Их позиции и положение мяча изменятся.</p>'+
      '<div class="t-presets">'+kinds.map(k=>'<button data-preset="'+k+'" aria-pressed="'+(k===draft().kind)+'">'+
        '<div>'+pitch()+positions(k,size).map(p=>'<i style="left:'+p.x+'%;top:'+p.y+'%"></i>').join("")+
        (play?'<i class="t-dot" style="left:'+plays[k][1][0]+'%;top:'+plays[k][1][1]+'%"></i>':"")+
        '</div>'+title(k)+'</button>').join("")+'</div>',true);
  }
  function context(){
    const d=draft(),team=d.teamId ?? defaultTeam();
    modal(`<form id="tContext"><h3>Номера из профиля</h3>
      ${d.pool?'<p class="ms">После применения черновик перейдёт к составу клуба и номерам из профилей. Заявка матча останется без изменений.</p>':""}
      <label class="f">Команда<select name="team" class="in"><option value="">Без команды</option>
      ${Season.teams().map(t=>`<option value="${t.id}" ${t.id===team?"selected":""}>${es(t.name)}</option>`).join("")}</select></label>
      <label class="f">На дату<input type="date" class="in" name="day" required value="${d.date || td()}"></label>
      <p class="ms">Если номер не назначен, на фишке будет прочерк. Для разовых номеров откройте доску из заявки на матч.</p>
      <div class="ma"><button class="btn p">Применить</button></div></form>`);
    // Сначала дожидаемся записи, потом закрываем форму: перезагрузка
    // страницы сразу после применения не должна потерять контекст.
    $("#tContext").onsubmit=async e=>{
      e.preventDefault();
      const f=e.target.elements;
      if(!Season.validDay(f.day.value))return toast("Проверьте дату","err");
      delete d.game;
      delete d.pool;
      d.teamId=f.team.value;
      d.date=f.day.value;
      await refresh();
      mclose();
    };
  }
  function settings(){
    const d=draft(),size=d.spots.length;
    modal(`<form id="tSettings"><h3>Формат и форма</h3>
      <label class="f">Игроков на поле<select class="in" name="format">
      ${sizes.map(n=>`<option value="${n}" ${n===size?"selected":""}>${n}×${n}</option>`).join("")}</select></label>
      <label class="f">Расстановка соперника<select name="opponent" class="in"></select></label>
      <div class="mg"><label>Наша форма<input class="in" type="color" name="home" value="${d.home || "#215ccc"}"></label>
      <label>Соперник<input class="in" type="color" name="away" value="${d.away || "#d93250"}"></label></div>
      <label><input type="checkbox" name="photos" ${d.photos?"checked":""}> Фото из профилей</label>
      <p class="ms">Смена формата сбросит позиции и стрелки. Лишние игроки уйдут на скамейку. Кадры сохранятся.</p>
      <div class="ma"><button class="btn p">Применить</button></div></form>`);
    const form=$("#tSettings"),f=form.elements;
    function options(){
      f.opponent.innerHTML='<option value="">Оставить как есть</option><option value="none">Убрать всех</option>'+
        formats[f.format.value].map(k=>`<option>${k}</option>`).join("");
    }
    options();
    f.format.onchange=options;
    form.onsubmit=async e=>{
      e.preventDefault();
      const n=+f.format.value,kind=f.opponent.value;
      if(n!==size)resize(d,formats[n][0]);
      if(kind)d.rivals=kind==="none"?[]:positions(kind).map(p=>({...p,x:100-p.x}));
      Object.assign(d,{home:f.home.value,away:f.away.value,photos:f.photos.checked});
      selected=null;
      await refresh();
      mclose();
    };
  }
  function arrows(d){
    if(!d.arrows?.length)return "";
    return `<svg class="t-lines" viewBox="0 0 1050 680" aria-hidden="true">${d.arrows.map(a=>{
      const x=a.from.x*10.5,y=a.from.y*6.8,dx=a.to.x*10.5-x,dy=a.to.y*6.8-y;
      const length=Math.hypot(dx,dy),pass=a.type==="pass";
      return `<g transform="translate(${x} ${y}) rotate(${Math.atan2(dy,dx)*180/Math.PI})" color="${pass?"#ffeb57":"white"}">
        <path d="M0 0 H${length-14}" stroke="currentColor" stroke-width="5" ${pass?'stroke-dasharray="14 8"':""}/>
        <path d="M${length} 0 l-22 -11 v22z" fill="currentColor"/></g>`;
    }).join("")}</svg>`;
  }
  function drawAt(e){
    const box=$("#tField").getBoundingClientRect();
    const p={x:cp(100*(e.clientX-box.left)/box.width,0,100),y:cp(100*(e.clientY-box.top)/box.height,0,100)};
    if(!drawing.from){
      drawing.from=p;
      $("#tInfo").innerHTML=info();
      $("#tField").insertAdjacentHTML("beforeend",`<i class="t-start" style="left:${p.x}%;top:${p.y}%"></i>`);
      return;
    }
    if(Math.hypot(drawing.from.x-p.x,drawing.from.y-p.y)<3)return toast("Выберите точку дальше","info");
    (draft().arrows ||= []).push({...drawing,to:p});
    refresh();
  }
  function scene(){
    const {kind,spots,ball,rivals,arrows=[]}=draft();
    return cl({kind,spots,ball,rivals,arrows});
  }
  function frames(){
    const list=draft().frames || [];
    modal(`<div class="t-bar"><h3>Анимация</h3>${closeButton()}</div>
      <p class="ms">Запишите кадр, переместите фишки и запишите следующий. Выбор кадра вернёт его на доску.</p>
      <div class="t-bar">${button("record","Добавить кадр","plus","btn p")}
      ${list.length>1?button("watch","Воспроизвести"):""}</div>
      ${list.map((f,i)=>`<div class="t-entry"><button data-frame="${i}">Кадр ${i+1} · ${title(f.kind)} · ${count(f)} на поле</button>
        <button class="ib dg" data-drop="${i}" aria-label="Удалить кадр ${i+1}">${ic("trash")}</button></div>`).join("")}`);
  }
  function kit(d){
    return `--home:${d.home || "#215ccc"};--away:${d.away || "#d93250"}`;
  }
  async function watch(){
    const d=draft();
    modal(`<div class="t-bar"><strong id="tStep"></strong>${button("frames","К кадрам")}${closeButton()}</div>
      <div id="tPreview" style="${kit(d)}"></div>`,true);
    const field=$("#tPreview");
    let last=new Map();
    for(const [i,f] of d.frames.entries()){
      if(!field.isConnected)return;
      $("#tStep").textContent="Кадр "+(i+1)+" / "+d.frames.length;
      field.innerHTML=pitch()+tokens(f);
      const next=new Map();
      for(const el of field.querySelectorAll("[data-piece]")){
        el.disabled=true;
        const key=el.dataset.piece;
        const id=key[0]==="p"?"own:"+f.spots[+key.slice(1)].player.id:key;
        const pos={left:el.style.left,top:el.style.top};
        if(last.has(id) && !matchMedia("(prefers-reduced-motion: reduce)").matches)
          el.animate([last.get(id),pos],{duration:900,easing:"ease-in-out"});
        next.set(id,pos);
      }
      last=next;
      await new Promise(resolve=>setTimeout(resolve,1400));
    }
    if(field.isConnected)$("#tStep").innerHTML=button("watch","Повторить");
  }
  function library(){
    const list=book().saved;
    const forms=list.filter(s=>!plays[s.board.kind]);
    const standards=list.filter(s=>!!plays[s.board.kind]);
    const row=s=>'<div class="t-entry"><button data-open-board="'+s.id+'"><strong>'+es(s.name)+'</strong><small>'+
      title(s.board.kind)+' · Игроков '+count(s.board)+' · Соперников '+s.board.rivals.length+
      (s.executor?' · Исполнитель: '+es(s.executor):'')+'</small></button>'+
      '<button class="ib dg" data-delete-board="'+s.id+'" aria-label="Удалить '+es(s.name)+'">'+ic("trash")+'</button></div>';
    modal('<div class="t-bar"><h3>Мои схемы</h3>'+closeButton()+'</div>'+
      (list.length?'<p class="ms">Открытие схемы заменит текущий черновик.</p>':
        '<p class="ms">Сохраните расстановку или стандарт, чтобы открыть их здесь.</p>')+
      (forms.length?'<h4>Расстановки</h4>'+forms.map(row).join(""):"")+
      [["Атака","Атака"],["Оборона","Оборона"],["Без метки",""]].map(([label,phase])=>{
        const items=standards.filter(s=>(s.phase||"")===phase);
        if(!items.length)return "";
        return '<h4>'+label+'</h4>'+items.map(row).join("");
      }).join(""));
  }
  function saveDialog(){
    const s=active();
    modal('<form id="tSave"><div class="t-bar"><h3>Сохранить схему</h3>'+closeButton()+'</div>'+
      '<label>Название<input class="in" required maxlength="90" value="'+es(s?.name || title(draft().kind))+'"></label>'+
      '<label>Фаза<select id="tSavePhase"><option value="">—</option><option>Атака</option><option>Оборона</option></select></label>'+
      '<label>Исполнитель<select id="tSaveExec"><option value="">—</option>'+
      S.players.map(p=>'<option>'+es(p.name)+'</option>').join("")+'</select></label>'+
      '<div class="ma"><button type="submit" class="btn p">'+(s?"Обновить":"Сохранить")+'</button>'+
      (s?'<button type="submit" value="copy" class="btn">Сохранить как новую</button>':"")+'</div></form>');
    const phase=s?.phase||"",exec=s?.executor||"";
    const ph=$("#tSavePhase"),ex=$("#tSaveExec");
    if([...ph.options].some(o=>o.value===es(phase)))ph.value=es(phase);
    if([...ex.options].some(o=>o.value===es(exec)))ex.value=es(exec);
    $("#tSave input").select();
  }
  document.addEventListener("submit",async e=>{
    if(e.target.id!=="tSave")return;
    e.preventDefault();
    const name=$("#tSave input").value.trim();
    if(!name)return toast("Введите название схемы","err");
    const b=book(),current=e.submitter?.value==="copy"?null:active();
    const item={id:current?.id || uid(),name,board:cl(b.draft)};
    const phase=$("#tSavePhase")?.value||"",executor=$("#tSaveExec")?.value.trim()||"";
    if(phase)item.phase=phase;else delete item.phase;
    if(executor)item.executor=executor;else delete item.executor;
    if(current){Object.assign(current,item);if(!phase)delete current.phase;if(!executor)delete current.executor;}
    else b.saved.unshift(item);
    b.active=item.id;
    mclose();
    if(await refresh())toast("Схема сохранена");
  });
  document.addEventListener("input",e=>{
    if(e.target.id==="tSearch")$("#tRoster").innerHTML=roster(e.target.value);
  });
  document.addEventListener("click",e=>{
    const frame=e.target.closest("[data-frame],[data-drop]");
    if(frame && $("#tactics")){
      const d=draft();
      if(frame.dataset.drop!==undefined){
        d.frames.splice(+frame.dataset.drop,1);
        refresh();
        return frames();
      }
      const {kind,spots,rivals,ball,arrows=[]}=cl(d.frames[+frame.dataset.frame]);
      Object.assign(d,{kind,spots,rivals,ball,arrows});
      selected=null;
      mclose();
      return refresh();
    }
    const el=e.target.closest("[data-member],[data-tactic],[data-preset],[data-open-board],[data-delete-board]");
    if(!el || !$("#tactics"))return;
    const {member,tactic,preset:kind,openBoard,deleteBoard}=el.dataset;
    const b=book(),d=draft();
    if(member)return toggleMember(member);
    if(kind)return preset(kind);
    if(openBoard){
      b.active=openBoard;
      b.draft=cl(active().board);
      mclose();
      selected=null;
      refresh();
      return;
    }
    if(deleteBoard){
      const item=b.saved.find(s=>s.id===deleteBoard);
      conf("Удалить схему?",item.name,"Удалить",()=>{
        b.saved=b.saved.filter(s=>s!==item);
        if(b.active===item.id)b.active=null;
        refresh();
        library();
      });
      return;
    }
    switch(tactic){
      case "context":return context();
      case "settings":return settings();
      case "frames":return frames();
      case "record":
        (d.frames ||= []).push(scene());
        mclose();
        refresh();
        return toast("Кадр добавлен");
      case "watch":return watch();
      case "arrows":
        return modal(`<h3>Стрелки</h3><p class="ms">Выберите тип, затем коснитесь начала и конца на поле.</p>
          <div class="t-actions">${button("run","Перемещение →")}${button("pass","Передача ⇢")}
          ${d.arrows?.length?button("undoLine","Убрать последнюю"):""}</div>`);
      case "run":case "pass":
        mclose();
        refresh();
        drawing={type:tactic};
        selection(null);
        return;
      case "undoLine":
        d.arrows.pop();
        mclose();
        return refresh();
      case "cancel":return refresh();
      case "swap":
        replacing=true;
        $("#tSearch").value="";
        $("#tRoster").innerHTML=roster("");
        $("#tRoster").scrollTop=0;
        $("#tSearch").focus();
        return;
      case "formation":return choose(false);
      case "play":return choose(true);
      case "save":return saveDialog();
      case "empty":
        d.spots=d.spots.map(s=>({...s,player:undefined}));
        delete d.frames;
        d.arrows=[];
        selected=null;
        mclose();
        return refresh();
      case "library":return library();
      case "rival":return addRival();
      case "remove":return remove();
      case "mirror":
        for(const point of [...d.spots,...d.rivals,d.ball,...(d.arrows || []).flatMap(a=>[a.from,a.to])])point.y=100-point.y;
        refresh();
        break;
      case "clear":
        conf("Убрать всех с поля?","Сохранённые схемы останутся в библиотеке.","Убрать",()=>{
          d.spots.forEach(s=>delete s.player);
          d.rivals=[];
          d.arrows=[];
          selected=null;
          refresh();
        });
        break;
    }
  });

  // Не перерисовываем поле во время жеста, иначе теряется захват указателя.
  function move(el,p,x,y){
    const margin=el.dataset.piece==="ball"?2:3;
    p.x=cp(x,margin,100-margin);
    p.y=cp(y,margin,100-margin);
    el.style.left=p.x+"%";
    el.style.top=p.y+"%";
    el.classList.toggle('high-label',p.y>89);
  }
  document.addEventListener("pointerdown",e=>{
    if(drawing && e.target.closest("#tField") && e.isPrimary && e.button===0){
      e.preventDefault();
      return drawAt(e);
    }
    const el=e.target.closest("#tField [data-piece]");
    if(!el || !e.isPrimary || e.button!==0)return;
    selection(el.dataset.piece);
    const p=locate(selected),{x,y}=p,box=$("#tField").getBoundingClientRect();
    el.setPointerCapture(e.pointerId);
    el.onpointermove=ev=>{
      if(ev.pointerId===e.pointerId)
        move(el,p,x+(ev.clientX-e.clientX)*100/box.width,y+(ev.clientY-e.clientY)*100/box.height);
    };
    el.onlostpointercapture=ev=>{
      if(ev.pointerId!==e.pointerId)return;
      el.onpointermove=el.onlostpointercapture=null;
      if(x!==p.x || y!==p.y)save();
    };
  });
  document.addEventListener("keydown",e=>{
    const el=e.target.closest("#tField [data-piece]");
    if(!el || $("#modal").children.length)return;
    const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(!Object.hasOwn(arrows,e.key) && !["Delete","Enter"," "].includes(e.key))return;
    e.preventDefault();
    selection(el.dataset.piece);
    if(e.key==="Delete")return remove();
    if(!arrows[e.key])return;
    const p=locate(selected),[dx,dy]=arrows[e.key];
    move(el,p,p.x+dx,p.y+dy);
    autos();
  });
  return {view,tabs,valid,fromRoster,fromMatch,formations};
})();
