/* ShikboLab 2.0 — হোমপেজের ক্লাস সিলেক্টর + ড্যাশবোর্ড + FAQ। শুধু localStorage (নিরাপদ নয়, গোপন তথ্য রাখা হয় না) */
(function(){
var L=[['১–৫ শ্রেণি','রঙিন ছবি, গল্প, সহজ কুইজ'],['৬–৮ শ্রেণি','ধারণা, মডেল, সহজ পরীক্ষা'],['৯–১০ শ্রেণি','পাঠ্যবই-ভিত্তিক ল্যাব, সূত্র, MCQ ও সৃজনশীল'],['১১–১২ শ্রেণি','উচ্চস্তরের ব্যাখ্যা ও হিসাব']];
function lv(c){return c<=5?0:c<=8?1:c<=10?2:3;}
function g(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function s(k,v){try{localStorage.setItem(k,v);}catch(e){}}
function bn(n){return String(n).replace(/[0-9]/g,function(d){return '০১২৩৪৫৬৭৮৯'[d];});}
function today(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
/* সাম্প্রতিক ল্যাব রেকর্ড */
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href')||'';if(h.indexOf('chapters/')!==0)return;
 var r=[];try{r=JSON.parse(g('sl_recent')||'[]')||[];}catch(x){}
 var f=h.split('?')[0];r=r.filter(function(o){return o.f!==f;});r.unshift({f:f,d:today()});s('sl_recent',JSON.stringify(r.slice(0,8)));});
function title(f){var c=(window.CHAPTERS||[]).filter(function(x){return x.file===f;})[0];return c?c.title:f;}
function started(){var n=0;try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k.indexOf('sl_done_')===0){var o=JSON.parse(localStorage.getItem(k)||'{}');if(o&&Object.keys(o).length)n++;}}}catch(e){}return n;}
function xpLevel(x){var T=[[0,'নতুন অন্বেষক'],[100,'কৌতূহলী'],[300,'পরীক্ষক'],[700,'গবেষক'],[1500,'বিজ্ঞানী']],r=T[0],nx=null;for(var i=0;i<T.length;i++){if(x>=T[i][0]){r=T[i];nx=T[i+1]||null;}}return {n:r[1],lo:r[0],nx:nx};}
var SNAME={chemistry:'রসায়ন',physics:'পদার্থবিজ্ঞান',math:'গণিত',biology:'জীববিজ্ঞান',ict:'আইসিটি',science:'বিজ্ঞান'};
function band(c){if(c.cls)return c.cls;var m=/(?:^|\/)(c6|c7|c8|c910|c1112)-/.exec(c.file||'');return m?m[1]:'c910';}
function bandOfClass(c){return c<=5?'c15':c===6?'c6':c===7?'c7':c===8?'c8':c<=10?'c910':'c1112';}
function inBand(b){return (window.CHAPTERS||[]).filter(function(x){return x.status==='live'&&!x.extra&&band(x)===b;});}
function classHTML(){var c=+g('sl_class')||0;
 var h='<div class="h2box" id="myclass"><h2>'+SLI('cap')+' তুমি কোন শ্রেণিতে পড়ো?</h2><p class="sub">শ্রেণি বেছে নাও, তোমার জন্য কী কী আছে আর কোথা থেকে শুরু করবে দেখাব। বাছাইটা শুধু এই ব্রাউজারে সেভ থাকে, রেজিস্ট্রেশন লাগে না।</p><div class="clsrow" id="clsrow" role="group" aria-label="শ্রেণি বাছাই">';
 for(var i=1;i<=12;i++)h+='<button type="button" data-c="'+i+'" aria-label="'+bn(i)+' শ্রেণি"'+(c===i?' class="on"':'')+' aria-pressed="'+(c===i)+'">'+bn(i)+'</button>';
 h+='</div><div class="lvl" id="lvl"></div><div class="cmsg" id="cmsg" aria-live="polite"></div></div>';return h;}
