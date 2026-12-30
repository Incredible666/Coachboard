/* Общий выбор тем. Изменения хранятся в диалоге до нажатия «Сохранить». */
"use strict";
var TopicUI=(()=>{
  const {kinds,labels,fieldNames,detail,caption,fold}=Themes;
  const dialog=$("#themePicker"),editor=$("#topicEdit");
  function editBox(title,body,submit,onSave,danger=false){
    editor.innerHTML='<form id="topicCreate"><div class="topic-head"><h3 id="topicEditTitle">'+es(title)+'</h3><button type="button" class="ib" aria-label="Закрыть">'+ic("x")+'</button></div>'+body+
      '<span class="topic-error" role="alert"></span><div class="ma">'+
      '<button type="button" class="btn gh" data-cmd="back">Отмена</button>'+
      '<button class="btn '+(danger?"dg":"p")+'" type="submit">'+submit+'</button></div></form>';
    const form=$("#topicCreate");
    for(const button of form.querySelectorAll("button[type=button]"))button.onclick=()=>editor.close();
    form.onsubmit=event=>{
      event.preventDefault();
      const error=onSave();
      if(error){form.querySelector(".topic-error").textContent=error;return}
      editor.close();
    };
    editor.showModal();
  }
  editor.onkeydown=e=>e.stopPropagation();
  editor.onclose=()=>{if(!editor.open)editor.replaceChildren()};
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
      const ok=await persistDraft({...S,docs:S.docs.map(item=>item===d?{...d,...changes}:item),updAll:changes.upd});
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
      (draft?taskFields(record,true):list==="docs" || list==="micro"?"":summary(record))+'</section>';
  }

  // Нумерация зон одинакова при атаке и обороне.
  function pitch(theme){
    const parts=detail(theme);
    if(!/^(в зоне [123]|из зоны [123] в зону [123])$/.test(parts.zone) ||
       !["по центру","по флангу"].includes(parts.side))return "";
    const zones=parts.zone.match(/[123]/g).map(Number);
    const start=zones[0],end=zones[1] || start;
    const sign=theme.parentId==="attack"?1:-1;
    const x1=100*start-20-sign*22,x2=100*end-20+sign*22;
    const flank=parts.side==="по флангу";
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

  function open(list,id,initialKind,context,slot){
    const source=S,manage=list==="catalog";
    const target=manage?null:slot?slot.record:context?context.edit:list==="draft"?U.draft:S[list].find(r=>r.id===id);
    let items=(context?.edit.items || S.club.themes).slice();
    const map=Themes.index(items);
    let changed=false,preview=[];
    const settings=context?.edit.set || S.set;
    let options=(settings.topicOptions || []).slice();
    const favorites=new Set(settings.favoriteTopics || []);
    let recent=settings.recentTopics || [];
    const session=context?Themes.taskOrder(context.d).flatMap(k=>context.d.themeIds.filter(id=>map.get(id).kind===k)):[];
    const shortcuts={...(session.length?{session:"Из ТЗ"}:{}),favorite:"Избранные",recent:"Недавние"};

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
    const children=new Map();
    function register(t){
      if(t.archived)return;
      if(!children.has(t.parentId))children.set(t.parentId,[]);
      children.get(t.parentId).push(t);
    }
    items.forEach(register);
    function branch(t){
      return (children.get(t.id) || []).length>0;
    }
    // Сначала учитываем назначение поля, затем выбор в нём и темы родительского плана.
    // Подсказка открывает нужную ветку, но не отмечает темы за тренера.
    const requested=map.get(slot?.folder);
    const candidates=[...picked,...slot?.defaults || []].map(id=>map.get(id))
      .filter(t=>t && !t.archived && (!initialKind || t.kind===initialKind));
    const first=candidates[0];
    let kind=requested?.kind || initialKind || first?.kind || "tactical";
    let folder=requested?.id || (first && branch(first) && !detail(first)?first.id:first?.parentId || null);
    let ball="",filters=folder===first?.parentId?{...detail(first)}:{};
    let shortcut=session.length && !first?"session":"";
    function trail(t){
      return Themes.path(t,map).map(n=>n.name).join(" › ");
    }
    dialog.innerHTML='<div class="topic-head"><h2 id="topicTitle">'+(slot?.title || panelTitle(list))+'</h2>'+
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
    function addItem(t){
      changed=true;
      items.push(t);
      map.set(t.id,t);
      register(t);
    }
    function materialize(id){
      const t=preview.find(n=>n.id===id);
      if(t && !map.has(id))addItem(t);
    }
    function valuesFor(key){
      const rows=children.get(folder) || [];
      const standard=new Set(rows.filter(t=>Themes.builtin.has(t.id)).map(t=>detail(t)?.[key]).filter(Boolean));
      const values=new Set([...standard,...options.filter(o=>o.parentId===folder && o.key===key).map(o=>o.value)]);
      for(const row of rows)if(row.parts)values.add(row.parts[key]);
      return {standard,values:[...values]};
    }
    function controlsFor(rows){
      const keys=Themes.fieldKeys(folder);
      if(!keys.length)return rows;
      const fields=[];
      for(const key of keys){
        const {standard,values}=valuesFor(key);
        const fixed=key==="zone" && Themes.finishZone(folder,filters.action);
        const choices=fixed?[fixed]:values;
        if(!choices.includes(filters[key]))filters[key]=choices[0];
        const label=fieldNames[key],custom=!standard.has(filters[key]);
        fields.push('<div class="topic-field"><label for="field-'+key+'">'+label+'</label><div>'+
          '<select class="in" id="field-'+key+'" data-filter="'+key+'"'+(fixed?' disabled':'')+'>'+
          choices.map(v=>option(v,v,filters[key])).join("")+'</select>'+
          (fixed?"":'<button class="ib" data-cmd="option" data-key="'+key+'" title="Добавить вариант" aria-label="Добавить вариант · '+label+'">'+ic("plus","i s")+'</button>')+
          (custom?'<button class="ib dg" data-cmd="deleteOption" data-key="'+key+'" aria-label="Удалить вариант · '+es(filters[key])+'">'+ic("trash","i s")+'</button>':"")+
          '</div></div>');
      }
      controls.insertAdjacentHTML("beforeend",'<div class="topic-fields">'+fields.join("")+'</div>');
      const parts={...filters},parent=map.get(folder);
      const flags=parent.ball?[parent.ball]:ball?[ball]:["М+","М-"];
      const variants=flags.map(flag=>{
        const match=rows.find(t=>t.ball===flag && detail(t) && keys.every(k=>detail(t)[k]===parts[k]));
        if(match)return match;
        const t={id:"custom-"+uid(),kind:"tactical",parentId:folder,ball:flag,parts,name:Themes.variantName(folder,parts)};
        preview.push(t);
        return t;
      });
      return [...variants,...rows.filter(t=>!detail(t))];
    }
    function addOption(key){
      editBox("Новый вариант · "+fieldNames[key],
        '<label>Название<input class="in" id="topicName" maxlength="60" required autofocus></label>'+
        '<p class="ms">Вариант будет доступен в разделе «'+es(map.get(folder).name)+'» после сохранения справочника.</p>',
        "Добавить",()=>{
          const value=Themes.clean($("#topicName").value);
          if(!value)return "Введите название.";
          if(valuesFor(key).values.some(v=>fold(v)===fold(value)))return "Такой вариант уже есть.";
          options.push({parentId:folder,key,value});
          changed=true;
          filters[key]=value;
          draw();
        });
    }
    function removeTopic(t,key){
      const value=key?filters[key]:t.name;
      const roots=key?(children.get(folder) || []).filter(n=>n.parts?.[key]===value):[t];
      const ids=new Set();
      function collect(node){
        if(Themes.builtin.has(node.id) || ids.has(node.id))return;
        ids.add(node.id);
        for(const child of children.get(node.id) || [])collect(child);
      }
      roots.forEach(collect);
      const records=[...S.docs,...S.docs.flatMap(d=>d.cards),...S.ex,...S.micro,...S.meso,...S.meso.flatMap(m=>m.weeks.flatMap(w=>[w,w.principleTopics,...w.days || []].filter(Boolean))),...S.annual,...S.annual.flatMap(Season.weeks)];
      const used=new Set();
      for(const record of records)for(const topic of Themes.selected(record,map)){
        if(ids.has(topic.id))for(const parent of Themes.path(topic,map))used.add(parent.id);
      }
      const extra=ids.size-(key?0:1);
      editBox(key?"Удалить вариант?":"Удалить тему?",
        '<p>«'+es(value)+'»</p>'+(extra?'<p>Также будут удалены связанные темы и подтемы · '+extra+'.</p>':"")+
        '<p class="ms">После сохранения запись исчезнет из справочника, избранных и недавних. В уже заполненных документах названия останутся.</p>',
        "Удалить",()=>{
          if(key)options=options.filter(o=>o.parentId!==folder || o.key!==key || o.value!==value);
          // Архивные записи нужны только для ранее сохранённых ссылок.
          items=items.filter(n=>!ids.has(n.id) || used.has(n.id))
            .map(n=>ids.has(n.id)?{...n,archived:true}:n);
          for(const id of ids){
            favorites.delete(id);
            if(!used.has(id) || !target?.themeIds.includes(id))picked.delete(id);
            map.delete(id);
          }
          recent=recent.filter(id=>!ids.has(id));
          children.clear();
          items.forEach(n=>{map.set(n.id,n);register(n)});
          if(ids.has(folder)){folder=null;filters={}}
          changed=true;
          draw();
        },true);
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
      const remove=Themes.builtin.has(t.id) || t.parts || !map.has(t.id)?"":'<button class="ib dg" data-cmd="delete" data-key="'+t.id+
        '" title="Удалить тему" aria-label="Удалить тему · '+es(name)+'">'+ic("trash","i s")+'</button>';
      return '<div class="topic-row">'+main+favorite+
        '<button class="ib" data-cmd="child" data-key="'+t.id+'" title="Добавить подтему" aria-label="Добавить подтему к '+es(name)+'">'+ic("plus","i s")+'</button>'+remove+'</div>';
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
        chosen.textContent=changed?"Нажмите «Сохранить», чтобы применить изменения.":"Добавляйте темы и подтемы для всей команды.";
        return;
      }
      chosen.innerHTML='<b>Выбрано · '+picked.size+'</b>'+[...picked].map(id=>{
        const t=map.get(id);
        const text=es(caption(t,map))+(t.archived?" (из архива)":"");
        const up=(sessionTasks || list==="card" || list==="ex") && previous(id)>=0?
          '<button data-cmd="earlier" data-key="'+id+'" aria-label="Повысить приоритет · '+text+'" title="Повысить приоритет">↑</button>':"";
        return '<span class="picked-tag">'+up+'<button data-cmd="remove" data-key="'+id+'" title="Убрать тему">'+
          text+badge(t.ball)+ic("x","i s")+'</button></span>';
      }).join("");
    }

    function draw(){
      preview=[];
      const query=fold(search.value);
      // В новом клубе принципы из шаблона доступны и в поиске.
      // Сохраняем их в справочнике только при выборе.
      if(requested?.id==="principles" && (folder===requested.id || query) && !ball){
        preview=Themes.principleNames.filter(name=>!items.some(t=>t.parentId===requested.id && fold(t.name)===fold(name)))
          .map(name=>({id:"custom-"+uid(),name,kind:requested.kind,parentId:requested.id,ball:""}));
      }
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
        rows=items.concat(preview).filter(t=>{
          if(t.archived || (ball && t.ball!==ball))return false;
          const text=Themes.searchText(t,map);
          return words.every(w=>text.includes(w));
        });
      }else if(shortcut){
        const ids=shortcut==="session"?session:shortcut==="favorite"?[...favorites]:recent;
        rows=ids.map(id=>map.get(id)).filter(t=>t && !t.archived && (!ball || t.ball===ball));
      }else{
        // Показываем только ближайший уровень. Фильтр владения оставляет
        // доступ к папкам, если флаг есть хотя бы у одной из подтем.
        const visible=new Set();
        if(ball)for(const t of items){
          if(!t.archived && t.ball===ball)for(const n of Themes.path(t,map))visible.add(n.id);
        }
        rows=(children.get(folder) || []).filter(t=>t.kind===kind && (!ball || visible.has(t.id)));
        rows=controlsFor(rows);
        if(folder==="principles")rows=rows.concat(preview);
      }
      results.innerHTML=rows.map(t=>row(t,!!query || !!shortcut)).join("") || '<p class="topic-muted">Тем не найдено</p>';
      if(!query && !shortcut && ["attack","defence"].includes(folder) && detail(rows[0])){
        results.insertAdjacentHTML("beforeend",pitch(rows[0]));
      }
      results.scrollTop=0;
      selection();
    }

    function create(parent){
      const group=parent?.kind || kind;
      const parents=items.filter(t=>!t.archived && t.kind===group);
      if(parent && !map.has(parent.id))parents.push(parent);
      editBox(parent?"Новая подтема":"Новая тема",
        '<strong>'+kinds[group]+' подготовка</strong>'+
        '<label>Раздел<select class="in" id="topicParent">'+option("","Новая тема",parent?.id||"")+
        parents.map(t=>option(t.id,"Подтема · "+trail(t)+(t.ball?" · "+t.ball:""),parent?.id)).join("")+'</select></label>'+
        '<label>Название<input id="topicName" class="in" maxlength="160" required autofocus placeholder="Название темы или подтемы"></label>'+
        '<label id="topicFlag">Владение<select class="in" id="customBall">'+
        ["","М+","М-"].map(b=>option(b,b||"Не указано",ball)).join("")+'</select></label>',
        manage?"Добавить":"Добавить и выбрать",()=>{
          const t={id:"custom-"+uid(),name:Themes.clean(input.value),kind:group,parentId:parentSelect.value||null,
            ball:group==="tactical"?flag.value:""};
          if(!t.name)return "Введите название темы.";
          if(items.some(n=>!n.archived && Themes.same(n,t)))return "Такое название уже есть в этом разделе.";
          materialize(t.parentId);
          addItem(t);
          if(!manage)picked.add(t.id);
          kind=group;shortcut="";
          folder=t.parentId;
          filters={};ball="";search.value="";
          draw();
          results.scrollTop=results.scrollHeight;
        });
      const input=$("#topicName"),parentSelect=$("#topicParent"),flag=$("#customBall");
      function setBall(){
        const p=parents.find(n=>n.id===parentSelect.value);
        $("#topicFlag").hidden=group!=="tactical";
        flag.disabled=!!p?.ball;
        flag.value=p?.ball || (p && ["ao","oa"].includes(p.id)?"М+":ball);
        flag.required=!!p && ["ao","oa"].includes(p.id);
      }
      setBall();
      input.value=search.value.slice(0,160);
      input.focus();
      parentSelect.onchange=setBall;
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
        if(el.checked){materialize(el.value);picked.add(el.value)}else picked.delete(el.value);
        selection();
      }
    };
    dialog.onclick=async event=>{
      const button=event.target.closest("[data-cmd]");
      if(!button || dialog.inert)return;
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
      if(cmd==="option"){addOption(key);return}
      if(cmd==="deleteOption"){removeTopic(null,key);return}
      if(cmd==="delete"){removeTopic(map.get(key));return}
      if(cmd==="favorite"){
        materialize(key);
        if(favorites.has(key))favorites.delete(key);else favorites.add(key);
        if(shortcut==="favorite" && !search.value)draw();
        else{
          button.setAttribute("aria-pressed",favorites.has(key));
          button.textContent=favorites.has(key)?"★":"☆";
        }
        return;
      }
      if(cmd==="new"){create(search.value || shortcut?null:map.get(folder));return}
      if(cmd==="child"){create(map.get(key) || preview.find(t=>t.id===key));return}
      if(cmd==="folder"){
        shortcut="";
        folder=key || null;
        if(folder)kind=map.get(folder).kind;
        search.value="";
        filters={...detail(map.get(key))};
      }
      if(cmd==="apply"){
        if(source!==S){$("#topicChosen").textContent="Данные обновились. Откройте справочник снова.";return}
        const selection=sessionTasks?
          Themes.withTopics(target,[...picked],map,Themes.index(S.club.themes)):{themeIds:[...picked]};
        const set={...settings,favoriteTopics:[...favorites],recentTopics:recent,topicOptions:options};
        const fresh=[...picked].filter(id=>!target?.themeIds.includes(id)).reverse();
        if(fresh.length)set.recentTopics=[...new Set([...fresh,...recent])].slice(0,20);
        if(context){
          Object.assign(context.edit,{...selection,items,set});
          dialog.close();
          context.draw();
          return;
        }
        const owner=slot?S[list].find(p=>p.id===id):target;
        if(slot){
          Object.assign(slot.record,selection);
          slot.onPick?.(selection.themeIds);
        }
        const update=slot?(slot.weeks?{weeks:slot.weeks}:{months:slot.months}):selection;
        if(list==="micro"){
          update.goals=Themes.microGoals(target,selection.themeIds,map);
          update.goalsFromTopics=true;
        }
        const changes=target && list!=="draft"?{...update,upd:Date.now()}:null;
        if(changed || changes || fresh.length || JSON.stringify(set.favoriteTopics)!==JSON.stringify(settings.favoriteTopics || [])){
          // Окно закрывается только после записи. При ошибке черновик доступен для повтора.
          const next={...S,set,club:{...S.club,themes:items}};
          if(changes)next[list]=S[list].map(record=>record===owner?{...record,...changes}:record);
          if(typeof CB_CLOUD!=="undefined" && CB_CLOUD.cfg().bin)next.updAll=Date.now();
          dialog.inert=true;
          const ok=await persistDraft(next);
          dialog.inert=false;
          if(!ok){
            $("#topicChosen").textContent="Не удалось сохранить. Проверьте свободное место и повторите попытку.";
            return;
          }
          if(source!==S){$("#topicChosen").textContent="Данные обновились. Откройте справочник снова.";return}
          S.club.themes=items;
          S.set=set;
          if(changes)Object.assign(owner,changes);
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
    if(dialog.open)return;
    dialog.onclick=dialog.onchange=null;
    dialog.replaceChildren();
  };
  window.addEventListener("hashchange",()=>{
    if(editor.open)editor.close();
    if(dialog.open)dialog.close();
  });
  return {panel,open,summary,taskFields,editTask,transferTasks};
})();
