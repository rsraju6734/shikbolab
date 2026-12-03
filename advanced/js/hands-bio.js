/* ShikboLab অ্যাডভান্সড ল্যাব: জীববিজ্ঞানের হাতে-কলমে ব্যবহারিক (advanced/js/hands-bio.js)
   গালের কোষ, পত্ররন্ধ্র গণনা, মূলের অগ্রভাগে মাইটোসিস, আলুতে অভিস্রবণ, খাদ্য উপাদান পরীক্ষা।
   প্রতিটি ধাপ শিক্ষার্থী নিজে করে; ভুল করলে তার প্রভাব অণুবীক্ষণের ছবি বা ফলাফলে দেখা যায়। */
(function(){
'use strict';
var T=AL.T,bn=AL.bn,fx=AL.fx,BG='#0b1424',INK='#e6edf5',DIM='#9fb3c8',AMB='#ffd166';
function $(i){return document.getElementById(i);}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
function ctl(ws,html){var d=document.createElement('div');d.className='adv-ctl';d.innerHTML=html;ws.appendChild(d);return d;}
function bgc(x,c){x.fillStyle=BG;x.fillRect(0,0,c.width,c.height);}
function table(x){var g=x.createLinearGradient(0,300,0,420);g.addColorStop(0,'#3b2f2a');g.addColorStop(1,'#241c18');x.fillStyle=g;x.fillRect(0,300,720,120);}
function slide(x,X,Y,W,H){x.fillStyle='rgba(220,235,255,.18)';x.strokeStyle='rgba(220,235,255,.8)';x.lineWidth=1.5;x.fillRect(X,Y,W,H);x.strokeRect(X,Y,W,H);}
function inR(p,r){return p.x>=r[0]&&p.x<=r[0]+r[2]&&p.y>=r[1]&&p.y<=r[1]+r[3];}

/* ---------- পুনর্ব্যবহারযোগ্য অণুবীক্ষণ দৃশ্য ----------
   spec.draw(x,s) — নমুনা µm এককে আঁকে (s = px প্রতি µm); spec.fz = সঠিক ফোকাস। */
function Scope(ws,cv,spec,opt){opt=opt||{};var st={mag:10,coarse:30,fine:50,light:70,px:0,py:0},bar=ctl(ws,'<button type="button" class="adv-btn on" data-o="10">১০× অবজেক্টিভ</button><button type="button" class="adv-btn" data-o="40">৪০× অবজেক্টিভ</button>'+
   '<label>মোটা ফোকাস<br><input type="range" min="0" max="100" value="30" data-k="coarse"></label><label>সূক্ষ্ম ফোকাস<br><input type="range" min="0" max="100" value="50" data-k="fine"></label><label>আলো<br><input type="range" min="10" max="100" value="70" data-k="light"></label>');
  bar.addEventListener('input',function(e){var k=e.target.dataset.k;if(k)st[k]=+e.target.value;});
  bar.addEventListener('click',function(e){var b=e.target.closest('[data-o]');if(!b)return;var m=+b.dataset.o;if(m===40&&Math.abs(api.blur())>6){opt.say&&opt.say('⚠️ আগে ১০×-এ পরিষ্কার ফোকাস করো, তারপর ৪০×-এ যাও; নইলে নমুনা খুঁজে পাওয়া কঠিন আর লেন্স স্লাইডে লাগতে পারে।','warn');}st.mag=m;[].forEach.call(bar.querySelectorAll('[data-o]'),function(q){q.classList.toggle('on',q===b);});});
  var drag=null;var api={st:st,bar:bar,
   blur:function(){var f=st.coarse+(st.fine-50)*0.08;return (f-spec.fz)*(st.mag===40?0.9:0.45);},
   scale:function(){return (st.mag===10?0.19:0.76)*(opt.zoom||1);},
   toUm:function(p){var s=api.scale();return {x:(p.x-360)/s+st.px,y:(p.y-210)/s+st.py};},
   draw:function(x){var R=200,s=api.scale(),bl=Math.min(14,Math.abs(api.blur()));x.save();x.fillStyle=BG;x.fillRect(0,0,720,420);x.beginPath();x.arc(360,210,R,0,7);x.clip();var L=st.light/100;x.fillStyle='rgb('+Math.round(230*L+20)+','+Math.round(236*L+18)+','+Math.round(240*L+16)+')';x.fillRect(150,0,420,420);
    x.translate(360,210);x.scale(s,s);x.translate(-st.px,-st.py);try{x.filter=bl>0.3?'blur('+bl.toFixed(1)+'px)':'none';}catch(e){}spec.draw(x,s,L);try{x.filter='none';}catch(e){}x.restore();
    var g=x.createRadialGradient(360,210,R*0.7,360,210,R);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');x.fillStyle=g;x.beginPath();x.arc(360,210,R,0,7);x.fill();x.strokeStyle='#1f2937';x.lineWidth=6;x.beginPath();x.arc(360,210,R,0,7);x.stroke();
    T(x,'মোট বিবর্ধন '+bn(st.mag*10)+'×',20,30,AMB,15,'left','700');T(x,Math.abs(api.blur())<1.2?'✓ পরিষ্কার ফোকাস':'ঝাপসা: ফোকাস ঘোরাও',20,54,Math.abs(api.blur())<1.2?'#86efac':DIM,13);T(x,'টেনে স্লাইড সরাও',700,400,DIM,11,'right');},
   down:function(p){drag={x:p.x,y:p.y,px:st.px,py:st.py,moved:false};},
   drag:function(p){if(!drag)return;var s=api.scale();st.px=drag.px-(p.x-drag.x)/s;st.py=drag.py-(p.y-drag.y)/s;if(Math.hypot(p.x-drag.x,p.y-drag.y)>4)drag.moved=true;var lim=opt.lim||1500;st.px=Math.max(-lim,Math.min(lim,st.px));st.py=Math.max(-lim,Math.min(lim,st.py));},
   up:function(){var m=drag&&drag.moved;drag=null;return m;}};
  return api;}

/* ============ ১. গালের কোষ ============ */
AL.reg({id:'cheek-cell',subj:'bio',title:'গালের কোষ পর্যবেক্ষণ (হাতে-কলমে)',en:'Human Cheek Cell Experiment',
 obj:['নিজের গালের ভেতরের ত্বক থেকে প্রাণিকোষের স্লাইড বানানো','মিথিলিন ব্লু দিয়ে রঞ্জিত করে নিউক্লিয়াস ও কোষঝিল্লি চেনা','উদ্ভিদকোষের (পেঁয়াজ) সাথে প্রাণিকোষের পার্থক্য বোঝা'],
 equip:['জীবাণুমুক্ত টুথপিক','কাচের স্লাইড ও কভারস্লিপ','০.৯% স্যালাইন (লবণ-পানি)','মিথিলিন ব্লু রঞ্জক','ব্লটিং কাগজ','যৌগিক অণুবীক্ষণ যন্ত্র'],
 steps:['স্লাইডে এক ফোঁটা স্যালাইন দাও','টুথপিক দিয়ে গালের ভেতরে আলতো চাঁছো','টুথপিকের নমুনা স্লাইডের ফোঁটায় ছড়িয়ে দাও','এক ফোঁটা মিথিলিন ব্লু দাও','কভারস্লিপ হেলিয়ে ধীরে নামাও','অণুবীক্ষণে পরিষ্কার ফোকাস করো (১০× তারপর ৪০×)','একটি কোষের নিউক্লিয়াস ও কোষঝিল্লিতে চাপ দাও'],
 explain:'<p>গালের ভেতরের আস্তরণ <b>শল্কাকার আবরণী টিস্যু</b>: চ্যাপ্টা, অনিয়মিত আকারের কোষ, যা অনবরত খসে পড়ে, তাই টুথপিকে সহজে উঠে আসে। প্রাণিকোষে <b>কোষপ্রাচীর নেই</b>, তাই কিনারা পাতলা কোষঝিল্লি; আকার অনিয়মিত, আর বড় কোষগহ্বরও নেই। মিথিলিন ব্লু ক্ষারীয় রঞ্জক, নিউক্লিয়াসের অম্লীয় DNA-তে বেশি আটকে যায়, তাই নিউক্লিয়াস গাঢ় নীল দেখায়।</p><p><b>স্যালাইন কেন?</b> ০.৯% NaCl দেহকোষের সাথে আইসোটনিক; বিশুদ্ধ পানিতে কোষ ফুলে ফেটে যেতে পারে। <b>কভারস্লিপ হেলিয়ে নামাও</b>, নইলে বায়ুবুদ্বুদ আটকে কালো গোল দাগের মতো দেখাবে।</p>',
 quiz:[['গালের কোষে কোনটি দেখা যায় না?','কোষপ্রাচীর',['নিউক্লিয়াস','কোষঝিল্লি','সাইটোপ্লাজম'],'প্রাণিকোষে কোষপ্রাচীর থাকে না।'],['গালের কোষ রঞ্জিত করতে কোন রঞ্জক ব্যবহার করা হয়?','মিথিলিন ব্লু',['আয়োডিন','বেনেডিক্ট দ্রবণ','সুদান-III'],'নিউক্লিয়াস গাঢ় নীল হয়।'],['স্লাইডে বিশুদ্ধ পানির বদলে স্যালাইন দেওয়া হয় কেন?','কোষ যেন ফুলে ফেটে না যায় (আইসোটনিক)',['রং গাঢ় করতে','কোষ মারতে','বুদ্বুদ তৈরি করতে'],'০.৯% NaCl দেহকোষের সমান ঘনত্বের।'],['গালের কোষ কোন টিস্যুর অংশ?','শল্কাকার আবরণী টিস্যু',['পেশি টিস্যু','স্নায়ু টিস্যু','যোজক টিস্যু'],'চ্যাপ্টা কোষের স্তর।']],
 mount:function(ws,api){var cv=api.cv(720,420,'গালের কোষের পরীক্ষার টেবিল'),x=cv.getContext('2d'),st={s:0,fluid:null,scrape:0,smear:0,stain:0,csT:0,bubbles:0,mode:'scene',found:{}},tp=null,cs={y:150},bar=ctl(ws,''),R=rng(31),cells=[];
  function mk(){cells=[];R=rng(31);var n=st.smear<60?12:34,clump=st.smear<60;for(var i=0;i<n;i++){var cx=(clump?(R()-0.5)*260:(R()-0.5)*1100),cy=(clump?(R()-0.5)*220:(R()-0.5)*800),r=28+R()*12,pts=[];for(var k=0;k<9;k++){var a=k/9*6.283,rr=r*(0.75+R()*0.45)*(st.fluid==='water'?1.35:1);pts.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr]);}cells.push({x:cx,y:cy,p:pts,nx:cx+(R()-0.5)*8,ny:cy+(R()-0.5)*8,nr:5+R()*1.5,burst:st.fluid==='water'&&R()<0.35});}}
  var bub=[];var spec={fz:62,draw:function(x,s){var sb=st.stain;cells.forEach(function(c){if(c.burst){x.fillStyle='rgba(80,120,200,.10)';x.beginPath();x.arc(c.x,c.y,30,0,7);x.fill();return;}
     x.fillStyle=sb?'rgba(120,160,225,.28)':'rgba(190,200,210,.18)';x.strokeStyle=sb?'rgba(40,80,170,.8)':'rgba(140,150,160,.35)';x.lineWidth=1.2/s;x.beginPath();c.p.forEach(function(q,i){i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);});x.closePath();x.fill();x.stroke();
     for(var g=0;g<6;g++){x.fillStyle=sb?'rgba(60,100,190,.35)':'rgba(150,160,170,.25)';x.beginPath();x.arc(c.x+Math.sin(g*2.1)*14,c.y+Math.cos(g*1.7)*12,1.2,0,7);x.fill();}
     x.fillStyle=sb?'rgba(25,55,150,.85)':'rgba(140,150,160,.35)';x.beginPath();x.ellipse(c.nx,c.ny,c.nr*1.15,c.nr,0.3,0,7);x.fill();});
    bub.forEach(function(b){x.strokeStyle='rgba(30,30,30,.85)';x.lineWidth=4/s;x.fillStyle='rgba(255,255,255,.4)';x.beginPath();x.arc(b[0],b[1],b[2],0,7);x.fill();x.stroke();});}};
  var S=null;
  function btns(){var b='';if(st.s===0)b='<button type="button" class="adv-btn" id="ck_sal">💧 ০.৯% স্যালাইন</button><button type="button" class="adv-btn" id="ck_wat">💧 বিশুদ্ধ পানি</button>';
   if(st.s===3)b='<button type="button" class="adv-btn" id="ck_mb">🔵 এক ফোঁটা মিথিলিন ব্লু</button>';bar.innerHTML=b;
   if($('ck_sal'))$('ck_sal').onclick=function(){st.fluid='saline';api.done(0,'✅ স্যালাইন: কোষের সাথে আইসোটনিক।');st.s=1;btns();};
   if($('ck_wat'))$('ck_wat').onclick=function(){st.fluid='water';api.done(0,'⚠️ বিশুদ্ধ পানি দিলে কোষে পানি ঢুকে কিছু কোষ ফুলে ফেটে যাবে, পরে দেখতে পাবে।');api.say('⚠️ বিশুদ্ধ পানি হাইপোটনিক! পরে কিছু কোষ ফাটা দেখাবে।','warn');st.s=1;btns();};
   if($('ck_mb'))$('ck_mb').onclick=function(){st.stain=1;api.done(3,'✅ মিথিলিন ব্লু দেওয়া হলো; নিউক্লিয়াস গাঢ় নীল হবে।');st.s=4;btns();};}
  function toScope(){st.mode='scope';mk();S=Scope(ws,cv,spec,{say:api.say,lim:900});api.say('অণুবীক্ষণে স্লাইড বসানো হলো। ১০×-এ মোটা ফোকাস ঘুরিয়ে ছবি পরিষ্কার করো।','info');}
  AL.ptr(cv,{down:function(p){if(st.mode==='scope'){S.down(p);return;}
     if(st.s===1&&Math.hypot(p.x-150,p.y-150)<120)tp={x:p.x,y:p.y,d:0};
     if(st.s===2&&st.scrape>0&&Math.hypot(p.x-(tp?tp.x:300),p.y-(tp?tp.y:150))<200)tp={x:p.x,y:p.y,d:0,smear:true};
     if(st.s===4&&Math.abs(p.x-430)<70&&Math.abs(p.y-cs.y)<25){tp={cs:true};st.csT=performance.now();}},
   drag:function(p){if(st.mode==='scope'){S.drag(p);return;}if(!tp)return;
     if(tp.cs){cs.y=Math.max(150,Math.min(265,p.y));if(cs.y>=262){var dt=(performance.now()-st.csT)/1000;bub=[];if(dt<0.8){for(var i=0;i<4;i++)bub.push([(Math.random()-0.5)*900,(Math.random()-0.5)*700,30+Math.random()*25]);api.say('⚠️ কভারস্লিপ খুব দ্রুত নামানো হলো, বায়ুবুদ্বুদ আটকে গেছে!','warn');}
        api.done(4,dt<0.8?'⚠️ বুদ্বুদ আটকে গেছে, তবু এগোও।':'✅ ধীরে নামানোয় কোনো বুদ্বুদ নেই।');tp=null;st.s=5;btns();setTimeout(toScope,700);}return;}
     tp.d+=Math.hypot(p.x-tp.x,p.y-tp.y);tp.x=p.x;tp.y=p.y;
     if(st.s===1&&Math.hypot(p.x-150,p.y-150)<75){st.scrape=Math.min(200,st.scrape+3);if(st.scrape>=120){api.done(1,'✅ টুথপিকের ডগায় সাদাটে নমুনা উঠে এসেছে (খসে পড়া আবরণী কোষ)।');st.s=2;btns();}}
     if(st.s===2&&inR(p,[300,250,260,80])){st.smear=Math.min(200,st.smear+2.5);if(st.smear>=100){api.done(2,'✅ নমুনা পাতলা করে ছড়ানো হলো।');st.s=3;btns();tp=null;}}},
   up:function(p){if(st.mode==='scope'){if(S.up())return;if(Math.abs(S.blur())>1.5||S.st.mag!==40){api.say('আগে ৪০×-এ পরিষ্কার ফোকাস করো, তারপর কোষে চাপ দাও।','warn');return;}
      if(!api.isDone(5))api.done(5,'✅ ৪০×-এ পরিষ্কার ছবি পাওয়া গেছে।');var u=S.toUm(p),hit=null;cells.forEach(function(c){if(c.burst)return;var dn=Math.hypot(u.x-c.nx,u.y-c.ny);if(dn<c.nr+3)hit=['nuc',c];else{var r=0;c.p.forEach(function(q){r+=Math.hypot(q[0]-c.x,q[1]-c.y);});r/=c.p.length;var dc=Math.hypot(u.x-c.x,u.y-c.y);if(Math.abs(dc-r)<7)hit=hit||['mem',c];else if(dc<r-7)hit=hit||['cyto',c];}});
      if(!hit){api.say('এখানে কোনো কোষ নেই। একটি কোষের ওপর চাপ দাও।','info');return;}var nm={nuc:'নিউক্লিয়াস (গাঢ় নীল)',mem:'কোষঝিল্লি (প্লাজমামেমব্রেন)',cyto:'সাইটোপ্লাজম'}[hit[0]];st.found[hit[0]]=1;api.say('✓ '+nm,'ok');
      if(st.found.nuc&&st.found.mem&&!api.isDone(6)){api.done(6,'✅ নিউক্লিয়াস ও কোষঝিল্লি চেনা হলো!');var ok=cells.filter(function(c){return !c.burst;}).length,br=cells.length-ok;
        api.result('<p>রঞ্জিত কোষ: <b>'+bn(ok)+'টি</b>'+(br?', ফেটে যাওয়া কোষ: <b>'+bn(br)+'টি</b> (বিশুদ্ধ পানির জন্য)':'')+(bub.length?', বায়ুবুদ্বুদ: '+bn(bub.length)+'টি':'')+(st.smear<60?' · নমুনা ঘন হয়ে জমে আছে':'')+'</p><p>পর্যবেক্ষণ: কোষগুলো চ্যাপ্টা ও অনিয়মিত, কোনো কোষপ্রাচীর নেই, নিউক্লিয়াস প্রায় মাঝখানে, বড় কোষগহ্বর নেই। পেঁয়াজের কোষের সাথে তুলনা করো: সেখানে আয়তাকার কোষ, পুরু প্রাচীর আর বড় গহ্বর।</p>');api.note('গালের কোষ: '+bn(ok)+'টি স্পষ্ট কোষ, নিউক্লিয়াস নীল, প্রাচীর নেই।');}}
     else tp=null;}});
  btns();
  AL.loop(cv,function(t){if(st.mode==='scope'){S.draw(x);return;}bgc(x,cv);table(x);
   x.fillStyle='#f2c7a5';x.beginPath();x.ellipse(150,150,110,120,0,0,7);x.fill();x.fillStyle='#7f1d1d';x.beginPath();x.ellipse(160,165,60,42,0,0,7);x.fill();x.fillStyle='#fda4af';x.beginPath();x.ellipse(160,175,48,24,0,0,7);x.fill();x.fillStyle='#fff';x.fillRect(118,128,84,10);
   T(x,'মুখগহ্বর (গালের ভেতরের দিক)',150,295,DIM,12,'center');
   slide(x,300,250,260,80);if(st.fluid){x.fillStyle=st.fluid==='saline'?'rgba(186,230,253,.55)':'rgba(224,242,254,.55)';x.beginPath();x.ellipse(430,290,26+st.smear*0.25,14+st.smear*0.1,0,0,7);x.fill();}
   if(st.smear>0){x.fillStyle='rgba(255,255,255,'+Math.min(0.6,st.smear/200)+')';x.beginPath();x.ellipse(430,290,8+st.smear*0.2,5+st.smear*0.06,0,0,7);x.fill();}
   if(st.stain){x.fillStyle='rgba(37,99,235,.45)';x.beginPath();x.ellipse(430,290,46,20,0,0,7);x.fill();}
   if(st.s>=4){x.save();x.translate(430,cs.y);x.rotate((265-cs.y)/115*0.7);x.fillStyle='rgba(220,235,255,.35)';x.strokeStyle='#e0f2fe';x.fillRect(-45,-18,90,36);x.strokeRect(-45,-18,90,36);x.restore();if(cs.y<262)T(x,'কভারস্লিপ: ধরে ধীরে নিচে টানো ↓',600,cs.y,AMB,12,'center');}
   var tx=tp&&!tp.cs?tp.x:st.s<=2?250:0,ty=tp&&!tp.cs?tp.y:120;if(st.s>=1&&st.s<=2){x.strokeStyle='#d6a96a';x.lineWidth=5;x.beginPath();x.moveTo(tx,ty);x.lineTo(tx+70,ty-60);x.stroke();if(st.scrape>0){x.fillStyle='rgba(255,255,255,'+Math.min(0.9,st.scrape/120)+')';x.beginPath();x.arc(tx,ty,5,0,7);x.fill();}}
   var msg=['নিচের বোতাম থেকে স্লাইডে কোন তরল দেবে বেছে নাও','টুথপিক মুখের ভেতরে (গোলাপি অংশে) টেনে আলতো ঘষো','নমুনাসহ টুথপিক স্লাইডের ফোঁটার ওপর টেনে ছড়াও','এক ফোঁটা মিথিলিন ব্লু দাও','কভারস্লিপ ধরে ধীরে নিচে টানো','',''][st.s]||'';T(x,msg,360,30,AMB,15,'center','700');
   if(st.s===1)T(x,'চাঁছা: '+bn(Math.round(st.scrape/1.2))+'%',150,30+25,DIM,12,'center');if(st.s===2)T(x,'ছড়ানো: '+bn(Math.round(st.smear))+'%',430,240,DIM,12,'center');});
 }});

