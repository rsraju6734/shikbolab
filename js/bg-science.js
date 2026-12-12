/* ShikboLab: হোম ও বিষয়ের পেজের পটভূমিতে মহাকাশ (js/bg-science.js)
   তারা (মিটমিট করে), সূর্য, চাঁদ (খাদসহ), শনি (বলয়সহ), মঙ্গল, ভাসমান গ্রহাণু আর মাঝে মাঝে ধূমকেতু।
   - লেখা আগে: বড় বস্তু কোণের দিকে; সাদা কার্ডের নিচে ঢাকা পড়ে।
   - হালকা: ~৩০ fps, মোবাইলে কম তারা ও গ্রহাণু; ট্যাব লুকালে ব্রাউজার নিজেই থামায়।
   - prefers-reduced-motion হলে একবার স্থির ছবি আঁকে।
   বাইরের কোনো লাইব্রেরি নেই, তাই CSP ('self') ঠিক থাকে। */
(function(){
 'use strict';
 if(window.__slBg)return;window.__slBg=1;var _h=document.documentElement;if(_h.classList.contains('slt-nobg')||(_h.getAttribute('data-slt')&&_h.getAttribute('data-slt')!=='space'))return;
 var d=document,rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 var cv=d.createElement('canvas');cv.setAttribute('aria-hidden','true');cv.className='sl-bg';
 cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;transform:translateZ(0)';
 var x=cv.getContext('2d');if(!x)return;
 var neb=null,scrolling=0,W=0,H=0,dpr=1,T=0,stars=[],rocks=[],comet=null,nextComet=4,mobile=false;
 function rnd(a,b){return a+Math.random()*(b-a);}

 function makeRock(){var n=Math.floor(rnd(7,11)),pts=[];for(var i=0;i<n;i++){var g=i/n*Math.PI*2;pts.push([Math.cos(g)*rnd(.7,1.05),Math.sin(g)*rnd(.7,1.05)]);}
  return {x:rnd(0,W),y:rnd(0,H),r:rnd(6,mobile?14:20),vx:rnd(-9,9),vy:rnd(-4,6),a:rnd(0,6.28),va:rnd(-.5,.5),pts:pts,shade:Math.floor(rnd(95,150)),craters:[[rnd(-.3,.3),rnd(-.3,.3),rnd(.12,.22)],[rnd(-.4,.4),rnd(-.4,.4),rnd(.08,.15)]]};}
 function size(){dpr=Math.min(1.5,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;mobile=W<700;cv.width=W*dpr;cv.height=H*dpr;x.setTransform(dpr,0,0,dpr,0,0);
  var ns=Math.min(mobile?110:260,Math.round(W*H/4200));stars=[];for(var i=0;i<ns;i++)stars.push({x:rnd(0,W),y:rnd(0,H),r:Math.random()<.08?rnd(1.3,2):rnd(.4,1.1),p:rnd(0,6.28),s:rnd(.6,2.2),c:Math.random()<.15?'255,220,180':Math.random()<.2?'190,210,255':'255,255,255'});
  var nr=mobile?4:9;while(rocks.length<nr)rocks.push(makeRock());rocks.length=nr;
  /* নীহারিকা স্থির, তাই একবার আলাদা ক্যানভাসে এঁকে রাখা হয় */
  neb=d.createElement('canvas');neb.width=cv.width;neb.height=cv.height;var nx=neb.getContext('2d');nx.setTransform(dpr,0,0,dpr,0,0);nebula(nx);}

 function nebula(c){[[.22,.35,.45,'90,70,200'],[.75,.7,.4,'20,120,160']].forEach(function(n){var g=c.createRadialGradient(W*n[0],H*n[1],0,W*n[0],H*n[1],Math.max(W,H)*n[2]);g.addColorStop(0,'rgba('+n[3]+',.16)');g.addColorStop(1,'rgba('+n[3]+',0)');c.fillStyle=g;c.fillRect(0,0,W,H);});}
 function drawStars(){stars.forEach(function(s){var a=.45+.55*Math.abs(Math.sin(s.p+T*s.s));x.fillStyle='rgba('+s.c+','+a.toFixed(2)+')';x.beginPath();x.arc(s.x,s.y,s.r,0,7);x.fill();
  if(s.r>1.3){x.strokeStyle='rgba('+s.c+','+(a*.35).toFixed(2)+')';x.lineWidth=.8;x.beginPath();x.moveTo(s.x-s.r*3,s.y);x.lineTo(s.x+s.r*3,s.y);x.moveTo(s.x,s.y-s.r*3);x.lineTo(s.x,s.y+s.r*3);x.stroke();}});}
 function sun(){var R=mobile?30:46,cx=W-(mobile?40:90),cy=mobile?110:120,p=1+.06*Math.sin(T*1.2);
  var g=x.createRadialGradient(cx,cy,R*.2,cx,cy,R*3.4*p);g.addColorStop(0,'rgba(255,214,120,.55)');g.addColorStop(.35,'rgba(255,170,60,.18)');g.addColorStop(1,'rgba(255,140,40,0)');x.fillStyle=g;x.beginPath();x.arc(cx,cy,R*3.4*p,0,7);x.fill();
  x.save();x.translate(cx,cy);x.rotate(T*.15);x.strokeStyle='rgba(255,200,90,.35)';x.lineWidth=2;for(var i=0;i<12;i++){x.rotate(Math.PI/6);x.beginPath();x.moveTo(R*1.15,0);x.lineTo(R*(1.55+.12*Math.sin(T*2+i)),0);x.stroke();}x.restore();
  var b=x.createRadialGradient(cx-R*.3,cy-R*.3,R*.1,cx,cy,R);b.addColorStop(0,'#fff3c4');b.addColorStop(.6,'#ffc24d');b.addColorStop(1,'#f08a24');x.fillStyle=b;x.beginPath();x.arc(cx,cy,R,0,7);x.fill();}
 function moon(){var R=mobile?20:30,cx=mobile?34:70,cy=H-(mobile?120:110)+Math.sin(T*.3)*4;
  var g=x.createRadialGradient(cx,cy,R,cx,cy,R*2.2);g.addColorStop(0,'rgba(220,230,255,.18)');g.addColorStop(1,'rgba(220,230,255,0)');x.fillStyle=g;x.beginPath();x.arc(cx,cy,R*2.2,0,7);x.fill();
  var b=x.createRadialGradient(cx-R*.35,cy-R*.35,R*.1,cx,cy,R);b.addColorStop(0,'#f4f6fb');b.addColorStop(1,'#a9b3c6');x.fillStyle=b;x.beginPath();x.arc(cx,cy,R,0,7);x.fill();
  [[-.3,-.2,.22],[.25,.15,.16],[-.05,.38,.12],[.35,-.35,.1]].forEach(function(c){x.fillStyle='rgba(120,130,150,.45)';x.beginPath();x.arc(cx+c[0]*R,cy+c[1]*R,c[2]*R,0,7);x.fill();});
  x.save();x.beginPath();x.arc(cx,cy,R+.5,0,7);x.clip();x.fillStyle='rgba(8,12,30,.55)';x.beginPath();x.arc(cx+R*.75,cy-R*.15,R*1.05,0,7);x.fill();x.restore();}
 function saturn(){if(mobile)return;var cx=W*.6+Math.sin(T*.08)*30,cy=H*.82+Math.cos(T*.1)*10,R=18;
  x.save();x.translate(cx,cy);x.rotate(-.35);x.strokeStyle='rgba(230,205,150,.5)';x.lineWidth=4;x.beginPath();x.ellipse(0,0,R*2.1,R*.6,0,Math.PI,0);x.stroke();
  var b=x.createLinearGradient(0,-R,0,R);b.addColorStop(0,'#f1d49a');b.addColorStop(.5,'#d9a85f');b.addColorStop(1,'#b9844a');x.fillStyle=b;x.beginPath();x.arc(0,0,R,0,7);x.fill();
  x.strokeStyle='rgba(230,205,150,.65)';x.beginPath();x.ellipse(0,0,R*2.1,R*.6,0,0,Math.PI);x.stroke();x.restore();}
 function mars(){var cx=W*.36+Math.cos(T*.07)*20,cy=H*.16+Math.sin(T*.09)*8,R=mobile?7:10;var b=x.createRadialGradient(cx-R*.3,cy-R*.3,1,cx,cy,R);b.addColorStop(0,'#f6a072');b.addColorStop(1,'#a8452a');x.fillStyle=b;x.beginPath();x.arc(cx,cy,R,0,7);x.fill();}
 function drawRock(r){x.save();x.translate(r.x,r.y);x.rotate(r.a);x.beginPath();r.pts.forEach(function(p,i){x[i?'lineTo':'moveTo'](p[0]*r.r,p[1]*r.r);});x.closePath();
  var g=x.createLinearGradient(-r.r,-r.r,r.r,r.r);g.addColorStop(0,'rgb('+(r.shade+40)+','+(r.shade+30)+','+(r.shade+20)+')');g.addColorStop(1,'rgb('+(r.shade-40)+','+(r.shade-45)+','+(r.shade-50)+')');x.fillStyle=g;x.globalAlpha=.75;x.fill();
  r.craters.forEach(function(c){x.fillStyle='rgba(40,35,30,.45)';x.beginPath();x.arc(c[0]*r.r,c[1]*r.r,c[2]*r.r,0,7);x.fill();});x.globalAlpha=1;x.restore();}
 function drawComet(){if(!comet)return;comet.x+=comet.vx;comet.y+=comet.vy;comet.l-=.008;
  var g=x.createLinearGradient(comet.x,comet.y,comet.x-comet.vx*28,comet.y-comet.vy*28);g.addColorStop(0,'rgba(255,255,255,'+(.85*comet.l).toFixed(2)+')');g.addColorStop(1,'rgba(150,200,255,0)');
  x.strokeStyle=g;x.lineWidth=2.5;x.beginPath();x.moveTo(comet.x,comet.y);x.lineTo(comet.x-comet.vx*28,comet.y-comet.vy*28);x.stroke();x.fillStyle='rgba(255,255,255,'+comet.l.toFixed(2)+')';x.beginPath();x.arc(comet.x,comet.y,2.2,0,7);x.fill();
  if(comet.l<=0||comet.x<-100||comet.y>H+100)comet=null;}

 function scene(step){x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);if(neb)x.drawImage(neb,0,0);x.setTransform(dpr,0,0,dpr,0,0);drawStars();mars();saturn();moon();sun();
  rocks.forEach(function(r){if(step){r.x+=r.vx*step;r.y+=r.vy*step;r.a+=r.va*step;var m=40;if(r.x<-m)r.x=W+m;if(r.x>W+m)r.x=-m;if(r.y<-m)r.y=H+m;if(r.y>H+m)r.y=-m;}drawRock(r);});
  if(step){nextComet-=step;if(nextComet<=0&&!comet){comet={x:rnd(W*.3,W),y:rnd(-20,H*.25),vx:-rnd(7,10),vy:rnd(2.5,4),l:1};nextComet=rnd(9,16);}drawComet();}}

 var last=0,acc=0;
 function frame(ts){var dt=last?Math.min(.1,(ts-last)/1000):.033;last=ts;acc+=dt;
  /* স্ক্রল চলার সময় আঁকা থামে, যাতে স্ক্রল মসৃণ থাকে */
  if(acc>=.04&&!scrolling){T+=Math.min(acc,.1);scene(Math.min(acc,.1));acc=0;}requestAnimationFrame(frame);}
 function start(){d.body.insertBefore(cv,d.body.firstChild);size();
  if(rm){scene(0);addEventListener('resize',function(){size();scene(0);});return;}
  var st=0;addEventListener('scroll',function(){scrolling=1;clearTimeout(st);st=setTimeout(function(){scrolling=0;},140);},{passive:true});
  addEventListener('resize',size);requestAnimationFrame(frame);}
 if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start();
})();
