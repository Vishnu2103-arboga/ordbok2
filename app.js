/* Ordbok v6 – the app. Data lives in your Google Sheet; this file runs on the phone. */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var ICON={
  spk:'<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',
  spk2:'<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
  slow:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  ok:'<svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>',
  warn:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg>',
  link:'<svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  cloud:'<svg viewBox="0 0 24 24"><path d="M18 10h-1.3A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>',
  back:'<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
  close:'<svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  star:'<svg viewBox="0 0 24 24"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg>',
  edit:'<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  gear:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
  flame:'<svg viewBox="0 0 24 24"><path d="M12 2c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/></svg>',
  bulb:'<svg viewBox="0 0 24 24"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>',
  cards:'<svg viewBox="0 0 24 24"><rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 2h12a2 2 0 0 1 2 2v12"/></svg>',
  gap:'<svg viewBox="0 0 24 24"><path d="M3 17h18"/><path d="M3 9h5M16 9h5"/><rect x="10" y="6" width="4" height="6" rx="1"/></svg>',
  forms:'<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h6"/><circle cx="18" cy="16" r="3"/></svg>',
  weak:'<svg viewBox="0 0 24 24"><path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg>',
  pen:'<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>'
};
[].forEach.call(document.querySelectorAll('.setb'),function(b){ b.innerHTML=ICON.gear; });
[].forEach.call(document.querySelectorAll('.back'),function(b){ b.innerHTML=b.getAttribute('aria-label')==='Close'?ICON.close:ICON.back; });
$('starBtn').innerHTML=ICON.star; $('editBtn').innerHTML=ICON.edit; $('formSpk').innerHTML=ICON.spk2;

/* ---------- storage: IndexedDB (much larger than localStorage) ---------- */
var idb=null;
function openDB(){ return new Promise(function(res){ if(!window.indexedDB) return res(null);
  try{ var r=indexedDB.open('ordbok',1); r.onupgradeneeded=function(){ r.result.createObjectStore('kv'); };
  r.onsuccess=function(){ idb=r.result; res(idb); }; r.onerror=function(){ res(null); }; }catch(e){ res(null); } }); }
function kvGet(k){ return new Promise(function(res){ if(!idb){ try{ return res(JSON.parse(localStorage.getItem('kv-'+k))); }catch(e){ return res(null);} }
  var r=idb.transaction('kv').objectStore('kv').get(k); r.onsuccess=function(){ res(r.result); }; r.onerror=function(){ res(null); }; }); }
function kvSet(k,v){ if(!idb){ try{ localStorage.setItem('kv-'+k,JSON.stringify(v)); }catch(e){} return; }
  idb.transaction('kv','readwrite').objectStore('kv').put(JSON.parse(JSON.stringify(v)),k); }

/* ---------- server ---------- */
var cfg=JSON.parse(localStorage.getItem('ordbok-cfg')||'{}'), server={version:6,needsUpgrade:false};
function Offline(){ var e=new Error('No internet'); e.offline=true; return e; }
function rawCall(action,args){
  if(!cfg.url) return Promise.reject(new Error('Not connected to your sheet yet'));
  return fetch(cfg.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({key:cfg.key,action:action,args:args||[]})})
    .then(function(r){ return r.text(); },function(){ if(!navigator.onLine) throw Offline();
      throw new Error('Could not reach your Google script. In Apps Script, check the deployment has "Who has access: Anyone".'); })
    .then(function(t){ var r; try{ r=JSON.parse(t); }catch(e){ throw new Error('Google sent back a page instead of data. Check the link ends in /exec and access is "Anyone".'); }
      if(!r.ok) throw new Error(r.error==='Wrong key'?'Wrong secret key. It must match SECRET in Code.gs exactly.':r.error); return r.result; });
}

