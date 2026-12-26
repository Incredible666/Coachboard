/* Карточки годовых планов и параметры нового микроцикла.
   Пока окно открыто, выбор тем применяется только к черновику плана. */
"use strict";
var Planning=(()=>{
  function annual(){
    const plans=S.annual.slice().sort((a,b)=>b.year-a.year || a.age.localeCompare(b.age,"ru",{numeric:true}));
    return '<div class="vh"><div><div class="ab"></div><h2>Годовые планы</h2>'+
      '<div class="sub">Цели и темы подготовки по годам и возрастным группам</div></div>'+
      '<button class="btn p" data-a="annualAdd">'+ic("plus","i s")+'Новый годовой план</button></div>'+
      sect("annual")+(plans.length?'<div class="g annual-list">'+plans.map(p=>
        '<article class="pn"><div class="topic-head"><h3>'+p.year+' · '+es(p.age)+'</h3>'+
        '<div class="plan-actions"><button class="btn sm" data-a="annualEdit" data-id="'+p.id+'">'+
        ic("edit","i s")+'Редактировать</button>'+
        '<button class="ib dg" data-a="annualDel" data-id="'+p.id+'" aria-label="Удалить годовой план">'+
        ic("trash","i s")+'</button></div></div>'+
        (p.name?'<h4 class="plan-name">'+es(p.name)+'</h4>':"")+
        (p.goals?'<p class="plan-goals">'+es(p.goals)+'</p>':"")+
        TopicUI.panel("annual",p)+'</article>').join("")+'</div>':
        '<div class="empty">'+ic("calendar","i x")+'<b>Годовых планов пока нет</b>'+
        'Нажмите «Новый годовой план», чтобы выбрать год, возраст и темы.</div>');
  }

  function ageOptions(current){
    const ages=new Set(S.club.ages);
    ages.add(current);
    return [...ages].map(age=>'<option'+(age===current?' selected':'')+'>'+es(age)+'</option>').join("");
  }

  function edit(list,id){
    const source=S, micro=list==="micro";
    const original=id && S[list].find(p=>p.id===id);
    if(id && !original)return;
    const plan=original?cl(original):micro?newMicro():{
      id:uid(),year:new Date().getFullYear(),name:"",goals:"",themeIds:[],
      age:S.club.ages.includes("U12")?"U12":S.club.ages[0]||"Все возрасты"
    };
    U.draft={topicList:list,themeIds:plan.themeIds};
    const title=micro?"Новый микроцикл":original?"Редактирование годового плана":"Новый годовой план";
    const submit=original?"Сохранить изменения":micro?"Создать микроцикл":"Создать план";
    modal('<form id="planForm" role="dialog" aria-labelledby="planTitle">'+
      '<h3 id="planTitle">'+title+'</h3>'+
      '<div class="f"><label for="planName">Название</label><input class="in" id="planName" maxlength="160" '+
      'value="'+es(plan.name)+'" '+(micro?'required':'placeholder="Например, подготовка к первенству"')+'></div>'+
      '<div class="mg">'+(micro?
        '<div class="f"><label for="planFrom">Дата начала</label><input class="in" type="date" id="planFrom" required value="'+plan.from+'"></div>'+
        '<div class="f"><label for="planTo">Дата окончания</label><input class="in" type="date" id="planTo" readonly></div>'+
        '<div class="f"><label for="planWeek">Номер недели</label><input class="in" type="number" min="1" id="planWeek" required value="1"></div>':
        '<div class="f"><label for="planYear">Год</label><input class="in" type="number" id="planYear" min="1000" max="9999" required value="'+plan.year+'"></div>')+
      '<div class="f"><label for="planAge">Возраст</label><select class="in" id="planAge">'+ageOptions(plan.age)+'</select></div></div>'+
      (micro?'':'<div class="f"><label for="planGoals">Цели на год</label><textarea class="in" rows="3" id="planGoals">'+es(plan.goals)+'</textarea></div>')+
      '<div id="draftThemes">'+TopicUI.panel("draft",U.draft)+'</div>'+
      '<p id="planError" role="alert"></p><div class="ma">'+
      '<button type="button" class="btn gh" data-a="mclose">Отмена</button>'+
      '<button type="submit" class="btn p">'+ic("check","i s")+submit+'</button></div></form>');
    const form=$("#planForm"),error=$("#planError");
    if(micro){
      const start=$("#planFrom"),end=$("#planTo");
      const updateEnd=()=>{end.value=start.value?microDate(start.value,6):""};
      start.oninput=updateEnd;
      updateEnd();
    }
    form.onsubmit=async event=>{
      event.preventDefault();
      if(source!==S || form.inert)return;
      plan.name=$("#planName").value.trim();
      plan.age=$("#planAge").value;
      if(micro){
        if(!plan.name){error.textContent="Введите название микроцикла.";return}
        plan.from=$("#planFrom").value;
        plan.weekNo=$("#planWeek").valueAsNumber;
        redate(plan);
      }else{
        plan.year=$("#planYear").valueAsNumber;
        plan.goals=$("#planGoals").value.trim();
        if(S.annual.some(p=>p.id!==plan.id && p.year===plan.year && p.age===plan.age)){
          error.textContent="План для этой возрастной группы на выбранный год уже есть. Его можно изменить в списке.";
          return;
        }
      }
      plan.themeIds=U.draft.themeIds;
      plan.upd=Date.now();
      const records=original?S[list].map(p=>p===original?plan:p):[plan,...S[list]];
      form.inert=true;
      const saved=await persistNow({...S,[list]:records,updAll:plan.upd});
      form.inert=false;
      if(source!==S)return;
      if(!saved){error.textContent="Не удалось сохранить план. Повторите попытку.";return}
      S[list]=records;
      S.updAll=plan.upd;
      if(typeof CB_CLOUD!=="undefined")CB_CLOUD.queue();
      mclose();
      if(micro){
        if(!inPeriod(plan.from))U.year=U.month=null;
        location.hash="#miedit/"+plan.id;
      }else render(1);
      toast(micro?"Микроцикл создан":original?"План обновлён":"Годовой план создан");
    };
  }

  function removePlan(id){
    const plan=S.annual.find(p=>p.id===id);
    if(!plan)return;
    conf("Удалить годовой план?",plan.year+" · "+plan.age+". Темы в справочнике сохранятся.","Удалить",()=>{
      const i=S.annual.indexOf(plan);
      if(i<0)return;
      S.annual.splice(i,1);
      save();render(1);
      undot("План удалён",()=>S.annual.splice(i,0,plan));
    });
  }

  return {annual,edit,removePlan,ageOptions};
})();
