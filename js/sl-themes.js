/* ShikboLab থিম (js/sl-themes.js): সব পেজে একই থিম। পছন্দ এই ব্রাউজারে (localStorage 'sl_theme') থাকে।
   <head>-এ লোড হয়, তাই পেজ আঁকার আগেই রং বসে যায় (ঝলক দেখা যায় না)। বাইরের কোনো লাইব্রেরি নেই (CSP 'self')। */
(function(){
 'use strict';
 if(window.SLTheme)return;
 var T=[['space','🌌','মহাকাশ','#0b1030'],['dark','🌙','ডার্ক','#161b22'],['light','☀️','লাইট','#f6f3ea'],['ocean','🌊','সমুদ্র','#0a3d5c'],['forest','🌿','সবুজ বন','#0f3d2a'],['sunset','🌅','সূর্যাস্ত','#4a1d3a'],['grape','🍇','বেগুনি','#2e1a5c']];
 var d=document,h=d.documentElement,K='sl_theme';
 var adv=/\/advanced\//.test(location.pathname),admin=/admin\.html$/.test(location.pathname);
 function ok(v){for(var i=0;i<T.length;i++)if(T[i][0]===v)return true;return false;}
 function get(){var v='';try{v=localStorage.getItem(K)||'';}catch(e){}return ok(v)?v:'space';}
 function apply(v){
  /* অ্যাডভান্সড ল্যাবের পর্দা গাঢ় রঙের জন্য বানানো, তাই সেখানে লাইট থিমে গাঢ় (ডার্ক) রং দেখায় */
  var eff=(adv&&v==='light')?'dark':v;
  h.setAttribute('data-slt',eff);
  h.classList.toggle('slt-light',eff==='light');
  if(h.hasAttribute('data-sub'))h.classList.toggle('th-on',eff!=='light');   /* অধ্যায়ের পেজ (js/theme.js) */
  if(admin){try{localStorage.setItem('sl_admin_theme',eff==='light'?'light':'dark');}catch(e){}}
  var b=d.body;if(b&&b.classList.contains('sl-page')&&!admin)b.classList.toggle('sl-space',eff!=='light');
  var m=d.querySelector('meta[name=theme-color]');if(m){for(var i=0;i<T.length;i++)if(T[i][0]===eff)m.setAttribute('content',T[i][3]);}
 }
 function set(v){if(!ok(v))return;try{localStorage.setItem(K,v);}catch(e){}apply(v);if(admin)location.reload();paint();}
 var cur=get();apply(cur);
 /* থিম বাছাইয়ের বোতাম (নিচে বাঁয়ে) */
 var box=null;
 function paint(){if(!box)return;var c=get();[].forEach.call(box.querySelectorAll('[data-t]'),function(x){var on=x.getAttribute('data-t')===c;x.setAttribute('aria-pressed',on?'true':'false');});}
 function ui(){
  if(d.getElementById('slt-btn'))return;
  var w=d.createElement('div');w.className='slt-w';
  var bt=d.createElement('button');bt.type='button';bt.id='slt-btn';bt.className='slt-btn';bt.setAttribute('aria-label','থিম বদলাও');bt.setAttribute('aria-expanded','false');bt.textContent='🎨';
  box=d.createElement('div');box.className='slt-menu';box.hidden=true;box.setAttribute('role','group');box.setAttribute('aria-label','থিম');
  var hd=d.createElement('b');hd.textContent='থিম বেছে নাও';box.appendChild(hd);
  T.forEach(function(t){var o=d.createElement('button');o.type='button';o.setAttribute('data-t',t[0]);o.className='slt-o';
   var sw=d.createElement('i');sw.style.background=t[3];o.appendChild(sw);o.appendChild(d.createTextNode(t[1]+' '+t[2]));
   o.onclick=function(){set(t[0]);};box.appendChild(o);});
  if(adv){var n=d.createElement('small');n.textContent='অ্যাডভান্সড ল্যাব সবসময় গাঢ় রঙে দেখায়।';box.appendChild(n);}
  bt.onclick=function(){box.hidden=!box.hidden;bt.setAttribute('aria-expanded',box.hidden?'false':'true');};
  d.addEventListener('click',function(e){if(!box.hidden&&!w.contains(e.target)){box.hidden=true;bt.setAttribute('aria-expanded','false');}});
  d.addEventListener('keydown',function(e){if(e.key==='Escape'&&!box.hidden){box.hidden=true;bt.setAttribute('aria-expanded','false');bt.focus();}});
  w.appendChild(box);w.appendChild(bt);d.body.appendChild(w);paint();
 }
 function ready(){if(/\/(lab|lesson|quiz)\.html$/.test(location.pathname))d.body.classList.add('slt-gen');apply(get());ui();}
 if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',ready);else ready();
 /* অন্য ট্যাবে থিম বদলালে এখানেও বদলায় */
 window.addEventListener('storage',function(e){if(e.key===K){apply(get());paint();}});
 window.SLTheme={list:T,get:get,set:set};
})();
