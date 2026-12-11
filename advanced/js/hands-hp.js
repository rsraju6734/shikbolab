/* ShikboLab অ্যাডভান্সড ল্যাব: বইয়ের ব্যবহারিকের সাধারণ কাঠামো (advanced/js/hands-hp.js)
   AL.hp(def) একটি ধাপে-ধাপে হাতে-কলমে পরীক্ষা নিবন্ধন করে। প্রতিটি ধাপের ধরন:
   pick (ঠিক কাজ/বিকারক বাছাই), slider (পরিমাণ/সময় ঠিক করা), drag (যন্ত্র টেনে জায়গামতো রাখা),
   click (কোথায় কাটবে/ছোঁবে)। ধাপ শেষে নমুনার অংশ খুঁজে বের করার পর্যবেক্ষণ পর্ব (parts)।
   go:true হলে ভুল মান নিয়েও এগোনো যায়, আর তার প্রভাব ফলাফলে দেখা যায়। */
(function(){
'use strict';
var T=AL.T,bn=AL.bn,BG='#0b1424',INK='#e6edf5',DIM='#9fb3c8',AMB='#ffd166',GR='#86efac';
var H={T:T,bn:bn,fx:AL.fx,BG:BG,INK:INK,DIM:DIM,AMB:AMB,GR:GR};
H.bg=function(x){x.fillStyle=BG;x.fillRect(0,0,720,420);};
H.bench=function(x){var g=x.createLinearGradient(0,330,0,420);g.addColorStop(0,'#3b2f2a');g.addColorStop(1,'#241c18');x.fillStyle=g;x.fillRect(0,330,720,90);};
H.ell=function(x,X,Y,rx,ry,f,s,w,rot){x.beginPath();x.ellipse(X,Y,Math.abs(rx),Math.abs(ry),rot||0,0,7);if(f){x.fillStyle=f;x.fill();}if(s){x.strokeStyle=s;x.lineWidth=w||1;x.stroke();}};
H.line=function(x,p,col,w,cap){x.strokeStyle=col;x.lineWidth=w||2;x.lineCap=cap||'round';x.beginPath();x.moveTo(p[0][0],p[0][1]);for(var i=1;i<p.length;i++)x.lineTo(p[i][0],p[i][1]);x.stroke();x.lineCap='butt';};
H.poly=function(x,p,f,s,w){x.beginPath();x.moveTo(p[0][0],p[0][1]);for(var i=1;i<p.length;i++)x.lineTo(p[i][0],p[i][1]);x.closePath();if(f){x.fillStyle=f;x.fill();}if(s){x.strokeStyle=s;x.lineWidth=w||1;x.stroke();}};
H.hl=function(S,k,t,c){return S.sel===k?'rgba(255,209,102,'+(0.65+0.35*Math.sin(t*6))+')':c;};
H.flame=function(x,X,Y,t,col){var f=1+Math.sin(t*19)*0.08;x.fillStyle=col||'rgba(96,165,250,.85)';x.beginPath();x.moveTo(X-10,Y);x.quadraticCurveTo(X-12,Y-30*f,X,Y-52*f);x.quadraticCurveTo(X+12,Y-30*f,X+10,Y);x.fill();x.fillStyle='#4b5563';x.fillRect(X-8,Y,16,44);x.fillRect(X-18,Y+40,36,8);};
H.tube=function(x,X,Y,h,fr,col,w){w=w||26;if(fr>0){x.fillStyle=col;x.fillRect(X-w/2+2,Y+h*(1-fr),w-4,h*fr-w/2);x.beginPath();x.arc(X,Y+h-w/2,w/2-2,0,Math.PI);x.fill();}x.strokeStyle='rgba(226,232,240,.85)';x.lineWidth=2;x.beginPath();x.moveTo(X-w/2,Y);x.lineTo(X-w/2,Y+h-w/2);x.arc(X,Y+h-w/2,w/2,Math.PI,0,true);x.lineTo(X+w/2,Y);x.stroke();};
H.beaker=function(x,X,Y,w,h,fr,col){if(fr>0){x.fillStyle=col;x.fillRect(X+2,Y+h*(1-fr),w-4,h*fr-2);}x.strokeStyle='rgba(226,232,240,.85)';x.lineWidth=2;x.beginPath();x.moveTo(X,Y);x.lineTo(X,Y+h);x.lineTo(X+w,Y+h);x.lineTo(X+w,Y);x.stroke();};
H.flask=function(x,X,Y,fr,col){var p=[[X-8,Y],[X-8,Y+30],[X-45,Y+100],[X+45,Y+100],[X+8,Y+30],[X+8,Y]];if(fr>0){var y0=Y+100-70*fr,k=(Y+100-y0)/70;x.fillStyle=col;x.beginPath();x.moveTo(X-45,Y+100);x.lineTo(X-(45-37*k),y0);x.lineTo(X+(45-37*k),y0);x.lineTo(X+45,Y+100);x.fill();}H.poly(x,p,null,'rgba(226,232,240,.85)',2);};
/* অণুবীক্ষণের গোল দৃশ্য: fn(x) কেন্দ্র (0,0) ধরে আঁকে; blur px */
H.scope=function(x,fn,blur,light){x.save();x.beginPath();x.arc(360,215,185,0,7);x.clip();x.fillStyle=light||'#eef2f0';x.fillRect(170,25,380,380);x.translate(360,215);try{x.filter=blur>0.3?'blur('+blur.toFixed(1)+'px)':'none';}catch(e){}fn(x);try{x.filter='none';}catch(e){}x.restore();
 var g=x.createRadialGradient(360,215,130,360,215,185);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.5)');x.fillStyle=g;x.beginPath();x.arc(360,215,185,0,7);x.fill();x.strokeStyle='#1f2937';x.lineWidth=6;x.beginPath();x.arc(360,215,185,0,7);x.stroke();};
H.scopeBody=function(x,stage){x.fillStyle='#374151';x.fillRect(470,330,200,16);x.fillRect(600,120,26,215);x.fillStyle='#4b5563';x.beginPath();x.moveTo(600,130);x.lineTo(520,90);x.lineTo(505,110);x.lineTo(590,160);x.fill();x.fillRect(500,60,26,50);x.fillStyle='#6b7280';x.fillRect(505,150,16,40);x.fillStyle='#1f2937';x.fillRect(470,240,140,10);if(stage)stage();x.fillStyle='#9ca3af';x.beginPath();x.arc(625,230,12,0,7);x.fill();};
AL.H=H;

function ctl(ws){var d=document.createElement('div');d.className='adv-ctl';ws.appendChild(d);return d;}
AL.hp=function(def){var nf=def.find||(def.parts?Math.min(4,def.parts.length):0);def.find=nf;
 var steps=def.proc.map(function(s){return s.n;});if(def.parts)steps.push('পর্যবেক্ষণ: নমুনার '+bn(nf)+'টি অংশ খুঁজে বের করো');
 AL.reg({id:def.id,subj:def.subj,grp:def.grp,title:def.title,en:def.en,obj:def.obj,equip:def.equip,steps:steps,explain:def.explain,quiz:def.quiz,_def:def,mount:function(ws,api){run(ws,api,def);}});};

function run(ws,api,def){
 var cv=api.cv(720,420,def.title),x=cv.getContext('2d'),bar=ctl(ws),P=def.proc,S;
 function fresh(){S={s:0,v:{},bad:{},ph:'proc',sel:null,tgt:null,found:0,seen:{},drag:false,tp:null,t:0,t0:0,ev:{}};if(def.init)def.init(S);startStep();}
 function cur(){return P[S.s];}
 function startStep(){var st=cur();S.t0=S.t;if(st&&st.t==='drag')S.tp={x:st.from[0],y:st.from[1]};if(st&&st.t==='slider'&&S.v[st.k]==null)S.v[st.k]=st.v0!=null?st.v0:st.min;paint();}
 function next(msg,warn){api.done(S.s);if(warn)api.say('⚠️ '+msg,'warn');else api.say('✅ '+(msg||'ঠিক।'),'ok');if(cur().after)cur().after(S);S.s++;
  if(S.s>=P.length){if(def.parts){S.ph='obs';pickT();}else finish();S.t0=S.t;paint();}else startStep();}
 function finish(){S.ph='done';api.result(def.result?def.result(S):'<p>✅ সব ধাপ শেষ।</p>');}
 function PS(){return def.partsFn?def.partsFn(S):def.parts;}
 function pickT(){var left=PS().filter(function(p){return !S.seen[p[0]];});S.tgt=left[Math.floor(Math.random()*left.length)][0];}
 function part(k){var a=PS();for(var i=0;i<a.length;i++)if(a[i][0]===k)return a[i];}
 function fmt(st,v){return st.f?st.f(v,S):AL.fx(v,st.d||0)+(st.u?' '+st.u:'');}
 function paint(){var st=cur(),h='';
  if(S.ph==='proc'){h='<div style="flex-basis:100%"><b style="color:#ffd166">ধাপ '+bn(S.s+1)+'/'+bn(P.length)+':</b> '+(st.q||st.n)+'</div>';
   if(st.t==='pick')h+=AL.shuffle(st.o.map(function(o,i){return i;})).map(function(i){return '<button type="button" class="adv-btn" data-o="'+i+'">'+st.o[i][0]+'</button>';}).join('');
   else if(st.t==='slider')h+='<label>'+(st.l||'মান')+': <b id="hpv">'+fmt(st,S.v[st.k])+'</b><br><input type="range" id="hps" min="'+st.min+'" max="'+st.max+'" step="'+(st.st||1)+'" value="'+S.v[st.k]+'"></label><button type="button" class="adv-btn pri" id="hpok">✅ এটাই ঠিক করলাম</button>';
   else if(st.t==='drag')h+='<span class="adv-empty">✋ ক্যানভাসে <b>'+st.tool+'</b> টেনে হলুদ বৃত্তে ছাড়ো।</span>';
   else h+='<span class="adv-empty">👆 ক্যানভাসে ঠিক জায়গায় ক্লিক করো।</span>';}
  else if(S.ph==='obs'){var p=part(S.tgt);h='<div style="flex-basis:100%">🔎 নমুনায় খুঁজে বের করো: <b style="color:#ffd166">'+p[1]+'</b> <span class="adv-empty">(পাওয়া গেছে '+bn(S.found)+'/'+bn(def.find)+')</span></div>';}
  else h='<span class="adv-empty">✅ পরীক্ষা শেষ।'+(def.parts?' যেকোনো অংশে ক্লিক করে তার বর্ণনা দেখো।':'')+' নিচে ফলাফল ও জ্ঞান যাচাই আছে।</span><button type="button" class="adv-btn" id="hprs">🔄 আবার করো</button>';
  bar.innerHTML=h;var s=document.getElementById('hps');if(s)s.oninput=function(){S.v[st.k]=+this.value;document.getElementById('hpv').textContent=fmt(st,+this.value);if(st.live)st.live(S);};}
 bar.addEventListener('click',function(e){var st=cur(),b=e.target.closest('[data-o]');
  if(b&&S.ph==='proc'&&st.t==='pick'){var i=+b.dataset.o,o=st.o[i];if(st.k)S.v[st.k]=i;if(o[1])next(o[2]);else if(st.go){S.bad[S.s]=1;next(o[2]||'এটা আদর্শ পদ্ধতি নয়।',true);}else{S.bad[S.s]=(S.bad[S.s]||0)+1;api.say('❌ '+(o[2]||'এটা ঠিক নয়, আবার ভাবো।'),'warn');}return;}
  if(e.target.id==='hpok'){var v=S.v[st.k],rg=st.okFn?st.okFn(S):st.ok,ok=v>=rg[0]&&v<=rg[1],m=st.fb?st.fb(v,ok,S):'';if(ok)next(m);else if(st.go){S.bad[S.s]=1;next(m||'মানটা আদর্শ নয়।',true);}else api.say('❌ '+(m||'মানটা ঠিক হয়নি, আবার চেষ্টা করো।'),'warn');return;}
  if(e.target.id==='hprs'){api.reset();api.result('');fresh();}});
 AL.ptr(cv,{down:function(p){var st=cur();
   if(S.ph==='proc'&&st.t==='drag'){if(Math.hypot(p.x-S.tp.x,p.y-S.tp.y)<45)S.drag=true;return;}
   if(S.ph==='proc'&&st.t==='click'){if(st.chk){var r=st.chk(p,S);if(r[0])next(r[1]);else if(r[1])api.say('❌ '+r[1],'warn');return;}
     for(var i=0;i<st.z.length;i++){var z=st.z[i],hit=z.length>5?(p.x>=z[0]&&p.x<=z[0]+z[2]&&p.y>=z[1]&&p.y<=z[1]+z[3]):Math.hypot(p.x-z[0],p.y-z[1])<z[2];if(hit){var okz=z.length>5?z[4]:z[3],fb=z.length>5?z[5]:z[4];if(okz)next(fb);else api.say('❌ '+fb,'warn');return;}}api.say(st.miss||'এখানে নয়। নির্দেশনাটি আবার পড়ো।','info');return;}
   if(S.ph!=='proc'&&def.parts){var best=null,bd=1e9;PS().forEach(function(q){var d=Math.hypot(p.x-q[3],p.y-q[4]);if(d<q[5]&&d<bd){bd=d;best=q;}});if(!best){api.say('এখানে চিহ্নিত কোনো অংশ নেই। আরেকটু কাছে ক্লিক করো।','info');return;}S.sel=best[0];
     if(S.ph==='done'){api.say('<b>'+best[1]+'</b>: '+best[2],'info');return;}
     if(best[0]===S.tgt){S.seen[best[0]]=1;S.found++;api.say('✅ ঠিক! <b>'+best[1]+'</b>: '+best[2],'ok');api.note(best[1]+': '+best[2].replace(/<[^>]+>/g,''));if(S.found>=def.find){api.done(P.length);finish();}else pickT();paint();}
     else api.say('এটা <b>'+best[1]+'</b> ('+best[2]+')। তুমি খুঁজছ: <b>'+part(S.tgt)[1]+'</b>','warn');}},
  drag:function(p){if(S.drag){S.tp.x=p.x;S.tp.y=p.y;var st=cur();if(st.during)st.during(p,S);}},
  up:function(){if(!S.drag)return;S.drag=false;var st=cur(),d=Math.hypot(S.tp.x-st.to[0],S.tp.y-st.to[1]);if(d<st.to[2])next(st.fb);else{api.say(st.miss||'ঠিক জায়গায় পড়েনি; হলুদ বৃত্তের ভেতরে ছাড়ো।','info');S.tp={x:st.from[0],y:st.from[1]};}}});
 cv.__hp=function(){return S;};
 fresh();
 AL.loop(cv,function(t,dt){S.t=t;S.dt=dt;S.u=Math.min(1,(t-S.t0)/1.2);def.draw(x,t,S,H);var st=cur();
  if(S.ph==='proc'&&st.t==='drag'){x.setLineDash([6,5]);x.strokeStyle='rgba(255,209,102,'+(0.5+0.4*Math.sin(t*5))+')';x.lineWidth=2.5;x.beginPath();x.arc(st.to[0],st.to[1],st.to[2]*0.8,0,7);x.stroke();x.setLineDash([]);
   var w=Math.max(70,st.tool.length*9);x.fillStyle='rgba(15,23,42,.92)';x.strokeStyle=AMB;x.lineWidth=2;x.beginPath();x.roundRect?x.roundRect(S.tp.x-w/2,S.tp.y-16,w,32,9):x.rect(S.tp.x-w/2,S.tp.y-16,w,32);x.fill();x.stroke();T(x,st.tool,S.tp.x,S.tp.y+6,INK,13,'center','700');}
  if(S.ph!=='proc'&&def.parts&&S.sel){var q=part(S.sel);x.strokeStyle='rgba(255,209,102,'+(0.6+0.4*Math.sin(t*6))+')';x.lineWidth=3;x.beginPath();x.arc(q[3],q[4],Math.min(q[5],30),0,7);x.stroke();}
  x.fillStyle='rgba(11,20,36,.82)';x.fillRect(0,0,720,30);T(x,S.ph==='proc'?'ধাপ '+bn(S.s+1)+'/'+bn(P.length)+' · '+(st.n||''):S.ph==='obs'?'পর্যবেক্ষণ: খুঁজে বের করো → '+part(S.tgt)[1]:'✅ সম্পন্ন',14,21,AMB,14,'left','700');});
}
})();
