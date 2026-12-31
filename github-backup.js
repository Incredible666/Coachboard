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
  function status(c){
    if(busy)return "Связь с GitHub…";
    if(reason)return reason;
    if(!c)return "Не подключено";
    if(!c.enabled)return "На GitHub уже есть копия. Выберите восстановление или замену.";
    if(pending())return navigator.onLine?"Изменения ожидают отправки":"Нет сети. Отправим при подключении.";
    if(c.restored)return "Копия восстановлена. Автокопирование включено.";
    return c.last?"Копия сохранена · "+new Date(c.last).toLocaleString("ru-RU"):
      "Автокопирование включено. Первая копия появится после сохранения изменений.";
  }
  function panel(){
    const c=config();
    const owner=location.hostname.endsWith(".github.io")?location.hostname.split(".")[0]:"";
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
      <div class="ca">${c?`<button class="btn p" data-git="send">${c.enabled?"Сохранить сейчас":"Заменить копию на GitHub"}</button>
        <button class="btn" data-git="restore">Восстановить с GitHub</button>
        <button class="btn gh" data-git="off">Отключить</button>`:
        '<button class="btn p" data-git="connect">Подключить GitHub</button>'}</div>
    </section>`;
  }
  function refresh(rebuild=false){
    const box=$("#gitBackup");
    if(!box)return;
    if(rebuild)box.outerHTML=panel();
    else{
      box.querySelector('[role=status]').textContent=status(config());
      box.querySelectorAll("button").forEach(b=>b.disabled=busy);
    }
  }
  class Problem extends Error{}
  async function api(c,path="",body){
    if(!/^[a-z\d-]{1,39}$/i.test(c.owner) || !c.token)throw new Problem("Укажите логин и токен GitHub.");
    const response=await fetch("https://api.github.com/repos/"+c.owner+"/"+repo+path,{
      method:body?"PUT":"GET",redirect:"error",cache:"no-store",credentials:"omit",
      headers:{Authorization:"Bearer "+c.token,Accept:"application/vnd.github+json","Content-Type":"application/json"},
      body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)
    });
    if(response.status===404 && path==="/contents" && !body)return [];
    if([401,403,404].includes(response.status))throw new Problem("Проверьте логин, приватный репозиторий, срок и права токена · "+response.status);
    if([409,422].includes(response.status))throw new Problem("Копия изменилась или запись отклонена. Проверьте файл на GitHub и подключитесь заново.");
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
    if(config()?.enabled && pending() && navigator.onLine)timer=setTimeout(()=>run("auto"),delay);
    refresh();
  }
  function queue(){
    if(!config()?.enabled)return;
    try{localStorage.setItem(dirty,uid())}
    catch{return toast("Не удалось поставить копию GitHub в очередь.","err")}
    reason="";
    schedule();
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
    // GitHub примет замену только при совпадении версии, известной этому браузеру.
    if(c.sha)body.sha=c.sha;
    const saved=await api(c,"/contents/"+file,body);
    if(config()?.token!==c.token || config()?.owner!==c.owner)return;
    localStorage.setItem(key,JSON.stringify({...c,sha:saved.content.sha,enabled:true,restored:false,last:Date.now()}));
    if(pending()===mark)localStorage.removeItem(dirty);
    retry=30000;
    if(manual)toast("Копия сохранена на GitHub");
  }
  async function run(action){
    if(busy)return;
    const c=config();
    if(action==="auto" && (!c?.enabled || !pending()))return;
    if(action==="auto" && ($("#modal [data-a=cfyes]") || document.body.inert))return schedule();
    if(action!=="connect" && !c)return refresh(true);
    if(action==="off")return conf("Отключить GitHub?","Токен и очередь будут удалены из браузера. Все копии останутся на GitHub.","Отключить",()=>{
      clearTimeout(timer);
      localStorage.removeItem(key);
      localStorage.removeItem(dirty);
      reason="";
      refresh(true);
    });
    if(action==="send" && !c.enabled)return conf("Заменить копию на GitHub?",
      "Текущие данные этого браузера станут последней версией. Дальнейшие правки будут отправляться автоматически.",
      "Заменить",()=>run("replace"));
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
            localStorage.setItem(key,JSON.stringify({...c,sha,enabled:true,last:null,restored:true}));
          });
        }else await send(c,action!=="auto");
      }
    }catch(e){
      reason=e instanceof Problem?e.message:"Не удалось сохранить копию или связаться с GitHub.";
      if(!(e instanceof Problem) && pending()){
        reason+=" Повторим автоматически.";
        schedule(retry);
        retry=Math.min(retry*2,600000);
      }
      toast(reason,"err");
    }finally{
      busy=false;
      refresh(rebuild);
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
