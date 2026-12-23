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
toast("Хранилище: "+(_lsFail?"localStorage (аварийно)":"IndexedDB")+". Автокопий: "+k.length+(k[0]?", свежая от "+k[0]:""),"info")}).catch(function(){})}(--chalk);
  line-height:1.5;overflow:hidden;height:var(--vh,100dvh);-webkit-tap-highlight-color:transparent}
::-webkit-scrollbar{width:10px;height:10px}
::-webkit-scrollbar-track{background:var(--pitch2)}
::-webkit-scrollbar-thumb{background:linear-gradient(var(--lime),var(--teal));border-radius:8px;border:2px solid var(--pitch2)}
::-webkit-scrollbar-thumb:hover{background:linear-gradient(var(--lime),var(--sky))}
::-webkit-scrollbar-corner{background:var(--pitch2)}
*{scrollbar-width:thin;scrollbar-color:var(--teal) var(--pitch2)}
button,input,select,textarea{font:inherit;color:inherit}
button{background:none;border:none;cursor:pointer}
:focus-visible{outline:2px solid var(--lime);outline-offset:2px}
.d{font-family:var(--fd);text-transform:uppercase;letter-spacing:.04em;font-weight:700}
.bg{position:fixed;inset:0;z-index:0;background:var(--mesh);pointer-events:none}
.bg .drift{position:absolute;inset:-20%;opacity:.7;animation:drift 34s ease-in-out infinite alternate;
  background:radial-gradient(520px 320px at 30% 40%,color-mix(in srgb,var(--lime) 12%,transparent),transparent 65%)}
@keyframes drift{0%{transform:translate3d(-6%,-4%,0) scale(1)}100%{transform:translate3d(10%,8%,0) scale(1.18)}}
.bg .pl{position:absolute;inset:0;opacity:.055;color:var(--chalk)}
.bg .grain{position:absolute;inset:0;opacity:.05;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
.top{position:fixed;top:0;left:0;right:0;height:var(--topH);z-index:60;display:flex;align-items:center;gap:10px;
  padding:0 12px;background:color-mix(in srgb,var(--pitch) 86%,transparent);backdrop-filter:blur(16px);border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:9px;flex:none}
.brand .mk{width:32px;height:32px;border-radius:10px;background:var(--grad);display:grid;place-items:center;color:#06120c;box-shadow:var(--glow)}
.brand .mk svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}
.brand b{font-family:var(--fd);font-size:17px;text-transform:uppercase;letter-spacing:.04em;white-space:nowrap}
.brand b i{font-style:normal;color:var(--lime)}
.pname{display:flex;align-items:center;gap:6px;min-width:0;flex:1}
.pname input{background:var(--surf);border:1px solid var(--line);border-radius:9px;padding:6px 10px;font-size:13px;font-weight:600;min-width:0;width:100%;max-width:220px}
.pname input:focus{outline:none;border-color:var(--lime)}
.badge{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;
  padding:4px 9px;border-radius:99px;border:1px solid var(--line2);color:var(--mute);white-space:nowrap;background:var(--surf)}
.badge i{width:7px;height:7px;border-radius:50%;background:var(--ok);flex:none}
.badge.warn i{background:var(--warn)}.badge.bad i{background:var(--danger)}
.tools{display:flex;gap:6px;align-items:center;flex:none}
.btn{display:inline-flex;align-items:center;gap:7px;padding:8px 13px;border-radius:11px;font-size:12.5px;font-weight:700;
  border:1px solid var(--line2);background:var(--surf2);transition:.16s;white-space:nowrap;min-height:38px}
.btn:hover{border-color:var(--lime);color:var(--lime);transform:translateY(-1px)}
.btn:active{transform:scale(.98)}
.btn.p{background:var(--grad);color:#06120c;border-color:transparent;box-shadow:var(--glow)}
.btn.p:hover{color:#06120c;filter:brightness(1.08)}
.btn.dg{color:var(--danger);border-color:color-mix(in srgb,var(--danger) 45%,transparent)}
.btn.sm{padding:6px 10px;font-size:11.5px;min-height:32px}
.btn:disabled{opacity:.4;pointer-events:none}
.ib{width:38px;height:38px;border-radius:11px;display:inline-grid;place-items:center;border:1px solid var(--line);
  background:var(--surf2);color:var(--mute);flex:none;transition:.16s}
.ib:hover{color:var(--lime);border-color:var(--lime)}
.ib.on{color:var(--lime);border-color:var(--lime);background:color-mix(in srgb,var(--lime) 14%,transparent)}
.ib.dg:hover{color:var(--danger);border-color:var(--danger)}
svg.i{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
svg.i.s{width:15px;height:15px}svg.i.l{width:22px;height:22px}
.seg{display:none;gap:4px;padding:4px;border-radius:12px;background:var(--surf);border:1px solid var(--line)}
.seg button{padding:6px 11px;border-radius:9px;font-size:11.5px;font-weight:800;color:var(--mute);white-space:nowrap}
.seg button.on{background:var(--grad);color:#06120c}
.ws{position:fixed;top:var(--topH);left:0;right:0;bottom:var(--dockH);z-index:10;display:grid;
  grid-template-columns:252px minmax(0,1fr) minmax(0,1fr);gap:10px;padding:10px}
.pane{background:linear-gradient(168deg,var(--surf),var(--surf2));border:1px solid var(--line);border-radius:16px;
  display:flex;flex-direction:column;min-height:0;min-width:0;overflow:hidden;box-shadow:var(--sh);
  animation:rise .5s cubic-bezier(.2,.8,.25,1) both}
.pane:nth-child(1){animation-delay:.04s}.pane:nth-child(2){animation-delay:.11s}.pane:nth-child(3){animation-delay:.18s}
@keyframes rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.ph{display:flex;align-items:center;gap:8px;padding:9px 11px;border-bottom:1px solid var(--line);flex:none;min-height:46px}
.ph h3{font-family:var(--fd);font-size:12.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--mute)}
.ph .sp{flex:1}
.fsearch{display:flex;gap:6px;padding:8px 9px;border-bottom:1px solid var(--line);flex:none}
.fsearch .wrap{position:relative;flex:1;min-width:0}
.fsearch .wrap svg{position:absolute;left:9px;top:50%;transform:translateY(-50%);color:var(--faint)}
.fsearch input{width:100%;background:var(--pitch2);border:1px solid var(--line);border-radius:9px;padding:7px 9px 7px 30px;font-size:12.5px}
.fsearch input:focus{outline:none;border-color:var(--lime)}
.chips{display:flex;gap:5px;padding:7px 9px;overflow-x:auto;flex:none;border-bottom:1px solid var(--line)}
.chip{padding:4px 10px;border-radius:99px;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;
  border:1px solid var(--line);background:var(--pitch2);color:var(--mute);white-space:nowrap;transition:.14s}
.chip:hover{color:var(--chalk);border-color:var(--line2)}
.chip.on{background:color-mix(in srgb,var(--lime) 16%,transparent);border-color:var(--lime);color:var(--lime)}
.flist{flex:1;overflow-y:auto;padding:7px;display:flex;flex-direction:column;gap:6px;min-height:0}
.fitem{position:relative;display:flex;align-items:center;gap:8px;padding:8px 9px;border-radius:11px;background:var(--pitch2);
  border:1px solid var(--line);cursor:pointer;transition:.14s;overflow:hidden}
.fitem::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--fc,var(--lime))}
.fitem:hover{border-color:var(--line2);transform:translateX(2px)}
.fitem.on{border-color:var(--lime);background:color-mix(in srgb,var(--lime) 10%,var(--pitch2));box-shadow:var(--glow)}
.fitem.drag{opacity:.4}
.fitem.over{border-color:var(--sky);box-shadow:0 -2px 0 var(--sky)}
.fitem .ck{width:16px;height:16px;accent-color:var(--lime);flex:none;cursor:pointer}
.fitem .hd{color:var(--faint);cursor:grab;touch-action:none;flex:none;display:grid;place-items:center;width:16px}
.fitem .nm{flex:1;min-width:0}
.fitem .nm b{display:block;font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fitem .nm small{font-size:10px;color:var(--faint);font-family:var(--fm)}
.fitem .dot{width:6px;height:6px;border-radius:50%;background:var(--amber);flex:none}
.fbulk{display:flex;gap:6px;align-items:center;padding:8px 9px;border-top:1px solid var(--line);flex:none;
  background:color-mix(in srgb,var(--sky) 8%,transparent);font-size:11.5px;font-weight:700;flex-wrap:wrap}
.fbulk b{color:var(--sky)}
.railfoot{padding:8px 9px;border-top:1px solid var(--line);display:flex;gap:6px;flex-wrap:wrap;flex:none}
.tabs{display:flex;gap:5px;padding:7px 8px;overflow-x:auto;border-bottom:1px solid var(--line);flex:none;background:var(--pitch2)}
.tab{display:inline-flex;align-items:center;gap:7px;padding:6px 10px;border-radius:9px;font-size:12px;font-weight:700;
  border:1px solid var(--line);background:var(--surf);color:var(--mute);white-space:nowrap;transition:.14s}
.tab:hover{color:var(--chalk)}
.tab.on{background:color-mix(in srgb,var(--lime) 14%,transparent);border-color:var(--lime);color:var(--lime)}
.tab .x{opacity:.55;display:grid;place-items:center}
.tab .x:hover{opacity:1;color:var(--danger)}
.edhead{display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid var(--line);flex:none;font-size:11px;color:var(--faint)}
.edhead .path{font-family:var(--fm);color:var(--mute);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.edwrap{position:relative;flex:1;min-height:0;background:var(--edbg);overflow:hidden}
.gut{position:absolute;left:0;top:0;bottom:0;width:46px;background:var(--gut);border-right:1px solid var(--line);overflow:hidden;z-index:3;pointer-events:none}
.gut .gin{padding:12px 8px 40vh 0;text-align:right;font-family:var(--fm);font-size:var(--fs,13px);line-height:var(--lh,1.6);color:var(--faint)}
.gut .gin div{height:calc(var(--fs,13px) * var(--lh,1.6));white-space:nowrap}
.gut .gin div.cur{color:var(--lime);font-weight:700}
.hl,.ta{position:absolute;inset:0;margin:0;border:0;padding:12px 14px 40vh 58px;font-family:var(--fm);
  font-size:var(--fs,13px);line-height:var(--lh,1.6);tab-size:var(--tab,2);letter-spacing:0;word-spacing:0}
.hl{z-index:1;pointer-events:none;overflow:hidden;color:var(--chalk);background:transparent}
.ta{z-index:2;background:transparent;color:transparent;caret-color:var(--lime);resize:none;outline:none;overflow:auto;-webkit-text-fill-color:transparent}
.ta::selection{background:color-mix(in srgb,var(--lime) 34%,transparent)}
.nowrap .hl{white-space:pre}
.wrap .hl{white-space:pre-wrap;overflow-wrap:break-word;word-break:break-word}
.wrap .ta{white-space:pre-wrap;overflow-wrap:break-word;word-break:break-word}
.nogut .hl,.nogut .ta{padding-left:14px}
.nogut .gut{display:none}
.t-key{color:var(--t-key);font-weight:600}.t-str{color:var(--t-str)}.t-num{color:var(--t-num)}
.t-com{color:var(--t-com);font-style:italic}.t-fn{color:var(--t-fn)}.t-tag{color:var(--t-tag);font-weight:600}
.t-attr{color:var(--t-attr)}.t-pun{color:var(--t-pun)}.t-op{color:var(--t-op)}.t-prop{color:var(--t-prop)}.t-val{color:var(--t-val)}
.findbar{display:flex;gap:6px;align-items:center;padding:7px 9px;border-bottom:1px solid var(--line);background:var(--pitch2);flex:none}
.findbar input{flex:1;min-width:0;background:var(--surf);border:1px solid var(--line);border-radius:8px;padding:6px 9px;font-size:12.5px;font-family:var(--fm)}
.findbar input:focus{outline:none;border-color:var(--lime)}
.findbar .cnt{font-size:11px;color:var(--mute);font-family:var(--fm);white-space:nowrap}
.sym{display:flex;gap:5px;padding:6px 8px;overflow-x:auto;border-top:1px solid var(--line);background:var(--pitch2);flex:none;min-height:var(--symH);align-items:center}
.sym button{min-width:38px;height:34px;padding:0 9px;border-radius:9px;border:1px solid var(--line);background:var(--surf);
  font-family:var(--fm);font-size:13px;font-weight:700;color:var(--chalk);flex:none;transition:.12s}
.sym button:hover{border-color:var(--lime);color:var(--lime)}
.sym button:active{background:var(--lime);color:#06120c;transform:scale(.94)}
.sym button.w{min-width:auto;font-family:'Segoe UI',system-ui;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--mute)}
.sym .sep{width:1px;height:22px;background:var(--line2);flex:none;margin:0 2px}
.stage{flex:1;min-height:0;overflow:auto;padding:12px;display:flex;justify-content:center;align-items:flex-start;
  background:repeating-linear-gradient(45deg,color-mix(in srgb,var(--chalk) 3%,transparent) 0 10px,transparent 10px 20px),var(--pitch2)}
.sizer{position:relative;flex:none}
.frame{background:#fff;border-radius:12px;overflow:hidden;transform-origin:top left;
  box-shadow:0 26px 60px -26px rgba(0,0,0,.85),0 0 0 1px var(--line2)}
.frame iframe{display:block;border:0;width:100%;height:100%;background:#fff}
.pvbar{display:flex;gap:6px;align-items:center;padding:7px 9px;border-bottom:1px solid var(--line);flex:none;flex-wrap:wrap}
.dot3{display:flex;gap:4px;margin-right:4px}
.dot3 i{width:8px;height:8px;border-radius:50%;display:block}
.url{flex:1;min-width:70px;font-family:var(--fm);font-size:11px;color:var(--faint);background:var(--pitch2);border:1px solid var(--line);
  border-radius:99px;padding:4px 11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pulse{animation:pulse .6s ease}
@keyframes pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--lime) 60%,transparent)}100%{box-shadow:0 0 0 16px transparent}}
.cons{flex:none;height:170px;border-top:1px solid var(--line);display:flex;flex-direction:column;background:var(--pitch2);min-height:0}
.cons.hid{height:38px}
.cons.hid .cbody{display:none}
.chead{display:flex;align-items:center;gap:7px;padding:7px 10px;flex:none;cursor:pointer}
.chead h3{font-family:var(--fd);font-size:11.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--mute)}
.cnt-b{font-size:10px;font-weight:800;padding:2px 7px;border-radius:99px;background:var(--surf2);color:var(--mute);border:1px solid var(--line)}
.cnt-b.err{background:color-mix(in srgb,var(--danger) 18%,transparent);color:var(--danger);border-color:var(--danger)}
.cnt-b.warn{background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn);border-color:var(--warn)}
.cbody{flex:1;overflow-y:auto;padding:4px 8px 8px;font-family:var(--fm);font-size:11.5px;min-height:0}
.crow{display:flex;gap:8px;padding:4px 7px;border-radius:7px;border-left:2px solid var(--line2);margin-bottom:3px;
  background:var(--surf);animation:fadein .2s both;word-break:break-word}
@keyframes fadein{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
.crow .tm{color:var(--faint);flex:none;font-size:10px}
.crow.error{border-left-color:var(--danger);color:color-mix(in srgb,var(--danger) 80%,var(--chalk))}
.crow.warn{border-left-color:var(--warn);color:color-mix(in srgb,var(--warn) 80%,var(--chalk))}
.crow.info,.crow.system{border-left-color:var(--info);color:var(--mute)}
.crow.log{border-left-color:var(--teal)}
.cempty{color:var(--faint);font-size:11.5px;padding:10px;text-align:center;font-family:'Segoe UI',system-ui}
.dock{position:fixed;left:0;right:0;bottom:0;height:var(--dockH);z-index:55;display:flex;align-items:center;gap:12px;
  padding:0 12px;overflow-x:auto;background:color-mix(in srgb,var(--pitch) 92%,transparent);backdrop-filter:blur(16px);border-top:1px solid var(--line2)}
.ctl{display:flex;align-items:center;gap:7px;flex:none;padding:5px 10px;border-radius:11px;background:var(--surf);border:1px solid var(--line)}
.ctl>label{font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:var(--faint);white-space:nowrap}
.ctl .val{font-family:var(--fd);font-size:12.5px;color:var(--lime);min-width:34px;text-align:right}
input[type=range]{-webkit-appearance:none;appearance:none;height:5px;border-radius:99px;background:var(--raise);width:84px;cursor:pointer}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:17px;height:17px;border-radius:50%;background:var(--lime);
  border:2px solid var(--pitch);box-shadow:0 0 0 1px var(--lime);cursor:pointer}
input[type=range]::-moz-range-thumb{width:15px;height:15px;border-radius:50%;background:var(--lime);border:2px solid var(--pitch);cursor:pointer}
.stp{display:flex;align-items:center;gap:2px}
.stp button{width:24px;height:24px;border-radius:7px;border:1px solid var(--line);background:var(--surf2);font-weight:800;line-height:1;color:var(--mute)}
.stp button:hover{color:var(--lime);border-color:var(--lime)}
.stp b{font-family:var(--fd);font-size:13px;color:var(--lime);min-width:20px;text-align:center}
.sw{position:relative;width:40px;height:22px;border-radius:99px;background:var(--raise);border:1px solid var(--line2);flex:none;transition:.18s}
.sw::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--faint);transition:.18s}
.sw.on{background:color-mix(in srgb,var(--lime) 26%,transparent);border-color:var(--lime)}
.sw.on::after{left:20px;background:var(--lime);box-shadow:0 0 8px var(--lime)}
.ctl select{background:var(--surf2);border:1px solid var(--line);border-radius:8px;padding:5px 7px;font-size:11.5px;font-weight:700;color:var(--chalk)}
.ctl select:focus{outline:none;border-color:var(--lime)}
.ctl.dis{opacity:.42}
#toasts{position:fixed;right:12px;bottom:calc(var(--dockH) + 12px);z-index:120;display:flex;flex-direction:column;gap:8px;max-width:min(360px,calc(100vw - 24px))}
.tt{display:flex;gap:9px;align-items:flex-start;padding:11px 13px;border-radius:13px;background:color-mix(in srgb,var(--raise) 96%,transparent);
  border:1px solid var(--line2);box-shadow:var(--sh);backdrop-filter:blur(10px);position:relative;overflow:hidden;animation:pop .24s cubic-bezier(.2,.9,.3,1.2) both}
@keyframes pop{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}
.tt .tx{flex:1;font-size:12.5px;font-weight:600}
.tt.ok svg{color:var(--ok)}.tt.err svg{color:var(--danger)}.tt.info svg{color:var(--info)}
.tt .act{color:var(--lime);font-weight:800;font-size:12px;white-space:nowrap}
.tt .bar{position:absolute;left:0;bottom:0;height:2.5px;background:var(--grad);animation:shrink linear both}
@keyframes shrink{from{width:100%}to{width:0}}
.scrim{position:fixed;inset:0;z-index:100;background:rgba(3,10,6,.7);backdrop-filter:blur(7px);display:flex;justify-content:flex-end;animation:fadein .18s both}
.drawer{width:min(470px,100%);height:100%;overflow-y:auto;background:linear-gradient(168deg,var(--surf),var(--pitch2));
  border-left:1px solid var(--line2);padding:18px;animation:slidein .28s cubic-bezier(.2,.8,.25,1) both}
@keyframes slidein{from{transform:translateX(30px);opacity:0}to{transform:none;opacity:1}}
.drawer h2{font-family:var(--fd);font-size:19px;text-transform:uppercase;margin-bottom:4px}
.drawer .sub{color:var(--mute);font-size:12.5px;margin-bottom:16px}
.drawer h4{font-family:var(--fd);font-size:12px;text-transform:uppercase;letter-spacing:.07em;color:var(--lime);margin:18px 0 8px}
.drawer p{font-size:13px;color:var(--mute);margin-bottom:9px}
.drawer ol,.drawer ul{margin:0 0 10px 18px;font-size:13px;color:var(--mute)}
.drawer li{margin-bottom:6px}
.drawer code{font-family:var(--fm);font-size:12px;background:var(--pitch2);padding:1px 6px;border-radius:5px;color:var(--lime)}
.kv{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;font-size:12.5px;margin-bottom:12px}
.kv dt{color:var(--faint);font-weight:700}
.kv dd{font-family:var(--fm);color:var(--chalk);word-break:break-all}
.card{background:var(--pitch2);border:1px solid var(--line);border-radius:13px;padding:13px;margin-bottom:10px}
.card.tip{border-color:color-mix(in srgb,var(--lime) 40%,transparent);background:color-mix(in srgb,var(--lime) 7%,var(--pitch2))}
.card b{color:var(--chalk)}
.modalwrap{position:fixed;inset:0;z-index:110;background:rgba(3,10,6,.72);backdrop-filter:blur(7px);display:grid;place-items:center;padding:16px;animation:fadein .16s both}
.modal{width:100%;max-width:520px;max-height:calc(100% - 32px);overflow-y:auto;background:linear-gradient(168deg,var(--surf),var(--surf2));
  border:1px solid var(--line2);border-radius:18px;padding:20px;box-shadow:var(--sh);animation:pop .24s both}
.modal h3{font-family:var(--fd);font-size:18px;text-transform:uppercase;margin-bottom:5px}
.modal .sub{color:var(--mute);font-size:12.5px;margin-bottom:14px}
.fld{display:flex;flex-direction:column;gap:5px;margin-bottom:11px}
.fld label{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:var(--faint)}
.fld input,.fld select,.fld textarea{background:var(--pitch2);border:1px solid var(--line);border-radius:10px;padding:9px 11px;font-size:13.5px;width:100%}
.fld input:focus,.fld select:focus,.fld textarea:focus{outline:none;border-color:var(--lime)}
.mact{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px}
.sres{display:flex;flex-direction:column;gap:5px;max-height:50vh;overflow-y:auto;margin-top:10px}
.srow{text-align:left;padding:8px 10px;border-radius:10px;background:var(--pitch2);border:1px solid var(--line);width:100%}
.srow:hover{border-color:var(--lime)}
.srow b{font-size:12px;color:var(--lime);display:block}
.srow span{font-family:var(--fm);font-size:11px;color:var(--mute);display:block;white-space:pre-wrap;word-break:break-all}
.srow mark{background:color-mix(in srgb,var(--amber) 40%,transparent);color:var(--chalk);border-radius:3px}
.vw{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:var(--pitch2);border:1px solid var(--line);margin-bottom:6px}
.vw b{flex:1;font-size:12.5px}
.empty{padding:26px 14px;text-align:center;color:var(--faint);font-size:12.5px;display:flex;flex-direction:column;align-items:center;gap:9px}
.empty svg{width:30px;height:30px;stroke-width:1.5;color:var(--line2)}
.ghost{position:fixed;z-index:200;pointer-events:none;padding:8px 12px;border-radius:10px;background:var(--raise);
  border:1px solid var(--lime);box-shadow:var(--sh);font-size:12.5px;font-weight:700;opacity:.94}
@media(max-width:1180px){
  .ws{grid-template-columns:220px minmax(0,1fr)}
  .pane.view{display:none}
  body[data-view=view] .pane.code{display:none}
  body[data-view=view] .pane.view{display:flex}
  body[data-view=files] .ws{grid-template-columns:1fr}
  body[data-view=files] .pane.code,body[data-view=files] .pane.view{display:none}
  .seg{display:flex}.brand b{display:none}
}
@media(max-width:820px){
  .ws{grid-template-columns:1fr;padding:8px;gap:8px}
  .pane.rail{display:none}
  body[data-view=files] .pane.rail{display:flex}
  body[data-view=code] .pane.view{display:none}
  body[data-view=view] .pane.code{display:none}
  body[data-view=view] .pane.view{display:flex}
  .pname input{max-width:120px}.top{gap:7px;padding:0 9px}
  .cons{height:140px}.dock{gap:9px;padding:0 9px}
  #toasts{left:9px;right:9px;max-width:none}
}
@media(max-width:560px){
  .brand .mk{width:29px;height:29px}.pname{display:none}
  .btn .lbl{display:none}.btn{padding:8px 10px}
  .seg button{padding:6px 8px;font-size:11px}
}
@media(prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;transition-duration:.01ms!important}}
</style>
</head>
<body data-view="code">
<div class="bg" aria-hidden="true">
  <div class="drift"></div>
  <svg class="pl" viewBox="0 0 1050 680" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-width="2.5">
    <rect x="28" y="28" width="994" height="624"/><path d="M525 28v624"/><circle cx="525" cy="340" r="73"/>
    <rect x="28" y="179" width="132" height="322"/><rect x="890" y="179" width="132" height="322"/>
    <rect x="28" y="267" width="44" height="146"/><rect x="978" y="267" width="44" height="146"/>
  </svg>
  <div class="grain"></div>
</div>

<header class="top">
  <div class="brand">
    <span class="mk"><svg viewBox="0 0 24 24"><rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="M12 4.5v15"/><circle cx="12" cy="12" r="2.6"/></svg></span>
    <b>Coach<i>Studio</i></b>
  </div>
  <div class="pname"><input id="pname" value="CoachBoard" aria-label="Название проекта" spellcheck="false"></div>
  <div class="seg" id="seg">
    <button data-a="view" data-v="files">Файлы</button>
    <button data-a="view" data-v="code" class="on">Код</button>
    <button data-a="view" data-v="view">Просмотр</button>
  </div>
  <span class="badge" id="storeBadge"><i></i><span>хранилище</span></span>
  <div class="tools">
    <button class="ib" data-a="help" title="Как работать с планшета" id="helpBtn"></button>
    <button class="ib" data-a="search" title="Поиск по всем файлам" id="searchBtn"></button>
    <button class="ib" data-a="views" title="Сохранённые виды" id="viewsBtn"></button>
    <button class="btn p" data-a="run" id="runBtn"></button>
  </div>
</header>

<main class="ws">
  <aside class="pane rail">
    <div class="ph"><h3>Файлы проекта</h3><span class="sp"></span>
      <button class="ib" data-a="newfile" title="Новый файл" id="newBtn"></button>
    </div>
    <div class="fsearch">
      <div class="wrap"><svg class="i s" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
        <input id="fq" placeholder="Фильтр по имени…" spellcheck="false"></div>
    </div>
    <div class="chips" id="chips"></div>
    <div class="flist" id="flist"></div>
    <div id="bulk"></div>
    <div class="railfoot">
      <button class="btn sm" data-a="import" id="impBtn"></button>
      <button class="btn sm" data-a="importzip" id="impZipBtn"></button>
      <button class="btn sm p" data-a="exportzip" id="expBtn"></button>
    </div>
  </aside>

  <section class="pane code">
    <div class="tabs" id="tabs"></div>
    <div class="edhead">
      <span class="path" id="edPath">—</span>
      <span id="edPos" class="mono">Стр 1 · Кол 1</span>
      <button class="ib" style="width:30px;height:30px" data-a="find" title="Найти в файле" id="findBtn"></button>
      <button class="ib" style="width:30px;height:30px" data-a="info" title="Сведения о файле" id="infoBtn"></button>
    </div>
    <div id="findbar"></div>
    <div class="edwrap nowrap" id="edwrap">
      <div class="gut"><div class="gin" id="gin"></div></div>
      <pre class="hl" id="hl" aria-hidden="true"></pre>
      <textarea class="ta" id="ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Редактор кода"></textarea>
    </div>
    <div class="sym" id="sym"></div>
  </section>

  <section class="pane view">
    <div class="pvbar">
      <span class="dot3"><i style="background:var(--red)"></i><i style="background:var(--amber)"></i><i style="background:var(--teal)"></i></span>
      <span class="url" id="pvUrl">index.html</span>
      <button class="ib" style="width:32px;height:32px" data-a="run" title="Обновить предпросмотр" id="reloadBtn"></button>
      <button class="ib" style="width:32px;height:32px" data-a="popout" title="Открыть в новой вкладке" id="popBtn"></button>
    </div>
    <div class="stage" id="stage"><div class="sizer" id="sizer"><div class="frame" id="frame">
      <iframe id="pv" title="Предпросмотр приложения" sandbox="allow-scripts allow-same-origin allow-modals allow-popups allow-forms allow-downloads"></iframe>
    </div></div></div>
    <div class="cons" id="cons">
      <div class="chead" data-a="constoggle">
        <h3>Консоль</h3>
        <span class="cnt-b" id="cAll">0</span>
        <span class="cnt-b err" id="cErr">0</span>
        <span class="cnt-b warn" id="cWarn">0</span>
        <span class="sp" style="flex:1"></span>
        <button class="ib" style="width:28px;height:28px" data-a="consclear" title="Очистить" id="cClear"></button>
      </div>
      <div class="cbody" id="cbody"></div>
    </div>
  </section>
</main>

<div class="dock" id="dock"></div>
<div id="toasts"></div>
<div id="layer"></div>
<input type="file" id="pick" multiple hidden>
<input type="file" id="pickZip" accept=".zip,application/zip" hidden>