/* ============ ২. পত্ররন্ধ্র গণনা ============ */
AL.reg({id:'stomata-count',subj:'bio',title:'পাতার পত্ররন্ধ্র গণনা ও স্টোমাটাল ইনডেক্স',en:'Stomata Peel & Stomatal Index',
 obj:['পাতার ত্বক তুলে পত্ররন্ধ্রের স্লাইড বানানো','পাতার ওপর ও নিচের পৃষ্ঠে পত্ররন্ধ্রের সংখ্যা তুলনা করা','স্টোমাটাল ফ্রিকোয়েন্সি ও স্টোমাটাল ইনডেক্স হিসাব করা'],
 equip:['জবা বা বরবটি গাছের পাতা','ফরসেপ ও ব্লেড','স্লাইড, কভারস্লিপ, পানি','স্যাফ্রানিন রঞ্জক','অণুবীক্ষণ যন্ত্র'],
 steps:['পাতার কোন পৃষ্ঠ থেকে ত্বক তুলবে বেছে নাও','পাতা ভাঁজ করে ছিঁড়ে স্বচ্ছ ত্বক টেনে তোলো','পানিতে রেখে স্যাফ্রানিন দাও ও কভারস্লিপ দাও','৪০×-এ পরিষ্কার ফোকাস করো','দৃষ্টিক্ষেত্রের প্রতিটি পত্ররন্ধ্রে চাপ দিয়ে গোনো','অন্য পৃষ্ঠটিও পরীক্ষা করে তুলনা করো'],
 explain:'<p>পত্ররন্ধ্র দুটি শিমের বীজ আকৃতির <b>রক্ষীকোষ</b> দিয়ে ঘেরা ছিদ্র; এদের ক্লোরোপ্লাস্ট থাকে, সাধারণ ত্বককোষে থাকে না। দ্বিবীজপত্রী উদ্ভিদের পাতার <b>নিচের পৃষ্ঠে</b> পত্ররন্ধ্র অনেক বেশি, কারণ সেখানে সরাসরি রোদ কম পড়ে, তাই প্রস্বেদনে পানি কম হারায়।</p><p><b>স্টোমাটাল ফ্রিকোয়েন্সি</b> = প্রতি mm²-এ পত্ররন্ধ্রের সংখ্যা = গোনা সংখ্যা ÷ দৃষ্টিক্ষেত্রের ক্ষেত্রফল। <b>স্টোমাটাল ইনডেক্স</b> = S ÷ (S + E) × ১০০, যেখানে S = পত্ররন্ধ্র, E = সাধারণ ত্বককোষ। ইনডেক্স পাতার আকারের ওপর কম নির্ভর করে, তাই প্রজাতি চেনায় কাজে লাগে।</p>',
 quiz:[['দ্বিবীজপত্রী পাতার কোন পৃষ্ঠে পত্ররন্ধ্র বেশি?','নিচের পৃষ্ঠে',['ওপরের পৃষ্ঠে','দুই পৃষ্ঠে সমান','শিরায়'],'পানি হারানো কমাতে।'],['রক্ষীকোষের বৈশিষ্ট্য কোনটি?','ক্লোরোপ্লাস্ট থাকে, আকৃতি শিমের বীজের মতো',['ক্লোরোপ্লাস্ট নেই','নিউক্লিয়াস নেই','মৃত কোষ'],'সাধারণ ত্বককোষে ক্লোরোপ্লাস্ট থাকে না।'],['S = ২০, E = ৮০ হলে স্টোমাটাল ইনডেক্স কত?','২০',['২৫','৮০','৪'],'২০ ÷ ১০০ × ১০০।'],['পত্ররন্ধ্রের প্রধান কাজ কী?','গ্যাস বিনিময় ও প্রস্বেদন',['খাদ্য সঞ্চয়','পানি শোষণ','পরাগায়ন'],'CO₂ ঢোকে, O₂ ও জলীয় বাষ্প বের হয়।']],
 mount:function(ws,api){var cv=api.cv(720,420,'পত্ররন্ধ্রের পরীক্ষা'),x=cv.getContext('2d'),st={s:0,face:null,peel:0,mode:'scene',counted:{},res:{},R:null},bar=ctl(ws,''),S=null,sto=[],epi=[];
  function gen(face){var R=rng(face==='lower'?11:23),n=face==='lower'?15:3;sto=[];epi=[];var cols=9,rows=7;for(var i=0;i<cols;i++)for(var j=0;j<rows;j++){var cx=-210+i*52+R()*14,cy=-170+j*52+R()*14;epi.push([cx,cy]);}
    while(sto.length<n){var sx=-200+R()*400,sy=-160+R()*320,ok=sto.every(function(q){return Math.hypot(q[0]-sx,q[1]-sy)>45;});if(ok)sto.push([sx,sy,R()*3.14]);}}
  var spec={fz:58,draw:function(x,s){var st2=st.stain?1:0.35;epi.forEach(function(e,k){x.strokeStyle='rgba(190,40,90,'+(0.75*st2)+')';x.lineWidth=1.4/s;x.beginPath();for(var a=0;a<=24;a++){var t=a/24*6.283,r=27+3*Math.sin(t*5+k);var px=e[0]+Math.cos(t)*r,py=e[1]+Math.sin(t)*r*0.9;a?x.lineTo(px,py):x.moveTo(px,py);}x.stroke();});
    sto.forEach(function(q,k){x.save();x.translate(q[0],q[1]);x.rotate(q[2]);[-1,1].forEach(function(sd){x.fillStyle='rgba(60,150,70,.55)';x.strokeStyle='rgba(150,30,70,'+(0.9*st2)+')';x.lineWidth=1.6/s;x.beginPath();x.ellipse(sd*5,0,5,12,0,0,7);x.fill();x.stroke();for(var c=0;c<4;c++){x.fillStyle='rgba(20,110,40,.85)';x.beginPath();x.arc(sd*5,-7+c*4.5,1.3,0,7);x.fill();}});x.fillStyle='rgba(40,20,20,.7)';x.beginPath();x.ellipse(0,0,1.6,7,0,0,7);x.fill();x.restore();
     if(st.counted[k]){x.strokeStyle='#fde047';x.lineWidth=3/s;x.beginPath();x.arc(q[0],q[1],18,0,7);x.stroke();}});}};
  function btns(){var b='';if(st.s===0)b='<button type="button" class="adv-btn" id="sm_lo">⬇️ নিচের পৃষ্ঠ</button><button type="button" class="adv-btn" id="sm_up">⬆️ ওপরের পৃষ্ঠ</button>';if(st.s===2)b='<button type="button" class="adv-btn" id="sm_st">🔴 পানি + স্যাফ্রানিন + কভারস্লিপ</button>';
   if(st.mode==='scope')b='<button type="button" class="adv-btn" id="sm_dn">✅ গোনা শেষ</button><button type="button" class="adv-btn" id="sm_sw">🔄 অন্য পৃষ্ঠ পরীক্ষা করো</button>';bar.innerHTML=b;
   if($('sm_lo'))$('sm_lo').onclick=function(){pickF('lower');};if($('sm_up'))$('sm_up').onclick=function(){pickF('upper');};
   if($('sm_st'))$('sm_st').onclick=function(){st.stain=1;api.done(2,'✅ স্লাইড তৈরি: রক্ষীকোষের প্রাচীর লালচে হলো।');gen(st.face);st.mode='scope';st.counted={};S=Scope(ws,cv,spec,{say:api.say,lim:300});btns();api.say('৪০×-এ ফোকাস করো, তারপর প্রতিটি পত্ররন্ধ্রে একবার চাপ দাও।','info');};
   if($('sm_dn'))$('sm_dn').onclick=finish;if($('sm_sw'))$('sm_sw').onclick=function(){finish();if(S)S.bar.remove();st.mode='scene';st.s=0;st.peel=0;st.stain=0;btns();api.say('এবার '+(st.face==='lower'?'ওপরের':'নিচের')+' পৃষ্ঠ বেছে নাও।','info');};}
  function pickF(f){st.face=f;api.done(0,'✅ '+(f==='lower'?'নিচের':'ওপরের')+' পৃষ্ঠ বাছা হলো।');st.s=1;btns();}
  function finish(){if(st.mode!=='scope')return;var c=Object.keys(st.counted).length,area=Math.PI*Math.pow(200/0.76/1000,2),E=epi.length;st.res[st.face]={S:c,E:E,f:c/area,idx:c/(c+E)*100,real:sto.length};
   if(!api.isDone(4)&&c>0)api.done(4,'✅ গোনা হলো: '+bn(c)+'টি'+(c!==sto.length?' (দৃষ্টিক্ষেত্রে আসলে '+bn(sto.length)+'টি ছিল)':''));if(st.res.lower&&st.res.upper)api.done(5,'✅ দুই পৃষ্ঠ তুলনা করা হলো।');
   var h='<table class="adv-tbl" style="width:100%;border-collapse:collapse"><tr><th>পৃষ্ঠ</th><th>পত্ররন্ধ্র S</th><th>ত্বককোষ E</th><th>ফ্রিকোয়েন্সি (/mm²)</th><th>ইনডেক্স (%)</th></tr>';['lower','upper'].forEach(function(k){var r=st.res[k];if(r)h+='<tr><td>'+(k==='lower'?'নিচের':'ওপরের')+'</td><td>'+bn(r.S)+'</td><td>'+bn(r.E)+'</td><td>'+fx(r.f,0)+'</td><td>'+fx(r.idx,1)+'</td></tr>';});
   api.result(h+'</table><p class="adv-empty">দৃষ্টিক্ষেত্রের ক্ষেত্রফল (৪০×) ≈ '+fx(area,3)+' mm²। ইনডেক্স = S ÷ (S + E) × ১০০।</p>');api.note((st.face==='lower'?'নিচের':'ওপরের')+' পৃষ্ঠ: '+bn(c)+'টি পত্ররন্ধ্র, ইনডেক্স '+fx(c/(c+E)*100,1)+'%');}
  AL.ptr(cv,{down:function(p){if(st.mode==='scope'){S.down(p);return;}if(st.s===1&&Math.hypot(p.x-360,p.y-200)<160)st.dr={x:p.x,y:p.y};},
   drag:function(p){if(st.mode==='scope'){S.drag(p);return;}if(st.dr&&st.s===1){st.peel=Math.min(100,st.peel+Math.hypot(p.x-st.dr.x,p.y-st.dr.y)*0.35);st.dr={x:p.x,y:p.y};if(st.peel>=100){st.dr=null;api.done(1,'✅ স্বচ্ছ পাতলা ত্বক উঠে এসেছে (এক কোষ পুরু)।');st.s=2;btns();}}},
   up:function(p){if(st.mode!=='scope'){st.dr=null;return;}if(S.up())return;if(S.st.mag!==40||Math.abs(S.blur())>1.5){api.say('আগে ৪০×-এ পরিষ্কার ফোকাস করো।','warn');return;}if(!api.isDone(3))api.done(3,'✅ পরিষ্কার ফোকাস।');var u=S.toUm(p),hit=-1;sto.forEach(function(q,k){if(Math.hypot(u.x-q[0],u.y-q[1])<16)hit=k;});
     if(hit<0){api.say('এটা সাধারণ ত্বককোষ (ঢেউ খেলানো প্রাচীর, ক্লোরোপ্লাস্ট নেই)। দুটি সবুজ রক্ষীকোষ খোঁজো।','info');return;}if(st.counted[hit]){delete st.counted[hit];api.say('গণনা থেকে বাদ দেওয়া হলো।','info');}else{st.counted[hit]=1;api.say('গোনা: '+bn(Object.keys(st.counted).length)+'টি পত্ররন্ধ্র','ok');}}});
  btns();
  AL.loop(cv,function(t){if(st.mode==='scope'){S.draw(x);T(x,(st.face==='lower'?'নিচের':'ওপরের')+' পৃষ্ঠ · গোনা: '+bn(Object.keys(st.counted).length),700,30,'#86efac',14,'right','700');return;}bgc(x,cv);table(x);
   x.save();x.translate(360,200);x.fillStyle='#15803d';x.beginPath();x.moveTo(-180,0);x.quadraticCurveTo(0,-140,190,0);x.quadraticCurveTo(0,140,-180,0);x.fill();x.strokeStyle='#bbf7d0';x.lineWidth=2;x.beginPath();x.moveTo(-180,0);x.lineTo(190,0);for(var i=-3;i<=3;i++){x.moveTo(i*45,0);x.lineTo(i*45+40,(i%2?-1:1)*60);}x.stroke();
    if(st.s>=1){x.fillStyle='rgba(220,252,231,.55)';x.beginPath();x.moveTo(-20,0);x.lineTo(-20+st.peel*1.2,-25-st.peel*0.3);x.lineTo(-20+st.peel*1.2+30,10);x.lineTo(10,25);x.fill();}x.restore();
   T(x,['কোন পৃষ্ঠ থেকে ত্বক তুলবে? নিচের বোতাম থেকে বেছে নাও','পাতার মাঝখান থেকে টেনে টেনে পাতলা ত্বক তুলে আনো','ত্বকটি স্লাইডে রেখে রঞ্জন করো'][st.s]||'',360,40,AMB,15,'center','700');if(st.s===1)T(x,'ত্বক তোলা: '+bn(Math.round(st.peel))+'%',360,370,DIM,13,'center');});
 }});

