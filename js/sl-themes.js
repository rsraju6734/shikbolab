/* ShikboLab থিম ও সেটিং (js/sl-themes.js): সব পেজে একই থিম, লেখার আকার, নড়াচড়া, আর ডানদিকের অ্যানিমেটেড সাইডবার মেনু।
   পছন্দ এই ব্রাউজারে (localStorage) থাকে; কেউ না বাছলে অ্যাডমিনের ঠিক করা ডিফল্ট (SL_CONTENT.site) চলে।
   <head>-এ লোড হয়, তাই পেজ আঁকার আগেই রং বসে যায়। বাইরের কোনো লাইব্রেরি নেই (CSP 'self')। */
(function(){
 'use strict';
 if(window.SLTheme)return;
 var T=[['space','🌌','মহাকাশ','#0b1030'],['dark','🌙','ডার্ক','#161b22'],['light','☀️','লাইট','#f6f3ea'],['ocean','🌊','সমুদ্র','#0a3d5c'],['forest','🌿','সবুজ বন','#0f3d2a'],['sunset','🌅','সূর্যাস্ত','#4a1d3a'],['grape','🍇','বেগুনি','#2e1a5c']];
 var d=document,h=d.documentElement,K='sl_theme',P=location.pathname;
 var adv=/\/advanced\//.test(P),admin=/admin\.html$/.test(P),B=/\/(chapters|advanced)\/[^\/]*$/.test(P)?'../':'';
 function ls(k){try{return localStorage.getItem(k);}catch(e){return null;}}
 function ok(v){for(var i=0;i<T.length;i++)if(T[i][0]===v)return true;return false;}
 /* অ্যাডমিন প্যানেলের "সাইট সেটিং" থেকে ঠিক করা ডিফল্ট */
 function def(k){var S=(window.SL_CONTENT&&window.SL_CONTENT.site)||{};var v=S.defaults&&S.defaults[k];return v==null?null:String(v);}
 function get(){var v=ls(K)||def('theme')||'';return ok(v)?v:'space';}
 function apply(v){
  /* অ্যাডভান্সড ল্যাবের পর্দা গাঢ় রঙের জন্য বানানো, তাই সেখানে লাইট থিমে গাঢ় (ডার্ক) রং দেখায় */
  var eff=(adv&&v==='light')?'dark':v;
  h.setAttribute('data-slt',eff);
  h.classList.toggle('slt-light',eff==='light');
  if(h.hasAttribute('data-sub'))h.classList.toggle('th-on',eff!=='light');   /* অধ্যায়ের পেজ (js/theme.js) */
  if(admin){try{localStorage.setItem('sl_admin_theme',eff==='light'?'light':'dark');}catch(e){}}
  var b=d.body;if(b&&b.classList.contains('sl-page')&&!admin)b.classList.toggle('sl-space',eff!=='light');
  var m=d.querySelector('meta[name=theme-color]');if(m){for(var i=0;i<T.length;i++)if(T[i][0]===eff)m.setAttribute('content',T[i][3]);}
  prefs();
 }
 /* লেখার আকার, নড়াচড়া কমানো, পটভূমির অ্যানিমেশন */
 function prefs(){
  var f=ls('sl_font')||def('font')||'m';['s','l','xl'].forEach(function(x){h.classList.toggle('slt-f'+x,f===x);});
  h.classList.toggle('slt-calm',(ls('sl_calm')||def('calm'))==='1');
  h.classList.toggle('slt-nobg',(ls('sl_bg_off')||def('bgoff'))==='1');
 }
 function set(v){if(!ok(v))return;try{localStorage.setItem(K,v);}catch(e){}apply(v);if(admin)location.reload();paint();}
 apply(get());
 /* ---------- থিম বোতাম ---------- */
 var box=null;
 function paint(){if(!box)return;var c=get();[].forEach.call(box.querySelectorAll('[data-t]'),function(x){var on=x.getAttribute('data-t')===c;x.setAttribute('aria-pressed',on?'true':'false');});}
 function el(t,c,txt){var e=d.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e;}
 function ui(){
  if(d.getElementById('slt-btn'))return;
  var w=el('div','slt-w');
  var bt=el('button','slt-btn','🎨');bt.type='button';bt.id='slt-btn';bt.setAttribute('aria-label','থিম বদলাও');bt.setAttribute('aria-expanded','false');
  box=el('div','slt-menu');box.hidden=true;box.setAttribute('role','group');box.setAttribute('aria-label','থিম');
  box.appendChild(el('b',null,'থিম বেছে নাও'));
  T.forEach(function(t){var o=el('button','slt-o');o.type='button';o.setAttribute('data-t',t[0]);
   var sw=el('i');sw.style.background=t[3];o.appendChild(sw);o.appendChild(d.createTextNode(t[1]+' '+t[2]));
   o.onclick=function(){set(t[0]);};box.appendChild(o);});
  if(adv)box.appendChild(el('small',null,'অ্যাডভান্সড ল্যাব সবসময় গাঢ় রঙে দেখায়।'));
  var more=el('a','slt-more','⚙️ আরও সেটিং (গতি, লেখা) →');more.href=B+'settings.html';box.appendChild(more);
  bt.onclick=function(){box.hidden=!box.hidden;bt.setAttribute('aria-expanded',box.hidden?'false':'true');};
  d.addEventListener('click',function(e){if(!box.hidden&&!w.contains(e.target)){box.hidden=true;bt.setAttribute('aria-expanded','false');}});
  w.appendChild(box);w.appendChild(bt);d.body.appendChild(w);paint();
  if(!admin)side();
 }
 /* ---------- অ্যানিমেটেড সাইডবার মেনু (ডানদিক থেকে আসে, চারপাশে আলোর রেখা ঘোরে) ---------- */
 function side(){
  var L=[['🏠','হোম','index.html'],['📚','বিষয় ও শ্রেণি','index.html#subjects'],['🧪','অ্যাডভান্সড ল্যাব','advanced/index.html'],['💳','প্ল্যান ও দাম','plans.html'],['👤','অ্যাকাউন্ট','account.html'],['⚙️','সেটিং','settings.html'],['📞','যোগাযোগ','contact.html'],['📜','শর্তাবলি','terms.html'],['🔐','গোপনীয়তা','privacy.html']];
  var mb=el('button','slt-mb');mb.type='button';mb.setAttribute('aria-label','মেনু খোলো');mb.setAttribute('aria-expanded','false');mb.innerHTML='<span></span><span></span><span></span>';
  var sh=el('div','slt-shade');
  var sb=el('nav','slt-side');sb.setAttribute('aria-label','সাইট মেনু');sb.setAttribute('aria-hidden','true');
  var bar=el('div','slt-sbar');bar.appendChild(el('i'));bar.appendChild(el('i'));bar.appendChild(el('i'));bar.appendChild(el('span',null,'ShikboLab মেনু'));
  var x=el('button','slt-x','✕');x.type='button';x.setAttribute('aria-label','মেনু বন্ধ করো');bar.appendChild(x);sb.appendChild(bar);
  var ul=el('div','slt-links');var here=(P.split('/').pop()||'index.html');
  L.forEach(function(l,i){var a=el('a');a.href=B+l[2];a.style.setProperty('--i',i);a.appendChild(el('b',null,l[0]));a.appendChild(el('span',null,l[1]));if(!B&&l[2]===here)a.setAttribute('aria-current','page');a.tabIndex=-1;ul.appendChild(a);});
  sb.appendChild(ul);
  var ft=el('div','slt-sfoot');ft.appendChild(el('small',null,'থিম: '));
  T.forEach(function(t){var o=el('button','slt-dot');o.type='button';o.title=t[2];o.setAttribute('aria-label','থিম: '+t[2]);o.style.background=t[3];o.onclick=function(){set(t[0]);};ft.appendChild(o);});
  sb.appendChild(ft);
  function open(on){sb.classList.toggle('on',on);sh.classList.toggle('on',on);mb.classList.toggle('on',on);mb.setAttribute('aria-expanded',on?'true':'false');sb.setAttribute('aria-hidden',on?'false':'true');
   [].forEach.call(ul.querySelectorAll('a'),function(a){a.tabIndex=on?0:-1;});if(on){var f=ul.querySelector('a');if(f)f.focus();}else mb.focus();}
  mb.onclick=function(){open(!sb.classList.contains('on'));};sh.onclick=function(){open(false);};x.onclick=function(){open(false);};
  d.addEventListener('keydown',function(e){if(e.key==='Escape'){if(sb.classList.contains('on'))open(false);else if(box&&!box.hidden){box.hidden=true;}}});
  d.body.appendChild(sh);d.body.appendChild(sb);d.body.appendChild(mb);
 }
 function ready(){if(/\/(lab|lesson|quiz)\.html$/.test(P))d.body.classList.add('slt-gen');apply(get());ui();}
 if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',ready);else ready();
 /* অন্য ট্যাবে বদলালে এখানেও বদলায় */
 window.addEventListener('storage',function(e){if(e.key===K||/^sl_(font|calm|bg_off)$/.test(e.key||'')){apply(get());paint();}});
 window.SLTheme={list:T,get:get,set:set,prefs:prefs,def:def};
})();
