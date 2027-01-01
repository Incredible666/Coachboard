/* ============================================================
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
tx.oncomplete=function(){res()};tx.onabort=function(){rej(tx.error)}})})}
function dbDel(store,key){return dbOpen().then(function(db){return new Promise(function(res,rej){
var tx=db.transaction(store,"readwrite");tx.objectStore(store).delete(key);
tx.oncomplete=function(){res()};tx.onabort=function(){rej(tx.error)}})})}
function dbGet(store,key){return dbOpen().then(function(db){return new Promise(function(res,rej){
var tx=db.transaction(store,"readonly");var rq=tx.objectStore(store).get(key);
rq.onsuccess=function(){res(rq.result)};rq.onerror=function(){rej(rq.error)}})})}
function dbAllKeys(store){return dbOpen().then(function(db){return new Promise(function(res,rej){
var tx=db.transaction(store,"readonly"),st=tx.objectStore(store);
if(st.getAllKeys){var rq=st.getAllKeys();rq.onsuccess=function(){res(rq.result||[])};rq.onerror=function(){rej(rq.error)};return}
var out=[],cur=st.openCursor();
cur.onsuccess=function(){var c=cur.result;if(c){out.push(c.key);c.continue()}else res(out)};
cur.onerror=function(){rej(cur.error)}})})}

/* Снимки из JSON, IndexedDB и облака проверяем целиком до замены S.
   Для полного восстановления важны и исходные ID, и точное содержимое
   полей. Частичный импорт (io.js) создаёт новые записи отдельно. */
function isRecord(value){
  return value!==null && typeof value==="object" && !Array.isArray(value);
}

function validId(id){
  // ID используются также в атрибутах HTML и маршрутах.
  return typeof id==="string" && /^[a-zA-Z0-9_-]+$/.test(id);
}

function validCollection(items,check){
  var ids=new Set();
  return Array.isArray(items) && items.every(function(item){
    if(!isRecord(item) || !validId(item.id) || ids.has(item.id))return false;
    ids.add(item.id);
    return !check || check(item);
  });
}

function validCard(card){
  return typeof card.desc==="string" && isRecord(card.p) && isRecord(card.dr) &&
    Array.isArray(card.dr.shapes) && card.dr.shapes.every(validShape);
}

function validDoc(d){
  return Calendar.validDoc(d) && typeof d.age==="string" && validDateField(d.date) &&
    Array.isArray(d.tasks) && d.tasks.every(t=>typeof t==="string") &&
    Array.isArray(d.roster) && d.roster.every(r=>isRecord(r) && validId(r.pid) && Attendance.valid(r.attendance)) &&
    isRecord(d.an) && validCollection(d.cards,validCard);
}

function validDateField(value){
  return typeof value==="string" && /^(?:\d{4,}-\d\d-\d\d)?$/.test(value);
}

function validMicro(m){
  if(!validDateField(m.from) || !validDateField(m.to))return false;
  if(!Array.isArray(m.days) || !m.days.every(d=>isRecord(d) &&
    (d.second===undefined || isRecord(d.second)) && daySessions(d).every(slot=>
      (!slot.docId || validId(slot.docId)) && (!slot.preRef || validId(slot.preRef)) &&
      (!slot.theoryRef || validId(slot.theoryRef)) &&
      ["tasks","nature","magnitude","pre","theory","time","volume","md","place","subject"].every(k=>
        slot[k]==null || typeof slot[k]==="string"))))return false;
  if(m.goals!=null && !Array.isArray(m.goals))return false;
  mcNorm(m);
  return m.goals.every(g=>isRecord(g) && (g.t===undefined || typeof g.t==="string") && (!g.topicKind || Object.hasOwn(Themes.kinds,g.topicKind))) && m.days.every(d=>validDateField(d.date)) &&
    ["string","number"].includes(typeof m.weekNo) && Number.isFinite(Number(m.weekNo));
}

function validMeso(m){
  if(m.periodSource!==undefined){
    const src=m.periodSource;
    if(!isRecord(src) || !validId(src.annualId) || !Array.isArray(src.periods) || !src.periods.length ||
      !Season.validDay(m.from) || !Season.validDay(m.to) || m.to!==microDate(m.from,27) || m.weeks?.length!==4 ||
      !Season.validPeriods({from:m.from,to:m.to,periods:src.periods}))return false;
  }
  return validDateField(m.from) && validDateField(m.to) &&
    typeof m.goals==="string" && Array.isArray(m.weeks) &&
    m.weeks.every(w=>isRecord(w) && (!w.microId || validId(w.microId)) &&
      (w.days===undefined || (Array.isArray(w.days) && w.days.length<=7 &&
        w.days.every(d=>isRecord(d) &&
          (d.exerciseRefs===undefined || (Array.isArray(d.exerciseRefs) && d.exerciseRefs.every(id=>id===null || validId(id)))) &&
          ["focus","exercises","extra"].every(k=>d[k]===undefined || typeof d[k]==="string")))));
}

function supportedVersion(version){
  return version===undefined || [8,9,DATA_VERSION].includes(version);
}