/* ============ ৩. মূলের অগ্রভাগে মাইটোসিস ============ */
var PH=[['ইন্টারফেজ','নিউক্লিয়াস গোল, নিউক্লিওলাস দেখা যায়, ক্রোমোজোম আলাদা দেখা যায় না'],['প্রোফেজ','ক্রোমাটিন ঘন হয়ে সুতার মতো ক্রোমোজোম দেখা যায়, নিউক্লিয়ার পর্দা মিলিয়ে যায়'],['মেটাফেজ','ক্রোমোজোম কোষের মাঝখানে বিষুবীয় তলে এক সারিতে'],['অ্যানাফেজ','ক্রোমাটিডগুলো দুই মেরুর দিকে সরে যাচ্ছে'],['টেলোফেজ','দুই মেরুতে দুটি নতুন নিউক্লিয়াস, মাঝে কোষপাত']];
AL.reg({id:'root-mitosis',subj:'bio',title:'পেঁয়াজের মূলের অগ্রভাগে মাইটোসিস (হাতে-কলমে)',en:'Onion Root Tip Squash & Mitotic Index',
 obj:['মূলের অগ্রভাগ থেকে স্কোয়াশ স্লাইড তৈরি করা','মাইটোসিসের বিভিন্ন দশা চেনা','মাইটোটিক ইনডেক্স হিসাব করা'],
 equip:['পানিতে গজানো পেঁয়াজের মূল','ব্লেড ও ফরসেপ','কার্নয়ের দ্রবণ (ফিক্সেটিভ)','১N HCl ও ৬০°C পানির পাত্র','অ্যাসিটো-অরসিন রঞ্জক','স্লাইড, কভারস্লিপ, ব্লটিং কাগজ','অণুবীক্ষণ যন্ত্র'],
 steps:['মূলের ডগা থেকে ১–২ cm অংশ কাটো','কার্নয়ের দ্রবণে ফিক্স করো','৬০°C-এ ১N HCl-এ হাইড্রোলাইসিস করো','অ্যাসিটো-অরসিন দিয়ে রঞ্জন করো','কভারস্লিপের ওপর বুড়ো আঙুলে চেপে স্কোয়াশ করো','৪০×-এ ফোকাস করো','অন্তত ১০টি কোষের দশা চিহ্নিত করো'],
 explain:'<p>মূলের ডগার ঠিক পেছনে <b>ভাজক অঞ্চল</b>; এখানকার কোষ অনবরত মাইটোসিসে বিভাজিত হয়। কার্নয়ের দ্রবণ কোষকে ঠিক সেই অবস্থায় থামিয়ে দেয় (ফিক্সেশন)। HCl কোষগুলোর মধ্যপর্দা (পেক্টিন) গলিয়ে আলগা করে, তাই চাপ দিলে কোষগুলো এক স্তরে ছড়িয়ে পড়ে। অ্যাসিটো-অরসিন ক্রোমোজোমকে লালচে-বেগুনি রং করে।</p><p><b>মাইটোটিক ইনডেক্স</b> = বিভাজনরত কোষ (প্রোফেজ + মেটাফেজ + অ্যানাফেজ + টেলোফেজ) ÷ মোট কোষ × ১০০। বেশিরভাগ কোষ ইন্টারফেজে থাকে, কারণ কোষচক্রের প্রায় ৯০% সময় এই দশায় কাটে।</p>',
 quiz:[['মূলের কোন অংশে মাইটোসিস বেশি ঘটে?','ডগার ঠিক পেছনের ভাজক অঞ্চলে',['মূলরোম অঞ্চলে','পরিণত অঞ্চলে','মূলের গোড়ায়'],'অগ্রস্থ ভাজক টিস্যু।'],['HCl দিয়ে হাইড্রোলাইসিস করা হয় কেন?','কোষগুলোকে আলাদা করতে (মধ্যপর্দা গলাতে)',['রং দিতে','কোষ ফোলাতে','DNA ভাঙতে'],'তাই স্কোয়াশে এক স্তর হয়।'],['ক্রোমোজোম বিষুবীয় তলে সারিবদ্ধ থাকে কোন দশায়?','মেটাফেজ',['প্রোফেজ','অ্যানাফেজ','টেলোফেজ'],'গণনার জন্য সবচেয়ে ভালো দশা।'],['৫০টি কোষের ৮টি বিভাজনরত হলে মাইটোটিক ইনডেক্স কত?','১৬%',['৮%','৪২%','৫০%'],'৮ ÷ ৫০ × ১০০।']],
 mount:function(ws,api){var cv=api.cv(720,420,'মূলের অগ্রভাগের পরীক্ষা'),x=cv.getContext('2d'),st={s:0,cut:null,hyd:0,stain:0,squash:0,mode:'scene',lab:{},sel:-1},bar=ctl(ws,''),S=null,cells=[],tm=null;
  function gen(){var R=rng(5),near=st.cut<=2.2,ok=st.hyd>=4&&st.hyd<=10;cells=[];for(var i=0;i<9;i++)for(var j=0;j<7;j++){var r=R(),div=near?0.17:0.04,ph=0;if(r<div){var q=R();ph=q<0.4?1:q<0.6?2:q<0.75?3:4;}
     var jit=ok?14:0;cells.push({x:-200+i*48+(R()-0.5)*jit+(ok?(R()-0.5)*20:0),y:-150+j*46+(R()-0.5)*jit,w:40,h:38,ph:ph,a:R()*6.28,clump:!ok&&R()<0.5});}}
  var spec={fz:60,draw:function(x,s){var sc=st.stain?1:0.3,ov=st.hyd>12;cells.forEach(function(c,k){x.strokeStyle='rgba(150,60,90,'+(0.5*sc)+')';x.lineWidth=1.2/s;x.fillStyle='rgba(235,200,215,'+(0.25*sc)+')';x.fillRect(c.x-c.w/2,c.y-c.h/2,c.w,c.h);x.strokeRect(c.x-c.w/2,c.y-c.h/2,c.w,c.h);
     var col='rgba(140,30,90,'+((ov?0.35:0.9)*sc)+')';x.fillStyle=col;x.strokeStyle=col;x.lineWidth=2/s;
     if(c.ph===0){x.beginPath();x.arc(c.x,c.y,9,0,7);x.fill();x.fillStyle='rgba(80,10,50,'+sc+')';x.beginPath();x.arc(c.x+2,c.y-2,2.5,0,7);x.fill();}
     else if(c.ph===1){x.beginPath();for(var i=0;i<7;i++){x.moveTo(c.x-8+Math.cos(i)*3,c.y-8+i*2.4);x.quadraticCurveTo(c.x+Math.sin(i*2)*8,c.y-4+i*2,c.x+7,c.y-6+i*2.2);}x.stroke();x.setLineDash([2/s,2/s]);x.beginPath();x.arc(c.x,c.y,11,0,7);x.stroke();x.setLineDash([]);}
     else if(c.ph===2){for(var i2=0;i2<7;i2++){x.fillRect(c.x-2,c.y-12+i2*3.5,4,2.4);}}
     else if(c.ph===3){for(var i3=0;i3<6;i3++){x.beginPath();x.moveTo(c.x-12,c.y-9+i3*3.4);x.lineTo(c.x-6,c.y-8+i3*3.4);x.moveTo(c.x+12,c.y-9+i3*3.4);x.lineTo(c.x+6,c.y-8+i3*3.4);x.stroke();}}
     else{x.beginPath();x.arc(c.x-11,c.y,6,0,7);x.arc(c.x+11,c.y,6,0,7);x.fill();x.strokeStyle='rgba(150,60,90,.6)';x.beginPath();x.moveTo(c.x,c.y-16);x.lineTo(c.x,c.y+16);x.stroke();}
     if(c.clump){x.fillStyle='rgba(120,40,80,.25)';x.fillRect(c.x-c.w/2,c.y-c.h/2,c.w,c.h);}
     if(st.lab[k]!=null){x.strokeStyle=st.lab[k]===c.ph?'#22c55e':'#ef4444';x.lineWidth=3/s;x.strokeRect(c.x-c.w/2+2,c.y-c.h/2+2,c.w-4,c.h-4);}if(k===st.sel){x.strokeStyle='#fde047';x.lineWidth=3/s;x.strokeRect(c.x-c.w/2,c.y-c.h/2,c.w,c.h);}});}};
  function btns(){var b='';if(st.s===1)b='<button type="button" class="adv-btn" id="rm_fx">🧪 কার্নয়ের দ্রবণে ডোবাও</button>';if(st.s===2)b='<label>৬০°C, ১N HCl-এ সময়: <b id="rm_hv">০</b> মিনিট<br><input type="range" id="rm_h" min="0" max="20" value="0"></label><button type="button" class="adv-btn" id="rm_ho">✅ তুলে নাও ও ধুয়ে ফেলো</button>';
   if(st.s===3)b='<button type="button" class="adv-btn" id="rm_st">🟣 অ্যাসিটো-অরসিন দাও (১০ মিনিট)</button>';if(st.mode==='scope')b='<span class="adv-empty">কোষে চাপ দাও, তারপর দশা বাছো:</span>'+PH.map(function(p,i){return '<button type="button" class="adv-btn" data-ph="'+i+'">'+p[0]+'</button>';}).join('')+'<button type="button" class="adv-btn pri" id="rm_mi">🧮 মাইটোটিক ইনডেক্স</button>';bar.innerHTML=b;
   if($('rm_fx'))$('rm_fx').onclick=function(){api.done(1,'✅ ফিক্স করা হলো: কোষ বিভাজন ঠিক এই মুহূর্তে থেমে গেল।');st.s=2;btns();};
   if($('rm_h'))$('rm_h').oninput=function(){st.hyd=+this.value;$('rm_hv').textContent=bn(st.hyd);};
   if($('rm_ho'))$('rm_ho').onclick=function(){var h=st.hyd;if(h<1){api.say('আগে কিছুক্ষণ HCl-এ রাখো।','warn');return;}api.done(2,h<4?'⚠️ সময় কম ('+bn(h)+' মিনিট): কোষ ভালোভাবে আলাদা হবে না, স্কোয়াশে জট পাকাবে।':h>10?'⚠️ সময় বেশি ('+bn(h)+' মিনিট): DNA ক্ষতিগ্রস্ত হয়ে রং ফ্যাকাশে হবে।':'✅ ঠিক সময় ('+bn(h)+' মিনিট): মধ্যপর্দা নরম হয়েছে।');st.s=3;btns();};
   if($('rm_st'))$('rm_st').onclick=function(){st.stain=1;api.done(3,'✅ ক্রোমোজোম লালচে-বেগুনি রং ধরেছে।');st.s=4;btns();};
   bar.onclick=function(e){var b=e.target.closest('[data-ph]');if(b){if(st.sel<0){api.say('আগে একটি কোষে চাপ দাও।','warn');return;}var c=cells[st.sel],v=+b.dataset.ph;st.lab[st.sel]=v;api.say(v===c.ph?'✅ ঠিক: '+PH[v][0]+'। '+PH[v][1]:'❌ এটা '+PH[c.ph][0]+': '+PH[c.ph][1],v===c.ph?'ok':'warn');st.sel=-1;if(Object.keys(st.lab).length>=10)api.done(6,'✅ ১০টি কোষ চিহ্নিত হয়েছে।');}
     if(e.target.id==='rm_mi'){var tot=cells.length,dv=cells.filter(function(c){return c.ph>0;}).length,ok=0,n=0;Object.keys(st.lab).forEach(function(k){n++;if(st.lab[k]===cells[k].ph)ok++;});var cnt=[0,0,0,0,0];cells.forEach(function(c){cnt[c.ph]++;});
       api.result('<p>দৃষ্টিক্ষেত্রে মোট কোষ '+bn(tot)+'টি: '+PH.map(function(p,i){return p[0]+' '+bn(cnt[i]);}).join(', ')+'</p><p>মাইটোটিক ইনডেক্স = '+bn(dv)+' ÷ '+bn(tot)+' × ১০০ = <b>'+fx(dv/tot*100,1)+'%</b>'+(st.cut>2.2?' (মূলের ডগা থেকে বেশি দূরে কাটায় বিভাজনরত কোষ খুব কম)':'')+'</p><p>তোমার চিহ্নিত '+bn(n)+'টি কোষের '+bn(ok)+'টি সঠিক।</p>');api.note('মাইটোটিক ইনডেক্স '+fx(dv/tot*100,1)+'%');}};}
  AL.ptr(cv,{down:function(p){if(st.mode==='scope'){S.down(p);return;}if(st.s===0)st.kn={x:p.x};if(st.s===4&&Math.hypot(p.x-430,p.y-240)<70)st.pr={y:p.y};},
   drag:function(p){if(st.mode==='scope'){S.drag(p);return;}if(st.kn)st.kn.x=p.x;if(st.pr){st.squash=Math.min(100,Math.max(st.squash,(p.y-st.pr.y)*1.4));}},
   up:function(p){if(st.mode==='scope'){if(S.up())return;if(S.st.mag!==40||Math.abs(S.blur())>1.5){api.say('আগে ৪০×-এ পরিষ্কার ফোকাস করো।','warn');return;}if(!api.isDone(5))api.done(5,'✅ পরিষ্কার ফোকাস।');var u=S.toUm(p);st.sel=-1;cells.forEach(function(c,k){if(Math.abs(u.x-c.x)<c.w/2&&Math.abs(u.y-c.y)<c.h/2)st.sel=k;});if(st.sel>=0)api.say('কোষ বাছা হলো। এবার নিচ থেকে দশা বাছো।','info');return;}
     if(st.kn&&st.s===0){var cm=(660-st.kn.x)/110;st.kn=null;if(cm<0.3||cm>5){api.say('মূলের ওপর ব্লেড টানো।','warn');return;}st.cut=cm;api.done(0,cm<=2.2?'✅ ডগা থেকে '+fx(cm,1)+' cm কাটা হলো: ভাজক অঞ্চল এতে আছে।':'⚠️ ডগা থেকে '+fx(cm,1)+' cm দূরে কাটা হলো: শুধু ১–২ cm ডগাই দরকার, বাকিটা পরিণত কোষ।');st.s=1;btns();}
     if(st.pr){st.pr=null;if(st.squash>=60){api.done(4,'✅ কোষ এক স্তরে ছড়িয়ে পড়েছে।');gen();st.mode='scope';S=Scope(ws,cv,spec,{say:api.say,lim:260});btns();api.say('৪০×-এ ফোকাস করে কোষ বাছো।','info');}else api.say('আরও জোরে নিচের দিকে টেনে চাপ দাও।','warn');}}});
  btns();
  AL.loop(cv,function(t){if(st.mode==='scope'){S.draw(x);return;}bgc(x,cv);table(x);
   if(st.s===0){x.fillStyle='#a16207';x.beginPath();x.ellipse(110,200,70,60,0,0,7);x.fill();x.strokeStyle='#fef3c7';x.lineWidth=5;x.beginPath();x.moveTo(170,200);x.lineTo(660,200);x.stroke();x.fillStyle='#fde68a';x.beginPath();x.arc(660,200,6,0,7);x.fill();
     for(var c=0;c<=5;c++){x.fillStyle=DIM;x.fillRect(660-c*110,215,1,10);T(x,bn(c)+' cm',660-c*110,240,DIM,11,'center');}x.fillStyle='rgba(253,224,71,.25)';x.fillRect(660-2*110,190,2*110,20);T(x,'ভাজক অঞ্চল',605,182,'#fde047',11,'center');
     if(st.kn){x.strokeStyle='#e5e7eb';x.lineWidth=3;x.beginPath();x.moveTo(st.kn.x,150);x.lineTo(st.kn.x,250);x.stroke();}T(x,'পেঁয়াজের মূল: ব্লেড টেনে যেখানে কাটবে সেখানে ছাড়ো',360,40,AMB,15,'center','700');}
   else{slide(x,300,200,260,80);var tc=st.s>=4?'rgba(168,85,247,.55)':st.s>=3?'rgba(250,204,21,.4)':'rgba(255,255,255,.6)';x.fillStyle=tc;x.fillRect(420,230,22-st.squash*0.1,20+st.squash*0.3);
     if(st.s===2){x.fillStyle='rgba(96,165,250,.25)';x.fillRect(80,180,140,120);x.strokeStyle='#93c5fd';x.strokeRect(80,180,140,120);T(x,'৬০°C পানির পাত্র + HCl টিউব',150,170,'#93c5fd',12,'center');}
     if(st.s===4){x.fillStyle='rgba(220,235,255,.35)';x.fillRect(400,215,60,60);x.fillStyle='#f2c7a5';x.beginPath();x.ellipse(430,200+st.squash*0.4,30,22,0,0,7);x.fill();T(x,'বুড়ো আঙুল: নিচের দিকে টেনে চাপো ('+bn(Math.round(st.squash))+'%)',430,150,AMB,13,'center','700');}
     T(x,['','মূলের টুকরাটি কার্নয়ের দ্রবণে ফিক্স করো','HCl-এ কত মিনিট রাখবে ঠিক করো','রঞ্জন করো','স্লাইডে কভারস্লিপ দিয়ে স্কোয়াশ করো'][st.s]||'',360,40,AMB,15,'center','700');}});
 }});

