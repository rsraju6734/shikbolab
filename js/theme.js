/* ShikboLab চ্যাপ্টার থিম স্ক্রিপ্ট: অ্যানিমেশন ও সুবিধা (js/theme.js) */
(function(){
 if(window.__thm)return;window.__thm=1;
 var thisScript=document.currentScript;
 var d=document,h=d.documentElement,rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 var file=decodeURIComponent(location.pathname.split('/').pop()||'');
 var sf=file.replace(/^c\d+-/,''),sub=/^phy/.test(sf)?'physics':/^math/.test(sf)?'math':/^bio/.test(sf)?'biology':'chemistry';
 h.setAttribute('data-sub',sub);if(!h.classList.contains('slt-light'))h.classList.add('th-on');
 var ICON={physics:'',chemistry:'',math:'',biology:''};
 var BD='০১২৩৪৫৬৭৮৯';
 function en(s){return s.replace(/[০-৯]/g,function(c){return BD.indexOf(c);});}
 function ready(f){d.readyState==='loading'?d.addEventListener('DOMContentLoaded',f):f();}
 ready(function(){
  var b=d.body,i;
  /* পেছনের রং + অগ্রগতি বার */
  var bg=d.createElement('div');bg.className='th-bg';bg.innerHTML='<i></i><i></i><i></i>';b.insertBefore(bg,b.firstChild);
  var pr=d.createElement('div');pr.className='th-prog';b.appendChild(pr);
  /* হিরো ব্যানার */
  var cr=d.querySelector('.crumb'),ti=d.querySelector('.title');
  if(cr&&ti&&cr.parentNode===ti.parentNode){
   var hero=d.createElement('div');hero.className='th-hero';cr.parentNode.insertBefore(hero,cr);
   hero.innerHTML='<i class="o o1"></i><i class="o o2"></i><i class="o o3"></i><span class="ico">'+ICON[sub]+'</span>';
   hero.appendChild(cr);hero.appendChild(ti);
  }
  /* প্যানেলে রিভিল ও লাইভ ব্যাজ */
  var panels=[].slice.call(d.querySelectorAll('.panel'));
  panels.forEach(function(p){
   p.classList.add('th-rv');
   if(/^lab/.test(p.id)&&p.querySelector('canvas')){var s=d.createElement('span');s.className='th-live';s.textContent='লাইভ ল্যাব';p.appendChild(s);}
  });
  var qs=[].slice.call(d.querySelectorAll('.q'));qs.forEach(function(q){q.classList.add('th-rv');});
  var all=panels.concat(qs);
  if('IntersectionObserver' in window){
   var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('th-in');io.unobserve(x.target);}});},{threshold:.04,rootMargin:'0px 0px -40px 0px'});
   all.forEach(function(e){io.observe(e);});
  }else all.forEach(function(e){e.classList.add('th-in');});
  /* ট্যাব স্ক্রল-স্পাই */
  var tabs=d.querySelector('.tabs');
  if(tabs&&'IntersectionObserver' in window){
   var links={};[].forEach.call(tabs.querySelectorAll('a[href^="#"]'),function(a){links[a.getAttribute('href').slice(1)]=a;});
   var spy=new IntersectionObserver(function(en){en.forEach(function(x){
     if(x.isIntersecting&&links[x.target.id]){
      for(var k in links)links[k].classList.remove('on');
      var a=links[x.target.id];a.classList.add('on');
      if(tabs.scrollWidth>tabs.clientWidth)tabs.scrollTo({left:a.offsetLeft-tabs.clientWidth/2+a.clientWidth/2,behavior:'smooth'});
     }});},{rootMargin:'-35% 0px -55% 0px'});
   for(var k in links){var el=d.getElementById(k);if(el)spy.observe(el);}
  }
  /* রিপল */
  d.addEventListener('click',function(e){
   var t=e.target.closest&&e.target.closest('.btn,.opt');if(!t||rm)return;
   var r=t.getBoundingClientRect(),s=Math.max(r.width,r.height),sp=d.createElement('span');sp.className='th-rip';
   sp.style.cssText='width:'+s+'px;height:'+s+'px;left:'+(e.clientX-r.left-s/2)+'px;top:'+(e.clientY-r.top-s/2)+'px';
   t.appendChild(sp);setTimeout(function(){sp.remove();},650);
  });
  /* কনফেটি */
  function confetti(n){
   if(rm)return;
   var c=d.createElement('canvas');c.className='th-conf';c.width=innerWidth;c.height=innerHeight;b.appendChild(c);
   var x=c.getContext('2d'),cols=['#2a9d8f','#e9a23b','#e76f51','#3f6fd1','#d64599'],P=[];
   for(i=0;i<n;i++)P.push({x:innerWidth/2+(Math.random()-.5)*200,y:innerHeight*.6,vx:(Math.random()-.5)*14,vy:-8-Math.random()*12,w:6+Math.random()*6,h:4+Math.random()*6,r:Math.random()*6,vr:(Math.random()-.5)*.4,c:cols[i%5]});
   var t0=performance.now();
   (function f(now){var t=now-t0;x.clearRect(0,0,c.width,c.height);
    P.forEach(function(p){p.vy+=.35;p.x+=p.vx;p.y+=p.vy;p.vx*=.99;p.r+=p.vr;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.globalAlpha=Math.max(0,1-t/2600);x.fillStyle=p.c;x.fillRect(-p.w/2,-p.h/2,p.w,p.h);x.restore();});
    if(t<2600)requestAnimationFrame(f);else c.remove();})(t0);
  }
  var sc=d.getElementById('score');
  if(sc)new MutationObserver(function(){
   var m=en(sc.textContent||'').match(/(\d+)\s*\/\s*(\d+)/);
   if(m&&+m[2]>0)confetti(+m[1]/+m[2]>=.7?160:60);
  }).observe(sc,{childList:true,characterData:true,subtree:true});
  /* উপরে ফেরা বাটন + অগ্রগতি */
  var up=d.createElement('button');up.className='th-top';up.setAttribute('aria-label','উপরে যাও');up.textContent='↑';
  up.onclick=function(){scrollTo({top:0,behavior:rm?'auto':'smooth'});};b.appendChild(up);
  var tick=0;function onScroll(){if(tick)return;tick=requestAnimationFrame(function(){tick=0;
   var m=Math.max(1,h.scrollHeight-innerHeight);pr.style.transform='scaleX('+Math.min(1,scrollY/m)+')';up.classList.toggle('show',scrollY>700);});}
  addEventListener('scroll',onScroll,{passive:true});onScroll();
  /* আগের/পরের অধ্যায় */
  function buildNav(){
   var C=window.CHAPTERS;if(!C)return;
   var idx=-1;C.forEach(function(c,j){if(c.file&&c.file.split('/').pop()===file)idx=j;});
   if(idx<0)return;var cur=C[idx];
   function band(c){if(c.cls)return c.cls;var m=/(?:^|\/)(c6|c7|c8|c910|c1112)-/.exec(c.file||'');return m?m[1]:'c910';}
   var list=C.filter(function(c){return c.subject===cur.subject&&!!c.extra===!!cur.extra&&c.status==='live'&&band(c)===band(cur)&&(c.paper||0)===(cur.paper||0);});
   var k=list.indexOf(cur),pv=list[k-1],nx=list[k+1];if(!pv&&!nx)return;
   function nm(c){return c.title.replace(/^[^\wঀ-৿]+/u,'').replace(/\s*\((অধ্যায়[^)]*|বিশেষ)\)/,'');}
   var w=d.querySelector('.wrap')||b,nv=d.createElement('div');nv.className='th-nav';
   nv.innerHTML=(pv?'<a class="pv'+(nx?'':' only')+'" href="../'+pv.file+'"><small>← আগের</small><b>'+nm(pv)+'</b></a>':'')+(nx?'<a class="nx'+(pv?'':' only')+'" href="../'+nx.file+'"><small>পরের →</small><b>'+nm(nx)+'</b></a>':'');
   w.appendChild(nv);
  }
  /* ভার্চুয়াল ল্যাব স্টেজ (css/stage.css + js/lab-stage.js) */
  try{
   var base=(thisScript&&thisScript.src?thisScript.src.replace(/js\/theme\.js.*$/,''):'../');
   var lk=d.createElement('link');lk.rel='stylesheet';lk.href=base+'css/stage.css?v=4';d.head.appendChild(lk);
   var ls=d.createElement('script');ls.src=base+'js/lab-stage.js?v=8';d.head.appendChild(ls);
  }catch(e){}
  /* মহাকাশ থিম: প্রতিটি পেজের নিজস্ব হালকা বাক্স গাঢ় করা (রঙের আভা রেখে), আর গাঢ় লেখা উজ্জ্বল করা।
     ল্যাবের ক্যানভাস/SVG ছোঁয়া হয় না। হালকা রাখতে: একবারে সব মাপা হয় (একটাই reflow), ব্রাউজার ফাঁকা থাকলে চলে,
     আর শুধু আসল অবস্থা-বদলে (ঠিক/ভুল/চালু) আবার হিসাব হয়; অ্যানিমেশনের ক্লাস বদলে নয়। */
  (function(){
   var root=d.querySelector('.wrap')||b,SKIP='canvas,svg,img,video,.lbv,.th-hero,input[type=range]';
   var css=d.createElement('style');css.textContent='html.sl-dkm .wrap *{transition:none!important}';d.head.appendChild(css);
   var idle=window.requestIdleCallback||function(f){return setTimeout(f,60);};
   function rgba(c){var m=c&&c.match(/[\d.]+/g);if(!m||/^color\(/.test(c))return null;return [+m[0],+m[1],+m[2],m[3]===undefined?1:+m[3]];}
   function L(c){function f(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);}return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);}
   function hsl(c){var r=c[0]/255,g=c[1]/255,bb=c[2]/255,mx=Math.max(r,g,bb),mn=Math.min(r,g,bb),h=0,s=0,l=(mx+mn)/2,k=mx-mn;
    if(k){s=l>.5?k/(2-mx-mn):k/(mx+mn);h=mx===r?(g-bb)/k+(g<bb?6:0):mx===g?(bb-r)/k+2:(r-g)/k+4;h*=60;}return [Math.round(h),s,l];}
   function bgPass(e){
    var st=e.style;
    if(e.__dk){st.removeProperty('background-color');st.removeProperty('background-image');st.removeProperty('border-color');e.__dk=0;}
    var cs=getComputedStyle(e),c=rgba(cs.backgroundColor),img=cs.backgroundImage,light=c&&c[3]>.3&&L(c)>.55;
    if(!light&&img&&img!=='none'&&img.indexOf('url(')<0&&img.indexOf('gradient')>=0){
     var cols=img.match(/rgba?\([^)]+\)/g)||[],n=0,first=null;
     cols.forEach(function(x){var q=rgba(x);if(q&&q[3]>.3&&L(q)>.55){n++;if(!first)first=q;}});
     if(cols.length&&n>=cols.length/2){light=true;c=first;}
    }
    if(!light)return;
    var h=hsl(c);
    st.setProperty('background-image','none','important');
    st.setProperty('background-color',h[1]>.2?'hsla('+h[0]+',70%,55%,.16)':'rgba(255,255,255,.06)','important');
    var bc=rgba(cs.borderTopColor);if(bc&&parseFloat(cs.borderTopWidth)>0&&L(bc)>.45&&hsl(bc)[1]<.35)st.setProperty('border-color','rgba(255,255,255,.16)','important');
    e.__dk=1;
   }
   function txtPass(e,cache){
    var own=false;for(var n=e.firstChild;n;n=n.nextSibling)if(n.nodeType===3&&/\S/.test(n.nodeValue)){own=true;break;}
    if(!own)return;
    if(e.__dkc){e.style.removeProperty('color');e.__dkc=0;}
    var c=rgba(getComputedStyle(e).color);if(!c||L(c)>.3)return;
    var u=0;for(var p=e;p&&p!==d.documentElement;p=p.parentElement){if(cache.has(p)){u=cache.get(p);break;}var q=rgba(getComputedStyle(p).backgroundColor);if(q&&q[3]>.5){u=L(q);cache.set(p,u);break;}}
    if(u>.2)return;
    var h=hsl(c);e.style.setProperty('color','hsl('+h[0]+','+Math.round(Math.min(h[1],.7)*100)+'%,84%)','important');e.__dkc=1;
   }
   function run(list){
    var els=[];list.forEach(function(e){if(e.nodeType===1&&e.isConnected&&!e.closest(SKIP))els.push(e);});
    if(!els.length)return;
    h.classList.add('sl-dkm');
    els.forEach(bgPass);var cache=new Map();els.forEach(function(e){txtPass(e,cache);});
    void root.offsetWidth;h.classList.remove('sl-dkm');
   }
   function all(){run([].slice.call(root.querySelectorAll('*')));}
   all();addEventListener('load',function(){idle(all);});
   if(!window.MutationObserver)return;
   /* শুধু অ্যানিমেশনের ক্লাস (th-, mo-, lb-) বদলালে কিছু করার দরকার নেই */
   var ANIM=/^(th-|mo-|lb|is-|in$|show$)/;
   function onlyAnim(m){var a=(m.oldValue||'').split(/\s+/),bb=(m.target.getAttribute('class')||'').split(/\s+/),diff=a.filter(function(x){return bb.indexOf(x)<0;}).concat(bb.filter(function(x){return a.indexOf(x)<0;}));
    return diff.every(function(x){return !x||ANIM.test(x);});}
   var pend=new Set(),sch=0;
   function add(e){if(e.nodeType!==1||(e.closest&&e.closest(SKIP)))return;pend.add(e);var q=e.getElementsByTagName('*');for(var i=0;i<q.length;i++)pend.add(q[i]);}
   new MutationObserver(function(ms){
    for(var i=0;i<ms.length;i++){var m=ms[i];if(m.type==='attributes'){if(!onlyAnim(m))add(m.target);}else for(var j=0;j<m.addedNodes.length;j++)add(m.addedNodes[j]);}
    if(pend.size&&!sch){sch=1;setTimeout(function(){idle(function(){sch=0;var l=Array.from(pend);pend.clear();run(l);},{timeout:300});},120);}
   }).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['class'],attributeOldValue:true});
  })();
  /* ইমোজির বদলে রেখা-আইকন (js/icons.js): ট্যাব, প্যানেলের শিরোনাম, হিরো */
  function iconize(){
   if(!window.SLI)return;
   var LAB={physics:'atom',chemistry:'flask',math:'chart',biology:'sprout'};
   function pick(t){
    if(/নোট|সারাংশ|সারসংক্ষেপ/.test(t))return 'book';
    if(/কুইজ|MCQ|বহুনির্বাচনি/i.test(t))return 'quiz';
    if(/প্রশ্ন|সৃজনশীল|অনুশীলন/.test(t))return 'pen';
    if(/সূত্র|গাণিতিক|হিসাব/.test(t))return 'calc';
    if(/খেলা|গেম/.test(t))return 'play';
    if(/নিরাপত্তা|সতর্ক/.test(t))return 'shield';
    if(/মনে রাখ|টিপস|কৌশল/.test(t))return 'bulb';
    if(/ল্যাব/.test(t))return LAB[sub]||'flask';
    return 'star';
   }
   var EM=/^[^\p{L}\p{N}(]+/u;
   function fix(el){
    if(el.querySelector('svg.sli'))return;
    var n=el.firstChild;if(!n||n.nodeType!==3)return;
    var m=EM.exec(n.nodeValue);if(!m||!/[^\s]/.test(m[0]))return;
    n.nodeValue=n.nodeValue.slice(m[0].length);
    el.insertAdjacentHTML('afterbegin',SLI(pick(el.textContent))+' ');
   }
   [].forEach.call(d.querySelectorAll('.tabs a,.panel>h2'),fix);
   var t1=d.querySelector('.title h1, h1.title');if(t1){var n=t1.firstChild;if(n&&n.nodeType===3)n.nodeValue=n.nodeValue.replace(EM,'');}
   var ico=d.querySelector('.th-hero .ico');if(ico)ico.innerHTML=SLI({physics:'atom',chemistry:'flask',math:'pi',biology:'dna'}[sub]);
  }
  if(window.SLI)iconize();
  else{var si=d.createElement('script');si.src=base0()+'js/icons.js';si.onload=iconize;d.head.appendChild(si);}
  function base0(){return thisScript&&thisScript.src?thisScript.src.replace(/js\/theme\.js.*$/,''):'../';}
  if(window.CHAPTERS)buildNav();
  else{var s=d.createElement('script');s.src='../js/chapters.js';s.onload=buildNav;d.head.appendChild(s);}
 });
})();
