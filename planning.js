/* Карточки годовых планов и параметры циклов.
   Пока окно открыто, выбор тем применяется только к черновику плана. */
"use strict";
var Planning=(()=>{
  function annual(){
    const plans=S.annual.slice().sort((a,b)=>b.year-a.year || a.age.localeCompare(b.age,"ru",{numeric:true}));
    return '<div class="vh"><div><div class="ab"></div><h2>Годовые планы</h2>'+
      '<div class="sub">Подготовка по неделям и цели на каждый месяц</div></div>'+
      '<button class="btn p" data-a="annualAdd">'+ic("plus","i s")+'Новый годовой план</button></div>'+
      '<a class="pn season-sample" href="#annual/template">'+ic("calendar","i l")+
      '<span><b>Шаблон годового плана · 2026</b><small>11 месяцев подготовки · 4 недели в месяце · 5 видов подготовки</small></span>'+
      '<strong>Посмотреть '+ic("chevron","i s")+'</strong></a>'+(plans.length?'<div class="g annual-list">'+plans.map(p=>
        '<article class="pn"><div class="topic-head"><h3>'+es(Season.caption(p))+'</h3>'+
        '<div class="plan-actions"><button class="btn sm" data-a="annualEdit" data-id="'+p.id+'">'+
        ic("edit","i s")+'Редактировать</button>'+
        '<button class="ib dg" data-a="annualDel" data-id="'+p.id+'" aria-label="Удалить годовой план">'+
        ic("trash","i s")+'</button></div></div>'+
        (p.name?'<h4 class="plan-name">'+es(p.name)+'</h4>':"")+
        (p.goals?'<p class="plan-goals">'+es(p.goals)+'</p>':"")+
        '<a class="btn sm p open-season" href="#annual/'+p.id+'">Открыть план '+ic("chevron","i s")+'</a>'+
        TopicUI.panel("annual",p)+'</article>').join("")+'</div>':
        '<div class="empty">'+ic("calendar","i x")+'<b>Годовых планов пока нет</b>'+
        'Нажмите «Новый годовой план», чтобы выбрать год, возраст и темы.</div>');
  }

  function ageOptions(current){
    const ages=new Set(S.club.ages);
    ages.add(current);
    return [...ages].map(age=>'<option'+(age===current?' selected':'')+'>'+es(age)+'</option>').join("");
  }

  function teamField(selected){
    return Season.teams().length?`<label class="f">Команда<select class="in" name="teamId">
      <option value="">Общий план возраста</option>${Season.teams().map(t=>
        `<option value="${t.id}" ${selected===t.id?"selected":""}>${es(t.name)}</option>`).join("")}</select></label>`:"";
  }

  // Выбор другого возраста не должен незаметно оставить команду U13.
  function bindGroup(age,team){
    if(!team)return;
    const group=mainGroup(),value=team.id==="planTeam"?Season.teamName(group.teamId):group.teamId;
    if(!value || team.value!==value || age.value!==group.age)return;
    let manual=false;
    team.addEventListener("input",()=>{manual=true});
    age.addEventListener("input",()=>{
      if(!manual)team.value=age.value===group.age?value:"";
    });
  }

  function edit(list,id,copy=false,fromTemplate=false,week=null){
    const source=S, micro=list==="micro", meso=list==="meso", cycle=micro||meso;
    const original=id && S[list].find(p=>p.id===id);
    if(id && !original)return;
    const plan=original?cl(original):micro?newMicro():meso?newMeso():{
      id:uid(),year:fromTemplate?2026:new Date().getFullYear(),name:"",goals:"",themeIds:[],
      ...mainGroup()
    };
    if(week){
      const {block,index}=week,dates=Meso.dates(block,index);
      Object.assign(plan,{from:dates[0],to:dates.at(-1),weekNo:index+1,age:block.age,teamId:block.teamId,
        name:block.weeks[index].name || plan.name,days:dates.map(blankDay)});
      redate(plan);
    }
    if(copy){
      plan.id=uid();
      plan.name+=" (копия)";
      const span=(Date.parse(plan.to)-Date.parse(plan.from))/86400000+1;
      plan.from=microDate(plan.to,1);
      plan.to=microDate(plan.from,span-1);
      delete plan.taskSource;
      delete plan.periodSource;
      if(micro){
        plan.weekNo=Number(plan.weekNo)+1;
        plan.days.forEach(day=>{unlinkDay(day);delete day.taskSource});
        plan.notes="";
        redate(plan);
      }else plan.weeks.forEach(w=>w.microId=null);
    }
    const editing=original && !copy;
    U.draft={topicList:list,themeIds:plan.themeIds};
    const kind=micro?"микроцикл":meso?"мезоцикл":"годовой план";
    const title=copy?"Копировать "+kind:editing?(cycle?"Настроить "+kind:"Редактирование годового плана"):"Новый "+kind;
    const submit=editing?"Сохранить изменения":copy?"Создать копию":cycle?"Создать "+kind:"Создать план";
    modal('<form id="planForm" role="dialog" aria-labelledby="planTitle">'+
      '<h3 id="planTitle">'+title+'</h3>'+
      '<div class="f"><label for="planName">Название</label><input class="in" id="planName" maxlength="160" '+
      'value="'+es(plan.name)+'" '+(cycle?'required':'placeholder="Например, подготовка к первенству"')+'></div>'+
      '<div class="mg">'+(cycle?
        '<div class="f"><label for="planFrom">Дата начала</label><input class="in" type="date" id="planFrom" min="1001-01-01" max="9998-12-31" required value="'+plan.from+'"></div>'+
        (micro?'<div class="f"><label for="planDays">Дней в микроцикле</label><input class="in" type="number" id="planDays" min="1" max="366" required value="'+plan.days.length+'"></div>':'')+
        '<div class="f"><label for="planTo">Дата окончания</label><input class="in" type="date" id="planTo" required max="9999-12-31" value="'+plan.to+'" '+(micro || plan.periodSource?'readonly':'')+'></div>'+
        (micro?'<div class="f"><label for="planWeek">Номер недели</label><input class="in" type="number" min="1" id="planWeek" required value="'+Number(plan.weekNo)+'"></div>':''):
        '<div class="f"><label for="planYear">Календарный год</label><input class="in" type="number" id="planYear" min="1000" max="9999" required value="'+plan.year+'"></div>')+
      '<div class="f"><label for="planAge">Возраст</label><select class="in" id="planAge">'+ageOptions(plan.age)+'</select></div></div>'+
      (cycle?teamField(plan.teamId):Season.fields(plan))+
      (micro && !original?'<label id="mesoSource" hidden><input class="ck" type="checkbox" checked> <span></span></label>':"")+
      (meso && !original?'<label><input class="ck" type="checkbox" id="mesoSample"> Заполнить по образцу из тем клуба</label>':"")+
      (micro?'':'<div class="f"><label for="planGoals">'+(meso?'Цели блока':'Цели на год')+'</label><textarea class="in" rows="3" id="planGoals">'+es(plan.goals)+'</textarea></div>')+
      (cycle?'<div id="cycleInfo" class="ms"></div><label id="shrink" hidden><input type="checkbox"> Убрать последние строки с их задачами и связями. Конспекты и события останутся в календаре.</label>':'')+
      (cycle?"":Season.options(plan,fromTemplate))+
      '<div id="draftThemes">'+TopicUI.panel("draft",U.draft)+'</div>'+
      '<p id="planError" role="alert"></p><div class="ma">'+
      '<button type="button" class="btn gh" data-a="mclose">Отмена</button>'+
      '<button type="submit" class="btn p">'+ic("check","i s")+submit+'</button></div></form>');
    const form=$("#planForm"),error=$("#planError");
    if(!original && !week)bindGroup($("#planAge"),cycle?form.elements.teamId:$("#planTeam"));
    if(!cycle)Season.bindOptions();
    let count,block;
    const team=form.elements.teamId;
    if(cycle){
      const start=$("#planFrom"),end=$("#planTo"),days=$("#planDays"),confirm=$("#shrink input");
      const updateEnd=()=>{
        if(micro)end.value=start.value && days.validity.valid?microDate(start.value,days.valueAsNumber-1):"";
        else if(plan.periodSource)end.value=start.value?microDate(start.value,27):"";
        else end.min=start.value;
        count=micro?days.valueAsNumber:periodWeeks(start.value,end.value);
        if(micro && !original){
          const age=$("#planAge").value,from=start.value;
          block=week?.block || Meso.match(from,age,team?.value);
          if(block){
            const i=Math.floor((Date.parse(from)-Date.parse(block.from))/604800000);
            if(!Sessions.compatible(block,age,team?.value) || from>block.to || !block.weeks[i] || block.weeks[i].microId)block=null;
          }
          $("#mesoSource").hidden=!block;
          $("#mesoSource span").textContent=block?"Связать с «"+block.name+"» и перенести план на эти даты":"";
        }
        const existing=micro?plan.days:plan.weeks;
        const shrink=!!original && count<existing.length;
        $("#shrink").hidden=!shrink;
        confirm.required=shrink;
        confirm.checked=false;
        $("#cycleInfo").textContent=(plan.periodSource?"Мезоцикл из годового плана · 28 дней. При смене дат, команды или возраста связь с планом снимется.":!micro && count>0?"Недель в блоке с учётом неполных · "+count+". ":"")+
          (copy?"Копируются только план и задачи. События остаются на своих датах.":micro?"События подбираются по дате и возрасту. При сдвиге цикла они останутся в календаре на исходных датах.":"");
      };
      start.oninput=updateEnd;
      $("#planAge").onchange=updateEnd;
      if(team)team.onchange=updateEnd;
      (micro?days:end).oninput=updateEnd;
      updateEnd();
    }
    form.onsubmit=async event=>{
      event.preventDefault();
      if(source!==S || form.inert)return;
      const candidate=cl(plan);
      candidate.name=$("#planName").value.trim();
      candidate.age=$("#planAge").value;
      if(team)candidate.teamId=team.value;
      let mesoRecords;
      if(cycle){
        if(!candidate.name){error.textContent="Введите название цикла.";return}
        candidate.from=$("#planFrom").value;
        candidate.to=$("#planTo").value;
        if(meso && count>105){error.textContent="Выберите период не более двух лет.";return}
        if(!candidate.to || candidate.from>candidate.to || !Number.isInteger(count) || count<1){
          error.textContent="Проверьте даты цикла.";return;
        }
        const rows=micro?candidate.days:candidate.weeks;
        if(original && count<rows.length && !$("#shrink input").checked)return;
        while(rows.length<count)rows.push(micro?blankDay():blankWeek(rows.length));
        rows.length=count;
        if(micro){
          candidate.weekNo=$("#planWeek").valueAsNumber;
          if(original && (original.from!==candidate.from || original.age!==candidate.age || (original.teamId || "")!==(candidate.teamId || ""))){
            candidate.days.forEach(unlinkDay);
            delete candidate.taskSource;
          }
          redate(candidate);
        }else{
          candidate.goals=$("#planGoals").value.trim();
          if(candidate.periodSource && (candidate.from!==original.from || candidate.age!==original.age ||
            (candidate.teamId || "")!==(original.teamId || "")))delete candidate.periodSource;
        }
      }else{
        candidate.goals=$("#planGoals").value.trim();
        error.textContent=Season.configure(candidate) || "";
        if(error.textContent)return;
      }
      candidate.themeIds=U.draft.themeIds;
      if(micro){
        if(!original && block && $("#mesoSource input").checked)mesoRecords=Meso.connect(candidate,block);
        candidate.goals=Themes.microGoals(candidate,candidate.themeIds);
        candidate.goalsFromTopics=true;
      }
      if(meso && $("#mesoSample")?.checked)Meso.populate(candidate);
      candidate.upd=Date.now();
      const records=editing?S[list].map(p=>p===original?candidate:p):[candidate,...S[list]];
      form.inert=true;
      const fill=!cycle && $("#useSeason")?.checked;
      const club=cycle?S.club:Season.withTeam(fill?Season.populate(candidate):S.club,candidate);
      const saved=await persistDraft({...S,club,...(mesoRecords?{meso:mesoRecords}:{}),[list]:records,updAll:candidate.upd});
      form.inert=false;
      if(source!==S)return;
      if(!saved){error.textContent="Не удалось сохранить план. Повторите попытку.";return}
      if(!cycle)S.club=club;
      if(mesoRecords)S.meso=mesoRecords;
      S[list]=records;
      S.updAll=candidate.upd;
      if(typeof CB_CLOUD!=="undefined")CB_CLOUD.queue();
      mclose();
      if(cycle){
        const target=(micro?"#miedit/":"#meedit/")+candidate.id;
        if(location.hash===target)render(1);
        else location.hash=target;
      }else if((fill || fromTemplate) && rt().id!==candidate.id)location.hash="annual/"+candidate.id;
      else render(1);
      toast(editing?"План обновлён":micro?"Микроцикл создан":meso?"Мезоцикл создан":"Годовой план создан");
    };
  }

  function removePlan(id){
    const plan=S.annual.find(p=>p.id===id);
    if(!plan)return;
    conf("Удалить годовой план?",Season.caption(plan)+". Темы и события общего календаря сохранятся.","Удалить",()=>{
      const i=S.annual.indexOf(plan);
      if(i<0)return;
      S.annual.splice(i,1);
      save();render(1);
      undot("План удалён",()=>S.annual.splice(i,0,plan));
    });
  }

  return {annual,bindGroup,edit,removePlan,ageOptions,teamField};
})();
