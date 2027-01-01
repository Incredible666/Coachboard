/* Общее меню. Узкая панель оставляет больше места для бланков. */
"use strict";
const Layout=(()=>{
  Object.assign(IP,{
    house:'<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2z"/>',
    menu:'<path d="M3 5h18M3 12h18M3 19h18"/>',
    panel:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M9 4v16"/>',
    practice:'<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6m-6 4h4"/>',
    layers:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
    week:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18M8 3v4m8-4v4M8 14v2m4-2v2m4-2v2"/>',
    annual:'<path d="M4 3v18M4 5c6-6 10 4 17-1v11c-8 5-11-5-17 1"/>',
    trophy:'<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5m-4 2v5m-4 1h8"/>',
    archive:'<rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9m-11 4h6"/>',
    fitness:'<path d="m6 3-3 3 15 15 3-3z" transform="rotate(90 12 12)"/><path d="m2 14 8 8m4-20 8 8M2 18l4 4M18 2l4 4"/>',
    medical:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    video:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/>',
    analytics:'<path d="M4 3v17h17M9 15v-4m5 4V5m5 10V9"/>',
    academy:'<path d="m2 9 10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-2v7"/>',
    book:'<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14z"/>',
    pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.6"/>',
    sliders:'<path d="M3 6h3m5 0h10M3 18h10m5 0h3"/><circle cx="8.5" cy="6" r="2.5"/><circle cx="15.5" cy="18" r="2.5"/>',
    go:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
    upRight:'<path d="M5 19 19 5M6 5h13v13"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 6-3 7-3 9h18c0-2-3-3-3-9M10 21h4"/>',
    future:'<circle cx="12" cy="12" r="9" stroke-dasharray="3 3.28"/><path d="M12 7v5l3 2"/>',
    history:'<path d="M3 11a9 9 0 1 1 1 6M3 5v6h6m3-4v6l3 2"/>'
  });
  const groups=[
    ["",["home","house","Главная"],["calendar","calendar","Календарь"],["matches","trophy","Матчи"],["club","users","Состав"],["medical","medical","Медицина"]],
    ["Планирование",["docs","practice","Тренировки"],["micro","week","Микроциклы"],["meso","layers","Мезоциклы"],["annual","annual","Годовой план"]],
    ["Материалы",["lib","book","Упражнения"],["archive","archive","Архив"]]
  ];
  const mobile=matchMedia("(max-width:800px)"),wide=matchMedia("(min-width:1250px)");
  let compact=false,open=false;
  try{compact=localStorage.getItem("cb.menu.compact")==="1"}catch{}
  const link=([key,icon,label])=>`<a href="#${key}" aria-label="${label}" title="${label}" data-n="${key}">${ic(icon)}<span>${label}</span></a>`;
  function theme(){
    const light=S.set.theme==="light",label=light?"Тёмная тема":"Светлая тема",b=$("#themeBtn");
    b.innerHTML=ic(light?"moon":"sun")+"<span>"+label+"</span>";
    b.title=label;b.setAttribute("aria-label",label);
  }
  const editing=()=>["doc","miedit","meedit"].includes(rt().p) || location.hash==="#club/tactics";
  function display(){
    const root=document.body;
    const rail=!mobile.matches && (editing() || !wide.matches || compact);
    const overlay=open && (mobile.matches || rail);
    root.classList.toggle("rail",rail);
    root.classList.toggle("menu-open",overlay);
    $("#sideShade").hidden=!overlay;
    $("#app").inert=overlay || !!$("#modal").childElementCount || $("#ed").classList.contains("on");
    const toggle=$("#menuToggle"),expanded=overlay || (!mobile.matches && !rail);
    toggle.innerHTML=ic(overlay?"x":mobile.matches?"menu":"panel");
    toggle.setAttribute("aria-expanded",String(expanded));
    toggle.title=expanded?"Свернуть меню":"Развернуть меню";
    toggle.setAttribute("aria-label",toggle.title);
  }
  function close(){
    if(!open)return;
    open=false;display();
    $("#menuToggle").focus({preventScroll:true});
  }
  function init(){
    $("#nav").innerHTML=groups.map(([name,...rows])=>`<div class="nav-group">${name?`<small>${name}</small>`:""}${rows.map(link).join("")}</div>`).join("")+
      `<details class="nav-group" id="future" ${innerHeight>=900?"open":""}>
        <summary title="В плане" aria-label="В плане">${ic("future")}<span>В плане</span><b>${Planned.items.length}</b>${ic("chevron","i s")}</summary>
        ${Planned.items.map(({id,label})=>link(["planned/"+id,id,label])).join("")}</details>`+
      link(["set","set","Настройки"]);
    $("#newBtn").innerHTML=ic("plus")+'<span>Новое занятие</span>';
    $("#newBtn").onclick=()=>{close();if(S)newDoc()};
    $("#menuToggle").onclick=()=>{
      if(open)return close();
      if(wide.matches && !editing()){
        compact=!compact;
        try{localStorage.setItem("cb.menu.compact",compact?"1":"0")}catch{}
      }else open=true;
      display();
    };
    $("#sideShade").onclick=close;
    $("#side").addEventListener("click",ev=>{if(ev.target.closest("a"))close()});
    document.addEventListener("keydown",ev=>{
      if(!open)return;
      if(ev.key==="Escape"){close();ev.preventDefault()}
      if(ev.key==="Tab"){
        const controls=$$("#side :is(button,a,summary)").filter(el=>el.offsetWidth);
        if(ev.shiftKey && document.activeElement===controls[0]){controls.at(-1).focus();ev.preventDefault()}
        else if(!ev.shiftKey && document.activeElement===controls.at(-1)){controls[0].focus();ev.preventDefault()}
      }
    });
    for(const mq of [mobile,wide])mq.addEventListener("change",()=>{open=false;display()});
    display();
  }
  function select(r){
    const active=({player:"club",doc:"docs",miedit:"micro",meedit:"meso",planned:"planned/"+r.id})[r.p] || r.p;
    if(r.p==="planned")$("#future").open=true;
    for(const a of $$("#nav a")){
      a.classList.toggle("on",a.dataset.n===active);
      if(a.dataset.n===active)a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    }
    open=false;
    document.body.dataset.page=r.p;
    display();
  }
  return {init,select,theme};
})();
