/* ShikboLab অ্যাডভান্সড ল্যাব ইঞ্জিন (advanced/js/engine.js)
   নতুন ল্যাবগুলোর জন্য আলাদা, স্বাধীন ইঞ্জিন। পুরনো অধ্যায়ের ল্যাব (lab-stage.js) এটা ব্যবহার করে না।
   প্রতিটি পরীক্ষা: AL.reg({id,subj,title,en,obj,equip,steps,explain,quiz,mount(ws,api)})
   অগ্রগতি ব্রাউজারের localStorage-এ থাকে (কোনো সার্ভার নেই)। */
(function(){
 'use strict';
 var KEY='sl_adv_v1',d=document;
 var SUBJ={chem:{n:'রসায়ন',en:'Chemistry',c:'#2dd4bf',ic:'flask',page:'chemistry.html'},bio:{n:'জীববিজ্ঞান',en:'Biology',c:'#4ade80',ic:'dna',page:'biology.html'},phys:{n:'পদার্থবিজ্ঞান',en:'Physics',c:'#60a5fa',ic:'atom',page:'physics.html'},math:{n:'গণিত',en:'Mathematics',c:'#fbbf24',ic:'pi',page:'math.html'},draw:{n:'বৈজ্ঞানিক আঁকা স্টুডিও',en:'Scientific Drawing Studio',c:'#f472b6',ic:'pen',page:'drawing.html'}};
 var REG=[];
 /* ---------- তালা: প্ল্যান ছাড়া শুধু FREE_IDS খোলা (ব্রাউজারের তালা; প্ল্যান সার্ভারে যাচাই হয় লগইনের সময়) ---------- */
 var FREE_IDS=['onion-cell'];
 function planOn(){try{if(+localStorage.getItem('sl_admin_until')>Date.now())return true;var x=JSON.parse(localStorage.getItem('sl_demo_v1')||'null'),a=x&&x.ses&&x.acc&&x.acc[x.ses];if(!a||a.suspended)return false;var n=Date.now();return (a.paidUntil||0)>n||(a.compUntil||0)>n;}catch(e){return false;}}
 /* ক্লাস অনুযায়ী তালা: একাদশ-দ্বাদশের (১ম/২য় পত্র) ল্যাব শুধু ১১–১২-এর প্ল্যানে, নবম-দশমের বইয়ের ব্যবহারিক শুধু ৯–১০-এর প্ল্যানে।
    সাধারণ ইন্টারেক্টিভ টুল (পর্যায় সারণি, গ্রাফ, আঁকা স্টুডিও ইত্যাদি) যেকোনো চালু প্ল্যানে খোলে। ডেমো/ফুল/অ্যাডমিন অ্যাকাউন্টে সব খোলা। */
 var C910_IDS=['cheek-cell','stomata-count','root-mitosis','potato-osmosis','food-tests','flame-test','salt-analysis','vernier-screw','glass-slab','hookes-law'];
 var BAND_NAME={c6:'৬ষ্ঠ শ্রেণি',c7:'৭ম শ্রেণি',c8:'৮ম শ্রেণি',c910:'৯–১০ শ্রেণি',c1112:'১১–১২ শ্রেণি'};
 function me(){try{var x=JSON.parse(localStorage.getItem('sl_demo_v1')||'null');return x&&x.ses&&x.acc&&x.acc[x.ses]||null;}catch(e){return null;}}
 function labBand(id){if(C910_IDS.indexOf(id)>-1)return 'c910';for(var i=0;i<REG.length;i++)if(REG[i].id===id)return /পত্র/.test(REG[i].grp||'')?'c1112':'';return '';}
 function myBands(a){return a&&a.bands&&a.bands.length?a.bands:['c910'];}
 function locked(id){if(FREE_IDS.indexOf(id)>-1)return false;if(!planOn())return true;
  try{if(+localStorage.getItem('sl_admin_until')>Date.now())return false;}catch(e){}
  var a=me(),n=Date.now();if(!a)return true;if((a.compUntil||0)>n&&!((a.paidUntil||0)>n))return false;
  var b=labBand(id);return !!b&&myBands(a).indexOf(b)<0;}
 function lockWhy(id){var a=me(),b=labBand(id);if(planOn()&&a&&b&&myBands(a).indexOf(b)<0)return 'এই ল্যাবটি <b>'+BAND_NAME[b]+'</b>-এর। তোমার প্ল্যানে আছে '+myBands(a).map(function(x){return BAND_NAME[x]||x;}).join(', ')+'। এই ক্লাসের ল্যাব খুলতে প্ল্যানে ক্লাসটা যোগ করো।';return 'এই হাতে-কলমে ল্যাবটি প্ল্যানের অন্তর্ভুক্ত। প্ল্যান নিলে তোমার ক্লাসের সব অ্যাডভান্সড ল্যাব খুলে যাবে।';}
 function lockView(host,e){var loggedIn=false;try{var x=JSON.parse(localStorage.getItem('sl_demo_v1')||'null');loggedIn=!!(x&&x.ses);}catch(_){}
  host.innerHTML='<div class="adv-card" style="text-align:center;padding:28px 18px"><div style="font-size:46px">🔒</div><h2 style="margin:6px 0">'+e.title.replace(/<[^>]+>/g,'')+'</h2>'+(e.en?'<p class="fm" style="margin:0 0 10px">'+esc(e.en)+'</p>':'')
  +'<p>'+lockWhy(e.id)+'</p>'
  +((e.obj||[]).length?'<div style="text-align:left;max-width:520px;margin:12px auto"><b>এই ল্যাবে যা শিখবে:</b><ul>'+e.obj.map(function(o){return '<li>'+o+'</li>';}).join('')+'</ul></div>':'')
  +'<p style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:14px 0 6px"><a class="adv-btn" href="../plans.html" style="background:#ffd166;color:#1f2937;padding:10px 18px;border-radius:12px;font-weight:700;text-decoration:none">প্ল্যান দেখো</a>'
  +(loggedIn?'<a class="adv-btn" href="../account.html#pay" style="background:#2a9d8f;color:#fff;padding:10px 18px;border-radius:12px;font-weight:700;text-decoration:none">প্ল্যান নাও</a>':'<a class="adv-btn" href="../account.html#login" style="background:#2a9d8f;color:#fff;padding:10px 18px;border-radius:12px;font-weight:700;text-decoration:none">লগইন করো</a>')+'</p>'
  +'<p class="adv-empty" style="margin-top:12px">ফ্রিতে চেষ্টা করো: <a href="biology.html#onion-cell" style="color:#ffd166">পেঁয়াজের ত্বককোষ পর্যবেক্ষণ</a></p></div>';}
 /* পাশের তালিকায় দল সাজানো: দলহীন আগে, তারপর অন্য দল, তারপর ১ম পত্র ও ২য় পত্রের অধ্যায় ক্রমানুসারে */
 function grpKey(g){if(!g)return 0;var d=function(t){return +String(t).replace(/[০-৯]/g,function(c){return '০১২৩৪৫৬৭৮৯'.indexOf(c);});},pm=g.match(/([০-৯\d]+)\S*\s*পত্র/),cm=g.match(/অধ্যায়\s*([০-৯\d]+)/);if(!pm)return 1;return 1000+d(pm[1])*100+(cm?d(cm[1]):99);}
 function bn(n){return String(n).replace(/\d/g,function(x){return '০১২৩৪৫৬৭৮৯'[x];});}
 function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
 function load(){try{var s=JSON.parse(localStorage.getItem(KEY));if(s&&typeof s==='object')return {recent:s.recent||[],done:s.done||{},notes:s.notes||{},steps:s.steps||{},score:s.score||{}};}catch(e){}return {recent:[],done:{},notes:{},steps:{},score:{}};}
 function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}}
 function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
 function ico(n){return window.SLI?SLI(n):'';}
 var AL={SUBJ:SUBJ,REG:REG,locked:locked,planOn:planOn,FREE_IDS:FREE_IDS,bn:bn,esc:esc,load:load,save:save,shuffle:shuffle,
  reg:function(e){REG.push(e);},
  bySubj:function(s){return REG.filter(function(e){return e.subj===s;});},
  fx:function(v,dg){return bn((+v).toFixed(dg)).replace('-','−');}};
 window.AL=AL;

 /* ক্যানভাসে পয়েন্টার: CSS আকার থেকে ক্যানভাসের নিজস্ব স্থানাঙ্কে */
 AL.pos=function(cv,e){var r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height};};
 AL.ptr=function(cv,h){var down=false;
  cv.addEventListener('pointerdown',function(e){down=true;try{cv.setPointerCapture(e.pointerId);}catch(_){ }var p=AL.pos(cv,e);h.down&&h.down(p,e);e.preventDefault();});
  cv.addEventListener('pointermove',function(e){var p=AL.pos(cv,e);if(down)h.drag&&h.drag(p,e);h.move&&h.move(p,e);});
  ['pointerup','pointercancel'].forEach(function(t){cv.addEventListener(t,function(e){if(!down)return;down=false;h.up&&h.up(AL.pos(cv,e),e);});});};
 AL.loop=function(cv,fn){var t0=performance.now(),last=t0;(function f(now){if(!cv.isConnected)return;var dt=Math.min(0.1,(now-last)/1000);last=now;fn((now-t0)/1000,dt);requestAnimationFrame(f);})(t0);};
 AL.T=function(x,s,X,Y,col,sz,al,wt){x.fillStyle=col||'#e6edf5';x.font=(wt||'600')+' '+(sz||14)+'px "Hind Siliguri",system-ui,sans-serif';x.textAlign=al||'left';x.fillText(s,X,Y);x.textAlign='left';};

 /* ---------- পরীক্ষার পেজ ---------- */
 function renderExp(host,e,listUpd){
  var st=load(),doneSteps=(st.steps[e.id]||[]).slice(),quizOk=st.score[e.id]!=null&&st.score[e.id]>=0.6;
  st.recent=[e.id].concat(st.recent.filter(function(x){return x!==e.id;})).slice(0,8);save(st);
  var steps=e.steps||[];
  host.innerHTML='<article class="adv-exp">'+
   '<div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><h2>'+e.title+'</h2><span class="en">'+esc(e.en||'')+'</span><span class="adv-badge" id="xb"></span></div>'+
   '<div class="adv-meta"><div class="adv-card"><h4>'+ico('target')+' শেখার উদ্দেশ্য</h4><ul>'+(e.obj||[]).map(function(o){return '<li>'+o+'</li>';}).join('')+'</ul></div>'+
   '<div class="adv-card"><h4>'+ico('flask')+' ভার্চুয়াল যন্ত্রপাতি</h4><ul>'+(e.equip||[]).map(function(o){return '<li>'+o+'</li>';}).join('')+'</ul></div></div>'+
   '<div class="adv-main"><div class="adv-card adv-ws" id="xws"></div><aside class="adv-card adv-steps"><h4 style="margin:0;color:#ffd166">'+ico('check')+' ধাপসমূহ</h4><ol id="xst"></ol><div class="adv-fb info" id="xfb" role="status" aria-live="polite">শুরু করো: প্রথম ধাপটি নিজে করো।</div></aside></div>'+
   '<div class="adv-card adv-sec"><h3>'+ico('chart')+' ফলাফল</h3><div id="xres" class="adv-empty">পরীক্ষা চালালে ফল এখানে দেখাবে।</div></div>'+
   '<div class="adv-card adv-sec"><h3>'+ico('bulb')+' বৈজ্ঞানিক ব্যাখ্যা</h3><div>'+(e.explain||'')+'</div></div>'+
   '<div class="adv-card adv-sec"><h3>'+ico('book')+' পর্যবেক্ষণ খাতা</h3><textarea class="adv-ta" id="xnote" aria-label="পর্যবেক্ষণ খাতা" placeholder="নিজের পর্যবেক্ষণ লেখো। স্বয়ংক্রিয়ভাবে এই ব্রাউজারে সংরক্ষিত হয়।"></textarea><div class="adv-ctl"><button class="adv-btn" id="xnclr" type="button">খাতা মুছো</button><span class="adv-empty" id="xns"></span></div></div>'+
   '<div class="adv-card adv-sec"><h3>'+ico('quiz')+' জ্ঞান যাচাই</h3><div id="xq"></div><div id="xqs" class="adv-empty"></div></div></article>';
  var $=function(i){return d.getElementById(i);};
  function paintSteps(){var first=-1;$('xst').innerHTML=steps.map(function(s,i){var ok=doneSteps.indexOf(i)>=0;if(!ok&&first<0)first=i;return '<li class="'+(ok?'ok':i===first?'cur':'')+'">'+s+'</li>';}).join('');
   var all=steps.every(function(s,i){return doneSteps.indexOf(i)>=0;}),fin=all&&quizOk;$('xb').className='adv-badge'+(fin?' done':'');$('xb').innerHTML=fin?'✓ সম্পন্ন':'ধাপ '+bn(doneSteps.length)+'/'+bn(steps.length)+(quizOk?' · কুইজ ✓':'');
   var s2=load();if(fin&&!s2.done[e.id]){s2.done[e.id]=Date.now();save(s2);}if(listUpd)listUpd();}
  var api={
   done:function(i,msg){if(doneSteps.indexOf(i)<0){doneSteps.push(i);var s2=load();s2.steps[e.id]=doneSteps;save(s2);paintSteps();}if(msg)api.say(msg,'ok');},
   isDone:function(i){return doneSteps.indexOf(i)>=0;},
   reset:function(){doneSteps=[];var s2=load();s2.steps[e.id]=[];delete s2.done[e.id];save(s2);paintSteps();},
   say:function(html,kind){var f=$('xfb');if(!f)return;f.className='adv-fb '+(kind||'info');f.innerHTML=html;},
   result:function(html){var r=$('xres');if(r){r.className='';r.innerHTML=html;}},
   note:function(t){var n=$('xnote');if(!n)return;n.value=(n.value?n.value+'\n':'')+'• '+t;n.dispatchEvent(new Event('input'));},
   cv:function(w,h,label){var c=d.createElement('canvas');c.width=w;c.height=h;c.className='adv-cv';c.setAttribute('role','img');c.setAttribute('aria-label',label||e.title);$('xws').appendChild(c);return c;},
   el:function(html,tag){var x=d.createElement(tag||'div');x.innerHTML=html;$('xws').appendChild(x);return x;},
   ws:function(){return $('xws');}
  };
  var nt=$('xnote');nt.value=load().notes[e.id]||'';var tm;nt.addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(function(){var s2=load();if(nt.value.trim())s2.notes[e.id]=nt.value;else delete s2.notes[e.id];save(s2);$('xns').textContent='সংরক্ষিত ✓';},400);});
  $('xnclr').onclick=function(){nt.value='';nt.dispatchEvent(new Event('input'));};
  var Q=e.quiz||[],got=0,ans=0;
  $('xq').innerHTML=Q.map(function(q,qi){return '<div class="adv-q" data-q="'+qi+'"><p>'+bn(qi+1)+'. '+q[0]+'</p>'+shuffle([0].concat(q[2].map(function(_,k){return k+1;}))).map(function(k){return '<button type="button" class="adv-opt" data-k="'+k+'">'+(k?q[2][k-1]:q[1])+'</button>';}).join('')+'<div class="adv-empty" hidden>'+(q[3]||'')+'</div></div>';}).join('');
  $('xq').onclick=function(ev){var b=ev.target.closest('.adv-opt');if(!b)return;var box=b.parentNode;if(box.dataset.a)return;box.dataset.a=1;ans++;var ok=b.dataset.k==='0';if(ok)got++;else b.classList.add('no');box.querySelector('[data-k="0"]').classList.add('ok');box.querySelector('[hidden]').hidden=false;
   if(ans===Q.length){var sc=got/Q.length,s2=load();s2.score[e.id]=Math.max(s2.score[e.id]||0,sc);save(s2);quizOk=s2.score[e.id]>=0.6;$('xqs').innerHTML='স্কোর: <b>'+bn(got)+'/'+bn(Q.length)+'</b> '+(sc>=0.6?'✅ পাস':'— ৬০% লাগবে, আবার চেষ্টা করো (পেজ রিফ্রেশ)');paintSteps();}};
  paintSteps();
  try{e.mount($('xws'),api);}catch(err){$('xws').innerHTML='<p>⚠️ ল্যাবটি চালু করা যায়নি: '+esc(err.message)+'</p>';if(window.console)console.error(err);}
 }

 /* ---------- বিষয়ের পেজ (বাম তালিকা + ডানে পরীক্ষা) ---------- */
 AL.subjectPage=function(subj){
  var list=d.getElementById('advList'),main=d.getElementById('advMain'),ex=AL.bySubj(subj);
  function upd(){var st=load(),cur=decodeURIComponent(location.hash.slice(1));var grs=[],gm={};ex.forEach(function(e){var g=e.grp||'';if(!gm[g]){gm[g]=[];grs.push(g);}gm[g].push(e);});grs.sort(function(p,q){return grpKey(p)-grpKey(q);});list.innerHTML='<h4 style="margin:4px 8px 8px;color:#ffd166">'+SUBJ[subj].n+' · '+bn(ex.length)+'টি</h4>'+grs.map(function(g){return (grs.length>1?'<div class="adv-grp">'+(g?esc(g):'সাধারণ ইন্টারেক্টিভ ল্যাব')+'</div>':'')+gm[g].map(function(e){var dn=st.done[e.id],sp=(st.steps[e.id]||[]).length;return '<a href="#'+e.id+'"'+(e.id===cur?' aria-current="true"':'')+'>'+e.title.replace(/<[^>]+>/g,'')+'<span class="st">'+(locked(e.id)?'🔒':dn?'✅':sp?'⏳':'')+'</span></a>';}).join('');}).join('');}
  function go(){var id=decodeURIComponent(location.hash.slice(1)),e=ex.filter(function(q){return q.id===id;})[0]||ex.filter(function(q){return !locked(q.id);})[0]||ex[0];if(!e){main.innerHTML='<p>এখনো কোনো পরীক্ষা নেই।</p>';return;}
   if(location.hash.slice(1)!==e.id)history.replaceState(null,'','#'+e.id);if(locked(e.id)){lockView(main,e);upd();if(id)main.scrollIntoView({block:'start'});return;}renderExp(main,e,upd);upd();if(id)main.scrollIntoView({block:'start'});}
  window.addEventListener('hashchange',go);go();
 };

 /* ---------- ড্যাশবোর্ড ---------- */
 AL.dashboard=function(host){
  var st=load(),all=REG,byId={};all.forEach(function(e){byId[e.id]=e;});
  var doneN=all.filter(function(e){return st.done[e.id];}).length;
  function link(e){return SUBJ[e.subj].page+'#'+e.id;}
  var h=(planOn()?'':'<div class="adv-card" style="margin-bottom:14px;border:2px solid #ffd166"><b>🔒 অ্যাডভান্সড ল্যাব প্ল্যানের অন্তর্ভুক্ত।</b> ফ্রিতে খোলা: <a href="biology.html#onion-cell" style="color:#ffd166">পেঁয়াজের ত্বককোষ পর্যবেক্ষণ</a>। সব ল্যাব খুলতে <a href="../plans.html" style="color:#ffd166">প্ল্যান নাও</a>।</div>')+'<div class="adv-card" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><b>মোট অগ্রগতি</b><span>'+bn(doneN)+' / '+bn(all.length)+' পরীক্ষা সম্পন্ন</span></div><div class="adv-bar"><i style="width:'+(all.length?doneN/all.length*100:0)+'%"></i></div></div>';
  h+='<div class="adv-grid">'+Object.keys(SUBJ).map(function(k){var s=SUBJ[k],ex=AL.bySubj(k),dn=ex.filter(function(e){return st.done[e.id];}).length;
   return '<a class="adv-card adv-subj" style="--c:'+s.c+'" href="'+s.page+'"><div class="ic">'+ico(s.ic)+'</div><h3>'+s.n+'</h3><p class="fm">'+s.en+'</p><p>'+bn(ex.length)+'টি পরীক্ষা · '+bn(dn)+'টি সম্পন্ন</p><div class="adv-bar"><i style="width:'+(ex.length?dn/ex.length*100:0)+'%"></i></div></a>';}).join('')+'</div>';
  var rec=st.recent.filter(function(id){return byId[id];});
  h+='<div class="adv-grid" style="margin-top:14px"><div class="adv-card"><h3 style="margin-top:0">'+ico('play')+' সম্প্রতি করা</h3>'+(rec.length?'<ul>'+rec.map(function(id){var e=byId[id];return '<li><a href="'+link(e)+'">'+e.title.replace(/<[^>]+>/g,'')+'</a> <span class="adv-empty">('+SUBJ[e.subj].n+')</span></li>';}).join('')+'</ul>':'<p class="adv-empty">এখনো কোনো পরীক্ষা খোলোনি।</p>')+'</div>';
  var dn=all.filter(function(e){return st.done[e.id];}).sort(function(a,b){return st.done[b.id]-st.done[a.id];});
  h+='<div class="adv-card"><h3 style="margin-top:0">'+ico('check')+' সম্পন্ন পরীক্ষা</h3>'+(dn.length?'<ul>'+dn.map(function(e){return '<li><a href="'+link(e)+'">'+e.title.replace(/<[^>]+>/g,'')+'</a> <span class="adv-empty">কুইজ '+bn(Math.round((st.score[e.id]||0)*100))+'%</span></li>';}).join('')+'</ul>':'<p class="adv-empty">সব ধাপ শেষ করে কুইজে ৬০% পেলে পরীক্ষা সম্পন্ন হয়।</p>')+'</div>';
  var nts=Object.keys(st.notes).filter(function(id){return byId[id];});
  h+='<div class="adv-card"><h3 style="margin-top:0">'+ico('book')+' সংরক্ষিত পর্যবেক্ষণ</h3>'+(nts.length?nts.map(function(id){return '<p style="margin:6px 0"><a href="'+link(byId[id])+'">'+byId[id].title.replace(/<[^>]+>/g,'')+'</a><br><span class="adv-empty">'+esc(st.notes[id].slice(0,120))+(st.notes[id].length>120?'…':'')+'</span></p>';}).join(''):'<p class="adv-empty">প্রতিটি পরীক্ষার "পর্যবেক্ষণ খাতায়" লেখা এখানে দেখাবে।</p>')+'</div></div>';
  h+='<div class="adv-card" style="margin-top:14px"><h3 style="margin-top:0">'+ico('layers')+' সব পরীক্ষা</h3>'+Object.keys(SUBJ).map(function(k){var ex=AL.bySubj(k);return ex.length?'<p style="margin:8px 0 4px;color:'+SUBJ[k].c+';font-weight:700">'+SUBJ[k].n+'</p><div class="adv-chips">'+ex.map(function(e){return '<a class="adv-btn" href="'+link(e)+'">'+(st.done[e.id]?'✅ ':'')+e.title.replace(/<[^>]+>/g,'')+'</a>';}).join('')+'</div>':'';}).join('')+
   '<div class="adv-ctl"><button class="adv-btn" id="advReset" type="button">অগ্রগতি মুছে ফেলো</button></div></div>';
  host.innerHTML=h;
  d.getElementById('advReset').onclick=function(){if(confirm('সব অ্যাডভান্সড ল্যাবের অগ্রগতি, স্কোর ও খাতা মুছে যাবে (শুধু এই ব্রাউজারে)। নিশ্চিত?')){localStorage.removeItem(KEY);AL.dashboard(host);}};
 };
})();
