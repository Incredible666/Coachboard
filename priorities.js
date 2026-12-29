/* Приоритеты конкретного занятия. Теги поиска хранятся отдельно от задач ТЗ. */
"use strict";
var Priorities=(()=>{
  const dialog=$("#priorities");
  const {kinds,taskOrder}=Themes;

  // При ручном вводе двигаем соседние строки, оставляя курсор в активном поле.
  function refresh(d,active){
    const root=$(d===U.draft?"#draftThemes":".fp.ed");
    if(!root)return;
    const rows=taskOrder(d).map(k=>root.querySelector('.prep-line[data-task="'+k+'"]'));
    if(!rows[0])return;
    const anchor=active?.closest(".prep-line") || rows[0];
    const i=rows.indexOf(anchor);
    anchor.before(...rows.slice(0,i));
    anchor.after(...rows.slice(i+1));
    rows.forEach((row,n)=>row.classList.toggle("primary-task",n===0));
  }

  function open(d,card){
    const draft=d===U.draft,source=S;
    const target=card || d;
    let order=target.taskOrder;
    const edit={themeIds:card?.themeIds || [],items:S.club.themes,set:S.set};
    function draw(){
      const keys=taskOrder(d,order || (card?d.taskOrder:null));
      const filled=keys.filter(k=>d.prepTasks[k]?.trim()).length;
      const limit=filled || keys.length;
      const rows=keys.slice(0,limit).map((key,i)=>{
        const title=kinds[key];
        return '<li data-rank="'+key+'"><b>'+(i+1)+'</b><div><strong>'+title+'</strong>'+
          (!i?'<span>Главная</span>':'')+'<p>'+es(d.prepTasks[key] || "")+'</p></div>'+
          '<button class="ib" data-move="-1" aria-label="'+title+' выше"'+(!i?' disabled':'')+'>↑</button>'+
          '<button class="ib" data-move="1" aria-label="'+title+' ниже"'+(i===limit-1?' disabled':'')+'>↓</button></li>';
      }).join("");
      const map=Themes.index(edit.items);
      const tags=Themes.selected(edit,map).map((t,i)=>'<span class="tg">'+(edit.themeIds.length>1?(i+1)+". ":"")+es(Themes.caption(t,map))+'</span>').join("");
      dialog.innerHTML='<div class="topic-head"><h2 id="rankTitle">'+
        (card?'Темы упражнения':'Приоритеты задач ТЗ')+'</h2><button class="ib" data-rank-action="cancel" aria-label="Закрыть">'+ic("x")+'</button></div>'+
        (card?'<h3>'+es(card.title)+'</h3>':'')+
        '<div class="rank-head"><b>'+(order?'Свой порядок':card?'Как в ТЗ':'По этапу · '+es(d.stage || "Тренировочный"))+
        '</b>'+(order?'<button class="btn sm" data-rank-action="reset">'+(card?'Как в ТЗ':'По этапу')+'</button>':'')+'</div>'+
        '<p class="rank-note">'+(!filled?'Задачи пока не заполнены. Задайте порядок видов подготовки.':
          card?'Изменения порядка действуют только для этого упражнения.':'Первая задача станет главной для всех упражнений без своего порядка.')+'</p>'+
        '<ol>'+rows+'</ol>'+
        (card?'<div class="rank-head"><b>Теги для библиотеки</b><button class="btn sm" data-rank-action="tags">'+
          ic(tags?"edit":"plus","i s")+(tags?'Изменить темы':'Выбрать темы')+'</button></div>'+
          '<div class="rank-tags">'+(tags || 'Выберите темы из ТЗ или справочника для поиска упражнения.')+'</div>':'')+
        '<div class="topic-error" role="alert"></div><div class="topic-actions">'+
        '<button class="btn gh" data-rank-action="cancel">Отмена</button>'+
        '<button class="btn p" data-rank-action="apply">'+ic("check","i s")+'Сохранить</button></div>';
      dialog.onclick=async event=>{
        const button=event.target.closest("button");
        if(!button || dialog.inert)return;
        if(button.dataset.move){
          const key=button.closest("li").dataset.rank;
          const i=keys.indexOf(key),j=i+Number(button.dataset.move);
          [keys[i],keys[j]]=[keys[j],keys[i]];
          order=keys;
          draw();
          const moved=dialog.querySelector('[data-rank="'+key+'"]');
          (moved.querySelector('[data-move="'+button.dataset.move+'"]:enabled') || moved.querySelector("button:enabled")).focus();
          return;
        }
        switch(button.dataset.rankAction){
          case "reset": order=undefined;draw();return;
          case "cancel": dialog.close();return;
          case "tags": TopicUI.open("card",card.id,null,{edit,d,draw});return;
          case "apply": break;
          default:return;
        }
        if(source!==S || (!draft && doc()!==d)){dialog.close();return}
        if(draft){
          d.taskOrder=order;
          refresh(d);
        }else{
          const next={...d,upd:Date.now()};
          if(card){
            next.cards=d.cards.map(c=>c===card?{...card,taskOrder:order,themeIds:edit.themeIds}:c);
          }else next.taskOrder=order;
          const snapshot={...S,club:{...S.club,themes:edit.items},set:edit.set,updAll:next.upd,
            docs:S.docs.map(item=>item===d?next:item)};
          dialog.inert=true;
          const ok=await persistDraft(snapshot);
          dialog.inert=false;
          if(!ok){
            dialog.querySelector(".topic-error").textContent="Не удалось сохранить. Проверьте свободное место.";
            return;
          }
          if(source!==S)return;
          Object.assign(S,snapshot);
          if(typeof CB_CLOUD!=="undefined")CB_CLOUD.queue();
          render(1);
        }
        dialog.close();
      };
    }
    draw();
    dialog.showModal();
  }
  dialog.oncancel=e=>{if(dialog.inert)e.preventDefault()};
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.onclose=()=>{dialog.onclick=null;dialog.replaceChildren()};
  window.addEventListener("hashchange",()=>{if(dialog.open)dialog.close()});
  return {open,refresh};
})();
