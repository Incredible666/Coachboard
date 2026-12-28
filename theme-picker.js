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

  function pickLabel(selected){
    return selected?ic("edit","i s")+"Изменить темы":ic("plus","i s")+"Выбрать темы";
  }

  function editTask(field,record,kind){
    const hadText=!!record.prepTasks[kind]?.trim();
    record.prepTasks[kind]=field.value;
    if(hadText!==!!field.value.trim())Priorities.refresh(record,field);
    if(field.value.trim() || !record.themeIds.length)return;
    const map=Themes.index(S.club.themes);
    const ids=record.themeIds.filter(id=>map.get(id).kind!==kind);
    if(ids.length===record.themeIds.length)return;
    record.themeIds=ids;
    field.parentElement.querySelector(".prep-pick").innerHTML=pickLabel(false);
    const button=$(record===U.draft?'#draftThemes [data-a=topics]':'[data-list=docs]');
    const count=button.parentElement.querySelector(".tg");
    if(ids.length)count.textContent=ids.length;
    else{
      count.remove();
      button.innerHTML=pickLabel(false);
    }
  }

  function taskFields(d,draft=false){
    const groups=Themes.grouped(d);
    let html="";
    const order=Themes.taskOrder(d);
    for(const key of order){
      const title=kinds[key],main=key===order[0];
      const text=d.prepTasks[key] || "";
      if(PR){
        if(text.trim())html+='<div class="prep-line"><b>'+(main?"Главная · ":"")+title+'</b><span>'+es(text)+'</span></div>';
        continue;
      }
      const binding=draft?"draft|"+key:"s|prepTasks."+key;
      html+='<div class="prep-line'+(main?' primary-task':'')+'" data-task="'+key+'"><b>'+title+'</b>'+
        '<textarea class="fi l" rows="1" data-b="'+binding+'" aria-label="'+title+
        ' задача" placeholder="Ввести задачу">'+es(text)+'</textarea>'+
        '<button type="button" class="prep-pick" data-a="taskTopics" data-id="'+(d.id||"")+'" data-kind="'+key+
        '" aria-label="'+title+' подготовка — выбрать темы">'+pickLabel(groups[key])+'</button></div>';
    }
    return html;
  }

  // Только тренер знает, к какому виду подготовки относилась свободная запись.
  function transferTasks(d){
    const choices=option("","Оставить на потом","")+Object.entries(kinds).map(([k,title])=>option(k,title)).join("");
    modal('<form id="transferTasks"><h3>Перенести задачи в бланк</h3>'+
      '<p class="ms">Выберите вид подготовки для каждой записи. Текст добавится к уже заполненной задаче.</p>'+
      d.tasks.map((text,i)=>text.trim()?'<label>'+es(text)+'<select class="in" data-index="'+i+'">'+choices+'</select></label>':"").join("")+
      '<div class="ma"><button type="button" class="btn" data-a="mclose">Отмена</button>'+
      '<button class="btn p" type="submit">Перенести</button></div></form>');
    const form=$("#transferTasks");
    form.onsubmit=async event=>{
      event.preventDefault();
      if(form.inert || doc()!==d)return;
      const prepTasks={...d.prepTasks},tasks=d.tasks.slice();
      for(const field of form.querySelectorAll("select")){
        if(!field.value)continue;
        const i=field.dataset.index;
        prepTasks[field.value]=[prepTasks[field.value],tasks[i]].filter(Boolean).join("; ");
        tasks[i]="";
      }
      const changes={prepTasks,tasks,upd:Date.now()};
      form.inert=true;
      const ok=await persistNow({...S,docs:S.docs.map(item=>item===d?{...d,...changes}:item),updAll:changes.upd});
      form.inert=false;
      if(!ok || doc()!==d)return;
      Object.assign(d,changes);
      S.updAll=changes.upd;
      if(typeof CB_CLOUD!=="undefined")CB_CLOUD.queue();
      mclose();
      render(1);
    };
  }

  function panelTitle(list){
    return labels[list==="draft" && U.draft.topicList ? U.draft.topicList : list];
  }

  function panel(list,record){
    const count=record.themeIds.length;
    const draft=list==="draft" && record.topicList==="docs";
    const pending=list==="docs" && record.tasks.filter(t=>t.trim()).length;
    return '<section class="topic-panel"><div class="topic-head"><strong>'+ic("mark","i s")+(draft?"Задачи ТЗ":panelTitle(list))+
      (count?' <span class="tg">'+count+'</span>':"")+'</strong>'+
      (draft || list==="docs"?'<button type="button" class="btn sm" data-a="rankTasks" data-id="'+(record.id||"")+'">Приоритеты</button>':"")+
      (pending?'<button class="btn sm gh" data-a="transferTasks">Перенести прежние задачи ('+pending+')</button>':"")+
      '<button type="button" class="btn sm" data-a="topics" data-list="'+list+'" data-id="'+(record.id||"")+'">'+
      pickLabel(count)+'</button></div>'+
      (draft?taskFields(record,true):list==="docs"?"":summary(record))+'</section>';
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

  function open(list,id,initialKind,context){
    const source=S,manage=list==="catalog";
    const target=manage?null:context?context.edit:list==="draft"?U.draft:S[list].find(r=>r.id===id);
    const items=(context?.edit.items || S.club.themes).slice(),map=Themes.index(items);
    const settings=context?.edit.set || S.set;
    const favorites=new Set(settings.favoriteTopics || []);
    const recent=settings.recentTopics || [];
    const session=context?Themes.taskOrder(context.d).flatMap(k=>context.d.themeIds.filter(id=>map.get(id).kind===k)):[];
    const shortcuts={...(session.length?{session:"Из ТЗ"}:{}),favorite:"Избранные",recent:"Недавние"};
    let shortcut=session.length?"session":"";
    const picked=new Set(target?.themeIds || []);
    const sessionTasks=list==="docs" || (list==="draft" && target.topicList==="docs");
    // У задач ТЗ перемещаем тему только внутри её вида подготовки.
    function previous(id){
      const ids=[...picked],at=ids.indexOf(id);
      for(let i=at-1;i>=0;i--){
        if(!sessionTasks || map.get(ids[i]).kind===map.get(id).kind)return i;
      }
      return -1;
    }
    const first=[...picked].map(id=>map.get(id)).find(t=>!initialKind || t.kind===initialKind);
    let kind=initialKind || first?.kind || "tactical",folder=first?.parentId || null;
    let ball="",filters={...facets.get(first?.id)};
    const children=new Map();
    function register(t){
      if(!children.has(t.parentId))children.set(t.parentId,[]);
      children.get(t.parentId).push(t);
    }
    items.forEach(register);
    function branch(t){
      return (children.get(t.id) || []).length>0;
    }
    function trail(t){
      return Themes.path(t,map).map(n=>n.name).join(" › ");
    }
    dialog.innerHTML='<div class="topic-head"><h2 id="topicTitle">'+panelTitle(list)+'</h2>'+
      '<button class="ib" data-cmd="cancel" aria-label="Закрыть">'+ic("x")+'</button></div>'+
      '<div class="topic-search"><div class="sr">'+ic("search")+
      '<input class="in" type="search" id="topicSearch" placeholder="Поиск по всем темам" aria-label="Поиск по всем темам"></div>'+
      '<div id="ballFilter" aria-label="Владение мячом"></div></div>'+
      '<div class="topic-body"><div id="topicKinds"></div><div class="topic-main">'+
      '<div id="topicControls"></div><div id="topicResults"></div></div></div>'+
      '<div id="topicChosen"></div><div class="topic-actions">'+
      '<button class="btn gh" data-cmd="cancel">Отмена</button>'+
      '<button class="btn p" data-cmd="apply">'+ic("check","i s")+(context?'Применить':'Сохранить')+'</button></div>';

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
    function row(t,searching){
      const name=caption(t,map);
      const label=searching?'<small>'+es([kinds[t.kind],...Themes.path(t,map).slice(0,-1).map(n=>n.name)].join(" › "))+'</small>':"";
      const title='<span class="topic-name">'+label+es(t.name)+'</span>';
      const check=manage?"":'<input type="checkbox" class="ck" value="'+t.id+'" aria-label="Выбрать '+es(name)+'"'+
        (picked.has(t.id)?" checked":"")+'>';
      const open=branch(t);
      const main=open?check+'<button type="button" class="topic-folder" data-cmd="folder" data-key="'+t.id+'">'+
        ic("folder")+title+badge(t.ball)+ic("chevron","i s")+'</button>':
        '<label>'+check+title+badge(t.ball)+'</label>';
      const favorite='<button class="ib topic-star" data-cmd="favorite" data-key="'+t.id+'" aria-pressed="'+favorites.has(t.id)+
        '" aria-label="Избранное · '+es(name)+'" title="Избранное">'+(favorites.has(t.id)?"★":"☆")+'</button>';
      return '<div class="topic-row">'+main+favorite+(!facets.has(t.id)?
        '<button class="ib" data-cmd="child" data-key="'+t.id+'" title="Добавить подтему" aria-label="Добавить подтему к '+es(name)+'">'+ic("plus","i s")+'</button>':"")+'</div>';
    }
    function breadcrumbs(){
      const path=folder?Themes.path(map.get(folder),map):[];
      return '<div class="topic-trail">'+[{id:"",name:"Все темы"},...path].map((node,i)=>
        i===path.length?'<strong>'+es(node.name)+'</strong>':
        '<button data-cmd="folder" data-key="'+node.id+'">'+es(node.name)+'</button>'+ic("chevron","i s")
      ).join("")+'</div>';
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
        const text=es(caption(t,map));
        const up=(sessionTasks || list==="card" || list==="ex") && previous(id)>=0?
          '<button data-cmd="earlier" data-key="'+id+'" aria-label="Повысить приоритет · '+text+'" title="Повысить приоритет">↑</button>':"";
        return '<span class="picked-tag">'+up+'<button data-cmd="remove" data-key="'+id+'" title="Убрать тему">'+
          text+badge(t.ball)+ic("x","i s")+'</button></span>';
      }).join("");
    }

    function draw(){
      const query=fold(search.value);
      controls.parentNode.scrollTop=0;
      $("#topicKinds").innerHTML=Object.entries({...shortcuts,...kinds}).map(([k,title])=>
        '<button data-cmd="kind" data-key="'+k+'" aria-pressed="'+(k===(shortcut || kind) && !query)+'">'+title+'</button>').join("");
      $("#ballFilter").innerHTML=["","М+","М-"].map(b=>'<button class="chip'+(ball===b?' on':'')+
        '" data-cmd="ball" data-key="'+b+'" aria-pressed="'+(ball===b)+'" title="'+
        (b?b==="М+"?"С мячом":"Без мяча":"Любое владение")+'">'+(b||"Все")+'</button>').join("");
      const current=folder && !query && !shortcut?map.get(folder):null;
      controls.innerHTML='<div class="topic-head">'+(query?'<strong>Поиск по справочнику</strong>':shortcut?'<strong>'+shortcuts[shortcut]+'</strong>':breadcrumbs())+
        '<button class="btn sm" data-cmd="new">'+ic("plus","i s")+(current?"Своя подтема":"Своя тема")+'</button></div>';
      let rows;
      if(query){
        const words=query.split(" ");
        rows=items.filter(t=>{
          if(ball && t.ball!==ball)return false;
          const text=Themes.searchText(t,map);
          return words.every(w=>text.includes(w));
        });
      }else if(shortcut){
        const ids=shortcut==="session"?session:shortcut==="favorite"?[...favorites]:recent;
        rows=ids.map(id=>map.get(id)).filter(t=>t && (!ball || t.ball===ball));
      }else{
        // Показываем только ближайший уровень. Фильтр владения оставляет
        // доступ к папкам, если флаг есть хотя бы у одной из подтем.
        const visible=new Set();
        if(ball)for(const t of items){
          if(t.ball===ball)for(const n of Themes.path(t,map))visible.add(n.id);
        }
        rows=(children.get(folder) || []).filter(t=>t.kind===kind && (!ball || visible.has(t.id)));
        const variants=controlsFor(rows.filter(t=>facets.has(t.id)));
        if(variants.length)rows=[...variants,...rows.filter(t=>!facets.has(t.id))];
      }
      results.innerHTML=rows.map(t=>row(t,!!query || !!shortcut)).join("") || '<p class="topic-muted">Тем не найдено</p>';
      if(!query && !shortcut && ["attack","defence"].includes(folder) && rows[0] && facets.has(rows[0].id)){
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
        parents.map(t=>option(t.id,"Подтема · "+trail(t),parent?.id)).join("")+'</select></label>'+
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
        items.push(t);map.set(t.id,t);register(t);
        if(!manage)picked.add(t.id);
        shortcut="";
        folder=t.parentId;
        filters={};ball="";search.value="";
        draw();
        results.scrollTop=results.scrollHeight;
      };
    }

    search.oninput=draw;
    dialog.onchange=event=>{
      const el=event.target;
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
      if(cmd==="earlier"){
        const ids=[...picked],i=ids.indexOf(key),j=previous(key);
        if(j>=0){
          [ids[i],ids[j]]=[ids[j],ids[i]];
          picked.clear();
          ids.forEach(id=>picked.add(id));
          selection();
        }
        return;
      }
      if(cmd==="favorite"){
        if(favorites.has(key))favorites.delete(key);else favorites.add(key);
        if(shortcut==="favorite" && !search.value)draw();
        else{
          button.setAttribute("aria-pressed",favorites.has(key));
          button.textContent=favorites.has(key)?"★":"☆";
        }
        return;
      }
      if(cmd==="new"){create(search.value || shortcut?null:map.get(folder));return}
      if(cmd==="child"){create(map.get(key));return}
      if(cmd==="folder"){
        shortcut="";
        folder=key || null;
        if(folder)kind=map.get(folder).kind;
        search.value="";
        filters={};
      }
      if(cmd==="apply"){
        if($("#topicCreate")){$("#topicCreate").requestSubmit();return}
        if(source!==S){dialog.close();toast("Данные обновились. Откройте справочник снова.","err");return}
        const added=items.length!==S.club.themes.length;
        const selection=sessionTasks?
          Themes.withTopics(target,[...picked],map):{themeIds:[...picked]};
        const set={...settings,favoriteTopics:[...favorites]};
        const fresh=[...picked].filter(id=>!target?.themeIds.includes(id)).reverse();
        if(fresh.length)set.recentTopics=[...new Set([...fresh,...recent])].slice(0,20);
        if(context){
          Object.assign(context.edit,{...selection,items,set});
          dialog.close();
          context.draw();
          return;
        }
        const changes=target && list!=="draft"?{...selection,upd:Date.now()}:null;
        if(added || changes || fresh.length || JSON.stringify(set.favoriteTopics)!==JSON.stringify(settings.favoriteTopics || [])){
          // Окно закрывается только после записи. При ошибке черновик доступен для повтора.
          const next={...S,set,club:{...S.club,themes:items}};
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
          S.set=set;
          if(changes)Object.assign(target,changes);
          if(typeof CB_CLOUD!=="undefined")CB_CLOUD.queue();
          fst();
        }
        dialog.close();
        if(list==="draft"){
          Object.assign(target,selection);
          $("#draftThemes").innerHTML=panel(list,target);
        }else if(list==="ex"){
          $("#libraryTopics").innerHTML=panel(list,target);
        }else render(1);
        return;
      }
      if(cmd==="remove")picked.delete(key);
      if(cmd==="kind"){
        shortcut=Object.hasOwn(shortcuts,key)?key:"";
        if(!shortcut)kind=key;
        search.value="";ball="";folder=null;
        filters={};
      }
      if(cmd==="ball"){
        ball=key;filters={};
        if(ball && kind!=="tactical")folder=null;
        if(folder && map.get(folder).ball && map.get(folder).ball!==ball)folder=null;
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
  return {panel,open,summary,taskFields,editTask,transferTasks};
})();