function paint(){var c=+g('sl_class')||0,l=c?lv(c):-1,box=document.getElementById('lvl'),m=document.getElementById('cmsg');if(!box)return;
 box.innerHTML=L.map(function(a,i){return '<div'+(i===l?' class="on"':'')+'><b>'+a[0]+'</b>'+a[1]+'</div>';}).join('');
 if(!c){m.className='cmsg';m.innerHTML='ওপরের সংখ্যায় চাপ দিয়ে তোমার শ্রেণি বেছে নাও।';}
 else{var list=inBand(bandOfClass(c)),by={};list.forEach(function(x){by[x.subject]=(by[x.subject]||0)+1;});
  if(list.length){m.className='cmsg ok';m.innerHTML=SLI('check')+' <b>'+bn(c)+' শ্রেণি:</b> তোমার পাঠ্যক্রমের '+bn(list.length)+'টি অধ্যায় আছে। একটা বিষয় দিয়ে শুরু করো:<div class="cgo">'+
    Object.keys(by).map(function(k){return '<a class="ui-btn ui-btn--secondary ui-btn--sm" href="#'+k+'">'+(SNAME[k]||k)+' ('+bn(by[k])+') →</a>';}).join('')+'</div>';}
  else if(l<2){m.className='cmsg';m.innerHTML=SLI('sprout')+' <b>'+bn(c)+' শ্রেণি:</b> এই শ্রেণির জন্য আলাদা কনটেন্ট এখনো তৈরি হয়নি, আমরা ধাপে ধাপে বানাচ্ছি। এখনকার ল্যাবগুলো উঁচু শ্রেণির, তাই কিছু অংশ কঠিন লাগতে পারে। কৌতূহল থেকে ঘুরে দেখতে চাইলে "বোনাস ল্যাব" দিয়ে শুরু করতে পারো।';}
  else{m.className='cmsg';m.innerHTML=SLI('telescope')+' <b>'+bn(c)+' শ্রেণি:</b> এই শ্রেণির আলাদা কনটেন্ট এখনো তৈরি হয়নি। এখনকার ল্যাবগুলো মৌলিক ধারণা ঝালিয়ে নিতে কাজে লাগবে।';}}
 var row=document.getElementById('clsrow');if(row)row.querySelectorAll('button').forEach(function(b){var on=+b.dataset.c===c;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});}
function dashHTML(){var xp=+g('sl_xp')||0,L2=xpLevel(xp),pct=L2.nx?Math.min(100,Math.round((xp-L2.lo)/(L2.nx[0]-L2.lo)*100)):100,r=[];try{r=JSON.parse(g('sl_recent')||'[]')||[];}catch(e){}
 var td=r.filter(function(o){return o.d===today();}).length,c=+g('sl_class')||0;
 var h='<section class="sec" id="dash"><h2>'+SLI('chart')+' আমার অগ্রগতি</h2><p class="sub">শুধু এই ডিভাইসের ব্রাউজারে সেভ হয়। ব্রাউজার ডেটা মুছলে হারিয়ে যাবে। নম্বর কম হলেও সমস্যা নেই, শেখাটাই আসল।</p><div class="h2box"><div class="dgrid">'
 +'<div class="dg"><small>শ্রেণি</small><b>'+(c?bn(c):'—')+'</b></div>'
 +'<div class="dg"><small>XP পয়েন্ট</small><b>'+bn(xp)+'</b></div>'
 +'<div class="dg"><small>কাজ শুরু করা অধ্যায়</small><b>'+bn(started())+'</b></div>'
 +'<div class="dg"><small>অন্বেষক স্তর</small><b style="font-size:20px">'+L2.n+'</b><div class="dbar"><i style="width:'+pct+'%"></i></div></div>'
 +'<div class="dg"><small>আজকের লক্ষ্য: ১টি ল্যাব খোলা</small><b style="font-size:20px">'+(td?SLI('check')+' হয়েছে':SLI('target')+' চলো শুরু করি')+'</b></div></div>';
 h+=r.length?'<div class="rec"><span style="color:var(--muted)">সম্প্রতি দেখা:</span>'+r.slice(0,5).map(function(o){return '<a href="'+esc(o.f)+'">'+esc(title(o.f))+'</a>';}).join('')+'</div>':'<div class="rec"><span style="color:var(--muted)">এখনো কোনো ল্যাব খোলোনি। একটা অধ্যায় বেছে নাও।</span></div>';
 return h+'</div></section>';}
function coverage(){var B=[['c6','৬ষ্ঠ শ্রেণি'],['c7','৭ম শ্রেণি'],['c8','৮ম শ্রেণি'],['c910','৯ম–১০ম শ্রেণি'],['c1112','১১শ–১২শ শ্রেণি']],out=[];
 B.forEach(function(b){var l=inBand(b[0]);if(!l.length)return;var sub={};l.forEach(function(x){sub[SNAME[x.subject]||x.subject]=1;});out.push(b[1]+' ('+Object.keys(sub).join(', ')+'; '+bn(l.length)+'টি অধ্যায়)');});
 return 'এখন NCTB সিলেবাস ধরে আছে: '+out.join('; ')+'। অন্য শ্রেণি ও বিষয় ধাপে ধাপে যোগ হচ্ছে।';}