function normState(p){
  if(!isRecord(p))return null;
  // Старые файлы cb.full не содержали номера версии и настроек.
  if(!supportedVersion(p.v))return null;
  if(p.v!==DATA_VERSION){
    if(p.views===undefined)p.views=[];
    if(p.micro===undefined)p.micro=[];
    if(p.meso===undefined)p.meso=[];
    if(p.set===undefined)p.set={theme:"dark"};
  }
  if(!isRecord(p.set) || !isRecord(p.club) ||
     !["ages","places","loads","regimes","periods"].every(k=>Array.isArray(p.club[k])))return null;
  if(!p.club.regimes.every(v=>typeof v==="string"))return null;
  // Прежде в заводском списке также были два характера занятия.
  // Они остаются в NAT и в заполненных неделях. Пользовательские списки сохраняем.
  if(!p.club.weeklyRegimes){
    const legacy=[...defaultRegimes,"Восстановительный","Игровой"];
    if(legacy.every((v,i)=>p.club.regimes[i]===v))p.club.regimes.splice(2,2);
    p.club.weeklyRegimes=true;
  }
  if(!validCollection(p.docs,validDoc) || !validCollection(p.ex,validCard) ||
     !Players.validRoster(p.players) || !validCollection(p.views,v=>typeof v.q==="string") ||
     !validCollection(p.micro,validMicro) || !validCollection(p.meso,validMeso))return null;
  if(!Calendar.valid(p.club.schedule) || !Depth.valid(p.club,p.players))return null;
  if(!Tactics.valid(p.club.tactics) || !Themes.normalize(p))return null;
  ensureMainTeam(p.club);
  for(const card of [...p.ex,...p.docs.flatMap(d=>d.cards)])Pitch.upgrade(card.dr);
  p.v=DATA_VERSION;
  return p;
}

/* Ключ текущей версии в localStorage существует только после аварийной
   записи. Удаляем его лишь после завершения транзакции IndexedDB. */
async function persistNow(state){
  try{
    await dbPut(ST_MAIN,"S",state);
    try{localStorage.removeItem(KEY)}catch(e){}
    _lsFail=false;
    return true;
  }catch(e){
    try{
      localStorage.setItem(KEY,JSON.stringify(state));
    }catch(error){
      toast("Не удалось сохранить данные. Скачайте копию в настройках.","err");
      return false;
    }
    if(!_lsFail)toast("IndexedDB недоступна. Данные записаны в localStorage.","err");
    _lsFail=true;
    return true;
  }
}

async function bootLoad(){
  var stored,raw,source,readError;
  try{
    stored=await dbGet(ST_MAIN,"S");
  }catch(error){
    readError=error;
    _lsFail=true;
  }
  if(stored && !supportedVersion(stored.v))throw new Error("Версия базы не поддерживается");
  try{
    // Аварийная запись v10 новее последней успешной записи в IndexedDB.
    // Ключи старых версий ищем только при отсутствии основной базы.
    for(var key of (stored===undefined ? [KEY,"coachboard.v9","coachboard.v8"] : [KEY])){
      raw=localStorage.getItem(key);
      if(raw!==null){source=key;break}
    }
  }catch(error){
    if(stored===undefined)throw error;
  }
  // Ошибка чтения существующей базы не означает, что она пуста.
  if(!source && readError && readError.message!=="no-idb")throw readError;
  if(!source && stored===undefined){
    // Демо на новом устройстве не является новой правкой. Иначе при
    // первой синхронизации его даты могут вытеснить облачную копию.
    var demo=seed();
    for(var item of [...demo.docs,...demo.micro,...demo.meso])item.upd=0;
    return demo;
  }
  var data=source ? JSON.parse(raw) : stored;
  var version=data && data.v;
  var state=normState(data);
  if(!state)throw new Error("Некорректные данные или неподдерживаемая версия");
  if(source || version!==DATA_VERSION){
    if(await persistNow(state) && !_lsFail && source && source!==KEY){
      try{localStorage.removeItem(source)}catch(e){}
    }
  }
  return state;
}

/* АВТОКОПИЯ РАЗ В СУТКИ (ключ = дата), храним 14 последних */
async function dailyBackup(state){
  var keys=await dbAllKeys(ST_BAK),today=td();
  if(keys.includes(today))return;
  // Если новая копия не записалась, все предыдущие должны остаться.
  await dbPut(ST_BAK,today,state);
  var expired=keys.sort().slice(0,Math.max(0,keys.length-13));
  await Promise.all(expired.map(key=>dbDel(ST_BAK,key)));
}
function listBackups(){return dbAllKeys(ST_BAK).then(function(k){k.sort();k.reverse();return k})}
/* инфо-тост при старте: режим + свежая копия */
function storageBadge(){
listBackups().then(function(k){
toast("Хранилище: "+(_lsFail?"localStorage (аварийно)":"IndexedDB")+". Автокопий: "+k.length+(k[0]?", свежая от "+k[0]:""),"info")}).catch(function(){})}