/* ---------- helpers ---------- */
var coll=new Intl.Collator('sv',{sensitivity:'base'});
function key(s){ return String(s||'').toLowerCase().replace(/[.,!?;:"'()\-–—…]/g,' ').replace(/\s+/g,' ').trim(); }
function fold(s){ return String(s||'').toLowerCase().replace(/[åä]/g,'a').replace(/ö/g,'o').replace(/[éè]/g,'e').replace(/ü/g,'u'); }
function toks(s){ return String(s||'').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function hi(text,q){ text=String(text||''); var i=q?fold(text).indexOf(fold(q)):-1; if(i<0) return esc(text);
  return esc(text.slice(0,i))+'<mark>'+esc(text.slice(i,i+q.length))+'</mark>'+esc(text.slice(i+q.length)); }
function hiWords(text,words){ var set={}; words.forEach(function(w){set[w]=1;});
  return String(text).split(/([^\p{L}\p{N}]+)/u).map(function(p){ return set[p.toLowerCase()]?'<mark>'+esc(p)+'</mark>':esc(p); }).join(''); }
function sortKey(s){ return String(s).replace(/^[^\p{L}]+/u,''); }
function cap(s){ s=String(s||''); return s.charAt(0).toUpperCase()+s.slice(1); }
function plural(n,w,p){ return n+' '+(n===1?w:(p||w+'s')); }
function toast(m,ms){ var t=$('toast'); t.textContent=m; t.style.display='block'; clearTimeout(toast.t); toast.t=setTimeout(function(){t.style.display='none';},ms||2400); }
function lev(a,b){ if(Math.abs(a.length-b.length)>2) return 9; var p=[],i,j; for(j=0;j<=b.length;j++)p[j]=j;
  for(i=1;i<=a.length;i++){ var prev=p[0]; p[0]=i; for(j=1;j<=b.length;j++){ var t=p[j]; p[j]=Math.min(p[j]+1,p[j-1]+1,prev+(a[i-1]===b[j-1]?0:1)); prev=t; } } return p[b.length]; }
function similar(k,x){ var xk=key(x.sv); if(!k||xk===k||k.length<3) return false; return lev(k,xk)<=(k.length>5?2:1); }
function today(off){ var d=new Date(); d.setDate(d.getDate()+(off||0)); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function grow(t){ t.style.height='auto'; t.style.height=t.scrollHeight+'px'; }
function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
function formsHtml(f){ return esc(f).replace(/^(en|ett)\b/,'<b class="g-$1">$1</b>'); }
var TYPE_NAME={word:'Word',phrase:'Phrase',sentence:'Sentence'}, TYPE_PL={word:'words',phrase:'phrases',sentence:'sentences'};
var POS=[['noun','Noun'],['verb','Verb'],['adjective','Adjective'],['adverb','Adverb'],['other','Other']];
var TOPICS_DEFAULT=['Greetings and small talk','People and family','Food and drink','Home and daily life','Time and numbers','Travel and directions','Shopping and money','Work and study','Health and body','Feelings and opinions'];

/* Version 5 data (Expressions, tags, also-means, sections) shown the version 6 way */
function mapTopic(t){ var l=String(t).toLowerCase().trim(); if(!l) return '';
  var R=[[/^(dc|daily|greet|small ?talk|conversation)/,0],[/famil|people|person/,1],[/food|drink|eat|restaurant/,2],[/home|house|daily life/,3],[/time|number|date|clock/,4],
    [/travel|direction|transport/,5],[/shop|money|price/,6],[/work|job|univ|school|study/,7],[/health|body|doctor/,8],[/feel|opinion|emotion/,9]];
  for(var i=0;i<R.length;i++) if(R[i][0].test(l)) return TOPICS_DEFAULT[R[i][1]]; return cap(l); }
function joinMeaning(en,alt){ if(!alt) return en||''; if(!en) return alt; var have=en.toLowerCase().split(/\s*[,;]\s*/);
  var ex=alt.split(/\s*[,;]\s*/).filter(function(a){ return a&&have.indexOf(a.toLowerCase())<0; }); return ex.length?en+', '+ex.join(', '):en; }
function normEntry(e,secs){
  if(e.type==='expression') e.type='phrase';
  if(e.tags!==undefined&&!e.topics){ var seen={}; e.topics=String(e.tags||'').split(/[,;]/).map(mapTopic).filter(function(t){ if(!t||seen[t]) return false; seen[t]=1; return true; }).join(', '); }
  if(e.alt){ e.en=joinMeaning(e.en,e.alt); }
  if(e.section&&secs){ var s=secs[e.section]; if(s){ var src=/^du?o?lingo$/i.test(e.source||'')?'Duolingo':(e.source||''); e.source=src?(src.indexOf(s)>=0?src:src+': '+s):s; } }
  delete e.tags; delete e.alt; delete e.section;
  e.pos=e.pos||''; e.forms=e.forms||''; e.topics=e.topics||''; e.note=e.note||''; e.source=e.source||''; e.en=e.en||'';
  if(!e.pos&&e.type==='word'&&/^(en|ett)\s/i.test(e.forms)) e.pos='noun';
  return e;
}

/* Same meaning: "good", "a good", "to be good" all count as the same English meaning */
function meaningKeys(en){ var out={};
  String(en||'').toLowerCase().split(/[,;\/]|\bor\b/).forEach(function(m){
    m=m.replace(/\(.*?\)/g,'').replace(/[.!?"']/g,'').replace(/^\s*(to|a|an|the)\s+/,'').replace(/\s+/g,' ').trim();
    if(m.length>1) out[m]=1; });
  return Object.keys(out); }
function sameMeaning(e,enText){
  var mk=meaningKeys(enText==null?e.en:enText); if(!mk.length) return [];
  var set={}; mk.forEach(function(m){set[m]=1;});
  return entries.filter(function(x){ return x.type===(e.type||'word')&&!(e.id&&x.id===e.id&&x.type===e.type)&&key(x.sv)!==key(e.sv)&&
    meaningKeys(x.en).some(function(m){return set[m];}); });
}

/* ---------- speech (phone's built-in voice, nothing stored) ---------- */
var svVoice=null, voicesSeen=false;
function pickVoice(){ if(!('speechSynthesis' in window)) return; var vs=speechSynthesis.getVoices(); if(vs.length) voicesSeen=true;
  svVoice=vs.filter(function(v){return /^sv/i.test(v.lang);}).sort(function(a,b){ return (b.localService?1:0)-(a.localService?1:0); })[0]||null; }
if('speechSynthesis' in window){ pickVoice(); speechSynthesis.onvoiceschanged=pickVoice; }
function speak(text,slow){
  if(!('speechSynthesis' in window)){ toast('This browser cannot speak'); return; }
  speechSynthesis.cancel();
  var u=new SpeechSynthesisUtterance(text); u.lang='sv-SE'; if(svVoice) u.voice=svVoice; u.rate=slow?0.6:0.92;
  if(voicesSeen&&!svVoice) toast('No Swedish voice found. Phone Settings > Text-to-speech > install Svenska.',4000);
  speechSynthesis.speak(u);
}

/* ---------- state ---------- */
var entries=[], topicList=TOPICS_DEFAULT.slice(), queue=[], rv={}, rvMeta={}, extra={};
var pane='today', dFilter='all', topicF='', current=null, editing=null, type='word', picked=[], pos='', gender='', target=null, syncing=false;
function persist(){ kvSet('data',{v:6,entries:entries,topics:topicList,server:server}); }
function persistQueue(){ kvSet('queue',queue); renderSyncBits(); }
function find(id,t){ for(var i=0;i<entries.length;i++) if(entries[i].id===id&&entries[i].type===t) return entries[i]; return null; }
function topicsOf(e){ return String(e.topics||'').split(/\s*[,;]\s*/).filter(Boolean); }
function counts(){ var m={}; entries.forEach(function(e){ var k=key(e.sv); m[k]=(m[k]||0)+1; }); return m; }
function wordKeys(){ var m={}; entries.forEach(function(e){ if(e.type==='word') m[key(e.sv)]=e; }); return m; }

function applyPending(list){
  queue.forEach(function(op){ var e=op.args[0];
    if(op.action==='addEntry') list.push(e);
    else if(op.action==='updateEntry') list=list.map(function(x){ return x.id===e.id&&x.type===(op.args[1]||e.type)?e:x; });
    else if(op.action==='deleteEntry') list=list.filter(function(x){ return !(x.id===op.args[0]&&x.type===op.args[1]); });
  }); return list;
}
function setData(d){
  var secs=null; if(d.sections){ secs={}; d.sections.forEach(function(s){ secs[s.id]=s.name; }); }
  server={version:d.version||5,needsUpgrade:!!d.needsUpgrade};
  entries=applyPending((d.entries||[]).map(function(e){ return normEntry(e,secs); }));
  topicList=d.topics&&d.topics.length?d.topics:TOPICS_DEFAULT.slice();
  if(d.state) mergeState(d.state); persist(); refreshAll(); scanTypos(); if(top()==='detail') renderDetail();
}
function refresh(){ if(!cfg.url) return Promise.resolve(); return sync().then(function(){ if(queue.length&&server.version>=6) return; return rawCall('getData').then(setData); }).then(function(){ if(stateDirty) return saveStateNow(); }); }

/* ---------- offline queue: changes wait on the phone until there is internet ---------- */
function enqueue(op){ queue.push(op); persistQueue(); sync(); }
function sync(){
  if(syncing||!cfg.url||!queue.length||server.version<6) return Promise.resolve();
  syncing=true; renderSyncBits();
  function step(){
    if(!queue.length) return Promise.resolve();
    var op=queue[0];
    return rawCall(op.action,op.args).then(function(res){
      if(op.action==='addEntry'||op.action==='updateEntry'){
        var oldId=op.args[0].id, t=res.type;
        if(res.id&&res.id!==oldId){
          entries.forEach(function(x){ if(x.id===oldId&&x.type===t) x.id=res.id; });
          queue.slice(1).forEach(function(o){ if(o.action==='deleteEntry'){ if(o.args[0]===oldId&&o.args[1]===t) o.args[0]=res.id; }
            else if(o.args[0].id===oldId&&o.args[0].type===t) o.args[0].id=res.id; });
          if(current&&current.id===oldId&&current.type===t) current.id=res.id;
        }
      }
      queue.shift(); persistQueue(); persist(); return step();
    },function(err){
      if(err.offline) throw err;
      queue.shift(); persistQueue(); toast('Could not save “'+(op.args[0].sv||'')+'”: '+err.message,4000); return step();
    });
  }
  return step().catch(function(){}).then(function(){ syncing=false; renderSyncBits(); });
}
function renderSyncBits(){ if(pane==='today'&&top()==='main') renderToday(); }
window.addEventListener('online',function(){ refresh().catch(function(){}); });

function addLocal(e){ e.added=e.added||today(); e.id='tmp-'+Date.now()+'-'+Math.random().toString(36).slice(2,6); entries.push(e); persist(); enqueue({action:'addEntry',args:[e]}); return e; }
function updateLocal(e,old){
  e.id=old.id; e.added=old.added||'';
  entries=entries.map(function(x){ return x.id===old.id&&x.type===old.type?e:x; }); persist();
  var oldK=rvKey(old), newK=rvKey(e); if(oldK!==newK){ if(rv[oldK]&&!rv[newK]){ rv[newK]=rv[oldK]; rv[newK].t=Date.now(); } if(starOn(old)&&!starOn(e)) setStar(e,true); kvSet('review',rv); saveStateSoon(); }
  var pendingAdd=queue.filter(function(o){ return o.action==='addEntry'&&o.args[0].id===old.id&&o.args[0].type===old.type; })[0];
  if(pendingAdd&&!syncing){ pendingAdd.args[0]=e; persistQueue(); sync(); }
  else enqueue({action:'updateEntry',args:[e,old.type]});
  return e;
}
function deleteLocal(old){
  entries=entries.filter(function(x){ return !(x.id===old.id&&x.type===old.type); }); persist();
  var pendingAdd=queue.filter(function(o){ return o.action==='addEntry'&&o.args[0].id===old.id&&o.args[0].type===old.type; })[0];
  if(pendingAdd&&!syncing){ queue=queue.filter(function(o){ var a=o.args[0]; return !(a===old.id||(a&&a.id===old.id)); }); persistQueue(); }
  else enqueue({action:'deleteEntry',args:[old.id,old.type]});
}

/* ---------- navigation (phone back works everywhere) ---------- */
var stack=['main'], VIEWS=['main','detail','form','settings','session','quiz'];
/* Android's back gesture is handled with CloseWatcher where Chrome supports it: every screen you open
   registers one, and the gesture closes the top screen instead of leaving the app. Older browsers fall
   back to browser history. Nothing here adds history entries without a tap, which Chrome would skip. */
var USE_CW=typeof window.CloseWatcher==='function', watchers=[];
function top(){ return stack[stack.length-1]; }
function show(v){ VIEWS.forEach(function(n){ $(n).classList.toggle('on',n===v); }); }
function afterPop(){ var v=top(); show(v); if(v==='main'){ current=null; target=null; refreshAll(); } if(v==='detail') renderDetail(); }
function popView(){ if(stack.length>1) stack.pop(); afterPop(); }
function go(v){
  stack.push(v); show(v);
  if(USE_CW){ try{ var w=new CloseWatcher(); w.onclose=function(){ var i=watchers.indexOf(w); if(i>=0) watchers.splice(i,1); popView(); }; watchers.push(w); return; }catch(e){ USE_CW=false; } }
  history.pushState({d:stack.length},'');
}
function back(){
  if(stack.length<=1) return;
  if(USE_CW&&watchers.length){ watchers[watchers.length-1].close(); return; }
  history.back();
}
function backN(n){ if(USE_CW){ for(var i=0;i<n;i++) back(); } else history.go(-n); }
window.addEventListener('popstate',function(){
  if($('qa').classList.contains('open')) closeQA(true);
  if(USE_CW) return;
  popView();
});
[].forEach.call(document.querySelectorAll('.back'),function(b){ b.addEventListener('click',back); });

/* ---------- panes ---------- */
function setPane(p){ pane=p; [].forEach.call($('nav').querySelectorAll('[data-p]'),function(b){ b.classList.toggle('on',b.dataset.p===p); });
  ['today','dict','practice','progress'].forEach(function(n){ $('p-'+n).classList.toggle('on',n===p); }); renderPane(); }
function renderPane(){ if(pane==='today') renderToday(); else if(pane==='dict') renderList(); else if(pane==='practice') renderPractice(); else renderProgress(); }
function refreshAll(){ renderPane(); renderBadges(); }
$('nav').addEventListener('click',function(ev){ var b=ev.target.closest('[data-p]'); if(!b) return; setPane(b.dataset.p); var s=$('p-'+b.dataset.p).querySelector('.scroll'); if(s) s.scrollTop=0; });
$('addBtn').addEventListener('click',function(){ openForm(null,pane==='dict'?$('q').value.trim():''); });
[].forEach.call(document.querySelectorAll('.setb'),function(b){ b.addEventListener('click',openSettings); });

/* ---------- mastery, stars, weak words ---------- */
var INTERVAL=[0,1,3,7,14,30,60], NEW_PER_DAY=10, SESSION_MAX=30;
function rvKey(e){ return e.type+':'+key(e.sv); }
function level(e){ var s=rv[rvKey(e)]; if(!s) return 0; return s.box>=5?3:s.box>=3?2:1; }
var LEVEL_NAME=['New','Learning','Known','Mastered'];
function isWeak(e){ var s=rv[rvKey(e)]; return !!(s&&(s.miss||0)>=3&&s.box<5); }
function starOn(e){ var s=(extra.stars||{})[rvKey(e)]; return !!(s&&s.on); }
function setStar(e,on){ extra.stars=extra.stars||{}; extra.stars[rvKey(e)]={on:on,t:Date.now()}; kvSet('extra',extra); saveStateSoon(); }
function goal(){ return (extra.goal&&extra.goal.n)||5; }
function dots(e){ var l=level(e); return '<span class="dots">'+[1,2,3].map(function(i){ return '<i'+(l>=i?' class="on"':'')+'></i>'; }).join('')+'</span>'; }

/* ---------- Today ---------- */
function greeting(){ var h=new Date().getHours(); return h<10?'God morgon':h<18?'God dag':'God kväll'; }
function renderToday(){
  $('tDate').textContent=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
  $('tHello').textContent=greeting();
  var a=addedStats(), g=goal(), pct=Math.min(1,a.today/g), C=2*Math.PI*36, c=rvCounts(), n=c.due+c.newToday, h='';
  if(!cfg.url&&!entries.length){ $('todayBody').innerHTML='<div class="empty"><div class="big">Welcome to Ordbok</div>Connect your Google Sheet to get started.<br><button class="btn" id="goSet">Connect</button></div>'; $('goSet').onclick=openSettings; return; }
  if(server.version<6&&cfg.url) h+='<div class="alert">'+ICON.warn+'<span><b>Update the script in your sheet.</b> This app needs the new Code.gs before it can save changes.</span></div>';
  else if(server.needsUpgrade) h+='<div class="alert info">'+ICON.bulb+'<span><b>Upgrade your sheet</b> to the new layout (Phrases, topics). A backup copy is made first.</span><button id="upNow">Upgrade</button></div>';
  if(queue.length) h+='<div class="alert info">'+ICON.cloud+'<span>'+plural(queue.length,'change')+' waiting to be saved to your sheet</span></div>';
  h+='<div class="card goal" style="margin-top:6px"><svg class="ring" viewBox="0 0 84 84"><circle cx="42" cy="42" r="36" class="trk"/>'+(a.today?'<circle cx="42" cy="42" r="36" class="val" stroke-dasharray="'+(C*pct).toFixed(1)+' '+C.toFixed(1)+'"/>':'')+'</svg>'+
    '<div><div class="gn">'+a.today+' <small>of '+g+'</small></div><div class="gl">'+(a.today>=g?'Goal reached. Bra jobbat!':'new entries today')+'</div>'+
    (a.streak?'<div class="streak">'+ICON.flame+' '+a.streak+'-day streak</div>':'')+'</div><button class="goalbtn" id="goalBtn">Goal</button></div>';
  h+='<div class="hero"><div class="hl">'+(n?'Ready to review':'Review')+'</div><div class="hn">'+(n?plural(n,'card'):'All done')+'</div><div class="hs">'+
    (n?'About '+Math.max(1,Math.round(n*0.3))+' min'+(c.weak?' · '+plural(c.weak,'weak word')+' included':''):'Come back tomorrow, or practise something else.')+'</div>'+
    '<button class="hb" id="tReview">'+(n?'Start review':'Open practice')+'</button></div>';
  var nd=needDetails();
  if(nd.length) h+='<div class="sec">Add details <span>'+plural(nd.length,'word')+' without forms</span></div><div class="card">'+nd.slice(0,3).map(function(e){ return row(e,'',null,false,null,'edit'); }).join('')+'</div>';
  var w=wordOfDay(); if(w) h+='<div class="sec">Word of the day</div><div class="card wotd row" data-id="'+esc(w.id)+'" data-type="word"><div class="txt"><div class="w">'+esc(w.sv)+'</div>'+(w.forms?'<div class="fm" style="margin:0">'+formsHtml(w.forms)+'</div>':'')+'<div class="m">'+esc(w.en)+'</div></div><button class="spkb" data-say="'+esc(w.sv)+'" aria-label="Listen">'+ICON.spk2+'</button></div>';
  var dc=counts(), reps=entries.filter(function(e){ return dc[key(e.sv)]>1; }).length, nt=entries.filter(typoOf).length;
  if(reps) h+='<div class="alert">'+ICON.warn+'<span><b>'+reps+'</b> entries appear more than once</span><button data-show="dups">Show</button></div>';
  if(nt) h+='<div class="alert">'+ICON.warn+'<span><b>'+nt+'</b> '+(nt===1?'entry has':'entries have')+' a possible typo</span><button data-show="typos">Show</button></div>';
  var rec=entries.slice().filter(function(e){ return e.added; }).sort(function(x,y){ return x.added<y.added?1:x.added>y.added?-1:0; }).slice(0,5);
  if(rec.length) h+='<div class="sec">Recently added</div><div class="card">'+rec.map(function(e){ return row(e,'',null,true); }).join('')+'</div>';
  $('todayBody').innerHTML=h;
}
function needDetails(){ return entries.filter(function(e){ return e.type==='word'&&!e.forms&&e.pos!=='adverb'&&e.pos!=='other'&&e.en&&e.sv.indexOf(' ')<0; })
  .sort(function(a,b){ return level(b)-level(a)||coll.compare(a.sv,b.sv); }); }
$('todayBody').addEventListener('click',function(ev){
  if(ev.target.closest('#goalBtn')){ var G=[3,5,10,20], i=G.indexOf(goal()); extra.goal={n:G[(i+1)%G.length],t:Date.now()}; kvSet('extra',extra); saveStateSoon(); renderToday(); toast('Daily goal: '+goal()+' new entries'); return; }
  if(ev.target.closest('#tReview')){ var c=rvCounts(); if(c.due+c.newToday) startSession({}); else setPane('practice'); return; }
  if(ev.target.closest('#upNow')){ upgradeSheet(); return; }
  var s=ev.target.closest('[data-show]'); if(s){ dFilter=s.dataset.show; topicF=''; setPane('dict'); return; }
  onRowClick(ev);
});

/* ---------- Dictionary ---------- */
function renderList(){
  var qRaw=$('q').value.trim(), q=fold(qRaw), dc=counts(), n={word:0,phrase:0,sentence:0};
  entries.forEach(function(e){ n[e.type]++; });
  $('dSub').textContent=plural(n.word,'word')+' · '+plural(n.phrase,'phrase')+' · '+plural(n.sentence,'sentence');
  var usedT={}; entries.forEach(function(e){ topicsOf(e).forEach(function(t){ usedT[t]=(usedT[t]||0)+1; }); });
  var chips=[['all','All'],['word','Words'],['phrase','Phrases'],['sentence','Sentences'],['star',ICON.star+' Starred']].map(function(c){
    return '<button data-f="'+c[0]+'"'+(dFilter===c[0]?' class="on"':'')+'>'+c[1]+'</button>'; }).join('');
  var tk=Object.keys(usedT).sort(function(a,b){ var i=topicList.indexOf(a),j=topicList.indexOf(b); return (i<0?99:i)-(j<0?99:j); });
  if(tk.length) chips+='<select id="topicSel" class="'+(topicF?'on':'')+'" aria-label="Topic"><option value="">All topics</option>'+tk.map(function(t){ return '<option value="'+esc(t)+'"'+(topicF===t?' selected':'')+'>'+esc(t)+' ('+usedT[t]+')</option>'; }).join('')+'</select>';
  $('dChips').innerHTML=chips;
  var list=entries.filter(function(e){
    if(dFilter==='dups'){ if(dc[key(e.sv)]<2) return false; } else if(dFilter==='typos'){ if(!typoOf(e)) return false; }
    else if(dFilter==='star'){ if(!starOn(e)) return false; } else if(dFilter!=='all'&&e.type!==dFilter) return false;
    if(topicF&&topicsOf(e).indexOf(topicF)<0) return false;
    return !q || fold([e.sv,e.en,e.forms,e.topics,e.note,e.source].join(' ')).indexOf(q)>=0; });
  if(q) list.sort(function(a,b){ function r(e){var s=fold(e.sv),t=fold(e.en); return s===q?0:s.indexOf(q)===0?1:t===q?2:t.indexOf(q)===0?3:4;}
    return r(a)-r(b)||coll.compare(sortKey(a.sv),sortKey(b.sv)); });
  else list.sort(function(a,b){ return coll.compare(sortKey(a.sv),sortKey(b.sv)); });
  var h='';
  if(dFilter==='dups'||dFilter==='typos') h+='<div class="alert" style="margin-top:4px">'+ICON.warn+'<span>Showing <b>'+plural(list.length,dFilter==='dups'?'repeated entry':'possible typo',dFilter==='dups'?'repeated entries':'possible typos')+'</b>'+(dFilter==='typos'?'. Tap one to fix it.':'')+'</span><button data-f="all">Done</button></div>';
  var letters=[];
  if(!list.length){
    if(qRaw) h+='<div class="empty"><div class="big">Not in your dictionary yet</div>“'+esc(qRaw)+'”<br><button class="btn" id="addQ">'+ICON.plus+' Add it</button></div>';
    else if(dFilter==='star') h+='<div class="empty"><div class="big">No starred entries</div>Tap the star on any word to keep it here.</div>';
    else h+='<div class="empty"><div class="big">Nothing here yet</div>Tap + to add your first one.</div>';
  } else if(q){
    h+='<div class="card" style="margin-top:10px">'+list.map(function(e){return row(e,qRaw,dc,true);}).join('')+'</div>';
  } else {
    var last=null, buf='';
    list.forEach(function(e){ var L=(sortKey(e.sv)[0]||'#').toLocaleUpperCase('sv');
      if(L!==last){ if(last!==null) buf+='</div>'; buf+='<div class="lt" id="L-'+esc(L)+'">'+esc(L)+'</div><div class="card">'; last=L; letters.push(L); }
      buf+=row(e,'',dc,dFilter!=='word'&&dFilter!=='phrase'&&dFilter!=='sentence'); });
    h+=buf+'</div>';
  }
  $('items').innerHTML=h;
  $('az').innerHTML=letters.length>4?letters.map(function(L){ return '<i data-l="'+esc(L)+'">'+esc(L)+'</i>'; }).join(''):'';
  if($('addQ')) $('addQ').onclick=function(){ openForm(null,qRaw); };
}
function row(e,q,dc,showType,words,mode){
  var r=dc&&dc[key(e.sv)]>1?'<span class="rep">×'+dc[key(e.sv)]+'</span>':'';
  if(dFilter==='typos'&&typoOf(e)&&mode!=='edit'){ var ty=typoOf(e); r+='<span class="rep" style="color:var(--warn)">'+esc(ty.from)+' → '+esc(ty.to)+'?</span>'; }
  return '<div class="row'+(e.type==='word'?'':' s')+'" data-id="'+esc(e.id)+'" data-type="'+e.type+'"'+(mode?' data-mode="'+mode+'"':'')+'><div class="txt">'+
    '<span class="hw">'+(words?hiWords(e.sv,words):hi(e.sv,q))+'</span>'+(e.forms&&e.type==='word'?'<span class="fm">'+formsHtml(e.forms)+'</span>':'')+
    (showType&&e.type!=='word'?'<span class="chip">'+(e.type==='sentence'?'sent.':'phrase')+'</span>':'')+(starOn(e)?'<span class="starmark">★</span>':'')+r+
    (e.en?'<div class="en">'+hi(e.en,q)+'</div>':'')+'</div>'+
    (mode==='edit'?'<span class="chip" style="margin-right:8px">Add forms</span>':dots(e)+'<button class="spk" data-say="'+esc(e.sv)+'" aria-label="Listen">'+ICON.spk+'</button>')+'</div>';
}
$('dChips').addEventListener('click',function(ev){ var b=ev.target.closest('[data-f]'); if(!b) return; dFilter=b.dataset.f; renderList(); $('listScroll').scrollTop=0; });
$('dChips').addEventListener('change',function(ev){ if(ev.target.id==='topicSel'){ topicF=ev.target.value; renderList(); $('listScroll').scrollTop=0; } });
$('items').addEventListener('click',function(ev){ var b=ev.target.closest('[data-f]'); if(b){ dFilter=b.dataset.f; renderList(); return; } onRowClick(ev); });
$('q').addEventListener('input',renderList);
/* A–Ö quick jump */
(function(){ var az=$('az'), bub=$('bubble');
  function pick(y){ var els=az.children; if(!els.length) return; var best=null;
    for(var i=0;i<els.length;i++){ var r=els[i].getBoundingClientRect(); if(y>=r.top-2) best=els[i]; }
    if(!best) best=els[0]; [].forEach.call(els,function(x){ x.classList.toggle('hit',x===best); });
    var L=best.dataset.l, t=$('L-'+L); if(t) $('listScroll').scrollTop=t.offsetTop-6; bub.textContent=L; bub.style.display='flex'; }
  function end(){ bub.style.display='none'; [].forEach.call(az.children,function(x){ x.classList.remove('hit'); }); }
  az.addEventListener('touchstart',function(ev){ pick(ev.touches[0].clientY); ev.preventDefault(); },{passive:false});
  az.addEventListener('touchmove',function(ev){ pick(ev.touches[0].clientY); ev.preventDefault(); },{passive:false});
  az.addEventListener('touchend',end); az.addEventListener('click',function(ev){ pick(ev.clientY); setTimeout(end,500); });
})();
function onRowClick(ev){
  var s=ev.target.closest('[data-say]'); if(s){ ev.stopPropagation(); speak(s.dataset.say,!!s.dataset.slow); return true; }
  var el=ev.target.closest('.row'); if(!el) return false; var e=find(el.dataset.id,el.dataset.type); if(!e) return false;
  if(el.dataset.mode==='edit'){ openForm(e); return true; }
  if(top()==='detail'){ current=e; renderDetail(); $('dScroll').scrollTop=0; } else openDetail(e);
  return true;
}

/* ---------- detail ---------- */
var LIMIT=4;
function openDetail(e){ current=e; renderDetail(); go('detail'); $('dScroll').scrollTop=0; }
function renderDetail(){
  var e=current&&find(current.id,current.type); if(!e) return; current=e;
  $('starBtn').classList.toggle('on',starOn(e));
  var isW=e.type==='word', h='<div class="dh'+(isW?'':' s')+'">';
  h+='<div class="ty">'+TYPE_NAME[e.type]+(e.pos?' · '+esc(e.pos):'')+'</div><div class="bigw">'+esc(e.sv)+'</div>';
  if(e.forms) h+='<div class="fm2">'+formsHtml(e.forms)+'</div>';
  h+='<div class="ls"><button data-say="'+esc(e.sv)+'">'+ICON.spk2+' Listen</button><button data-say="'+esc(e.sv)+'" data-slow="1">'+ICON.slow+' Slowly</button></div></div>';
  h+=e.en?'<div class="mean">'+esc(e.en)+'</div>':'<div class="mean" style="color:var(--faint)">No meaning yet</div>';
  var l=level(e), st=rv[rvKey(e)];
  h+='<div class="mast"><span>Mastery</span><div class="mbar"><i style="width:'+[4,33,66,100][l]+'%"></i></div><b>'+LEVEL_NAME[l]+'</b>'+(isWeak(e)?'<span class="weak">· weak</span>':'')+'</div>';
  if(st&&st.due) h+='<div class="mast" style="margin-top:6px">Next review '+(st.due<=today()?'today':new Date(st.due+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}))+'</div>';
  if(e.note) h+='<div class="memo">'+ICON.bulb+'<span>'+esc(e.note)+'</span></div>';
  var f=topicsOf(e).map(esc); if(e.source) f.push(esc(e.source)); if(e.added) f.push('Added '+new Date(e.added+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}));
  if(f.length) h+='<div class="facts">'+f.map(function(x){ return '<span>'+x+'</span>'; }).join('')+'</div>';

  var syn=sameMeaning(e);
  if(syn.length) h+='<div class="sec">Same meaning <span>'+syn.length+'</span></div><div class="wchips">'+
    syn.map(function(w){ return '<button class="wchip" data-goto="'+esc(w.id)+'" data-gtype="'+w.type+'"><b>'+esc(w.sv)+'</b><span>'+esc(w.en)+'</span></button>'; }).join('')+'</div>';

  var T=toks(e.sv), others=entries.filter(function(x){return x.type!=='word'&&!(x.id===e.id&&x.type===e.type);});
  if(isW){
    var forms=wordForms(e), hits=others.filter(function(x){ return toks(x.sv).some(function(t){ return forms[t]; }); }).sort(function(a,b){ return toks(a.sv).length-toks(b.sv).length; });
    var hl=Object.keys(forms), ph=hits.filter(function(x){return x.type==='phrase';}), se=hits.filter(function(x){return x.type==='sentence';});
    if(ph.length) h+=listSection('Phrases with this word',ph,hl,'');
    h+=listSection('Used in sentences',se,hl,'No sentences with this word yet.');
    h+='<button class="btn soft useit" id="useIt">'+ICON.pen+' Use it in a sentence of your own</button>';
  } else {
    var wk=wordKeys(), seen={}, known=[], missing=[];
    T.forEach(function(t){ if(seen[t]) return; seen[t]=1; if(wk[t]) known.push(wk[t]); else missing.push(t); });
    h+='<div class="sec">Words in this '+e.type+'</div><div class="wchips">'+
      known.map(function(w){ return '<button class="wchip" data-goto="'+esc(w.id)+'" data-gtype="word"><b>'+esc(w.sv)+'</b><span>'+esc(w.en)+'</span></button>'; }).join('')+
      missing.map(function(t){ return '<button class="wchip missing" data-add="'+esc(t)+'">'+ICON.plus+'<b>'+esc(t)+'</b></button>'; }).join('')+'</div>';
    if(missing.length) h+='<p class="note" style="margin:8px 4px 0">Yellow words aren’t in your dictionary yet. Tap one to add it.</p>';
    var mine={}; T.forEach(function(t){mine[t]=1;});
    var sim=others.map(function(x){ var xt=toks(x.sv), sh=xt.filter(function(t,i){return mine[t]&&xt.indexOf(t)===i;}).length;
        return {x:x,score:sh/Math.max(T.length,xt.length),sh:sh}; })
      .filter(function(o){return o.sh>=1&&key(o.x.sv)!==key(e.sv);}).sort(function(a,b){return b.score-a.score;}).map(function(o){return o.x;});
    h+=listSection('Similar '+TYPE_PL[e.type],sim.filter(function(x){return x.type===e.type;}),T,'Nothing similar yet.');
  }
  $('dBody').innerHTML=h;
}
/* every spelling of a word that may show up in a sentence: bok, boken, böcker… */
function wordForms(e){ var out={}; toks(e.sv).forEach(function(t){ out[t]=1; });
  if(e.sv.indexOf(' ')<0) toks(e.forms).forEach(function(t){ if(t!=='en'&&t!=='ett') out[t]=1; });
  var b=key(e.sv); if(e.sv.indexOf(' ')<0&&(e.pos==='noun'||/^(en|ett)\s/.test(e.forms))){ var g=/^ett\s/.test(e.forms)?'et':'en'; out[b+(/[aeiouyåäö]$/.test(b)?g.slice(-1):g)]=1; }
  return out; }
function listSection(title,list,words,emptyMsg){
  if(!list.length&&!emptyMsg) return '';
  var h='<div class="sec">'+title+(list.length?'<span>'+list.length+'</span>':'')+'</div>';
  if(!list.length) return h+'<p class="note" style="padding:0 4px">'+emptyMsg+'</p>';
  h+='<div class="card">'+list.slice(0,LIMIT).map(function(x){return row(x,'',null,false,words);}).join('')+
    '<div class="rest" style="display:none">'+list.slice(LIMIT).map(function(x){return row(x,'',null,false,words);}).join('')+'</div>'+
    (list.length>LIMIT?'<button class="more" data-n="'+list.length+'">Show all '+list.length+'</button>':'')+'</div>';
  return h;
}
$('dBody').addEventListener('click',function(ev){
  var m=ev.target.closest('.more'); if(m){ var r=m.previousElementSibling, open=r.style.display==='none'; r.style.display=open?'':'none'; m.textContent=open?'Show less':'Show all '+m.dataset.n; return; }
  var w=ev.target.closest('[data-goto]'); if(w){ var e=find(w.dataset.goto,w.dataset.gtype); if(e){ current=e; renderDetail(); $('dScroll').scrollTop=0; } return; }
  var a=ev.target.closest('[data-add]'); if(a){ openQA(a.dataset.add,renderDetail); return; }
  if(ev.target.closest('#useIt')){ openForm(null,'',{type:'sentence',target:current}); return; }
  onRowClick(ev);
});
$('editBtn').addEventListener('click',function(){ openForm(current); });
$('starBtn').addEventListener('click',function(){ var on=!starOn(current); setStar(current,on); $('starBtn').classList.toggle('on',on); toast(on?'Starred':'Star removed',1500); });

/* ---------- quick add for missing words ---------- */
var qaWord='', qaDone=null, qaWatcher=null;
function openQA(w,done){ if(USE_CW){ try{ qaWatcher=new CloseWatcher(); qaWatcher.onclose=function(){ closeQA(true); }; }catch(e){ qaWatcher=null; } }
  qaWord=w; qaDone=done; $('qaWord').textContent=w; $('qaEn').value=''; $('qaForms').value=''; $('qaSuggest').innerHTML='';
  suggestMeaning(w,function(t){ if(qaWord!==w||$('qaEn').value) return; $('qaSuggest').innerHTML=ICON.link+'<span>Suggestion: <b>'+esc(t)+'</b> · <button class="use">Use</button></span>'; });
  $('qaBg').style.display='block'; requestAnimationFrame(function(){ $('qa').classList.add('open'); }); setTimeout(function(){ $('qaEn').focus(); },220); }
function closeQA(fromWatcher){ $('qa').classList.remove('open'); $('qaBg').style.display='none'; if(qaWatcher&&fromWatcher!==true){ var w=qaWatcher; qaWatcher=null; w.destroy(); } else qaWatcher=null; }
$('qaBg').addEventListener('click',function(){ closeQA(); });
$('qaCancel').addEventListener('click',function(){ closeQA(); });
$('qaSuggest').addEventListener('click',function(ev){ if(ev.target.closest('.use')){ $('qaEn').value=$('qaSuggest').querySelector('b').textContent; $('qaSuggest').innerHTML=''; } });
$('qaSave').addEventListener('click',function(){
  var fm=$('qaForms').value.trim();
  var e=normEntry({type:'word',sv:qaWord,en:$('qaEn').value.trim(),forms:fm,pos:/^(en|ett)\s/i.test(fm)?'noun':'',topics:'',note:'',source:localStorage.getItem('ordbok-src')||''});
  addLocal(e); closeQA(); toast('Added “'+e.sv+'”'); renderBadges(); if(qaDone) qaDone();
});

/* ---------- form ---------- */
var V='aeiouyåäö';
function vowelEnd(s){ return V.indexOf(s.slice(-1))>=0; }
function pluralOf(b,end){ switch(end){ case 'or': return b.replace(/a$/,'')+'or'; case 'ar': return b.replace(/[ae]$/,'')+'ar';
  case 'er': return b.replace(/e$/,'')+'er'; case 'r': return b+'r'; case 'n': return b+'n'; default: return b; } }
function verbForms(inf){ var b=inf.trim().toLowerCase(); if(/a$/.test(b)) return [b+'r',b+'de',b+'t']; if(vowelEnd(b)) return [b+'r',b+'dde',b+'tt']; return [b+'er',b+'de',b+'t']; }
function adjForms(a){ var b=a.trim().toLowerCase(), t, p;
  if(/[aeiouyåäö]d$/.test(b)) t=b.slice(0,-1)+'tt'; else if(/t$/.test(b)) t=b; else if(/[aeiouyåäö]$/.test(b)) t=b+'tt'; else t=b+'t';
  if(/a$/.test(b)) p=b; else if(/e[lnr]$/.test(b)) p=b.slice(0,-2)+b.slice(-1)+'a'; else p=b+'a'; return [t,p]; }
function baseWord(){ return $('sv').value.trim().replace(/^(en|ett|att)\s+/i,''); }
function setType(t){ type=t; [].forEach.call($('seg').children,function(b){b.classList.toggle('on',b.dataset.t===t);}); $('wordCard').style.display=t==='word'?'':'none'; checkDup(); checkSyn(); }
function drawPos(){ $('posPick').innerHTML=POS.map(function(p){ return '<button type="button" data-pos="'+p[0]+'"'+(pos===p[0]?' class="on"':'')+'>'+p[1]+'</button>'; }).join('');
  $('nounBox').style.display=pos==='noun'?'':'none'; $('verbBox').style.display=pos==='verb'?'':'none'; $('adjBox').style.display=pos==='adjective'?'':'none';
  $('freeBox').style.display=(pos==='noun'||pos==='verb'||pos==='adjective')?'none':'';
  [].forEach.call($('gPick').children,function(b){ b.classList.toggle('on',b.dataset.g===gender); }); }
function drawTopics(){ var all=topicList.slice(); picked.forEach(function(t){ if(all.indexOf(t)<0) all.push(t); });
  $('topicPick').innerHTML=all.map(function(t){return '<button type="button" data-tag="'+esc(t)+'"'+(picked.indexOf(t)>=0?' class="on"':'')+'>'+esc(t)+'</button>';}).join(''); }
function fillForms(p,forms){ ['plural','vPres','vPast','vSup','aT','aA','forms'].forEach(function(id){ $(id).value=''; }); gender='';
  var f=String(forms||'');
  if(p==='noun'){ var m=/^\s*(en|ett)\s+([^,]*?)\s*(?:,\s*(.*))?$/i.exec(f); if(m){ gender=m[1].toLowerCase(); $('plural').value=m[3]||''; } else if(f.indexOf(',')>=0) $('plural').value=f.replace(/^[^,]*,\s*/,''); }
  else if(p==='verb'){ var v=f?f.split(/\s*,\s*/):[]; if(v.length===4&&v[0].toLowerCase()===baseWord().toLowerCase()) v.shift(); $('vPres').value=v[0]||''; $('vPast').value=v[1]||''; $('vSup').value=v[2]||''; }
  else if(p==='adjective'){ var a=f?f.split(/\s*,\s*/):[]; if(a.length===3) a.shift(); $('aT').value=a[0]||''; $('aA').value=a[1]||''; }
  else $('forms').value=f; }
function composeForms(){ var b=baseWord();
  if(pos==='noun'){ var pl=$('plural').value.trim(); if(!gender&&!pl) return ''; return (gender?gender+' '+b:b)+(pl?', '+pl:''); }
  if(pos==='verb'){ var v=[$('vPres').value.trim(),$('vPast').value.trim(),$('vSup').value.trim()]; return v.some(Boolean)?v.join(', '):''; }
  if(pos==='adjective'){ var a=[$('aT').value.trim(),$('aA').value.trim()]; return a.some(Boolean)?a.join(', '):''; }
  return $('forms').value.trim(); }
function openForm(e,prefill,opts){
  opts=opts||{}; editing=e||null; target=opts.target||null;
  $('fTitle').textContent=e?'Edit entry':(target?'Your sentence':'New entry');
  $('sv').value=e?e.sv:(prefill||''); $('en').value=e?e.en:''; $('note').value=e?e.note||'':''; $('source').value=e?e.source||'':(localStorage.getItem('ordbok-src')||'');
  picked=e?topicsOf(e):(target?topicsOf(target):[]); drawTopics();
  pos=e?(e.pos||''):''; fillForms(pos,e?e.forms:''); drawPos();
  var srcs={}; entries.forEach(function(x){ if(x.source) srcs[x.source]=1; }); $('srcList').innerHTML=Object.keys(srcs).map(function(s){ return '<option value="'+esc(s)+'">'; }).join('');
  $('targetBox').innerHTML=target?'<div class="target">'+ICON.pen+'<span>Write a sentence with <b>'+esc(target.sv)+'</b> ('+esc(target.en)+')</span></div>':'';
  $('del').style.display=e?'':'none';
  go('form'); $('fScroll').scrollTop=0;
  setType(e?e.type:(opts.type||(dFilter==='sentence'||dFilter==='phrase'?dFilter:(prefill&&prefill.trim().split(/\s+/).length>3?'sentence':(prefill&&prefill.indexOf(' ')>0?'phrase':'word')))));
  grow($('sv')); grow($('en')); grow($('note')); $('suggestBox').innerHTML=''; checkTypoForm(); loadWords().then(checkTypoForm);
  if(!e) setTimeout(function(){ $('sv').focus(); },60);
}
function othersThanEditing(){ return entries.filter(function(x){return !editing||!(x.id===editing.id&&x.type===editing.type);}); }
function checkDup(){
  var w=$('warn'), k=key($('sv').value);
  renderMissing();
  if(!k){ w.className='hint'; w.innerHTML=''; return null; }
  var others=othersThanEditing();
  var d=others.filter(function(x){return key(x.sv)===k;})[0];
  if(d){ w.className='hint bad'; w.innerHTML=ICON.warn+'<span>Already in your '+TYPE_PL[d.type]+': <b>'+esc(d.sv)+'</b>'+(d.en?' = '+esc(d.en):'')+'</span>'; return d; }
  var s=others.filter(function(x){return similar(k,x);}).slice(0,3);
  if(s.length){ w.className='hint maybe'; w.innerHTML=ICON.warn+'<span>Similar: '+s.map(function(x){return '<b>'+esc(x.sv)+'</b>'+(x.en?' ('+esc(x.en)+')':'');}).join(', ')+'</span>'; return null; }
  if(editing&&key(editing.sv)===k){ w.className='hint'; w.innerHTML=''; return null; }
  w.className='hint ok'; w.innerHTML=ICON.ok+'<span>New. Not in your dictionary yet.</span>'; return null;
}
function checkSyn(){
  var box=$('synBox'), en=$('en').value.trim();
  if(!en){ box.className='hint'; box.innerHTML=''; return; }
  var probe={type:type,sv:$('sv').value,id:editing&&editing.id};
  var syn=sameMeaning(probe,en).filter(function(x){ return !editing||!(x.id===editing.id&&x.type===editing.type); }).slice(0,5);
  box.className=syn.length?'hint info':'hint';
  box.innerHTML=syn.length?ICON.link+'<span>Same meaning as '+syn.map(function(x){return '<b>'+esc(x.sv)+'</b>';}).join(', ')+'. They’ll be linked on each page.</span>':'';
}
function renderMissing(){
  var box=$('missingBox'); if(type==='word'){ box.innerHTML=''; return; }
  var wk=wordKeys(), seen={}, miss=toks($('sv').value).filter(function(t){ if(seen[t]||wk[t]) return false; seen[t]=1; return true; });
  box.innerHTML=miss.length?'<div class="lbl" style="margin:12px 0 6px">New words here (tap to add)</div><div class="wchips">'+miss.map(function(t){return '<button class="wchip missing" data-add="'+esc(t)+'">'+ICON.plus+'<b>'+esc(t)+'</b></button>';}).join('')+'</div>':'';
}
$('missingBox').addEventListener('click',function(ev){ var a=ev.target.closest('[data-add]'); if(a) openQA(a.dataset.add,renderMissing); });
function save(){
  var e={type:type,sv:$('sv').value.trim(),en:$('en').value.trim(),pos:type==='word'?pos:'',forms:type==='word'?composeForms():'',
    topics:picked.join(', '),note:$('note').value.trim(),source:$('source').value.trim()};
  if(!e.sv){ $('sv').focus(); return; }
  var d=checkDup();
  if(d&&!confirm('“'+d.sv+'” is already in your dictionary. Save anyway?')) return;
  if(e.source) localStorage.setItem('ordbok-src',e.source);
  if(editing){ current=updateLocal(e,editing); toast(navigator.onLine?'Saved':'Saved on phone, will sync later'); }
  else {
    addLocal(e);
    if(target){ var tf=wordForms(target), used=toks(e.sv).some(function(t){ return tf[t]; });
      if(used){ extra.wrote=extra.wrote||{}; extra.wrote[rvKey(target)]={t:Date.now()}; kvSet('extra',extra); saveStateSoon(); toast('Nice! Your sentence is saved'); }
      else toast('Saved. Tip: the sentence doesn’t use “'+target.sv+'” yet',3500); }
    else toast(navigator.onLine?'Added “'+e.sv+'”':'Saved on phone, will sync later');
  }
  renderBadges(); back();
}
function del(){
  var old=editing; if(!old||!confirm('Delete “'+old.sv+'”?')) return;
  deleteLocal(old); current=null; toast('Deleted'); renderBadges();
  backN(stack[stack.length-2]==='detail'?2:1);
}
$('save').addEventListener('click',save);
$('del').addEventListener('click',del);
$('seg').addEventListener('click',function(ev){ var b=ev.target.closest('[data-t]'); if(b) setType(b.dataset.t); });
$('sv').addEventListener('input',function(){ grow(this); checkDup(); checkTypoForm(); askSuggest(); });
$('en').addEventListener('input',function(){ grow(this); checkSyn(); if(this.value.trim()) $('suggestBox').innerHTML=''; else askSuggest(); });
$('note').addEventListener('input',function(){ grow(this); });
$('formSpk').addEventListener('click',function(){ if($('sv').value.trim()) speak($('sv').value.trim()); });
$('posPick').addEventListener('click',function(ev){ var b=ev.target.closest('[data-pos]'); if(!b) return; var f=composeForms(); pos=pos===b.dataset.pos?'':b.dataset.pos; fillForms(pos,f); drawPos(); });
$('gPick').addEventListener('click',function(ev){ var b=ev.target.closest('[data-g]'); if(!b) return; gender=gender===b.dataset.g?'':b.dataset.g; drawPos(); });
$('ends').addEventListener('click',function(ev){ var b=ev.target.closest('[data-end]'); if(!b||!baseWord()) return; $('plural').value=pluralOf(baseWord().toLowerCase(),b.dataset.end); });
$('vSug').addEventListener('click',function(){ if(!baseWord()) return; var v=verbForms(baseWord()); $('vPres').value=v[0]; $('vPast').value=v[1]; $('vSup').value=v[2]; toast('Check them: strong verbs like skriva, skrev differ',3000); });
$('aSug').addEventListener('click',function(){ if(!baseWord()) return; var a=adjForms(baseWord()); $('aT').value=a[0]; $('aA').value=a[1]; });
$('topicPick').addEventListener('click',function(ev){ var b=ev.target.closest('[data-tag]'); if(!b) return; var i=picked.indexOf(b.dataset.tag); if(i>=0) picked.splice(i,1); else picked.push(b.dataset.tag); drawTopics(); });
function typeKeys(el,input){ el.addEventListener('mousedown',function(ev){ if(ev.target.closest('[data-k]')) ev.preventDefault(); });
  el.addEventListener('click',function(ev){ var b=ev.target.closest('[data-k]'); if(!b) return; var t=input(), a=t.selectionStart, z=t.selectionEnd;
    t.value=t.value.slice(0,a)+b.dataset.k+t.value.slice(z); t.selectionStart=t.selectionEnd=a+1; t.focus(); t.dispatchEvent(new Event('input')); }); }
typeKeys($('svKeys'),function(){ return $('sv'); });

/* ---------- practice ---------- */
var rvOpts=JSON.parse(localStorage.getItem('ordbok-rvopts')||'{}'); rvOpts.deck=rvOpts.deck==='expression'?'phrase':(rvOpts.deck||'all'); rvOpts.style=rvOpts.style||'mixed'; rvOpts.topic=rvOpts.topic||'';
function saveOpts(){ localStorage.setItem('ordbok-rvopts',JSON.stringify(rvOpts)); }
function deckEntries(){ var seen={}; return entries.filter(function(e){ if(rvOpts.deck!=='all'&&e.type!==rvOpts.deck) return false; if(!e.en) return false;
  if(rvOpts.topic&&topicsOf(e).indexOf(rvOpts.topic)<0&&e.source!==rvOpts.topic) return false;
  var k=rvKey(e); if(seen[k]) return false; seen[k]=1; return true; }); }
function newLeftToday(){ return rvMeta.day===today()?Math.max(0,NEW_PER_DAY-(rvMeta.newCount||0)):NEW_PER_DAY; }
function rvCounts(){ var d=deckEntries(), t=today(), due=0, fresh=0, learned=0, weak=0;
  d.forEach(function(e){ var s=rv[rvKey(e)]; if(!s) fresh++; else { if(s.due<=t){ due++; if(isWeak(e)) weak++; } if(s.box>=4) learned++; } });
  return {due:due,fresh:fresh,learned:learned,weak:weak,newToday:Math.min(fresh,newLeftToday()),total:d.length}; }
function renderBadges(){ var c=rvCounts(), n=c.due+c.newToday, b=$('dueBadge'); b.style.display=n?'':'none'; b.textContent=n>99?'99+':n; }
function uniq(list){ var seen={}; return list.filter(function(e){ var k=rvKey(e); if(seen[k]||!e.en) return false; seen[k]=1; return true; }); }
function renderPractice(){
  var c=rvCounts(), n=c.due+c.newToday;
  $('prSub').textContent=n?plural(n,'card')+' due today':'All caught up for today';
  var all=uniq(entries), weak=all.filter(isWeak), starred=all.filter(starOn), cloze=all.filter(function(e){ return e.type==='word'&&clozeFor(e); }),
    fq=formItems().length, write=all.filter(function(e){ return e.type==='word'&&level(e)>=2&&!(extra.wrote||{})[rvKey(e)]; });
  var h='<div class="hero" style="margin-top:4px"><div class="hl">Daily review</div><div class="hn">'+(n?plural(n,'card'):'Done for today')+'</div><div class="hs">'+
    (n?c.due+' due · '+c.newToday+' new'+(c.weak?' · '+c.weak+' weak':''):'Cards you know come back after 1, 3, 7, 14, 30 and 60 days.')+'</div>'+
    '<button class="hb" id="prStart">'+(n?'Start review':'Practise anyway')+'</button></div>';
  h+='<div class="opt"><div class="lbl">How</div><div class="seg" id="prStyle">'+[['mixed','Mixed'],['flash','Flashcards'],['type','Type it']].map(function(o){ return '<button data-v="'+o[0]+'"'+(rvOpts.style===o[0]?' class="on"':'')+'>'+o[1]+'</button>'; }).join('')+'</div>'+
    '<p class="note" style="margin:8px 4px 0">'+({mixed:'New cards start as flashcards. As you learn them they turn into fill-the-gap and typing, which makes them stick.',flash:'See the Swedish, think of the meaning, then check.',type:'See the English and type the Swedish. Good for spelling with å, ä and ö.'})[rvOpts.style]+'</p></div>';
  h+='<div class="opt"><div class="lbl">Deck</div><div class="seg" id="prDeck">'+[['all','All'],['word','Words'],['phrase','Phrases'],['sentence','Sentences']].map(function(o){ return '<button data-v="'+o[0]+'"'+(rvOpts.deck===o[0]?' class="on"':'')+'>'+o[1]+'</button>'; }).join('')+'</div></div>';
  var tset={}; entries.forEach(function(e){ topicsOf(e).forEach(function(t){ tset[t]=1; }); }); var srcs={}; entries.forEach(function(e){ if(e.source) srcs[e.source]=1; });
  var tk=Object.keys(tset), sk=Object.keys(srcs).sort();
  if(tk.length||sk.length) h+='<div class="opt"><div class="lbl">Focus</div><select id="prTopic"><option value="">Everything</option>'+
    (tk.length?'<optgroup label="Topic">'+tk.map(function(t){ return '<option'+(rvOpts.topic===t?' selected':'')+'>'+esc(t)+'</option>'; }).join('')+'</optgroup>':'')+
    (sk.length?'<optgroup label="Source">'+sk.map(function(t){ return '<option'+(rvOpts.topic===t?' selected':'')+'>'+esc(t)+'</option>'; }).join('')+'</optgroup>':'')+'</select></div>';
  h+='<div class="sec">More ways to practise</div><div class="modes">'+
    mode('cloze',ICON.gap,'Fill the gap',cloze.length?plural(cloze.length,'word')+' in your sentences':'Add sentences that use your words',cloze.length)+
    mode('forms',ICON.forms,'Forms quiz',fq?'En/ett, plurals and verb forms':'Add forms to your words first',fq)+
    mode('weak',ICON.weak,'Weak words',weak.length?plural(weak.length,'word')+' you often miss':'None yet. Words you miss 3 times show up here',weak.length)+
    mode('star',ICON.star,'Starred',starred.length?plural(starred.length,'entry','entries'):'Star entries to practise them here',starred.length)+
    mode('write',ICON.pen,'Write a sentence',write.length?plural(write.length,'word')+' you know, ready to use':'Unlocks once you know some words',write.length)+
    mode('flip',ICON.cards,'English first',all.length?'See the English, say the Swedish':'Add entries first',all.length)+'</div>';
  if(extra.qzBest) h+='<p class="note" style="margin:12px 4px 0">Best forms quiz score: '+extra.qzBest+'%</p>';
  $('practiceBody').innerHTML=h;
}
function mode(id,ic,title,sub,ok){ return '<button class="mode" data-mode="'+id+'"'+(ok?'':' disabled')+'><span class="mi">'+ic+'</span><b>'+title+'</b><span>'+sub+'</span></button>'; }
$('practiceBody').addEventListener('click',function(ev){
  var b=ev.target.closest('#prStyle [data-v]'); if(b){ rvOpts.style=b.dataset.v; saveOpts(); renderPractice(); return; }
  b=ev.target.closest('#prDeck [data-v]'); if(b){ rvOpts.deck=b.dataset.v; saveOpts(); renderPractice(); renderBadges(); return; }
  if(ev.target.closest('#prStart')){ var c=rvCounts(); startSession({extra:!(c.due+c.newToday)}); return; }
  var m=ev.target.closest('[data-mode]'); if(!m) return; var all=uniq(entries);
  switch(m.dataset.mode){
    case 'cloze': startSession({list:shuffle(all.filter(function(e){ return e.type==='word'&&clozeFor(e); })).slice(0,15),force:'cloze',title:'Fill the gap'}); break;
    case 'forms': startQuiz(); break;
    case 'weak': startSession({list:shuffle(all.filter(isWeak)).slice(0,20),title:'Weak words'}); break;
    case 'star': startSession({list:shuffle(all.filter(starOn)).slice(0,30),title:'Starred'}); break;
    case 'flip': startSession({list:shuffle(all.slice()).slice(0,20),force:'flash-en',title:'English first'}); break;
    case 'write': var w=shuffle(all.filter(function(e){ return e.type==='word'&&level(e)>=2&&!(extra.wrote||{})[rvKey(e)]; }))[0]; if(w) openForm(null,'',{type:'sentence',target:w}); break;
  }
});
$('practiceBody').addEventListener('change',function(ev){ if(ev.target.id==='prTopic'){ rvOpts.topic=ev.target.value; saveOpts(); renderPractice(); renderBadges(); } });

/* fill the gap: blank the word in one of your own sentences */
function clozeFor(e){ if(e.type!=='word'||e.sv.indexOf(' ')>=0) return null; var forms=wordForms(e), best=null;
  entries.forEach(function(x){ if(x.type==='word'||toks(x.sv).length<2) return; var parts=String(x.sv).split(/([^\p{L}\p{N}]+)/u);
    for(var i=0;i<parts.length;i++){ if(forms[parts[i].toLowerCase()]){ if(!best||x.sv.length<best.x.sv.length) best={x:x,i:i,parts:parts,answer:parts[i]}; break; } } });
  return best; }

var sess=null;
function cardMode(e){
  if(sess.force) return sess.force;
  var st=rv[rvKey(e)], box=st?st.box:0;
  if(rvOpts.style==='flash') return 'flash-sv';
  if(rvOpts.style==='type') return e.type==='sentence'?'flash-en':'type';
  if(box<=1) return 'flash-sv';
  if(box<=3&&clozeFor(e)) return 'cloze';
  if(e.type==='sentence') return 'flash-en';
  return box<=2?'flash-en':'type';
}
function startSession(o){
  var cards;
  if(o.list){ cards=o.list; }
  else {
    var d=deckEntries(), t=today(), due=[], fresh=[];
    d.forEach(function(e){ var s=rv[rvKey(e)]; if(!s) fresh.push(e); else if(s.due<=t||o.extra) due.push(e); });
    due.sort(function(a,b){ return (isWeak(b)?1:0)-(isWeak(a)?1:0)||(rv[rvKey(a)].due<rv[rvKey(b)].due?-1:1); });
    cards=shuffle(due.slice(0,SESSION_MAX)).concat(fresh.slice(0,o.extra?Math.max(0,SESSION_MAX-due.length):newLeftToday())).slice(0,SESSION_MAX);
  }
  if(!cards.length){ toast('No cards to practise'); return; }
  sess={cards:cards.slice(),i:0,flipped:false,done:0,total:cards.length,again:0,answer:null,force:o.force||null,title:o.title||''};
  go('session'); renderCard();
}
function normAns(s){ return String(s||'').toLowerCase().replace(/[.,!?;:"'()\-–—…]/g,' ').replace(/\s+/g,' ').trim(); }
function diff(a,b){ var n=a.length,m=b.length,L=[],i,j; for(i=0;i<=n;i++){ L[i]=[]; for(j=0;j<=m;j++) L[i][j]=0; }
  for(i=n-1;i>=0;i--) for(j=m-1;j>=0;j--) L[i][j]=a[i]===b[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  var inA=[],inB=[]; i=0; j=0; while(i<n&&j<m){ if(a[i]===b[j]){ inA[i]=inB[j]=1; i++; j++; } else if(L[i+1][j]>=L[i][j+1]) i++; else j++; }
  return {a:inA,b:inB}; }
function memo(e){ return e.note?'<div class="memo">'+ICON.bulb+'<span>'+esc(e.note)+'</span></div>':''; }
function renderCard(){
  var s=sess; $('rvBar').style.width=(100*s.done/s.total)+'%';
  if(s.i>=s.cards.length){
    $('rvCount').textContent=s.title;
    $('rvCard').innerHTML='<div class="typ">Finished</div><div class="front">Bra jobbat!</div><div class="sub">'+plural(s.total-s.again,'card')+' practised'+(s.again?', '+s.again+' again':'')+'.</div>';
    $('rvBtns').innerHTML='<button class="go" id="rvClose">Done</button>'; renderBadges(); saveStateSoon(0); return;
  }
  var e=s.cards[s.i], m=cardMode(e); s.mode=m;
  $('rvCount').textContent=(s.title?s.title+' · ':'')+(s.done+1)+' of '+s.total;
  var tag=TYPE_NAME[e.type]+(rv[rvKey(e)]?'':' · new');
  if(m==='type'||m==='cloze'){ renderTypeCard(e,m,tag); return; }
  var sv=m==='flash-sv', front=sv?e.sv:e.en, long=front.length>22;
  var h='<div class="typ">'+tag+'</div><div class="front'+(long?' long':'')+'">'+esc(front)+'</div>';
  if(sv&&e.forms&&e.type==='word') h+='<div class="sub">'+formsHtml(e.forms)+'</div>';
  if(sv) h+='<div class="ls" style="justify-content:center"><button data-say="'+esc(e.sv)+'">'+ICON.spk2+' Listen</button></div>';
  if(s.flipped){
    h+='<div class="back"><div class="a">'+esc(sv?e.en:e.sv)+'</div>'+(!sv&&e.forms?'<div class="fmx">'+formsHtml(e.forms)+'</div>':'')+
      (!sv?'<div class="ls" style="justify-content:center"><button data-say="'+esc(e.sv)+'">'+ICON.spk2+' Listen</button></div>':'')+memo(e)+'</div>';
    $('rvBtns').innerHTML='<button class="again" id="rvAgain">Didn’t know</button><button class="good" id="rvGood">Knew it</button>';
  } else {
    h+='<div class="tap">'+(sv?'What does it mean? Tap to check':'Say it in Swedish, then tap')+'</div>';
    $('rvBtns').innerHTML='<button class="go" id="rvShow">Show answer</button>';
  }
  $('rvCard').innerHTML=h;
}
function renderTypeCard(e,m,tag){
  var s=sess, cz=m==='cloze'?clozeFor(e):null, want=cz?cz.answer:e.sv, h;
  if(cz){ h='<div class="typ">'+tag+' · fill the gap</div><div class="cl">'+cz.parts.map(function(p,i){ return i===cz.i?(s.answer?'<span class="gap">'+esc(p)+'</span>':'<span class="gap">&nbsp;</span>'):esc(p); }).join('')+'</div>'+
      (cz.x.en?'<div class="sub">'+esc(cz.x.en)+'</div>':'')+'<div class="small">Hint: '+esc(e.en)+'</div>'; }
  else { var long=e.en.length>22; h='<div class="typ">'+tag+' · type the Swedish</div><div class="front'+(long?' long':'')+'">'+esc(e.en)+'</div>'; }
  if(!s.answer){
    h+='<div class="typebox"><input id="typeIn" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="På svenska…"><div class="keys" id="typeKeys"><button data-k="å">å</button><button data-k="ä">ä</button><button data-k="ö">ö</button></div></div>';
    $('rvCard').innerHTML=h;
    $('rvBtns').innerHTML='<button class="again" id="rvGiveUp">Show answer</button><button class="go" id="rvCheck">Check</button>';
    var inp=$('typeIn'); setTimeout(function(){ inp.focus(); },50);
    inp.addEventListener('keydown',function(ev){ if(ev.key==='Enter') $('rvCheck').click(); });
    typeKeys($('typeKeys'),function(){ return $('typeIn'); });
    return;
  }
  var A=s.answer, ua=normAns(A.text), ca=normAns(want), d=diff(ua,ca);
  var cls=A.ok?'ok':(A.close?'close':'no'), msg=A.ok?'Correct!':(A.giveUp?'Here’s the answer':(A.close?'Almost! Check the marked letters':'Not quite'));
  h+='<div class="back"><div class="verdict '+cls+'">'+msg+'</div>';
  if(!A.ok&&!A.giveUp&&ua) h+='<div class="small">You wrote</div><div class="ans">'+ua.split('').map(function(ch,i){ return d.a[i]?esc(ch):'<span class="x">'+esc(ch)+'</span>'; }).join('')+'</div>';
  h+='<div class="small">Answer</div><div class="ans">'+(A.ok?esc(want):ca.split('').map(function(ch,i){ return d.b[i]||!ua?esc(ch):'<span class="m">'+esc(ch)+'</span>'; }).join(''))+'</div>'+
    (e.forms&&e.type==='word'?'<div class="fmx">'+esc(e.sv)+' · '+formsHtml(e.forms)+'</div>':'')+
    '<div class="ls" style="justify-content:center"><button data-say="'+esc(cz?cz.x.sv:e.sv)+'">'+ICON.spk2+' Listen</button></div>'+memo(e)+
    (!A.ok&&!A.giveUp?'<button class="linkbtn" id="rvOverride">I was right, count it</button>':'')+'</div>';
  $('rvCard').innerHTML=h;
  $('rvBtns').innerHTML='<button class="go" id="rvNext">Next</button>';
}
function checkTyped(giveUp){
  var s=sess, e=s.cards[s.i], cz=s.mode==='cloze'?clozeFor(e):null, want=cz?cz.answer:e.sv, txt=giveUp?'':($('typeIn')?$('typeIn').value:'');
  if(!giveUp&&!txt.trim()){ $('typeIn').focus(); return; }
  var ua=normAns(txt), ca=normAns(want), ok=!giveUp&&ua===ca, close=!ok&&!giveUp&&ca.length>3&&lev(ua,ca)<=2;
  s.answer={text:txt,ok:ok,close:close,giveUp:giveUp}; renderCard(); speak(cz?cz.x.sv:e.sv);
}
function grade(ok){
  var s=sess, e=s.cards[s.i], k=rvKey(e), st=rv[k];
  if(!st){ if(rvMeta.day!==today()) rvMeta={day:today(),newCount:0}; rvMeta.newCount++; kvSet('rvMeta',rvMeta); st={box:0,due:today()}; }
  if(ok){ st.box=Math.min(st.box+1,6); st.due=today(INTERVAL[st.box]); }
  else { st.box=1; st.due=today(); st.miss=(st.miss||0)+1; s.cards.push(e); s.again++; s.total++; }
  st.t=Date.now(); s.done++; rv[k]=st; kvSet('review',rv); saveStateSoon();
  s.i++; s.flipped=false; s.answer=null; renderCard();
}
$('rvCard').addEventListener('click',function(ev){
  var b=ev.target.closest('[data-say]'); if(b){ ev.stopPropagation(); speak(b.dataset.say); return; }
  if(ev.target.closest('#rvOverride')){ sess.answer.ok=true; grade(true); return; }
  if(ev.target.closest('.typebox')) return;
  if(sess&&(sess.mode==='flash-sv'||sess.mode==='flash-en')&&!sess.flipped&&sess.i<sess.cards.length){ sess.flipped=true; renderCard(); if(sess.mode==='flash-en') speak(sess.cards[sess.i].sv); } });
$('rvBtns').addEventListener('click',function(ev){ var b=ev.target.closest('button'); if(!b) return;
  if(b.id==='rvShow'){ sess.flipped=true; renderCard(); if(sess.mode==='flash-en') speak(sess.cards[sess.i].sv); }
  else if(b.id==='rvGood') grade(true); else if(b.id==='rvAgain') grade(false); else if(b.id==='rvClose') back();
  else if(b.id==='rvCheck') checkTyped(false); else if(b.id==='rvGiveUp') checkTyped(true);
  else if(b.id==='rvNext') grade(!!sess.answer.ok); });

/* ---------- backup of review progress, stars and goal (hidden "App Data" tab) ---------- */
var stateTimer=null, stateDirty=false;
function mergeMap(L,R){ var changed=false, dirty=false; L=L||{}; R=R||{};
  Object.keys(R).forEach(function(k){ if(!L[k]||(R[k].t||0)>(L[k].t||0)){ L[k]=R[k]; changed=true; } });
  Object.keys(L).forEach(function(k){ if(!R[k]||(L[k].t||0)>(R[k].t||0)) dirty=true; });
  return {map:L,changed:changed,dirty:dirty}; }
function mergeState(remote){
  var changed=false, r=mergeMap(rv,remote.review); rv=r.map; changed=r.changed; if(r.dirty) stateDirty=true;
  Object.keys(rv).forEach(function(k){ if(k.indexOf('expression:')===0){ var n='phrase:'+k.slice(11); if(!rv[n]) rv[n]=rv[k]; delete rv[k]; changed=true; stateDirty=true; } });
  var m=remote.rvMeta; if(m&&m.day&&(!rvMeta.day||m.day>rvMeta.day||(m.day===rvMeta.day&&(m.newCount||0)>(rvMeta.newCount||0)))){ rvMeta=m; changed=true; }
  var x=remote.extra||{};
  if((x.qzBest||0)>(extra.qzBest||0)){ extra.qzBest=x.qzBest; changed=true; } else if((extra.qzBest||0)>(x.qzBest||0)) stateDirty=true;
  ['stars','wrote'].forEach(function(n){ var o=mergeMap(extra[n],x[n]); extra[n]=o.map; if(o.changed) changed=true; if(o.dirty) stateDirty=true; });
  if(x.goal&&(!extra.goal||(x.goal.t||0)>(extra.goal.t||0))){ extra.goal=x.goal; changed=true; } else if(extra.goal&&(!x.goal||(extra.goal.t||0)>(x.goal.t||0))) stateDirty=true;
  if(changed){ kvSet('review',rv); kvSet('rvMeta',rvMeta); kvSet('extra',extra); }
  if(stateDirty) saveStateSoon();
}
function saveStateSoon(ms){ stateDirty=true; kvSet('stateDirty',true); clearTimeout(stateTimer); stateTimer=setTimeout(saveStateNow,ms==null?4000:ms); }
function saveStateNow(){ if(!stateDirty||!cfg.url||server.version<6) return Promise.resolve();
  return rawCall('saveState',[{review:rv,rvMeta:rvMeta,extra:extra,savedAt:Date.now()}]).then(function(){ stateDirty=false; kvSet('stateDirty',false); },function(){}); }
document.addEventListener('visibilitychange',function(){ if(document.hidden&&stateDirty) saveStateNow(); });

/* ---------- forms quiz: en/ett, plurals, verb and adjective forms ---------- */
function genders(){
  var g={}; function add(k,a,n){ var o=g[k]||(g[k]={en:0,ett:0}); o[a]+=n||1; }
  var wk=wordKeys();
  entries.forEach(function(e){
    if(e.type==='word'&&e.forms){ var m=/^\s*(en|ett)\s+/i.exec(e.forms); if(m) add(key(e.sv),m[1].toLowerCase(),2); }
    if(e.type!=='word'){ var t=toks(e.sv); for(var i=0;i<t.length-1;i++) if((t[i]==='en'||t[i]==='ett')&&wk[t[i+1]]&&t[i+1]!=='en'&&t[i+1]!=='ett') add(t[i+1],t[i]); }
  });
  var out=[]; Object.keys(g).forEach(function(k){ var o=g[k], w=wk[k]; if(w&&o.en!==o.ett) out.push({kind:'gender',w:w,a:o.en>o.ett?'en':'ett'}); });
  return out;
}
function formItems(){
  var out=genders();
  entries.forEach(function(e){ if(e.type!=='word'||!e.forms) return; var f=e.forms.split(/\s*,\s*/), b=e.sv.replace(/^att\s+/,'');
    if((e.pos==='noun'||/^(en|ett)\s/.test(e.forms))&&f[1]) out.push({kind:'type',w:e,a:f[1],q:'två ___',ask:'Plural of '+(f[0]||b)});
    else if(e.pos==='verb'&&f.length===3){ var j=Math.floor(Math.random()*3); out.push({kind:'type',w:e,a:f[j],q:['Jag ___ nu.','I går ___ jag.','Jag har ___.'][j],ask:['Present','Past','After “har”'][j]+' of att '+b}); }
    else if(e.pos==='adjective'&&f.length===2){ var k=Math.floor(Math.random()*2); out.push({kind:'type',w:e,a:f[k],q:['ett ___ hus','två ___ hus'][k],ask:(k?'Plural':'With ett words')+': '+b}); }
  });
  return out;
}
var qz=null;
function startQuiz(){ var items=shuffle(formItems()).slice(0,15); if(!items.length){ toast('Add forms to your words first'); return; } qz={items:items,i:0,right:0,picked:null,typed:null}; go('quiz'); renderQuiz(); }
function renderQuiz(){
  var q=qz; $('qzBar').style.width=(100*q.i/q.items.length)+'%';
  if(q.i>=q.items.length){
    var pct=Math.round(100*q.right/q.items.length); if(pct>(extra.qzBest||0)){ extra.qzBest=pct; kvSet('extra',extra); saveStateSoon(0); }
    $('qzCount').textContent='Forms quiz';
    $('qzCard').innerHTML='<div class="typ">Finished</div><div class="front">'+q.right+' / '+q.items.length+'</div><div class="sub">'+(pct>=80?'Utmärkt!':pct>=50?'Bra jobbat!':'Keep practising!')+'</div>';
    $('qzBtns').innerHTML='<button class="go" id="qzClose">Done</button>'; return;
  }
  var it=q.items[q.i], h; $('qzCount').textContent='Forms quiz · '+(q.i+1)+' of '+q.items.length;
  if(it.kind==='gender'){
    h='<div class="typ">En or ett?</div><div class="front">'+esc(it.w.sv)+'</div>'+(it.w.en?'<div class="sub">'+esc(it.w.en)+'</div>':'');
    h+='<div class="qz-opts">'+['en','ett'].map(function(a){ var c=''; if(q.picked){ if(a===it.a) c='right'; else if(a===q.picked) c='wrong'; } return '<button data-a="'+a+'" class="'+c+'">'+a+'</button>'; }).join('')+'</div>';
    if(q.picked) h+='<div class="verdict '+(q.picked===it.a?'ok':'no')+'" style="margin-top:16px">'+(q.picked===it.a?'Right!':'It’s '+it.a)+' · '+esc(it.a+' '+it.w.sv)+'</div>';
    $('qzBtns').innerHTML=q.picked?'<button class="go" id="qzNext">Next</button>':'';
  } else {
    h='<div class="typ">'+esc(it.ask)+'</div><div class="cl">'+esc(it.q).replace('___','<span class="gap">'+(q.typed!=null?esc(it.a):'&nbsp;')+'</span>')+'</div><div class="sub">'+esc(it.w.sv)+' · '+esc(it.w.en)+'</div>';
    if(q.typed==null){ h+='<div class="typebox"><input id="qzIn" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"><div class="keys" id="qzKeys"><button data-k="å">å</button><button data-k="ä">ä</button><button data-k="ö">ö</button></div></div>';
      $('qzBtns').innerHTML='<button class="again" id="qzSkip">Show</button><button class="go" id="qzCheck">Check</button>'; }
    else { var ok=q.typed&&normAns(q.typed)===normAns(it.a); h+='<div class="back"><div class="verdict '+(ok?'ok':'no')+'">'+(ok?'Right!':'It’s '+esc(it.a))+'</div>'+(ok||!q.typed?'':'<div class="small">You wrote '+esc(q.typed)+'</div>')+'</div>';
      $('qzBtns').innerHTML='<button class="go" id="qzNext">Next</button>'; }
  }
  $('qzCard').innerHTML=h;
  if($('qzIn')){ var inp=$('qzIn'); setTimeout(function(){ inp.focus(); },50); inp.addEventListener('keydown',function(ev){ if(ev.key==='Enter') $('qzCheck').click(); }); typeKeys($('qzKeys'),function(){ return $('qzIn'); }); }
}
$('qzCard').addEventListener('click',function(ev){ var b=ev.target.closest('[data-a]'); if(!b||qz.picked) return; var it=qz.items[qz.i];
  qz.picked=b.dataset.a; if(qz.picked===it.a) qz.right++; renderQuiz(); speak(it.a+' '+it.w.sv); });
$('qzBtns').addEventListener('click',function(ev){ var b=ev.target.closest('button'); if(!b) return; var it=qz.items[qz.i];
  if(b.id==='qzCheck'){ var v=$('qzIn').value; if(!v.trim()){ $('qzIn').focus(); return; } qz.typed=v; if(normAns(v)===normAns(it.a)) qz.right++; renderQuiz(); speak(it.a); }
  else if(b.id==='qzSkip'){ qz.typed=''; renderQuiz(); speak(it.a); }
  else if(b.id==='qzNext'){ qz.i++; qz.picked=null; qz.typed=null; renderQuiz(); } else if(b.id==='qzClose') back(); });

/* ---------- progress ---------- */
var DAYS=14, selDay=null;
function addedStats(){
  var by={}; entries.forEach(function(e){ if(!e.added) return; var d=by[e.added]||(by[e.added]={word:0,phrase:0,sentence:0}); d[e.type]++; });
  function tot(d){ return d?d.word+d.phrase+d.sentence:0; }
  var days=[]; for(var i=DAYS-1;i>=0;i--){ var k=today(-i); days.push({day:k,c:by[k]||{word:0,phrase:0,sentence:0}}); }
  var week=0; for(var j=0;j<7;j++) week+=tot(by[today(-j)]);
  var streak=0, start=tot(by[today()])?0:1; for(var k2=start;k2<400;k2++){ if(tot(by[today(-k2)])) streak++; else break; }
  var tracked=entries.filter(function(e){return e.added;}).length;
  return {today:tot(by[today()]),week:week,streak:streak,days:days,tracked:tracked,tot:tot};
}
function dayLabel(k,short){ var d=new Date(k+'T12:00:00'); return short?d.toLocaleDateString('en-GB',{weekday:'narrow'}):d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}); }
function renderProgress(){
  var a=addedStats(), max=1; a.days.forEach(function(d){ max=Math.max(max,a.tot(d.c)); });
  $('pgSub').textContent=plural(entries.length,'entry','entries')+' in your dictionary';
  var h='<div class="stats"><div class="stat hl"><div class="n">'+a.today+'</div><div class="l">Added today</div></div>'+
    '<div class="stat"><div class="n">'+a.week+'</div><div class="l">Last 7 days</div></div>'+
    '<div class="stat"><div class="n">'+a.streak+'</div><div class="l">Day streak</div></div></div>';
  h+='<div class="sec">Added per day <span>last '+DAYS+' days</span></div><div class="card chart" id="chart"><div class="tip" id="tip"></div><div class="bars">'+
    a.days.map(function(d,i){ var t=a.tot(d.c), isT=i===DAYS-1;
      return '<div class="b'+(t?'':' zero')+(selDay===d.day?' sel':'')+'" data-i="'+i+'">'+((isT||selDay===d.day)&&t?'<em>'+t+'</em>':'')+'<i style="height:'+(t?Math.max(6,Math.round(100*t/max)):0)+'%"></i></div>'; }).join('')+
    '</div><div class="xlab">'+a.days.map(function(d,i){ return '<span>'+(i===DAYS-1?'Today':(i%2?'':dayLabel(d.day,true)))+'</span>'; }).join('')+'</div></div>';
  if(!a.tracked) h+='<p class="note" style="margin:8px 4px 0">Counting starts with the next entry you add. Older entries have no date.</p>';
  var all=uniq(entries), lv=[0,0,0,0]; all.forEach(function(e){ lv[level(e)]++; }); var tot=all.length||1, OP=[.22,.5,.75,1];
  h+='<div class="sec">How well you know them <span>'+plural(all.length,'entry','entries')+'</span></div><div class="card" style="padding:16px">'+
    '<div class="mdist">'+lv.map(function(n,i){ return n?'<i style="width:'+(100*n/tot)+'%;opacity:'+OP[i]+'" title="'+LEVEL_NAME[i]+'"></i>':''; }).join('')+'</div>'+
    '<div class="legend">'+lv.map(function(n,i){ return '<div><i style="opacity:'+OP[i]+'"></i>'+LEVEL_NAME[i]+'<b>'+n+'</b></div>'; }).join('')+'</div>'+
    '<p class="note" style="margin-top:12px">Learning: seen in practice. Known: right 3 times in a row. Mastered: right 5 times, spaced over weeks.</p></div>';
  var weak=all.filter(isWeak).length, stars=all.filter(starOn).length, wrote=Object.keys(extra.wrote||{}).length;
  h+='<div class="stats" style="margin-top:12px"><div class="stat"><div class="n">'+weak+'</div><div class="l">Weak words</div></div><div class="stat"><div class="n">'+stars+'</div><div class="l">Starred</div></div><div class="stat"><div class="n">'+wrote+'</div><div class="l">Own sentences</div></div></div>';
  $('progressBody').innerHTML=h;
}
$('progressBody').addEventListener('click',function(ev){ var b=ev.target.closest('.b'); if(!b) return;
  var a=addedStats(), d=a.days[+b.dataset.i]; selDay=selDay===d.day?null:d.day; renderProgress();
  if(selDay){ var t=$('tip'); t.style.display='block';
    t.textContent=(d.day===today()?'Today':dayLabel(d.day))+': '+plural(d.c.word,'word')+', '+plural(d.c.phrase,'phrase')+', '+plural(d.c.sentence,'sentence'); } });

/* ---------- word of the day ---------- */
function wordOfDay(){ var ws=entries.filter(function(e){return e.type==='word'&&e.en;}).sort(function(a,b){return coll.compare(a.sv,b.sv);}); if(!ws.length) return null;
  var d=today(), h=0; for(var i=0;i<d.length;i++) h=(h*31+d.charCodeAt(i))>>>0; return ws[h%ws.length]; }

/* ---------- suggested meaning (Google Translate through your script) ---------- */
var trCache={}, sugTimer=null;
function suggestMeaning(text,cb){ text=String(text||'').trim(); if(!text||!cfg.url||!navigator.onLine) return;
  if(trCache[text]!=null){ if(trCache[text]) cb(trCache[text]); return; }
  rawCall('translate',[text,'sv','en']).then(function(t){ t=String(t||'').trim(); trCache[text]=t.toLowerCase()===text.toLowerCase()?'':t; if(trCache[text]) cb(trCache[text]); },function(){}); }
function askSuggest(){ clearTimeout(sugTimer); var box=$('suggestBox'); box.innerHTML='';
  if($('en').value.trim()) return; var text=$('sv').value.trim(); if(text.length<2) return;
  sugTimer=setTimeout(function(){ suggestMeaning(text,function(t){ if($('sv').value.trim()!==text||$('en').value.trim()) return;
    box.innerHTML=ICON.link+'<span>Suggestion: <b>'+esc(t)+'</b> · <button class="use">Use</button></span>'; }); },700); }
$('suggestBox').addEventListener('click',function(ev){ if(!ev.target.closest('.use')) return; $('en').value=$('suggestBox').querySelector('b').textContent; grow($('en')); $('suggestBox').innerHTML=''; checkSyn(); });

/* ---------- spelling check (Swedish frequency list, top 30,000 words) ---------- */
var WORDS=null, wordsP=null, typoCache={};
function loadWords(){ if(wordsP) return wordsP;
  wordsP=fetch('sv-words.txt').then(function(r){ return r.text(); }).then(function(t){ WORDS=new Map(); var i=0;
    t.split('\n').forEach(function(w){ w=w.trim(); if(w&&w[0]!=='#') WORDS.set(w,i++); }); typoCache={}; }).catch(function(){ wordsP=null; });
  return wordsP; }
var DIA={a:['å','ä'],o:['ö'],'å':['a','ä'],'ä':['a','å'],'ö':['o']};
function suggestSpelling(w){
  if(!WORDS||w.length<3||/\d/.test(w)) return null; if(typoCache[w]!==undefined) return typoCache[w];
  var r=WORDS.get(w), best=null;
  if(r===undefined){
    var maxD=w.length>5?2:1, bestR=Infinity;
    WORDS.forEach(function(rank,cand){ if(rank>=bestR||Math.abs(cand.length-w.length)>maxD) return; if(lev(w,cand)<=maxD){ best=cand; bestR=rank; } });
  } else if(r>3000){
    var bestR2=r/10;
    for(var i=0;i<w.length;i++){ (DIA[w[i]]||[]).forEach(function(ch){ var c=w.slice(0,i)+ch+w.slice(i+1), cr=WORDS.get(c); if(cr!==undefined&&cr<bestR2){ best=c; bestR2=cr; } }); }
  }
  typoCache[w]=best; return best;
}
function matchCase(src,to){ return src[0]&&src[0]!==src[0].toLowerCase()?to[0].toUpperCase()+to.slice(1):to; }
function typoIn(text){ if(!WORDS) return null; var parts=String(text).split(/([^\p{L}\p{N}]+)/u), mine=wordKeys();
  for(var i=0;i<parts.length;i++){ var p=parts[i], l=p.toLowerCase(); if(!/^\p{L}+$/u.test(p)) continue;
    var s=suggestSpelling(l); if(s&&!(mine[l]&&mine[l].en&&!WORDS.has(s))){ return {from:p,to:matchCase(p,s),index:i,parts:parts}; } }
  return null; }
var typoMap={};
function typoOf(e){ return typoMap[e.type+':'+e.id]||null; }
function scanTypos(){ loadWords().then(function(){ if(!WORDS) return; typoMap={}; entries.forEach(function(e){ var t=typoIn(e.sv); if(t) typoMap[e.type+':'+e.id]=t; });
  if(top()==='main') renderPane(); }); }
function checkTypoForm(){ var box=$('typoBox'), t=typoIn($('sv').value);
  if(!t){ box.innerHTML=''; return; }
  box.innerHTML=ICON.warn+'<span>Spelling: did you mean <b>'+esc(t.to)+'</b> instead of “'+esc(t.from)+'”? <button id="fixTypo">Fix</button></span>'; }
$('typoBox').addEventListener('click',function(ev){ if(!ev.target.closest('#fixTypo')) return; var t=typoIn($('sv').value); if(!t) return;
  t.parts[t.index]=t.to; $('sv').value=t.parts.join(''); grow($('sv')); checkDup(); checkTypoForm(); askSuggest(); });

/* ---------- sheet upgrade (version 5 layout to version 6) ---------- */
function upgradeSheet(){
  if(!navigator.onLine){ toast('Upgrading needs internet'); return; }
  if(!confirm('Upgrade your Google Sheet to the new layout?\n\nA full backup copy is saved in your Google Drive first. Expressions becomes Phrases, Also-means is added to English, Section becomes Source, and tags become topics.')) return;
  toast('Upgrading your sheet…',8000);
  rawCall('upgradeSheet').then(function(r){ toast(r&&r.backup?'Done. A backup copy is in your Google Drive.':'Your sheet is up to date',4000); return refresh(); },
    function(err){ toast('Upgrade failed: '+err.message,5000); }).then(function(){ if(top()==='settings') renderUpgradeBox(); });
}

/* ---------- export ---------- */
var ORDER=['word','phrase','sentence'];
function rowsForExport(){ return entries.slice().sort(function(a,b){ return a.type===b.type?coll.compare(sortKey(a.sv),sortKey(b.sv)):ORDER.indexOf(a.type)-ORDER.indexOf(b.type); }); }
$('exportCsv').addEventListener('click',function(){
  function c(v){ v=String(v==null?'':v); return /[",\n;]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }
  var lines=[['Type','Swedish','English','Word type','Forms','Topic','Memory note','Source','Added'].join(',')];
  rowsForExport().forEach(function(e){ lines.push([TYPE_NAME[e.type],e.sv,e.en,e.pos,e.forms,e.topics,e.note,e.source,e.added].map(c).join(',')); });
  var blob=new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}), a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download='ordbok-'+today()+'.csv'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1000);
  toast('Spreadsheet saved to your downloads');
});
$('exportPdf').addEventListener('click',function(){
  var rows=rowsForExport(), h='<h1>Ordbok</h1><div>'+plural(rows.length,'entry','entries')+' · '+today()+'</div>';
  [['word','Words'],['phrase','Phrases'],['sentence','Sentences']].forEach(function(t){ var rs=rows.filter(function(e){return e.type===t[0];}); if(!rs.length) return;
    h+='<h2>'+t[1]+' ('+rs.length+')</h2><table>'+rs.map(function(e){ return '<tr><td>'+esc(e.sv)+(e.forms?' <span class="f">'+esc(e.forms)+'</span>':'')+'</td><td>'+esc(e.en)+'</td></tr>'; }).join('')+'</table>'; });
  $('printArea').innerHTML=h; setTimeout(function(){ window.print(); },50);
});

/* ---------- themes ---------- */
var THEMES=[
  {id:'fjord',name:'Fjord',bg:'#f5f8fb',a:'linear-gradient(135deg,#1f5fae,#3a86d6)',ink:'#0e1b2a',meta:'#f5f8fb'},
  {id:'lingon',name:'Lingon',bg:'#fbf6ef',a:'linear-gradient(135deg,#b3243b,#d2485a)',ink:'#2b1b17',meta:'#fbf6ef'},
  {id:'norrsken',name:'Norrsken',bg:'#0a0e18',a:'linear-gradient(125deg,#1fbf86,#3f7cff 55%,#9a6bff)',ink:'#eef2fb',meta:'#0a0e18'},
  {id:'teal',name:'Deep Teal',bg:'#0a090c',a:'linear-gradient(135deg,#07393c,#2c666e)',ink:'#f0edee',meta:'#0a090c'}];
function curTheme(){ return localStorage.getItem('ordbok-theme')||'norrsken'; }
function renderThemes(){ $('themes').innerHTML=THEMES.map(function(t){
  return '<button class="theme'+(curTheme()===t.id?' on':'')+'" data-theme-id="'+t.id+'"><div class="sw" style="background:'+t.bg+'"><b style="background:'+t.ink+'"></b><u style="background:'+t.ink+'"></u><i style="background:'+t.a+'"></i></div><span>'+t.name+'</span></button>'; }).join(''); }
$('themes').addEventListener('click',function(ev){ var b=ev.target.closest('[data-theme-id]'); if(!b) return;
  var t=THEMES.filter(function(x){return x.id===b.dataset.themeId;})[0]; localStorage.setItem('ordbok-theme',t.id);
  document.documentElement.setAttribute('data-theme',t.id); var m=$('themeColor'); if(m) m.setAttribute('content',t.meta); renderThemes(); });
function renderGoalSeg(){ $('goalSeg').innerHTML=[3,5,10,20].map(function(n){ return '<button data-n="'+n+'"'+(goal()===n?' class="on"':'')+'>'+n+'</button>'; }).join(''); }
$('goalSeg').addEventListener('click',function(ev){ var b=ev.target.closest('[data-n]'); if(!b) return; extra.goal={n:+b.dataset.n,t:Date.now()}; kvSet('extra',extra); saveStateSoon(); renderGoalSeg(); });

/* ---------- settings ---------- */
function openSettings(){ $('url').value=cfg.url||''; $('key').value=cfg.key||''; setMsg(''); voiceInfo(); renderThemes(); renderGoalSeg(); renderUpgradeBox(); go('settings'); }
function renderUpgradeBox(){ var b=$('upgradeBox');
  if(cfg.url&&server.version<6) b.innerHTML='<div class="alert" style="margin:0 0 4px">'+ICON.warn+'<span><b>Update Code.gs in your sheet</b> to the new version, then redeploy (Manage deployments > Edit > New version).</span></div>';
  else if(server.needsUpgrade) b.innerHTML='<div class="alert info" style="margin:0 0 4px">'+ICON.bulb+'<span><b>Upgrade your sheet</b> to the new layout. A backup copy is made first.</span><button id="upNow2">Upgrade</button></div>';
  else b.innerHTML=''; }
$('upgradeBox').addEventListener('click',function(ev){ if(ev.target.closest('#upNow2')) upgradeSheet(); });
function voiceInfo(){ pickVoice(); $('voiceInfo').textContent=svVoice?'Swedish voice: '+svVoice.name:(voicesSeen?'No Swedish voice found. Install one in your phone’s Settings > Text-to-speech > Install voice data > Svenska.':'Uses your phone’s built-in Swedish voice. No audio is stored.'); }
function setMsg(m,bad){ $('setMsg').textContent=m; $('setMsg').style.color=bad?'var(--bad)':'var(--muted)'; if(m) $('setMsg').scrollIntoView({block:'center'}); }
$('testVoice').addEventListener('click',function(){ speak('Hej, hur mår du?'); setTimeout(voiceInfo,500); });
$('connect').addEventListener('click',function(){
  var url=$('url').value.trim(), k=$('key').value.trim();
  if(document.activeElement) document.activeElement.blur();
  if(!url){ setMsg('The link box is empty. In Apps Script tap Deploy > Manage deployments, copy the Web app URL, and paste it here.',true); return; }
  if(!/^https:\/\/script\.google\.com\/.*macros\/s\/[^\/]+\/exec\/?$/.test(url)){ setMsg(/github/.test(url)?'This needs the Google Apps Script link, not the GitHub one.':'That link should start with https://script.google.com/macros/s/ and end with /exec',true); return; }
  if(!k){ setMsg('Enter your secret key',true); return; }
  var oldCfg=cfg; cfg={url:url.replace(/\/$/,''),key:k}; setMsg('Connecting…'); $('connect').disabled=true;
  rawCall('getData').then(function(d){ localStorage.setItem('ordbok-cfg',JSON.stringify(cfg)); setData(d); setMsg(''); toast('Connected: '+d.entries.length+' entries'); sync(); back(); },
    function(err){ cfg=oldCfg; setMsg('Could not connect. '+(err.offline?'No internet.':err.message),true); })
    .then(function(){ $('connect').disabled=false; });
});
$('key').addEventListener('keydown',function(ev){ if(ev.key==='Enter') $('connect').click(); });

/* ---------- start ---------- */
history.replaceState({d:1},''); show('main');
openDB().then(function(){ return Promise.all([kvGet('data'),kvGet('queue'),kvGet('review'),kvGet('rvMeta'),kvGet('extra'),kvGet('stateDirty')]); }).then(function(r){
  extra=r[4]||{}; stateDirty=!!r[5];
  var d=r[0]||{entries:[]};
  queue=(r[1]||[]).map(function(op){ if(op.args&&op.args[0]&&typeof op.args[0]==='object') normEntry(op.args[0]); if(op.args&&op.args[1]==='expression') op.args[1]='phrase'; return op; });
  rv=r[2]||{}; rvMeta=r[3]||{};
  var moved=false; Object.keys(rv).forEach(function(k){ if(k.indexOf('expression:')===0){ var n='phrase:'+k.slice(11); if(!rv[n]) rv[n]=rv[k]; delete rv[k]; moved=true; } });
  if(moved){ kvSet('review',rv); stateDirty=true; }
  var secs=null; if(d.sections){ secs={}; d.sections.forEach(function(s){ secs[s.id]=s.name; }); }
  entries=(d.entries||[]).map(function(e){ return normEntry(e,secs); });
  if(d.topics) topicList=d.topics; if(d.server) server=d.server;
  refreshAll(); scanTypos();
  if(cfg.url) refresh().catch(function(err){ toast(err.offline?'Offline: showing your saved copy':err.message,3500); });
  else openSettings();
});
document.addEventListener('visibilitychange',function(){ if(!document.hidden&&cfg.url&&top()==='main') refresh().catch(function(){}); });
if('serviceWorker' in navigator&&location.protocol==='https:') navigator.serviceWorker.register('sw.js');
})();
