/* ============================================================
   CoachBoard v0.6 · файл 12: cloud.js
   Облачное хранение данных (Фаза 2): JSONBin.io — без регистрации,
   без ключей в коде, binId + key хранятся локально в настройках.

   Как это работает:
   • Данные по-прежнему живут в IndexedDB (офлайн режим сохранён).
   • Каждое изменение отправляется в облако с задержкой ~3 сек.
   • При открытии на любом устройстве: если облачная копия новее
     локальной — загружается она. Работает «last-write-wins».
   • Настройки → Облако: создать хранилище / подключить существующее.

   Зависит от: core.js ($, es, ic), data.js (S, save, toast),
               storage.js (dbGet/dbPut, ST_MAIN)
   Подключать ПОСЛЕ storage.js, ДО events.js.
   ============================================================ */
"use strict";

var CB_CLOUD=(function(){
var BASE="https://api.jsonbin.io/v3/b",HDR={"X-Metadata":"{\"name\":\"coachboard-state\"}"},
LS_ID="cb.cloud.bin",LS_KEY="cb.cloud.key",_tid=null,_lastSync=0,_pending=null;

function cfg(){return{bin:localStorage.getItem(LS_ID)||"",key:localStorage.getItem(LS_KEY)||""}}
function setCfg(bin,key){try{localStorage.setItem(LS_ID,bin);localStorage.setItem(LS_KEY,key)}catch(e){}syncBadge()}
function off(){try{localStorage.removeItem(LS_ID);localStorage.removeItem(LS_KEY)}catch(e){}_lastSync=0;syncBadge()}
function headers(withMeta){var h={"Content-Type":"application/json"};if(cfg().key)h["X-Master-Key"]=cfg().key;if(withMeta)h["X-Bin-Metadata"]=HDR["X-Metadata"];return h}

/* --- запросы к API --- */
function api(url,opt){return fetch(url,opt).then(function(r){
if(!r.ok)return r.text().then(function(t){throw new Error("HTTP "+r.status)});return r.json()})}

function createBin(state){return api(BASE,{method:"POST",headers:headers(1),body:JSON.stringify({state:state,rev:Date.now()})})
.then(function(j){var id=j&&j.metadata?j.metadata.id:"";if(!id)throw new Error("нет ответа");setCfg(id,cfg().key);return id})}

function pushBin(state){var c=cfg();if(!c.bin)return Promise.reject(new Error("не подключено"));
return api(BASE+"/"+c.bin+"/latest",{method:"PUT",headers:headers(),body:JSON.stringify({state:state,rev:Date.now()})})}

function pullBin(){var c=cfg();if(!c.bin)return Promise.reject(new Error("не подключено"));
return api(BASE+"/"+c.bin+"/latest",{method:"GET",headers:headers()}).then(function(j){var d=j&&j.record?j.record:null;if(!d||!d.state)throw new Error("пустое облако");return d})}

/* самая свежая правка в состоянии (docs/micro/meso имеют upd) */
function latestUpd(st){var m=0;try{
["docs","micro","meso"].forEach(function(k){(st[k]||[]).forEach(function(o){if(o&&o.upd>m)m=o.upd})})}catch(e){}return m}

/* --- автосинк: debounce 3 сек после последнего save() --- */
function queue(){var c=cfg();if(!c.bin)return;clearTimeout(_tid);_tid=setTimeout(function(){
S.updAll=Date.now();
pushBin(S).then(function(){_lastSync=Date.now();syncBadge()}).catch(function(e){toast("Облако: не удалось сохранить ("+e.message+")","err")})},3000)}

/* --- статус в шапке --- */
function syncBadge(){var e=document.getElementById("syncdot");if(!e)return;var c=cfg();
if(!c.bin){e.className="sd off";e.textContent="Локально";e.title="Данные только на этом устройстве. Настройки → Облако"}
else if(_lastSync){e.className="sd ok";e.textContent="Облако ✓";e.title="Синхронизировано в "+new Date(_lastSync).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})}
else{e.className="sd on";e.textContent="Облако…";e.title="Ожидание синхронизации"}}

/* --- панель в настройках (вызывается из views.js, если функция есть) --- */
function panel(){var c=cfg();
var st=c.bin?'<p style="font-size:12.5px;color:var(--mu)">Хранилище подключено. Изменения уходят в облако автоматически через несколько секунд после правок. На других устройствах вставьте этот же ID и ключ.</p><div class="f"><label>ID хранилища</label><input class="in" id="cbBin" value="'+es(c.bin)+'" readonly></div>'
:'<p style="font-size="12.5px;color:var(--mu)"">Без облака данные живут только в этом браузере. Нажмите «Создать» — получите ID и ключ: впишите их на планшете/ПК, и занятия будут одни на всех устройствах. Нужен бесплатный мастер-ключ JSONBin: jsonbin.io → Sign up → Profile Settings → Master Access Key.</p><div class="f"><label>Мастер-ключ (jsonbin.io)</label><input class="in" id="cbKey" placeholder="$2a$10$..." value="'+es(c.key)+'"></div>';
return '<div class="card pc rv" style="--d:.15s;gap:12px"><h4 class="d" style="font-size:13px;color:var(--li)">'+ic("ul","i s")+' Облако (экспериментально)</h4>'+st+
'<div class="ca">'+(c.bin?
'<button class="btn p" data-a="cbpush">'+ic("ul","i s")+'Отправить сейчас</button><button class="btn" data-a="cbpull">'+ic("dl","i s")+'Загрузить из облака</button><button class="btn dg" data-a="cboff">'+ic("x","i s")+'Отключить</button>'
:(c.key?'<button class="btn p" data-a="cbcreate">'+ic("plus","i s")+'Создать хранилище</button>':'<button class="btn" data-a="cbkey">'+ic("check","i s")+'Сохранить ключ</button>')+
'<button class="btn" data-a="cbconnect">'+ic("edit","i s")+'Подключить по ID</button>')+'</div></div>'}

