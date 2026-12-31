/* Односторонняя копия. Настройки подключения не входят в S и экспорт JSON.
   Для отправки читаем последнюю успешную локальную запись, а не открытую вкладку. */
"use strict";
var GitBackup=(()=>{
  const key="cb.github.backup",dirty="cb.github.pending",file="coachboard-backup.json";
  const repo="CoachBoard-data";
  let busy=false,timer,reason="",retry=30000;
  function config(){
    try{return JSON.parse(localStorage.getItem(key))}catch{return null}
  }
  function pending(){
    try{return localStorage.getItem(dirty)}catch{return null}
  }
  function blocked(c){return !c?.enabled || !!c.conflict}
  function statusConflict(c){
    return (c.conflict.sha?"Копия на GitHub изменилась.":"Файл копии на GitHub не найден.")+
      " Автоотправка приостановлена. Местные данные не изменены. Скачайте их перед выбором версии.";
  }
  function status(c){
    if(busy)return "Связь с GitHub…";
    if(reason)return reason;
    if(!c)return "Не подключено";
    if(c.conflict)return statusConflict(c);
    if(!c.enabled)return "На GitHub уже есть копия. Выберите восстановление или замену.";
    if(pending())return navigator.onLine?"Изменения ожидают отправки":"Нет сети. Отправим при подключении.";
    if(c.restored)return "Копия восстановлена. Автокопирование включено.";
    return c.last?"Копия сохранена · "+new Date(c.last).toLocaleString("ru-RU"):
      "Автокопирование включено. Первая копия появится после сохранения изменений.";
  }
  function panel(){
    const c=config();
    const owner=location.hostname.endsWith(".github.io")?location.hostname.split(".")[0]:"";
    const sendLabel=c?.conflict?"Отправить данные этого устройства":c?.enabled?"Сохранить сейчас":"Заменить копию на GitHub";
    return `<section class="card pc github-backup" id="gitBackup">
      <h4>Резервные копии · GitHub</h4>
      <p>Локальные данные остаются основными. Через 15 секунд после правки сохраняем полную копию. Предыдущие версии доступны в истории файла на GitHub.</p>
      ${c?`<b>${es(c.owner)}/${repo}</b>`:`<ol>
        <li><a href="https://github.com/new?name=${repo}&amp;visibility=private" target="_blank" rel="noopener noreferrer">Создайте ${repo}</a> в своём аккаунте. Выберите Private и добавьте README.</li>
        <li><a href="https://github.com/settings/personal-access-tokens/new?name=CoachBoard&amp;contents=write" target="_blank" rel="noopener noreferrer">Создайте fine-grained token</a>. В Only select repositories укажите только ${repo}. В Permissions выберите Contents → Read and write.</li>
      </ol>
      <label class="f">Логин GitHub<input class="in" id="gitOwner" value="${es(owner)}" autocapitalize="none" spellcheck="false"></label>
      <label class="f">Токен GitHub<input class="in" id="gitToken" type="password" autocomplete="off"></label>
      <p>Токен сохранится в этом браузере без шифрования. Используйте личное устройство и только тестовые данные.</p>`}
      <p role="status">${es(status(c))}</p>
      <div class="ca">${c?`<button class="btn p" data-git="send">${sendLabel}</button>
        ${c.conflict?'<button class="btn" data-a="expall">Скачать местную копию</button>':""}
        <button class="btn" data-git="restore">Восстановить с GitHub</button>
        <button class="btn gh" data-git="off">Отключить</button>`:
        '<button class="btn p" data-git="connect">Подключить GitHub</button>'}</div>
    </section>`;
  }
  function refresh(rebuild=false){
    const box=$("#gitBackup");
    if(!box)return;
    const c=config();
    if(rebuild || !!box.querySelector('[data-a="expall"]')!==!!c?.conflict)box.outerHTML=panel();
    else box.querySelector('[role=status]').textContent=status(c);
    $$("#gitBackup [data-git]").forEach(b=>b.disabled=busy);
  }
  class Problem extends Error{}
  class Rejected extends Problem{
    constructor(code){
      super(code===409?"Конфликт записи на GitHub (409). Версия файла не изменилась.":
        "GitHub отклонил запись (422). Проверьте правила записи в ветку и размер файла. Попробуйте позже.");
      this.code=code;
    }
  }
  async function api(c,path="",body){
    if(!/^[a-z\d-]{1,39}$/i.test(c.owner) || !c.token)throw new Problem("Укажите логин и токен GitHub.");
    const response=await fetch("https://api.github.com/repos/"+c.owner+"/"+repo+path,{
      method:body?"PUT":"GET",redirect:"error",cache:"no-store",credentials:"omit",
      headers:{Authorization:"Bearer "+c.token,Accept:"application/vnd.github+json","Content-Type":"application/json"},
      body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)
    });
    if(response.status===404 && path==="/contents" && !body)return [];
    if([401,403,404].includes(response.status))throw new Problem("Проверьте логин, приватный репозиторий, срок и права токена · "+response.status);
    if(body && [409,422].includes(response.status))throw new Rejected(response.status);
    if(!body && response.status===409)throw new Problem("GitHub не может прочитать ветку (409). Проверьте, что в репозитории есть README.");
    if(!response.ok)throw new Error();
    return response.json();
  }
  async function check(c){
    const info=await api(c);
    if(info.private!==true)throw new Problem("Нужен приватный репозиторий. Данные не отправлены.");
  }
  async function latest(c){
    const files=await api(c,"/contents");
    const entry=files.find(item=>item.name===file);
    if(entry && entry.type!=="file")throw new Problem("Проверьте тип файла копии на GitHub.");
    return entry?.sha || null;
  }
  function encode(snapshot){
    const bytes=new TextEncoder().encode(JSON.stringify(snapshot));
    let binary="";
    for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return btoa(binary);
  }
  function decode(blob){
    try{
      const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(blob.content),c=>c.charCodeAt(0))));
      if(data.format==="cb.full"){delete data.format;return data}
    }catch{}
    throw new Problem("Не удалось прочитать копию. Локальные данные сохранены.");
  }
  function schedule(delay=15000){
    clearTimeout(timer);
    if(!blocked(config()) && pending() && navigator.onLine)timer=setTimeout(()=>run("auto"),delay);
    refresh();
  }
  function queue(){
    if(!config()?.enabled)return;
    try{localStorage.setItem(dirty,uid())}
    catch{return toast("Не удалось поставить копию GitHub в очередь.","err")}
    reason="";
    schedule();
  }
  // При потере ответа PUT сохраняем только отпечаток попытки, без второй копии базы.
  async function fingerprint(content){
    if(!globalThis.crypto?.subtle)return null;
    const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(content));
    return btoa(String.fromCharCode(...new Uint8Array(digest)));
  }
  function remember(c,changes){
    const active=config();
    if(!active || active.token!==c.token || active.owner!==c.owner || active.sha!==c.sha ||
       active.enabled!==c.enabled || active.attempt!==c.attempt || active.conflict?.sha!==c.conflict?.sha)
      throw new Problem("Подключение изменилось в другой вкладке. Проверьте статус копии.");
    const next={...c,...changes};
    localStorage.setItem(key,JSON.stringify(next));
    return next;
  }
  async function compare(c,content,rejection){
    const sha=await latest(c);
    if(sha===c.sha){
      if(rejection)throw rejection;
      return {c};
    }
    if(sha){
      const blob=await api(c,"/git/blobs/"+sha);
      const remote=blob.content?.replace(/\s/g,"");
      if(remote===content)return {c,sha};
      // GitHub принял предыдущую отправку, а на устройстве уже есть новые правки.
      if(!rejection && remote && c.attempt && await fingerprint(remote)===c.attempt)
        return {c:remember(c,{sha,attempt:null})};
    }
    const paused=remember(c,{conflict:{sha},attempt:null});
    throw new Problem(statusConflict(paused));
  }
  async function send(c,manual){
    const mark=pending();
    let state=S;
    if(!manual){
      const fallback=localStorage.getItem(KEY);
      state=fallback?JSON.parse(fallback):await dbGet(ST_MAIN,"S");
    }
    if(!state || !normState(cl(state)))throw new Problem("Нет корректной локальной записи. Отправка остановлена.");
    const body={message:"Резервная копия CoachBoard [skip ci]",content:encode(fullBackup(state))};
    let sha;
    if(c.attempt){
      const previous=await compare(c,body.content);
      c=previous.c;
      sha=previous.sha;
    }
    if(!sha){
      c=remember(c,{attempt:await fingerprint(body.content)});
      if(c.sha)body.sha=c.sha;
      try{
        const saved=await api(c,"/contents/"+file,body);
        sha=saved.content.sha;
      }catch(e){
        if(!(e instanceof Rejected))throw e;
        const result=await compare(c,body.content,e);
        sha=result.sha;
      }
    }
    if(!sha)throw new Error();
    remember(c,{sha,enabled:true,attempt:null,conflict:null,restored:false,last:Date.now()});
    if(pending()===mark)localStorage.removeItem(dirty);
    retry=30000;
    if(manual)toast("Копия сохранена на GitHub");
  }
  async function run(action,approved){
    if(busy)return;
    let c=config();
    if(action==="auto" && (blocked(c) || !pending()))return;
    if(action==="auto" && ($("#modal [data-a=cfyes]") || document.body.inert))return schedule();
    if(action!=="connect" && !c)return refresh(true);
    if(action==="off")return conf("Отключить GitHub?","Токен и очередь будут удалены из браузера. Все копии останутся на GitHub.","Отключить",()=>{
      clearTimeout(timer);
      localStorage.removeItem(key);
      localStorage.removeItem(dirty);
      reason="";
      refresh(true);
    });
    if(action==="send" && blocked(c))return conf("Заменить копию на GitHub?",
      "Данные этого устройства станут последней копией на GitHub. Предыдущая версия останется в истории файла. Автоотправка возобновится.",
      "Заменить",()=>run("replace",c));
    busy=true;
    reason="";
    refresh();
    let rebuild=false;
    try{
      if(action==="connect"){
        const next={owner:$("#gitOwner").value.trim(),token:$("#gitToken").value.trim()};
        await check(next);
        next.sha=await latest(next);
        next.enabled=!next.sha;
        localStorage.removeItem(dirty);
        localStorage.setItem(key,JSON.stringify(next));
        rebuild=true;
      }else{
        await check(c);
        if(action==="restore"){
          const sha=await latest(c);
          if(!sha)throw new Problem("На GitHub ещё нет копии.");
          const data=decode(await api(c,"/git/blobs/"+sha));
          if(!normState(cl(data)))throw new Problem("Копия повреждена или её версия не поддерживается.");
          confirmRestore(data,"Восстановить с GitHub?",()=>{
            if(config()?.token!==c.token || config()?.owner!==c.owner)return;
            localStorage.removeItem(dirty);
            localStorage.setItem(key,JSON.stringify({...c,sha,enabled:true,last:null,restored:true,conflict:null,attempt:null}));
          });
        }else{
          if(action==="replace"){
            // Подтверждение относится только к версии, показанной до открытия окна.
            c=remember(approved,{sha:approved.conflict?approved.conflict.sha:approved.sha,
              conflict:null,enabled:false,attempt:null});
          }
          await send(c,action!=="auto");
        }
      }
    }catch(e){
      reason=e instanceof Problem?e.message:"Не удалось сохранить копию или связаться с GitHub.";
      if((!(e instanceof Problem) || e instanceof Rejected && e.code===409) && !blocked(config()) && pending()){
        reason+=" Повторим автоматически.";
        schedule(retry);
        retry=Math.min(retry*2,600000);
      }
      toast(reason,"err");
    }finally{
      busy=false;
      refresh(rebuild || action==="replace");
      if(!reason && pending())schedule();
    }
  }
  document.addEventListener("click",ev=>{
    const button=ev.target.closest("#gitBackup [data-git]");
    if(button)run(button.dataset.git);
  });
  addEventListener("online",()=>schedule(500));
  addEventListener("offline",()=>schedule());
  return {panel,queue,init:()=>schedule(1000)};
})();