<script>
"use strict";
/* ================= утилиты ================= */
var $=function(s){return document.querySelector(s)};
var $$=function(s){return [].slice.call(document.querySelectorAll(s))};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function uid(){return Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3)}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function bytes(n){return n<1024?n+" Б":n<1048576?(n/1024).toFixed(1)+" КБ":(n/1048576).toFixed(2)+" МБ"}
function dt(t){var d=new Date(t);return d.toLocaleDateString("ru-RU")+" "+d.toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})}
function debounce(fn,ms){var t;return function(){var a=arguments,c=this;clearTimeout(t);t=setTimeout(function(){fn.apply(c,a)},ms)}}
function plural(n,a,b,c){var m=n%100;if(m>10&&m<15)return c;var k=n%10;return k===1?a:k>1&&k<5?b:c}
var ICON={
 play:'<path d="M6 4l14 8-14 8z"/>',plus:'<path d="M12 5v14M5 12h14"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 114 2.3c-.9.6-1.6 1.1-1.6 2.2"/><path d="M12 17.2v.1"/>',
 mark:'<path d="M6 3h12v18l-6-4.5L6 21z"/>',refresh:'<path d="M20 11a8 8 0 10-2.3 6"/><path d="M20 4v7h-7"/>',
 out:'<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',check:'<path d="M4 12.5l5 5L20 6.5"/>',
 alert:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18.2v.1"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.2v.1"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
 dl:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',ul:'<path d="M12 15V3M7 8l5-5 5 5M4 21h16"/>',
 zip:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 3v4M12 9v2M12 13v2"/>',
 grip:'<circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 4H5a2 2 0 00-2 2v11"/>',
 edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
 file:'<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/>',
 undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 016 6v2"/>',
 redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 00-6 6v2"/>',
 eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>'
};
function ic(n,c){return '<svg class="'+(c||"i")+'" viewBox="0 0 24 24">'+(ICON[n]||"")+'</svg>'}
function langOf(n){var e=(n.split(".").pop()||"").toLowerCase();
 if(e==="html"||e==="htm")return"html"; if(e==="css")return"css";
 if(e==="js"||e==="mjs")return"js"; if(e==="json")return"json";
 if(e==="md"||e==="txt")return"md"; return"txt"}
var LC={html:"var(--amber)",css:"var(--sky)",js:"var(--lime)",json:"var(--mag)",md:"var(--teal)",txt:"var(--faint)"};