/* --- действия (вызываются из events.js) --- */
function actSaveKey(){var i=document.getElementById("cbKey");if(!i)return;var v=(i.value||"").trim();
if(!v){toast("Введите ключ","err");return}setCfg(cfg().bin,v);toast("Ключ сохранён");render(1)}
function actCreate(){var k=(document.getElementById("cbKey")||{}).value||cfg().key;
if(!k){toast("Сначала сохраните мастер-ключ","err");return}
if(cfg().bin){toast("Хранилище уже подключено","info");return}
setCfg("",k);toast("Создаю хранилище…","info");
createBin(S).then(function(id){_lastSync=Date.now();syncBadge();render(1);
modal("<h3>Хранилище создано</h3><p class=\"ms\">ID: <b>"+es(id)+"</b><br>Скопируйте ID и мастер-ключ — они нужны на других устройствах. Храните ключ в секрете!</p><div class=\"ma\"><button class=\"btn p\" data-a=\"mclose\">Понятно</button></div>")})
.catch(function(e){toast("Не удалось создать: "+e.message,"err")})}
function actConnect(){modal("<h3>Подключить хранилище</h3><div class=\"f\"><label>ID хранилища</label><input class=\"in\" id=\"cbCId\" placeholder=\"660f...\"></div><div class=\"f\"><label>Мастер-ключ</label><input class=\"in\" id=\"cbCK\" placeholder=\"$2a$10$...\"></div><div class=\"ma\"><button class=\"btn\" data-a=\"mclose\">Отмена</button><button class=\"btn p\" data-a=\"cbcdone\">Подключить</button></div>")}
function actConnectDone(){var id=((document.getElementById("cbCId")||{}).value||"").trim(),k=((document.getElementById("cbCK")||{}).value||"").trim();
if(!id||!k){toast("Заполните оба поля","err");return}setCfg(id,k);mclose();toast("Подключено, проверяю…","info");
pullBin().then(function(d){if(normState(d.state)){conf("В облаке есть данные","Облачная копия заменит локальную на этом устройстве.","Загрузить",function(){S=d.state;save();render(1);toast("Данные загружены из облака")})}else toast("Хранилище пусто или повреждено","err")})
.catch(function(e){toast("Ошибка: "+e.message+". Проверьте ID и ключ","err")})}
function actPush(){if(!cfg().bin){toast("Облако не подключено","err");return}
pushBin(S).then(function(){_lastSync=Date.now();syncBadge();toast("Отправлено в облако")}).catch(function(e){toast("Ошибка: "+e.message,"err")})}
function actPull(){pullBin().then(function(d){var p=normState(d.state);if(!p){toast("В облаке нет корректных данных","err");return}
conf("Заменить локальные данные?","Будет загружена облачная копия от "+new Date(d.rev||0).toLocaleString("ru-RU"), "Загрузить", function(){S=p;save();render(1);toast("Данные обновлены из облака")})})
.catch(function(e){toast("Ошибка: "+e.message,"err")})}
function actOff(){conf("Отключить облако?","Локальные данные останутся, синхронизация прекратится.","Отключить",function(){off();render(1);toast("Облако отключено")})}

/* --- точка входа: вызывается из events.js после bootLoad --- */
function init(){
syncBadge();
var c=cfg();if(!c.bin)return;
pullBin().then(function(d){var p=normState(d.state);
if(!p){toast("Облако: копия повреждена, работаю локально","err");return}
var local=Math.max(S?(S.updAll||0):0,latestUpd(S)),drev=Math.max(d.rev||0,latestUpd(p));
if(drev>local){S=p;S.updAll=Date.now();_lastSync=Date.now();persistNow(S);render(1);toast("Загружена облачная копия от "+new Date(drev).toLocaleString("ru-RU"),"info")}
else{_lastSync=Date.now();syncBadge();if(local>(d.rev||0))pushBin(S).catch(function(){})}
}).catch(function(e){toast("Облако недоступно ("+e.message+"), работаю офлайн","info")})
/* периодическая проверка: раз в 60 сек тянем облако (другое устройство могло сохранить) */
setInterval(function(){pullBin().then(function(d2){var p2=normState(d2.state);if(!p2)return;
var cur=latestUpd(S),cld=Math.max(d2.rev||0,latestUpd(p2));
if(cld>cur+5000){conf("Данные обновлены на другом устройстве","Облачная копия новее локальной. Перезагрузить страницу для загрузки?","Перезагрузить",function(){location.reload()})}
}).catch(function(){})},60000)}

/* хук: любое save() ставит задачу на отправку */
var _origSave=window.save;
window.save=function(){if(typeof _origSave==="function")_origSave.apply(this,arguments);queue()};

return{init:init,panel:panel,actSaveKey:actSaveKey,actCreate:actCreate,actConnect:actConnect,
actConnectDone:actConnectDone,actPush:actPush,actPull:actPull,actOff:actOff,cfg:cfg,badge:syncBadge}})();
