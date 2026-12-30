/* Единый справочник клуба. В бланках храним только стабильные ID.
   Флаг владения используется для фильтрации, в текст задачи не входит. */
"use strict";
var Themes=(()=>{
  const kinds={
    technical:"Техническая", tactical:"Тактическая", physical:"Физическая",
    mental:"Психологическая", theory:"Теоретическая"
  };
  const labels={docs:"Темы занятия",micro:"Темы микроцикла",meso:"Темы мезоцикла",
    annual:"Темы годового плана",draft:"Темы занятия",catalog:"Справочник тем",card:"Темы упражнения",ex:"Темы упражнения"};
  const principleNames=["Направление","Момент","Скорость","Позиция"];
  const base=[], facets=new Map();
  function add(id,kind,name,parentId=null,ball=""){
    base.push({id,kind,name,parentId,ball});
  }
  function group(id,name,ball=""){add(id,"tactical",name,null,ball)}
  function children(parentId,items){
    const parent=base.find(t=>t.id===parentId);
    for(const [suffix,name] of Object.entries(items)){
      add(parentId+"-"+suffix,parent.kind,name,parentId,parent.ball);
    }
  }

  const instep={inner:"внутренней частью подъёма",outer:"внешней частью подъёма",middle:"средней частью подъёма"};
  add("dribbling","technical","Ведение");
  children("dribbling",{ball:"Ведение мяча",feints:"Финты"});
  children("dribbling-ball",{...instep,sole:"подошвой"});
  add("kicks","technical","Удары");
  children("kicks",{shot:"Удар по мячу",control:"Остановка мяча"});
  children("kicks-shot",{...instep,toe:"с носка",heel:"пяткой",head:"головой"});
  children("kicks-control",{...instep,thigh:"бедром",chest:"грудью"});

  // Варианты строятся только для допустимых зон. Нумерация идёт от своих ворот.
  const sides={center:"по центру",wing:"по флангу"};
  const speeds={any:"Без уточнения",fast:"Быстрая",gradual:"Постепенная"};
  const zones={"1":"в зоне 1","2":"в зоне 2","3":"в зоне 3"};
  for(const attack of [true,false]){
    const parent=attack?"attack":"defence", ball=attack?"М+":"М-";
    group(parent,attack?"Атака":"Оборона",ball);
    const moves=attack?["12","23","13"]:["32","21","31"];
    const actions=attack?{move:"Продвижение атаки",finish:"Завершение атаки"}:
      {move:"Противодействие продвижению",finish:"Противодействие завершению"};
    for(const [action,title] of Object.entries(actions)){
      const allowed=action==="finish"?[attack?"3":"1"]:[...moves,...Object.keys(zones)];
      for(const zone of allowed){
        const where=zones[zone] || "из зоны "+zone[0]+" в зону "+zone[1];
        for(const [side,lane] of Object.entries(sides)){
          for(const [speed,pace] of Object.entries(speeds)){
            const id=[parent,action,zone,side,speed].join("-");
            const tempo=speed==="any"?"":" · "+pace.toLowerCase()+" атака";
            add(id,"tactical",title+" "+where+" "+lane+tempo,parent,ball);
            facets.set(id,{action:title,zone:where,side:lane,speed:pace});
          }
        }
      }
    }
  }

  for(const [parent,short,name] of [["ao","А-О","из атаки в оборону"],["oa","О-А","из обороны в атаку"]]){
    group(parent,"Переход "+short+" · "+name);
    for(const [action,title] of [["press","Контрпрессинг"],["counter","Контратака"]]){
      for(const [zone,where] of Object.entries(zones)){
        for(const ball of ["М+","М-"]){
          const id=[parent,action,zone,ball==="М+"?"plus":"minus"].join("-");
          add(id,"tactical",short+" · "+title+" "+where,parent,ball);
          facets.set(id,{action:title,zone:where});
        }
      }
    }
  }

  for(const attack of [true,false]){
    const id=attack?"set-attack":"set-defence";
    group(id,"Стандартные положения в "+(attack?"атаке":"обороне"),attack?"М+":"М-");
    children(id,{corner:"Угловые",near:"Штрафные вблизи",far:"Штрафные далеко",
      goal:"Начало атаки от ворот",penalty:"Пенальти",start:"Начало с центра поля",out:"Ауты"});
    children(id+"-corner",{right:"правый фланг",left:"левый фланг"});
    for(const part of ["-near","-far"])children(id+part,{wing:"с фланга",center:"по центру"});
    children(id+"-goal",{one:"прессинг — 1 нападающий",two:"прессинг — 2 нападающих",
      three:"прессинг — 3 нападающих",man:"прессинг — 1х1"});
    children(id+"-out",zones);
  }
  for(const [kind,topics] of Object.entries({
    physical:{strength:"Сила",agility:"Ловкость",speed:"Быстрота",endurance:"Выносливость",flexibility:"Гибкость"},
    mental:{will:"Воля к победе",courage:"Смелость",resilience:"Умение держать удар",
      creativity:"Креативность",initiative:"Инициативность",communication:"Коммуникабельность",leadership:"Лидерство"},
    theory:{principles:"Принципы игры"}
  })){
    for(const [id,name] of Object.entries(topics))add(id,kind,name);
  }

  const builtin=new Set(base.map(t=>t.id));
  const index=items=>new Map(items.map(t=>[t.id,t]));
  const clean=s=>s.trim().replace(/\s+/g," ");
  const fold=s=>clean(s).toLowerCase().replace(/ё/g,"е").replace(/[-−–]/g,"-").replace(/m(?=[+-])/g,"м");
  const same=(a,b)=>a.kind===b.kind && a.parentId===b.parentId && fold(a.name)===fold(b.name);
  // Списки конструктора общие для раздела. Храним только выбранные сочетания,
  // чтобы при добавлении одного направления не размножать весь справочник.
  const fieldNames={action:"Действие",zone:"Зона",side:"Направление",speed:"Темп атаки"};
  const fieldKeys=parent=>["attack","defence"].includes(parent)?Object.keys(fieldNames):
    ["ao","oa"].includes(parent)?["action","zone"]:[];
  const finishZone=(parent,action)=>parent==="attack" && action==="Завершение атаки"?zones[3]:
    parent==="defence" && action==="Противодействие завершению"?zones[1]:null;
  const detail=t=>t && (facets.get(t.id) || t.parts);
  function variantName(parent,parts){
    const {action,zone,side,speed}=parts;
    if(!side)return (parent==="ao"?"А-О":"О-А")+" · "+action+" "+zone;
    const tempo=speed===speeds.any?"":Object.values(speeds).includes(speed)?
      " · "+speed.toLowerCase()+" атака":" · "+speed;
    return action+" "+zone+" "+side+tempo;
  }
  const validPart=v=>typeof v==="string" && v.length>0 && v.length<=60 && clean(v)===v;
  function validParts(t){
    const keys=fieldKeys(t.parentId),p=t.parts;
    if(!keys.length || !isRecord(p) || Object.keys(p).length!==keys.length ||
      !keys.every(key=>validPart(p[key])))return false;
    const zone=finishZone(t.parentId,p.action);
    return !!t.ball && (!zone || p.zone===zone) && t.name===variantName(t.parentId,p);
  }
  function path(t,map){
    const list=[t];
    while(t.parentId){t=map.get(t.parentId);list.unshift(t)}
    return list;
  }
  function caption(t,map){
    if(detail(t) || !t.parentId)return t.name;
    const chain=path(t,map);
    if(chain[0].id==="dribbling" || chain[0].id==="kicks")chain.shift();
    return chain.map((node,i)=>i && /^[а-яё]/.test(node.name)?" "+node.name:
      (i?" · ":"")+node.name).join("");
  }
  function searchText(t,map){
    return fold([kinds[t.kind],...path(t,map).map(n=>n.name),t.ball].join(" "));
  }
  function selected(record,map){
    return (record.themeIds || []).map(id=>map.get(id)).filter(Boolean);
  }
  function grouped(record,map=index(S.club.themes)){
    const lines={};
    for(const t of selected(record,map)){
      (lines[t.kind] ||= new Set()).add(caption(t,map));
    }
    return Object.fromEntries(Object.keys(kinds).map(k=>[k,lines[k]?[...lines[k]].join("; "):""]));
  }
  // Темы занимают свободные строки целей. Ручной текст не вытесняем,
  // даже когда тренер меняет набор тем или уточняет предложенную цель.
  function microGoals(m,themeIds,map=index(S.club.themes)){
    const goals=m.goals.map(g=>({...g})),groups=grouped({themeIds},map);
    for(const goal of goals){
      if(!goal.topicKind)continue;
      const text=groups[goal.topicKind];
      if(text===goal.topicText){delete groups[goal.topicKind];continue}
      if(goal.t===goal.topicText)goal.t=text || "";
      else if(goal.topicText && goal.t?.startsWith(goal.topicText)){
        goal.t=[text,goal.t.slice(goal.topicText.length).replace(/^ *— */,"")].filter(Boolean).join(" — ");
      }
      else{
        delete goal.topicKind;
        delete goal.topicText;
        continue;
      }
      if(text){
        goal.topicText=text;
        delete groups[goal.topicKind];
      }else{
        delete goal.topicKind;
        delete goal.topicText;
      }
    }
    for(const id of themeIds){
      const kind=map.get(id)?.kind,text=groups[kind];
      if(!text)continue;
      let goal=goals.find(g=>g.t===text) || goals.find(g=>!g.t?.trim() && !g.topicKind);
      if(!goal){goal={c:GC[goals.length%GC.length]};goals.push(goal)}
      Object.assign(goal,{t:text,topicKind:kind,topicText:text});
      delete groups[kind];
    }
    while(goals.length>4 && !goals.at(-1).t)goals.pop();
    return goals;
  }

  // В поле задачи хранится итоговая формулировка тренера. При смене темы
  // заменяем только подставленное название, сохраняя введённые уточнения.
  function withTopics(doc,themeIds,map,original=map){
    const before=grouped(doc,original),after=grouped({themeIds},map);
    const prepTasks={...doc.prepTasks};
    for(const k of Object.keys(kinds)){
      if(before[k]===after[k])continue;
      let text=prepTasks[k] || "";
      if(before[k] && text.startsWith(before[k])){
        text=text.slice(before[k].length).replace(/^ *— */,"").trimStart();
      }
      prepTasks[k]=text===after[k]?text:[after[k],text].filter(Boolean).join(" — ");
    }
    return {themeIds,prepTasks,taskFormat:1};
  }
  // У упражнения без своего порядка приоритеты меняются вместе с ТЗ.
  // Пустая строка не может вытеснить заполненную задачу с первого места.
  function taskOrder(doc,order=doc.taskOrder){
    const initial=/начальн|^нп(?:$|[\s\d-])/i.test(String(doc.stage || "").trim());
    const preset=initial?["technical","physical","tactical"]:["tactical","technical","physical"];
    const keys=order || [...preset,"mental","theory"];
    const filled=k=>!!doc.prepTasks[k]?.trim();
    return keys.slice().sort((a,b)=>Number(filled(b))-Number(filled(a)));
  }
  function taskLines(doc){
    return taskOrder(doc).filter(k=>doc.prepTasks[k]?.trim())
      .map(k=>kinds[k]+" · "+doc.prepTasks[k]);
  }
  function validOrder({taskOrder:order}){
    return order===undefined || (Array.isArray(order) && order.length===Object.keys(kinds).length &&
      Object.keys(kinds).every(k=>order.includes(k)));
  }

  // Полный снимок всегда получает актуальный встроенный справочник.
  // При переносе отдельных ТЗ достаточно добавить используемые ветви.
  function merge(existing,extras,docs,partial,ex=[]){
    const items=existing.slice(),map=index(items),remap=new Map();
    if(!Array.isArray(extras))return null;
    for(const raw of extras){
      if(!isRecord(raw) || !validId(raw.id) || remap.has(raw.id))return null;
      if(builtin.has(raw.id))continue;
      if(!Object.hasOwn(kinds,raw.kind) || typeof raw.name!=="string" ||
        !clean(raw.name) || raw.name.length>(raw.parts?280:160))return null;
      const parentId=remap.get(raw.parentId) || raw.parentId;
      const parent=map.get(parentId);
      if(parentId!==null && (!parent || parent.kind!==raw.kind))return null;
      const t={id:raw.id,kind:raw.kind,name:clean(raw.name),parentId,ball:parent?.ball || raw.ball || ""};
      if(!["","М+","М-"].includes(t.ball))return null;
      if(raw.parts!==undefined){
        t.parts=raw.parts;
        if(!validParts(t))return null;
      }
      if(raw.archived===true || parent?.archived)t.archived=true;
      // Названия у ручной темы и собранного варианта могут совпасть.
      const duplicate=items.find(n=>!n.archived && !t.archived && same(n,t) &&
        (!detail(t) ? !detail(n) : detail(n) && n.ball===t.ball &&
          fieldKeys(t.parentId).every(k=>detail(t)[k]===detail(n)[k])));
      if(duplicate && partial){remap.set(raw.id,duplicate.id);continue}
      if(duplicate)return null;
      if(map.has(t.id)){
        if(!partial)return null;
        t.id="custom-"+uid();
      }
      remap.set(raw.id,t.id);
      items.push(t);
      map.set(t.id,t);
    }
    for(const d of docs){
      if(d.prepTasks===undefined)d.prepTasks={};
      if(!isRecord(d.prepTasks) || !Object.values(d.prepTasks).every(v=>typeof v==="string"))return null;
      if(!validOrder(d) || !references(d,map,remap))return null;
      // До появления taskFormat в prepTasks сохранялись только уточнения к выбранным темам.
      if(d.taskFormat===undefined){
        Object.assign(d,withTopics({...d,themeIds:[]},d.themeIds,map));
      }
    }
    for(const card of [...ex,...docs.flatMap(d=>d.cards)]){
      if(!validOrder(card) || !references(card,map,remap))return null;
    }
    return items;
  }
  function references(record,map,remap=new Map()){
    if(record.themeIds===undefined)record.themeIds=[];
    if(!Array.isArray(record.themeIds))return false;
    record.themeIds=[...new Set(record.themeIds.map(id=>remap.get(id) || id))];
    return record.themeIds.every(id=>map.has(id));
  }
  function normalize(state){
    const items=merge(cl(base),state.club.themes===undefined?[]:state.club.themes,state.docs,false,state.ex);
    if(!items)return false;
    if(state.set.topicOptions!==undefined && (!Array.isArray(state.set.topicOptions) ||
      !state.set.topicOptions.every(o=>isRecord(o) && fieldKeys(o.parentId).includes(o.key) && validPart(o.value))))return false;
    state.club.themes=items;
    const map=index(items);
    for(const key of ["favoriteTopics","recentTopics"]){
      if(state.set[key]===undefined)continue;
      const prefs={themeIds:state.set[key]};
      if(!references(prefs,map))return false;
      state.set[key]=prefs.themeIds;
    }
    if(state.club.planTeams!==undefined && !validCollection(state.club.planTeams,
      t=>typeof t.name==="string" && !!t.name.trim()))return false;
    const validDay=d=>typeof d==="string" && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
      Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
    if(state.annual===undefined)state.annual=[];
    if(!validCollection(state.annual,a=>Number.isInteger(a.year) && typeof a.age==="string" &&
      (a.seasonId===undefined || validId(a.seasonId)) &&
      (!a.teamId || state.club.planTeams?.some(t=>t.id===a.teamId)) &&
      ((a.from===undefined && a.to===undefined) || (validDay(a.from) && validDay(a.to) &&
        a.from<=a.to && ym(a.from).y===a.year && ym(a.to).y<=a.year+1)) &&
      Season.validPeriods(a,validDay) &&
      [a.name,a.goals].every(value=>value===undefined || typeof value==="string") &&
      (a.months===undefined || (Array.isArray(a.months) && [12,24].includes(a.months.length) &&
        a.months.every(m=>isRecord(m) && typeof m.goals==="string" && typeof m.period==="string" &&
          Array.isArray(m.weeks) && m.weeks.length===4 && m.weeks.every(w=>isRecord(w) && references(w,map)))))))return false;
    for(const m of state.micro){
      if(!references(m,map))return false;
      if(m.themeIds.length && m.goals && !m.goals.some(g=>g.topicKind) && !m.goalsFromTopics){
        m.goals=microGoals(m,m.themeIds,map);
        m.goalsFromTopics=true;
      }
    }
    for(const m of state.meso){
      for(const w of m.weeks){
        if(w.themeIds!==undefined && !references(w,map))return false;
        if(w.principleTopics!==undefined && (!isRecord(w.principleTopics) || !references(w.principleTopics,map)))return false;
        if(w.regimeTopics!==undefined){
          // В ранних планах режим мог ссылаться на темы. Сохраняем видимую подпись.
          if(!isRecord(w.regimeTopics) || !references(w.regimeTopics,map))return false;
          const old=selected(w.regimeTopics,map).map(t=>caption(t,map)).join("; ");
          w.regime=[...new Set([w.regime,old].filter(Boolean))].join(" · ");
          delete w.regimeTopics;
        }
        if(w.regime!=null && typeof w.regime!=="string")return false;
        if(!w.regime?.trim())w.regime=defaultRegimes[0];
        for(const day of w.days || [])if(!references(day,map))return false;
      }
    }
    return [...state.meso,...state.annual].every(m=>references(m,map));
  }
  function usedThemes(records){
    const map=index(S.club.themes),used=new Set();
    for(const d of records){
      for(const topic of selected(d,map)){
        for(const item of path(topic,map))used.add(item.id);
      }
    }
    return S.club.themes.filter(t=>!builtin.has(t.id) && used.has(t.id));
  }
  function exportDocs(docs){
    return {format:"cb.docs",v:DATA_VERSION,docs,themes:usedThemes([...docs,...docs.flatMap(d=>d.cards)])};
  }
  return {kinds,labels,principleNames,facets,fieldKeys,fieldNames,finishZone,detail,variantName,builtin,index,fold,clean,same,path,caption,searchText,selected,grouped,withTopics,taskLines,
    microGoals,taskOrder,normalize,exportDocs,usedThemes,importLib:(extras,ex)=>merge(S.club.themes,extras,[],true,ex),
    importDocs:(extras,docs)=>merge(S.club.themes,extras,docs,true)};
})();
