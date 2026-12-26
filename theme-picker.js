/* Общий выбор тем. Изменения хранятся в диалоге до нажатия «Сохранить». */
"use strict";
var TopicUI=(()=>{
  const {kinds,labels,facets,caption,fold}=Themes;
  const dialog=$("#themePicker");
  const option=(id,name,active)=>'<option value="'+es(id)+'"'+(id===active?' selected':'')+'>'+es(name)+'</option>';
  const badge=ball=>ball?'<span class="possession" title="'+(ball==="М+"?"С мячом":"Без мяча")+'">'+ball+'</span>':"";

  function summary(record){
    if(!record.themeIds.length)return "";
    return '<div class="topic-summary">'+Object.entries(Themes.grouped(record)).map(([k,text])=>
      text?'<div><b>'+kinds[k]+'</b> · '+es(text)+'</div>':"").join("")+'</div>';
  }

  function taskFields(d){
    const groups=Themes.grouped(d);
    let html="";
    for(const [key,title] of Object.entries(kinds)){
      const note=d.prepTasks[key] || "";
      if(PR && !groups[key] && !note)continue;
      html+='<label class="prep-line"><b>'+title+'</b>'+
        (groups[key]?'<span>'+es(groups[key])+'</span>':"")+
        (PR?(note && groups[key]?" — ":"")+es(note):'<input class="fi l" data-b="s|prepTasks.'+key+'" aria-label="'+title+
          ' задача" placeholder="'+(groups[key]?"Уточнить задачу":"Задача")+'" value="'+es(note)+'">')+'</label>';
    }
    // Свободные задачи из прежних бланков не относим к виду подготовки без решения тренера.
    if(!PR)html+='<details class="free-tasks"'+(d.tasks.some(Boolean)?" open":"")+'><summary>Общие задачи</summary>';
    d.tasks.forEach((text,i)=>{
      if(text || !PR){
        html+='<div class="prep-line"><b>Общая '+(i+1)+'</b>'+F(text,"s|task"+i,0,0,1)+'</div>';
      }
    });
    return html+(PR?"":"</details>");
  }

  function panel(list,record){
    const count=record.themeIds.length;
    return '<section class="topic-panel"><div class="topic-head"><strong>'+ic("mark","i s")+labels[list]+
      (count?' <span class="tg">'+count+'</span>':"")+'</strong>'+
      '<button class="btn sm" data-a="topics" data-list="'+list+'" data-id="'+(record.id||"")+'">'+
      ic(count?"edit":"plus","i s")+(count?"Изменить темы":"Выбрать темы")+'</button></div>'+summary(record)+'</section>';
  }

  function annual(){
    const year=new Date().getFullYear();
    const ages=S.club.ages.length?S.club.ages:["Все возрасты"];
    return '<div class="vh"><div><div class="ab"></div><h2>Годовой план</h2>'+
      '<div class="sub">Темы подготовки по годам и возрастным группам</div></div></div>'+
      '<div class="pn annual-new"><div class="f"><label for="planYear">Год</label>'+
      '<input class="in" type="number" id="planYear" min="1000" max="9999" required value="'+year+'"></div>'+
      '<div class="f"><label for="planAge">Возраст</label><select class="in" id="planAge">'+
      ages.map(a=>option(a,a,"U12")).join("")+'</select></div>'+
      '<button class="btn p" data-a="annualAdd">'+ic("plus","i s")+'Создать план</button></div>'+
      (S.annual.length?S.annual.slice().sort((a,b)=>b.year-a.year).map(p=>
        '<article class="pn"><div class="topic-head"><h3>'+p.year+' · '+es(p.age)+'</h3>'+
        '<button class="ib dg" data-a="annualDel" data-id="'+p.id+'" aria-label="Удалить годовой план">'+
        ic("trash","i s")+'</button></div>'+panel("annual",p)+'</article>').join(""):
        '<div class="empty">'+ic("calendar","i x")+'<b>Добавьте первый годовой план</b>Выберите год и возраст группы.</div>');
  }

  function addPlan(){
    if(!$("#planYear").reportValidity())return;
    const age=$("#planAge").value,year=Number($("#planYear").value);
    const old=S.annual.find(a=>a.year===year && a.age===age);
    if(old){open("annual",old.id);return}
    const plan={id:uid(),year,age,themeIds:[],upd:Date.now()};
    S.annual.unshift(plan);
    save();render(1);
    open("annual",plan.id);
  }

  function removePlan(id){
    const plan=S.annual.find(p=>p.id===id);
    conf("Удалить годовой план?",plan.year+" · "+plan.age+". Темы в справочнике сохранятся.","Удалить",()=>{
      const i=S.annual.indexOf(plan);
      if(i<0)return;
      S.annual.splice(i,1);
      save();render(1);
      undot("План удалён",()=>S.annual.splice(i,0,plan));
    });
  }

  // Нумерация зон одинакова при атаке и обороне.
  function pitch(theme){
    const detail=facets.get(theme.id);
    const zones=detail.zone.match(/[123]/g).map(Number);
    const start=zones[0],end=zones[1] || start;
    const sign=theme.parentId==="attack"?1:-1;
    const x1=100*start-20-sign*22,x2=100*end-20+sign*22;
    const flank=detail.side==="по флангу";
    const color=sign===1?"#b5f461":"#7ddcff";
    const arrow=y=>'<path d="M'+x1+' '+y+'H'+x2+'m'+(-8*sign)+' -6L'+x2+' '+y+'l'+(-8*sign)+' 6" fill="none" stroke="'+color+'" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>';
    return '<svg class="topic-pitch" viewBox="0 0 360 164" aria-hidden="true">'+
      '<rect x="30" y="24" width="300" height="132" fill="#163a2b"/>'+
      zones.map(n=>'<rect x="'+(n*100-70)+'" y="24" width="100" height="132" fill="'+color+'" opacity=".15"/>').join("")+
      '<g fill="none" stroke="#bad8ca" opacity=".66"><rect x="30" y="24" width="300" height="132"/>'+
      '<path d="M180 24v132M30 54h39v72H30M330 54h-39v72h39M30 73h12v34H30M330 73h-12v34h12M30 81h-6v18h6M330 81h6v18h-6"/>'+
      '<circle cx="180" cy="90" r="20"/><path d="M130 24v132M230 24v132" stroke-dasharray="4 4"/></g>'+
      [1,2,3].map(n=>'<text x="'+(100*n-20)+'" y="15" font-size="12" font-weight="700" fill="'+
        (zones.includes(n)?color:"#98b9ad")+'" text-anchor="middle">Зона '+n+'</text>').join("")+
      (flank?arrow(40)+arrow(140):arrow(90))+'</svg>';
  }

  function open(list,id){
    const source=S,manage=list==="catalog";
    const target=manage?null:list==="draft"?U.draft:S[list].find(r=>r.id===id);
    const items=S.club.themes.slice(),map=Themes.index(items);
    const picked=new Set(target?.themeIds || []);
    const first=map.get([...picked][0]);
    let kind=first?.kind || "tactical", category=kind==="tactical"?"attack":"", ball="",filters={};
    function root(t){while(t.parentId)t=map.get(t.parentId);return t}
    if(first){
      category=root(first).id;
      filters={...facets.get(first.id)};
    }
    dialog.innerHTML='<div class="topic-head"><h2 id="topicTitle">'+labels[list]+'</h2>'+
      '<button class="ib" data-cmd="cancel" aria-label="Закрыть">'+ic("x")+'</button></div>'+
      '<div class="topic-search"><div class="sr">'+ic("search")+
      '<input class="in" type="search" id="topicSearch" placeholder="Поиск по всем темам" aria-label="Поиск по всем темам"></div>'+
      '<div id="ballFilter" aria-label="Владение мячом"></div></div>'+
      '<div class="topic-body"><div id="topicKinds"></div><div class="topic-main">'+
      '<div id="topicControls"></div><div id="topicResults"></div></div></div>'+
      '<div id="topicChosen"></div><div class="topic-actions">'+
      '<button class="btn gh" data-cmd="cancel">Отмена</button>'+
      '<button class="btn p" data-cmd="apply">'+ic("check","i s")+'Сохранить</button></div>';

    const search=$("#topicSearch"),controls=$("#topicControls"),results=$("#topicResults");
    function controlsFor(rows){
      const names={action:"Действие",zone:"Зона",side:"Направление",speed:"Темп атаки"};
      const fields=[];
      for(const [key,label] of Object.entries(names)){
        const values=[...new Set(rows.map(t=>facets.get(t.id)?.[key]).filter(Boolean))];
        if(!values.length)continue;
        if(!values.includes(filters[key]))filters[key]=values[0];
        fields.push('<label>'+label+'<select class="in" data-filter="'+key+'"'+
          (values.length===1?" disabled":"")+'>'+values.map(v=>option(v,v,filters[key])).join("")+'</select></label>');
        rows=rows.filter(t=>facets.get(t.id)[key]===filters[key]);
      }
      if(fields.length)controls.insertAdjacentHTML("beforeend",'<div class="topic-fields">'+fields.join("")+'</div>');
      return rows;
    }
    function row(t,showKind){
      const selected=picked.has(t.id);
      const name=caption(t,map);
      const label='<span class="topic-name">'+(showKind?'<small>'+kinds[t.kind]+'</small>':"")+es(name)+'</span>'+badge(t.ball);
      const button=manage?label:'<label><input type="checkbox" class="ck" value="'+t.id+'"'+(selected?" checked":"")+'>'+label+'</label>';
      return '<div class="topic-row">'+button+(!facets.has(t.id)?
        '<button class="ib" data-cmd="child" data-key="'+t.id+'" title="Добавить подтему" aria-label="Добавить подтему к '+es(name)+'">'+ic("plus","i s")+'</button>':"")+'</div>';
    }
    function selection(){
      const chosen=$("#topicChosen");
      if(manage){
        const added=items.length-S.club.themes.length;
        chosen.textContent=added?"Новых тем — "+added:"Добавляйте темы и подтемы для всей команды.";
        return;
      }
      chosen.innerHTML='<b>Выбрано · '+picked.size+'</b>'+[...picked].map(id=>{
        const t=map.get(id);
        return '<button data-cmd="remove" data-key="'+id+'" title="Убрать тему">'+
          es(caption(t,map))+badge(t.ball)+ic("x","i s")+'</button>';
      }).join("");
    }

    function draw(){
      const query=fold(search.value);
      controls.parentNode.scrollTop=0;
      $("#topicKinds").innerHTML=Object.entries(kinds).map(([k,title])=>
        '<button data-cmd="kind" data-key="'+k+'" aria-pressed="'+(k===kind && !query)+'">'+title+'</button>').join("");
      $("#ballFilter").innerHTML=["","М+","М-"].map(b=>'<button class="chip'+(ball===b?' on':'')+
        '" data-cmd="ball" data-key="'+b+'" aria-pressed="'+(ball===b)+'" title="'+
        (b?b==="М+"?"С мячом":"Без мяча":"Любое владение")+'">'+(b||"Все")+'</button>').join("");
      const available=items.filter(t=>!ball || t.ball===ball);
      const roots=items.filter(t=>t.kind===kind && !t.parentId && (!ball || !t.ball || t.ball===ball));
      controls.innerHTML='<div class="topic-head">'+(query?'<strong>Поиск по справочнику</strong>':
        '<select id="topicCategory" class="in" aria-label="Категория">'+option("","Все категории",category)+
        roots.map(t=>option(t.id,t.name,category)).join("")+'</select>')+
        '<button class="btn sm" data-cmd="new">'+ic("plus","i s")+'Своя тема</button></div>';
      let rows;
      if(query){
        const words=query.split(" ");
        rows=available.filter(t=>{
          const text=Themes.searchText(t,map);
          return words.every(w=>text.includes(w));
        });
      }else{
        rows=available.filter(t=>t.kind===kind && (!category || root(t).id===category));
        if(category){
          const variants=controlsFor(rows.filter(t=>facets.has(t.id)));
          if(variants.length)rows=[...variants,...rows.filter(t=>!facets.has(t.id) && t.id!==category)];
        }
      }
      results.innerHTML=rows.map(t=>row(t,!!query)).join("") || '<p class="topic-muted">Тем не найдено</p>';
      if(!query && ["attack","defence"].includes(category) && rows[0] && facets.has(rows[0].id)){
        results.insertAdjacentHTML("beforeend",pitch(rows[0]));
      }
      results.scrollTop=0;
      selection();
    }

    function create(parent){
      if(parent)kind=parent.kind;
      const parents=items.filter(t=>t.kind===kind && !facets.has(t.id));
      controls.innerHTML='<form id="topicCreate"><strong>'+kinds[kind]+' подготовка</strong>'+
        '<label>Раздел<select class="in" id="topicParent">'+option("","Новая тема",parent?.id||"")+
        parents.map(t=>option(t.id,"Подтема · "+caption(t,map),parent?.id)).join("")+'</select></label>'+
        '<label>Название<input id="topicName" class="in" maxlength="160" required placeholder="Название темы или подтемы"></label>'+
        '<label id="topicFlag">Владение<select class="in" id="customBall">'+
        ["","М+","М-"].map(b=>option(b,b||"Не указано",ball)).join("")+'</select></label>'+
        '<span class="topic-error" role="alert"></span><div class="topic-head">'+
        '<button type="button" class="btn gh" data-cmd="back">Назад</button>'+
        '<button class="btn p" type="submit">'+(manage?"Добавить":"Добавить и выбрать")+'</button></div></form>';
      results.innerHTML="";
      const input=$("#topicName"),parentSelect=$("#topicParent"),flag=$("#customBall");
      function setBall(){
        const p=map.get(parentSelect.value);
        $("#topicFlag").hidden=kind!=="tactical";
        flag.disabled=!!p?.ball;
        flag.value=p?.ball || (p && ["ao","oa"].includes(p.id)?"М+":ball);
        flag.required=!!p && ["ao","oa"].includes(p.id);
      }
      setBall();
      input.value=search.value.slice(0,160);
      input.focus();
      parentSelect.onchange=setBall;
      $("#topicCreate").onsubmit=event=>{
        event.preventDefault();
        const t={id:"custom-"+uid(),name:Themes.clean(input.value),kind,parentId:parentSelect.value||null,
          ball:kind==="tactical"?flag.value:""};
        if(!t.name || items.some(n=>Themes.same(n,t))){
          $(".topic-error").textContent=t.name?"Такое название уже есть в этом разделе.":"Введите название темы.";
          input.focus();
          return;
        }
        items.push(t);map.set(t.id,t);
        if(!manage)picked.add(t.id);
        category=root(t).id;
        filters={};ball="";search.value="";
        draw();
        results.scrollTop=results.scrollHeight;
      };
    }

    search.oninput=draw;
    dialog.onchange=event=>{
      const el=event.target;
      if(el.id==="topicCategory"){category=el.value;filters={};draw();$("#topicCategory").focus()}
      if(el.dataset.filter){
        filters[el.dataset.filter]=el.value;
        draw();
        controls.querySelector('[data-filter="'+el.dataset.filter+'"]').focus();
      }
      if(el.type==="checkbox"){
        if(el.checked)picked.add(el.value);else picked.delete(el.value);
        selection();
      }
    };
    dialog.onclick=async event=>{
      const button=event.target.closest("[data-cmd]");
      if(!button)return;
      const {cmd,key}=button.dataset;
      if(cmd==="cancel"){dialog.close();return}
      if(cmd==="new" || cmd==="child"){create(map.get(key));return}
      if(cmd==="apply"){
        if($("#topicCreate")){$("#topicCreate").requestSubmit();return}
        if(source!==S){dialog.close();toast("Данные обновились. Откройте справочник снова.","err");return}
        const added=items.length!==S.club.themes.length;
        const changes=target && list!=="draft"?{themeIds:[...picked],upd:Date.now()}:null;
        if(added || changes){
          // Окно закрывается только после записи. При ошибке черновик доступен для повтора.
          const next={...S,club:{...S.club,themes:items}};
          if(changes)next[list]=S[list].map(record=>record===target?{...record,...changes}:record);
          if(typeof CB_CLOUD!=="undefined" && CB_CLOUD.cfg().bin)next.updAll=Date.now();
          dialog.inert=true;
          const ok=await persistNow(next);
          dialog.inert=false;
          if(!ok){
            $("#topicChosen").textContent="Не удалось сохранить. Проверьте свободное место и повторите попытку.";
            return;
          }
          if(source!==S){dialog.close();return}
          S.club.themes=items;
          if(changes)Object.assign(target,changes);
          if(typeof CB_CLOUD!=="undefined")CB_CLOUD.queue();
          fst();
        }
        dialog.close();
        if(list==="draft"){
          target.themeIds=[...picked];
          $("#draftThemes").innerHTML=panel(list,target);
        }else render(1);
        return;
      }
      if(cmd==="remove")picked.delete(key);
      if(cmd==="kind"){
        search.value="";kind=key;ball="";category=kind==="tactical"?"attack":"";
        filters={};
      }
      if(cmd==="ball"){
        ball=key;category="";filters={};
        if(ball)kind="tactical";
      }
      draw();
    };
    draw();
    dialog.showModal();
  }
  dialog.oncancel=event=>{if(dialog.inert)event.preventDefault()};
  dialog.onkeydown=event=>event.stopPropagation();
  dialog.onclose=()=>{
    dialog.onclick=dialog.onchange=null;
    dialog.replaceChildren();
  };
  window.addEventListener("hashchange",()=>{if(dialog.open)dialog.close()});
  return {panel,open,summary,taskFields,annual,addPlan,removePlan};
})();