/* ================= подсветка ================= */
var SPEC={
 js:[[ /\/\*[\s\S]*?\*\/|\/\/[^\n]*/,'com'],
     [ /"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`/,'str'],
     [ /\b(?:0x[\da-fA-F]+|\d+(?:\.\d+)?)\b/,'num'],
     [ /\b(?:var|let|const|function|return|if|else|for|while|do|new|typeof|instanceof|this|true|false|null|undefined|break|continue|switch|case|default|try|catch|finally|throw|class|extends|async|await|of|in|delete|void|yield|static)\b/,'key'],
     [ /[A-Za-z_$][\w$]*(?=\s*\()/,'fn'],
     [ /[{}()[\];,.]/,'pun'],
     [ /[+\-*/%=<>!&|?:^~]+/,'op']],
 css:[[ /\/\*[\s\S]*?\*\//,'com'],
     [ /"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'/,'str'],
     [ /@[\w-]+/,'key'],
     [ /#[0-9a-fA-F]{3,8}\b/,'num'],
     [ /\b\d+(?:\.\d+)?(?:px|em|rem|%|s|ms|vh|vw|deg|fr)?\b/,'num'],
     [ /[-\w]+(?=\s*:)/,'attr'],
     [ /[.#][\w-]+|::?[\w-]+/,'tag'],
     [ /[{}();,:]/,'pun']],
 html:[[ /<!--[\s\S]*?-->/,'com'],
     [ /<!DOCTYPE[^>]*>/i,'key'],
     [ /"[^"]*"|'[^']*'/,'str'],
     [ /<\/?[\w-]+|\/?>/,'tag'],
     [ /[\w-]+(?=\s*=)/,'attr'],
     [ /=/,'op']],
 json:[[ /"(?:\\[\s\S]|[^"\\])*"(?=\s*:)/,'attr'],
     [ /"(?:\\[\s\S]|[^"\\])*"/,'str'],
     [ /\b(?:true|false|null)\b/,'key'],
     [ /-?\b\d+(?:\.\d+)?\b/,'num'],
     [ /[{}[\],:]/,'pun']],
 md:[[ /^#{1,6}[^\n]*/,'key'],
     [ /`[^`\n]*`/,'str'],
     [ /\*\*[^*\n]+\*\*/,'fn'],
     [ /^\s*[-*+]\s/,'op'],
     [ /\[[^\]\n]*\]\([^)\n]*\)/,'attr']]
};
var RX={};
function rxFor(l){if(!RX[l])RX[l]=new RegExp(SPEC[l].map(function(s){return"("+s[0].source+")"}).join("|"),"gm");return RX[l]}
function highlight(code,lang){
 if(!ST.set.hl||code.length>140000||!SPEC[lang])return esc(code);
 var sp=SPEC[lang],rx=rxFor(lang),out="",last=0,m;rx.lastIndex=0;
 while((m=rx.exec(code))!==null){
  if(m[0]===""){rx.lastIndex++;continue}
  if(m.index>last)out+=esc(code.slice(last,m.index));
  var cls="pun",i;
  for(i=1;i<m.length;i++){if(m[i]!==undefined){cls=sp[i-1][1];break}}
  var t=m[0];
  if(t.indexOf("\n")>=0){
   out+=t.split("\n").map(function(p){return p?'<span class="t-'+cls+'">'+esc(p)+"</span>":""}).join("\n");
  }else out+='<span class="t-'+cls+'">'+esc(t)+"</span>";
  last=m.index+t.length;
 }
 return out+esc(code.slice(last));
}

/* ================= состояние ================= */
var DEMO_HTML='<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Микроцикл недели</title>\n<link rel="stylesheet" href="style.css">\n</head>\n<body>\n<header>\n  <h1>Микроцикл <em>недели</em></h1>\n  <p>Демо-проект CoachBoard. Нажмите «Импорт» и выберите свои файлы.</p>\n</header>\n<div class="bar">\n  <input id="q" placeholder="Поиск по дню или задаче…">\n  <button id="add">+ Тренировка</button>\n</div>\n<div id="grid" class="grid"></div>\n<footer id="stat"></footer>\n<script src="app.js"><\/script>\n</body>\n</html>\n';
var DEMO_CSS=':root{--bg:#08150f;--sf:#112a1d;--ch:#eff7ec;--mu:#96b3a0;--li:#aef03c;--te:#25c39a;--am:#ffb524;--re:#ff5252}\n*{box-sizing:border-box;margin:0;padding:0}\nbody{font-family:Segoe UI,system-ui,sans-serif;background:var(--bg);color:var(--ch);padding:20px;line-height:1.5}\nh1{font-size:26px;text-transform:uppercase;letter-spacing:.03em}\nh1 em{font-style:normal;color:var(--li)}\nheader p{color:var(--mu);font-size:13px;margin:6px 0 16px}\n.bar{display:flex;gap:8px;margin-bottom:14px}\n.bar input{flex:1;background:var(--sf);border:1px solid rgba(214,240,214,.2);border-radius:10px;padding:10px 12px;color:var(--ch)}\n.bar button{background:linear-gradient(115deg,var(--li),var(--te));color:#08150f;border:0;border-radius:10px;padding:10px 16px;font-weight:700;cursor:pointer}\n.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}\n.card{background:var(--sf);border:1px solid rgba(214,240,214,.16);border-radius:14px;padding:14px;transition:.18s}\n.card:hover{transform:translateY(-3px);border-color:var(--li)}\n.card h3{font-size:15px;margin-bottom:4px}\n.card .date{font-size:11px;color:var(--mu)}\n.card .task{font-size:12.5px;color:var(--mu);margin:8px 0}\n.tag{display:inline-block;font-size:10.5px;font-weight:800;text-transform:uppercase;padding:3px 9px;border-radius:99px;cursor:pointer}\n.tag.high{background:rgba(255,181,36,.18);color:var(--am)}\n.tag.mid{background:rgba(37,195,154,.18);color:var(--te)}\n.tag.off{background:rgba(150,179,160,.16);color:var(--mu)}\n.tag.game{background:rgba(255,82,82,.18);color:var(--re)}\n.card .del{margin-top:10px;background:none;border:1px solid rgba(255,82,82,.4);color:var(--re);border-radius:8px;padding:5px 10px;font-size:11px;cursor:pointer}\nfooter{margin-top:18px;font-size:12px;color:var(--mu)}\n.empty{padding:30px;text-align:center;color:var(--mu);border:2px dashed rgba(214,240,214,.2);border-radius:14px}\n';
var DEMO_JS='var DAYS=[\n {id:1,wd:"Пн",date:"23.11",md:"MD-4",load:"high",task:"Продвижение зона 1-2 по флангу"},\n {id:2,wd:"Вт",date:"24.11",md:"MD-3",load:"high",task:"Техника удара разными способами"},\n {id:3,wd:"Ср",date:"25.11",md:"MD-2",load:"off",task:"Выходной"},\n {id:4,wd:"Чт",date:"26.11",md:"MD-1",load:"mid",task:"Завершение атаки по флангу"},\n {id:5,wd:"Пт",date:"27.11",md:"MD",load:"game",task:"Игра с Динамо"},\n {id:6,wd:"Сб",date:"28.11",md:"MD+1",load:"off",task:"Восстановление"},\n {id:7,wd:"Вс",date:"29.11",md:"MD",load:"game",task:"Игра с Красногвардейцем"}\n];\nvar LABEL={high:"Высокая",mid:"Средняя",off:"Выходной",game:"Игра"};\nvar ORDER=["high","mid","game","off"],q="",seq=8,removed=null;\nfunction render(){\n  var list=DAYS.filter(function(d){\n    return !q||(d.wd+" "+d.task+" "+d.md).toLowerCase().indexOf(q)>=0;\n  });\n  var g=document.getElementById("grid");\n  if(!list.length){g.innerHTML=\'<div class="empty">Ничего не найдено</div>\';}\n  else g.innerHTML=list.map(function(d){\n    return \'<article class="card"><h3>\'+d.wd+\' · \'+d.md+\'</h3>\'+\n      \'<div class="date">\'+d.date+\'</div>\'+\n      \'<div class="task">\'+d.task+\'</div>\'+\n      \'<span class="tag \'+d.load+\'" data-cycle="\'+d.id+\'">\'+LABEL[d.load]+\'</span>\'+\n      \'<br><button class="del" data-del="\'+d.id+\'">Удалить</button></article>\';\n  }).join("");\n  document.getElementById("stat").textContent=\n    DAYS.length+" дней · "+DAYS.filter(function(d){return d.load==="game"}).length+" игр · "+\n    DAYS.filter(function(d){return d.load==="off"}).length+" выходных";\n}\ndocument.addEventListener("click",function(e){\n  var c=e.target.getAttribute("data-cycle"),d=e.target.getAttribute("data-del");\n  if(c){DAYS.forEach(function(x){if(x.id==c)x.load=ORDER[(ORDER.indexOf(x.load)+1)%4]});render();}\n  if(d){var i=DAYS.findIndex(function(x){return x.id==d});\n    if(i>=0){removed={item:DAYS[i],at:i};DAYS.splice(i,1);render();\n      console.warn("Удалён день: "+removed.item.wd);}}\n});\ndocument.getElementById("q").addEventListener("input",function(e){q=e.target.value.toLowerCase();render()});\ndocument.getElementById("add").addEventListener("click",function(){\n  DAYS.push({id:seq++,wd:"Новый",date:"—",md:"MD",load:"mid",task:"Новая тренировка"});\n  render();console.log("Добавлен день, всего "+DAYS.length);\n});\nrender();\nconsole.log("Демо загружено: "+DAYS.length+" дней");\n';
var DEMO_MD='# Демо-проект CoachBoard\n\nЭто стартовый набор, чтобы вы сразу увидели связку **редактор → предпросмотр → консоль**.\n\n## Замените его своим проектом\n1. Нажмите `Импорт` внизу левой колонки.\n2. Выберите ваши файлы: index.html, style.css, core.js, draw.js, data.js, forms.js, views.js, io.js, editor.js, events.js.\n3. Демо будет заменено, проект откроется в предпросмотре.\n\n## Что работает\n- Правка кода с подсветкой и символьной панелью для сенсорного ввода.\n- Живой предпросмотр: index.html собирается вместе со своими css и js.\n- Консоль ловит console.log и ошибки со строками.\n- Экспорт ZIP — этот архив можно выложить на Netlify прямо с планшета.\n\nПодробности — кнопка «?» в шапке.\n';
function mkFile(name,code){var t=Date.now();return{id:uid(),name:name,code:code,lang:langOf(name),created:t,modified:t,dirty:false,undo:[],redo:[]}}
function seedFiles(){return[mkFile("index.html",DEMO_HTML),mkFile("style.css",DEMO_CSS),mkFile("app.js",DEMO_JS),mkFile("README.md",DEMO_MD)]}
var ST={name:"CoachBoard",files:[],active:null,views:[],
 set:{fs:13,lh:1.6,tab:2,theme:"pole",wrap:false,gut:true,hl:true,auto:true,dev:"full",zoom:100},
 ui:{view:"code",filter:"all",q:"",sort:"manual",sel:{},find:"",findOpen:false,consOpen:true}};
var THEMES=[["pole","Поле"],["mel","Мел"],["prozhektor","Прожектор"],["magma","Магма"]];
var DEVICES=[["full","По ширине"],["1280","Ноутбук 1280"],["1024","Планшет 1024"],["820","Планшет 820"],["390","Телефон 390"]];
function seedViews(){return[
 {id:uid(),name:"Планшет · альбом",set:{fs:13,lh:1.6,tab:2,wrap:false,gut:true,hl:true,auto:true,dev:"full",zoom:100},view:"code"},
 {id:uid(),name:"Телефон · крупный код",set:{fs:16,lh:1.7,tab:2,wrap:true,gut:false,hl:true,auto:false,dev:"390",zoom:100},view:"code"},
 {id:uid(),name:"Отладка",set:{fs:12,lh:1.5,tab:2,wrap:false,gut:true,hl:true,auto:true,dev:"1280",zoom:80},view:"view"}]}

/* ================= хранилище ================= */
var Store={mode:"memory",db:null};
function storeInit(){
 return new Promise(function(res){
  var done=false;
  function fin(m){if(done)return;done=true;Store.mode=m;res(m)}
  function fb(){try{localStorage.setItem("__cbs","1");localStorage.removeItem("__cbs");fin("ls")}catch(e){fin("memory")}}
  try{
   if(!window.indexedDB){fb();return}
   var r=indexedDB.open("coachboard-studio",1);
   r.onupgradeneeded=function(e){var d=e.target.result;if(!d.objectStoreNames.contains("kv"))d.createObjectStore("kv")};
   r.onsuccess=function(e){Store.db=e.target.result;fin("idb")};
   r.onerror=fb;r.onblocked=fb;
   setTimeout(function(){if(!done)fb()},2500);
  }catch(e){fb()}
 });
}
function payload(){return JSON.stringify({name:ST.name,files:ST.files.map(function(f){
 return{id:f.id,name:f.name,code:f.code,lang:f.lang,created:f.created,modified:f.modified,dirty:f.dirty}}),
 active:ST.active,views:ST.views,set:ST.set})}
function persist(){
 var p=payload();
 if(Store.mode==="idb"){try{var tx=Store.db.transaction("kv","readwrite");tx.objectStore("kv").put(p,"root")}catch(e){}}
 else if(Store.mode==="ls"){try{localStorage.setItem("coachboard.studio",p)}catch(e){toast("Хранилище переполнено — сделайте экспорт ZIP","err")}}
}
var saveSoon=debounce(persist,600);
function restore(){
 return new Promise(function(res){
  var done=false;function ok(v){if(done)return;done=true;res(v)}
  if(Store.mode==="idb"){
   try{var tx=Store.db.transaction("kv","readonly"),r=tx.objectStore("kv").get("root");
    r.onsuccess=function(){ok(r.result||null)};r.onerror=function(){ok(null)};setTimeout(function(){ok(null)},2000);
   }catch(e){ok(null)}
  }else if(Store.mode==="ls"){try{ok(localStorage.getItem("coachboard.studio"))}catch(e){ok(null)}}
  else ok(null);
 });
}

/* ================= тосты / слои ================= */
var undoJobs={};
function toast(msg,kind,undo){
 var id=uid(),box=$("#toasts"),d=undo?7000:3400;
 while(box.children.length>3)box.firstChild.remove();
 var el=document.createElement("div");
 el.className="tt "+(kind||"ok");el.id="t"+id;
 el.innerHTML=ic(kind==="err"?"alert":kind==="info"?"info":"check")+'<div class="tx">'+esc(msg)+"</div>"+
  (undo?'<button class="act" data-a="undojob" data-id="'+id+'">Вернуть</button>':"")+
  '<button class="act" style="color:var(--faint)" data-a="tclose" data-id="'+id+'">'+ic("x","i s")+"</button>"+
  '<div class="bar" style="animation-duration:'+d+'ms"></div>';
 box.appendChild(el);
 if(undo)undoJobs[id]=undo;
 var tm=setTimeout(function(){closeToast(id)},d);el._tm=tm;
}
function closeToast(id){var e=$("#t"+id);if(e){clearTimeout(e._tm);e.remove()}delete undoJobs[id]}
function layer(html){$("#layer").innerHTML=html}
function closeLayer(){layer("")}
function modal(title,sub,body,actions){
 layer('<div class="modalwrap" data-a="mbg"><div class="modal"><h3>'+esc(title)+'</h3><p class="sub">'+esc(sub)+"</p>"+body+
  '<div class="mact">'+actions+"</div></div></div>");
}
function confirmDo(title,text,label,fn){
 window.__cf=fn;
 modal(title,text,"",'<button class="btn" data-a="mclose">Отмена</button><button class="btn dg" data-a="cfyes">'+esc(label)+"</button>");
}

/* ================= файлы ================= */
function fileById(id){return ST.files.filter(function(f){return f.id===id})[0]}
function activeFile(){return fileById(ST.active)}
function findFile(ref){
 var n=String(ref).split("?")[0].split("#")[0].replace(/^\.\//,"").replace(/^\//,"").toLowerCase();
 var base=n.split("/").pop();
 return ST.files.filter(function(f){return f.name.toLowerCase()===n})[0]||
        ST.files.filter(function(f){return f.name.toLowerCase()===base})[0];
}
function visibleFiles(){
 var q=ST.ui.q.toLowerCase();
 var a=ST.files.filter(function(f){
  return(!q||f.name.toLowerCase().indexOf(q)>=0)&&(ST.ui.filter==="all"||f.lang===ST.ui.filter)});
 var s=ST.ui.sort;
 if(s==="name")a=a.slice().sort(function(x,y){return x.name.localeCompare(y.name)});
 else if(s==="size")a=a.slice().sort(function(x,y){return y.code.length-x.code.length});
 else if(s==="mod")a=a.slice().sort(function(x,y){return y.modified-x.modified});
 return a;
}
function openFile(id,pos){
 var f=fileById(id);if(!f)return;
 ST.active=id;ST.ui.find="";
 var ta=$("#ta");ta.value=f.code;prevCode=f.code;
 if(ST.set.wrap)ta.setAttribute("wrap","soft");else ta.setAttribute("wrap","off");
 renderTabs();renderRail();renderEditor();
 if(pos!=null){ta.focus();ta.selectionStart=ta.selectionEnd=clamp(pos,0,f.code.length);scrollToCaret()}
 if(window.innerWidth<=1180&&ST.ui.view==="files")setView("code");
 saveSoon();
}
function addFile(name,code,quiet){
 name=String(name||"").trim().replace(/^\/+/,"");
 if(!name){toast("Введите имя файла","err");return null}
 if(findFile(name)){toast("Файл «"+name+"» уже есть","err");return null}
 var f=mkFile(name,code||"");ST.files.push(f);
 persist();renderRail();renderTabs();openFile(f.id);
 if(!quiet)toast("Создан "+name);
 scheduleRun();return f;
}
function deleteFiles(ids){
 var removed=[];
 ids.forEach(function(id){var i=ST.files.findIndex(function(f){return f.id===id});
  if(i>=0){removed.push({f:ST.files[i],at:i});ST.files.splice(i,1);delete ST.ui.sel[id]}});
 if(!removed.length)return;
 if(!fileById(ST.active))ST.active=ST.files.length?ST.files[0].id:null;
 persist();renderRail();renderTabs();
 if(ST.active)openFile(ST.active);else{$("#ta").value="";renderEditor()}
 scheduleRun();
 toast(removed.length===1?"Удалён "+removed[0].f.name:"Удалено файлов: "+removed.length,"info",function(){
  removed.sort(function(a,b){return a.at-b.at}).forEach(function(r){ST.files.splice(Math.min(r.at,ST.files.length),0,r.f)});
  persist();renderRail();renderTabs();openFile(removed[0].f.id);scheduleRun();toast("Восстановлено");
 });
}
function duplicateFile(id){
 var f=fileById(id);if(!f)return;
 var parts=f.name.split("."),ext=parts.length>1?"."+parts.pop():"",base=parts.join(".");
 var n=base+"-копия"+ext,k=2;while(findFile(n)){n=base+"-копия-"+k+ext;k++}
 var c=mkFile(n,f.code);ST.files.push(c);persist();renderRail();renderTabs();openFile(c.id);toast("Скопирован "+n);
}

/* ================= редактор ================= */
var prevCode="",lastPush=0,hlSoon,runSoon;
function renderEditor(){
 var f=activeFile(),ta=$("#ta"),wrap=$("#edwrap");
 wrap.style.setProperty("--fs",ST.set.fs+"px");
 wrap.style.setProperty("--lh",ST.set.lh);
 wrap.style.setProperty("--tab",ST.set.tab);
 wrap.classList.toggle("wrap",!!ST.set.wrap);
 wrap.classList.toggle("nowrap",!ST.set.wrap);
 wrap.classList.toggle("nogut",!ST.set.gut||!!ST.set.wrap);
 $("#edPath").textContent=f?f.name:"Файл не выбран";
 ta.disabled=!f;
 if(f&&ta.value!==f.code){ta.value=f.code;prevCode=f.code}
 paintHL();renderFind();updatePos();
}
function paintHL(){
 var f=activeFile();if(!f){$("#hl").innerHTML="";$("#gin").innerHTML="";return}
 $("#hl").innerHTML=highlight(ta0(),f.lang)+"\n";
 if(ST.set.gut&&!ST.set.wrap)renderGutter();
 syncScroll();
}
function ta0(){return $("#ta").value}
function renderGutter(){
 var n=ta0().split("\n").length,cur=caret().line,out="",i;
 if(n>4000){$("#gin").innerHTML='<div>…</div>';return}
 for(i=1;i<=n;i++)out+='<div'+(i===cur?' class="cur"':"")+">"+i+"</div>";
 $("#gin").innerHTML=out;
}
function caret(){
 var ta=$("#ta"),p=ta.selectionStart,b=ta.value.slice(0,p).split("\n");
 return{line:b.length,col:b[b.length-1].length+1,pos:p};
}
function updatePos(){
 var f=activeFile(),c=caret();
 $("#edPos").textContent=f?("Стр "+c.line+" · Кол "+c.col):"—";
 var g=$("#gin .cur");if(g)g.classList.remove("cur");
 if(ST.set.gut&&!ST.set.wrap){var el=$("#gin").children[c.line-1];if(el)el.classList.add("cur")}
}
function syncScroll(){
 var ta=$("#ta"),hl=$("#hl");
 hl.scrollTop=ta.scrollTop;hl.scrollLeft=ta.scrollLeft;
 $("#gin").style.transform="translateY("+(-ta.scrollTop)+"px)";
}
function scrollToCaret(){
 var ta=$("#ta"),c=caret(),lh=ST.set.fs*ST.set.lh;
 var y=(c.line-1)*lh;
 if(y<ta.scrollTop+20||y>ta.scrollTop+ta.clientHeight-60)ta.scrollTop=Math.max(0,y-ta.clientHeight/2);
 syncScroll();
}
function pushUndo(code,pos){
 var f=activeFile();if(!f)return;
 f.undo.push({c:code,s:pos});if(f.undo.length>80)f.undo.shift();f.redo.length=0;
}
function commit(rerender){
 var f=activeFile();if(!f)return;
 f.code=$("#ta").value;f.modified=Date.now();f.dirty=true;prevCode=f.code;
 if(rerender!==false)paintHL();else syncScroll();
 updatePos();markDirty();saveSoon();scheduleRun();
}
function markDirty(){
 var f=activeFile();if(!f)return;
 var el=$('.fitem[data-id="'+f.id+'"]');
 if(el&&!el.querySelector(".dot")){var d=document.createElement("span");d.className="dot";el.appendChild(d)}
 var t=$('.tab[data-id="'+f.id+'"]');if(t)t.title=f.name+" · изменён "+dt(f.modified);
}
function ins(text,caretBack){
 var ta=$("#ta"),f=activeFile();if(!f)return;
 pushUndo(f.code,ta.selectionStart);
 var s=ta.selectionStart,e=ta.selectionEnd,v=ta.value;
 ta.value=v.slice(0,s)+text+v.slice(e);
 var p=s+text.length-(caretBack||0);
 ta.selectionStart=ta.selectionEnd=p;ta.focus();
 lastPush=Date.now();commit();
}
function indentSel(out){
 var ta=$("#ta"),f=activeFile();if(!f)return;
 var v=ta.value,s=ta.selectionStart,e=ta.selectionEnd,pad=" ".repeat(ST.set.tab);
 var ls=v.lastIndexOf("\n",s-1)+1;
 if(s===e&&!out){ins(pad);return}
 var le=v.indexOf("\n",e);if(le<0)le=v.length;
 var block=v.slice(ls,le),lines=block.split("\n"),delta=0,first=0;
 var res=lines.map(function(l,i){
  if(out){var m=l.match(/^ {1,}/);var cut=m?Math.min(m[0].length,ST.set.tab):0;if(i===0)first=-cut;delta-=cut;return l.slice(cut)}
  if(i===0)first=pad.length;delta+=pad.length;return pad+l;
 }).join("\n");
 pushUndo(f.code,s);
 ta.value=v.slice(0,ls)+res+v.slice(le);
 ta.selectionStart=Math.max(ls,s+first);ta.selectionEnd=Math.max(ls,e+delta);
 ta.focus();lastPush=Date.now();commit();
}
function toggleComment(){
 var f=activeFile();if(!f)return;
 var ta=$("#ta"),v=ta.value,s=ta.selectionStart,e=ta.selectionEnd;
 var ls=v.lastIndexOf("\n",s-1)+1,le=v.indexOf("\n",e);if(le<0)le=v.length;
 var block=v.slice(ls,le),res;
 if(f.lang==="html"){res=/^\s*<!--/.test(block)?block.replace(/^\s*<!--\s?/,"").replace(/\s?-->\s*$/,""):"<!-- "+block+" -->"}
 else if(f.lang==="css"){res=/^\s*\/\*/.test(block)?block.replace(/^\s*\/\*\s?/,"").replace(/\s?\*\/\s*$/,""):"/* "+block+" */"}
 else if(f.lang==="json"){toast("В JSON комментарии не поддерживаются","info");return}
 else{var all=block.split("\n").every(function(l){return!l.trim()||/^\s*\/\//.test(l)});
  res=block.split("\n").map(function(l){return all?l.replace(/^(\s*)\/\/ ?/,"$1"):(l.trim()?l.replace(/^(\s*)/,"$1// "):l)}).join("\n")}
 pushUndo(f.code,s);
 ta.value=v.slice(0,ls)+res+v.slice(le);
 ta.selectionStart=ls;ta.selectionEnd=ls+res.length;ta.focus();lastPush=Date.now();commit();
}
function lineOp(op){
 var f=activeFile();if(!f)return;
 var ta=$("#ta"),v=ta.value,s=ta.selectionStart;
 var ls=v.lastIndexOf("\n",s-1)+1,le=v.indexOf("\n",s);if(le<0)le=v.length;
 var line=v.slice(ls,le);
 pushUndo(f.code,s);
 if(op==="dup"){ta.value=v.slice(0,le)+"\n"+line+v.slice(le);ta.selectionStart=ta.selectionEnd=s+line.length+1}
 else if(op==="del"){var end=le<v.length?le+1:le;var start=(ls>0&&end===v.length)?ls-1:ls;
  ta.value=v.slice(0,start)+v.slice(end);ta.selectionStart=ta.selectionEnd=Math.min(start,ta.value.length)}
 else{var idx=ST.files.length;var prevLs=ls>0?v.lastIndexOf("\n",ls-2)+1:-1;
  if(op==="up"&&prevLs>=0){var prev=v.slice(prevLs,ls-1);
   ta.value=v.slice(0,prevLs)+line+"\n"+prev+v.slice(le);ta.selectionStart=ta.selectionEnd=prevLs+(s-ls)}
  else if(op==="down"&&le<v.length){var nextLe=v.indexOf("\n",le+1);if(nextLe<0)nextLe=v.length;
   var next=v.slice(le+1,nextLe);
   ta.value=v.slice(0,ls)+next+"\n"+line+v.slice(nextLe);ta.selectionStart=ta.selectionEnd=ls+next.length+1+(s-ls)}
  else{ta.value=v;ta.selectionStart=ta.selectionEnd=s}}
 ta.focus();lastPush=Date.now();commit();
}
function doUndo(redo){
 var f=activeFile();if(!f)return;
 var from=redo?f.redo:f.undo,to=redo?f.undo:f.redo;
 if(!from.length){toast(redo?"Нечего повторять":"Нечего отменять","info");return}
 var st=from.pop();to.push({c:f.code,s:$("#ta").selectionStart});
 f.code=st.c;$("#ta").value=st.c;prevCode=st.c;
 $("#ta").selectionStart=$("#ta").selectionEnd=Math.min(st.s,st.c.length);
 f.modified=Date.now();paintHL();updatePos();saveSoon();scheduleRun();scrollToCaret();
}
function renderFind(){
 var box=$("#findbar");
 if(!ST.ui.findOpen){box.innerHTML="";return}
 var f=activeFile(),n=0,idx=-1;
 if(f&&ST.ui.find){
  var v=$("#ta").value.toLowerCase(),q=ST.ui.find.toLowerCase(),p=0,c=caret().pos;
  while((p=v.indexOf(q,p))>=0){n++;if(p<=c)idx=n;p+=Math.max(1,q.length)}
 }
 box.innerHTML='<div class="findbar"><input id="fin" placeholder="Найти в файле…" value="'+esc(ST.ui.find)+'" spellcheck="false">'+
  '<span class="cnt">'+(ST.ui.find?n+" совп.":"—")+"</span>"+
  '<button class="ib" style="width:30px;height:30px" data-a="findprev" title="Назад">'+ic("undo","i s")+"</button>"+
  '<button class="ib" style="width:30px;height:30px" data-a="findnext" title="Вперёд">'+ic("redo","i s")+"</button>"+
  '<button class="ib" style="width:30px;height:30px" data-a="findclose">'+ic("x","i s")+"</button></div>";
}
function findStep(dir){
 var f=activeFile();if(!f||!ST.ui.find)return;
 var ta=$("#ta"),v=ta.value.toLowerCase(),q=ST.ui.find.toLowerCase(),pos;
 if(dir>0){pos=v.indexOf(q,ta.selectionEnd);if(pos<0)pos=v.indexOf(q)}
 else{pos=v.lastIndexOf(q,Math.max(0,ta.selectionStart-1));if(pos<0)pos=v.lastIndexOf(q)}
 if(pos<0){toast("Совпадений нет","info");return}
 ta.focus();ta.selectionStart=pos;ta.selectionEnd=pos+q.length;scrollToCaret();updatePos();renderFind();
}

/* ================= предпросмотр ================= */
var BRIDGE='<script>(function(){var send=function(l,a){try{parent.postMessage({__cbs:1,level:l,args:Array.prototype.map.call(a,function(x){try{return (typeof x==="object"&&x!==null)?JSON.stringify(x):String(x)}catch(e){return String(x)}}),t:Date.now()},"*")}catch(e){}};["log","info","warn","error","debug"].forEach(function(k){var o=console[k];console[k]=function(){send(k==="debug"?"log":k,arguments);if(o)o.apply(console,arguments)}});window.addEventListener("error",function(e){send("error",[(e.message||"Ошибка")+"  (строка "+(e.lineno||0)+")"])});window.addEventListener("unhandledrejection",function(e){send("error",["Promise: "+e.reason])});send("system",["Предпросмотр запущен"]);})();<\/script>';
function buildDoc(){
 var html=ST.files.filter(function(f){return f.name.toLowerCase()==="index.html"})[0]||
          ST.files.filter(function(f){return f.lang==="html"})[0];
 if(!html)return'<!doctype html><meta charset="utf-8">'+BRIDGE+'<body style="font:15px system-ui;padding:26px;color:#333"><h2>Нет HTML-файла</h2><p>Создайте index.html или импортируйте проект.</p></body>';
 var src=html.code;
 src=src.replace(/<link\b[^>]*>/gi,function(m){
  var h=(m.match(/href\s*=\s*["']([^"']+)["']/i)||[])[1],f=h&&findFile(h);
  return(f&&f.lang==="css")?"<style>\n"+f.code+"\n</style>":m});
 src=src.replace(/<script\b([^>]*)>\s*<\/script>/gi,function(m,at){
  var s=(at.match(/src\s*=\s*["']([^"']+)["']/i)||[])[1],f=s&&findFile(s);
  return f?"<script>\n"+f.code+"\n<\/script>":m});
 if(/<head[^>]*>/i.test(src))src=src.replace(/<head[^>]*>/i,function(m){return m+BRIDGE});
 else src=BRIDGE+src;
 return src;
}
function layoutPreview(){
 var st=$("#stage"),fr=$("#frame"),sz=$("#sizer");
 if(!st||st.clientWidth<10)return;
 var z=clamp(ST.set.zoom,40,150)/100,pad=24;
 var aw=Math.max(200,st.clientWidth-pad),ah=Math.max(200,st.clientHeight-pad);
 var w=ST.set.dev==="full"?Math.round(aw/z):parseInt(ST.set.dev,10);
 var h=Math.round(ah/z);
 fr.style.width=w+"px";fr.style.height=h+"px";fr.style.transform="scale("+z+")";
 sz.style.width=Math.round(w*z)+"px";sz.style.height=Math.round(h*z)+"px";
}
function run(){
 var doc=buildDoc();
 $("#pv").srcdoc=doc;
 var h=ST.files.filter(function(f){return f.lang==="html"})[0];
 $("#pvUrl").textContent=(h?h.name:"нет HTML")+" · "+ST.files.length+" "+plural(ST.files.length,"файл","файла","файлов");
 var fr=$("#frame");fr.classList.remove("pulse");void fr.offsetWidth;fr.classList.add("pulse");
 layoutPreview();
}
var consRows=[],consErr=0,consWarn=0;
function consAdd(level,text){
 if(level==="system"&&consRows.length&&consRows[consRows.length-1].t==="Предпросмотр запущен")return;
 consRows.push({l:level,t:text,ts:Date.now()});
 if(consRows.length>250)consRows.shift();
 if(level==="error")consErr++;if(level==="warn")consWarn++;
 renderCons();
}
function renderCons(){
 var b=$("#cbody");
 $("#cAll").textContent=consRows.length;
 $("#cErr").textContent=consErr;$("#cWarn").textContent=consWarn;
 if(!consRows.length){b.innerHTML='<div class="cempty">Здесь появятся console.log и ошибки из предпросмотра</div>';return}
 b.innerHTML=consRows.slice(-120).map(function(r){
  return'<div class="crow '+r.l+'"><span class="tm">'+new Date(r.ts).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit",second:"2-digit"})+"</span><span>"+esc(r.t)+"</span></div>"}).join("");
 b.scrollTop=b.scrollHeight;
}
window.addEventListener("message",function(e){
 var d=e.data;if(!d||d.__cbs!==1)return;
 consAdd(d.level,(d.args||[]).join("  "));
});

/* ================= ZIP ================= */
var CRCT=(function(){var t=new Uint32Array(256),n,k,c;
 for(n=0;n<256;n++){c=n;for(k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);t[n]=c>>>0}return t})();
function crc32(u8){var c=0xFFFFFFFF,i;for(i=0;i<u8.length;i++)c=CRCT[(c^u8[i])&0xFF]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zipBuild(list){
 var enc=new TextEncoder(),parts=[],central=[],offset=0,d=new Date();
 var time=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()/2))&0xFFFF;
 var date=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
 list.forEach(function(f){
  var nb=enc.encode(f.name),data=enc.encode(f.code),crc=crc32(data),sz=data.length;
  var lh=new DataView(new ArrayBuffer(30));
  lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);
  lh.setUint16(8,0,true);lh.setUint16(10,time,true);lh.setUint16(12,date,true);
  lh.setUint32(14,crc,true);lh.setUint32(18,sz,true);lh.setUint32(22,sz,true);
  lh.setUint16(26,nb.length,true);lh.setUint16(28,0,true);
  parts.push(new Uint8Array(lh.buffer),nb,data);
  var ch=new DataView(new ArrayBuffer(46));
  ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);
  ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,time,true);ch.setUint16(14,date,true);
  ch.setUint32(16,crc,true);ch.setUint32(20,sz,true);ch.setUint32(24,sz,true);
  ch.setUint16(28,nb.length,true);ch.setUint16(30,0,true);ch.setUint16(32,0,true);
  ch.setUint16(34,0,true);ch.setUint16(36,0,true);ch.setUint32(38,0,true);ch.setUint32(42,offset,true);
  central.push(new Uint8Array(ch.buffer),nb);
  offset+=30+nb.length+sz;
 });
 var cSize=central.reduce(function(s,a){return s+a.length},0);
 var end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,list.length,true);end.setUint16(10,list.length,true);
 end.setUint32(12,cSize,true);end.setUint32(16,offset,true);
 return new Blob(parts.concat(central,[new Uint8Array(end.buffer)]),{type:"application/zip"});
}
function download(blob,name){
 var u=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=u;a.download=name;document.body.appendChild(a);a.click();
 setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1500);
}
function exportZip(onlySelected){
 var ids=Object.keys(ST.ui.sel);
 var list=(onlySelected&&ids.length)?ST.files.filter(function(f){return ST.ui.sel[f.id]}):ST.files;
 if(!list.length){toast("Нет файлов для экспорта","err");return}
 var stamp=new Date().toISOString().slice(0,10);
 download(zipBuild(list),(ST.name||"project")+"-"+stamp+".zip");
 toast("ZIP сохранён: "+list.length+" "+plural(list.length,"файл","файла","файлов"));
}
function exportOne(id){
 var f=fileById(id);if(!f)return;
 download(new Blob([f.code],{type:"text/plain;charset=utf-8"}),f.name);
 toast("Скачан "+f.name);
}
async function unzip(buf){
 var dv=new DataView(buf),u8=new Uint8Array(buf),e=-1,i;
 for(i=u8.length-22;i>=Math.max(0,u8.length-65557);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break}}
 if(e<0)throw new Error("Это не ZIP-архив");
 var n=dv.getUint16(e+10,true),p=dv.getUint32(e+16,true),out=[],dec=new TextDecoder();
 for(i=0;i<n;i++){
  if(dv.getUint32(p,true)!==0x02014b50)break;
  var method=dv.getUint16(p+10,true),cs=dv.getUint32(p+20,true);
  var nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true);
  var name=dec.decode(u8.subarray(p+46,p+46+nl)),lho=dv.getUint32(p+42,true);
  var lnl=dv.getUint16(lho+26,true),lel=dv.getUint16(lho+28,true),ds=lho+30+lnl+lel;
  p+=46+nl+el+cl;
  if(/\/$/.test(name)||/__MACOSX|\.DS_Store/.test(name))continue;
  var raw=u8.subarray(ds,ds+cs),bytes;
  if(method===0)bytes=raw;
  else if(method===8){
   if(typeof DecompressionStream==="undefined")throw new Error("Браузер не поддерживает распаковку. Импортируйте файлы по отдельности.");
   bytes=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
  }else continue;
  out.push({name:name,text:new TextDecoder().decode(bytes)});
 }
 return out;
}
function importTexts(items,replace){
 var ok=items.filter(function(it){return /\.(html?|css|js|mjs|json|md|txt|svg)$/i.test(it.name)});
 if(!ok.length){toast("В наборе нет текстовых файлов проекта","err");return}
 var apply=function(){
  if(replace){ST.files=[];ST.ui.sel={}}
  var added=0;
  ok.forEach(function(it){
   var clean=it.name.replace(/^.*[\\/]/,"");
   var ex=findFile(clean);
   if(ex){ex.code=it.text;ex.modified=Date.now();ex.dirty=true;ex.undo=[];ex.redo=[]}
   else{ST.files.push(mkFile(clean,it.text));added++}
  });
  ST.active=ST.files.length?ST.files[0].id:null;
  persist();renderRail();renderTabs();
  if(ST.active)openFile(ST.active);
  run();
  toast((replace?"Проект заменён: ":"Добавлено/обновлено: ")+ok.length+" "+plural(ok.length,"файл","файла","файлов"));
 };
 if(replace&&ST.files.length)confirmDo("Заменить проект?","Текущие "+ST.files.length+" файлов будут удалены и заменены импортом.","Заменить",apply);
 else apply();
}

/* ================= отрисовка ================= */
function renderRail(){
 var chips=[["all","Все"],["html","HTML"],["css","CSS"],["js","JS"],["json","JSON"],["md","MD"]];
 var counts={};ST.files.forEach(function(f){counts[f.lang]=(counts[f.lang]||0)+1});
 $("#chips").innerHTML=chips.map(function(c){
  var n=c[0]==="all"?ST.files.length:(counts[c[0]]||0);
  return'<button class="chip'+(ST.ui.filter===c[0]?" on":"")+'" data-a="filter" data-v="'+c[0]+'">'+c[1]+" "+n+"</button>"}).join("")+
  '<button class="chip'+(ST.ui.sort!=="manual"?" on":"")+'" data-a="sort" title="Порядок сортировки">'+
  (ST.ui.sort==="manual"?"вручную":ST.ui.sort==="name"?"по имени":ST.ui.sort==="size"?"по размеру":"по дате")+"</button>";
 var list=visibleFiles();
 $("#flist").innerHTML=list.length?list.map(function(f){
  return'<div class="fitem'+(f.id===ST.active?" on":"")+'" data-id="'+f.id+'" data-a="open" style="--fc:'+LC[f.lang]+'">'+
   '<input type="checkbox" class="ck" data-a="sel" data-id="'+f.id+'"'+(ST.ui.sel[f.id]?" checked":"")+' aria-label="Выбрать">'+
   '<span class="hd" data-a="grip" data-id="'+f.id+'">'+ic("grip","i s")+"</span>"+
   '<span class="nm"><b>'+esc(f.name)+"</b><small>"+bytes(f.code.length)+" · "+f.code.split("\n").length+" стр.</small></span>"+
   (f.dirty?'<span class="dot" title="Изменён"></span>':"")+"</div>"}).join("")
  :'<div class="empty">'+ic("file")+"<b>Файлов нет</b><span>Измените фильтр или импортируйте проект</span>"+
   '<button class="btn sm p" data-a="import">'+ic("ul","i s")+"Импорт файлов</button></div>";
 var ids=Object.keys(ST.ui.sel).filter(function(id){return fileById(id)});
 $("#bulk").innerHTML=ids.length?'<div class="fbulk"><b>'+ids.length+"</b> выбрано"+
  '<button class="btn sm" data-a="expsel">'+ic("dl","i s")+"ZIP</button>"+
  '<button class="btn sm dg" data-a="delsel">'+ic("trash","i s")+"Удалить</button>"+
  '<button class="btn sm" data-a="selclear">Снять</button></div>':"";
}
function renderTabs(){
 $("#tabs").innerHTML=ST.files.map(function(f){
  return'<button class="tab'+(f.id===ST.active?" on":"")+'" data-id="'+f.id+'" data-a="open" title="'+esc(f.name)+'">'+
   '<span style="width:7px;height:7px;border-radius:50%;background:'+LC[f.lang]+';display:inline-block"></span>'+
   esc(f.name)+'<span class="x" data-a="closetab" data-id="'+f.id+'">'+ic("x","i s")+"</span></button>"}).join("")||
  '<span style="font-size:12px;color:var(--faint);padding:4px">Нет открытых файлов</span>';
}
var SYMS=[["{","{",0],["}","}",0],["(",")",0],[")",")",0],["[","[",0],["]","]",0],["<","<",0],[">",">",0],
 ["/","/",0],["\\","\\",0],["=","=",0],[";",";",0],[":",":",0],[",",",",0],['"','"',0],["'","'",0],["`","`",0],
 ["+","+",0],["-","-",0],["*","*",0],["&","&",0],["|","|",0],["!","!",0],["?","?",0],["_","_",0],["$","$",0],["#","#",0],["%","%",0]];
function renderSym(){
 $("#sym").innerHTML=
  '<button class="w" data-a="indent" title="Отступ">Tab</button>'+
  '<button class="w" data-a="dedent" title="Убрать отступ">⇤</button>'+
  '<button class="w" data-a="comment" title="Комментарий">//</button>'+
  '<span class="sep"></span>'+
  SYMS.map(function(s){return'<button data-a="ins" data-t="'+esc(s[0])+'">'+esc(s[0])+"</button>"}).join("")+
  '<span class="sep"></span>'+
  '<button data-a="pair" data-t="{}" title="Блок">{ }</button>'+
  '<button data-a="pair" data-t="()" title="Скобки">( )</button>'+
  '<button data-a="pair" data-t="[]" title="Массив">[ ]</button>'+
  '<button data-a="pair" data-t="&quot;&quot;" title="Кавычки">" "</button>'+
  '<span class="sep"></span>'+
  '<button class="w" data-a="dupline">Дубль строки</button>'+
  '<button class="w" data-a="delline">Удал. строки</button>'+
  '<button class="w" data-a="lineup">Строка ↑</button>'+
  '<button class="w" data-a="linedown">Строка ↓</button>'+
  '<span class="sep"></span>'+
  '<button class="w" data-a="undo">'+ic("undo","i s")+"</button>"+
  '<button class="w" data-a="redo">'+ic("redo","i s")+"</button>"+
  '<button class="w" data-a="enter">Enter</button>';
}
function renderDock(){
 var s=ST.set;
 $("#dock").innerHTML=
  ctl("Шрифт",'<input type="range" min="10" max="24" step="1" value="'+s.fs+'" data-a="set" data-k="fs"><span class="val">'+s.fs+"px</span>")+
  ctl("Интервал",'<input type="range" min="1.2" max="2.2" step="0.1" value="'+s.lh+'" data-a="set" data-k="lh"><span class="val">'+s.lh.toFixed(1)+"</span>")+
  ctl("Отступ",'<span class="stp"><button data-a="tab" data-v="-1">−</button><b>'+s.tab+'</b><button data-a="tab" data-v="1">+</button></span>')+
  ctl("Тема",'<select data-a="set" data-k="theme">'+THEMES.map(function(t){return'<option value="'+t[0]+'"'+(s.theme===t[0]?" selected":"")+">"+t[1]+"</option>"}).join("")+"</select>")+
  ctl("Перенос",tog("wrap",s.wrap))+
  ctl("Номера",tog("gut",s.gut&&!s.wrap),(s.wrap?" dis":""),"При переносе строк номера скрыты")+
  ctl("Подсветка",tog("hl",s.hl))+
  ctl("Автозапуск",tog("auto",s.auto))+
  ctl("Экран",'<select data-a="set" data-k="dev">'+DEVICES.map(function(d){return'<option value="'+d[0]+'"'+(s.dev===d[0]?" selected":"")+">"+d[1]+"</option>"}).join("")+"</select>")+
  ctl("Масштаб",'<input type="range" min="40" max="150" step="5" value="'+s.zoom+'" data-a="set" data-k="zoom"><span class="val">'+s.zoom+"%</span>")+
  '<button class="btn sm" data-a="randomize" title="Случайная тема">Случайная тема</button>'+
  '<button class="btn sm" data-a="resetset">Сброс настроек</button>'+
  '<button class="btn sm p" data-a="exportzip">'+ic("zip","i s")+"Экспорт ZIP</button>";
}
function ctl(label,inner,extra,title){
 return'<div class="ctl'+(extra||"")+'"'+(title?' title="'+esc(title)+'"':"")+"><label>"+label+"</label>"+inner+"</div>"}
function tog(k,on){return'<button class="sw'+(on?" on":"")+'" data-a="toggle" data-k="'+k+'" role="switch" aria-checked="'+!!on+'" aria-label="'+k+'"></button>'}
function applyTheme(){document.documentElement.dataset.theme=ST.set.theme}
function setView(v){
 ST.ui.view=v;document.body.dataset.view=v;
 $$("#seg button").forEach(function(b){b.classList.toggle("on",b.dataset.v===v)});
 if(v==="view")setTimeout(function(){layoutPreview()},60);
}
function renderStore(){
 var b=$("#storeBadge"),m=Store.mode;
 b.className="badge"+(m==="idb"?"":m==="ls"?" warn":" bad");
 b.querySelector("span").textContent=m==="idb"?"IndexedDB":m==="ls"?"localStorage":"без сохранения";
 b.title=m==="idb"?"Проект сохраняется в базе браузера — сотни мегабайт":
  m==="ls"?"Резервное хранилище, лимит около 5 МБ":"Хранилище недоступно. Обязательно делайте экспорт ZIP.";
}
function renderAll(){applyTheme();renderStore();renderRail();renderTabs();renderSym();renderDock();renderEditor();renderCons();setView(ST.ui.view)}
scheduleRun=function(){if(!ST.set.auto)return;clearTimeout(runSoon);runSoon=setTimeout(run,800)};
hlSoon=debounce(function(){paintHL()},110);

/* ================= шторки ================= */
function drawer(html){layer('<div class="scrim" data-a="mbg"><div class="drawer">'+html+"</div></div>")}
function helpDrawer(){
 drawer('<h2>Работа с планшета</h2><p class="sub">Ответ на вопрос «что нужно, чтобы продолжать проект на Android-планшете».</p>'+
 '<div class="card tip"><b>Коротко: ничего устанавливать не нужно.</b><p style="margin:6px 0 0">Этот файл — полноценная среда разработки. Он работает в Chrome на Android без интернета, без ПК, без терминала и без сборки.</p></div>'+
 '<h4>1. Перенесите проект на планшет</h4><ol>'+
 '<li>Сложите ваши 10 файлов CoachBoard в одну папку на планшете (например, «Загрузки/coachboard»).</li>'+
 '<li>В левой колонке нажмите <code>Импорт</code> и выберите их все сразу — или <code>ZIP</code>, если проект лежит архивом.</li>'+
 '<li>Демо будет заменено, приложение откроется справа.</li></ol>'+
 '<h4>2. Правьте код</h4><ul>'+
 '<li>Внизу редактора — <b>символьная панель</b>: скобки, кавычки, Tab, комментарий, дубль строки. Она заменяет то, чего нет на экранной клавиатуре.</li>'+
 '<li>Размер шрифта, перенос строк и тема меняются в нижней панели и применяются сразу.</li>'+
 '<li>Отмена и повтор — кнопки в символьной панели, а также Ctrl+Z / Ctrl+Y с внешней клавиатуры.</li></ul>'+
 '<h4>3. Проверяйте</h4><ul>'+
 '<li><b>Автозапуск</b> пересобирает страницу через 0,8 с после правки.</li>'+
 '<li><b>Консоль</b> показывает console.log и ошибки со номером строки — это главный инструмент отладки без ПК.</li>'+
 '<li>Кнопка «Экран» подставляет ширину телефона или планшета, чтобы проверить вёрстку.</li></ul>'+
 '<h4>4. Выкладывайте на Netlify прямо с планшета</h4><ol>'+
 '<li>Нажмите <code>Экспорт ZIP</code> — архив сохранится в «Загрузки».</li>'+
 '<li>Откройте в браузере <code>app.netlify.com/drop</code>, войдите в свой аккаунт.</li>'+
 '<li>Загрузите этот ZIP — сайт обновится. ПК не нужен.</li></ol>'+
 '<h4>Что сильно ускорит работу</h4><ul>'+
 '<li><b>Bluetooth-клавиатура</b> — самое полезное вложение. Все горячие клавиши уже работают.</li>'+
 '<li><b>«Добавить на главный экран»</b> в меню Chrome — студия откроется как приложение, без адресной строки.</li>'+
 '<li>Храните файл студии и ZIP проекта в облачном диске, чтобы открывать и с планшета, и с ПК.</li></ul>'+
 '<h4>Если позже захотите другой инструмент</h4><ul>'+
 '<li><b>Spck Editor</b> — приложение Android с Git, работает офлайн.</li>'+
 '<li><b>github.dev</b> — редактор прямо в браузере, если проект лежит на GitHub.</li>'+
 '<li><b>Termux</b> — полноценный терминал, но заметно сложнее; для вашей задачи не требуется.</li></ul>'+
 '<div class="card"><b>Важно про сохранение</b><p style="margin:6px 0 0">Проект хранится в памяти браузера. Если очистить данные сайтов, он пропадёт. Раз в неделю делайте <code>Экспорт ZIP</code> — это ваша резервная копия.</p></div>'+
 '<div class="mact"><button class="btn" data-a="exportzip">'+ic("zip","i s")+"Экспорт ZIP</button>"+
 '<button class="btn p" data-a="mclose">Понятно</button></div>');
}
function infoDrawer(id){
 var f=fileById(id);if(!f)return;
 var lines=f.code.split("\n"),longest=lines.reduce(function(m,l){return Math.max(m,l.length)},0);
 drawer('<h2>'+esc(f.name)+'</h2><p class="sub">Сведения о файле и действия</p>'+
 '<dl class="kv"><dt>Тип</dt><dd>'+f.lang.toUpperCase()+'</dd><dt>Размер</dt><dd>'+bytes(f.code.length)+"</dd>"+
 "<dt>Строк</dt><dd>"+lines.length+"</dd><dt>Самая длинная</dt><dd>"+longest+" симв.</dd>"+
 "<dt>Создан</dt><dd>"+dt(f.created)+"</dd><dt>Изменён</dt><dd>"+dt(f.modified)+"</dd>"+
 "<dt>Отмен в стеке</dt><dd>"+f.undo.length+"</dd></dl>"+
 '<div class="fld"><label>Имя файла</label><input id="ren" value="'+esc(f.name)+'" spellcheck="false"></div>'+
 '<div class="mact" style="justify-content:flex-start">'+
 '<button class="btn p" data-a="rename" data-id="'+f.id+'">'+ic("check","i s")+"Переименовать</button>"+
 '<button class="btn" data-a="dup" data-id="'+f.id+'">'+ic("copy","i s")+"Дублировать</button>"+
 '<button class="btn" data-a="expone" data-id="'+f.id+'">'+ic("dl","i s")+"Скачать</button>"+
 '<button class="btn" data-a="copycode" data-id="'+f.id+'">Копировать код</button>'+
 '<button class="btn dg" data-a="del" data-id="'+f.id+'">'+ic("trash","i s")+"Удалить</button></div>");
}
function viewsDrawer(){
 drawer('<h2>Сохранённые виды</h2><p class="sub">Набор настроек редактора и предпросмотра под ситуацию.</p>'+
 (ST.views.map(function(v){
  return'<div class="vw"><b>'+esc(v.name)+'</b><button class="btn sm p" data-a="applyview" data-id="'+v.id+'">Применить</button>'+
  '<button class="ib dg" style="width:32px;height:32px" data-a="delview" data-id="'+v.id+'">'+ic("trash","i s")+"</button></div>"}).join("")||
  '<div class="empty">'+ic("mark")+"<b>Видов пока нет</b></div>")+
 '<div class="fld" style="margin-top:14px"><label>Название нового вида</label><input id="vn" placeholder="Например: вечерняя отладка"></div>'+
 '<div class="mact" style="justify-content:flex-start"><button class="btn p" data-a="saveview">'+ic("plus","i s")+"Сохранить текущий</button>"+
 '<button class="btn" data-a="mclose">Закрыть</button></div>');
}
function searchModal(){
 modal("Поиск по проекту","Ищет по именам файлов и по содержимому всех файлов",
  '<div class="fld"><input id="sq" placeholder="Например: localStorage или mcNorm" spellcheck="false"></div><div class="sres" id="sres"></div>',
  '<button class="btn" data-a="mclose">Закрыть</button>');
 setTimeout(function(){var e=$("#sq");if(e)e.focus()},60);
}
function runSearch(q){
 var box=$("#sres");if(!box)return;
 q=String(q||"").trim();
 if(!q){box.innerHTML='<div class="empty">'+ic("search")+"<span>Введите запрос — минимум 2 символа</span></div>";return}
 var lq=q.toLowerCase(),res=[],total=0;
 ST.files.forEach(function(f){
  if(f.name.toLowerCase().indexOf(lq)>=0)res.push({f:f,line:0,pos:0,text:f.name});
  var lines=f.code.split("\n"),pos=0;
  lines.forEach(function(l,i){
   var k=l.toLowerCase().indexOf(lq);
   if(k>=0&&total<160){total++;res.push({f:f,line:i+1,pos:pos+k,text:l.trim().slice(0,150)})}
   pos+=l.length+1;
  });
 });
 if(!res.length){box.innerHTML='<div class="empty">'+ic("search")+"<b>Ничего не найдено</b></div>";return}
 box.innerHTML=res.slice(0,160).map(function(r){
  var t=esc(r.text),re=new RegExp("("+q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")","ig");
  return'<button class="srow" data-a="goto" data-id="'+r.f.id+'" data-pos="'+r.pos+'"><b>'+esc(r.f.name)+(r.line?" · строка "+r.line:" · имя файла")+
  "</b><span>"+t.replace(re,"<mark>$1</mark>")+"</span></button>"}).join("");
}
function newFileModal(){
 modal("Новый файл","Расширение определяет подсветку: .html .css .js .json .md",
  '<div class="fld"><label>Имя файла</label><input id="nf" placeholder="module.js" spellcheck="false"></div>'+
  '<div class="fld"><label>Заготовка</label><select id="nt">'+
  '<option value="empty">Пустой файл</option><option value="html">HTML-страница</option>'+
  '<option value="js">JS-модуль</option><option value="css">CSS-стили</option><option value="json">JSON</option></select></div>',
  '<button class="btn" data-a="mclose">Отмена</button><button class="btn p" data-a="createfile">'+ic("plus","i s")+"Создать</button>");
 setTimeout(function(){var e=$("#nf");if(e)e.focus()},60);
}
var TPL={
 empty:"",
 html:'<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Новая страница</title>\n</head>\n<body>\n\n</body>\n</html>\n',
 js:'"use strict";\n\nfunction main(){\n  console.log("Модуль загружен");\n}\n\ndocument.addEventListener("DOMContentLoaded", main);\n',
 css:':root{\n  --bg:#08150f;\n  --ch:#eff7ec;\n  --li:#aef03c;\n}\n\nbody{\n  margin:0;\n  background:var(--bg);\n  color:var(--ch);\n  font-family:Segoe UI,system-ui,sans-serif;\n}\n',
 json:'{\n  "name": "coachboard",\n  "version": "0.5"\n}\n'
};

/* ================= перетаскивание ================= */
var drag=null;
function gripDown(e,id){
 var item=e.target.closest(".fitem");if(!item)return;
 e.preventDefault();e.stopPropagation();
 if(ST.ui.sort!=="manual"){ST.ui.sort="manual";renderRail();toast("Порядок switched на ручной","info");item=$('.fitem[data-id="'+id+'"]')}
 var g=document.createElement("div");g.className="ghost";g.textContent=fileById(id).name;
 document.body.appendChild(g);
 drag={id:id,ghost:g};
 item.classList.add("drag");
 moveGhost(e.clientX,e.clientY);
 window.addEventListener("pointermove",dragMove,{passive:false});
 window.addEventListener("pointerup",dragUp);
 window.addEventListener("pointercancel",dragUp);
}
function moveGhost(x,y){if(drag&&drag.ghost){drag.ghost.style.left=(x+12)+"px";drag.ghost.style.top=(y-16)+"px"}}
function dragMove(e){
 if(!drag)return;e.preventDefault();moveGhost(e.clientX,e.clientY);
 var el=document.elementFromPoint(e.clientX,e.clientY);
 var it=el&&el.closest?el.closest(".fitem"):null;
 $$(".fitem.over").forEach(function(x){x.classList.remove("over")});
 if(!it||it.dataset.id===drag.id)return;
 it.classList.add("over");
 var from=ST.files.findIndex(function(f){return f.id===drag.id});
 var to=ST.files.findIndex(function(f){return f.id===it.dataset.id});
 if(from<0||to<0)return;
 var m=ST.files.splice(from,1)[0];ST.files.splice(to,0,m);
 renderRail();
 var again=$('.fitem[data-id="'+drag.id+'"]');if(again)again.classList.add("drag");
}
function dragUp(){
 if(!drag)return;
 drag.ghost.remove();drag=null;
 window.removeEventListener("pointermove",dragMove);
 window.removeEventListener("pointerup",dragUp);
 window.removeEventListener("pointercancel",dragUp);
 renderRail();renderTabs();persist();
}

/* ================= события ================= */
document.addEventListener("click",function(ev){
 var el=ev.target.closest("[data-a]");if(!el)return;
 var a=el.dataset.a,id=el.dataset.id,v=el.dataset.v,k=el.dataset.k,f;
 if(a==="mbg"){if(ev.target===el)closeLayer();return}
 if(a==="mclose"){closeLayer();return}
 if(a==="cfyes"){var fn=window.__cf;window.__cf=null;closeLayer();if(fn)fn();return}
 if(a==="tclose"){closeToast(id);return}
 if(a==="undojob"){var j=undoJobs[id];closeToast(id);if(j)j();return}
 if(a==="view"){setView(v);return}
 if(a==="open"){if(ev.target.closest('[data-a="sel"]')||ev.target.closest('[data-a="grip"]'))return;openFile(id);return}
 if(a==="closetab"){ev.stopPropagation();var ids=ST.files.map(function(x){return x.id});
  var i=ids.indexOf(id);ST.active=ids[i===0?1:i-1]||null;
  if(ST.active)openFile(ST.active);else{$("#ta").value="";renderTabs();renderRail();renderEditor()}return}
 if(a==="sel"){if(el.checked)ST.ui.sel[id]=1;else delete ST.ui.sel[id];renderRail();return}
 if(a==="selclear"){ST.ui.sel={};renderRail();return}
 if(a==="delsel"){var sel=Object.keys(ST.ui.sel);confirmDo("Удалить выбранные?",sel.length+" файлов будет удалено. Можно вернуть.","Удалить",function(){deleteFiles(sel)});return}
 if(a==="expsel"){exportZip(true);return}
 if(a==="filter"){ST.ui.filter=v;renderRail();return}
 if(a==="sort"){var o=["manual","name","size","mod"];ST.ui.sort=o[(o.indexOf(ST.ui.sort)+1)%4];renderRail();return}
 if(a==="newfile"){newFileModal();return}
 if(a==="createfile"){var nm=$("#nf").value,tp=$("#nt").value;closeLayer();addFile(nm,TPL[tp]||"");return}
 if(a==="import"){$("#pick").click();return}
 if(a==="importzip"){$("#pickZip").click();return}
 if(a==="exportzip"){exportZip(false);return}
 if(a==="expone"){exportOne(id);return}
 if(a==="dup"){closeLayer();duplicateFile(id);return}
 if(a==="del"){closeLayer();confirmDo("Удалить файл?",fileById(id).name,"Удалить",function(){deleteFiles([id])});return}
 if(a==="rename"){var nn=$("#ren").value.trim();f=fileById(id);
  if(!nn){toast("Имя пустое","err");return}
  if(findFile(nn)&&findFile(nn).id!==id){toast("Такое имя уже есть","err");return}
  f.name=nn;f.lang=langOf(nn);f.modified=Date.now();persist();closeLayer();renderRail();renderTabs();renderEditor();scheduleRun();toast("Переименовано в "+nn);return}
 if(a==="copycode"){f=fileById(id);
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(f.code).then(function(){toast("Код скопирован")},function(){toast("Буфер обмена недоступен","err")})}
  else{var t=document.createElement("textarea");t.value=f.code;document.body.appendChild(t);t.select();
   try{document.execCommand("copy");toast("Код скопирован")}catch(e){toast("Не удалось скопировать","err")}t.remove()}return}
 if(a==="info"){if(ST.active)infoDrawer(ST.active);return}
 if(a==="help"){helpDrawer();return}
 if(a==="views"){viewsDrawer();return}
 if(a==="saveview"){var n=($("#vn").value||"").trim()||"Вид "+(ST.views.length+1);
  ST.views.push({id:uid(),name:n,set:JSON.parse(JSON.stringify(ST.set)),view:ST.ui.view});
  persist();viewsDrawer();toast("Вид «"+n+"» сохранён");return}
 if(a==="applyview"){var vw=ST.views.filter(function(x){return x.id===id})[0];if(!vw)return;
  ST.set=JSON.parse(JSON.stringify(vw.set));setView(vw.view);persist();renderAll();layoutPreview();closeLayer();toast("Вид применён");return}
 if(a==="delview"){var i=ST.views.findIndex(function(x){return x.id===id});if(i<0)return;
  var rm=ST.views.splice(i,1)[0];persist();viewsDrawer();
  toast("Вид удалён","info",function(){ST.views.splice(i,0,rm);persist();viewsDrawer()});return}
 if(a==="search"){searchModal();return}
 if(a==="goto"){closeLayer();openFile(id,+el.dataset.pos);return}
 if(a==="run"){run();if(window.innerWidth<=1180)setView("view");toast("Предпросмотр обновлён");return}
 if(a==="popout"){var w=window.open("","_blank");
  if(!w){toast("Разрешите всплывающие окна","err");return}
  w.document.open();w.document.write(buildDoc());w.document.close();return}
 if(a==="constoggle"){if(ev.target.closest('[data-a="consclear"]'))return;
  ST.ui.consOpen=!ST.ui.consOpen;$("#cons").classList.toggle("hid",!ST.ui.consOpen);setTimeout(layoutPreview,60);return}
 if(a==="consclear"){ev.stopPropagation();consRows=[];consErr=0;consWarn=0;renderCons();return}
 if(a==="find"){ST.ui.findOpen=!ST.ui.findOpen;renderFind();if(ST.ui.findOpen)setTimeout(function(){var e=$("#fin");if(e)e.focus()},50);return}
 if(a==="findclose"){ST.ui.findOpen=false;renderFind();return}
 if(a==="findnext"){findStep(1);return}
 if(a==="findprev"){findStep(-1);return}
 if(a==="ins"){ins(el.dataset.t);return}
 if(a==="pair"){var t=el.dataset.t==="&quot;&quot;"?'""':el.dataset.t;ins(t,1);return}
 if(a==="enter"){ins("\n");return}
 if(a==="indent"){indentSel(false);return}
 if(a==="dedent"){indentSel(true);return}
 if(a==="comment"){toggleComment();return}
 if(a==="dupline"){lineOp("dup");return}
 if(a==="delline"){lineOp("del");return}
 if(a==="lineup"){lineOp("up");return}
 if(a==="linedown"){lineOp("down");return}
 if(a==="undo"){doUndo(false);return}
 if(a==="redo"){doUndo(true);return}
 if(a==="toggle"){
  ST.set[k]=!ST.set[k];
  if(k==="wrap"){var ta=$("#ta"),val=ta.value;ta.setAttribute("wrap",ST.set.wrap?"soft":"off");ta.value="";ta.value=val}
  persist();renderDock();renderEditor();if(k==="dev"||k==="zoom")layoutPreview();return}
 if(a==="tab"){ST.set.tab=clamp(ST.set.tab+(+v),1,8);persist();renderDock();renderEditor();return}
 if(a==="resetset"){ST.set={fs:13,lh:1.6,tab:2,theme:"pole",wrap:false,gut:true,hl:true,auto:true,dev:"full",zoom:100};
  persist();renderAll();layoutPreview();toast("Настройки сброшены");return}
 if(a==="randomize"){var t=THEMES[Math.floor(Math.random()*THEMES.length)][0];
  if(t===ST.set.theme)t=THEMES[(THEMES.map(function(x){return x[0]}).indexOf(t)+1)%THEMES.length][0];
  ST.set.theme=t;persist();applyTheme();renderDock();toast("Тема: "+THEMES.filter(function(x){return x[0]===t})[0][1]);return}
});
document.addEventListener("input",function(e){
 var t=e.target,a=t.dataset.a;
 if(t.id==="ta"){
  var f=activeFile();if(!f)return;
  var now=Date.now();
  if(now-lastPush>700){pushUndo(prevCode,t.selectionStart);lastPush=now}
  f.code=t.value;f.modified=now;f.dirty=true;prevCode=f.code;
  hlSoon();syncScroll();updatePos();markDirty();saveSoon();scheduleRun();return;
 }
 if(t.id==="pname"){ST.name=t.value;saveSoon();return}
 if(t.id==="fq"){ST.ui.q=t.value;renderRail();return}
 if(t.id==="fin"){ST.ui.find=t.value;renderFind();return}
 if(t.id==="sq"){runSearch(t.value);return}
 if(a==="set"){
  var k=t.dataset.k,val=t.type==="range"?+t.value:t.value;
  ST.set[k]=val;
  if(k==="theme")applyTheme();
  if(k==="fs"||k==="lh"){var w=$("#edwrap");w.style.setProperty("--fs",ST.set.fs+"px");w.style.setProperty("--lh",ST.set.lh);paintHL()}
  if(k==="dev"||k==="zoom")layoutPreview();
  var box=t.closest(".ctl"),vv=box&&box.querySelector(".val");
  if(vv)vv.textContent=k==="lh"?ST.set.lh.toFixed(1):k==="zoom"?ST.set.zoom+"%":ST.set.fs+"px";
  saveSoon();return;
 }
});
document.addEventListener("change",function(e){
 var t=e.target;
 if(t.dataset.a==="set"&&t.tagName==="SELECT"){ST.set[t.dataset.k]=t.value;
  if(t.dataset.k==="theme")applyTheme();
  if(t.dataset.k==="dev")layoutPreview();
  saveSoon();return}
});
document.addEventListener("pointerdown",function(e){
 var g=e.target.closest('[data-a="grip"]');
 if(g)gripDown(e,g.dataset.id);
});
$("#ta").addEventListener("scroll",syncScroll);
$("#ta").addEventListener("keyup",function(){updatePos()});
$("#ta").addEventListener("click",function(){updatePos()});
$("#ta").addEventListener("keydown",function(e){
 var meta=e.ctrlKey||e.metaKey;
 if(e.key==="Tab"){e.preventDefault();indentSel(e.shiftKey);return}
 if(meta&&e.key.toLowerCase()==="z"){e.preventDefault();doUndo(e.shiftKey);return}
 if(meta&&e.key.toLowerCase()==="y"){e.preventDefault();doUndo(true);return}
 if(meta&&e.key==="/"){e.preventDefault();toggleComment();return}
 if(meta&&e.key.toLowerCase()==="s"){e.preventDefault();persist();toast("Проект сохранён");return}
 if(meta&&e.key==="Enter"){e.preventDefault();run();return}
 if(meta&&e.key.toLowerCase()==="f"){e.preventDefault();ST.ui.findOpen=true;renderFind();setTimeout(function(){var x=$("#fin");if(x)x.focus()},40);return}
 if(e.key==="Enter"){
  var ta=$("#ta"),v=ta.value,s=ta.selectionStart;
  var ls=v.lastIndexOf("\n",s-1)+1,ind=(v.slice(ls,s).match(/^[ \t]*/)||[""])[0];
  var extra=/[{([]\s*$/.test(v.slice(ls,s))?" ".repeat(ST.set.tab):"";
  e.preventDefault();ins("\n"+ind+extra);
 }
});
document.addEventListener("keydown",function(e){
 if(e.key==="Escape"){if($("#layer").innerHTML){closeLayer();return}
  if(ST.ui.findOpen){ST.ui.findOpen=false;renderFind()}}
 var meta=e.ctrlKey||e.metaKey;
 if(meta&&e.key.toLowerCase()==="s"&&e.target.id!=="ta"){e.preventDefault();persist();toast("Проект сохранён")}
 if(meta&&e.key==="Enter"&&e.target.id!=="ta"){e.preventDefault();run()}
});
$("#pick").addEventListener("change",function(e){
 var files=[].slice.call(e.target.files||[]);e.target.value="";
 if(!files.length)return;
 Promise.all(files.map(function(f){return f.text().then(function(t){return{name:f.name,text:t}})}))
  .then(function(items){importTexts(items,true)})
  .catch(function(){toast("Не удалось прочитать файлы","err")});
});
$("#pickZip").addEventListener("change",function(e){
 var f=(e.target.files||[])[0];e.target.value="";
 if(!f)return;
 f.arrayBuffer().then(unzip).then(function(items){importTexts(items,true)})
  .catch(function(err){toast(err.message||"Не удалось распаковать ZIP","err")});
});
window.addEventListener("dragover",function(e){e.preventDefault()});
window.addEventListener("drop",function(e){
 var fs=[].slice.call((e.dataTransfer&&e.dataTransfer.files)||[]);
 if(!fs.length)return;e.preventDefault();
 Promise.all(fs.map(function(f){return f.text().then(function(t){return{name:f.name,text:t}})}))
  .then(function(items){importTexts(items,false)});
});
function setVH(){
 var h=(window.visualViewport?window.visualViewport.height:window.innerHeight);
 document.documentElement.style.setProperty("--vh",h+"px");
}
var onResize=debounce(function(){setVH();layoutPreview();paintHL()},120);
window.addEventListener("resize",onResize);
if(window.visualViewport)window.visualViewport.addEventListener("resize",onResize);
if(window.ResizeObserver){try{new ResizeObserver(function(){layoutPreview()}).observe($("#stage"))}catch(e){}}

/* ================= иконки и старт ================= */
$("#helpBtn").innerHTML=ic("help");
$("#searchBtn").innerHTML=ic("search");
$("#viewsBtn").innerHTML=ic("mark");
$("#runBtn").innerHTML=ic("play","i s")+'<span class="lbl">Запустить</span>';
$("#newBtn").innerHTML=ic("plus");
$("#reloadBtn").innerHTML=ic("refresh","i s");
$("#popBtn").innerHTML=ic("out","i s");
$("#cClear").innerHTML=ic("trash","i s");
$("#findBtn").innerHTML=ic("search","i s");
$("#infoBtn").innerHTML=ic("info","i s");
$("#impBtn").innerHTML=ic("ul","i s")+"Импорт";
$("#impZipBtn").innerHTML=ic("zip","i s")+"ZIP";
$("#expBtn").innerHTML=ic("dl","i s")+"Экспорт";
setVH();
(async function init(){
 await storeInit();
 var raw=await restore(),data=null;
 if(raw){try{data=JSON.parse(raw)}catch(e){data=null}}
 if(data&&Array.isArray(data.files)&&data.files.length){
  ST.name=data.name||"CoachBoard";
  ST.files=data.files.map(function(f){
   return{id:f.id||uid(),name:f.name,code:f.code||"",lang:f.lang||langOf(f.name),
    created:f.created||Date.now(),modified:f.modified||Date.now(),dirty:!!f.dirty,undo:[],redo:[]}});
  ST.active=fileById(data.active)?data.active:ST.files[0].id;
  ST.views=Array.isArray(data.views)&&data.views.length?data.views:seedViews();
  if(data.set)Object.keys(ST.set).forEach(function(k){if(data.set[k]!==undefined)ST.set[k]=data.set[k]});
 }else{
  ST.files=seedFiles();ST.active=ST.files[2].id;ST.views=seedViews();
 }
 $("#pname").value=ST.name;
 renderAll();
 var f=activeFile();if(f){$("#ta").value=f.code;prevCode=f.code;renderEditor()}
 run();
 if(Store.mode==="memory")toast("Хранилище недоступно — делайте экспорт ZIP после правок","err");
 else if(!data)setTimeout(function(){toast("Демо загружено. Нажмите «Импорт», чтобы открыть свой проект","info")},700);
})();
</script>
</body>
</html>хрень какая-то
получилась класс едем дальше
надо слиться об кого-нибудь в
максимально Крабс фите и запостить это
на

борду сейчас следующий заход следующий
заход именно так и
сделаем Можно ли удалить вообще всю
историю борды нет
там вроде места не хватило но подожди не

всё нормально всё хорошо это А ну да
семь символов давайте я а да вот это вот
уберём ну Не влезло увы вот
пойдёт просто стена текста
получилась Так ну Ребят мне надо чтобы

меня кто-то Конул и дал мне Фит только
нормального Т1 Крабс век только
реалистичного вот Можете пожалуйста и
или на почту Вот лучше на почту
какого-нибудь

альянсом если есть
друг сделай ещё мои фиты Да там символы
закончились что в итоге выбрал Лента
тире три главы с фек сом неви в
комплекте я ещё ни разу не делал такого

конспирации краски А есть фиты от ccp А
как их найти фиты от ccp - это типа
это
корпоративные О
ну-ка вот

это всё ребята отбой фиты от ccp просто
трипл одинаковая Рига просто фиты от CC
Рига
класс
дорогой порса

учебный учебный во не вот это вот это я
понимаю просто просто посмотрите на эту
Легенду Т1 до мамо даже не Мета они по
цене одинаковые но Т2 тнр Вот вот ну
кто-то это создавал так

ирн нен это слишком жёстко вот учебный
учебный вот это вот
круче иль
док
просто как это появилось на

свет как это появилось на свет Так ну
учебный 2 Мы точно сохраняем это пря
годнота
Так ты что какие фракционные резисты не
предложение хорошее но ты в своём уме у

меня таких модулей в
нету Давайте давайте нормальные фиты
сами вытри пол
танк А ещё можно своим меном слить этого
Чара для максимальной конспирации етить

колотить у тебя
планы Вот это нахрен какое-то
максимальное Коварство
так най Bio я анализирую Какие корпы
меня

рассекретили
Спасибо Да нет ну Камон Дмитрий Вот на
этот Фит смотришь и понимаешь что Ну у
человека есть какое-то минимальное
понимание то есть ну Фит выглядит

а не Фит выглядит хорошо медиум SH этен
всё берём берём продано
бам
продано Вот это нам подходит Курган
Здорово Да не всё ребят всё нормально

нормально У меня есть Вик сорочек всё в
порядке
так вопрос филамент
или не Ну да людей лететь далеко прямо
откровенно

далеко сколько это три
джампа и там локал 14 Нет давайте про
проскочим тут локал 33 просто как бы
одну Ригу нужно не ставить блин всё одну
Ригу ставить не

будем да Господи Опять вот эти вот ваши
Ну это понимаете это адекватный Фит То
есть ты знаешь про тип дамага Ну ладно у
тебя дроны неадекватные Хорошо хоть хоть
что-то у тебя неадекватные дроны но в

остальном это адекватная
сборка е
Ты что
Богач Купи себе вас за эти деньги Левы
Приветики не на покраску люди не особо

смотрят Я
думаю сколько с кроноса Ну скажем так
реалистичных тып не реалистичных
ты да Когда вы ставите пулемёты и лазеры
это всё прокачивать надо откуда у меня

столько прокачки найдётся
Так сколько у меня ещё бустером 42
минуты там кстати армор Hit Point пенал
держу в
курсе да нене не ребят Ну Фит нужен был

реалистичный вот там Фит скидывали вот
этот вот с medum тендерами это
огонь вот это вот норм вот это вот прям
Я может быть какую интригу ещё ставить
не буду чтобы хорошо было

Проси у Джели Фит вексор Что за Я не
понял Что за негатив Желева вы что
обалдели Рова ривгош
Зачем вообще ставить Риги но чтобы со
средними ЛДК тендерами танковать

лучше а мне кажется что килборда портит
немного игру А точно не люди которые в
этой игре хотят драться только с Нубаса
может быть Всё дело в людях которые
хотят драться которые хотят драться

только с Нубаса может быть дело не в
килборда
Син три прота два
ишта зря я Сюда
летел надо было всё-таки

филамент что поменялось Да много чего
Здорово поэтому однозначно не люди
которые хотят андо Ну как сказать не все
я не говорю про всех очень многие те там
Дока только на Ну Бочаров вот дело не в

них а в Кил
борде Как килборда изменит никнеймы моих
Мейн персонажей
никак так но период Базис это по-моему
русскоговорящие чуваки они должны нас

рассекретить о мне дали Фит который
называется начальное ПП ребят
ну-ка Не ну блин Ну это троллинг это
троллинг Это чисто
троллинг смотрится конечно хорошо и я

себе даже сохраню Но это же чисто
троллинг
дружище
а вы вчера к нам нет Ну по крайней мере
я точно нет я вчера только стримил и

только летал на соло ведьмаке поэтому вы
там
неприменимо скажи ник Да всё всё у меня
есть фиты ребят пока фиты есть пока всё
О'кей Вот но спасибо за заботу

вашу сейчас просто у нас тут системы
жилые Я сконцентрировался на
происходящем если что
Опять вексор опять вексор но у нас на
самом деле много планов на разные

корабли сегодня просто только-только
начали и пока это вексор О Господи У нас
есть другой
вексор ё-моё И проход и
нпц и марме Дон

но он либо нейтр либо кстати нейтр для
меня очень
опасен немножко фракции Да я даже в свой
корабль Фракцию не ставлю А вы всё
Фракцию хотите

поставить торекс лучше не торекс Нет мне
не
нравится будет Кил борды Да не знаю как
просто будут спрашивать фиты у типов
разных блин там был проход по воротам А

меня непись
убивает Алло блин я ворота случайно
залочить
Ловушка Но ничего
страшного да Главное чтобы с меня непись

слезла два вексор
Господи как
играть так один в
греве батарейку второй
лот один

нейк подкинем вторую на всякий случая то
не совсем понимаю что происходит меня
непись бьёт непись не
бей Так этот
есть ты

следующий там что-то бьёт моего дрона но
возможно оно и к лучшему
Вот они ребята однодневные чары Ой я
репку хреново
менедж Давай давай

жить два нетрика это очень неприятно
есть Нет это это письмо Я думал это Кил
пришёл это было
письмо так Нет пока разгон надо отсюда
быстренько

выйти Fight и проверить того молодого
человека там был
трактор а тут было тут Блин почему в них
батареек нету где батарейки мне
батарейки

нужны кажется сечас будем ИНН это плохо
и нападение
шаттлов так да я хотел
посмотреть вот это кстати прикольно Это
айн Man как будто бы максимально

странный Добрый
добрый Так а мы мы мы будем с тобой ПВП
делать или не будем БН я под непись
стоять не хочу
го Может я на какой-нибудь сиблек Варну

может он
догадается что-то что-то Просто сейчас я
посмотрю что там ну-ка че О это кстати
смешно выглядит А это ещё веселее
выглядит таком неви ты ПВП или куда

а кстати там есть прикольный алайн вон
тот сеча если он флот примет можно будет
его ри Гру поть Прими флот
дружище Ну вот это вот это ПВП мардона
или что это он варпа ет э ну ПВП Мардон

Мне кажется это какая-то уже дичь
нуно Хрен его знает куда он улетел
Давайте особо на него бейти не будем н
флот принимать не
хочет батарейки вы так угараете а

батарейки заканчиваются а он флот
принимать не хочет подм подм играть во
флоте подм играть вместе понимаете
нность этой битвы то есть только что на
воротах

схлестнулись
Ай С тех пор не поменял
драка за Амаль а пойду короче
какой-нибудь дест гляну А то я тут стою
и провоцирую

их короче три
зарубки Нет у меня обычный вексор у меня
нер у меня
обычный Ну меня это первая
версия поэтому всё было максимально

честно непись плюс два вексор против
одного
вексор Ну вы вы чувствуете силу
нубарашен
я вас

расстроюсь воёв
Ну бы так не смог так Нет дело же не в
этом дело в том что просто людям По
кайфу драться с персонажами которые
смотрятся Как полные Нубы вот суть то в

этом Что именно круто летать на персе
который смотрится как полный нубас
едем
дальше в общем мы продолжаем искать
батарейки Да килы конечно на этом чаре

смешные Рапира два векса где летал Что
делал
непонятно не что касается последнего боя
кстати он был несложный я думаю там бы
ну такой относительно новый Пилот мог бы

справиться Привет привет Вот с рапирой
Да Её надо было грамотно зайти с рапирой
факт А последний д ковак люди андок нули
мать его дре
ковак Я предлагаю схлестнуться с дм

сча Вера не получилось и следующий
уровень - это
драва вот вы ощущаете
это и варр на подни но варр я думаю не
по нашу душу так так

получилось это
совпадение
и иже
нас
рассекретили кажется они что-то

понимают так но чувак тут аж на воротах
на РГУ уже стоит и Оман варпа этот и РГУ
аж проходит О
Господи и дре ковак ещё
летит Боже мой

и
он А это непись на меня
напала Так ну дра ковак сетка и Куча
нетрика и ещё и рейвен и ещё и линки
раздают

репки экзи о чувствуете
Ну пока у них не получается но
чувствуете смотрите кажется они
поняли парни такие вы знаете у нас
кажется Ребята у нас не новичок у нас

алярм алярм алярм не новичок надо надо
срочно андо Кать все корабли Ребята у
нас не
новичок кот Красный кот красный
Вот видите разницу Да когда люди дерутся

против Нубаса а потом случается кот
красный меня это Дамп Маус пугает если
честно
братиш только не
Дамп У меня пока только один вопрос

Почему к нам до сих пор ничего не варп
нуло они планируют кемпи ворота
чисто КТА на
вексор через Dead Space ты видел их
Ганг Я видел

мне было немного
страшно У меня ещё отвар 7 секунд чтобы
вы понимали весь прикол так
сказать Ну смотрите то есть вот у них
ПВП есть только как будто на одних

воротах Вот только на одних То есть я
улетел на другие ворота и тут просто
ничего не
происходит вообще
ничего разобраться трудно смотри

см на почту не вступаешь
Вот и дальше смотришь Какие нуль
коллективы или в любом другом уголке
космоса куда бы ты хотел вступить и
берёшь любые корпы которые не спамят на

почту потому что спамят на почту обычно
те корпы которые так сказать хотят тебя
В некоторой мере немного
Ну
ВМ очень сильно научить Вот например ты

можешь им на Тойоту Краби Как вариант
так
а новая композиция флота малус и два
экка неви код красный
продолжение был как О Господи он будет

по мне с восьмидесяти
стрелять была велика О боже мой кот
красный по нам
стреляют но мы кого-то поймали
но и и немного

упустили Но ничего страшного мы снова
поймаем
наверно да всё в порядки снова поймали
Итак
есть чувак так

вытопить но надо разобраться что у
второго экзи где он вот он так это
б ига кажется это какая-то
тактика кажется у них есть
план

поехали
так что-то где-то случилось и я не понял
где и что я слышал какой-то звук так там
есть транзакция Дай ть чуть-чуть времени
пожалуйста у меня тут до сих пор код

красный Да я вижу
сейчас попробую
разобраться Дай немного
времени они немного не в той
последовательности

варпатч летит второй просто застрял
где-то Ани все решили в ноль привар Пать
Да а он хрен пойми вообще насколько варп
нул Ладно го тут быстренько смиг приручи
туда обратно Надеюсь меня слыша не

цпан но у меня есть идея
киту са просто посмотрите это походу уже
кот коричневый Судя по ики Турс
где-то на отметке ики турусы походу кот
коричневый так грамотно

мигрирует за малус был Ух какой
Ладно я думаю Мне пасту то всё-таки надо
бы
тратить тебя
узнали поэтому стал кот

коричневый прошу помощи очень нравится
ла сейчас сделаю миски Так у меня Харбас
Могу ли я оставаясь на Омаров быть
востребованным во флоте я новичок
Что Спасибо больш можеь оста воре скорее

нужно смотреть в сторону вормхол
коллективов то есть насчёт нулей вряд ли
там лазерные корабли - Это довольно не
распространённая доктрина поэтому я бы
смотрел в сторону ВХ коллективов Мне

кажется там шансов будет намного больше
Поэтому посмотри вормхол корпы там с
таким ситуация
получше Так мы вырвались из окружение
ребята но если нас РГУ не поймает мужик

ты же нас не поймаешь
всё
хорошо мы сумели пройти
окружение у тебя из лазерных кораблей
более таких востребованных это абсолюшен

в рмх А некоторые коллективы сейчас
начали активнее использовать професи
неви вот у тебя так или иначе в рмх
будет очень комфортен Паладин хоть его и
долго качать но тем не менее у тебя

курса применяется во флоте это тоже
морский корабль И в холлах тоже для них
есть место поэтому я бы рекомендовал в
этом направлении
посмотреть странный фитнес странный

корабль Это ты про мой
вексор Вон кто искал карпу напиши Джей
она возьмёт тебя
те вот я кстати на полном серьёзе може
просто контакт ивой в никнейм такой же

да и вступить е
Серьёзно это ещё актуальная тема осуждаю
на всякий случай ну в какой-то мере люди
такой фигнёй занимаются правда сейчас
этим заниматься сложнее

поэтому люди придумывают Чуть более
сложные схемы которые очень похожи на то
что новичкам очень сильно помогают но на
практике всё это не
так весело и задорно как то что

прописывается во всех этих
письмах слушайте Ну короче я оттуда
вырвался что что мы мы ещё убили малуса
И вырвались оттуда то есть по итогу соло
Вера четыре зарубки едем

дальше Сейчас поедем охотиться на тех
кто охотится на сканер
ков посмотрим что они будут андо
Кать если доедем так бустеру ещё 19
минут надо срочно

доехать
о меня ещё куда-то принимают я
максимально
одобряю Кстати у меня перс не обновился
не не не обновился ноо Ох би обновилось

би просто
кардос Ну смотри мы Походу тебе карпу
нашли можно Фит на боевую кло если я не
ошибаюсь то четырёх сотая плита анр dage
кол один гроста двух сотые пулемёты

попробовать поставить носу но скорее
всего не поставив скрам либо ам скра мне
кстати больше нравится а иги Т2 birat
это тот который на скорострельность
пушек обязательно Т второй и либо Рига

на ПГ что скорее всего тебе придётся
сделать либо алари на количество армора
который откачивает ан
солярка вероятно всё будет именно так но
но сфа не влезет Я не помню там есть

утилити Слот у кло но вроде был
у нас кстати опять распространённая
проблема моих стримов вот я купил вексор
маломальский универсальный корабль под
соло и он не хочет умирать

ОВИ на подни ё-моё ты
кто кто Этот Герой Подожди подожди стой
стоямба ты нафиг кто такой Ты что тут
делаешь
встретимся за гаражами с другой стороны

а ну
стоять одной сетке Ну как граплер
минимум наличие одного граплер минимум
так ой он сразу кайтить начал что это
нене не подожди какой ты как я с тобой

драться смогу Если ты меня катишь братан
ты реально веришь что ты будешь стрелять
с большой дистанции и я я в тебя А чем я
в тебя
стрельну в данном раскладе то есть какой

тип вооружения я могу по тебе
использовать там ещё плюс локал это его
братан
Непонятно Не подожди это я такое тоже
умею

делать У меня как сказать
дрокова это нахрен Что такое
Блин вот позиция максимально неудобная
можно реально от дрокова умереть Но кто
не

риску не
актёр А это
стейном всего она неви ловили и блин тут
есть какой-то корабль Я не знаю какой
флой лойка там есть флой

так го понаблюдаем и
[музыка]
порен каков шанс Что ОВИ адекват и помог
бы мне убить дра ковака но я думаю что
Никакой два ещё и прячется не нуну Лано

я понимаю почему берёт такую дистанцию
но всё же А ты Что
делае на самом деле я думаю
уповать на она неви не стоит то есть мне
нужно самостоятельно тут как-то работать

куда ты едешь дрокова А ты куда едешь А
вы жёстко Лови Ага понял вашу
мысль так а я поеду вот тут
по-тихому
так вак довольно

быстрый Куда ты мшл
а АНО мальку отвор
пал лойка но она неудобно для меня
двигается
я я я чувствую себя охотником Ага этот

реворк
нул надо посмотреть обновит ли он
бонусы вот сейчас мы не
контемп коем случае бонусы дра ковак не
обновляет они должны были закончиться

так
Ок лойка - это кстати очень неприятная
цель для меня потому что очень
высокий То есть ты просто ушёл Господи
какой же ты вот сразу видно кемпера он

даже пытаться не стал он просто решил
отступить т лойка уже в 400 улетела
Короче я к тебе в домашку еду братан а
ты тут дальше кемпи
стой и Бабл

поставь в общем что-то это дрокова
дрокова походу применил лупу и что-то
изучил
флой кстати очень
быстрая вот с другой стороны отвар Пать

было бы просто идеально вот сейчас вот
игра Я хочу отвор пать с другой стороны
это очень важно Это очень очень важно
для нашего
плана игра ты меня

услышала
ЕС блин чел баббл не поставил он бы он
бы мог сыграть просто идеально если бы
поставил
баббл Почему у флой ДПС большой Ну

потому что корабль такой у флой может
быть много
ДПС такой вот корабль
Тут ещё
люди сколько вас будет чтобы подраться с

вексон ты ну как бы это с ума сошёл что
ли или там ещё один Бабл
будет просто Неуловимый вексор просто
летит с Лойко вместе
Так ну вот кстати говоря сейчас всё

довольно забавно а чел чел Просто ушёл
То есть он он
всё А дальше их
домашка в домашке локал 11 тут есть
батарейки нету батареек А где есть

батарейки Это что за
система обратно куда-то лететь
надо Ну и ладно поехали
обратно Ну тем временем 10 минут для
бустеров как бы они видимо хотят чтобы

бустеры закончились и подраться со мной
через минут 10 я думаю план
такой но это не точно
что на век реально убить дра ковак Ну
чтобы это сделать мне надо как-то убрать

флой То есть если бы я сумел убрать флой
можно было бы попробовать подраться с
дрокова ком после этого
но мне надо было убрать флой а лойка не
стала убираться тойка игра просто

он что при виде о играл что при виде
тоже типа играл То есть ему было не
сколько Важно поймать корабль А сколько
важно не потерять
свой поэтому от него полетел дальше и

полетел
дальше 10 Ну да это очень мало сколько
ДПС Ну реальных 450 учитывая летающих
Дронов и низкий
оптимал Что будет если ливнуть из из

игры оставить корабли корабли в космосе
Если у тебя есть Агра то он пропадёт
через это время если Агры нет то через
минуту Да донаты сегодня работают рил
через одно место прям супер некомфортно

походу парни на омане и драва грамотно
разводят не Катерин это были разные люди
это был соло ОВИ соло ОВИ и Кемпер и
стей на аракава с Лойко поэтому ОВИ я
думаю был не особо заинтересован в том

ПВП которое у него могло случиться а
Кемпер стей играл так как будто бы у
него киберспорт вот и он за а корабли
борется поэтому а корабли он проиграл
Спасибо больще

Короче я я могу быть сегодня чуваком
который зачитывает вслух все ваши донаты
Поэтому вот если что то я их буду читать
у Арса сегодня какие-то проблемы поэтому
работает через одно

место знак восклицания Легион в чатик
напиши так а я потто волю
бы вот тут Да какие-то люди Да
пампампампам ну короче я буду без
бустеров драться

походу го я сразу две наху батареек
приобрету может Тут ещё эйла
есть
Ну
синтетический ну да не надо что-то не

хочу я бустеры покупать
этот дог не работает поэтому знак
восклицания Гила - это странная команда
не Пользуйтесь ей 4 GQ лети там точно
будут Да сам ко мне Прилети советчик вы

же видите где я
летаю как бы ригина скорость варпа есть
Есть корабль есть есть Welcome А так тут
вроде китайцы жили да какие-то Если я не
ошибаюсь и у них по-моему ещё не у них

ночь но я думаю они справятся и
ночью Хотя как-то я тут летал на конфере
И вообще с какими-то русскоговорящими
кемпера файл здорово
доминар Может быть их встретим Как

вариант Но н смотрится по крайней мере ю
я в псе побывал е где-то побывал
но мне кажется это только
иллюзия Я на катать на самом деле не так
сильно хочу То есть он вероятно у нас

будет но я с большим желанием хочу
покатать Вер и с большим желанием хочу
покатать Ведьмак Вот вот честно вот этих
вот хочу
покатать так постольку поскольку вот

домика ещё хочу
покатать
М здорово Паш но под домик наверное
нужна склепа Вот чего чего А склепа я
покупать не хочу поэтому надо будет

подумать насчёт домика может
какой-нибудь пассивный домик вообще
сделать Часто мы летаем на пассивных
домиках
Про вчерашнюю обнову рассказываю вчера

ничего не изменилось кратко Про
вчерашнюю обнову могу кратко про
сегодняшнюю обнову рассказать если надо
обращайтесь у тебя лежит Да я понимаю Но
как бы лежит и лежит но я к тому что

есть некая очерёдность мы её потихонечку
придерживаемся
Часто мы летаем на домиках Ну я иногда
летаю не часто Но иногда летаю
очень часто Когда летаем на домике

получается классный
Контент это не является гарантом
чего-либо но как
есть да пися Евка берёшь любой дешёвый
корабль и он собака живёт вот по типу

этого Вера Вот вот я взял вексор летаю
на вере 2 часа 2 часа 4 кила лею
Наре Я порой
не
знаю вот Как это работает Какого фига мы

2 часа летаем на вексор Он до сих пор
жив
как если бы я за это время ни разу не ПВ
Паши бы то Ок а у нас за это время ещё и
файты были чем убивать бтис

БТИ сегодня Да но 30 апреля ещё не
наступило
Поэтому в патче этого
нет патч с эвенто будет 30 апреля ой
Ведьмак каракал

каталист так-так-так сетап Мега
жёсткий так сразу
вопрос пушки есть пушки есть какие пушки
плохо а там визуально мы ничего не
поймём Мёртвый

корабль так каракал нажал кнопку варпа А
нам надо нажать кнопку блин 3
минуты а что если они АФК
блин Ребят а прикиньте они АФК Давайте
короче мой план они все АФК это мой

план
верим Да Куда ты
поехал не катались не
АФК он хочет меня отбасы
так план по испепеление

Нубаса сделаю вид что это
автолок О Господи меня будут отбасы о
магад
они все живы они все [ __ ] Это был
план о там

андок так идём короче тут в
греве ты
Да
крутиться
отлично до

крутиться так а не
доктис вот это вот это вот это засада
ребята
[смех]
Вы видели Вы видели как они идеально

отыгрывать надо было этого каракала
сначала прож вот а потом сыграть в
катали Вот вот мне казалось Вот наверное
Вот так надо было поступить блин меня е
и Кил катали какая-то гадость

украла там поду
был левый что ли я Я не знаю в общем я
не понимаю но л Калиста Кто кто-то украл
это вообще какой-то
бред

Так вы
предлагали что нам надо обязательно
слить какой-нибудь корабль и у меня даже
есть
Фит всех Меня

пугает за Стрим Спасибо аноним
огромнейшая это первая трансакция
которая за сегодня почему-то
прочитала возможно потому что это было
500 руб не совпадение Хотя Они походу

заработали они просто
заработали благодарю ребят благодарю
сейчас у нас тут акция отличный план
надёжный как швейцарские часы Катерин Я
не знаю почему так работает я ничего не

менял честно честно огромнейшее И тебе
спасибо Вот оно сегодня как-то работает
и
всё смотрите в общем это часть плана
которая называется Нам просто

надо потерять
вексор поэтому мне это необходимо
выполнить А так Народ Я вот все корабли
которые были в этом плане во всех разных
фитах

катнул вот те корабли которые были уза
изна все будут и в разных
вариациях Вот и я всё-таки не буду Ну я
не буду стараться какие-то корабли прям
прямо целенаправленно терять то есть мы

будем летать стараться летать в таком
формате нормального ПВП Вот и если я не
управлюсь за один Стрим А Скорее всего я
не управлюсь на каких-то кораблях
которые понравятся больше всего

захочется полетать активнее естественно
вот подобные корабли я буду катать Ну
скорее всего у нас будет вторая серия
вот поэтому всё будет на всех кораблях
постараемся полетать прям чётенько то

есть не одну штуку а прям
несколько то есть тематический Стрим
длиною не в одну серию Поэтому если вы
боитесь что на этой трансляции я пытаюсь
эту тему реализовать и потом её не будет

И поэтому попадут не все корабли то вы
ошибаетесь
всё будет О'кей Так короче хавен хавен
а так не так хавен на
дистанцию а идея этого Векс его нужно

слить Так ну я как-то не коп стабилен
меня раз и Штар какой-то Краби и этот
Килл я
запо новых корыт не э тематика немного
другая ой

ой-ой-ой пошл нафиг отсюда Это мой хавен
иди вон твой трактор О Господи
придумал я буду на его глазах убивать
ему
трактор какой

оптимал ваго Бонд на
Подскажи и
пушки да Да едь Ты что это за
фигня не нормально мне главное слиться в
Кривом фите это самое

[смех]
главное Так тихо Вака чтобы нас не не
отбор пала нужно немного в сторону
проехать и при этом по трактору попадать
просто пилим трактор как в последний

раз так всё в
порядке иди чувак просто вот он он не
понима что
происходит мужик у тебя трактор погибает
надо начинать работать смотрите просто

что происхо он хочет его собрать он
хочет собрать трактор он к нему
нет нет не трогай трактор трактор
собирать
нельзя не трожь

трактор а не он ко мне летит всё хорошо
скрам
Так тихо надо стоять на
орбите ещё грев Да есть да Давайте ещё
пару греты давай давай давай ещё ещё

греты ещё
греты Давай давай давай давай давай
давай давай давай и оп так так так
тихо так дадада Вага Давай именно так и
катайся чтобы попадать

лучше так так так так так поехали по
Ваге Ты
следующий а там лут упал го ещё лут
кокни
нейтрино по по Иштар

пострелять не по Ваге наверное
лучше так я буду равнять трекинг
надо немного скорости А я ж под скрабом
Какой нахрен скорости блин я
промахивается и орбити им её

Так внимание она достала Дронов А есть
какие-то дроны но по ним я стрелять не
буду они могут сагре на меня это будет
плохо нет нет она догадалась она знает
про трекинг

но Чёрт нас
победили ребята я не знаю что сейчас
случилось Я не имею ни малейшего
представления что сейчас был за
нахрен это не

актёры это не
актёры аноним их не проплавал
так ну короче у нас есть вот такой вот
Кил что было в тракторе
Ну

пойдёт нанесли ущерб
противнику короче вот это я пойду ищу на
борду Вот это надо на борду
запостить
Итак готово Теперь моя борда стала

однозначно лучше так Ну что я хочу взять
следующий корабль ребят следующий
корабль и Я следующим хочу взять
продвинутый вексор Да простит меня
аноним бы изначальный п поэтому

поня вексор неви и возьму продвинутый
вексор неви как второй корабль для этого
Приключения
вот таков
план Сейчас я тут немного его до

недостающими
ингредиентами не энержи турели - это не
то только там у меня два протера а я
возьму наверное двух
берсо

возьму двух огров двух огров и двух
берцев маленьких Дронов вообще брать не
будем посмотрим как это сработает
так Нет ну Рапира фигня мне главное
чтобы мои Потерянные корабли выглядели

плохо так ну и в симуляции вот эти вот
адаптивки я хочу
поменять вот так
пам не ещё хочу
поменять хочу поставить вот эту насф а

там наверное такая и стояла Да но как
будто бы и
стояла Не ну Трактор это просто был
шуткой То есть мне надо было вообще
слиться в АНО мальке но я случайно приво

пал Шта и нам надо было Ну нам надо было
что-то замутить То есть я просто там
оказался чисто случайно и надо было
как-то выкручиваться из этой ситуации и
я увидел трактор и просто пошёл его

колупаево ды
совпадение не ребят не хочу такой фит
Фекс Это плохой
фиксера нам Нам нужен немного другой
вексор хочу

поиграть более более
агрессивно это вексор который играет от
полной своей защиты А я хочу взять
сборку которая Чуть более агрессивно
отыгрывает

сейчас я дико извиняюсь мне его надо
чуть-чуть укомплектовать парочкой
имплантов
и быстро-быстро укомплектовать его
парочкой

Дронов всё готово сейчас
будет А какие
Какие дружище ашб просто возьмём
во-первых реактив Что является немного
спорным решением и возьмём МИД нейк вот

хочу
катнули блю такое
Ну по-моему вот эта вот покраска О класс
да-да да ме я тут мой зритель про неё а
при помощи контракта рассказывал что Она

довольно доступна
и непременно её приобрету
а тут вот такая вот Рига Спорная
ставится Я только сейчас заметил Ну
ладно ладно будем будем играть с ней Но

она немного так себе выглядит я
почему-то предполагал что этой Риги в
этой сборке нет но оказывается
есть а ещё тут а всё в порядке да дамаг
мода здесь нет это тоже часть плана

как-то там не влезла плюс батарейка Хотя
я предполагаю что Карго этих кораблей
должно быть
одинаковым возможно надо будет с этим
разобраться так наниты Хард Shell

exile что ещё а
Бордер Бордер так 350
пасты штучек шесть
положить перекинуть Ну да не Наверное я
не буду пытаться эту батарейку

ВНД Ну да выглядит не совсем реалистично
только батарейки сюда положить
застраховать и погнали тестировать
следующего Приветики всем доброго
времени

суток не забывайте
большие пальцы вверх если вот такая
слегка обучающая серия вам нравится как
вариант Могу ещ и стараться немного
активнее комментировать бои из расчёта

на то что гипотетически какие-нибудь
новички могут эту серию
посмотреть поэтому начиная с этого
захода Когда будет возможность
постараюсь ещё и файты

комментировать вот если конечно это
требуется
2 и авто Орбита
15 вытащить
контейнер и мы готовы да по дпсу Было бы

неплохо
узнать что по дронам по дронам тут
какая-то вообще
Жуть Ну прикольно это без дамаг Мода это
ДПС который Ну хоть чем-то является

каракал никакой Я думаю
сейчас вот учитывая очень близорукие
рапидс не использовал такая вот немного
Печальная история так там люди живут
Поехали на эти ворота там форти зар

стоит можно собрать ПП вексор без
батареек нет тебе
придётся заплатить очень высокую цену за
то чтобы он был кап стабилен и За эту
цену ты очень сильно ухудшит свой танк А

если ты имеешь в виду о Подождите у нас
ПВП Я не шучу
Кстати меня праксис
напрягает А вот это хорошо
а блин а практис с другой стороны Ты

отвар бываешь Я надеюсь Да А
куда дальше
Да почему за нами СОБРа не
зашла Почему за нами не зашла СОБРа нам
Я не

знаю Да если брать пассивные вексор то
не знаю я бы не рекомендовал пассивный
вексор Так что батарейки наше
всё всякие коп стабильные корабли они
больше в районе Т3 и Т2 она в огре Нет

она не в огре Я хочу убедиться чтобы
праксис ушёл мне показалось что он летел
по своим делам как будто бы
поэтому я хочу чтобы он ушёл а он не
уходит а плюс локал отсюда восхитительно

у меня клока
закончилась но мы не знаем что с другой
стороны вылезло Поэтому если по какой-то
причине мы прямо сейчас примем решение
драться Это решение будет принято

абсолютно вслепую
и я точно ВИУ из системы не ушёл А я
понимаю что до следующих ворот он явно
долетел поэтому мы как бы предполагаем
что может быть праксис а праксис для

любого крейсера - это очень неприятный
корабль в особенности если мы понимаем
тот факт что праксис может нас поймать А
если нас ловит СОБРа то И вероятно
праксис нас тоже ловит это нахрен не

СОБРа это вообще что
такое так я поехал обратно это было не
СОБРа а праксис летит обратно вот
праксиса я вижу на подни он летит
обратно я бы

предложил постоять
и понаблюдать за тем что хочет праксис
но данное решение принимается исходя из
того что я как будто бы планирую Здесь
точно подраться То есть если бы меня

что-то смущало я бы не позволял праксис
такие вещи вообще делать
а это бластеры А это
рапидс боку показалось что бластеры так
так так то что нас лочи астер - Это

довольно интересный
момент с другой стороны СОБРа Вага
кикимора Вага уже в инсте Можно
попробовать воспользоваться моментом и
отвор пать Чья вага местных и два

скимитар
но мы просто
улетаем просто
челы увидев вот такого перса Приветики
андок нули два

скимитар Вот Но чем дальше они реагируют
тем больше у меня времени уйти это их
система мне туда как будто бы не надо я
могу оттуда куда-нибудь
улети

так надо срочно поменять
Отвали Локи
ещ так я опять чувствую себя рейд
боссом на самом деле довольно оперативно
варю то есть прям такие профессиональные

так сказать Геймеры у них тот Бридж вот
сюда ведёт Но я этого момента
вму с
пытаемся убегать там из неприятных
кораблей астер которая может быть с

дизом А вот если она со скрам
то быть может мы успеем в неё
разменяв и свалим дальше а если она с
дизом будем обратно в ворота блин тут
плюс стелька ещё она выходит из варпа

она гарантированно успеет нас поймать но
всё ещё пробуем отвор Пать вдруг вдруг
вдруг вдруг вдруг вдруг вдруг вдруг
вдруг вдруг вдруг
план

перехват чем больше маленьких кораблей
тем хуже По той простой причине что они
варпатч специфику этой ситуации То есть
то что мы сделали до этого мы всё е
будем пытаться так сделать

тем лучше поэтому проходим и спам кнопку
варпа на следующие ворота то есть
механика такова и надеемся что нам
просто повезёт но стелька проходит прямо
в в наш

тайминг упади в
обморок не
упал с другой стороны будет Бабл и там
же должен быть Локи
там будет ещё флой и кикимора ещё прошла

на ту
сторону тут очень большой Спайк лакала
Тут прямо весь флот
заходит вообще стоило с этой стороны
сейчас отвор Пать я это мог сделать

Кстати у меня нету быстрых Дронов А тут
будут баблы я сильно погрей
скрам Подождите блин он успеет Он успеет
Он успеет
ремонти Ну там плохо там флот догоняет

то есть момент был упущен там флот
догоняет вот
такое дуга Ды не возможно что люди вот в
этой ситуации такую хрень
сделают так

нуть ме
тня секунда
будет лишняя секунда надеюсь Надеюсь
будет там уже вага летит Вага очень
долго давится очень плохой корабль для

нас естественно 90 Ау про варпа Дай
отвар Пать Дай отвар Пать Братан дай
отвар Пать я ещё модули отремонтирую
нахрен
Отлично Почему на Буке потому что я хочу

с ними
подраться вот пото мог 100 раз на Буку
уйти Я хочу попробовать как можно дальше
оттянуть их от домашки чтобы за мной Эта
полоумная толпа перестала ехать и

поехали только некоторые корабли которых
мы вот так вот если получится
конечно ну потому что вряд ли они
столько джампов из домашки например
потянут двух

скимитар но всё ещё могут если
максимально упо то всё ещё
могут а с другой стороны не сможем отвар
Пать но всё ещё Будем пробовать
только бы не было блобы с другой

стороны но с другой стороны не очень
приятно по-моему у них только в Блин
только бы стелька нас не зас било А что
они делают
о там ещё Локи будет там там там ещё

будет
Локи сейчас вот Неприятный момент вот
тут ловиться очень
невыгодно нормально
я придумываю как подраться не могу

придумать ребят две Кикиморы
ё-моё одна кикимора в варпе Локи гдето
Локи с другой стороны это сетки это
инстал и весь нужно было агру собрать
вот сейчас да Локи плюс стелька всё в

инсте очень плохой расклад чертовски
плохой
Боже
как
Господи я Фит не могу чекнуть выглядит

как Орта В некоторой
мере Угу О'кей стелька
страшней битва нуль сечки борются с век
сорам Да я могу фило наконец почекай
Арти это кстати очень

неприятно но я немного боюсь что чел из
другой ны сут флот Я этого очень сильно
опасаюсь
сваги Агра
Да сваги Агра у ваги какой нейк я не

успел посмотреть но это плохо так или
иначе мы видим нери Это
плохо Я думаю с другой стороны ещё флот
появился раз они стали смелее Dark BL
нек

ё-моё
Акира
хорошо а скимитар с другой стороны уже
появился и тут будет Локи да И тут будет
Локи Ну [ __ ] я со смиком ничего не

сделаю дабл сетка с Локи ещё и
скрам не не Альфа нуться бы сейчас а ну
Локи фигню делает Я вроде не должен
Альфо
а два смика Ёб твою налево они просто

всё притащили что у них было так а тут
стелька Вага и Локи с другой стороны в
огре да да стелька быстрая Вага Ну и
ладно
так

погнали А ну играем здесь
Окей играем тут
Да вот это вот Неприятный момент
абсолютно там сейчас Мик
будет я не дотянулся Да я не

дотянулся нули а успел убить окей а
скрама нету
да капу бы найти Окей нашли капу Поехали
дальше
на тебе скрам на тебе

сетку Постой
там Ну мне как бы на питстоп но всё
хорошо челы с двумя смика
соснули просто посмотрите на это
[смех]

токсично токсично то есть вот это
по-твоему братан не токсично а то что я
написал это токсично Конечно же Конечно
же
естественно это работает

так я максимальный Токсик я самый
главный Токсик в этой ситуации самый
главный Блин ну там Фит голимый очень
жаль был бы там какой-нибудь ещё фраг
поит было бы вообще по красоте

но мне надо на питстоп
О Господи просто Это это
ситуация на самом деле не так важна как
бы жизнь этого Вера Но насколько приятно
вылезти из-под таких челов с двумя скими

ками против ксара
неви это просто тишина и покой
О хорошо гану У меня филаменты есть
Нафига мне лагоа в этой игре я жму
филамент и и всё Ну я могу паркану ксер

на самом деле в почне и сдш и купить
новый вексор чтобы не тратить время на
выезд из почни
вот
Мне кажется надо надо взять у них

интервью
о там ребята там ребята был варр там
были были некоторые шансы на поражение
поэтому там был ГУР Так давайте возьмём
интервью насколько они себя как сказать

чувствуют Когда у них столько кораблей и
они настолько бесполезны Комбат пробки о
пошло дело ребята пошло дело тепер меня
будут
комба пойду разметку сделаю Ладно

ребят бахнем
разметочную угрозы Пошли если
что так но в целом Да они уже меня тут
не успеют Смотрите мне предлагают пнуть
на какой-то

Я не знаю что такое ihub но Я предложил
им 500 млн за этот
варп ня кстати немного напрягает что я
нажал варп и у меня на под сне появилась
пачка кораблей Хотя я специально выбрал

Вообще какой-то другой
объект Но это просто совпадение
Что за истерика Я не знаю тут Вроде нет
истерики или ты про
свою на ныть у ccp смену Ника Да я думаю

нет это ж либо для всех либо ни для
кого сделай дальний спот нажми
Зачем даёт им Кил О они не
заслужили донаты сломали Сейчас я их про
апдейт подожди секундочку они сегодня то

работают то не работают гады ё-моё
подождите
Так вот передай актёрам Сейчас подожди
надо как-то запустить Сейчас подожди
немного короче там было два доната от

анонима Я полагаю что это было от клифа
учитывая тот факт что он в чате
спрашивал передай актёрам как
договаривались унизил ребята Они так
старались Ну унизил немного Как сказать

Ну мне кажется гипер грубо звучит прямо
гипер грубо такой идеи не было идея была
подраться Вот Но когда появилось два
скимитар и куда больше кораблей Сверху
чем я планировал вот идея была уже уйти

поэтому сначала была идея подраться
потом идея была уйти вот унизить идеи не
было я искал ПВП вот
Сейчас подождите Где мой переводчик
так продолжаем tional

damage так но мне комбаты надо этот
споти
удалить и поехать
дальше что такое баун Синь Это что
такое ты прыгаешь между

совами Мне кажется мне кажется
я минуту назад убивал вас на
воротах такие споты Так сейчас мы это
трансформируем чувствуете какой
файтерс суша он вот вот в локален жёстче

жмёт на кнопки
так там на самом деле вот эта вот
букмарк я надеюсь А ну вроде нормальная
лоль
лоль

лоль элитная элитная ПВП в чате
максимально элитная так это буква
удалена там комбаты
подкрадываться можно просто самый-самый
ультимативный

аргумент мне рпа на тебя или нет Да Вася
Мне нужна бля
Ладно всё это слишком жёсткое ПП о
транзакции заработали сеча клиф они
сработают Спасибо большущее за поддержку

так я ещё бахну ещё сделаю один варк
ладно а то они подкрадывается мне
страшно поэтому пара
секунд унизил Ребят а они так старались
Вот ты знаешь спустя пару минут вот вот

эта транзакция уже уже не звучит так
душно как она звучала пару минут назад
учитывая этот потрясающий постинг в
локальном
чате ради этого можно летать в

соло
ой кинут Вар Да какой Вар блин там челом
столько кораблей требуется чтобы с Векс
подраться ты думаешь они будут драться с
каким-нибудь альянсом и

нун я бы не особо Верил в таких
людей Кому эта батарейка нужна Да это
легко найти напиши батарейка по-русски
пробелы в онлайн и найдёшь оригинальное
видео там легко ищется А так я бы не

отказался от батарейки сейчас у меня
батарейка немного страдает чуть-чуть
Да не за
что блин а что это за чел который в
локалея вот истории рассказывал ну-ка

мне чисто ради
интереса что у него на КБ
о 6645
там чтобы вы понимали знаете кто в
локали громче всех кричал Пилот варра

который в конце прилетел вот эта вот
драма была от пилота гура который там
что-то
рассказывал слушайте Ну кстати Комбат не
так уж и плохо Ну то есть довольно

оперативно двигают
ком имет
с Да а ста Бер обычный в пассиве Ну как
сказать там есть сборка
стабек мне честно очень не понравилось

вот ему пач помешал долететь вовремя Ну
слушай факт фак фактом получается что
нерв
сработал А что он он какого-то Чара
линкануть он Он моего Чара

линкануть Блин я чисто Я угарнул Блин я
я могу потроллить я могу потроллить и
скинуть борду Майна потому что ну
чисто шуте
ради Но всё равно я не думаю что вот с

этими чела нужно играть в конспирацию
выглядят как
Ну тут Ну им пофиг какой никнейм они
всегда андо кают либо много либо скорее
всего не андо каются Потому что я не так

часто с ними
файтится как ты понимаешь Я же под СН
смотрю
О кстати я ну вроде с этим багом сейчас
филамент срабатывает

води чат но там чел пишет ll Вот это
пока всё что он пишет просто пишет ll и
всё вот не знаю что он этим имеет в виду
но
пока там таков план Просто ну там

аргумент сегодня Стрим прям Весёлый
Какие прино оппоненты такое
Стрим что-то там теперь тишина в
чате ско
м счи Я же летаю постоянно на новых

Чарах я манов юзаю гипер
редко вот я я невероятно редко юзаю
майнов поэтому у меня последние года
наверное лет пять я только летаю на
новых Чарах ну в основном в основном это

новые чары Так что если открыть люську
там последний Кил в году мать его
в
поэтому ну это вообще не
особо Ну какой-то аналитикой в этом Ну в

этой истории можно заниматься поэтому
такое чему не чинишь се Угадай Угадай с
трёх
раз Почему мы не ремонтируем сгоревшие с
концами

модули блин реально Они они больше
ничего в чат не пишут просто в чате
тишина и всё
Ну и меня вроде больше не так активно
Комбат Привет

Спасибо они ещё и системы уходят
что меня немного
расстраивает Почему не чинится потому
что баланс если бы сгоревшие модули
ремонтировали Ну не знаю модуль сгорел и

сгорел Всё не надо его чинить он сгорел
нефиг было его сжигать
так Здравствуйте
Сакен но смотрите чтобы вас не мучить
Ребят я Фит открою свой и этого Векс за

доку Ты больше не Да не ребят конечно не
планирую Я играл чисто под ремастере
пару дней или как эта штука называется
не на самом деле Ну если серьёзно такие
токсичные люди то есть на на андо Кать

настолько много настолько много И после
этого ищи и в локали сраться вообще
[ __ ] то есть люди столько кораблей на
андо кали просто какую-то жесть И после
этого ещё и в локали посли

что
зачем так у меня ребята у меня огра у
меня огра
и мне нужна от вас помощь дамы и
господа так

ну-ка Во пойдёт короче смотрите ваша мне
надо чтобы кто-то андок нулся андок
нулся и дал мне дуэль и убил мне Вера и
подл его обязательно
Вот это это самое главное Вот поэтому

смотрите я собрал вексор я его
застраховал я андок нулся мне нужна ваша
помощь вот я не
шучу так се донаты обновлю там ничего
больше не

подвис подвис
отвели так ребята Я готов Я готов
спроси пожалуйста и блин ну это Поздно
уже Но можно было бы и спросить блин кли
Это был ты или не ты но так или иначе

аноним Спасибо Валера заходи Я
на Привет Если не учитывать
стоимость для подой лучше
домика если и кораб лучше домика в
подобной сбор

томи домик Nav или как бы это дико
странно не звучало л Вот они будут лучше
чем обычный домик и возможно NaVi арга
будет лучше чем обычный домик Вот такие
варианты будут Спасибо большущее что

поддержал вот и тебе большущий Привет
вот эти варианты будут явно лучше А у
тебя был один Донат получается что понял
вас значит всё остальное - это были
аноним оставляйте ваши никнеймы

пожалуйста ребят Убейте на андо
пожалуйста Убейте пожалуйста на андо
молю очень
надо Вася так и не кинул батарейку
Получается что

так ребята ребята Мне нужна ваша помощь
пожалуйста Я могу даже ве
сделать так я ещё ещё кое-что в
лаунчере протестируют
киндо Альта Нади она не будет драться со

мной
о эк неви даже тут блот шучу
я буду
сражаться А это подожди это
пушки Только капсулу не забудь убить

а говорите Фит плохой смотрите как я
живу так всё и капсулу дружище и капсулу
Всё
спасибо стенды не не просят ножи
дуэль ящик жёлтый Нет саск мне получать

нельзя было именно
нельзя Вот прикол в том что нельзя было
получатся
Аспект так Ну я возьму Вера неви ещё раз
потому что мне не удалось его

протестировать Вы уж меня простите
пожалуйста
поэтому буду вынужден взять ещё
одного я не виноват они
сами Да я сейчас на КБ запущу этот слив

свой там забавный Фит то есть буду
как-то комбинировать
Поэтому да нужно сразу
запостить а то чувак мне ленкова мою Кил
барду прямо всерьёз Поэтому нужно её

улучшать нужно её прорабатывать
бордера Кстати
а сейчас будет маленько Мороки с
имплантами и с прочим но ничего не
поделаешь

каждый раз гибриды найти не
могу а вот
пасту сейчас положу
пасту легендарный абсолютно легендарный
мем согласен с тобой полностью

так я
готов а потом говорят что бои куплены но
тут я вообще
попросил что
уж вот а человеку за помощь большущее

Спасибо
Ну что Давайте попробуем сделать
нормальный
заход Да прибудут с нами весёлые
противники

ки на
под смелые оппоненты
обнаружены без докб потому что могут
пристрелить с каким-нибудь дорогим лутом
Поэтому добу всегда нужно

использовать но тут меня ки боль
интересуют но халков я явно не ловлю вот
на этого будем тить Судя по всему го
пока моё любимое трактор
запили ини должны его

спасать вообще Вот вот этот немецкий
коллектив это те ещё Лорки в основном и
я бы на самом деле даже если они будут
спасать бы их тыкал бы они супер
неприятные Главное чтобы у него стаба не

было Потому что такая вероятность есть
видите он меня не лочи как будто бы
должен был за это время что-нибудь уже
начать делать реального типа может не
быть может

быть ты куда трактор дел а ну а ну
отдавай ты куда дел трактор падлюка ты
такая взял трактор
украл но я активного танка не вижу вроде
вижу пассивный

танк ноль так нет Когда ты варпа ешь на
станцию и Нажимаешь на неё варп тебя
тебя варпатч
забирал бы этого парса чтобы у меня был
какой-то Кил потому что не люблю этих

типов Вот поэтому я пожалуй даже погрею
хотя пока это не ПВП
ситуация такое ощущение что он пытается
сбежать а не но он сечас за скрам скорее
всего вытопить не не выпит не не

выпил О Господи этон
рпа ишта ишта Это плохо очень
кстати потому что Иштар на удивление это
корабль который очень даже может
пострелять А зачем мне репку так рано

крутанул Я тоже не
знаю сейчас появятся дроны Рио
ирви ещё будет и тенгу ещё будет
так давайте пока на
рек и

еда так Ну давай давай отлично это
повержена Нет не нет Тихо Вот
сюда где этот А вот тут
рифта нет тут слишком много эджа прям
чересчур

а он отапливает Да он отапливает
яе так надо в неё двигаться в данном
случае ещ тенгу но я говорю я не зря
убивал папой прям максимально не зря
батарейка Съешь надо

нули но я тут на самом деле уже не
поживу поэтому под тремя тегами пофиг Да
абсолютно пофиг нормально я чувствовал
что папой надо однозначно
убирать потому

Нафига какую копеечку стоит да да
какую-то копеечку
стоит Турбо PvP прямо филамент нажали и
в контент окунулись
м у меня создалось впечатление

что не хватило третьей Риги на танк Ну
наверное я бы столько и не в
Танчик Стоит ли поэтому бою делать
какую-то аналитику Я думаю что наверное
не стоит потому что много дамага

Ну это это слишком много я думаю что
будеь у меня даже плюс адекватная Рига Я
бы один фиг не танчить пока оставлю
такой какой он есть вот не думаю что
пока есть смысл

менять подарил Магнат Да это нормальная
практика когда ты нубас тебе иногда
пишут гмы дают какой-нибудь Ну кораблик
спрашивают Нравится ли тебе игра такое
бывает нено

у меня ГТО вот с стой раз в полгода
кто-нибудь из моих зрителей подобное
пишет на стриме мол представляешь что
случилось поэтому да Это норм это
нормальная практика Абсолютно для этой

игры Ну игра
довольно Как сказать неприятна Это
неправильное слово но игра немного
суровая и в игре тебя ждт множество
разочарований поэтому

подобным событиям быть может их
происходит не настолько много так пойду
алерс на всякий случай обновлю у сегодня
ручное обновление
Арса так нет Последний вопрос был про

Нестора более ничего не
было Не ну магнат как говорится тоже
корабль Почему бы и
нет Немного неудобно что я очень прям
слишком сильно вручную собираю

Фит вообще объективно от этого нетрика
нет никакого
смысла потому что опции Где я могу этот
нек эффективно использовать их намного
меньше чем моментов не опции моментов

Когда я могу использовать куда большее
количество танка
Ира поэтому данный средний нетрикс здесь
он подразумевает довольно редкое
эффективное

применение но при этом он заставляет
меня потратить кучу ПГ непонятно на что
и всё ещё возникает логичный вопрос А
точно ли я правильно делаю что пытаюсь
его использовать потому что как будто бы

без него могло быть
лучше но мне по какой-то причине очень
хочется его иметь в фите и я не особо
понимаю по какой
Ну потому что как сейчас выглядит нуль

ПВП намного чаще Я бы использовал вовсе
не этот нетрика куда более полезные
особенности корабля но всё-таки он пока
останется на
базе и всё ещё мы андок нем с ним Лики

на век у него бонус на Бластеры нафига
тебе в нём пули у корабля бонус на
бласте 15 это на 15 человек я купил на
пять Лок что Вы меня пугаете но я мог и
на 15 купить Они так-то одинаково

стоят и вновь продолжается бой я
промахнулся кнопкой
Поехали Давай так же чтобы я зафи менти
и
контент другое место нет просто 15

человек Цифра - это количество Сколько
может прыгнуть А О по-моему
это нет стоп Нафига мне Иштар я блин
Иштар нашёл в
О это этот ботово начал или я могу

ошибаться но как будто бы он начал чаров
теперь в Хотя нет нет нет это нет это не
то там есть чувак который фармит на Нубо
праксиса в хурделиця
в Потому что его не знаю то ли перестали

брать в рду возможно нет а оказывается
тут чувак просто по воротам прошёл и
фармить пошёл поэтому сорен братан Вот я
тебя немного
перепутал чуть-чуть чуть-чуть тебя

перепутал я не специально я думал это
типичные хур довсе праксис собота
однодневные
пому застраховал но это не так критично
не я ДПС не катал Пока ни один пока я

катал кр после этого
катаю вот хочу Ещё немного чтобы как-то
прочувствовать корабль потому что только
два боя на обычном Вере было больше
ПВП Вот чем

здесь блин тут есть скив такое Я бы
трогать не стал но мы непременно Потро
но я бы трогать не стал
что если я поймаю скив то Это скорее он
меня поймает чем я его ну вообще Да

кстати какой человек будет копать на
скифе только тот у которого скрам фите
есть иных причин чтобы но он отвар
поваев поверим поверим ему реально живой
живой копающий Скиф дамы и господа Вот

вы такое когда-нибудь видели Я впервые
вижу такое живой копающий
скив Да я ещё на пиково реге не могу не
пробить кстати говоря
да жалеть его нет Я не жалею Я просто у

меня есть в голове
очерёдность вот и я это ну этой
очерёдности следую то есть следующий
корабль у меня будет экзик бластер най
потом экзик рел

гановым будет этот Ведьмак и где-то
отдельно я Кану какую-нибудь дорогую
сборку потому что всё-таки Стрим он
такой немного нацелен на новичков и не
очень хочу брать какие-то фиты за лярд и

показывать их новичкам Ну потому что
зачем челы зайдут посмотрят и скажут Ты
что в своём вообще уме поэтому мы его
отдельно фуфан котн в рамках этой серии
Вот но для начала

тематика вот
тебе отличного настроя Здорово как же
праксис Зор так это надо в Академ кре
дальян чтобы на таких кораблях
летать Я же это не академка Реда Альянса

получается блин это е интереса ради
посмотреть там был рифта вот надо его
изучить вряд ли в нём было что-то
интересное но так или иначе рифта О
слушайте Ребята это прям вот я

чувствовал что я могу его быстро убить и
я сниму ДПС который по мне залетает это
было верным решением там фул ДПС т ой
рифта извините я его то треша ком
называю то риф таком неважно Ну да

смотрите у него по 300 ДП было
а он вообще успел по мне
накидать какая-то жесть на улице
происходит Ну не так много Как как тенгу
которая давала в

конце го Да сам ко мне лети дружище я
все дест показываю на стриме вот ставь
их и
вперёд когда я играю в у меня вообще не
чувство безопасности Так у меня тоже Я

поэтому и играю
Мне кажется это прикольно ты летаешь и
ты всегда немного ситуацию стараешься
контролировать То есть у тебя есть некий
такой лёгкий фул

фокус это же
прикольно разве не ради этого стоит
играть в
евкуровым
всегда можно Ну да

Ты же знаешь чем заканчивается судьба
стримснайперов которых мы которых я
Вычисляю в чате поэтому
конечно не ну немцы я знал что они много
андок нут поэтому я и играл в этого

папой не в рамках если его пойдут
спасать то мы его отпустим а просто его
минусовать и всё потому что типы Мега
неприятные вот и всё поэтому надо было
нанести максимальный ущерб в этом файте

который для меня никогда не будет
победным сжимал руды неподалёку Но
вообще у тебя же А я кстати не знаю
сжимал отображаются или нет не знаю я я
не особо сжимаю руду поэтому Купи себе

свою сжимал я когда что-то не знаю
просто покупаю себе эту
функцию бы
когда ты не имеешь
возможности собрать много информации о

своём противнике то самое выгодное
решение иметь корабль который может
двигаться Следовательно если ты берёшь
корабль который двигаться не может и у
тебя нет информации о твоём оппоненты

всегда должен понимать что может быть
всё что угодно Поэтому если ты тил на
пра
в ког
пра чт в том что Твой корабль Априори

бой принимает То есть у тебя нету Как
таковой опции отказаться
от файта Что там
такое какой-то
куют короче челы ребят Это сработало

если что это сработало они ликуют мой
Кил
вексон то есть челы порадовались
смотрите икай
ве нандо жит наш план

работает Мне кажется что надо
продолжить что там было
о сейчас подождите All Стрим
а
Лау

Лах Джи
Блин вот вы вы чувствуете тонкие материи
это реально
сработало то есть чуваки сели дальше
борду

мониторить наш наш вексор на андок
сработал а
чтобы вы понимали бой закончился 20
минут назад но он всё ещё не утека не
утихает

Извините блин а борода даст мне этого
Чара или нет блин борода зависла
така знаете высоко High Intell
пон получается сколько три боя с
чуваками получилось один в гриде и два в

локали
Я не знаю Алекс Я тоже не особо что-то
сжимаю поэтому у меня были бы такие же
проблемы Они же так они не
заббикс

это события на фоне того что флот
потерял цепка я от ворпал у чуваков был
Марик два смика сетка Локи вага и ещ
пачка мелочи то есть в вся эта драма на
фоне того что чеп сдох авага кнопки

нажать не смогла Вот и поэтому после
этой маленькой ситуации была ещё две две
две два драматичных файта в локали и в
личке
вот поэтому нормально Хороший дест

получился так что всё ок всё
ок главное когда такими чеками пытаешься
спорить всегда спорить примерно на их
уровне Поэтому если чуваки пишут
какие-то странные вещи просто пиши

странные вещи в
ответ и получается обычно очень
весело Ну то есть нет особого смысла это
прям всерьёз
воспринимать поэтому медленно опускаешь

до их уровня Ну либо просто скипа
мне по кайфу иногда такими не то что
позаниматься по подобными постинга но
потупить То есть тебе что-то пишут ты
тоже что-то пишешь и вы сидите просто и

вот как в глине плаваете и друг с другом
в чате дерётесь
прям прикольно так вот тут МП иногда
есть если здесь Файт не
найдём сни три мать его

Кроу куда столько
А куда столько Кроу и куда они летят так
но в копальни есть копательные корабли
предлагаю предлагаю туда а там будет что
будет там будет какой-то контент но это

не
точно как на Кил барду запостить килы из
чатового
ПВП но они туда не постятся Кил борды
нет поэтому самое лучшее ПВП

так же обычно все думают
шутка Нет только не про кюр Я не хочу
тут была маки Нава Я не хочу это отвар
повой
Спасибо нуно кстати из

прикольного сначала док нулись боевые
корабли а потом дою копалки в целом
последовательность
корректная фракция для
с плавным

переходом к главам и плюсиком возьмём
один кодарский корабль вот этот расчёт
был где-то на й на 15 тире 20 минуте
стрима если я не ошибаюсь с прокачка и
прочем вот

здорово Да кстати немного аналитики
смотри люди в лока есть
есть Видели Видели как в этой ситуации
постараться получить ПВП а абсолютно не
факт что это будет какое-то адекватное

ПВП Но это некоторый шанс на то что
кто-нибудь андок нет просто постоять и
людей
иногда убежать Не получается и есть
такое негласное правило старых соло ППШ

ков А стоять дольше 5 минут в одной
системе нельзя потому что в таком случае
с форм гарантированную Контру Но это
старые соло ППШ неки А это современная
If Ола Поэтому иногда приходится

постоять
дольше как-то
так так
О это ж легендарные закрыватель дырок я
их по аватарке

помню они теперь на Кроу походу будут
ворота хлопать так А вопрос это вот он
Это это он нам угрожает или это он так
то есть ты настали планируешь Давайте
сразу

проверим
Hell Мистер
Кроу Ты что делать
будешь А ты просто убежишь
хороший

план когда видим мелочь Вот если бы он
сейчас нас тут ловил это намекала бы на
то что у нас
проблемы Но он просто убежал поэтому не
так

плохо так Ну пока мой противник забился
в дог и сидит
так а Кроу катается туда-обратно вот в
таких моментах Когда вы видите что
мелочь летит в ворота и вы осознаёт что

вы никак её Не ловите Не ну лишний раз
по ней лучше Не стрелять То есть вы
повесить себе
агру и ничего не добьётесь вот поэтому
всегда смотрите за мелочью и пытайтесь

проанализировать успеет ли она доехать
Вот но практика показывает что почти
всегда успевает
но это не суеверие про 5 минут - это
чистая правда И если вы не Стример а

просто пробуете соло PvP то я бы этого
правила и сейчас бы обязательно
придерживался оно действительно рабочее
оно хорошее и люди
его так не знаю насколько это корректное

слово нащупали не просто так вот то есть
оно оно имеет обоснование поэтому
наверное летая в чистом соло я бы
старался бы придерживаться этого
плана с калда скими кораблями но у нас

же не стрим с какими-то конкретными
кораблями то есть мы сегодня научным
путём научным методом выявляли Какие
корабли подходят для соло То есть это ну
калдари не подошли под соло

но что-то у меня пока мой оппонент
ничего не хочет забился в док андок нул
Хиро на неви довольно интересный корабль
очень редко такие корабли на под сне
вижу

а хрон неви нас
Комбат
Окей включаем ВД чтобы у него получилось
блин можно знаете что сделать можно
отъехать немного от ворот

Он правда меня должен сейчас уже на
Комбате Но если не успеет то можно
немного
отъехать вот где-нибудь в Десятку Я
думаю отличный

план и постараться закрепить свой размер
корабля ещё одной актива МВД активацией
Простите он же пытается нас
найти Я кстати далеко В итоге уехал Ну
ладно я думал подумал что не так мы же

определились или я тебя не очень понял
ну то есть на на два-три Минуте я делал
очень подробный экскурс Почему именно
такая линейка которую я показываю на
этом

стриме так не шучу
сих пор
летают тут есть сигнатуры
одна комбаты пропали а нет Извините это
была активация Прошу

прощения так но они у меня прямо
вплотную то есть они у меня почти в
гряде
появились А всё окей хороо
Не ну ты спрашивай если

что просто у калдари получились либо
питки А мне они не так сильно нравятся
либо довольно дорогостоящие корабли ещё
и бластер ная прокачка нужна в комплекте
с

ракетной обязательно но по-моему он нас
наком
бал но мне даже интересно что будет
дальше
у ребят очень

крутой то есть они зашли с козырей
начали комба они меня проли Кроу Кроу
увидели где я и поверх этого они решили
заком
бати интересненько что насчёт Омаров Так

я же в начале стрима арлин очень
подробно рассказывал у
Омаров корабле и они раннее
на которых ты летаешь в ПП а успех в
этом ПП больше зависит от твоего

оппонента а корабль хороший где это
работает не так это вагабонд он качается
долго а один из коронных кораблей ты
первых у моров это циклон а он требует
прокачки вообще ракет и он Ближе к Алдар

сам интрига Да капец интрига блин
интрига А ну вон Кроу вроде
появился тут та ещё интрига
[музыка]
что может дальше

полетим Или дать интрига нам немного
времени Аму Ну Аму мало танка мало пса и
не знаю на ней очень приятно
полетать но рассматривать е какй
основной Коб Не стал А я всё-таки

пытался найти какие-то основные
корабли вот поэтому шиму это
дополнительный
кораблик как же Да капец на самом деле
возможно можно дальше ехать но то есть

вот вот это вот максимум это максимум
лакала 25 24
это максимум того что они смогли поэтому
Возможно стоит ехать
дальше что-то Короче у ребят Не

получилось не фартануло
[музыка]
я на самом деле могу предположить откуда
были комбаты они Комбате или Скорее
всего в надежде напугать Вот то есть они

увидели что У Чара ник бот что он
довольно молод и я думаю что они хотели
напугать
вот максимально близко свести комбаты
чтобы мы очень сильно

испугались и
улетели давайте сделаем вид что мы очень
сильно испугались и
улетели вот вот такие вот идеи у игроков
иногда приходят им в голову

[музыка]
Но это довольно
прикольно
мне скажем так нравится их подход Он
интересный них это получилось

но
100% Ну я ну для фракционный воин тебе
подходят абсолютно любые эсминцы
тебе под фраг войны и под пиратские
какие-то особенные корабли не нужны Я

тоже это в начале стрима рассказывал
поэтому мы рассматривали с точки зрения
соло прокачки что дальше после
эсминцев потому что под фраг войны
подойдёт абсолютно любой Эсминец

так вот там вот иногда кемпят
эти тут откуда
не я на маленьких кораблях не очень
люблю кататься
ребят иногда бывает но

редко Да кстати когда тебя пугают
Комбата кидать своих свои комбаты Это
очень
прикольно на самом деле когда вот я
честно я не понимаю почему люди это СТ

нет
е нубас и у вас есть три которая
позволяет вам заниматься каким-нибудь
скан контентом и вы им занимаетесь
Почему вы просто перманентно не кидаете

на себя комбаты то есть в случае чего
противнику Вы не подскажете как вас
найти противник и так Вероятно это
понимает Но наличие комба Это довольно
ну скажем это

Но в
будут очень сильно этого опасаться
поэтому это Как фишка
трих что самое смешное даже если вы
фарми хол о нюкс и нафар Флит на подни

прикольно Даже если вы фарми хол ой в
какую мы задницу филамент
нулись жесть даже если вы фарми
хол то от того что у вас на
под

Коди или Легион или Локи или протеусе
что это вероятно краб Вот вы прямо в
этом уверены Когда Вы заходите и видите
то же самое с
Комбата вы начнёте думать совсем

по-другому То есть вы так или иначе Вас
могут поймать Но может иногда
потребоваться чуть больше времени чтобы
вы успели отреагировать потому что ваш
оппонент будет осторожней

геката для Сола подойдёт привет Вот
поэтому Уважаемые карибасы любящие Т3
Берите на вооружение абсолютно Рабочая
тема потому что вот когда я захожу в C3
у меня тенга я понимаю она в АНО мальке

если я захожу в C3 у меня комбаты и
тенга то первая мысль она стоит на
каком-то холе это люди которые открылись
и она Комбат то есть она ищет кого
убить Я вообще вижу комбаты и хлопаю в

один проход Вот ещё
варианты м
знаете знаете что сегодня можно
посчитать сегодня можно попробовать
посчитать

эка на ганах с
стабом вот поэтому надеюсь до этого
дойдёт будем ещё один конфиг
тестировать Не ну если ты в нулях фарми
или в ты вош комбаты для другого ты

обычно комбаты кидаешь на свой комплекс
постоянно их обновляешь чтобы к тебе
рекон не зашёл
потому что рекона на
подсказок

Нет не стап - это скрытая имба Просто вы
об этом не знаете
есть конфер у меня
нету я тройки на Конфи не
Краби почистить мышку перед следующим

боем
не
дроновым деле ты тоже не
прав Я всё-таки не устану это повторять
но современный краски Иштар Как по мне

это вот стратегия по-моему
сквада это Иштар у которого есть фите
касте и кого в о
Когда вы на ишта потому что с крамом так
Лидь страшно вы юе батарейку у вас фул

Капа Вы
врубается ещё
токсичнее вот Но почему бы и нет
если вас ловят На скрам то вы кидаете
меднет И кидайте хви Дронов и если это

какой-то корабль у которого есть идис
скрам как только он от вас отлетает вы
проворачивается манёвры с варб
сабом и всё
хотел пошутить что очень жаль что такие

тактики рассказываешь А на борде потом
таких штанов не встречаешь но я с другой
стороны понял что я их на борде не
встречаю просто потому что они не
умирают они туда не

попадают так Нет в смысле я реально
такое видел и оно
рабочее причём Если у вас есть какие-то
минимальные знания об этой игре и
например вы те на ишта и вас ловит

Ведьмак то вы можете попробовать его
убить и в какой-то момент если вы поняли
что не получается просто отвор
Пать и что Спрашивается может быть
лучше калдари двата минута было полное

обсуждение всех фракций дружище 20
минута
стримам держать его в оффлайне потому
что блокирует дной канал стабом у вас
Дронов намного

меньше под локом Конечно
можно Единственное что стоит уточнить Он
сейчас в пассиве случаем не срезает
канал но раз я это видел Недавно то явно
не срезает то есть смотрите с ним канал

получается 7 37 с по Да видите он в
офлайне
и канал нормально
работает Просто есть модули к примеру
клока когда она в оффлайне у вас снз

корабля срезается То есть если вы
думаете что вы
клокучка то это абсолютно не так вот
даже в оффлайне клока оказывает влияние
на на ваш на ваше корыто А с стабом всё

лучше его можно выключать и он влияние
перестаёт оказывать
Что за правило 5 минут Ну когда вы
летаете в
соло Если вы прилетели в какую-то

систему и приняли решение подождать
когда ваш враг всё-таки с вами
подернут стоять не стоит потому что то
что андо кается в течение 5 минут это то
что люди андо кают

спонтанно не делая какую-то заготовку а
то что люди анкат после пй минуты - Это
обычно заготовка работает далеко В общем
и целом Ну так делать
удобно пофиксить это Нет один газо соски

не лучше У тебя есть сикей газо соски
они копают по-моему даже вроде то ли Как
т в то ли немного лучше и там нету
отходов но ты не забывай особенность что
ты что ты механика отходов Это не то что

ты
высасывает в Облаке то есть механика
отходов такова что что ты
накаплово ей скорости копки но при этом
само облако по итогу получается немного

меньше То есть ты скорость с копки не
уменьшает Следовательно
Если те ты не против выкопать один
газовый комплекс и отправиться к
следующему то Т ВТО газ соски - это ок

Господи Какие ещё игровые секреты Нам
требуются Здорово работя Будь здоров
спасибо тоже не болейте народ
Ну что касается вот этих вот Лавы иш
таров Да я согласен они довольно

неприятные Спасибо Спасибо я тоже когда
вижу
X шел бустерный Иштар мне не очень
комфортно это
факт но к примеру тот же Ведьмак вас

если он адекватен рано или поздно
закопает корабли у которых 1000
в дырку они вас тоже убьют Ну не совсем
Панацея
получается На

атанор фига я проп сканер случайно
дёрнул
доктор кри мастерит фармить планируешь
откуда вы знаете что это доктор к Тори
мастерит

А
так
так так блин ну это это жесть орка по
это полная жесть Я не знаю Толи то ли
довольствоваться Халком

дамы и господа Это
пипец И что нам с этим
делать Ну ладно давайте судьба сама
решит что нам с этим
делать Куда Нет только не дроны и короче

я думаю что мне надо я я могу поработать
по дроном но я наверное
буду всё-таки
продаман сный молодой
человек я бы назвал его респектабельный

слушайте Да это прям вот вот вот это
неприятная орочко Надеюсь она нас не
закопает
если она ещё и в какой-то момент примет
решение сиджа

нуть то это будет максимально плохо
а всё а там StandUp
Excel и скрам сыты и тп вот ТП отты Это
не очень хорошо я не совсем понимаю что
там будут за ракеты сейчас будем

смотреть А я вообще пока ракет не вижу
А ну что-то есть
я скорость начал набирать чтобы нам было
полегче Да вот сейчас я бы не отказался
от нос и моя реактив сейчас будет

работать хуже знаете
что время
бустеров так надо сейчас очень
внимательно смотреть И вообще думать что
я тут делаю Капа мы себе

делаем репки крутим максимально
Осторожно за проми бластера
следим под СН нажимаем бластеры вроде не
промахивается и выдают пенетрейшен
стараемся не овере па но иногда

получается так
а Наверное не сетку оставлю есть
некоторый расклад при котором сетка
может
пригодиться там закончились ракеты сыты

поэтому я могу немного поэ коно капу и
не так сильно
выкручивать так
там ещё хула обычно миллиард примерно но
понадеявшись

она их будет долго лочи Я через какое-то
время просто могу Ой а я мог и огра
также
перекинуть Да мог так чекаем сколько
хула хула очень много очень

плохо и был Спасатель какой-то Да хулан
мантикора они будут но апать меня так
она пили Дронов поэтому не даём ей
это и будем
дро на себя потом кидаем

Дронов и работаем непосредственно по
орке так и здесь немного
подтп одну поменяю на берса потому что
васпуракан огра нужно было менять Ладно
пока будет

Берс Так ну мне хоть какой-то грев надо
оставить поэтому давайте пока поиграем
без гре блин батарейки заканчиваются
плюс локал так людей становится больше и
орка не давится

вообще так пошёл да Ага Ага Так Вижу
Вижу Вижу что пытается лишний цикл репки
так арим на себя
грили Дронов закинули лочь заново
сиди и

васпуракан
вексор блин вексор это очень плохо Вот в
этой ситуации тут любой плюс корабль -
это очень большие проблемы огр блин даже
не вылетел твою налево

так там немного патронов а мантикора
снова появилась на
поднес скинули я Нафига какой о я
мискликнул
о локал сильнее начал увеличиваться

ребят Вот тут я думаю уже сейчас будет
контент не очень приятный
Вот это МВД конечно оно ничего не дало
но так или иначе я его
прожарить так вот сделаем вексор под нас

и дре ковак ещё нуно надо выходить Блин
я без
расход надо выйти но я тут никак не и
Айс ещё там скрам сыты может быть помним
об этом

Ну да найра дра ковак мало ДПС блин кучу
расход
потратили Но
увы Да не почти не не почти продавил это
вы переоцениваешь

на
орку ч можешь не спамить всякой ересью
Ну типа я понимаю
что ощущается просадка интеллекта но тем
не

менее он лучше наводит по-моему да
мародёр в в Кару Да можно только там
есть ограничение на
Карга
о парни пытаются меня этим гангам теперь

преследовать Нифига себе Да это
вни жёсткие жёсткие
красава Да блин мы ничего не убили В
смысле
Красава мы ни хрена не

убили Серафим Ты что нападаешь на
ютубтан
офигел что за что за атака Туб с твоей
стороны
Ой там Рапира какая-то ещё есть

а это вам зачем я надеюсь тут на
выходном ничего
нет будь это кривая орка убили бы но там
Я полагаю адекватный Фит давно идёт 4 с
половиной по боям Да нормально

единственное на что я могу пожаловаться
Я бы хотел быстрее тестировать корабли
чем у меня получается я стараюсь Уделять
больше времени а каждому кораблю и в
связи с этим получается

медленноварку катнул которую сегодня
накра но честно не очень получается
на дропсов нет Если я не ошибаюсь Или
ошибаюсь блин теру что ли поискать может
тут тера есть неподалёку

так нпц только сильно не
бей тера 16 о
тут
это парни по-моему нас сумели
догнать напомню

ой-ой Что за нападение Ну го подерёмся у
меня расход нету Мне проще подраться чем
придумывать Где найти расход поэтому я я
предлагаю битву за
респект так только давай вексор ты

пооперационный
блин красавчик ещё поближе до клоч нулся
цены бы не было Ну кстати Нейтрон
бластеры смотрится довольно-таки
удушающая

и плюс локал сверху там дра ковак что ли
будет
Драго Да не очкуй у тебя там друзей
целая
соседка О

красавчик то я уже начал волноваться
что ты перепуга ешь и что мы с тобой
будем
делать надо немного стабилизироваться по
капе ну выглядит так что ни хрена не

продавливается А вот сейчас начать
прокруты
делать и батарейку
оп Он кстати кнопку д этого
Ой я Овер реп

нулся так л о мы его от
нейт у кого нет капы у векса нет капы но
у векса есть
друзья так нетрикс дистанции два нетрика
с дистанции Это очень

хорошо сейчас нам Главное чтобы он не
съел батарейку и с этого не
отремонтировал со фул так надо добра О
вот это вот это вот очень очень очень
очень очень очень очень очень плохо

так
Здравствуйте сколько там в тебе нетрика
братишка А у меня батареек нету а кре
были батарейки или вексор далековато
вексор рядышком батареек по классики

нет так что я тебя тоже неть могу
Давай давай по факту Я тебя тоже могу
нейт в
ответ Так тут то что сейчас капы не
хватило На следующий прокрут это немного

плоховато так тут мне сейчас главное Да
блин феерверк себе в задницу
запихать так Локи вторую репку тоже в
греве неть перестаём два
Локи все репки в греве все пушки в греве

Да прочи
О какой флот как
же не Ну тут всё всё всё я был повержен
я был
повержен мужики справились чуть больше

времени и было бы
Шикарно что за ВХ
ВХ да Я полагаю что какая-нибудь и всё
просто фрига
дырка где уникальный Ну относительно

уникальный бонус на
фригат так главный
вопрос стоило ли это
того
ну У чувака был хороший Фит на кнопке

вообще не нажал батарейки не выпали но
батарейки мне не пригодились не
прикольно менялись в такого
почти забрали страту но как говорится
почти не

считается Я думаю мы можем переходить на
следующий корабль Вот и следующий
корабль у нас
это но для этого нам понадобится
фа

Вот давайте так у меня там бы сегодня
транзакция ите св
что я сегодня Кану и бластеры и Ганы вот
поэтому чтобы человека сильно не
расстраивать он всё-таки поддерживал вот

начнём с рол ганой версии Хотя я хотел
стартануть именно с бластер
най Что касается
вабба то Давайте
попробуем вопрос только один соберётся

или нет но я я хочу попробовать с стабом
чисто глянуть А что
будет но я думаю что это один до Мамот а
один до Мамот - это как-то немного так
себе но а что поделаешь

вот нет 00 я не хочу вот
Давай кайт так вот собственно кайт и
собираем или нет 00 так-то вариант может
быть может
[музыка]

быть мне надо подумать Ну вернее Ну да
Мне надо подумать но по-хорошему мне
нужен средний
нетрикс лока
и вот это вот ещё плохо выглядит и

магнетик я ещё не поставил вы ж Пиф
увидите да вы Пиф увидите и ДПС У меня
[музыка]
нету и Дронов у меня не будет из-за варп
Таба

я могу кидать два
дрона из
пяти Хватает ли мне Рига Вот в чём
вопрос
Ну я частично фик проблему да

[музыка]
Стоит ли фармить я не знаю реши
самостоятельно компактная МВД явно
[музыка]
может маленький

[музыка]
Почему нет просто не храни много вос
страху се и всё в общем не попробуешь не
узнаешь
погнали рельс и стап нуно А почему бы и

нет вот мне ощущается эта комбинация
рабочей
Ну а если ощущается ничего не поделаешь
Да не на самом деле ребят Я думаю что
это хреновая комба Ну вот именно в

контексте экка неви я я думаю что это
плохо возможно в контексте какого-то
другого корабля в контексте экка неви
что-то как-то я в это абсолютно не
верю если вы верите то это прикольно но

Я думаю вы тоже не верите Что там со
стоимостью
Спайка что не так Да вроде всё
так я плачу какую-то очень высокую цену
за этот стап То есть я отказываюсь от

магнетика и я отказываюсь от трика и
меняя это на я знаете нус
лёгкое недоумение А всё ли мы правильно
сделали потому что по-моему мы абсолютно
всё сделали

неправильно БН такой мощный трек нам
боево под файт
стримы с ксом гилой закончились там же
было указано что там была вторая серия
Вот и я говорил на стриме что я не буду

стримить каждый день одну и ту же серию
но вы же с ума сойдёт одно и то же
смотреть вот у меня был план по одному
стриму раз в неделю но там получилось
два стрима подряд поэтому я предполагаю

что ближе чем
А на тут пайра надо использовать ближе
чем на следующей неделе я не
планирую так ну го
страховочным Стрим вышел из-под контроля

поехали с стабом
архон сам включает Комбат музыку когда
Файт
Ну я бы в принципе музыку на стриме не
включал бы если честно вот просто мне Я

скорее музыку включаю чтобы мне было не
так душно стримить Потому что когда
что-то в наушниках
играет мне ну поком нее а так на мой
взгляд идеально это стримы без музыки

чтобы люди просто включали ту музыку
которую Им бы хотелось слушать потому
что объективно Нафига моя
я забыл филаменты если они могут свою
включить вот можно конечно настроить

чтобы музыка не выводилась Но это
заморачиваться надо вот как и в любом
случае у тебя любая Комбат музыка она не
особо попадает в
ритм ПВП в ев у тебя бой даже на векса

учитывая кучу манёвров может длиться
минут пять а всякие эпичнейшие треки они
как правило имеют тайминги 3 минуты
на
чём помчи ш абис делать на ивент а помчи

но как мне сказали в чате асов не
будет я с ними
согласен поэтому Исходя из этого
абсолютно ни на
чём потому что чатик сказал асов не

будет и Я склонен чати доверять в этой
ситуации
что как ивент смысле ивент через 2
недели что его обсуждать про него нет
никакой инфы он через 2

недели вот дождёмся ивента поиграем в
ивент какой смысл обсуждать то чего нет
сколько
пса ну не так уж и плохо будет наверное
650 Ну я в любом случае я какую-то

музыку док но в целом У меня она в
основном О это тут Мы летали на
аллигаторе тут типы акали на нас
какой-то лот
и с этим с

гуром так или иначе какая-то музыка есть
но она относительно
нейтральная вот я пробовал стримить без
музыки но во-первых есть зрители которые
тоже свою музыку не слушают они тоже

начинают немного с ума сходить вот
поэтому какой-то фон наверное должен
быть Как думаешь на ивенте нужно будет
скать Да в пате написано ребят Ну
серьёзно как думаешь у вас в пате

написано что надо будет инить комт
делать Алло
алло в почте же инфа
висит Даже думать не
надо вот Но то что писали в чатике Это

скорее всего ближе к правде потому что
ивент вероятно будет похожим на ивент с
доктором кто с доктором кто онн многим
Но это тот ивент который я вообще не
фармил потому что это пвш

ЕГ вот ну
посмотрим вот глянем Что будет на самом
деле людям просто лень читать Ну что я
могу с этим
поделать Ничего не могу с этим поделать

на самом
деле настолько давно не было ивентов что
у меня как-то даже желание
хайповая
ивенты и это было круто

Радоваться тому что ccp соизволили
сделать целый один как-то даже не
хочется если я зву немного скучно то уж
простите контракт принял Так подожди а
на каком чаре на это а на этого ты не

кидал Нет скорее всего не принимал Вот
Но я зайду приму увидел твоё сообщение
Здорово сво время утебя кор были
сте странные то никого ниоткуда не
Кика выглядит как не особо копающий

ковет если
честно что корабль будет
двигаться Народ а Стрим работает или
[музыка]
нет напишите мне что-нибудь

угу а online у вас работает
Ок интересный момент Но это походу был
Это слава Богу был не я
тоже да всех всех пролаг нуло
Окей Сейчас наверное кто-нибудь в абис

немного
подфак ти к вопросу про ольный контент
уже циклон Флит на
андо и какие-то е каракалы но они видимо
пытаются прям флот собрать и только

после этого
варпа пока флота Нет не особо
варпа мужики ковер не
вечен поэтому очень прикольно что вы
собираете

флот и до сих по никуда не полетели но
как бы ковер не бесконечный
так и он меня продавливает что не очень
приятно учитывая то что я на кайте вот
поэтому прости

дружище твои друзья не самые расторопный
в этой игре А ты мне армор будешь
Колупаев Вот я тоже когда-то копал арнор
И это тоже плохо закончилось
там Ведьмак циклон Флит каракал неви

РГУ и они всё ещё
собираются Ну нормально Почему бы и
нет
о хотел карту посмотреть а тут Ведьмак а
вот с этими нейи ведьмаками которых я

показываю драться против ведьмаков стало
супер
страшно я вот на полном серьёзе Он что
На ахе ко мне поехал он на абхи
поехал Там два циклона Флит то есть Они

они всё ещё продолжают форми флот ужас
ужас
ужас
зачем
почему оба Серга Спасибо тебе

огромнейшая привет
интересно это наверное такая вот Тетрадь
смерти у них появилась раз в минуту
можно написать ни туда и он
умирает дядь качнул твой Овер Расскажи

плиз вкратце
лишь какую вкладку
заш так сейчас там две транзакции ещё
ролин с заработной платой Здорово дядь
сеча сейчас отвечу спаси зашёл кратко

можно сейчас я быстренько на прошлую и
на твою Вот спасибо огромнейшее А по
поводу моего овера Смотри Я не использую
В общем тут три вкладки вот Центральная
вкладка здесь планировалась для того

чтобы вы эту вкладку настроили полностью
под себя поэтому рассматривайте её как
вкладку куда вы добавляете всё то что
вам необходимо в остальном я использую
первую вкладку под PvE и просто кликаю

туда добавить нужную непись а потом её
оттуда убираю То есть у меня вот такой
подход поэтому мой Овер он не особо
хорошо подходит под
[музыка]

э под пвш нае задачи Вот Сорри тут
два Хавка и он встаёт да гарантированно
да он гарантированно
встаёт
Ага О я почувствовал себя максимально

всрато только что сейчас Ребят я
отвечу секунду секунду
Ладно но он долго
перезаряжается а окей Ведьмак тоже долго
перезаряжается он даже никуда не поехал

непись не бей меня пожалуйста Сейчас я
Вам отвечу Дайте немного времени я
доиграю эту
кульминацию почему он
аш В общем Почему Я

очнулся и не продолжил и начал куда-то
двигаться
и поэтому получился некоторый скрам на
моём
корабле

вот дроны
где вообще Хавк А вон он я блин его там
не увидел
о там оказывается МВД на на ведьмаке
есть прикиньте поворот

событий он оказывается его столько
времени не мог
найти мня всей этой истории
напрягает Куда Куда Ведьмак
поехал куда почему он поехал куда-то Что

случилось так Ладно давай ты на Стак
скинешь с меня Я что
происходит Что происходит
вот это вот опять же не не очень приятно
для меня

у меня сетка так
сгорит а
charges
CH
туда три бе дней трика

да ё-моё
переигранные
дела
поважнее мстить за друга нет а но у него
немного другой Фит Да у него немного

другой
фит полутапочки
надо было модули за это время поре Пать
Вот что я думаю а всё в порядке он
просто приехал к

танге Короче я жму Вот так и
всё И пока мы
отдыхаем Не ну я удивлён что я эту дуэль
выиграл я летал на ведьмаке в последнее
время много раз и я дико удивлён что я

выиграл эту дуэль учитывая Не очень
приятные моменты где мне приходилось
отвлекаться на другие корабли Да Серёга
по поводу вкладки Я рекомендую тебе
центральную под какие-то свои задачи

реализовать но я добавляю просто в
первую вкладку непись а потом её убираю
и я всегда стараюсь не добавлять много
Неси только ключевую потому что в
остальном проще камеру

и нужно нц искать по визуалу то есть то
как ты видишь а обзорная панель на мой
взгляд
это твои глаза Вот подн - это твои уши а
обзорная панель О - это твои глаза

поэтому когда у тебя в обзорной панели
перегруз по объектам например ты делаешь
десятку и у тебя там целый Пласт нпц
если случается
какая-то не очень приятная ситуация у

тебя будет намного меньше шансов чтобы
на не грамотно отреагировать
когда у тебя обзорка пустая и там только
ВС очень важное вот у мене например из
кораблей которые появляются в обзорной

панели из ц кораблей это всякие домине
аверси сенн то есть непись который чтот
конкретно падает И когда я кралю Дронов
у меня там иногда фрегаты потому что у
них есть талии и фрегаты и их поор

пачему
и учился бы фармить вот таким образом
либо делать отдельную маленькую
вкладок вот я бы рекомендовал Вот так
поступать Спасибо что поддержал Серёг

только зашёл кратко можно Кто лучше но
по итогу
моих моей продолжительной аналитики Я
пришёл к тому выводу что у меня
закончилась паста И что я буду делать

дальше я понятия не имею а я пришёл к
тому интересному выводу
будем играть так что ленты которые
переходят в триглав и с добавлением
фикса неви вот по кораблям на раннем

этапе это как будто бы прям самый-самый
топчик вот я к такому выводу
пришёл то есть ленты добавляем Ведьмака
и добавляем рек Вот и бонусом у нас ещ и
домик

есть вся большая схема и весь разбор был
на двадцатой примерно минуте стрима Вот
спасибо еще ра Малин Приветики ребят во
смотрите там прям чуваки ставят баблы
два бабла Фантазм Хавк Хавк СОБРа феракс

неви варр Вау это всё для меня а ну РГУ
там
нет вытащи репку из пасты а пасту из
репки Да ладно и так сойдёт репку из
пасты

ферекс Ну если эта серия будет
пользоваться некой популярностью То есть
если вам будет интересно и вы будете
смотреть то увидите я не против пока вот
я стримлю и

прощупываются вам или не нравится
интересно или не интересно что делаете
тут а вот и ГУР
чат У меня к вам только один
вопрос Мы сильные чат Я думаю что мы

сильные Мы самые сильные и мы самые
смелые поэтому Let's Go Кто если не
мы так или иначе убив Ведьмака мы уже
победили так то мне тут даже А ну грев
может пригодиться

может Разбежавшись Господи них даже тал
не кидают аго кидают и РГУ РГУ бежит
бежит свои же
баблы так
Здраствуйте это такая смешная

Ну это опять этот Хав который ни хрена
не
давился а он просто каждый раз убегает
от нас
О'кей бежим

У меня есть предложение Я просто поеду
от него
максимально фантазмы
быстрые о ещё и с дистанции он меня ещё
не так лит А я уже от него страдаю

Фантазм У меня есть план Смотри я
произвёл некоторую аналитику и мне
показалось что ты меня сильно дашь Хотя
ладно может быть и не так
сильно но вообще Да довольно сильно я

придумал Я с тобой просто драться не
буду и всё но ты дама очень больно ты
как бы по мне
дамашняя чувствую что бой не в мою
пользу вот ощущаю

поэтому
из что я не танку поэтому я просто из
файта выйду и
всё Почему онлайн в Стиме я не знаю
вообще зачем люди в Стиме е вку себе

ставят есть же нормальный лаунчер Нафига
вам
Steam поэтому там наверное в неё особо
никто и не играет
Мне нравится их тактика их тактика

заключается в том что со мной дерутся
только сильные корабли А все остальные
меня просто
игнорируют тактика хорошая что-то СОБРа
до этого так хорошо играла а сейчас

просто ничего не
сделала успею или не тратить время Ага
бластер хренотень Окей
Спорим СОБРа сейчас поедет в ворота
поставит баббл и будет там просто стоять

чекайте
смотрите просто чувак на собре О вот
насколько насколько Да насколько Изи
читаемо Да можно мне как-то вот да Вон
Вон туды Я хочу вон туды

просто Зачем им эти корабли Зачем им эти
корабли они на них просто стап тся
ворота и ставят баббл они могут на
каждых воротах поставить баббл лардж вый
будет тоже самое только корабль даже не

нужен у меня нет пасты
они тебя прогоняют А мне казалось что
они со мной ппт по крайней мере Ну не
знаю может не показалось конечно но
по-моему я видел ПВП ля там ГУР

летит каков шанс что я могу просто ёла
вот так вот нажать на кнопку Стопудово
ведь могу хотя й би и нет
так так так А
могу он так и не появится он так и не

появился Да он он только только только
появился Почему четыре пушки потому что
у корабля четыре пушки
кстати р пает
быстрее

так Боже просто что этот чувак делает он
какой-то максимально
смешной что ты ты ловишь ворота чтобы
они не отвор пали
двое врат подряд чувак жёстко так лит

ворота Хотя возможно он так лит свой РГУ
Возможно это такая попытка поймать РГУ
но это не
точно вообще на самом деле тут просто
летит солова аргу и собра на самом деле

ловит солова аргу вот я к этому никакого
отношения не имею
Какие уморительные
парни О кстати он
сейчас О Господи смотрите чел чел прошёл

первым ворота у меня возникает логичный
вопрос Ну
ладно типа ок
Вы
знаете мне как мне не так сильно Тода

нужно Я могу и тут остаться как
[музыка]
бы то есть баббл с двух сторон что-то
сделать
не А он он он догадался он догадался

[смех]
так Ну давай я думаю теперь нужны срочно
нужны Комбат
пробки срочно надо что-то
делать Ну

ладно ждём какого-то продолжения то есть
смотрим Что Что будут делать
дальше тактикал пока не особо
нужен бубли в КД Ну может
быть Ну мог меня РГУ с этой стороны

постараться
подстолье лучший расклад А если СОБРа
проходит передо мной в течение секунд
трёх то в данном случае она ловит меня
без бабла потому что она за эти 3

секунды
успевает стопи на ворота и в данном
случае У меня очень неприятная ситуация
потому
что я у меня я я не могу отвар Пать я

гарантированно отвар пова не могу я либо
еду в ворота если она очень оперативно
кидает тал то я могу не доехать если я
еду от неё
то она жмт грее МВД и ловит меня и я

зависаю от ворот где-то на расстоянии
километров наверное 30 в лучшем случае
вот заходит ГУР меня
убивает но Либо сама сабра меня убивает
потому что у меня Ганы То есть если она

меня зас била для меня это
смерть вот по этой причине здесь расклад
идеален если чувак на РГУ просто агрит
меня с этой стороны и всё то есть всё
что от него требуется это ану меня здесь

Вот потому что СОБРа у него прошла в
течение там
наверное четырёх лишних секунд и
гарантированно она будет в инсте а
произвести некую аналитику Я не особо

могу есть у неё баблы нет у неё бабло То
есть я Априори кнопку от варпа даже если
бабло Нет я об этом знаю нажимать не
буду вот
на самом деле довольно уморительно

смотрится То есть ты ровным счёт ну
такие как бы базовые ошибки весьма
классические на которых ты
подлая вперёд это кстати говоря к
новичком контенту Когда вы понимаете что

за вами за вами бежит не так много
кораблей и вам удалось несколько систем
от них отвар Ну вот примерно похожая
ситуа
и вы понимаете что вот на следующих

воротах талеры они пройдут первыми Вот
вы можете пону осознавая что заходить
под них вам очень некомфортно Вот вы
можете попробовать рискнуть и сделать
таким образом то есть всегда если у

противника лимит по кораблям не стоит
забывать о том
что если у них только один корабль вас
убивает то это значит что противника
можно пытаться как-то разделить

вот как-то так поэтому Старайтесь меньше
паниковать сохранять какую-то не знаю
трезвость ума И даже если всё плохо У
нас сегодня было две ситуации где всё
было плохо Вот эта ситуация и когда мы

убивали ПТО у Ганга с двум скими
тарамира до последнего сохранять
какую-то трезвость и пытайтесь его на
этих ошибках каким-то образом
подловить новые обрывки жесть Я думал

что этот контент уже закончился а там
новые обрывки
Кошмар СОБРа хочет варми на меня навар
Пать интересно Это
какой-то я бы сказал Next level

Play Ну давайте за этим понаблюдаем там
ещё на три видоса Ну в общем они эту
тему будут тянуть до фнф то есть до фнф
мы ничего не узнаем и реально полгода в
игре ни единого патча Поэтому если они

на фан расскажут какую-нибудь лабуду то
идём играть в
Альбион Я не шучу элитка
Альбион Star сизен Вот они нас ждут
поэтому я надеюсь что нас нас

действительно ждёт что-то настолько
масштабное что по этой причине у нас не
было ни единого патча ни единого ивента
с Нового года ну новогодний ивент он мы
его не считаем

вот Не ну опыт - это наживное у тебя
тоже будет много опыта Если ты будешь
Анка у любого игрока я думаю будет много
опыта если он будет Анка просто ещё
важно понимать Такие интересные вещи Как

Вам абсолютно не требуется какой-то
супер корабль для того чтобы опыт
получать самый классный опыт - это дей
опыт
Т1 крейсера эсминцы и просто

анализировать Как работает механика
разных кораблей чем они там струю
насколько это больно и так
далее вот Понятное дело что я ну
ситуацию от опыта отыгрываю Ну а как ещё

как ещё её отыгрывать
У меня только один
вопрос Нужен ли в экке
стап я я не понял только одного вот
насколько в эке

нужен с одной Роны
я сделал довольно-таки кривой мув я бы
сказал очень кривой и ста мне
помог
но с другой стороны вот против того же

Ведьмака ДПС не хватало очень сильно и
будь это Ведьмак с плитой он бы меня
переторги Поэтому я не знаю
наверное
как с другой стороны если у противника

ровно один скрамблер То есть это талия
Яга талий Хавк вагабонд то стап - это
это это прям Козырь в рукаве То есть вы
видите вагу которая к вам несётся и вы
не особо парите о том что происходит то

есть вы играете вот ровно так как вам ну
как как надо вы пытаетесь её кайтить но
вы осознаётся что вы можете до
последнего рисковать Потому что если
приедет скрам ну разве что это фраг

скрам тогда вы переигранные и уничтожены
Но обычно этот отва скрам
и
всё вы жмёт кнопку вы смотрите что будет
дальше и жмёт кнопку от

варпа но птор дис скрам Яга дис скрам -
это Конечно
опасно Нет у меня в системе только
СОБРа что опыт получается от
флотов нет ПВП друг с другом Это как

знаешь наращивать свой так сказать
потенциал в постели с резиновой женщиной
вот это вот давай поду Элим друг с
другом потому что фраза Давай поду Элим
и и о это не особо совместимые вещи

чтобы у вас в этой игре случилась дуэль
это либо нужно летать в пиратских фраг
Войнах А это будут дуэли на маленьких
кораблях либо чтобы вы на каком-нибудь
экзи неви нашли дуэль

это вот как и полёты во флоте дают вам
флото вый опыт вот есть опыт соло PvP
есть флото вый опыт это немного разные
вещи как и флоты они абсолютно всегда
позволяют вам полагаться на

какого-нибудь
типа и не особо парится о том что лично
вы
делаете поэтому даёт даёт
меньше поит с хви диктора увы будет

блочить но если на нас поит с хви
диктора то это уже какая-то
задница вот
ребят нужен кому-нибудь
эк в Ури это такая система в почве

не Не ну я бы не дал ей доехать Я бы от
ворпал не Нади точно пока не хочу
летать Вот честно пока Вот хви интердикт
точно не хочу
ть Мистер шланг тебе нужен эк неви Или

ты просто плюса нулся а то я зверь Еву
отдам Ладно давай так или не нет а будет
нечестно мистер мистер шланг Мистер
шланг
Мистер шланг ответьте нам

пожалуйста очень нужен Давай свой
никнейм Мистер
шланг я новичок это ещё
круче Не ну Ребят я я спросил Вот первый
человек написал я ему отдаю всё

честно поэтому вы уж меня простите он
только один поэтому вот Лан плюнул
первый Поэтому ему достаётся
вексор Мистер шланг Давай правильно
Может быть там пробел а ты букву не ту

написал Подожди там было
шлам Так ты говорил что ты новичок А
подожди контейнер сейчас я контейнер
вытащу потому что он собака криво
работает

Извините шланг
так вот ты реально новичок всё Мистер
шланг но а далеко у
меня не ну восемь джампов ребят крог
далеко Простите вексор далеко

получился шланг не прошла гова и урвал
экзик Ой да экзик Всё правильно
правильно Да всё именно так
поначалу на секунду подумал что корабль
назвал неправильно На здоровье пока что

спасибо ты победил в
гонке в гонке между теми кто Напишет
быстрее задержка на стриме для вас всех
одинаковая Так ребят смотрите сегодня у
нас был Экспериментальный Рим нацеленный

не только на новичков
кто Просто любит на стриме вот при этом
Мне кажется В некоторой мере было
довольно весело поэтому смотрите если мы
наберём где-нибудь так под 350 лайков Я

баю вторую часть и мы берём ещё новый EX
бластер эк
Ведьмак это как минимум на следующем
стриме если следующий Стрим тоже вам
заходит то мы

добавляем и домик Вот
если если не набираем это не то чтобы
стримов не будет я просто беру другую
тему и пытаюсь её протестировать на вас
Нравится ли вам другая тема если Ну и

так далее Ну вы поняли поэтому всё в
ваших руках
Вот пока только Ну блин это нормально я
бы сказал так пока у вас в этой игре
что-то очень сильно не получается просто

знайте что вы переживаете сво лучшее
время в еке что когда ВС начинает
получаться и вы довольно-таки много
знаете в игре она может смотреться уже
не такой интересной И захватывающий как

это бывает у вас в первые дни в первые
дни даже не в первые дни в первые месяцы
Вы когда думаете что вам нужно куда-то
лететь там по почни вы такие ё-моё капец
за каждыми воротами может быть всё что

угодно это целая Приключение А когда вы
играете долго Вас уже ничего не удивляет
и вы такие ну как бы Да вот
полетели вот куда на твиче ставить лайки
А там есть ссылка на YouTube под стримом

не знаю получилось подмигнуть или
немного кринжово
выглядело курсы бы от тебя посмотреть о
а курсу Я думал курсы Ну и раз я
прочитал криво раз я прочитал криво

а у меня есть к вам вопрос
Как вы вот если есть заинтересованные
люди в этом смотрите
А чего вам не хватает вот если вы тоже
хотели бы летать в соло или пробуете

летать в соло вы при этом смотрите мои
соло роуминг А чего не хватает в этом
стриме то есть вот что бы вам могло
лучше Лучше эту тему и ситуацию
раскрывать то есть что мне ещё нужно

делать Вот мы сегодня посмотрели пачку
боёв что ещё не
хватает слш тебя тоже
забыть 15 лет опыта игры Так давайте без
шуток Давайте

серьёзно инфо цигани Что Что Что ты
сказал Нет по поводу что фити это
нормальная проблема Когда вы пробуете
ПВП вы обычно берёте чужие фиты это
абсолютная норма То есть это точно не то

с чего вам стоит начинать абсолютно
не хватает Фарма Неси на каре Какие ИМП
бустеры ты ставишь окей Я это
учту пояснение механик как трекинг
взаимодействует с

сигнатурок дке смотреть п в вкладке
денежек И тут есть вкладка
п понимание больше откачку ты ставишь
или резисты и как расстояние держать
Окей записал блин Нет давайте я Я Ну

типа это звучит так как будто бы я вам
перезвоню сейчас давайте чтобы я вам не
перезванивал Давайте с самого начала
первое что у нас было первое А первое
по-моему было Какие импы и бустеры берём

в роуминг это было первое
второе работа трекинга расстояние и
баланс между танком и чем-нибудь
ещё записал третье давайте я даже шрифт
сделаю покрупнее

Нет это слишком вот так
вот
где где А ну типа Где найти ПВП не
гарантировано но хотя бы какой-то шанс
так контроль грида контроль грида

попробуем Хорошо контроль
грида Ну да почему именно такие манёвры
это контроль грида как не
[смех]
ссать Окей хорошо я

запишу Где найти друзей чтобы отвлечься
от ев в
ев Ну
позиционка хорошо и
позиционка приоритет

цели О'кей что
ещё когда стоит драться когда нет
хорошо Как не надо делать как не надо
делать это то что я делаю на стриме
а объяснение фита который я выбрал

хорошо
Ну вот позиционка как как держать
противника на расстоянии это пункт
четыре Как раз-таки
как правильно выбрать противника для

себя я всегда выбираю плохих
противников От каких кораблей стоит
бежать наиболее
неподходящие цели
Хорошо Блин если бы я не делал Ладно

давайте маленький такой момент не совсем
Family Friendly поэтому кто меня смотрит
на телевизорах там Уважаемые жёны дети
бабушки и дедушки или мужья Вот то Ну не
Не считайте меня странным там была

Прикольная шутка сейчас я её найду
А так так так так как как не сать а
потом будет как не обосраться в ПВП вот
да Сначала ты думаешь как бы не бояться
а потом думаешь что что что с этим

делать да прикольно звучало
хорошо
а о Как ра познать Бейт Но это надо
чтобы ситуации были
подходящие короткий короткий анализ вот

этого ещё не хватает после
боя анализ под сна Вы хотите чтобы на
экране чтобы на новичковый стримах
паскал был на экране Вы этого хотите
хотите смотрите если мы эту серию

продолжаем то я её сделаю с открытым под
сном Ну то есть грамотный перегрев да
получается Вот такая вот Тема хорошо
грамотный
перегрев

Окей как бы я сделал на месте противника
но давай как бы я сделал на месте
противника у меня будут такие ответы
типа взял бы по дуэли и сыграл бы лучше
но я постараюсь адекватно отвечать да

пон настраивается от обзорной панели
поэтому Главное чтобы тебя теб полностью
устраивал то же самое в подни
использовать Что делать если за тобой
охотятся идти драться с

ними основные мав это
Н
вот я я могу каждый бой который мы
получаем просто
разбирать Как

вариант Ну
а почему одна пробка работает позволяет
отфильтровать нужные
сигналы на самом деле смотрите Я могу
вам

примерно объяснить что Я имею в
виду сейчас я вам поясню как у меня
сегодня был бой О он мне в целом
понравился и я могу на примере этого боя
заодно вы поймёте что я имею в

виду Итак мы с вами отправляемся
вот
сюда Это бой который у меня был
сегодня это момент когда у нас был
Ведьмак и Хавк и я могу по

комментировать почему всё то есть я могу
вам привести пример что я хочу и мы
разберёмся Нужно ли это нам поэтому
Давайте смотреть Итак это вот только что
корабль на котором я летал смотрите

а Итак расстановка что мы видим Мы видим
что Ведьмак движется к нам Хавк движется
к нам Мы понимаем что скорость нашего
эка примерно
2000 скорость скорость Хавка 2 с по а

скорость Ведьмака 22 Что это значит если
базовые скорости противника выше Это
значит что если они погрею они нас с
очень высоким шансом могут поймать и нам
это очень неприятно очень не очень здесь

я стою на месте 36
скорости а противник топит в меня
Ведьмак стреляет в среднем на 50 км и я
понимаю что он уже Может мне наваливать
и мне будет очень неприятно поэтому я

стартую этот бой с перегретого МВД
модули при этом у меня не погреться То
есть я первый свой перегрев
могу тратить плюс-минус абы как вот так
что я понимаю что нам необходимо как

можно быстрее набрать
скорость набираем скорость
вот по ведьмаку мы стараемся работать я
перезаряжаю более дальнобойный патрон
спам прицел на хавке но ну чтобы начать

его брать в прицел как можно быстрее вот
работаем по
ведьмаку кинем в него Дронов следим за
его
скоростью съели Бустер потому что

понимаю что будем откачивать у меня
нам по факту под танк модуля и Танка У
меня нету активка и АНС они стоят
максимально далеко друг от друга
Следовательно использовать перегрев в

идеале и на тех и на других модулях
потому что чем быстрее адаптируется
реактив тем меньше дамага вы получите А
вы хотите получить его как можно меньше
поэтому реактив крутим в греве главный

прикол Я не знаю как вы я всегда забываю
о том что я грею реактив и главное не
забывать о том что вы её грее потому что
долго греть её
что касается анр и плиты для идеального

менеджмента если по вам проходит слабый
дамаг как проанализировать какой дамаг
проходит здесь очевидно он слабый потому
что Ведьмак только начал стрелять и
любой нубас знает что на раннем этапе

Ведьмак не дамажит поэтому отка лучше
ГТО в ране полови
агрессивнее отка надо Иля есть прикол
если вы понимаете что будете
использовать её без пасты в идеале К

тому моменту как паста закончится
откачать себе почти полностью армор а
потом Греф на анр не вырубать вот Грета
МВД чтобы немного разорвать дистанцию
Копаем Ведьмака

встречно реактив вырубили Ведьмак
совершает странный манёвр всё вот сейчас
Хавк всё ещё
далеко
и вот вот в этой ситуации главное далеко

не ути Если бы у меня не было стаба я бы
Лол на большую дистанцию и сейчас куда
больше бы ведьмаку навалил потому что мы
не понимаем выходит он из боя или нет но
тем не менее немного

я е никак не
могу ё-моё Нифига себе на тубе ё-моё
YouTube Какой же ты шоколино
вижу что Хавк ко мне не устремляется я в
него тоже лицом не лечу я лечу под углом

Вот Но тем не менее Вот смотрите какой
интересный момент я увидел что стрелочка
от Хавка начала увеличиваться как и
заметил что скорость у Хавка
увеличилась тут же газую от него и у

меня тут же
не повернёт мне в идеале двигаться с ним
параллельно чтоб попадать потому что
Такова механика трекинга поэтому здесь я
пытаюсь с ним вырулит

параллельно видите Ну я выдал довольно
агрессивный угол но это не значило что я
буду ехать туда это просто такой быстрый
Клик вижу что Хавк поворачивается в меня
Стрелка меняется и понимаю что Ну скорее

всего он хочет нас поймать я и до этого
понимал что он хохочет на нас поймать но
когда корабль устремляется к вам он явно
это хочет сделать поэтому мы берём
максимально противоположный Вектор

движения это во-первых позволит нам
эффективнее убегать во-вторых эффективно
попадать вот а
лайфхаки когда вам необходимо остановить
Фрегат сетку надо нажимать не тогда

когда Вы уверены что она активируется а
сетку Просто надо спамить и всё
видите что я
делаю я спалю сетку Вот и я понимаю что
дистанция короткая поэтому антиматерия -

это наш
выбор замечаю что ложа нул с грем дизом
грев вырубил сетку
вернул вот здесь интересный
момент сетка это довольно неприятный

модуль стараюсь
объяснить если сейчас Я вырву
вперёд и Хавк вылетит из-под сетки мне
снова придётся её
спамить я его снова

цепанул двигаться Дальше Он снова из-под
сетки вылетит потому что я выеду слишком
далеко вперёд если в этой ситуации Хавк
просто развернётся и начнёт убегать То я
потеряю свой Кил поэтому как в этой

ситуации поступить я не до конца понимаю
и мне кажется я нажму
пенч давайте это
проверим или не
нажму Я помню что А я не нажму потому

что меня спугнуть Ведьмак Я до этого это
практиковал но здесь из-за привар по
Ведьмака я это не стал
делать Ведьмак приходит очень близко
Следовательно

дистан я нажимал Пет
Ран я нажимал Пет
ран Сорри он он плохо перематывает но
это очень важно потом Ну я просто помню
что нажимал а думал думал что не нажимал

это очень
важно потому что так делать ни в коем
случае нельзя и я бы хотел объяснить
почему
Ну что если вы будете делать Так вы

умрёте я нажал при активации сетки
удерживать нынешнюю
дистанцию попробую без Пета объяснить
пому Дени в ко случае нельзя я нажал
использовать нынешнюю

дистанцию при этом на данный момент Хавк
всё ещё дистанцию
сокращает поэтому что вернее вернее нет
не так не так это объясняется короче
давайте проще Когда вы так делаете

велика доля вероятности что ваш тупой
корабль постарается остановиться потому
что он тупой
при этом Хавк не планирует
останавливаться у него а проч он летит В

вас по этой причине я делаю так только
потому что у меня в фите
стап если мой корабль затупить а он
затупить сумеет оказаться не под
скрамблер то это очень сильно увеличит

мои шансы на убийство Хавка Вот Но я я я
как бы я не боюсь потому что у меня в
фите стап и я понимаю что если я жану а
шанс на то что я жану очень велик то я
просто уйду через стап поэтому эти риски

Вот видите что делает корабль он стопа
ется и смотрите он пнул он тупой он не
вы Он глупый он пнул До ми соток А у
Хавка скорость полтора в два раза больше
И Сократ

сетки через 3
км и чудом нас не такт и мы и вот вот
после этого птш плюс-минус срабатывает
Ну то вы его реализовать не получается
потому что у нас падает

Ведьмак а следовательно Мы двигаемся
дальше
а на сетке не остаётся греба
Хавк всё ещё в меня едет поэтому я
понимаю что дать ровно один цикл гретой

сетке это по просто важно будь здесь
процентов 80 то есть будь Красная
рисочка Вот тут я бы не давал но красная
рисочка вот здесь поэтому грев можно
дать пушки мы по понятным причинам уже

давно греем они долго
греются при этом визуально двигаемся от
Хавка Я понял что то есть я увидел как
Хавк отстаёт и в данном случае я поменял
разгон А плюс-минус по тому же ракурс по

которому вектору по которому я двигался
но сделал разгон в сторону объектов
чтобы чтобы в случае чего на них уйти
вот Хавка здесь мы уже будем
бросать вот я постараюсь перезарядиться

и как-то его добить но сами Понимаете
вот здесь у меня была дилемма
дилемма заключалась в том пытаться ли
добить Хавка или убивать более значимую
цель которая бьёт меня не знаю насколько

я быстро принял решение Но объективно
вот тут надо было сразу бить Ведьмака но
Давайте посмотрим что сделал Я почему
так потому что Ведьмак едет нас убивать
а Хавк передумал по кому нужно стрелять

каков выбор приоритетов выбор
приоритетов тот корабль который пытается
сломать нам лицо
Итак
разд Ну я довольно оперативно собственно

во-первых и
вытопить не
получается вот реактив хочу в греве
покрутить АСР
откачивают оптимал оптимал перезаряжаюсь

на ураниум
вот с ураниум буду
дотягивают пасты сделать себе полный
армор вот а
момент у меня создало у меня появилось

впечатление что Вернее я это знаю
ведьмаку держать дистанцию в этом случае
намного комфортнее
мне то есть я понимаю что либо я из боя
сейчас выхожу либо я пытаюсь противника

победить и мне хочется противника
победить поэтому я понимаю что дистанция
для меня
неудобна Мне надо Ведьмака не подпустить
ближе де ни в коем случае и удержать его

на д и я понимаю что мне нужна
антиматерия и делать именно это мав пото
боль буду болтаться На дистанции более
выигрышная ситуация будет у Ведьмака
поэтому что я делаю разворачиваться

неудобно Я перезаряжаю антиматерию
подрубай ансор перезаряжаю Ну то есть
Анти матор А и и выключаю МВД Вот и
смотрите я выключил МВД подпускаю
Ведьмака и возвращаю МВД просто обратно

то есть не меняю ни Вектор Ничего просто
выключил включил и спам по нему сетку
без грема потому что она может сгореть и
греем
пушки греем на

максимум сетка
я не на каждом стриме но на некоторых
стримах могу такое мутить вопрос
насколько насколько многим зрителям
такая тема актуальна потому что на неё

уходит много времени и делать так на
каждом стриме не получится но подобные
разборы на интересные б можем
делать что нужно было сделать противнику
потому что был такой вопрос что надо

было сделать противнику
ведьмаку Да надо было ведьмаку
агрессивнее играть Вот и всё то есть всё
что требовалось от Ведьмака очень
агрессивная отыгровка и всё просто он

должен был играть намного агрессивнее со
мной для него это была бы
победка я не чекаю
из лока Толком я чекаю людей из лока
невероятно

редко Вот и делаю это просто При помощи
зала и всё просто Ctrl C Ctrl V
посмотрел вот мне обычно нужна очень
конкретная информация на которую уходит
очень мало времени на е

сбор вечерочка посмотрел вчера видосик
новы СБО за порой в кон
огромнейшее спасибо Вот тебе е сердечко
блин дядь огромнейшее Спасибо за
поддержку вот там там правда пока до

тестов ПП не дошло Вот Но я себе
комплектом ещё и хрис купил поэтому
где-нибудь через пару неделе Ну через
скорее через полторы недельки Я вернусь
к реду и надеюсь уже получится

что-нибудь поснимать Вот именно с карура
и именно с рисом но в получилось прям
огнище и после этого е и пачка людей в
попробовала поэтому получилось прямо
обалденно Вот огромнейшее тебе спасибо

огромен нейша и рад видеть большущее
Спасибо вот
а и да ещё одна новость которая касается
Нуба СН дров Нуба Сандро вот
а го файтится нет а-а В

общем тут есть ещё один проект в который
я хочу влететь и посмотреть что из этого
получится у меня сейчас будет страшное
слово Сейчас будет страшное слово мне
придётся его

произнести поэтому можете меня
потроллить я Я отнесу к этому с
максимальным пониманием поэтому можете
потроллить меня у меня тут дружа
хочет запилить вернее запилил так

сказать чистую и искреннюю ка демку како
демку вот в которую принципиально
принимаются люди которые делают Ну не
принципиально Ну не совсем там один из
критериев это то что вам не надо в неё

вступать мейми и куда-то ехать всё что
от вас требуется Если Вы этого хотите
это сделать
альфара вот которому дадут прокачку Вот
и приходить на лекции и на всякие Нубо

роуминг Вот то есть по факту вы просто
делаете перса
джойтек с этой
историей Короче я хочу сделать паблик
марский марский паблик Я хочу его как-то

под эту кака демку поэтому паблик
который будет на днях он скорее всего
будет в формате
что мы сделаем чаров
а раскачаем этих чаров по Скил планам То

есть попробуем из них сделать что-нибудь
и на этом что-нибудь полетим в ПВП вот в
том плане что сделаем флот с логиста с
мелочью с дагера и попробуем что-то из
себя изобразить вот возможно возможно Я

это буду делать не на
стриме Почему так потому что на стриме я
стараюсь общаться с аудиторией с вами а
без стрима я смогу пообщаться
непосредственно с

участниками и что-нибудь
порасскажу
делать как это делать и про прочие
подобные моменты Вот вот такая вот
задумка поэтому это назовём это

коллаборацией
поэтому следите за анонсами и скорее
всего такой роуминг будет не один
вот но академки всё ещё максимально
осуждаю прикольный разбор на здоровье

Вот поэтому я скорее всего информацию
опубликую в Telegram канале Вот мы пока
Ну надо подготовить планы чтобы вы себе
Ну всё что от вас потребуется закинуть
на новый аккаунт лемов 100 чтобы у вас

были иски на кораблик и на скилы Вот и
исходя из плана выбрав роль просто
распределить нового Чара и поставить ему
прокачку чтобы потихонечку он ещё и
прокачиваться вот и посмотрим что

получится на саму Академ А давайте для
начала я вам вброс сделаю пост в Ну
чтобы Давайте чтобы это дошло до
чтобы чтобы некий анонс будет уже в
разрезе коллаборации а то будет

выглядеть так что я вам сейчас дал
Академ вы там в неё запихали Альтов а я
потом такой пока парни потом как-нибудь
роуминг сделаю вот поэтому попробуем всё
сделать грамотно и на деле Да без вот

этих вот загадывай хорошо Поэтому ждите
просто анонса я выберу свободный вечерок
и с вами полетаем Вот мне кажется так
будет
максимально адекватно

вот не претендую чтобы все приходили но
будет желание всех
жду Вот Макс Ещё раз огромнейшая спасибо
за поддержку ещё раз огромнейшая
практис на практи сах в десятке полетим

Да всё именно так всё именно
так так я пойду под логин другой аккаунт
под розыгрыш
на этом разыгрывать
нечего нет флоты больше 2п мы просто

физически набрать не сможем А да
голосовая обязательно всё Как у взрослых
суровых ППШ ков Нет мы постараемся флот
собрать минимум из крузаков вот мелочь
Она очень ваншот поэтому мы постараемся

сделать так чтобы у нас был флот
крузаков чтобы можно было пожить на поле
боя дать бродкаст вас постарались потка
и так далее То есть корабли на один
выстрел брать не будем Ну кроме позиций

под названием фрегаты потому что во
флоте так или иначе Есть немного
фрегатов
всегда нет сегодня уже
всё на каракала в почве на каракала в

поч это вам к другому
стримеру у нас скорее будут
суровые ть на теплотрасса и стрелять со
рты
У меня есть

предложение Я разыграю одну
позицию Я могу это подарить а я не могу
это подарить Блин хотел разыграть А ну
ладно так тогда тогда думаем другое
Думал эту штуку подарить можно о можно

Мастер бустеры кстати поразить три штуки
во не самый плохой
план Вот так вот
раро Привет Да рефералку можете свою
использовать моя Всегда есть под стримом

Если
хотите Почему не хочешь флот потому что
филамента будем летать а филамент
максимальный на 25 игроков поэтому
дружище такое вот ограничение Ну и как

по мне флоты до 2п это самые оптимальные
средние флоты где жизнь каждого
участника важна важно то как каждый
участник нажимает на
кнопки мня мамбы без дела лежат ты

думаешь только одна только одна Мамба
поэтому сегодня мастер
бустеры так так тарак тарак так так о
Макс если ты
вернулся

топу Напиши мне в леме как будет время и
как будет желание когда мутим паблик на
капиталах вот Раз Раз ты
вернулся Так что если у тебя появится
ещё и желание

залогиниться Вот и будет свободное время
то обрисуйка
Вот потому что было
весело
ДАИ 25 такая

вот думаю что мы не наберём ну 25
максимум наберём поэтому мне такое даже
комфортно Так ладно ладно сейчас надо
разыгрываться я тут что-то это опять
принято Всё спасибо тебе ещё раз

большущее дядь
Спаси розыгрыш розыгрыш
розыгрыш Так что получается 350 лайков Я
думаю будет Следовательно я планирую
продолжение

с новыми пунктами в которых буду ВС
подробнее
рассказывать но Мистер шланг Там две
зарубки Слышишь Там две
зарубки Стрим пока срежем Ну пока планов

много там
же сервак новый в альбионе тридцатого
числа патч поэтому первую игру которая
не и которая появится на стриме это па в
Элит Элит ничего другого крутить не

буду всё-таки о Сусанин
Здорово Так найтбот с никами
вот ну всё
А три мастер бустера первый у
нас мзик нот

ши далее
аспирин и далее Владимир
такс Прошу прощения надо найти
ники музыки на фоне нет Я это слышу но я
надеюсь что мы конец стрима до сидим в

тишине и никого это не напрягает меня
просто немного напрягает Когда в ушах
тишина как-то себя странно чувствовать
начинаю сразу А знаете как начинаю себя
чувствовать как будто бы сам с собой

разговариваю Когда ыка играт такого
ощущения нет А когда не играет как будто
сидишь и чисто болтаешь сам собой это
немного
жесть вот да вспомнил сегодня как

раз-таки и рассказывал Почему музыку на
стриме
катаю потому что без этого так э Music
not ше Я не вижу ник Я вижу твои посты
вижу твои плюсики и не вижу ник каков

шанс
что ты напишешь никнейм или буду
ролить Ну давайте я пока его подожду и
другие ники поищу но есть некоторое
предположение что придётся один раз

реро можешь подсказать какието стоящие
ПВП корп Ну вопрос под какое ПВП под
небольшое ПВП рате гиен могу
посоветовать это вормхол Ребята а крапс
пишется как четыре крапс это название

Альянса В некоторой мере Кстов но они
чуть больше про
крабство насчёт распе не знаю насколько
они активны но это так это чисто на ВС
скидку знаешь вопрос пятисекундный ты

спросил я
ответил так юзика так и не нашли да Судя
по всему походу придётся ролить
так как тебе новые жители прови ка Да
абсолютно нейтрально

рол маньяк Twitch чат у нас победил
маньяк
ужас могу на самом деле в какой-то мере
наверное
порадоваться в том плане что когда ты

делаешь такие серьёзные шаги которые
могут тебя привести к разным
последствиям Это так или иначе попытка
что-то изменить а попытка что-то из
изменить - это ну это работа над собой

это желание прийти к чему-то
лучшему вот так что нормально Удачи
ребятам Ну если я понял ваш такой хитро
витиеватый
вопрос есть куда зарейдить

Что за Стрим странный который называется
купите Ребят я нашёл какой-то Стрим я не
знаю что там происходит но я туда зарей
а вам придётся разбираться что там
происходит поэтому рейд на новых

стримеров Судя по всему не реально
тишина в наушниках прям давит я прям
знаете точно её там нету точно её там
нету Всё спасибо что заглянули на
сегодняшнюю трансляция надеюсь вам

было интересно что у нас тут ещё что за
жёсткие
никнеймы у тебя раньше были розыгрыши
по 100 лексо пот победителя минимум
АВ ВМ

при Стараюсь больше инвестировать в
контент вот как показывает практика
розыгрыши
они именно масштабные розыгрыши Они
генерируют они увеличивают онлайн на

стриме но они увеличивают его
искусственно То есть это люди которые
логинет кучу окон и прочее Ну не прям
кучу а там другие окна итд и тп и это
создат

людей которые заходят на Стрим только
для того чтобы принять участие в
розыгрыше так или иначе увеличение
онлайна это прикольно но с этими людьми
ты каши не сваришь то есть куда важнее

аудитория которая тебе приходит
посмотреть потому что им интересно вот
поэтому я прикинул что намного круче
будет
инвестировать лишние иски в контент и

показывать всякое
разное так или ина при совсем не убирать
и разыгрывать Просто какие-то приятные
маленькие штучки вот поэтому последнее
время я разыгрываю Хотя опять же ты

говорит разыгрывал по 200
плексор разыгрывал 1500
плексор но так и да иногда розыгрыши -
это какие-нибудь Мастер бустеры и прочие
подобные истории вот а так воскресенье

полтора ху разыгрывали
Кан Ну да типа хочется баловать реальную
аудиторию поэтому я сейчас стал много
исок инвестировать Ну у нас видосы с
капиталами выходит например ну и так

далее вот через нет через эту штуку не
хочу разыгрывать Всё я на вопрос отве
заж всем Мирного неба над головой до
очень скорых встреч услышим и пока-пока
ребята watching guys and Байба Вот

надеюсь вам сегодня было интересно с
одной скан пробкой что это даёт
позволяет тебе чётко отфильтровать
сигналы которые тебе требуются Если ты
не хочешь скани сигналы третьего уровня

А тебя интересуют сигналы первого и
второго уровня или только первого или
наоборот только третьего одна пробка
позволяет тебе сразу разобраться Есть ли
интересующие тебя сигналы или нет

вот всё всем отличного вечера рейд
подрубил До скорых встреч пока


==========================================================
Generated by youtranscripts.com - Free YouTube Transcript Tool
