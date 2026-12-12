/* ShikboLab সেটিং পেজ (js/settings.js): থিম, ল্যাবের গতি (FPS), পটভূমি, নড়াচড়া, লেখার আকার, অ্যাকাউন্ট। সব localStorage-এ। */
(function(){
 'use strict';
 var d=document;function $(i){return d.getElementById(i);}
 function g(k){try{return localStorage.getItem(k);}catch(e){return null;}}
 function s(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}}
 function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
 function msg(t){var m=$('stMsg');m.textContent=t;m.style.display='block';setTimeout(function(){m.style.display='none';},3500);}
 function group(id,items,cur,on){var box=$(id);box.innerHTML=items.map(function(it){return '<button type="button" data-v="'+esc(it[0])+'" aria-pressed="'+(String(it[0])===String(cur())?'true':'false')+'">'+it[1]+(it[2]?'<small>'+it[2]+'</small>':'')+'</button>';}).join('');
  box.onclick=function(e){var b=e.target.closest('button');if(!b)return;on(b.getAttribute('data-v'));[].forEach.call(box.querySelectorAll('button'),function(x){x.setAttribute('aria-pressed',x===b?'true':'false');});};}
 /* থিম */
 var T=(window.SLTheme&&SLTheme.list)||[];
 group('stTheme',T.map(function(t){return [t[0],t[1]+' '+t[2]];}),function(){return window.SLTheme?SLTheme.get():'space';},function(v){if(window.SLTheme)SLTheme.set(v);msg('✅ থিম বদলানো হয়েছে');});
 /* গতি: js/lab-boost.js-এর sl_speed2 (০–৩) */
 var SP=[['0','🐢 খুব ধীর','২১ FPS · সবচেয়ে কম চাপ'],['1','🚶 ধীর','৩০ FPS · পুরোনো ফোনের জন্য'],['2','🚲 মাঝারি','৪৫ FPS · বেশিরভাগের জন্য ভালো'],['3','🚀 স্বাভাবিক','৬০ FPS · সবচেয়ে মসৃণ']];
 group('stSpeed',SP,function(){var v=g('sl_speed2');return v===null?(window.SLTheme&&SLTheme.def('speed'))||'2':v;},function(v){s('sl_speed2',v);msg('✅ ল্যাবের গতি সেভ হলো; অধ্যায় খুললে কাজ করবে');});
 /* পটভূমি ও নড়াচড়া */
 var bg=$('stBg'),cm=$('stCalm');bg.checked=g('sl_bg_off')!=='1';cm.checked=g('sl_calm')==='1';
 bg.onchange=function(){s('sl_bg_off',bg.checked?null:'1');if(window.SLTheme)SLTheme.prefs();msg(bg.checked?'✅ পটভূমির অ্যানিমেশন চালু':'✅ পটভূমির অ্যানিমেশন বন্ধ');};
 cm.onchange=function(){s('sl_calm',cm.checked?'1':null);if(window.SLTheme)SLTheme.prefs();msg('✅ সেভ হলো');};
 /* লেখার আকার */
 group('stFont',[['s','ছোট','৯০%'],['m','স্বাভাবিক','১০০%'],['l','বড়','১১৫%'],['xl','অনেক বড়','১৩০%']],function(){return g('sl_font')||'m';},function(v){s('sl_font',v==='m'?null:v);if(window.SLTheme)SLTheme.prefs();msg('✅ লেখার আকার বদলানো হয়েছে');});
 /* অ্যাকাউন্ট */
 function acc(){var SL=window.SL,a=SL&&SL.acc&&SL.acc(),box=$('stAcc');
  if(!a){box.innerHTML='<p>তুমি এখন লগইন করা নেই।</p><p style="display:flex;gap:10px;flex-wrap:wrap"><a class="slb o" href="account.html#login">🔑 লগইন</a><a class="slb s" href="account.html#signup">🆓 ফ্রি অ্যাকাউন্ট খোলো</a></p>';return;}
  var st=SL.status(a),P=(SL.cfg.PLANS[a.kind]||SL.cfg.PLANS.student),em=String(a.email||'').replace('@phone.sl','');
  box.innerHTML='<p><b>'+esc(a.name)+'</b> · '+esc(em)+'<br>'+esc(P.emoji+' '+P.name)+' · '+(st.state==='active'?'✅ চালু, '+SL.bn(st.left)+' দিন বাকি':st.state==='trial'?'🆓 ফ্রি অ্যাকাউন্ট':st.state==='suspended'?'🚫 বন্ধ':'⛔ মেয়াদ শেষ')+'</p>'
   +'<p style="display:flex;gap:10px;flex-wrap:wrap"><a class="slb o" href="account.html">👤 অ্যাকাউন্ট ও ডিভাইস</a><a class="slb s" href="account.html#pay">💳 প্ল্যান</a><a class="slb s" href="account.html#login">🔒 পাসওয়ার্ড বদলাও/ভুলে গেছি</a><button class="slb r" type="button" id="stOut">লগআউট</button></p>';
  $('stOut').onclick=function(){if(!confirm('লগআউট করবে?'))return;SL.logout().then(function(){location.reload();});};}
 acc();
 /* ডাটা */
 $('stClr').onclick=function(){if(!confirm('অ্যাডভান্সড ল্যাবের ধাপ, পর্যবেক্ষণ খাতা ও সাম্প্রতিক তালিকা মুছবে? (অ্যাকাউন্ট মুছবে না)'))return;['sl_adv_v1','sl_recent'].forEach(function(k){s(k,null);});try{Object.keys(localStorage).forEach(function(k){if(k.indexOf('sl_done_')===0)localStorage.removeItem(k);});}catch(e){}msg('✅ মুছে ফেলা হয়েছে');};
 $('stReset').onclick=function(){if(!confirm('থিম, গতি, লেখার আকার সব আগের মতো হবে। ঠিক আছে?'))return;['sl_theme','sl_speed2','sl_bg_off','sl_calm','sl_font'].forEach(function(k){s(k,null);});location.reload();};
})();
