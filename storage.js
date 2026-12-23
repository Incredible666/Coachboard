/* ============================================================
   CoachBoard v0.5 · файл 11: storage.js
   IndexedDB вместо localStorage: потолок снят (сотни МБ),
   автокопия раз в сутки (хранится 14 последних), аварийный
   откат в localStorage если IndexedDB недоступна.
   Зависит от: core.js (td), data.js (KEY, toast, seed, mcNorm)
   ============================================================ */
"use strict";
var DB_NAME="coachboard",DB_VER=1,ST_MAIN="state",ST_BAK="backups",_db=null,_lsFail=false;

function dbOpen(){return new Promise(function(res,rej){
if(_db)return res(_db);
if(!window.indexedDB)return rej(new Error("no-idb"));
var rq=indexedDB.open(DB_NAME,DB_VER);
rq.onupgradeneeded=function(){var db=rq.result;
if(!db.objectStoreNames.contains(ST_MAIN))db.createObjectStore(ST_MAIN);
if(!db.objectStoreNames.contains(ST_BAK))db.createObjectStore(ST_BAK)};
rq.onsuccess=function(){_db=rq.result;res(_db)};
rq.onerror=function(){rej(rq.error)}})}

function dbPut(store,key,val){return dbOpen().then(function(db){return new Promise(function(res,rej){
var tx=db.transaction(store,"readwrite");tx.objectStore(store).put(val,key);
tx.oncomplete=function(){res()};tx.onerror=function(){rej(tx.error)}})})}
function dbDel(store,key){return dbOpen().then(function(db){return new Promise(function(res,rej){
var tx=db.transaction(store,"readwrite");tx.objectStore(store).delete(key);
tx.oncomplete=function(){res()};tx.onerror=function(){rej(tx.error)}})})}
function dbGet(store,key){return dbOpen().then(function(db){return new Promise(function(res,rej){
var tx=db.transaction(store,"readonly");var rq=tx.objectStore(store).get(key);
rq.onsuccess=function(){res(rq.result)};rq.onerror=function(){rej(rq.error)}})})}
function dbAllKeys(store){return dbOpen().then(function(db){return new Promise(function(res,rej){
var tx=db.transaction(store,"readonly"),st=tx.objectStore(store);
if(st.getAllKeys){var rq=st.getAllKeys();rq.onsuccess=function(){res(rq.result||[])};rq.onerror=function(){rej(rq.error)};return}
var out=[],cur=st.openCursor();
cur.onsuccess=function(){var c=cur.result;if(c){out.push(c.key);c.continue()}else res(out)};
cur.onerror=function(){rej(cur.error)}})})}

/* приведение любой загруженной копии к рабочему виду */
function normState(p){if(!p||!Array.isArray(p.docs))return null;
p.views=p.views||[];p.micro=p.micro||[];p.meso=p.meso||[];p.micro.forEach(mcNorm);p.v=9;return p}

/* СОХРАНЕНИЕ: пишется в IndexedDB; при отказе — аварийно в localStorage */
function persistNow(state){
dbPut(ST_MAIN,"S",state).then(function(){_lsFail=false}).catch(function(){
try{localStorage.setItem(KEY,JSON.stringify(state));
if(!_lsFail){_lsFail=true;toast("IndexedDB недоступна — пишу в localStorage (лимит 5 МБ)","err")}
}catch(e){toast("НЕ СОХРАНИЛОСЬ! Сделайте копию: Настройки → Скачать копию","err")}})}

/* ЗАГРУЗКА при старте: IndexedDB → миграция из localStorage → демо */
function bootLoad(){
return dbGet(ST_MAIN,"S").then(function(v){
if(v){var p=normState(v);if(p)return p}
var raw=null;try{raw=localStorage.getItem(KEY)}catch(e){}
if(raw){var q=null;try{q=JSON.parse(raw)}catch(e){}q=normState(q);
if(q)return dbPut(ST_MAIN,"S",q).then(function(){try{localStorage.removeItem(KEY)}catch(e){}return q})}
return normState(seed())}).catch(function(){
var raw=null;try{raw=localStorage.getItem(KEY)}catch(e){}
if(raw){var q=null;try{q=JSON.parse(raw)}catch(e){}q=normState(q);if(q)return q}
return normState(seed())})}

/* АВТОКОПИЯ РАЗ В СУТКИ (ключ = дата), храним 14 последних */
function dailyBackup(state){
return dbAllKeys(ST_BAK).then(function(keys){
var t=td();if(keys.indexOf(t)>=0)return null;
keys.sort();var del=keys.slice(0,Math.max(0,keys.length-13));
return Promise.all(del.map(function(k){return dbDel(ST_BAK,k)})).then(function(){return dbPut(ST_BAK,t,state)})})}
function listBackups(){return dbAllKeys(ST_BAK).then(function(k){k.sort();k.reverse();return k})}
function restoreBackup(key){return dbGet(ST_BAK,key).then(function(v){var p=normState(v);
if(!p)throw new Error("bad backup");return dbPut(ST_MAIN,"S",p).then(function(){return p})})}

/* инфо-тост при старте: режим + свежая копия */
function storageBadge(){
listBackups().then(function(k){
toast("Хранилище: "+(_lsFail?"localStorage (аварийно)":"IndexedDB")+". Автокопий: "+k.length+(k[0]?", свежая от "+k[0]:""),"info")}).catch(function(){})}
