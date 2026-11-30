/* ShikboLab Motion (js/motion.js) — css/motion.css-এর সঙ্গী।
   শুধু class বদলায় ও CSS variable সেট করে; ভারী কাজ ব্রাউজারের কম্পোজিটরে।
   prefers-reduced-motion চালু থাকলে কিছুই করে না। */
(function(){
 'use strict';
 if(window.__slMotion)return;window.__slMotion=1;
 var d=document,mq=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)');
 if(mq&&mq.matches)return;
 function ready(f){d.readyState==='loading'?d.addEventListener('DOMContentLoaded',f):f();}
 var PRESS='.btn,.chip,.wt,.hz,.bins button,.pills button,.opt';

 ready(function(){
  /* ৩/৪) Staging: প্যানেলের প্রতিটি সরাসরি অংশে ক্রম নম্বর */
  [].forEach.call(d.querySelectorAll('.panel'),function(p){
   var i=0;[].forEach.call(p.children,function(c){if(c.classList.contains('th-live'))return;c.classList.add('mo-k');c.style.setProperty('--i',Math.min(i++,10));});
  });

  /* ১) Squash & stretch */
  var held=null;
  d.addEventListener('pointerdown',function(e){var t=e.target.closest&&e.target.closest(PRESS);if(!t||t.disabled)return;
   held=t;t.classList.remove('mo-release');t.classList.add('mo-press');},{passive:true});
  function rel(){if(!held)return;var t=held;held=null;t.classList.remove('mo-press');void t.offsetWidth;t.classList.add('mo-release');
   setTimeout(function(){t.classList.remove('mo-release');},450);}
  d.addEventListener('pointerup',rel,{passive:true});d.addEventListener('pointercancel',rel,{passive:true});

  /* ২) Anticipation + staging: ট্যাবে ক্লিক → ডুব, তারপর প্যানেলে আলো */
  d.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.tabs a[href^="#"]');if(!a)return;
   a.classList.remove('mo-antic');void a.offsetWidth;a.classList.add('mo-antic');
   var p=d.getElementById(a.getAttribute('href').slice(1));
   if(p)setTimeout(function(){p.classList.remove('mo-focus');void p.offsetWidth;p.classList.add('mo-focus');setTimeout(function(){p.classList.remove('mo-focus');},1150);},380);});

  /* ১০) Exaggerated feedback: ফলাফলের লেখা বদলালে আলো (স্লাইডার টানার সময় নয়) */
  var last=new WeakMap();
  function ping(el){var now=Date.now();if(now-(last.get(el)||0)<650)return;last.set(el,now);
   el.classList.remove('mo-ping');void el.offsetWidth;el.classList.add('mo-ping');}
  var dragging=false;
  d.addEventListener('pointerdown',function(e){if(e.target.type==='range')dragging=true;},{passive:true});
  d.addEventListener('pointerup',function(){dragging=false;},{passive:true});
  var mo=new MutationObserver(function(rs){if(dragging)return;var seen=[];
   rs.forEach(function(r){var el=r.target.nodeType===1?r.target:r.target.parentNode;el=el&&el.closest&&el.closest('.pcard,.fb,.score');
    if(el&&seen.indexOf(el)<0&&el.textContent.trim()){seen.push(el);ping(el);}});});
  [].forEach.call(d.querySelectorAll('.pcard,.fb,.score'),function(el){mo.observe(el,{childList:true,characterData:true,subtree:true});});

  /* ৭) Arcs: হিরো ব্যানারে ইলেকট্রনের বাঁকা কক্ষপথ */
  function orbits(){var hr=d.querySelector('.th-hero');if(!hr||hr.querySelector('.mo-orbit'))return false;
   var O=[[78,46,90,30,-18,'#7fd3ff',9,0],[86,38,58,22,24,'#ffd166',6.5,-2],[70,62,130,40,8,'#a78bfa',13,-5]];
   O.forEach(function(o){var w=d.createElement('div');w.className='mo-orbit mo-par';w.style.left=o[0]+'%';w.style.top=o[1]+'%';
    w.style.transform='translate3d(0,var(--py,0px),0) rotate('+o[4]+'deg)';var R=o[2],r=o[3];
    w.innerHTML='<b style="left:'+(-R)+'px;top:'+(-r)+'px;width:'+(2*R)+'px;height:'+(2*r)+'px"></b><i></i>';
    var dot=w.querySelector('i');dot.style.offsetPath='path("M '+(-R)+' 0 A '+R+' '+r+' 0 1 0 '+R+' 0 A '+R+' '+r+' 0 1 0 '+(-R)+' 0")';
    dot.style.setProperty('--c',o[5]);dot.style.setProperty('--t',o[6]+'s');dot.style.setProperty('--d',o[7]+'s');
    w.dataset.k=String(0.12+O.indexOf(o)*0.06);hr.appendChild(w);});
   return true;}
  /* theme.js হিরো বানায় DOMContentLoaded-এ; না পেলে একটু পরে আবার দেখি */
  if(!orbits())setTimeout(orbits,300);

  /* ৮) Secondary action: ল্যাব কার্ড দেখা দিলে আলোর ঝিলিক; হিরোতে প্যারালাক্স */
  if('IntersectionObserver' in window){
   var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('mo-lit');io.unobserve(x.target);}});},{threshold:.35});
   function sheen(){[].forEach.call(d.querySelectorAll('.lbs,.cv'),function(s){if(s.classList.contains('mo-sheen'))return;if(s.tagName==='CANVAS'&&s.closest('.lbs'))return;s.classList.add('mo-sheen');io.observe(s);});}
   sheen();setTimeout(sheen,600);setTimeout(sheen,1600);
  }
  var tick=false;
  function par(){tick=false;var y=window.scrollY;if(y>900)return;
   [].forEach.call(d.querySelectorAll('.mo-par'),function(el){el.style.setProperty('--py',(y*(+el.dataset.k||0.15)).toFixed(1)+'px');});}
  addEventListener('scroll',function(){if(!tick){tick=true;(window.__slRaf||requestAnimationFrame)(par);}},{passive:true});
 });
})();