function moreHTML(){
 var q=[['ShikboLab কি ফ্রি?','কিছু অধ্যায় সবার জন্য ফ্রি, লগইন ছাড়াই খোলা যায়, আর বোনাস ল্যাব ও হোমপেজের মিনি-ল্যাবও খোলা। বাকি অধ্যায় খুলতে শিক্ষার্থী, পরিবার বা স্কুলের প্ল্যান লাগে; নতুন অ্যাকাউন্টে ট্রায়ালের সুযোগ আছে। দাম ও বিস্তারিত "প্ল্যান" পেজে।'],
 ['কোন শ্রেণির জন্য কনটেন্ট আছে?',coverage()],
 ['ছবিগুলো কি বইয়ের ছবি?','না। অ্যানিমেশন ও ছবি আমার নিজের আঁকা শিক্ষামূলক চিত্র। বইয়ের পাশে রেখে মিলিয়ে নিও।'],
 ['আমার অগ্রগতি কোথায় সেভ হয়?','শুধু তোমার ব্রাউজারে (localStorage)। এটা নিরাপদ স্টোরেজ নয়, তাই কোনো গোপন তথ্য রাখা হয় না।'],
 ['রাসায়নিক পরীক্ষা কি বাড়িতে করা যাবে?','না। সব রাসায়নিক পরীক্ষা শুধু ভার্চুয়াল। বিপজ্জনক কোনো পরীক্ষা নিজে করতে যেও না, শিক্ষকের তত্ত্বাবধান ছাড়া নয়।']];
 return '<section class="sec" id="why"><h2>'+SLI('star')+' কেন ShikboLab?</h2><p class="sub">শেখা আগে, সাজসজ্জা পরে।</p><div class="why">'
 +'<div><h4>'+SLI('globe')+' বাংলা আগে</h4><p>নোট, ব্যাখ্যা, কুইজ সব সহজ বাংলায়। বৈজ্ঞানিক শব্দ দরকার হলে ইংরেজি পাশে।</p></div>'
 +'<div><h4>'+SLI('sliders')+' নিজে করে শেখা</h4><p>স্লাইডার নেড়ে, বাটন চেপে ফল দেখো, তারপর মিনি-কুইজে যাচাই করো।</p></div>'
 +'<div><h4>'+SLI('shield')+' নির্ভুলতা আগে</h4><p>অনিশ্চিত কিছু থাকলে সেটা "আমার অনুমান" বলে লেখা থাকে। বানানো সংখ্যা বা ভুয়া তথ্য নেই।</p></div>'
 +'<div><h4>'+SLI('bolt')+' হালকা</h4><p>শুধু HTML, CSS ও JavaScript। আলাদা অ্যাপ বা পেইড API লাগে না।</p></div></div></section>'
 +'<section class="sec" id="faq"><h2>'+SLI('quiz')+' সাধারণ প্রশ্ন</h2><div class="faq" style="margin-top:14px">'+q.map(function(a){return '<details><summary>'+a[0]+'</summary><p>'+a[1]+'</p></details>';}).join('')+'</div></section>'
 +'<section class="sec" id="about"><h2>ℹ️ পরিচিতি ও যোগাযোগ</h2><div class="abt" style="margin-top:14px"><div><h4>ShikboLab সম্পর্কে</h4><p style="color:var(--muted)">বাংলাভাষী শিক্ষার্থীদের জন্য বিজ্ঞান ইন্টারঅ্যাকটিভভাবে শেখার একটি স্বাধীন শিক্ষা-প্রকল্প। এটি ধাপে ধাপে বড় হচ্ছে।</p></div><div><h4>স্কুল / কোচিং</h4><p style="color:var(--muted)">প্ল্যান ও দাম দেখতে নিচের বাটন ব্যবহার করো।</p><p style="margin-top:8px"><a href="plans.html" style="color:#2a9d8f;font-weight:700">প্ল্যান দেখো →</a></p></div></div></section>';}
window.home2=function(app){
 var mq=app.querySelector('.mq'),sub=app.querySelector('#subjects'),sch=app.querySelector('.sch'),w=document.createElement('div');
 var hs=app.querySelector('#heroClass');if(hs)hs.innerHTML=classHTML();
 if(sub){w.innerHTML=(hs?'':classHTML())+dashHTML();while(w.firstChild)app.insertBefore(w.firstChild,sub);}
 if(sch){var sec=sch.closest('.sec'),w2=document.createElement('div');w2.innerHTML=moreHTML();while(w2.firstChild)app.insertBefore(w2.firstChild,sec);}
 var row=document.getElementById('clsrow');if(row)row.onclick=function(e){var b=e.target.closest('button');if(!b)return;s('sl_class',b.dataset.c);paint();};
 paint();};
})();
