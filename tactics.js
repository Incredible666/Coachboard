/* Тактическая доска. Позиции в процентах от поля, номер — индекс позиции + 1.
   У каждого шаблона своя копия расстановки, включая имена на момент сохранения. */
"use strict";
const Tactics=(()=>{
  const formations=["4-4-2","4-3-3","4-2-3-1","3-5-2","4-5-1","3-4-3","4-3-2-1","4-3-1-2","3-4-2-1","3-4-1-2"];
  const plays={
    corner:["Угловой",[97,3],[[8,50],[37,32],[42,57],[63,26],[67,73],[76,45],[85,34],[89,57],[82,67],[91,44],[91,10]]],
    free:["Штрафной",[73,38],[[8,50],[35,35],[38,63],[56,50],[62,75],[67,29],[68,43],[80,20],[82,45],[84,58],[82,75]]],
    throw:["Аут",[65,3],[[8,50],[28,29],[27,64],[41,80],[58,38],[50,15],[65,9],[77,17],[70,55],[81,38],[76,76]]],
    penalty:["Пенальти",[87,50],[[8,50],[30,29],[30,71],[49,40],[49,60],[71,17],[73,30],[72,69],[80,50],[62,50],[73,82]]],
    goal:["От ворот",[8,42],[[7,53],[18,12],[15,32],[15,65],[18,85],[31,33],[28,51],[31,70],[48,16],[54,50],[48,83]]],
    kickoff:["С центра поля",[50,50],[[8,50],[19,16],[18,38],[18,62],[19,84],[30,24],[31,50],[30,76],[45,14],[45,50],[45,85]]]
  };
  const xy=([x,y])=>({x,y});
  function positions(kind){
    if(Object.hasOwn(plays,kind))return plays[kind][2].map(xy);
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
    return {kind:"4-3-3",spots,rivals:[],ball:xy([50,50])};
  }
  function fromRoster(){
    const members=S.players.filter(p=>Object.hasOwn(U.sel,p.id));
    if(members.length>11)return toast("Выберите до 11 игроков","info");
    function start(){
      S.club.tactics={draft:initial(members),saved:book()?.saved || [],active:null};
      U.sel={};
      save();
      location.hash="#club/tactics";
    }
    if(book())conf("Новая расстановка","Заменить черновик? Сохранённые схемы останутся в библиотеке.","На доску",start);
    else start();
  }
  function validDraft(d){
    const point=p=>isRecord(p) && [p.x,p.y].every(v=>Number.isFinite(v) && v>=0 && v<=100);
    if(!isRecord(d) || typeof d.kind!=="string" || !(formations.includes(d.kind) || Object.hasOwn(plays,d.kind)) ||
       !point(d.ball) || !Array.isArray(d.spots) || d.spots.length!==11 ||
       !Array.isArray(d.rivals) || d.rivals.length>11 || !d.rivals.every(point))return false;
    if(!d.spots.every(point))return false;
    const people=d.spots.filter(s=>s.player!==undefined).map(s=>s.player);
    return validCollection(people,p=>typeof p.name==="string" && typeof p.gk==="boolean");
  }
  function valid(data){
    return data===undefined || (isRecord(data) && validDraft(data.draft) &&
      validCollection(data.saved,s=>typeof s.name==="string" && validDraft(s.board)) &&
      (data.active===null || data.saved.some(s=>s.id===data.active)));
  }
  const book=()=>S.club.tactics;
  const draft=()=>book().draft;
  const active=()=>book().saved.find(s=>s.id===book().active);
  const title=kind=>plays[kind]?.[0] || kind;
  const count=d=>d.spots.filter(s=>s.player).length;
  function preset(kind){
    const d=draft();
    d.kind=kind;
    positions(kind).forEach((point,i)=>Object.assign(d.spots[i],point));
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
  let selected=null;
  function view(){
    selected=null;
    if(!book())S.club.tactics={draft:initial(),saved:[],active:null};
    return '<section id="tactics"><div class="t-bar">'+tabs(true)+
      '<div class="t-actions">'+button("library","Мои схемы","folder","btn")+button("save","Сохранить","check","btn p")+'</div></div>'+
      '<div class="t-layout"><div class="t-main"><div class="t-tools" id="tTools">'+tools()+'</div>'+
      '<div id="tField" aria-label="Футбольное поле">'+pitch()+tokens()+'</div>'+
      '<div id="tInfo">'+info()+'</div></div>'+
      '<aside class="pn t-side"><div class="t-bar"><strong>Состав</strong><b id="tCount">'+count(draft())+' / 11</b></div>'+
      '<input type="search" class="in" id="tSearch" aria-label="Поиск игрока" placeholder="Найти игрока">'+
      '<div id="tRoster">'+roster("")+'</div>'+button("clear","Убрать всех с поля","clear","btn sm gh")+
      '</aside></div></section>';
  }
  function tools(){
    const d=draft();
    return button("formation",formations.includes(d.kind)?d.kind:"Расстановка","pitch")+
      button("play",plays[d.kind]?title(d.kind):"Стандарты","mark")+
      button("rival","Соперник","plus")+button("mirror","Сменить фланг","rot");
  }
  function name(p){return String(S.players.find(x=>x.id===p.id)?.name || p.name)}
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
  function tokens(){
    const d=draft();
    return d.spots.map((s,i)=>{
      if(!s.player)return "";
      const text=name(s.player);
      return token("p"+i,s,i+1,text.trim().split(/\s+/)[0],(i+1)+" · "+text,(s.player.gk?"keeper":"own")+(plays[d.kind]?" set-piece":""));
    }).join("")+d.rivals.map((r,i)=>token("r"+i,r,i+1,"","Соперник "+(i+1),"rival")).join("")+
      token("ball",d.ball,ic("ball"),"","Мяч","football");
  }
  function info(){
    const saved=active();
    let detail="Перетаскивайте фишки и мяч по полю";
    if(selected==="ball")detail="Мяч";
    else if(selected){
      const s=locate(selected);
      const label=s.player?name(s.player):"Соперник "+(Number(selected.slice(1))+1);
      detail='<strong>'+es(label)+'</strong>'+button("remove","Убрать","x");
    }
    return '<span>'+es(saved?.name || "Черновик")+' · '+title(draft().kind)+'</span><div>'+detail+'</div>';
  }
  function roster(query){
    const spots=draft().spots;
    const term=query.trim().toLowerCase();
    const list=S.players.filter(p=>String(p.name || "").toLowerCase().includes(term));
    return list.sort((a,b)=>Number(b.gk)-Number(a.gk)).map(p=>{
      const i=spots.findIndex(s=>s.player?.id===p.id),on=i>=0;
      const swap=!on && selected?.startsWith("p") && count(draft())===11;
      const action=on?"Убрать":swap?"Заменить №"+(Number(selected.slice(1))+1)+" на":"Добавить";
      return '<button data-member="'+p.id+'" aria-label="'+action+' '+es(p.name)+'" aria-pressed="'+on+'">'+
        '<b class="'+(p.gk?"keeper":"own")+'">'+(on?i+1:p.gk?"ВР":"–")+'</b><span>'+es(p.name||"Без имени")+
        '</span>'+(swap?'<small>↔ '+(Number(selected.slice(1))+1)+'</small>':ic(on?"check":"plus","i s"))+'</button>';
    }).join("") || '<p class="sub">'+(S.players.length?"Игрок не найден":'Добавьте игроков во вкладке «Игроки»')+'</p>';
  }
  function selection(key){
    selected=key;
    $$("#tField [data-piece]").forEach(el=>el.setAttribute("aria-pressed",el.dataset.piece===key));
    $("#tInfo").innerHTML=info();
    $("#tRoster").innerHTML=roster($("#tSearch").value);
  }
  function refresh(){
    $("#tTools").innerHTML=tools();
    $("#tField").innerHTML=pitch()+tokens();
    $("#tCount").textContent=count(draft())+" / 11";
    selection(selected);
    return save();
  }
  function toggleMember(id){
    const d=draft(),p=S.players.find(x=>x.id===id);
    const placed=d.spots.find(s=>s.player?.id===id);
    if(placed){
      delete placed.player;
      selected=null;
    }else{
      let i=d.spots.findIndex((s,j)=>!s.player && (p.gk?j===0:j>0));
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
    if(d.rivals.length===11)return toast("На поле уже 11 соперников","info");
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
    const kinds=play?Object.keys(plays):formations;
    modal('<div class="t-bar"><h3>'+(play?"Стандартные положения":"Расстановки")+'</h3>'+closeButton()+'</div>'+
      '<p class="ms">Выбранные игроки сохранятся. Их позиции и положение мяча изменятся.</p>'+
      '<div class="t-presets">'+kinds.map(k=>'<button data-preset="'+k+'" aria-pressed="'+(k===draft().kind)+'">'+
        '<div>'+pitch()+positions(k).map(p=>'<i style="left:'+p.x+'%;top:'+p.y+'%"></i>').join("")+
        (play?'<i class="t-dot" style="left:'+plays[k][1][0]+'%;top:'+plays[k][1][1]+'%"></i>':"")+
        '</div>'+title(k)+'</button>').join("")+'</div>',true);
  }
  function library(){
    const list=book().saved;
    modal('<div class="t-bar"><h3>Мои схемы</h3>'+closeButton()+'</div>'+
      (list.length?'<p class="ms">Открытие схемы заменит текущий черновик.</p>':
        '<p class="ms">Сохраните расстановку или стандарт, чтобы открыть их здесь.</p>')+
      [false,true].map(play=>{
        const items=list.filter(s=>!!plays[s.board.kind]===play);
        if(!items.length)return "";
        return '<h4>'+(play?"Стандарты":"Расстановки")+'</h4>'+items.map(s=>
          '<div class="t-entry"><button data-open-board="'+s.id+'"><strong>'+es(s.name)+'</strong><small>'+
          title(s.board.kind)+' · Игроков '+count(s.board)+' · Соперников '+s.board.rivals.length+'</small></button>'+
          '<button class="ib dg" data-delete-board="'+s.id+'" aria-label="Удалить '+es(s.name)+'">'+ic("trash")+'</button></div>').join("");
      }).join(""));
  }
  function saveDialog(){
    const s=active();
    modal('<form id="tSave"><div class="t-bar"><h3>Сохранить схему</h3>'+closeButton()+'</div>'+
      '<label>Название<input class="in" required maxlength="90" value="'+es(s?.name || title(draft().kind))+'"></label>'+
      '<div class="ma"><button type="submit" class="btn p">'+(s?"Обновить":"Сохранить")+'</button>'+
      (s?'<button type="submit" value="copy" class="btn">Сохранить как новую</button>':"")+'</div></form>');
    $("#tSave input").select();
  }
  document.addEventListener("submit",async e=>{
    if(e.target.id!=="tSave")return;
    e.preventDefault();
    const name=$("#tSave input").value.trim();
    if(!name)return toast("Введите название схемы","err");
    const b=book(),current=e.submitter?.value==="copy"?null:active();
    const item={id:current?.id || uid(),name,board:cl(b.draft)};
    if(current)Object.assign(current,item);
    else b.saved.unshift(item);
    b.active=item.id;
    mclose();
    if(await refresh())toast("Схема сохранена");
  });
  document.addEventListener("input",e=>{
    if(e.target.id==="tSearch")$("#tRoster").innerHTML=roster(e.target.value);
  });
  document.addEventListener("click",e=>{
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
      case "formation":return choose(false);
      case "play":return choose(true);
      case "save":return saveDialog();
      case "library":return library();
      case "rival":return addRival();
      case "remove":return remove();
      case "mirror":
        for(const point of [...d.spots,...d.rivals,d.ball])point.y=100-point.y;
        refresh();
        break;
      case "clear":
        conf("Убрать всех с поля?","Сохранённые схемы останутся в библиотеке.","Убрать",()=>{
          d.spots.forEach(s=>delete s.player);
          d.rivals=[];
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
  return {view,tabs,valid,fromRoster,formations};
})();
