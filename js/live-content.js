/* ShikboLab লাইভ কনটেন্ট (js/live-content.js) — js/content.js এর ঠিক পরে লোড হয়।
   অ্যাডমিন প্যানেল থেকে প্রকাশ করা কনটেন্ট সার্ভারে (Apps Script) থাকে। এই ফাইল:
   ১. আগে নামানো লাইভ কনটেন্ট (ব্রাউজারে জমা) থাকলে সাথে সাথে window.SL_CONTENT এ বসায়, পেজ দেরি করে না।
   ২. তারপর পেছনে সার্ভারে নতুন ভার্সন আছে কিনা দেখে; থাকলে জমা করে, আর পেজ সবে খুলে থাকলে একবার রিলোড করে।
   সার্ভার না পেলে js/content.js এর কনটেন্টই চলে। */
(function(){
 var K='sl_live_c',T='sl_live_t',d=document,adm=/admin\.html$/.test(location.pathname);
 function rd(k){try{return localStorage.getItem(k);}catch(e){return null;}}
 function wr(k,v){try{localStorage.setItem(k,v);}catch(e){}}
 var L=null;try{L=JSON.parse(rd(K)||'null');}catch(e){}
 if(L&&L.c&&typeof L.c==='object'&&!Array.isArray(L.c)&&+L.v>0){window.SL_CONTENT=L.c;window.SL_CONTENT_V=+L.v;}
 function check(){
  var u=window.SL&&window.SL.CLOUD_URL;if(!u)return;
  var now=Date.now();if(!adm&&now-(+rd(T)||0)<15000)return;      /* সাধারণ পেজে ১৫ সেকেন্ডে একবারের বেশি নয় */
  wr(T,String(now));
  fetch(u+'?a=content&v='+encodeURIComponent(L&&L.v||''),{cache:'no-store'}).then(function(r){return r.json();}).then(function(r){
   if(!r||!r.ok||r.same||!(+r.v>0)||!r.c||typeof r.c!=='object')return;
   wr(K,JSON.stringify({v:+r.v,c:r.c}));
   if(!adm&&window.performance&&performance.now()<6000){
    var f='sl_live_rl'+r.v;try{if(sessionStorage.getItem(f))return;sessionStorage.setItem(f,'1');}catch(e){return;}
    location.reload();return;
   }
   try{window.dispatchEvent(new CustomEvent('sl-content',{detail:{v:+r.v,c:r.c}}));}catch(e){}
  }).catch(function(){});
 }
 if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',function(){setTimeout(check,0);});else setTimeout(check,0);
})();