/* ============ ৪. আলুতে অভিস্রবণ ============ */
AL.reg({id:'potato-osmosis',subj:'bio',title:'আলুর টুকরোয় অভিস্রবণ: আইসোটনিক ঘনমাত্রা নির্ণয়',en:'Osmosis in Potato Cylinders',
 obj:['বিভিন্ন ঘনমাত্রার চিনির দ্রবণে আলুর টুকরোর ভর পরিবর্তন মাপা','লেখচিত্র থেকে আলুর কোষরসের সমান (আইসোটনিক) ঘনমাত্রা বের করা','অভিস্রবণ ও পানি বিভবের ধারণা'],
 equip:['আলু, কর্ক বোরার, ছুরি ও রুলার','ডিজিটাল নিক্তি','৬টি বিকার: ০, ০.২, ০.৪, ০.৬, ০.৮, ১.০ M সুক্রোজ','টিস্যু পেপার','স্টপওয়াচ'],
 steps:['কর্ক বোরার দিয়ে আলু থেকে ৬টি সমান টুকরো কাটো','প্রতিটি টুকরো ওজন করো','প্রতিটি টুকরো একটি বিকারে রাখো','নির্দিষ্ট সময় অপেক্ষা করো','টুকরো তুলে মুছে আবার ওজন করো','লেখচিত্র থেকে আইসোটনিক ঘনমাত্রা বের করো'],
 explain:'<p>আলুর কোষরসের চেয়ে লঘু দ্রবণে (হাইপোটনিক) পানি কোষে ঢোকে, তাই টুকরো ভারী ও শক্ত হয়। গাঢ় দ্রবণে (হাইপারটনিক) পানি বেরিয়ে যায়, টুকরো হালকা ও নরম হয় (প্লাজমোলাইসিস)। যে ঘনমাত্রায় ভরের কোনো পরিবর্তন হয় না, সেটাই কোষরসের সমান (আইসোটনিক)।</p><p>শতকরা পরিবর্তন = (শেষ ভর − প্রথম ভর) ÷ প্রথম ভর × ১০০। শতকরায় হিসাব করি কারণ টুকরোগুলোর শুরুর ভর একটু আলাদা হতে পারে। টুকরো বের করে <b>আলতো মুছে</b> নিতে হয়, নইলে গায়ে লেগে থাকা দ্রবণের ভর যোগ হয়ে যায়।</p>',
 quiz:[['হাইপোটনিক দ্রবণে আলুর টুকরোর কী হয়?','ভর বাড়ে',['ভর কমে','কোনো পরিবর্তন নেই','গলে যায়'],'পানি কোষে ঢোকে।'],['ভরের কোনো পরিবর্তন না হলে দ্রবণটি কী?','আইসোটনিক',['হাইপারটনিক','হাইপোটনিক','সম্পৃক্ত'],'কোষরসের সমান ঘনমাত্রা।'],['ভরের পরিবর্তন শতকরায় হিসাব করা হয় কেন?','টুকরোগুলোর শুরুর ভর আলাদা হতে পারে বলে',['সহজে গুনতে','বড় সংখ্যা পেতে','নিক্তির ত্রুটি দূর করতে'],'তুলনা ন্যায্য হয়।']],
 mount:function(ws,api){var cv=api.cv(720,420,'আলুর অভিস্রবণ পরীক্ষা'),x=cv.getContext('2d'),C=[0,0.2,0.4,0.6,0.8,1.0],R=rng(9),iso=0.28+R()*0.08,st={s:0,cyl:[],t:0},bar=ctl(ws,''),drag=null;
  function btns(){var b='';if(st.s===1)b='<button type="button" class="adv-btn" id="po_w">⚖️ সব টুকরো ওজন করো</button>';if(st.s===3)b='<label>অপেক্ষা: <b id="po_tv">০</b> মিনিট<br><input type="range" id="po_t" min="0" max="120" step="10" value="0"></label><button type="button" class="adv-btn" id="po_go">⏱️ অপেক্ষা শেষ</button>';
   if(st.s===4)b='<button type="button" class="adv-btn" id="po_bl">🧻 টিস্যুতে মুছে ওজন করো</button><button type="button" class="adv-btn" id="po_nb">না মুছেই ওজন করো</button>';bar.innerHTML=b;
   if($('po_w'))$('po_w').onclick=function(){st.cyl.forEach(function(c){c.m0=c.m;});api.done(1,'✅ প্রতিটি টুকরোর প্রথম ভর লেখা হলো।');st.s=2;btns();api.say('এবার প্রতিটি টুকরো টেনে একটি করে বিকারে রাখো।','info');};
   if($('po_t'))$('po_t').oninput=function(){st.t=+this.value;$('po_tv').textContent=bn(st.t);};
   if($('po_go'))$('po_go').onclick=function(){if(st.t<10){api.say('কিছুক্ষণ অপেক্ষা করো।','warn');return;}api.done(3,'✅ '+bn(st.t)+' মিনিট পার হলো।');st.s=4;btns();};
   if($('po_bl'))$('po_bl').onclick=function(){weigh(true);};if($('po_nb'))$('po_nb').onclick=function(){weigh(false);};}
  function weigh(bl){var k=1-Math.exp(-st.t/45);st.cyl.forEach(function(c){var ch=22*(iso-C[c.b])/(iso+C[c.b]+0.15)*k+(R()-0.5)*0.6;c.m1=c.m0*(1+ch/100)+(bl?0:0.09+R()*0.04);c.pc=(c.m1-c.m0)/c.m0*100;});
   api.done(4,bl?'✅ মুছে ওজন করা হলো।':'⚠️ না মুছে ওজন করায় গায়ে লেগে থাকা দ্রবণের ভর যোগ হয়ে গেল (সব মান একটু বেশি)।');var pts=st.cyl.map(function(c){return [C[c.b],c.pc];}).sort(function(a,b){return a[0]-b[0];});
   var est=null;for(var i=1;i<pts.length;i++)if(pts[i-1][1]>=0&&pts[i][1]<0){est=pts[i-1][0]+(pts[i][0]-pts[i-1][0])*pts[i-1][1]/(pts[i-1][1]-pts[i][1]);}st.est=est;
   api.done(5,'✅ লেখচিত্র তৈরি।');api.result('<table class="adv-tbl" style="width:100%;border-collapse:collapse"><tr><th>সুক্রোজ (M)</th><th>প্রথম ভর (g)</th><th>শেষ ভর (g)</th><th>পরিবর্তন (%)</th></tr>'+st.cyl.slice().sort(function(a,b){return a.b-b.b;}).map(function(c){return '<tr><td>'+fx(C[c.b],1)+'</td><td>'+fx(c.m0,2)+'</td><td>'+fx(c.m1,2)+'</td><td>'+(c.pc>=0?'+':'')+fx(c.pc,1)+'</td></tr>';}).join('')+'</table><p>লেখচিত্র শূন্য রেখা কাটে ≈ <b>'+(est!=null?fx(est,2)+' M':'—')+'</b> সুক্রোজে: এটাই আলুর কোষরসের আইসোটনিক ঘনমাত্রা।</p>');api.note('আইসোটনিক ঘনমাত্রা ≈ '+(est!=null?fx(est,2):'?')+' M');st.s=5;btns();}
  AL.ptr(cv,{down:function(p){if(st.s===0&&Math.hypot(p.x-130,p.y-180)<90&&st.cyl.length<6){st.cyl.push({m:2+R()*0.4,b:-1,x:260+st.cyl.length*28,y:120});if(st.cyl.length===6){api.done(0,'✅ ৬টি সমান টুকরো কাটা হলো।');st.s=1;btns();}}
     if(st.s===2)st.cyl.forEach(function(c,i){if(c.b<0&&Math.abs(p.x-c.x)<12&&Math.abs(p.y-c.y)<26)drag=c;});},
   drag:function(p){if(drag){drag.x=p.x;drag.y=p.y;}},
   up:function(p){if(!drag)return;var c=drag;drag=null;C.forEach(function(v,i){var bx=70+i*110;if(Math.abs(p.x-bx)<45&&p.y>250&&!st.cyl.some(function(q){return q.b===i;})){c.b=i;c.x=bx;c.y=330;}});if(c.b<0){c.x=260+st.cyl.indexOf(c)*28;c.y=120;}
     if(st.cyl.every(function(q){return q.b>=0;})&&st.s===2){api.done(2,'✅ প্রতিটি বিকারে একটি টুকরো।');st.s=3;btns();}}});
  btns();
  AL.loop(cv,function(t){bgc(x,cv);table(x);if(st.s===0){x.fillStyle='#d6a75a';x.beginPath();x.ellipse(130,180,90,70,0.2,0,7);x.fill();T(x,'আলুতে চাপ দিয়ে কর্ক বোরারে টুকরো কাটো ('+bn(st.cyl.length)+'/৬)',360,40,AMB,15,'center','700');}
   C.forEach(function(v,i){var bx=70+i*110;x.fillStyle='rgba(125,211,252,'+(0.12+v*0.25)+')';x.fillRect(bx-40,300,80,90);x.strokeStyle='rgba(220,235,255,.8)';x.strokeRect(bx-40,280,80,110);T(x,fx(v,1)+' M',bx,272,INK,13,'center','700');});
   st.cyl.forEach(function(c){var k=st.s>=4?1+((c.pc||0)/100)*3:1;x.fillStyle=st.s>=4&&(c.pc||0)<0?'#c9a15a':'#f2d398';x.fillRect(c.x-8*k,c.y-24,16*k,48);x.strokeStyle='#92400e';x.strokeRect(c.x-8*k,c.y-24,16*k,48);if(c.m0!=null)T(x,fx(c.m0,2)+' g',c.x,c.y-30,DIM,10,'center');if(c.m1!=null)T(x,(c.pc>=0?'+':'')+fx(c.pc,1)+'%',c.x,c.y+40,c.pc>=0?'#86efac':'#fca5a5',11,'center','700');});
   if(st.s>=5){var X=function(v){return 420+v*270;},Y=function(v){return 150-v*4;};x.fillStyle='rgba(11,20,36,.85)';x.fillRect(400,40,310,200);x.strokeStyle=DIM;x.beginPath();x.moveTo(420,60);x.lineTo(420,230);x.moveTo(420,Y(0));x.lineTo(700,Y(0));x.stroke();T(x,'% পরিবর্তন বনাম ঘনমাত্রা',555,56,DIM,11,'center');
    var P=st.cyl.slice().sort(function(a,b){return a.b-b.b;});x.strokeStyle='#2dd4bf';x.lineWidth=2;x.beginPath();P.forEach(function(c,i){var px=X(C[c.b]),py=Y(c.pc);i?x.lineTo(px,py):x.moveTo(px,py);});x.stroke();P.forEach(function(c){x.fillStyle='#2dd4bf';x.beginPath();x.arc(X(C[c.b]),Y(c.pc),4,0,7);x.fill();});
    if(st.est!=null){x.fillStyle=AMB;x.beginPath();x.arc(X(st.est),Y(0),6,0,7);x.fill();T(x,fx(st.est,2)+' M',X(st.est),Y(0)-10,AMB,12,'center','700');}}
   if(st.s===2)T(x,'প্রতিটি টুকরো টেনে আলাদা বিকারে রাখো',360,40,AMB,15,'center','700');});
 }});

/* ============ ৫. খাদ্য উপাদান পরীক্ষা ============ */
AL.reg({id:'food-tests',subj:'bio',title:'খাদ্য উপাদান শনাক্তকরণ (আয়োডিন, বেনেডিক্ট, বাইউরেট, সুদান-III)',en:'Food Tests',
 obj:['শর্করা, আমিষ ও স্নেহপদার্থ শনাক্ত করার পরীক্ষা নিজে করা','বিজারক ও অবিজারক শর্করার পার্থক্য বোঝা','অজানা খাদ্যের উপাদান বের করা'],
 equip:['টেস্টটিউব ও স্ট্যান্ড','আয়োডিন দ্রবণ','বেনেডিক্ট দ্রবণ ও গরম পানির পাত্র','বাইউরেট বিকারক (NaOH + লঘু CuSO₄)','সুদান-III রঞ্জক','খাদ্যের নমুনা'],
 steps:['একটি খাদ্য নমুনা টেস্টটিউবে নাও','একটি বিকারক বোতলে চাপ দিয়ে টিউবে দাও','বেনেডিক্টের পর টিউব টেনে গরম পানিতে রাখো','অন্তত তিনটি ভিন্ন পরীক্ষা করো','রহস্য নমুনার উপাদান ঠিকভাবে শনাক্ত করো'],
 explain:'<p><b>আয়োডিন পরীক্ষা:</b> শ্বেতসার (স্টার্চ) থাকলে নীল-কালো রং (আয়োডিন অণু স্টার্চের সর্পিল শিকলে ঢুকে যায়)। <b>বেনেডিক্ট পরীক্ষা:</b> গ্লুকোজের মতো বিজারক শর্করা গরম করলে নীল Cu²⁺-কে বিজারিত করে ইটলাল Cu₂O অধঃক্ষেপ দেয় (পরিমাণ অনুযায়ী সবুজ → হলুদ → কমলা → ইটলাল)। সুক্রোজ অবিজারক, তাই দেয় না। <b>বাইউরেট পরীক্ষা:</b> প্রোটিনের পেপটাইড বন্ধন Cu²⁺-এর সাথে বেগুনি জটিল যৌগ গড়ে। <b>সুদান-III:</b> স্নেহপদার্থে দ্রবীভূত হয়ে তেলের স্তর লাল করে।</p>',
 quiz:[['স্টার্চ শনাক্ত করতে কোন বিকারক?','আয়োডিন দ্রবণ',['বেনেডিক্ট','বাইউরেট','সুদান-III'],'নীল-কালো রং।'],['কোনটি বেনেডিক্ট পরীক্ষায় ইটলাল অধঃক্ষেপ দেয় না?','সুক্রোজ',['গ্লুকোজ','ফ্রুক্টোজ','ল্যাকটোজ'],'সুক্রোজ অবিজারক শর্করা।'],['বাইউরেট পরীক্ষায় প্রোটিন থাকলে কী রং হয়?','বেগুনি',['নীল-কালো','ইটলাল','লাল তেলের স্তর'],'পেপটাইড বন্ধনের পরীক্ষা।'],['বেনেডিক্ট পরীক্ষার জন্য কী জরুরি?','গরম করা',['ঠান্ডা করা','আলো','অন্ধকার'],'ফুটন্ত পানির পাত্রে।']],
 mount:function(ws,api){var cv=api.cv(720,420,'খাদ্য পরীক্ষার টেবিল'),x=cv.getContext('2d'),SM=[['ভাতের মাড়',{st:1}],['গ্লুকোজ দ্রবণ',{rs:1}],['চিনির দ্রবণ (সুক্রোজ)',{}],['ডিমের সাদা অংশ',{pr:1}],['সরিষার তেল',{li:1}],['দুধ',{pr:1,rs:1,li:1}],['❓ রহস্য নমুনা',null]],R=rng(Date.now()%9973),myst=[{st:1,pr:1},{rs:1,li:1},{pr:1,li:1},{st:1,rs:1}][Math.floor(R()*4)],
   RG=[['আয়োডিন','#92400e','io'],['বেনেডিক্ট','#2563eb','be'],['বাইউরেট','#60a5fa','bi'],['সুদান-III','#dc2626','su']],tubes=[],cur=null,drag=null,tests={},bar=ctl(ws,'<label>নমুনা:<br><select id="ft_s">'+SM.map(function(s,i){return '<option value="'+i+'">'+s[0]+'</option>';}).join('')+'</select></label><button type="button" class="adv-btn" id="ft_n">🧪 নতুন টিউবে নমুনা নাও</button><span id="ft_g"></span>');
  $('ft_n').onclick=function(){if(tubes.length>=6)tubes.shift();var si=+$('ft_s').value;cur={s:si,c:SM[si][1]||myst,r:null,heat:0,x:80+tubes.length*100,y:170};tubes.push(cur);tubes.forEach(function(q,i){q.x=80+i*100;});api.done(0,'✅ '+SM[si][0]+' টিউবে নেওয়া হলো। এবার একটি বিকারক বোতলে চাপ দাও।');guess();};
  var KN=[['st','স্টার্চ'],['rs','বিজারক শর্করা'],['pr','প্রোটিন'],['li','স্নেহ']];
  function guess(){$('ft_g').innerHTML=+$('ft_s').value===6?'<span class="adv-empty">রহস্য নমুনায় আছে:</span>'+KN.map(function(k){return '<label style="font-weight:600"><input type="checkbox" data-g="'+k[0]+'"> '+k[1]+'</label>';}).join(' ')+'<button type="button" class="adv-btn" id="ft_q">🕵️ উত্তর যাচাই</button>':'';
   if($('ft_q'))$('ft_q').onclick=function(){var ok=true,want=[];KN.forEach(function(k){var c=document.querySelector('#ft_g [data-g="'+k[0]+'"]').checked;if(!!myst[k[0]]!==c)ok=false;if(myst[k[0]])want.push(k[1]);});
    api.say(ok?'🎉 ঠিক! রহস্য নমুনায় আছে: '+want.join(', '):'❌ হয়নি। ফলাফলের টেবিল দেখে আরও পরীক্ষা করো।',ok?'ok':'warn');if(ok)api.done(4,'✅ রহস্য নমুনা শনাক্ত!');};}
  $('ft_s').onchange=guess;
  function react(tb){var c=tb.c,r=tb.r;if(r==='io')return c.st?['#1e1b4b','নীল-কালো: স্টার্চ আছে']:['#d97706','হলুদ-বাদামি থাকে: স্টার্চ নেই'];if(r==='bi')return c.pr?['#7c3aed','বেগুনি: প্রোটিন আছে']:['#60a5fa','নীল থাকে: প্রোটিন নেই'];if(r==='su')return c.li?['#dc2626','ওপরে লাল তেলের স্তর: স্নেহ আছে']:['#fca5a5','লাল রং পুরো দ্রবণে ছড়ানো: স্নেহ নেই'];
   if(r==='be'){if(tb.heat<1)return ['#2563eb','নীল (এখনো গরম করা হয়নি)'];return c.rs?['#b45309','ইটলাল অধঃক্ষেপ: বিজারক শর্করা আছে']:['#2563eb','নীল থাকে: বিজারক শর্করা নেই'];}return null;}
  function log(tb){var o=react(tb);if(!o||(tb.r==='be'&&tb.heat<1))return;var key=tb.s+'_'+tb.r;if(tests[key])return;tests[key]=o[1];var kinds={};Object.keys(tests).forEach(function(k){kinds[k.split('_')[1]]=1;});if(Object.keys(kinds).length>=3)api.done(3,'✅ তিন ধরনের পরীক্ষা করা হলো।');
   api.result('<table class="adv-tbl" style="width:100%;border-collapse:collapse"><tr><th>নমুনা</th><th>পরীক্ষা</th><th>পর্যবেক্ষণ ও সিদ্ধান্ত</th></tr>'+Object.keys(tests).map(function(k){var a=k.split('_');return '<tr><td>'+SM[+a[0]][0]+'</td><td>'+RG.filter(function(g){return g[2]===a[1];})[0][0]+'</td><td>'+tests[k]+'</td></tr>';}).join('')+'</table>');api.note(SM[tb.s][0]+' + '+RG.filter(function(g){return g[2]===tb.r;})[0][0]+': '+o[1]);}
  AL.ptr(cv,{down:function(p){RG.forEach(function(g,i){var bx=110+i*130;if(Math.abs(p.x-bx)<30&&p.y>40&&p.y<110){if(!cur){api.say('আগে নিচের বোতাম চেপে একটি টিউবে নমুনা নাও।','warn');return;}if(cur.r){api.say('এই টিউবে আগেই বিকারক দেওয়া আছে। নতুন টিউব নাও।','warn');return;}cur.r=g[2];cur.t0=performance.now();api.done(1,'✅ '+g[0]+' দেওয়া হলো।');if(g[2]==='be')api.say('বেনেডিক্টের পর টিউবটি টেনে ডানের গরম পানির পাত্রে রাখো।','info');else setTimeout(function(){log(cur);},900);}});
     tubes.forEach(function(tb){if(Math.abs(p.x-tb.x)<16&&p.y>tb.y-10&&p.y<tb.y+120)drag=tb;});},
   drag:function(p){if(drag){drag.x=p.x;drag.y=p.y-50;}},
   up:function(p){if(!drag)return;var tb=drag;drag=null;if(p.x>600&&p.y>200){tb.inBath=true;tb.x=650;tb.y=230;if(tb.r==='be'){tb.hs=performance.now();api.done(2,'✅ ফুটন্ত পানিতে ৩–৫ মিনিট (এখানে কয়েক সেকেন্ড)।');}}else{tb.inBath=false;var i=tubes.indexOf(tb);tb.x=80+i*100;tb.y=170;}}});
  AL.loop(cv,function(t){bgc(x,cv);table(x);RG.forEach(function(g,i){var bx=110+i*130;x.fillStyle=g[1];x.fillRect(bx-18,60,36,50);x.fillStyle='#e5e7eb';x.fillRect(bx-8,46,16,14);T(x,g[0],bx,128,INK,12,'center','700');});T(x,'বিকারক বোতল (চাপ দাও)',360,24,DIM,12,'center');
   x.fillStyle='rgba(96,165,250,.2)';x.fillRect(600,250,110,140);x.strokeStyle='#93c5fd';x.strokeRect(600,250,110,140);T(x,'গরম পানি ১০০°C',655,242,'#93c5fd',11,'center');for(var b=0;b<5;b++){x.fillStyle='rgba(224,242,254,.6)';x.beginPath();x.arc(615+b*20,380-((t*40+b*13)%120),3,0,7);x.fill();}
   tubes.forEach(function(tb){if(tb.inBath&&tb.r==='be'&&tb.hs){var nh=Math.min(1,(performance.now()-tb.hs)/3000);if(nh>=1&&tb.heat<1){tb.heat=1;log(tb);}else tb.heat=Math.max(tb.heat,nh*0.99);}
     var o=react(tb),base=[220,230,240],col=o?o[0]:'rgba(240,240,230,.5)';x.save();x.beginPath();x.rect(tb.x-12,tb.y,24,110);x.clip();x.fillStyle=tb.r?col:'rgba(240,240,230,.5)';x.fillRect(tb.x-12,tb.y+50,24,60);
     if(tb.r==='su'&&tb.c.li){x.fillStyle='#dc2626';x.fillRect(tb.x-12,tb.y+44,24,10);}if(tb.r==='be'&&tb.c.rs&&tb.heat>=1){x.fillStyle='#9a3412';x.fillRect(tb.x-12,tb.y+96,24,14);}x.restore();
     x.strokeStyle='rgba(220,235,255,.85)';x.lineWidth=2;x.strokeRect(tb.x-12,tb.y,24,110);T(x,SM[tb.s][0].slice(0,9),tb.x,tb.y+128,DIM,10,'center');});
   if(!tubes.length)T(x,'নিচে নমুনা বেছে "নতুন টিউবে নমুনা নাও" চাপো',360,230,AMB,15,'center','700');});
 }});
})();
