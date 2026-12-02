/* ShikboLab অ্যাডভান্সড রসায়ন ল্যাব (advanced/js/chem.js) — data-elements.js ও engine.js লাগবে */
(function(){
'use strict';
var T=AL.T,bn=AL.bn,fx=AL.fx,E=window.ELEM,BG='#0b1424',INK='#e6edf5',DIM='#9fb3c8',AMB='#ffd166';
function $(i){return document.getElementById(i);}
function bg(x,c){x.fillStyle=BG;x.fillRect(0,0,c.width,c.height);}
var SUB='₀₁₂₃₄₅₆₇₈₉',SUP='⁰¹²³⁴⁵⁶⁷⁸⁹';function sb(n){return String(n).replace(/\d/g,function(q){return SUB[q];});}function sp(n){return String(n).replace(/\d/g,function(q){return SUP[q];}).replace('+','⁺').replace('-','⁻');}
function pf(s){return String(s).replace(/([A-Za-z)\]])(\d+)/g,function(m,a,q){return a+sb(q);});}
/* সংকেত পার্সার */
function parseF(s){s=String(s).replace(/\s/g,'').replace(/[₀-₉]/g,function(c){return c.charCodeAt(0)-8320;});var st=[{}],i=0,order=[];function num(){var m=s.slice(i).match(/^\d+/);if(m){i+=m[0].length;return +m[0];}return 1;}
 while(i<s.length){var ch=s[i];if(ch==='('){st.push({});i++;}else if(ch===')'){i++;var n=num(),t=st.pop();if(!st.length)throw new Error('বন্ধনী');for(var e in t)st[st.length-1][e]=(st[st.length-1][e]||0)+t[e]*n;}
  else{var m=s.slice(i).match(/^([A-Z][a-z]?)/);if(!m)throw new Error('"'+s+'" সংকেত বোঝা যায়নি');if(!E.bySym(m[1]))throw new Error('অজানা মৌল '+m[1]);i+=m[1].length;var k=num();if(order.indexOf(m[1])<0)order.push(m[1]);st[st.length-1][m[1]]=(st[st.length-1][m[1]]||0)+k;}}
 if(st.length!==1)throw new Error('বন্ধনী মেলেনি');return {c:st[0],order:order};}
function mm(f){var c=parseF(f).c,M=0;for(var e in c)M+=E.bySym(e).m*c[e];return M;}
window.CHEMU={parseF:parseF,mm:mm,pf:pf};
function btns(host,items,cb,sel){host.innerHTML=items.map(function(t,i){return '<button type="button" class="adv-btn'+(i===sel?' on':'')+'" data-i="'+i+'">'+t+'</button>';}).join('');host.onclick=function(e){var b=e.target.closest('button');if(!b)return;[].forEach.call(host.children,function(c){c.classList.toggle('on',c===b);});cb(+b.dataset.i,b);};}
function ctl(ws,html){var d=document.createElement('div');d.className='adv-ctl';d.innerHTML=html;ws.appendChild(d);return d;}
/* বোর মডেল আঁকা */
function bohr(x,cx,cy,p,n,shells,t,R0){var r0=R0||14+Math.min(16,Math.sqrt(p+n)*2.2),N=p+n,pts=[];for(var i=0;i<N;i++){var a=i*2.39996,rr=r0*0.85*Math.sqrt((i+0.5)/Math.max(1,N));pts.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,i<p]);}
 var lab=[];for(var i=0;i<N;i++)lab.push(Math.floor((i+1)*p/N)>Math.floor(i*p/N));
 pts.forEach(function(q,i){x.fillStyle=lab[i]?'#f87171':'#9ca3af';x.beginPath();x.arc(q[0],q[1],Math.max(2.2,Math.min(5,r0/Math.sqrt(N+1)*1.5)),0,7);x.fill();});
 shells.forEach(function(c,k){var R=r0+18+k*20;x.strokeStyle='rgba(160,190,230,.35)';x.lineWidth=1;x.beginPath();x.arc(cx,cy,R,0,7);x.stroke();for(var j=0;j<c;j++){var a=j/c*Math.PI*2+t*(0.6/(k+1));x.fillStyle='#60a5fa';x.beginPath();x.arc(cx+Math.cos(a)*R,cy+Math.sin(a)*R,3.4,0,7);x.fill();}});}
function eShells(e){var sh=[],left=e,cap=[2,8,8,18,18,32,32],i=0;if(e<=0)return [];if(e<=20){while(left>0){var c=Math.min(left,cap[i]);if(i===2&&e>18&&left>8)c=8;sh.push(c);left-=c;i++;}return sh;}return E.shells(e);}
function valE(z){var e=E.list[z-1];if(!e||!e.g)return null;if(z===2)return 2;if(e.g<=2)return e.g;if(e.g>=13)return e.g-10;return null;}

/* ================= ১. পর্যায় সারণি ================= */
AL.reg({id:'periodic',subj:'chem',title:'ইন্টারেক্টিভ পর্যায় সারণি',en:'Interactive Periodic Table',
 obj:['১১৮টি মৌলের অবস্থান, পারমাণবিক সংখ্যা ও ভর চেনা','প্রোটন, নিউট্রন, ইলেকট্রন ও ইলেকট্রন বিন্যাস বের করা','গ্রুপ ও পর্যায়ের সাথে যোজ্যতা ইলেকট্রনের সম্পর্ক বোঝা'],
 equip:['ডিজিটাল পর্যায় সারণি','বোর পরমাণু মডেল দর্শক','শ্রেণি ফিল্টার ও অনুসন্ধান'],
 steps:['যেকোনো একটি মৌলে চাপ দিয়ে তার তথ্য দেখো','একটি শ্রেণির (যেমন হ্যালোজেন) রং-ফিল্টার চালু করো','অনুসন্ধান বাক্সে নাম বা প্রতীক লিখে মৌল খোঁজো','একই গ্রুপের দুটি মৌল পরপর বেছে যোজ্যতা ইলেকট্রন তুলনা করো'],
 explain:'<p>পর্যায় সারণিতে মৌলগুলো পারমাণবিক সংখ্যা (প্রোটন সংখ্যা) অনুসারে সাজানো। একই <b>পর্যায়ে</b> (আনুভূমিক সারি) মৌলগুলোর ইলেকট্রনের শেল সংখ্যা সমান। একই <b>গ্রুপে</b> (উল্লম্ব কলাম) প্রধান গ্রুপের মৌলগুলোর যোজ্যতা ইলেকট্রন সমান, তাই এদের রাসায়নিক ধর্ম মিলে যায়। নিউট্রন সংখ্যা ≈ (পারমাণবিক ভর পূর্ণসংখ্যায়) − প্রোটন সংখ্যা; এটা সবচেয়ে প্রচলিত আইসোটোপের জন্য আনুমানিক। ইলেকট্রন বিন্যাস Aufbau নীতিতে (1s, 2s, 2p, 3s, 3p, 4s, 3d…) পূরণ হয়; Cr ও Cu-এর মতো কিছু মৌলে অর্ধপূর্ণ বা পূর্ণ d উপস্তর বেশি স্থিতিশীল বলে ব্যতিক্রম দেখা যায়।</p>',
 quiz:[['একই গ্রুপের প্রধান গ্রুপের মৌলগুলোর কোনটি সমান?','যোজ্যতা ইলেকট্রন সংখ্যা',['পারমাণবিক ভর','শেল সংখ্যা','নিউট্রন সংখ্যা'],'তাই এদের রাসায়নিক ধর্ম একই রকম।'],['Cl (Z = ১৭)-এর শেলভিত্তিক বিন্যাস কোনটি?','২, ৮, ৭',['২, ৮, ৮','২, ৭, ৮','৮, ২, ৭'],'৭টি যোজ্যতা ইলেকট্রন, তাই গ্রুপ ১৭।'],['Cu-এর ইলেকট্রন বিন্যাস কোনটি?','[Ar] 3d¹⁰ 4s¹',['[Ar] 3d⁹ 4s²','[Ar] 4s² 3d⁹','[Ar] 3d¹⁰ 4s²'],'পূর্ণ d উপস্তর বেশি স্থিতিশীল।']],
 mount:function(ws,api){var cv=api.cv(720,470,'পর্যায় সারণি'),x=cv.getContext('2d'),sel=6,hov=0,filt=null,last=[],cw=38,ch=40,ox=18,oy=38;
  var c2=ctl(ws,'<label>খোঁজো (নাম/প্রতীক/Z):<br><input type="text" id="pt_s" placeholder="যেমন Fe, সোডিয়াম, 26"></label><div class="adv-chips" id="pt_f"></div>');
  var info=document.createElement('div');info.className='adv-main';info.style.marginTop='10px';info.innerHTML='<div id="pt_i"></div><canvas class="adv-cv" id="pt_b" width="300" height="300" aria-label="বোর মডেল"></canvas>';ws.appendChild(info);
  var cats=Object.keys(E.CAT);$('pt_f').innerHTML=cats.map(function(k){return '<button type="button" class="adv-btn" data-k="'+k+'" style="border-color:'+E.CAT[k][1]+'">'+E.CAT[k][0]+'</button>';}).join('');
  $('pt_f').onclick=function(e){var b=e.target.closest('button');if(!b)return;filt=filt===b.dataset.k?null:b.dataset.k;[].forEach.call($('pt_f').children,function(c){c.classList.toggle('on',c.dataset.k===filt);});if(filt)api.done(1,'রং-ফিল্টার: <b>'+E.CAT[filt][0]+'</b> শ্রেণির মৌলগুলো উজ্জ্বল।');};
  function cell(e){return [ox+(e.c-1)*cw,oy+(e.r-1)*ch+(e.r>7?12:0)];}
  function at(p){for(var i=0;i<E.list.length;i++){var c=cell(E.list[i]);if(p.x>=c[0]&&p.x<c[0]+cw-2&&p.y>=c[1]&&p.y<c[1]+ch-2)return E.list[i].z;}return 0;}
  AL.ptr(cv,{move:function(p){hov=at(p);},down:function(p){var z=at(p);if(z)choose(z);}});
  $('pt_s').oninput=function(){var q=this.value.trim().toLowerCase();if(!q)return;var z=+en(q);var e=z?E.list[z-1]:E.list.filter(function(o){return o.s.toLowerCase()===q||o.en.toLowerCase()===q||o.bn.indexOf(this.value.trim())===0;},this)[0]||E.list.filter(function(o){return o.en.toLowerCase().indexOf(q)===0||o.bn.indexOf(q)===0;})[0];if(e){choose(e.z);api.done(2,'খুঁজে পাওয়া গেছে: <b>'+e.bn+'</b>');}};
  function en(s){return String(s).replace(/[০-৯]/g,function(q){return '০১২৩৪৫৬৭৮৯'.indexOf(q);});}
  function choose(z,auto){sel=z;var e=E.list[z-1];if(!auto){api.done(0);last.push(z);}if(last.length>2)last.shift();
   if(last.length===2&&last[0]!==last[1]){var a=E.list[last[0]-1],b=E.list[last[1]-1];if(a.g&&a.g===b.g){var va=valE(a.z);api.done(3,'✅ '+a.bn+' ও '+b.bn+' দুটোই গ্রুপ '+bn(a.g)+'-এ'+(va!=null?'; দুটোরই যোজ্যতা ইলেকট্রন '+bn(va)+'টি':'')+'। তাই রাসায়নিক আচরণ একই রকম।');api.note(a.s+' ও '+b.s+' একই গ্রুপ ('+a.g+'), যোজ্যতা ইলেকট্রন সমান।');}}
   var n=Math.round(e.m)-z,sh=E.shells(z),v=valE(z);
   $('pt_i').innerHTML='<div style="display:flex;gap:12px;align-items:center"><div style="width:78px;height:78px;border-radius:14px;display:grid;place-items:center;background:'+E.CAT[e.cat][1]+'33;border:2px solid '+E.CAT[e.cat][1]+';font-size:32px;font-weight:800;color:#fff" class="fm">'+e.s+'</div><div><b style="font-size:20px;color:#fff">'+e.bn+'</b> <span class="fm adv-empty">'+e.en+'</span><br>'+E.CAT[e.cat][0]+(e.syn?' · কৃত্রিম/তেজস্ক্রিয়':'')+'</div></div>'+
    '<div class="adv-kv"><div><span>পারমাণবিক সংখ্যা</span><b>'+bn(z)+'</b></div><div><span>পারমাণবিক ভর</span><b>'+bn(e.m)+'</b></div><div><span>প্রোটন / ইলেকট্রন</span><b>'+bn(z)+' / '+bn(z)+'</b></div><div><span>নিউট্রন (প্রধান আইসোটোপ, আনু.)</span><b>'+bn(n)+'</b></div>'+
    '<div><span>পর্যায় · গ্রুপ</span><b>'+bn(e.p)+' · '+(e.g?bn(e.g):(e.cat==='lanth'?'ল্যান্থানাইড':'অ্যাক্টিনাইড'))+'</b></div><div><span>কক্ষ তাপমাত্রায় অবস্থা</span><b>'+({s:'কঠিন',l:'তরল',g:'গ্যাস','?':'অজানা'}[e.st])+'</b></div><div><span>তড়িৎ ঋণাত্মকতা</span><b>'+(e.en2?bn(e.en2):'—')+'</b></div><div><span>যোজ্যতা ইলেকট্রন</span><b>'+(v!=null?bn(v):'—')+'</b></div></div>'+
    '<p class="fm" style="margin:8px 0 0">'+E.short(z).replace(/(\d)([spdf])(\d+)/g,function(m,a,b,c){return a+b+sp(c);})+'</p><p style="margin:2px 0">শেল: <b>'+sh.map(function(q,i){return 'KLMNOPQ'[i]+' '+bn(q);}).join(', ')+'</b></p>';
   api.result('<b>'+e.bn+' ('+e.s+')</b>: '+bn(z)+'টি প্রোটন, '+bn(n)+'টি নিউট্রন, '+bn(z)+'টি ইলেকট্রন; শেল বিন্যাস '+sh.map(bn).join(', ')+'।');}
  var bc=$('pt_b'),bx=bc.getContext('2d');
  AL.loop(cv,function(t){bg(x,cv);T(x,'চাপ দিয়ে মৌল বেছে নাও · বর্তমান: '+E.list[sel-1].bn,ox,24,DIM,13);
   for(var g=1;g<=18;g++)T(x,bn(g),ox+(g-1)*cw+cw/2-1,oy-4,'rgba(159,179,200,.6)',9,'center');
   E.list.forEach(function(e){var c=cell(e),col=E.CAT[e.cat][1],dim=filt&&e.cat!==filt,on=e.z===sel,hv=e.z===hov;x.globalAlpha=dim?0.18:1;x.fillStyle=col+(on?'':'33');x.fillRect(c[0],c[1],cw-2,ch-2);if(on||hv){x.strokeStyle=on?'#fff':col;x.lineWidth=2;x.strokeRect(c[0],c[1],cw-2,ch-2);}
    T(x,bn(e.z),c[0]+3,c[1]+10,on?'#0b1424':DIM,8);T(x,e.s,c[0]+cw/2-1,c[1]+28,on?'#0b1424':'#fff',13,'center','700');x.globalAlpha=1;});
   T(x,'* ল্যান্থানাইড ও অ্যাক্টিনাইড নিচে আলাদা সারিতে',ox,462,DIM,11);
   var e=E.list[sel-1];bx.fillStyle=BG;bx.fillRect(0,0,300,300);var sh=E.shells(sel);bohr(bx,150,150,sel,Math.round(e.m)-sel,sh.length>4?[]:sh,t,sh.length>4?18:null);
   if(sh.length>4){sh.forEach(function(c,k){var R=40+k*16;bx.strokeStyle='rgba(160,190,230,.35)';bx.beginPath();bx.arc(150,150,R,0,7);bx.stroke();T(bx,bn(c),150+R-4,150-2,'#93c5fd',10);});}
   T(bx,'বোর মডেল: '+e.s,150,20,AMB,13,'center','700');T(bx,'লাল = প্রোটন, ধূসর = নিউট্রন, নীল = ইলেকট্রন',150,292,DIM,10,'center');});
  choose(6,true);}
});

/* ================= ২. পরমাণু নির্মাতা ================= */
AL.reg({id:'atom-builder',subj:'chem',title:'পরমাণু নির্মাতা',en:'Atom Builder',
 obj:['প্রোটন সংখ্যা মৌলের পরিচয় ঠিক করে তা বোঝা','নিউট্রন বদলে আইসোটোপ আর ইলেকট্রন বদলে আয়ন তৈরি করা','ভরসংখ্যা ও আধান হিসাব করা'],
 equip:['প্রোটন, নিউট্রন ও ইলেকট্রনের ভান্ডার','নিউক্লিয়াস ও শেলের মডেল','আইসোটোপ স্থিতিশীলতা মিটার'],
 steps:['একটি নিরপেক্ষ কার্বন-১২ পরমাণু বানাও (৬p, ৬n, ৬e)','একটি সোডিয়াম আয়ন Na⁺ বানাও (১১p, ১২n, ১০e)','হাইড্রোজেনের আইসোটোপ ডিউটেরিয়াম বানাও (১p, ১n, ১e)','অক্সাইড আয়ন O²⁻ বানাও (৮p, ৮n, ১০e)'],
 explain:'<p><b>প্রোটন সংখ্যা</b> (Z) ঠিক করে মৌলটি কী। <b>ভরসংখ্যা</b> A = প্রোটন + নিউট্রন। একই মৌলের ভিন্ন নিউট্রন সংখ্যার পরমাণুকে <b>আইসোটোপ</b> বলে (যেমন ¹²C, ¹³C, ¹⁴C)। ইলেকট্রন কমলে ধনাত্মক আয়ন (ক্যাটায়ন), বাড়লে ঋণাত্মক আয়ন (অ্যানায়ন): আধান = প্রোটন − ইলেকট্রন। হালকা নিউক্লিয়াস N ≈ Z হলে স্থিতিশীল; ভারী নিউক্লিয়াসে নিউট্রন বেশি লাগে। এখানে Z = ১–২০ পর্যন্ত প্রকৃতিতে পাওয়া স্থিতিশীল আইসোটোপের তালিকা দিয়ে মেলানো হয়।</p>',
 quiz:[['মৌলের পরিচয় কী ঠিক করে?','প্রোটন সংখ্যা',['নিউট্রন সংখ্যা','ইলেকট্রন সংখ্যা','ভরসংখ্যা'],''],['¹⁴C-তে নিউট্রন কয়টি?','৮',['৬','১৪','১২'],'A − Z = ১৪ − ৬।'],['১৭p, ১৮n, ১৮e কোনটি?','Cl⁻ আয়ন',['Ar পরমাণু','Cl পরমাণু','K⁺ আয়ন'],'১৭ প্রোটন মানে ক্লোরিন, একটি বাড়তি ইলেকট্রন।']],
 mount:function(ws,api){var S={p:1,n:0,e:1},cv=api.cv(720,360,'পরমাণু মডেল'),x=cv.getContext('2d');
  var STB={1:[1,2],2:[3,4],3:[6,7],4:[9],5:[10,11],6:[12,13],7:[14,15],8:[16,17,18],9:[19],10:[20,21,22],11:[23],12:[24,25,26],13:[27],14:[28,29,30],15:[31],16:[32,33,34,36],17:[35,37],18:[36,38,40],19:[39,41],20:[40,42,43,44,46,48]};
  var c=ctl(ws,['p','n','e'].map(function(k){var nm={p:'প্রোটন',n:'নিউট্রন',e:'ইলেকট্রন'}[k];return '<span style="font-weight:700">'+nm+': <b id="ab_'+k+'"></b></span><button class="adv-btn" data-k="'+k+'" data-d="-1" type="button">−</button><button class="adv-btn" data-k="'+k+'" data-d="1" type="button">+</button>';}).join('<span style="width:14px"></span>')+'<button class="adv-btn" type="button" id="ab_r">↺ শুরু</button>');
  c.onclick=function(ev){var b=ev.target.closest('button');if(!b)return;if(b.id==='ab_r'){S={p:1,n:0,e:1};upd();return;}var k=b.dataset.k;S[k]=Math.max(0,Math.min(k==='n'?40:30,S[k]+(+b.dataset.d)));if(k==='p'&&S.p<1)S.p=1;upd();};
  function upd(){['p','n','e'].forEach(function(k){$('ab_'+k).textContent=bn(S[k]);});var el=E.list[S.p-1],A=S.p+S.n,q=S.p-S.e,st=STB[S.p]?STB[S.p].indexOf(A)>=0:null;
   var name=el.bn+'-'+bn(A),qs=q===0?'':(Math.abs(q)>1?Math.abs(q):'')+(q>0?'+':'-'),kind=q===0?'নিরপেক্ষ পরমাণু':q>0?'ধনাত্মক আয়ন (ক্যাটায়ন)':'ঋণাত্মক আয়ন (অ্যানায়ন)';
   api.result('<span style="font-size:22px" class="fm">'+sp(A)+'<sub>'+S.p+'</sub>'+el.s+(qs?'<sup>'+qs.replace('-','−')+'</sup>':'')+'</span> &nbsp; <b>'+name+'</b> · '+kind+'<div class="adv-kv"><div><span>পারমাণবিক সংখ্যা Z</span><b>'+bn(S.p)+'</b></div><div><span>ভরসংখ্যা A</span><b>'+bn(A)+'</b></div><div><span>আধান</span><b>'+(q>0?'+':q<0?'−':'')+bn(Math.abs(q))+'</b></div><div><span>নিউক্লিয়াস</span><b>'+(st===null?'(Z>২০: তালিকা নেই)':st?'স্থিতিশীল ✓':'অস্থিতিশীল (তেজস্ক্রিয়)')+'</b></div></div>'+
    (S.e>S.p+3?'<p>⚠️ এত বেশি বাড়তি ইলেকট্রন বাস্তবে ধরে রাখা যায় না।</p>':''));
   if(S.p===6&&S.n===6&&S.e===6)api.done(0,'✅ কার্বন-১২ তৈরি! পারমাণবিক ভরের একক (amu) এর ১/১২ অংশ থেকেই সংজ্ঞায়িত।');
   if(S.p===11&&S.n===12&&S.e===10)api.done(1,'✅ Na⁺: একটি ইলেকট্রন হারিয়ে নিয়নের মতো স্থিতিশীল বিন্যাস (২, ৮) পেয়েছে।');
   if(S.p===1&&S.n===1&&S.e===1)api.done(2,'✅ ডিউটেরিয়াম (²H): ভারী পানি D₂O-তে থাকে।');
   if(S.p===8&&S.n===8&&S.e===10)api.done(3,'✅ O²⁻: দুটি ইলেকট্রন নিয়ে অষ্টক পূর্ণ (২, ৮)।');}
  AL.loop(cv,function(t){bg(x,cv);var sh=eShells(S.e);bohr(x,230,180,S.p,S.n,sh.length>4?[]:sh,t);if(sh.length>4)T(x,'শেল: '+sh.join(','),230,350,DIM,12,'center');
   var el=E.list[S.p-1];T(x,el.bn+' ('+el.s+')',520,60,AMB,22,'center','700');T(x,'শেল বিন্যাস: '+(sh.length?sh.map(bn).join(', '):'—'),520,100,INK,15,'center');
   var A=S.p+S.n,ratio=S.p?S.n/S.p:0;x.fillStyle='rgba(255,255,255,.08)';x.fillRect(420,140,200,14);var good=(STB[S.p]||[]).indexOf(A)>=0;x.fillStyle=STB[S.p]?(good?'#34d399':'#f87171'):'#fbbf24';x.fillRect(420,140,Math.min(200,ratio/2*200),14);T(x,'N/Z = '+fx(ratio,2),520,176,DIM,13,'center');
   T(x,'লাল = প্রোটন · ধূসর = নিউট্রন · নীল = ইলেকট্রন',520,330,DIM,11,'center');});
  upd();}
});

/* ================= ৩. অণু নির্মাতা ================= */
var VAL={H:1,C:4,N:3,O:2,F:1,Cl:1,S:2,Na:1,Br:1};
var COLA={H:'#f1f5f9',C:'#6b7280',N:'#3b82f6',O:'#ef4444',F:'#a5f3fc',Cl:'#22c55e',S:'#facc15',Na:'#a855f7',Br:'#b45309'};
var KNOWN={'H2O':'পানি','CO2':'কার্বন ডাইঅক্সাইড','O2':'অক্সিজেন','N2':'নাইট্রোজেন','H2':'হাইড্রোজেন','Cl2':'ক্লোরিন','CH4':'মিথেন','NH3':'অ্যামোনিয়া','HCl':'হাইড্রোজেন ক্লোরাইড','ClNa':'সোডিয়াম ক্লোরাইড (আয়নিক)','C2H6':'ইথেন','C2H4':'ইথিন','C2H2':'ইথাইন','H2O2':'হাইড্রোজেন পারক্সাইড','CH4O':'মিথানল','CHN':'হাইড্রোজেন সায়ানাইড','CCl4':'কার্বন টেট্রাক্লোরাইড','H2S':'হাইড্রোজেন সালফাইড','F2':'ফ্লুরিন','HF':'হাইড্রোজেন ফ্লুরাইড','C2H6O':'ইথানল বা ডাইমিথাইল ইথার','CH2O':'মিথান্যাল (ফরমালডিহাইড)','CO':'কার্বন মনোক্সাইড (এখানে যোজনী মেলে না)'};
function hill(cnt){var k=Object.keys(cnt),out='';if(cnt.C){out+='C'+(cnt.C>1?cnt.C:'');if(cnt.H)out+='H'+(cnt.H>1?cnt.H:'');k=k.filter(function(e){return e!=='C'&&e!=='H';});}k.sort().forEach(function(e){out+=e+(cnt[e]>1?cnt[e]:'');});return out;}
AL.reg({id:'molecule-builder',subj:'chem',title:'অণু নির্মাতা',en:'Molecule Builder',
 obj:['পরমাণু জুড়ে নিজে অণু তৈরি করা','একক, দ্বি ও ত্রিবন্ধন এবং যোজনী বোঝা','আণবিক সংকেত, মোলার ভর ও আকৃতি (VSEPR) বের করা'],
 equip:['পরমাণুর প্যালেট (H, C, N, O, F, Cl, S, Na)','বন্ধন সরঞ্জাম','যোজনী পরীক্ষক ও আকৃতি বিশ্লেষক'],
 steps:['ক্যানভাসে একটি পরমাণু বসাও','দুটি পরমাণুর মধ্যে বন্ধন তৈরি করো','নিজে পানির অণু (H₂O) তৈরি করো','একটি দ্বিবন্ধনযুক্ত অণু (O₂ বা CO₂) তৈরি করো','NaCl তৈরি করে আয়নিক বন্ধন দেখো'],
 explain:'<p>প্রতিটি পরমাণু নির্দিষ্ট সংখ্যক বন্ধন গড়ে, একে <b>যোজনী</b> বলে: H ১, O ২, N ৩, C ৪। পরমাণুগুলো ইলেকট্রন ভাগাভাগি করে (সমযোজী বন্ধন) বাইরের শেল পূর্ণ (অষ্টক) করে। দুটি পরমাণুর তড়িৎ ঋণাত্মকতার পার্থক্য ১.৭-এর বেশি হলে ইলেকট্রন পুরোপুরি স্থানান্তর হয়, তৈরি হয় আয়নিক বন্ধন (যেমন Na⁺Cl⁻)। কেন্দ্রীয় পরমাণুর চারপাশের বন্ধনজোড় ও নিঃসঙ্গ জোড় একে অপরকে বিকর্ষণ করে যতটা সম্ভব দূরে থাকে, এভাবেই অণুর আকৃতি ঠিক হয় (VSEPR): CH₄ চতুস্তলকীয় ১০৯.৫°, NH₃ পিরামিড ১০৭°, H₂O বাঁকা ১০৪.৫°, CO₂ সরলরৈখিক ১৮০°।</p>',
 quiz:[['কার্বনের যোজনী কত?','৪',['২','৩','১'],''],['H₂O অণুর আকৃতি কেমন?','বাঁকা (কৌণিক)',['সরলরৈখিক','চতুস্তলকীয়','সমতলীয় ত্রিভুজ'],'O-তে দুটি নিঃসঙ্গ জোড় আছে।'],['NaCl-এ কোন বন্ধন?','আয়নিক',['সমযোজী','ধাতব','হাইড্রোজেন'],'তড়িৎ ঋণাত্মকতার পার্থক্য প্রায় ২.২।']],
 mount:function(ws,api){var A=[],B=[],cur='C',mode='add',selA=-1,drag=-1,moved=false,cv;
  var c=ctl(ws,'<span style="font-weight:700">পরমাণু:</span><span class="adv-chips" id="mb_p"></span><span style="font-weight:700">সরঞ্জাম:</span><button type="button" class="adv-btn on" data-m="add">➕ বসাও/সরাও</button><button type="button" class="adv-btn" data-m="bond">🔗 বন্ধন</button><button type="button" class="adv-btn" data-m="del">🗑️ মুছো</button><button type="button" class="adv-btn" id="mb_clr">সব মুছো</button>');
  var pr=ctl(ws,'<span style="font-weight:700">উদাহরণ:</span>'+['H2O','CO2','O2','N2','CH4','NH3','NaCl','C2H4','HCl'].map(function(f){return '<button type="button" class="adv-btn" data-f="'+f+'">'+pf(f)+'</button>';}).join(''));
  $('mb_p').innerHTML=Object.keys(VAL).map(function(s){return '<button type="button" class="adv-btn'+(s==='C'?' on':'')+'" data-a="'+s+'" style="border-color:'+COLA[s]+'">'+s+'</button>';}).join('');
  $('mb_p').onclick=function(e){var b=e.target.closest('button');if(!b)return;cur=b.dataset.a;[].forEach.call($('mb_p').children,function(q){q.classList.toggle('on',q===b);});setMode('add');};
  function setMode(m){mode=m;selA=-1;[].forEach.call(c.querySelectorAll('[data-m]'),function(q){q.classList.toggle('on',q.dataset.m===m);});}
  c.addEventListener('click',function(e){var b=e.target.closest('[data-m]');if(b)setMode(b.dataset.m);if(e.target.id==='mb_clr'){A=[];B=[];analyze();}});
  pr.onclick=function(e){var b=e.target.closest('[data-f]');if(!b)return;preset(b.dataset.f);};
  cv=api.cv(720,380,'অণু তৈরির জায়গা');var x=cv.getContext('2d');
  function hit(p){for(var i=A.length-1;i>=0;i--)if(Math.hypot(A[i].x-p.x,A[i].y-p.y)<20)return i;return -1;}
  function bondIdx(i,j){for(var k=0;k<B.length;k++)if((B[k].a===i&&B[k].b===j)||(B[k].a===j&&B[k].b===i))return k;return -1;}
  function used(i){return B.reduce(function(s,b){return s+((b.a===i||b.b===i)&&!b.ion?b.o:0)+((b.a===i||b.b===i)&&b.ion?1:0);},0);}
  function ionic(i,j){var a=E.bySym(A[i].s).en2,b=E.bySym(A[j].s).en2;return Math.abs(a-b)>=1.7;}
  function link(i,j){if(i===j)return;var k=bondIdx(i,j);if(ionic(i,j)){if(k<0)B.push({a:i,b:j,o:1,ion:true});else B.splice(k,1);api.done(1);analyze();return;}
   if(k<0){if(used(i)>=VAL[A[i].s]||used(j)>=VAL[A[j].s]){api.say('⚠️ একটি পরমাণুর যোজনী আগেই পূর্ণ, আর বন্ধন সম্ভব নয়।','warn');return;}B.push({a:i,b:j,o:1});}
   else{var b=B[k];if(b.o<3&&used(i)<VAL[A[i].s]&&used(j)<VAL[A[j].s])b.o++;else B.splice(k,1);}api.done(1);analyze();}
  AL.ptr(cv,{down:function(p){var h=hit(p);moved=false;
    if(mode==='add'){if(h>=0){drag=h;}else{A.push({s:cur,x:p.x,y:p.y});api.done(0);analyze();}}
    else if(mode==='bond'){if(h<0){selA=-1;return;}if(selA<0)selA=h;else{link(selA,h);selA=-1;}}
    else if(mode==='del'&&h>=0){B=B.filter(function(b){return b.a!==h&&b.b!==h;}).map(function(b){return {a:b.a>h?b.a-1:b.a,b:b.b>h?b.b-1:b.b,o:b.o,ion:b.ion};});A.splice(h,1);analyze();}},
   drag:function(p){if(drag>=0){A[drag].x=Math.max(20,Math.min(700,p.x));A[drag].y=Math.max(20,Math.min(360,p.y));moved=true;}},
   up:function(){drag=-1;}});
  function preset(f){A=[];B=[];var L={H2O:[['O',360,170],['H',300,220],['H',420,220]],CO2:[['C',360,190],['O',280,190],['O',440,190]],O2:[['O',320,190],['O',400,190]],N2:[['N',320,190],['N',400,190]],CH4:[['C',360,190],['H',360,120],['H',290,215],['H',430,215],['H',360,260]],NH3:[['N',360,170],['H',300,220],['H',420,220],['H',360,250]],NaCl:[['Na',310,190],['Cl',410,190]],C2H4:[['C',320,190],['C',400,190],['H',270,140],['H',270,240],['H',450,140],['H',450,240]],HCl:[['H',320,190],['Cl',400,190]]}[f];
   L.forEach(function(q){A.push({s:q[0],x:q[1],y:q[2]});});var BB={H2O:[[0,1,1],[0,2,1]],CO2:[[0,1,2],[0,2,2]],O2:[[0,1,2]],N2:[[0,1,3]],CH4:[[0,1,1],[0,2,1],[0,3,1],[0,4,1]],NH3:[[0,1,1],[0,2,1],[0,3,1]],NaCl:[[0,1,1]],C2H4:[[0,1,2],[0,2,1],[0,3,1],[1,4,1],[1,5,1]],HCl:[[0,1,1]]}[f];
   BB.forEach(function(q){B.push({a:q[0],b:q[1],o:q[2],ion:f==='NaCl'});});analyze();api.say('উদাহরণ লোড হলো। পরমাণু টেনে সরাতে পারো; ধাপ পূরণ করতে নিজেও বানিয়ে দেখো।','info');}
  function comps(){var seen=[],out=[];for(var i=0;i<A.length;i++){if(seen[i])continue;var st=[i],cm=[];seen[i]=1;while(st.length){var k=st.pop();cm.push(k);B.forEach(function(b){var o=b.a===k?b.b:b.b===k?b.a:-1;if(o>=0&&!seen[o]){seen[o]=1;st.push(o);}});}out.push(cm);}return out;}
  function shape(ci){var nb=B.filter(function(b){return b.a===ci||b.b===ci;}),bonded=nb.length,ve=valE(E.bySym(A[ci].s).z)||0,ub=nb.reduce(function(s,b){return s+b.o;},0),lp=Math.max(0,(ve-ub)/2),dom=bonded+lp;
   var tbl={'2_0':['সরলরৈখিক','১৮০°'],'3_0':['সমতলীয় ত্রিভুজাকার','১২০°'],'2_1':['বাঁকা','~১১৮°'],'4_0':['চতুস্তলকীয়','১০৯.৫°'],'3_1':['ত্রিকোণীয় পিরামিড','১০৭°'],'2_2':['বাঁকা (কৌণিক)','১০৪.৫°']};return bonded>=2?tbl[bonded+'_'+Math.round(lp)]:null;}
  function analyze(){if(!A.length){api.result('<span class="adv-empty">ক্যানভাসে পরমাণু বসাও।</span>');return;}var cs=comps(),h='';
   cs.forEach(function(cm){var cnt={};cm.forEach(function(i){cnt[A[i].s]=(cnt[A[i].s]||0)+1;});var f=hill(cnt),M=0;for(var e in cnt)M+=E.bySym(e).m*cnt[e];
    var free=cm.filter(function(i){return used(i)<VAL[A[i].s];}),ion=B.some(function(b){return b.ion&&cm.indexOf(b.a)>=0;}),ok=!free.length,nm=KNOWN[f];
    var center=cm.filter(function(i){return B.filter(function(b){return b.a===i||b.b===i;}).length>=2;})[0],shp=center!=null&&!ion?shape(center):null;
    h+='<p style="margin:4px 0"><b class="fm" style="font-size:19px">'+pf(f)+'</b> · মোলার ভর '+fx(M,2)+' g/mol · '+(ok?'<span style="color:#86efac">সব যোজনী পূর্ণ ✓</span>':'<span style="color:#fca5a5">অপূর্ণ যোজনী: '+free.map(function(i){return A[i].s;}).join(', ')+'</span>')+(nm&&ok?' · <b>'+nm+'</b>':'')+(ion?' · আয়নিক বন্ধন':'')+(shp&&ok?' · আকৃতি: '+shp[0]+' ('+shp[1]+')':'')+'</p>';
    var ord=B.filter(function(b){return cm.indexOf(b.a)>=0;}).map(function(b){return b.o;});
    if(ok&&f==='H2O')api.done(2,'✅ পানির অণু তৈরি! O-এর দুটি নিঃসঙ্গ জোড় অণুকে বাঁকা করে।');
    if(ok&&(f==='O2'||f==='CO2')&&ord.indexOf(2)>=0)api.done(3,'✅ দ্বিবন্ধন: দুই জোড়া ইলেকট্রন ভাগাভাগি।');
    if(f==='ClNa'&&ion)api.done(4,'✅ Na তার একটি ইলেকট্রন Cl-কে দিয়েছে: Na⁺ ও Cl⁻ আকর্ষণে আয়নিক বন্ধন।');});
   api.result(h);}
  AL.loop(cv,function(){bg(x,cv);x.strokeStyle='rgba(255,255,255,.04)';for(var g=0;g<720;g+=30){x.beginPath();x.moveTo(g,0);x.lineTo(g,380);x.stroke();}for(var g=0;g<380;g+=30){x.beginPath();x.moveTo(0,g);x.lineTo(720,g);x.stroke();}
   B.forEach(function(b){var p=A[b.a],q=A[b.b],dx=q.x-p.x,dy=q.y-p.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;x.strokeStyle=b.ion?'#c084fc':'#cbd5e1';x.lineWidth=3;if(b.ion)x.setLineDash([6,5]);for(var k=0;k<(b.ion?1:b.o);k++){var o=(k-((b.ion?1:b.o)-1)/2)*7;x.beginPath();x.moveTo(p.x+nx*o,p.y+ny*o);x.lineTo(q.x+nx*o,q.y+ny*o);x.stroke();}x.setLineDash([]);});
   A.forEach(function(a,i){var ion=B.filter(function(b){return b.ion&&(b.a===i||b.b===i);}).length,r=a.s==='H'?14:19;x.fillStyle=COLA[a.s];x.beginPath();x.arc(a.x,a.y,r,0,7);x.fill();if(i===selA){x.strokeStyle='#ffd166';x.lineWidth=3;x.stroke();}
    T(x,a.s,a.x,a.y+5,['H','F','S'].indexOf(a.s)>=0?'#0b1424':'#fff',14,'center','700');var fr=VAL[a.s]-used(i);if(fr>0&&!ion){x.fillStyle='#fbbf24';for(var k=0;k<fr;k++){x.beginPath();x.arc(a.x-8+k*8,a.y-r-6,2.5,0,7);x.fill();}}
    if(ion)T(x,E.bySym(a.s).en2<2?'+':'−',a.x+r,a.y-r+4,'#c084fc',16,'center','700');});
   T(x,mode==='bond'?(selA<0?'বন্ধনের প্রথম পরমাণুতে চাপ দাও':'এবার দ্বিতীয় পরমাণুতে চাপ দাও (আবার চাপলে বন্ধন ক্রম বাড়ে)'):mode==='del'?'যে পরমাণু মুছতে চাও তাতে চাপ দাও':'ফাঁকা জায়গায় চাপ দিলে '+cur+' বসবে; পরমাণু টেনে সরানো যায়',10,20,DIM,13);
   T(x,'হলুদ বিন্দু = অপূর্ণ যোজনী',710,372,DIM,11,'right');});
  analyze();}
});

/* ================= ৪. যৌগ গঠন অনুসন্ধান ================= */
AL.reg({id:'compound-formation',subj:'chem',title:'যৌগ গঠন অনুসন্ধান',en:'Compound Formation Explorer',
 obj:['মৌলগুলো কেন যুক্ত হয় (অষ্টক পূরণ) তা বোঝা','তড়িৎ ঋণাত্মকতার পার্থক্য দিয়ে আয়নিক ও সমযোজী বন্ধন চেনা','যোজনী আড়াআড়ি গুণ করে যৌগের সংকেত লেখা'],
 equip:['মৌল নির্বাচক','লুইস বিন্দু চিত্র','ইলেকট্রন স্থানান্তর/ভাগাভাগি অ্যানিমেশন','তড়িৎ ঋণাত্মকতা মিটার'],
 steps:['একটি ধাতু ও একটি অধাতু বেছে আয়নিক যৌগ তৈরি করো','দুটি অধাতু বেছে সমযোজী যৌগ তৈরি করো','একটি পোলার সমযোজী যৌগ খুঁজে বের করো (পার্থক্য ০.৪–১.৭)','"গঠন চালাও" চেপে ইলেকট্রনের স্থানান্তর বা ভাগাভাগি শেষ পর্যন্ত দেখো'],
 explain:'<p>নিষ্ক্রিয় গ্যাসের মতো পূর্ণ বাইরের শেল (সাধারণত ৮টি ইলেকট্রন, অষ্টক) পেতে পরমাণুগুলো বিক্রিয়া করে। ধাতুর যোজ্যতা ইলেকট্রন কম ও আয়নীকরণ শক্তি কম, তাই সে ইলেকট্রন ছেড়ে ক্যাটায়ন হয়; অধাতু ইলেকট্রন নিয়ে অ্যানায়ন হয়। তড়িৎ ঋণাত্মকতার পার্থক্য: ১.৭-এর বেশি হলে মোটামুটি আয়নিক, ০.৪–১.৭ পোলার সমযোজী, ০.৪-এর কম অপোলার সমযোজী। সংকেত লিখতে আয়নের আধান বা যোজনী আড়াআড়ি বসিয়ে ছোট পূর্ণসংখ্যায় আনা হয় (Al³⁺ ও O²⁻ → Al₂O₃)। অনেক মৌলের একাধিক যোজনী থাকে (যেমন S: SO₂, SO₃), তাই এই সরল নিয়ম সবসময় একমাত্র উত্তর দেয় না।</p>',
 quiz:[['Mg ও Cl মিলে কোন যৌগ?','MgCl₂',['MgCl','Mg₂Cl','MgCl₃'],'Mg²⁺ ও Cl⁻।'],['কোনটি পোলার সমযোজী?','H₂O',['NaCl','O₂','Cl₂'],'O ও H-এর পার্থক্য ১.২৪।'],['ধাতু সাধারণত আয়নিক বন্ধনে কী করে?','ইলেকট্রন ত্যাগ করে',['ইলেকট্রন গ্রহণ করে','ইলেকট্রন ভাগাভাগি করে','প্রোটন ছাড়ে'],'']],
 mount:function(ws,api){var L=['H','Li','Na','K','Mg','Ca','Al','C','N','O','F','S','Cl','Br'],cv,x,anim=-1,res=null;
  ctl(ws,'<label>মৌল ১:<br><select id="cf_a">'+L.map(function(s){return '<option'+(s==='Na'?' selected':'')+'>'+s+'</option>';}).join('')+'</select></label><label>মৌল ২:<br><select id="cf_b">'+L.map(function(s){return '<option'+(s==='Cl'?' selected':'')+'>'+s+'</option>';}).join('')+'</select></label><button type="button" class="adv-btn pri" id="cf_go">▶️ গঠন চালাও</button>');
  cv=api.cv(720,330,'যৌগ গঠন');x=cv.getContext('2d');
  var METAL={Li:1,Na:1,K:1,Mg:1,Ca:1,Al:1};
  function gcd(a,b){return b?gcd(b,a%b):a;}
  function calc(){var a=$('cf_a').value,b=$('cf_b').value,ea=E.bySym(a),eb=E.bySym(b),va=valE(ea.z),vb=valE(eb.z),d=Math.abs(ea.en2-eb.en2),r={a:a,b:b,va:va,vb:vb,d:d};
   if(METAL[a]&&METAL[b]){r.kind='metal';return r;}
   if(a===b){r.kind=METAL[a]?'metal':'diatomic';r.n=8-va;if(a==='H')r.n=1;r.f=a+'2';return r;}
   var M=METAL[a]?a:METAL[b]?b:null;
   if(M){var N=M===a?b:a,vm=valE(E.bySym(M).z),vn=valE(E.bySym(N).z),qm=vm,qn=N==='H'?1:8-vn,g=gcd(qm,qn);r.kind='ionic';r.M=M;r.N=N;r.qm=qm;r.qn=qn;r.cm=qn/g;r.cn=qm/g;r.f=M+(r.cm>1?r.cm:'')+N+(r.cn>1?r.cn:'');return r;}
   var vA=a==='H'?1:8-va,vB=b==='H'?1:8-vb,first=ea.en2<eb.en2?a:b,second=first===a?b:a,v1=first===a?vA:vB,v2=first===a?vB:vA,g2=gcd(v1,v2);if(first==='H'&&second!=='F'&&second!=='Cl'&&second!=='Br'&&second!=='O'&&second!=='S'){var t=first;first=second;second=t;var tv=v1;v1=v2;v2=tv;}
   r.kind=d>=1.7?'ionic-cov':d>=0.4?'polar':'nonpolar';r.c1=v2/g2;r.c2=v1/g2;r.first=first;r.second=second;r.f=first+(r.c1>1?r.c1:'')+second+(r.c2>1?r.c2:'');return r;}
  function info(){res=calc();var r=res,s='';
   if(r.kind==='metal')s='দুটোই ধাতু: এরা যৌগ নয়, গলিয়ে মেশালে <b>সংকর ধাতু</b> হয় (ধাতব বন্ধন: ধনাত্মক আয়ন আর মুক্ত ইলেকট্রনের "সমুদ্র")।';
   else if(r.kind==='diatomic')s='একই অধাতুর দুটি পরমাণু ইলেকট্রন ভাগাভাগি করে দ্বিপরমাণুক অণু '+pf(r.f)+' গড়ে। পার্থক্য ০, তাই অপোলার সমযোজী বন্ধন ('+(r.n===1?'একক':r.n===2?'দ্বি':'ত্রি')+'বন্ধন)।';
   else if(r.kind==='ionic')s='<b>আয়নিক যৌগ:</b> <span class="big2 fm">'+pf(r.f)+'</span><br>'+r.M+' তার '+bn(r.qm)+'টি যোজ্যতা ইলেকট্রন ছেড়ে '+r.M+sp(r.qm>1?r.qm:'')+'⁺ হয়; '+r.N+' '+bn(r.qn)+'টি ইলেকট্রন নিয়ে '+r.N+sp(r.qn>1?r.qn:'')+'⁻ হয়। আধান সমান করতে '+bn(r.cm)+'টি '+r.M+' আর '+bn(r.cn)+'টি '+r.N+' লাগে।';
   else s='<b>'+(r.kind==='polar'?'পোলার সমযোজী':r.kind==='nonpolar'?'অপোলার সমযোজী':'প্রায় আয়নিক')+' যৌগ:</b> <span class="big2 fm">'+pf(r.f)+'</span><br>দুটোই ইলেকট্রন নিতে চায়, তাই ভাগাভাগি করে। যোজনী: '+r.first+' = '+bn(r.first==='H'?1:8-valE(E.bySym(r.first).z))+', '+r.second+' = '+bn(r.second==='H'?1:8-valE(E.bySym(r.second).z))+'; আড়াআড়ি বসিয়ে ছোট পূর্ণসংখ্যায় আনলে এই সংকেত।'+(r.f==='SO'?'<br>⚠️ বাস্তবে সালফার বেশি যোজনী দেখায়: SO₂ ও SO₃ প্রচলিত।':'')+(r.f==='CO2'?'':'');
   if(r.kind!=='metal')s+='<br>তড়িৎ ঋণাত্মকতার পার্থক্য: <b>'+fx(r.d,2)+'</b>';
   api.result(s);
   if(r.kind==='ionic')api.done(0);if(r.kind==='polar'||r.kind==='nonpolar'||r.kind==='diatomic')api.done(1);if(r.kind==='polar')api.done(2,'✅ পোলার সমযোজী: ইলেকট্রন জোড় বেশি তড়িৎ ঋণাত্মক পরমাণুর দিকে কিছুটা সরে থাকে (δ⁺ ও δ⁻)।');}
  $('cf_a').onchange=$('cf_b').onchange=function(){anim=-1;info();};$('cf_go').onclick=function(){anim=performance.now();info();};
  function dots(cx,cy,n,R,col){for(var k=0;k<n;k++){var a=-Math.PI/2+k*Math.PI*2/8+(k>=4?Math.PI/8:0);x.fillStyle=col;x.beginPath();x.arc(cx+Math.cos(a)*R,cy+Math.sin(a)*R,4,0,7);x.fill();}}
  AL.loop(cv,function(t){bg(x,cv);var r=res||calc(),p=anim<0?0:Math.min(1,(performance.now()-anim)/2500);
   var bar=Math.min(1,(r.d||0)/3.3);x.fillStyle='rgba(255,255,255,.08)';x.fillRect(40,300,640,10);var g=x.createLinearGradient(40,0,680,0);g.addColorStop(0,'#34d399');g.addColorStop(0.5,'#fbbf24');g.addColorStop(1,'#f87171');x.fillStyle=g;x.fillRect(40,300,640*bar,10);[0.4,1.7].forEach(function(v){var X=40+640*v/3.3;x.fillStyle='#fff';x.fillRect(X,294,2,22);T(x,bn(v),X,290,DIM,10,'center');});
   T(x,'অপোলার',40,326,DIM,11);T(x,'পোলার সমযোজী',260,326,DIM,11);T(x,'আয়নিক',640,326,DIM,11);
   if(r.kind==='metal'){T(x,'ধাতু + ধাতু → সংকর ধাতু (যৌগ নয়)',360,140,AMB,18,'center','700');return;}
   if(r.kind==='ionic'){var ax=220,bx=500,cy=150,vm=r.qm,vn=valE(E.bySym(r.N).z);[[ax,r.M,'#a855f7'],[bx,r.N,'#22c55e']].forEach(function(q){x.fillStyle=q[2]+'44';x.beginPath();x.arc(q[0],cy,34,0,7);x.fill();T(x,q[1],q[0],cy+7,'#fff',22,'center','700');});
     dots(bx,cy,vn,50,'#60a5fa');for(var k=0;k<vm;k++){var a0=-Math.PI/2+k*0.5,sx=ax+Math.cos(a0)*50,sy=cy+Math.sin(a0)*50,k2=vn+k,a1=-Math.PI/2+k2*Math.PI*2/8+(k2>=4?Math.PI/8:0),ex=bx+Math.cos(a1)*50,ey=cy+Math.sin(a1)*50,X=sx+(ex-sx)*p,Y=sy+(ey-sy)*p-Math.sin(p*Math.PI)*60;x.fillStyle='#fbbf24';x.beginPath();x.arc(X,Y,4.5,0,7);x.fill();}
     if(p>=1){T(x,'['+r.M+']'+(vm>1?sp(vm):'')+'⁺',ax,cy-60,'#c4b5fd',18,'center','700');T(x,'['+r.N+']'+(r.qn>1?sp(r.qn):'')+'⁻',bx,cy-70,'#86efac',18,'center','700');T(x,'সংকেত: '+pf(r.f),360,260,AMB,20,'center','700');api.done(3);}
     T(x,'হলুদ = স্থানান্তরিত ইলেকট্রন',360,30,DIM,12,'center');}
   else{var A1=r.kind==='diatomic'?r.a:r.first,A2=r.kind==='diatomic'?r.a:r.second,v1=valE(E.bySym(A1).z),v2=valE(E.bySym(A2).z),gap=150-60*p,cy=150,ax=360-gap,bx=360+gap,sh=r.kind==='diatomic'?r.n:Math.min(A1==='H'?1:8-v1,A2==='H'?1:8-v2);
     [[ax,A1],[bx,A2]].forEach(function(q){x.fillStyle=COLA[q[1]]+'44';x.beginPath();x.arc(q[0],cy,34,0,7);x.fill();T(x,q[1],q[0],cy+7,'#fff',22,'center','700');});
     dots(ax,cy,v1,50,'#60a5fa');dots(bx,cy,v2,50,'#fbbf24');if(p>=1){for(var k=0;k<sh;k++){x.strokeStyle='rgba(255,255,255,.5)';x.beginPath();x.ellipse(360+(r.kind==='polar'?10:0),cy-(sh-1)*9+k*18,14,7,0,0,7);x.stroke();}T(x,bn(sh)+'টি ভাগাভাগি জোড় → '+(sh===1?'একক':sh===2?'দ্বি':'ত্রি')+'বন্ধন',360,250,AMB,15,'center','700');if(r.kind==='polar'){T(x,'δ⁺',ax,cy-46,'#fca5a5',16,'center');T(x,'δ⁻',bx,cy-46,'#93c5fd',16,'center');}api.done(3);}
     T(x,'নীল ও হলুদ = দুই পরমাণুর যোজ্যতা ইলেকট্রন',360,30,DIM,12,'center');}});
  info();}
});

/* ================= ৫. বিক্রিয়া সিমুলেটর ================= */
var RX=[{a:'H2',b:'O2',eq:[[2,'H2'],[1,'O2']],pr:[[2,'H2O']],k:'synth',ob:'আগুনের স্পর্শে বিস্ফোরণ, পানির ফোঁটা জমে',fx:'flame'},
 {a:'Mg',b:'O2',eq:[[2,'Mg'],[1,'O2']],pr:[[2,'MgO']],k:'synth',ob:'চোখ ধাঁধানো সাদা আলো, সাদা ছাই (MgO)',fx:'flash'},
 {a:'Fe',b:'S',eq:[[1,'Fe'],[1,'S']],pr:[[1,'FeS']],k:'synth',ob:'গরম করলে লাল আভা, কালো কঠিন FeS',fx:'glow'},
 {a:'CaCO3',b:'তাপ',eq:[[1,'CaCO3']],pr:[[1,'CaO'],[1,'CO2']],k:'decomp',ob:'CO₂ বের হয়, চুনের পানি ঘোলা করে',fx:'gas'},
 {a:'H2O2',b:'MnO₂ অনুঘটক',eq:[[2,'H2O2']],pr:[[2,'H2O'],[1,'O2']],k:'decomp',ob:'প্রচুর বুদবুদ; জ্বলন্ত কাঠি আরও জ্বলে ওঠে (O₂)',fx:'gas'},
 {a:'Zn',b:'HCl',eq:[[1,'Zn'],[2,'HCl']],pr:[[1,'ZnCl2'],[1,'H2']],k:'single',ob:'বুদবুদ (H₂), দেশলাই কাছে নিলে "পপ" শব্দ',fx:'gas'},
 {a:'Fe',b:'CuSO4',eq:[[1,'Fe'],[1,'CuSO4']],pr:[[1,'FeSO4'],[1,'Cu']],k:'single',ob:'নীল রং ফিকে সবুজাভ হয়, লোহার গায়ে লালচে তামা জমে',fx:'color',c0:'rgba(59,130,246,.6)',c1:'rgba(134,239,172,.35)',ppt:'#b45309'},
 {a:'Cu',b:'AgNO3',eq:[[1,'Cu'],[2,'AgNO3']],pr:[[1,'Cu(NO3)2'],[2,'Ag']],k:'single',ob:'তামার তারে রুপালি কেলাস জমে, দ্রবণ নীল হয়',fx:'color',c0:'rgba(220,230,240,.25)',c1:'rgba(59,130,246,.45)',ppt:'#e5e7eb'},
 {a:'NaCl',b:'AgNO3',eq:[[1,'NaCl'],[1,'AgNO3']],pr:[[1,'AgCl'],[1,'NaNO3']],k:'double',ob:'সাদা দধির মতো অধঃক্ষেপ AgCl',fx:'ppt',ppt:'#f8fafc'},
 {a:'BaCl2',b:'Na2SO4',eq:[[1,'BaCl2'],[1,'Na2SO4']],pr:[[1,'BaSO4'],[2,'NaCl']],k:'double',ob:'সাদা অধঃক্ষেপ BaSO4',fx:'ppt',ppt:'#f1f5f9'},
 {a:'Pb(NO3)2',b:'KI',eq:[[1,'Pb(NO3)2'],[2,'KI']],pr:[[1,'PbI2'],[2,'KNO3']],k:'double',ob:'উজ্জ্বল হলুদ অধঃক্ষেপ PbI2',fx:'ppt',ppt:'#facc15'},
 {a:'CuSO4',b:'NaOH',eq:[[1,'CuSO4'],[2,'NaOH']],pr:[[1,'Cu(OH)2'],[1,'Na2SO4']],k:'double',ob:'হালকা নীল জেলির মতো অধঃক্ষেপ',fx:'ppt',ppt:'#60a5fa'},
 {a:'HCl',b:'NaOH',eq:[[1,'HCl'],[1,'NaOH']],pr:[[1,'NaCl'],[1,'H2O']],k:'neut',ob:'দ্রবণ গরম হয়; ফেনলফথ্যালিনের গোলাপি রং চলে যায়',fx:'heat'},
 {a:'Na2CO3',b:'HCl',eq:[[1,'Na2CO3'],[2,'HCl']],pr:[[2,'NaCl'],[1,'H2O'],[1,'CO2']],k:'double',ob:'জোরে বুদবুদ (CO₂)',fx:'gas'},
 {a:'CH4',b:'O2',eq:[[1,'CH4'],[2,'O2']],pr:[[1,'CO2'],[2,'H2O']],k:'comb',ob:'নীল শিখা, তাপ ও আলো',fx:'flame'},
 {a:'Na',b:'H2O',eq:[[2,'Na'],[2,'H2O']],pr:[[2,'NaOH'],[1,'H2']],k:'single',ob:'সোডিয়াম পানির ওপর ছুটে বেড়ায়, হিস হিস শব্দ, শিখা হতে পারে',fx:'gas'}];
var KIND={synth:'সংযোজন (Synthesis)',decomp:'বিয়োজন (Decomposition)',single:'একক প্রতিস্থাপন (Single displacement)',double:'দ্বিপ্রতিস্থাপন (Double displacement)',neut:'প্রশমন (Neutralization)',comb:'দহন (Combustion)'};
var ACT=['K','Na','Ca','Mg','Al','Zn','Fe','Pb','H','Cu','Ag','Au'];
function eqStr(r){return r.eq.map(function(q){return (q[0]>1?q[0]:'')+pf(q[1]);}).join(' + ')+(r.b==='তাপ'?' —Δ→ ':r.b.indexOf('MnO')===0?' —MnO₂→ ':' → ')+r.pr.map(function(q){return (q[0]>1?q[0]:'')+pf(q[1]);}).join(' + ');}
AL.reg({id:'reaction-sim',subj:'chem',title:'রাসায়নিক বিক্রিয়া সিমুলেটর',en:'Chemical Reaction Simulator',
 obj:['বিক্রিয়ক বেছে বিক্রিয়ার ধরন চেনা','সমতাকৃত সমীকরণ লেখা ও ভরের সংরক্ষণ যাচাই','সক্রিয়তা সিরিজ দিয়ে কোন বিক্রিয়া ঘটে না তা ব্যাখ্যা করা'],
 equip:['বিকার ও টেস্টটিউব','বুনসেন বার্নার (ভার্চুয়াল)','ডিজিটাল নিক্তি','সক্রিয়তা সিরিজ চার্ট'],
 steps:['দুটি বিক্রিয়ক বেছে একটি বিক্রিয়া ঘটাও','একটি অধঃক্ষেপ তৈরির বিক্রিয়া খুঁজে বের করো','এমন একটি জোড়া খোঁজো যাতে বিক্রিয়া হয় না, আর কারণ দেখো','অন্তত তিন ধরনের বিক্রিয়া চালাও'],
 explain:'<p><b>ভরের সংরক্ষণ সূত্র</b> (ল্যাভয়সিয়ে): রাসায়নিক বিক্রিয়ায় পরমাণু তৈরি বা ধ্বংস হয় না, শুধু নতুনভাবে সাজে। তাই সমতাকৃত সমীকরণে দুই পাশে প্রতিটি মৌলের পরমাণু সমান, আর মোট ভরও সমান। <b>সক্রিয়তা সিরিজ</b> (K &gt; Na &gt; Ca &gt; Mg &gt; Al &gt; Zn &gt; Fe &gt; Pb &gt; H &gt; Cu &gt; Ag &gt; Au): ওপরের ধাতু নিচের ধাতুকে তার লবণের দ্রবণ থেকে সরাতে পারে, আর H-এর ওপরের ধাতু লঘু এসিড থেকে H₂ মুক্ত করে। দ্বিপ্রতিস্থাপনে অদ্রবণীয় অধঃক্ষেপ, গ্যাস বা পানি তৈরি হলে বিক্রিয়া সম্পূর্ণ হয়।</p><p>⚠️ সোডিয়াম, বেরিয়াম লবণ, লেড নাইট্রেট ও সিলভার নাইট্রেট বিপজ্জনক; এই পরীক্ষাগুলো শুধু ভার্চুয়াল।</p>',
 quiz:[['Zn + 2HCl → ZnCl₂ + H₂ কোন ধরনের বিক্রিয়া?','একক প্রতিস্থাপন',['দ্বিপ্রতিস্থাপন','বিয়োজন','সংযোজন'],''],['Cu + HCl বিক্রিয়া করে না কেন?','সক্রিয়তা সিরিজে Cu, H-এর নিচে',['Cu খুব ভারী','HCl দুর্বল এসিড','Cu একটি অধাতু'],''],['বিক্রিয়ায় মোট ভর কী হয়?','অপরিবর্তিত থাকে',['বাড়ে','কমে','দ্বিগুণ হয়'],'ভরের সংরক্ষণ সূত্র।']],
 mount:function(ws,api){var AS=[],BS=[];RX.forEach(function(r){if(AS.indexOf(r.a)<0)AS.push(r.a);if(BS.indexOf(r.b)<0)BS.push(r.b);});['Cu','Ag','Au'].forEach(function(m){if(AS.indexOf(m)<0)AS.push(m);});['ZnSO4','FeSO4','H2SO4'].forEach(function(m){if(BS.indexOf(m)<0)BS.push(m);});
  ctl(ws,'<label>বিক্রিয়ক ১:<br><select id="rx_a">'+AS.map(function(s){return '<option value="'+s+'">'+pf(s)+'</option>';}).join('')+'</select></label><label>বিক্রিয়ক ২ / শর্ত:<br><select id="rx_b">'+BS.map(function(s){return '<option value="'+s+'">'+pf(s)+'</option>';}).join('')+'</select></label><button type="button" class="adv-btn pri" id="rx_go">⚗️ মেশাও</button>');
  var cv=api.cv(720,300,'বিক্রিয়ার বিকার'),x=cv.getContext('2d'),cur=null,t0=0,kinds={},none=null;$('rx_a').value='Zn';$('rx_b').value='HCl';
  function find(a,b){return RX.filter(function(r){return (r.a===a&&r.b===b)||(r.a===b&&r.b===a);})[0];}
  function why(a,b){var metal=['K','Na','Ca','Mg','Al','Zn','Fe','Pb','Cu','Ag','Au'],m=metal.indexOf(a)>=0?a:metal.indexOf(b)>=0?b:null,o=m===a?b:a;if(!m)return 'এই দুটি পদার্থের মধ্যে সাধারণ অবস্থায় উল্লেখযোগ্য বিক্রিয়া হয় না (বা এই ল্যাবের তালিকায় নেই)।';
   var acid=/^H(Cl|2SO4)$/.test(o),salt=(o.match(/^(Cu|Zn|Fe|Ag|Na|Ba|Pb)/)||[])[1];if(acid&&ACT.indexOf(m)>ACT.indexOf('H'))return m+' সক্রিয়তা সিরিজে H-এর নিচে, তাই লঘু এসিড থেকে H₂ সরাতে পারে না।';
   if(salt&&ACT.indexOf(m)>=ACT.indexOf(salt))return m+' সক্রিয়তা সিরিজে '+salt+'-এর '+(m===salt?'সমান':'নিচে')+', তাই '+salt+'-কে তার লবণ থেকে সরাতে পারে না।';return 'এই জোড়ার বিক্রিয়া এই ল্যাবের তালিকায় নেই।';}
  $('rx_go').onclick=function(){var a=$('rx_a').value,b=$('rx_b').value,r=find(a,b);t0=performance.now();cur=r||null;none=r?null:why(a,b);
   if(!r){api.result('❌ <b>কোনো বিক্রিয়া নেই।</b> '+none);if(/সক্রিয়তা/.test(none))api.done(2,'✅ সক্রিয়তা সিরিজ ব্যাখ্যা করে কেন বিক্রিয়া হয় না।');api.note(pf(a)+' + '+pf(b)+': বিক্রিয়া নেই। '+none);return;}
   var L=0,R=0,ca={},cb={};r.eq.forEach(function(q){L+=q[0]*mm(q[1]);var c=parseF(q[1]).c;for(var e in c)ca[e]=(ca[e]||0)+c[e]*q[0];});r.pr.forEach(function(q){R+=q[0]*mm(q[1]);var c=parseF(q[1]).c;for(var e in c)cb[e]=(cb[e]||0)+c[e]*q[0];});
   api.result('<span class="big2 fm">'+eqStr(r)+'</span><br>ধরন: <b>'+KIND[r.k]+'</b><br>পর্যবেক্ষণ: '+r.ob+'<table class="adv-table" style="margin-top:8px"><tr><th>মৌল</th>'+Object.keys(ca).map(function(e){return '<th>'+e+'</th>';}).join('')+'<th>মোট ভর (g)</th></tr><tr><td>বিক্রিয়ক</td>'+Object.keys(ca).map(function(e){return '<td>'+bn(ca[e])+'</td>';}).join('')+'<td>'+fx(L,2)+'</td></tr><tr><td>উৎপাদ</td>'+Object.keys(ca).map(function(e){return '<td>'+bn(cb[e]||0)+'</td>';}).join('')+'<td>'+fx(R,2)+'</td></tr></table>✅ দুই পাশে পরমাণু ও ভর সমান: ভরের সংরক্ষণ।');
   api.done(0);kinds[r.k]=1;if(r.fx==='ppt')api.done(1,'✅ অধঃক্ষেপ: অদ্রবণীয় লবণ তৈরি হয়ে তলায় জমে।');if(Object.keys(kinds).length>=3)api.done(3,'✅ তিন ধরনের বিক্রিয়া পর্যবেক্ষণ করা হলো।');api.note(eqStr(r)+' ('+KIND[r.k]+'): '+r.ob);};
  AL.loop(cv,function(t){bg(x,cv);var k=cur?Math.min(1,(performance.now()-t0)/2500):0;
   x.strokeStyle='rgba(220,235,255,.85)';x.lineWidth=2;x.beginPath();x.moveTo(280,70);x.lineTo(290,250);x.quadraticCurveTo(360,262,430,250);x.lineTo(440,70);x.stroke();
   var liq=cur&&cur.c0?(k<1?cur.c0:cur.c1):'rgba(125,211,252,.25)';if(cur&&cur.c0&&k<1){liq=cur.c0;}x.save();x.beginPath();x.moveTo(283,130);x.lineTo(290,250);x.quadraticCurveTo(360,262,430,250);x.lineTo(437,130);x.closePath();x.clip();
   x.fillStyle=cur&&cur.c0?cur.c0:'rgba(125,211,252,.25)';x.fillRect(270,130,180,140);if(cur&&cur.c1){x.globalAlpha=k;x.fillStyle=cur.c1;x.fillRect(270,130,180,140);x.globalAlpha=1;}
   if(cur&&cur.fx==='ppt'&&k>0.2){x.fillStyle=cur.ppt;for(var i=0;i<60*k;i++){x.globalAlpha=0.8;x.beginPath();x.arc(295+(i*37)%130,140+((i*53)%100)*k+20*k,3,0,7);x.fill();}x.globalAlpha=1;x.fillRect(285,248-14*k,150,14*k);}
   if(cur&&cur.fx==='color'&&k>0.3){x.fillStyle=cur.ppt;x.fillRect(352,140,16,105);}
   if(cur&&(cur.fx==='gas')&&k>0){x.fillStyle='rgba(230,240,255,.8)';for(var i=0;i<26;i++){var ph=(t*0.8+i*0.13)%1;x.beginPath();x.arc(300+(i*29)%120,248-ph*118,2+(i%3),0,7);x.fill();}}
   if(cur&&cur.fx==='heat'){x.fillStyle='rgba(248,113,113,'+(0.25*k).toFixed(2)+')';x.fillRect(270,130,180,140);}
   x.restore();
   if(cur&&(cur.fx==='flame'||cur.fx==='flash'||cur.fx==='glow')){var a=cur.fx==='flash'?Math.max(0,1-k)*0.9:0.7;x.fillStyle=cur.fx==='flash'?'rgba(255,255,255,'+a+')':cur.fx==='glow'?'rgba(248,113,113,.6)':'rgba(96,165,250,.7)';x.beginPath();x.moveTo(330,130);x.quadraticCurveTo(360,40-Math.sin(t*14)*10,390,130);x.fill();}
   if(cur&&(cur.b==='তাপ'||cur.fx==='glow')){x.fillStyle='#ff7a1a';x.globalAlpha=.7;x.beginPath();x.moveTo(340,290);x.quadraticCurveTo(360,262-Math.sin(t*18)*5,380,290);x.fill();x.globalAlpha=1;}
   T(x,cur?eqStr(cur):none?'বিক্রিয়া নেই':'বিক্রিয়ক বেছে "মেশাও" চাপো',360,32,cur?AMB:none?'#fca5a5':DIM,16,'center','700');
   var col=['K','Na','Ca','Mg','Al','Zn','Fe','Pb','H','Cu','Ag','Au'];T(x,'সক্রিয়তা সিরিজ',600,70,DIM,12,'center');col.forEach(function(s,i){T(x,s,600,92+i*17,s==='H'?AMB:INK,13,'center','700');});T(x,'↓ কম সক্রিয়',600,296,DIM,10,'center');});}
});

/* ================= ৬. এসিড-ক্ষার অনুসন্ধান ================= */
AL.reg({id:'acid-base',subj:'chem',title:'এসিড ও ক্ষার অনুসন্ধান',en:'Acid and Base Explorer',
 obj:['নির্দেশক দিয়ে এসিড, ক্ষার ও নিরপেক্ষ পদার্থ চেনা','ঘরের পরিচিত জিনিসের pH জানা','হলুদের মতো প্রাকৃতিক নির্দেশক ব্যবহার করা'],
 equip:['টেস্টটিউব র‍্যাক','নীল ও লাল লিটমাস কাগজ','ফেনলফথ্যালিন, মিথাইল অরেঞ্জ, সর্বজনীন নির্দেশক','হলুদ (কারকিউমিন) কাগজ'],
 steps:['একটি অম্লীয় পদার্থে নীল লিটমাস পরীক্ষা করো','একটি ক্ষারীয় পদার্থে ফেনলফথ্যালিন দাও','হলুদ কাগজ দিয়ে একটি ক্ষার শনাক্ত করো','সর্বজনীন নির্দেশকের রং দেখে pH অনুমান করো, তারপর মিলিয়ে দেখো'],
 explain:'<p>এসিড পানিতে H⁺ (H₃O⁺) দেয়, ক্ষার OH⁻ দেয়। pH = −log[H⁺]: ৭-এর কম অম্লীয়, ৭ নিরপেক্ষ, ৭-এর বেশি ক্ষারীয়। নির্দেশক নিজে দুর্বল এসিড বা ক্ষার, যার দুটি রূপের রং আলাদা: লিটমাস এসিডে লাল, ক্ষারে নীল; ফেনলফথ্যালিন pH ৮.২-এর ওপরে গোলাপি; মিথাইল অরেঞ্জ ৩.১-এর নিচে লাল, ৪.৪-এর ওপরে হলুদ; হলুদের কারকিউমিন ক্ষারে লালচে-বাদামি হয় (তাই সাবানে হলুদের দাগ লাল হয়ে যায়)। সর্বজনীন নির্দেশক কয়েকটি নির্দেশকের মিশ্রণ, প্রতিটি pH-এ আলাদা রং দেয়।</p>',
 quiz:[['ফেনলফথ্যালিন কোন মাধ্যমে গোলাপি হয়?','ক্ষারীয়',['অম্লীয়','নিরপেক্ষ','সবগুলোতে'],''],['লেবুর রসের pH আনুমানিক কত?','২',['৭','১০','১৩'],''],['সাবানে হলুদের দাগ লাল হয় কেন?','সাবান ক্ষারীয়',['সাবান অম্লীয়','সাবানে রং আছে','পানি গরম'],'']],
 mount:function(ws,api){var S=[['পাকস্থলীর রস',1.5],['লেবুর রস',2.2],['ভিনেগার',2.9],['কোমল পানীয়',3.0],['টমেটোর রস',4.3],['কালো কফি',5.0],['বৃষ্টির পানি',5.6],['দুধ',6.6],['বিশুদ্ধ পানি',7.0],['রক্ত',7.4],['সমুদ্রের পানি',8.1],['খাবার সোডার দ্রবণ',8.3],['টুথপেস্ট',9.0],['সাবান পানি',10.0],['মিল্ক অব ম্যাগনেশিয়া',10.5],['অ্যামোনিয়া দ্রবণ',11.5],['চুনের পানি',12.4],['০.১ M NaOH',13.0]],tests=['নীল লিটমাস','লাল লিটমাস','ফেনলফথ্যালিন','মিথাইল অরেঞ্জ','সর্বজনীন নির্দেশক','হলুদ কাগজ'],si=1,ti=-1,t0=0,guess=7,revealed=false;
  ctl(ws,'<label>পদার্থ:<br><select id="ab_s">'+S.map(function(s,i){return '<option value="'+i+'"'+(i===1?' selected':'')+'>'+s[0]+'</option>';}).join('')+'</select></label><span class="adv-chips" id="ab_t"></span>');
  var gc=ctl(ws,'<label>তোমার pH অনুমান: <b id="ab_gv">৭</b><br><input type="range" id="ab_g" min="0" max="14" step="0.5" value="7"></label><button type="button" class="adv-btn" id="ab_rv">🔍 আসল pH দেখাও</button>');
  $('ab_t').innerHTML=tests.map(function(t,i){return '<button type="button" class="adv-btn" data-i="'+i+'">'+t+'</button>';}).join('');
  var cv=api.cv(720,300,'নির্দেশক পরীক্ষা'),x=cv.getContext('2d');
  function uni(p){var c=[[0,'#b91c1c'],[2,'#ef4444'],[4,'#f97316'],[6,'#facc15'],[7,'#22c55e'],[8,'#14b8a6'],[10,'#3b82f6'],[12,'#6d28d9'],[14,'#4c1d95']];for(var i=1;i<c.length;i++)if(p<=c[i][0])return c[i][1];return c[c.length-1][1];}
  function col(t,p){return t===0?(p<5?'#ef4444':'#3b82f6'):t===1?(p>8.3?'#3b82f6':'#ef4444'):t===2?(p>=8.2?'rgba(236,72,153,'+Math.min(0.85,0.2+(p-8.2)/2).toFixed(2)+')':'rgba(220,230,240,.25)'):t===3?(p<3.1?'#dc2626':p<4.4?'#f97316':'#facc15'):t===4?uni(p):(p>=8.5?'#9a3412':'#facc15');}
  $('ab_t').onclick=function(e){var b=e.target.closest('button');if(!b)return;ti=+b.dataset.i;t0=performance.now();revealed=false;var p=S[si][1];[].forEach.call($('ab_t').children,function(c){c.classList.toggle('on',c===b);});
   var obs={0:p<5?'নীল লিটমাস লাল হলো → অম্লীয়':'নীল লিটমাস নীলই রইল',1:p>8.3?'লাল লিটমাস নীল হলো → ক্ষারীয়':'লাল লিটমাস লালই রইল',2:p>=8.2?'গোলাপি রং → ক্ষারীয় (pH > ৮.২)':'বর্ণহীন রইল (pH < ৮.২)',3:p<3.1?'লাল → তীব্র অম্লীয়':p<4.4?'কমলা → অম্লীয়':'হলুদ (pH > ৪.৪)',4:'সর্বজনীন নির্দেশকের রং দেখো, তারপর pH অনুমান করো',5:p>=8.5?'হলুদ কাগজ লালচে-বাদামি → ক্ষার!':'হলুদই রইল'}[ti];
   api.result('<b>'+S[si][0]+'</b> + '+tests[ti]+': '+obs);api.note(S[si][0]+' + '+tests[ti]+': '+obs);
   if(ti===0&&p<5)api.done(0);if(ti===2&&p>=8.2)api.done(1);if(ti===5&&p>=8.5)api.done(2);};
  $('ab_s').onchange=function(){si=+this.value;ti=-1;revealed=false;};$('ab_g').oninput=function(){guess=+this.value;$('ab_gv').textContent=fx(guess,1);};
  $('ab_rv').onclick=function(){if(ti!==4){api.say('আগে সর্বজনীন নির্দেশক দিয়ে পরীক্ষা করো।','warn');return;}revealed=true;var p=S[si][1],d=Math.abs(p-guess);api.result('আসল pH: <b>'+fx(p,1)+'</b> · তোমার অনুমান '+fx(guess,1)+' · '+(d<=1?'✅ দারুণ মিলেছে!':'পার্থক্য '+fx(d,1)+'; রঙের স্কেলটা আবার দেখো।'));if(d<=1)api.done(3);};
  AL.loop(cv,function(t){bg(x,cv);var p=S[si][1],k=ti<0?0:Math.min(1,(performance.now()-t0)/1200);
   var base='rgba(220,230,240,.25)',c=ti<0?base:col(ti,p);x.strokeStyle='rgba(220,235,255,.85)';x.lineWidth=2;x.save();x.beginPath();x.moveTo(170,40);x.lineTo(170,200);x.arc(200,200,30,Math.PI,0,true);x.lineTo(230,40);x.closePath();x.clip();x.fillStyle=base;x.fillRect(160,90,80,150);
   if(ti>=2&&ti<=4){x.globalAlpha=k;x.fillStyle=c;x.fillRect(160,90,80,150);x.globalAlpha=1;}x.restore();x.beginPath();x.moveTo(170,40);x.lineTo(170,200);x.arc(200,200,30,Math.PI,0,true);x.lineTo(230,40);x.stroke();
   if(ti===0||ti===1||ti===5){var pc=ti===0?'#3b82f6':ti===1?'#ef4444':'#facc15';x.fillStyle=pc;x.fillRect(280,60,40,150);x.globalAlpha=k;x.fillStyle=c;x.fillRect(280,140,40,70);x.globalAlpha=1;T(x,'কাগজ',300,226,DIM,12,'center');}
   T(x,S[si][0],200,24,AMB,16,'center','700');for(var i=0;i<=14;i++){x.fillStyle=uni(i);x.fillRect(380+i*21,120,21,30);T(x,bn(i),390+i*21,168,DIM,11,'center');}T(x,'সর্বজনীন নির্দেশকের রঙের স্কেল (pH)',527,108,DIM,12,'center');
   T(x,'অম্লীয় ←',380,190,'#fca5a5',12);T(x,'→ ক্ষারীয়',694,190,'#93c5fd',12,'right');if(revealed||ti===2||ti===3){}if(revealed){var X=380+p*21;x.fillStyle='#fff';x.beginPath();x.moveTo(X,116);x.lineTo(X-7,104);x.lineTo(X+7,104);x.fill();T(x,'pH '+fx(p,1),X,98,'#fff',13,'center','700');}
   var gX=380+guess*21;x.strokeStyle=AMB;x.lineWidth=2;x.beginPath();x.moveTo(gX,152);x.lineTo(gX,200);x.stroke();T(x,'তোমার অনুমান',gX,214,AMB,11,'center');});}
});

/* ================= ৭. pH সিমুলেটর ================= */
AL.reg({id:'ph-sim',subj:'chem',title:'pH সিমুলেটর',en:'pH Simulator',
 obj:['ঘনমাত্রা থেকে pH, pOH, [H⁺], [OH⁻] হিসাব করা','তীব্র ও দুর্বল এসিড/ক্ষারের পার্থক্য দেখা','লঘুকরণে pH কীভাবে বদলায় তা বোঝা'],
 equip:['ভার্চুয়াল pH মিটার','আয়ন-কণা দর্শক','লঘুকরণের জন্য আয়তনমিতিক ফ্লাস্ক'],
 steps:['HCl দ্রবণ ১০ গুণ লঘু করে pH কত বাড়ে দেখো','একই ঘনমাত্রায় তীব্র ও দুর্বল এসিডের pH তুলনা করো','খুব লঘু এসিড (১০⁻⁸ M) দেখো: pH কি ৮ হয়?','একটি ক্ষারের pH ও pOH দেখো'],
 explain:'<p>pH = −log[H⁺], pOH = −log[OH⁻], আর ২৫°C-এ pH + pOH = ১৪ (Kw = ১০⁻¹⁴)। তীব্র এসিড (HCl) পুরো আয়নিত হয়, তাই [H⁺] ≈ C; ১০ গুণ লঘু করলে pH ঠিক ১ বাড়ে। দুর্বল এসিড (CH₃COOH, Ka = ১.৮×১০⁻⁵) অল্পই আয়নিত হয়: [H⁺] ≈ √(Ka·C)। খুব লঘু এসিডেও পানির নিজের আয়নন (১০⁻⁷ M H⁺) থাকে, তাই ১০⁻⁸ M HCl-এর pH ৮ নয়, প্রায় ৬.৯৮: এসিড যোগ করে দ্রবণ ক্ষারীয় হতে পারে না। এখানে হিসাব সঠিক সমীকরণে (পানির আয়ননসহ) করা হয়েছে।</p>',
 quiz:[['০.০১ M HCl-এর pH কত?','২',['১','১২','০.০১'],''],['pH ৩ থেকে pH ৫ হলে [H⁺] কত গুণ কমে?','১০০ গুণ',['২ গুণ','১০ গুণ','১০০০ গুণ'],'প্রতি এককে ১০ গুণ।'],['একই ঘনমাত্রায় কোনটির pH বেশি?','CH₃COOH',['HCl','HNO₃','H₂SO₄'],'দুর্বল এসিড কম আয়নিত।']],
 mount:function(ws,api){var TY=[['HCl (তীব্র এসিড)','sa',0],['CH₃COOH (দুর্বল এসিড)','wa',1.8e-5],['NaOH (তীব্র ক্ষার)','sb',0],['NH₃ (দুর্বল ক্ষার)','wb',1.8e-5]],ti=0,lg=-2,prev=null,seen={};
  ctl(ws,'<label>দ্রব:<br><select id="ph_t">'+TY.map(function(t,i){return '<option value="'+i+'">'+t[0]+'</option>';}).join('')+'</select></label><label>ঘনমাত্রা: <b id="ph_cv"></b><br><input type="range" id="ph_c" min="-9" max="0" step="0.1" value="-2"></label><button type="button" class="adv-btn" id="ph_d">💧 ১০ গুণ লঘু করো</button>');
  var cv=api.cv(720,300,'pH মিটার ও আয়ন'),x=cv.getContext('2d'),Kw=1e-14;
  function solve(){var t=TY[ti],C=Math.pow(10,lg),h;if(t[1]==='sa')h=(C+Math.sqrt(C*C+4*Kw))/2;else if(t[1]==='sb'){var oh=(C+Math.sqrt(C*C+4*Kw))/2;h=Kw/oh;}
   else if(t[1]==='wa'){var lo=-14,hi=0;for(var i=0;i<80;i++){var m=(lo+hi)/2,H=Math.pow(10,m),f=H-Kw/H-C*t[2]/(t[2]+H);if(f>0)hi=m;else lo=m;}h=Math.pow(10,(lo+hi)/2);}
   else{var Ka=Kw/t[2],lo2=-14,hi2=0;for(var j=0;j<80;j++){var m2=(lo2+hi2)/2,H2=Math.pow(10,m2),f2=H2+C*H2/(H2+Ka)-Kw/H2;if(f2>0)hi2=m2;else lo2=m2;}h=Math.pow(10,(lo2+hi2)/2);}
   return {C:C,h:h,oh:Kw/h,pH:-Math.log10(h),t:t};}
  function sci(v){var e=Math.floor(Math.log10(v)),m=v/Math.pow(10,e);if(+m.toFixed(2)>=10){m/=10;e++;}return fx(m,2)+'×১০'+sp(e<0?'-'+(-e):e);}
  function upd(){var r=solve();$('ph_cv').textContent=sci(r.C)+' M';var ion=r.t[1]==='wa'?(r.h-Kw/r.h)/r.C*100:r.t[1]==='wb'?(r.oh-r.h)/r.C*100:100;
   api.result('<div class="adv-kv"><div><span>pH</span><b>'+fx(r.pH,2)+'</b></div><div><span>pOH</span><b>'+fx(14-r.pH,2)+'</b></div><div><span>[H⁺]</span><b>'+sci(r.h)+' M</b></div><div><span>[OH⁻]</span><b>'+sci(r.oh)+' M</b></div><div><span>আয়নন মাত্রা</span><b>'+fx(Math.min(100,ion),ion<1?2:1)+'%</b></div></div>');
   seen[ti+'_'+Math.round(lg*10)]=r.pH;if(r.t[1]==='sa'&&prev&&prev.ti===0&&Math.abs(prev.lg-1-lg)<0.05&&lg<=-1)api.done(0,'✅ ১০ গুণ লঘু করায় pH '+fx(prev.pH,2)+' থেকে '+fx(r.pH,2)+' হলো: প্রায় ১ একক বৃদ্ধি।');
   if(seen['0_'+Math.round(lg*10)]!=null&&seen['1_'+Math.round(lg*10)]!=null)api.done(1,'✅ একই ঘনমাত্রায় HCl-এর pH '+fx(seen['0_'+Math.round(lg*10)],2)+', CH₃COOH-এর '+fx(seen['1_'+Math.round(lg*10)],2)+'।');
   if(r.t[1]==='sa'&&lg<=-7.95&&lg>=-8.05)api.done(2,'✅ ১০⁻⁸ M HCl-এর pH '+fx(r.pH,2)+': ৭-এর সামান্য নিচে, কারণ পানির নিজের H⁺ বাদ যায় না।');if(r.t[1]==='sb'||r.t[1]==='wb')api.done(3);prev={ti:ti,lg:lg,pH:r.pH};}
  $('ph_t').onchange=function(){ti=+this.value;prev=null;upd();};$('ph_c').oninput=function(){prev={ti:ti,lg:lg,pH:solve().pH};lg=+this.value;upd();};$('ph_d').onclick=function(){prev={ti:ti,lg:lg,pH:solve().pH};lg=Math.max(-9,+(lg-1).toFixed(1));$('ph_c').value=lg;upd();};
  AL.loop(cv,function(t){var r=solve();bg(x,cv);x.strokeStyle='rgba(220,235,255,.85)';x.lineWidth=2;x.strokeRect(40,60,240,200);x.fillStyle='rgba(125,211,252,.12)';x.fillRect(41,100,238,159);
   var lh=Math.log10(r.h/1e-7),nH=Math.max(1,Math.round(12+lh*6)),nO=Math.max(1,Math.round(12-lh*6));nH=Math.min(60,nH);nO=Math.min(60,nO);
   for(var i=0;i<nH;i++){x.fillStyle='#f87171';x.beginPath();x.arc(52+((i*47+t*20*(i%3+1))%216),110+((i*31+t*15*(i%2+1))%140),4,0,7);x.fill();}for(var i=0;i<nO;i++){x.fillStyle='#60a5fa';x.beginPath();x.arc(52+((i*53+300-t*18*(i%3+1)+9000)%216),110+((i*37+200-t*13+9000)%140),4,0,7);x.fill();}
   T(x,'লাল = H₃O⁺ · নীল = OH⁻ (লগ স্কেলে প্রতীকী)',160,286,DIM,11,'center');
   x.fillStyle='#111827';x.fillRect(340,60,150,80);x.strokeStyle='#4b5563';x.strokeRect(340,60,150,80);T(x,'pH '+fx(r.pH,2),415,112,'#34d399',28,'center','700');x.strokeStyle='#9ca3af';x.beginPath();x.moveTo(415,140);x.lineTo(415,200);x.stroke();
   for(var i=0;i<14;i++){x.fillStyle=['#b91c1c','#dc2626','#ef4444','#f97316','#fb923c','#facc15','#a3e635','#22c55e','#14b8a6','#0ea5e9','#3b82f6','#6366f1','#7c3aed','#6d28d9'][i];x.fillRect(330+i*26,230,26,22);}
   var X=330+r.pH/14*364;x.fillStyle='#fff';x.beginPath();x.moveTo(X,228);x.lineTo(X-7,214);x.lineTo(X+7,214);x.fill();T(x,'০',330,268,DIM,11);T(x,'৭',512,268,DIM,11,'center');T(x,'১৪',694,268,DIM,11,'right');});
  upd();}
});

/* ================= ৮. দ্রাব্যতা ================= */
AL.reg({id:'solubility',subj:'chem',title:'দ্রাব্যতা অনুসন্ধান',en:'Solubility Explorer',
 obj:['অসম্পৃক্ত, সম্পৃক্ত ও অতিসম্পৃক্ত দ্রবণ চেনা','তাপমাত্রার সাথে দ্রাব্যতার পরিবর্তন লেখচিত্র থেকে পড়া','ঠান্ডা করে কেলাস তৈরি (কেলাসন) বোঝা'],
 equip:['১০০ g পানিসহ বিকার','তাপ নিয়ন্ত্রিত হট প্লেট','ডিজিটাল নিক্তি','দ্রাব্যতা লেখচিত্র'],
 steps:['২০°C-এ একটি সম্পৃক্ত দ্রবণ বানাও (তলায় সামান্য না-গলা লবণ থাকবে)','তাপমাত্রা বাড়িয়ে না-গলা অংশ দ্রবীভূত করো','গরম সম্পৃক্ত দ্রবণ ঠান্ডা করে কেলাস জমতে দেখো','এমন একটি পদার্থ পরীক্ষা করো যার দ্রাব্যতা তাপে কমে'],
 explain:'<p><b>দ্রাব্যতা</b>: নির্দিষ্ট তাপমাত্রায় ১০০ g দ্রাবকে সর্বোচ্চ যত গ্রাম দ্রব দ্রবীভূত হয়। এর চেয়ে কম থাকলে অসম্পৃক্ত, সমান হলে সম্পৃক্ত (তলায় না-গলা কঠিন থাকতে পারে)। বেশিরভাগ কঠিনের দ্রাব্যতা তাপে বাড়ে, KNO₃-এর অনেক বেশি বাড়ে কিন্তু NaCl-এর প্রায় বাড়ে না। তাই গরম সম্পৃক্ত KNO₃ দ্রবণ ঠান্ডা করলে বাড়তি অংশ কেলাস হয়ে বেরিয়ে আসে (কেলাসন দিয়ে বিশোধন)। Ca(OH)₂-এর দ্রাব্যতা তাপে কমে। লেখচিত্রের মানগুলো প্রকাশিত দ্রাব্যতা সারণির কাছাকাছি গোল করা।</p>',
 quiz:[['কোনটির দ্রাব্যতা তাপে সবচেয়ে বেশি বাড়ে?','KNO₃',['NaCl','Ca(OH)₂','সবগুলো সমান'],''],['সম্পৃক্ত দ্রবণে আরও দ্রব দিলে কী হয়?','না-গলে তলায় পড়ে থাকে',['সব গলে যায়','দ্রবণ জমে যায়','পানি বাষ্প হয়'],''],['গরম সম্পৃক্ত KNO₃ দ্রবণ ঠান্ডা করলে?','কেলাস বেরিয়ে আসে',['কিছুই হয় না','গ্যাস বের হয়','রং বদলায়'],'']],
 mount:function(ws,api){var D={'KNO₃':[13.3,31.6,63.9,110,169,246],'NaCl':[35.7,36.0,36.6,37.3,38.4,39.8],'KCl':[27.6,34.0,40.0,45.5,51.1,56.7],'NH₄Cl':[29.4,37.2,45.8,55.3,65.6,77.3],'CuSO₄':[14.3,20.7,28.5,40.0,55.0,75.4],'Ca(OH)₂':[0.189,0.173,0.141,0.121,0.094,0.076]},keys=Object.keys(D),k='KNO₃',Tc=20,g=40,hiT=-1,hadSat20=false;
  ctl(ws,'<label>লবণ:<br><select id="so_k">'+keys.map(function(s){return '<option>'+s+'</option>';}).join('')+'</select></label><label>তাপমাত্রা: <b id="so_tv"></b>°C<br><input type="range" id="so_t" min="0" max="100" value="20"></label><label>যোগ করা লবণ: <b id="so_gv"></b> g<br><input type="range" id="so_g" min="0" max="250" step="0.5" value="40"></label>');
  var cv=api.cv(720,320,'দ্রাব্যতা'),x=cv.getContext('2d'),crystal=0;
  function sol(key,t){var a=D[key],i=Math.min(4,Math.floor(t/20)),f=(t-i*20)/20;return a[i]+(a[i+1]-a[i])*f;}
  function upd(){$('so_tv').textContent=bn(Tc);$('so_gv').textContent=fx(g,1);var s=sol(k,Tc),un=Math.max(0,g-s),state=g<s*0.98?'অসম্পৃক্ত':'সম্পৃক্ত'+(un>0.01?' (তলায় '+fx(un,1)+' g না-গলা)':'');
   api.result('<b>'+k+'</b>-এর দ্রাব্যতা '+bn(Tc)+'°C-এ ≈ <b>'+fx(s,s<1?3:1)+' g / ১০০ g পানি</b> · দ্রবণ: <b>'+state+'</b>');
   if(Tc>=18&&Tc<=22&&un>0&&un<20&&k!=='Ca(OH)₂'){hadSat20=true;api.done(0,'✅ সম্পৃক্ত দ্রবণ: আর দ্রবীভূত হবে না, তাই সামান্য লবণ তলায় পড়ে আছে।');}
   if(hadSat20&&Tc>30&&un===0)api.done(1,'✅ তাপমাত্রা বাড়ায় দ্রাব্যতা বেড়েছে, না-গলা অংশ গলে গেছে।');
   if(un===0&&g>sol(k,20)+5){hiT=Math.max(hiT,Tc);}if(hiT>0&&Tc<hiT-15&&un>2){api.done(2,'✅ ঠান্ডা হওয়ায় দ্রাব্যতা কমেছে, বাড়তি '+fx(un,1)+' g কেলাস হয়ে বেরিয়ে এসেছে।');api.note(k+': '+bn(hiT)+'°C থেকে '+bn(Tc)+'°C-এ ঠান্ডা করলে '+fx(un,1)+' g কেলাস।');}
   if(k==='Ca(OH)₂')api.done(3,'✅ Ca(OH)₂-এর দ্রাব্যতা তাপে কমে (তাপোৎপাদী দ্রবণ)।');}
  $('so_k').onchange=function(){k=this.value;hiT=-1;$('so_g').max=k==='Ca(OH)₂'?1:250;$('so_g').step=k==='Ca(OH)₂'?0.01:0.5;g=k==='Ca(OH)₂'?0.2:40;$('so_g').value=g;upd();};$('so_t').oninput=function(){Tc=+this.value;upd();};$('so_g').oninput=function(){g=+this.value;upd();};
  AL.loop(cv,function(t){bg(x,cv);var s=sol(k,Tc),un=Math.max(0,g-s);crystal+=(un-crystal)*0.05;
   x.strokeStyle='rgba(220,235,255,.85)';x.lineWidth=2;x.beginPath();x.moveTo(40,60);x.lineTo(46,260);x.lineTo(214,260);x.lineTo(220,60);x.stroke();var hue=k==='CuSO₄'?'rgba(59,130,246,'+(0.15+Math.min(0.6,(g-un)/80)).toFixed(2)+')':'rgba(125,211,252,.2)';x.fillStyle=hue;x.fillRect(44,110,174,148);
   var n=Math.min(120,Math.round(crystal/(k==='Ca(OH)₂'?0.01:1.5)));x.fillStyle=k==='CuSO₄'?'#60a5fa':'#f1f5f9';for(var i=0;i<n;i++){x.fillRect(50+(i*13)%160,252-Math.floor(i/12)*5,6,4);}
   x.fillStyle='#ef4444';x.fillRect(40,270,180,10);x.globalAlpha=Tc/100;x.fillStyle='#f97316';x.fillRect(40,268,180,4);x.globalAlpha=1;T(x,bn(Tc)+'°C',130,300,AMB,15,'center','700');
   var gx=280,gy=40,gw=410,gh=230,mx=k==='Ca(OH)₂'?0.2:250;x.strokeStyle='#3b4b63';x.lineWidth=1;for(var tt=0;tt<=100;tt+=20){var X=gx+tt/100*gw;x.beginPath();x.moveTo(X,gy);x.lineTo(X,gy+gh);x.stroke();T(x,bn(tt),X,gy+gh+14,DIM,10,'center');}
   for(var v=0;v<=mx;v+=mx/5){var Y=gy+gh-v/mx*gh;x.beginPath();x.moveTo(gx,Y);x.lineTo(gx+gw,Y);x.stroke();T(x,k==='Ca(OH)₂'?fx(v,2):bn(Math.round(v)),gx-4,Y+4,DIM,10,'right');}
   (k==='Ca(OH)₂'?['Ca(OH)₂']:keys.filter(function(q){return q!=='Ca(OH)₂';})).forEach(function(q){x.strokeStyle=q===k?AMB:'rgba(160,180,210,.3)';x.lineWidth=q===k?3:1.5;x.beginPath();for(var tt=0;tt<=100;tt+=2){var X=gx+tt/100*gw,Y=gy+gh-Math.min(mx,sol(q,tt))/mx*gh;tt?x.lineTo(X,Y):x.moveTo(X,Y);}x.stroke();if(q!==k)T(x,q,gx+gw+2,gy+gh-sol(q,100)/mx*gh+4,'rgba(160,180,210,.6)',9);});
   var PX=gx+Tc/100*gw,PY=gy+gh-Math.min(mx,g)/mx*gh;x.fillStyle=g<=s?'#34d399':'#f87171';x.beginPath();x.arc(PX,PY,6,0,7);x.fill();T(x,'দ্রাব্যতা (g/১০০ g পানি) বনাম তাপমাত্রা (°C)',gx+gw/2,24,DIM,12,'center');T(x,'বিন্দু রেখার নিচে = অসম্পৃক্ত, ওপরে = বাড়তি অংশ না-গলা',gx+gw/2,314,DIM,11,'center');});
  upd();}
});

/* ================= ৯. মিশ্রণ পৃথকীকরণ ================= */
AL.reg({id:'separation',subj:'chem',title:'মিশ্রণ পৃথকীকরণ',en:'Separation of Mixtures',
 obj:['উপাদানের ধর্ম দেখে উপযুক্ত পৃথকীকরণ পদ্ধতি বাছাই করা','একাধিক ধাপের পৃথকীকরণ সঠিক ক্রমে করা'],
 equip:['ফিল্টার কাগজ ও ফানেল','বাষ্পীভবন পাত্র','চুম্বক','পৃথকীকরণ ফানেল','ক্রোমাটোগ্রাফি কাগজ','আংশিক পাতন যন্ত্র','ঊর্ধ্বপাতন ব্যবস্থা'],
 steps:['বালি-লবণের মিশ্রণ থেকে বিশুদ্ধ লবণ আলাদা করো (তিন ধাপ)','লোহা-সালফার মিশ্রণ আলাদা করো','তেল-পানি আলাদা করো','আরও দুটি মিশ্রণ সঠিক পদ্ধতিতে আলাদা করো'],
 explain:'<p>মিশ্রণের উপাদান রাসায়নিকভাবে যুক্ত নয়, তাই ভৌত ধর্মের পার্থক্য দিয়ে আলাদা করা যায়: দ্রাব্যতা (দ্রবীভূত করে ছাঁকা), চৌম্বক ধর্ম (চুম্বক), ঘনত্ব ও অমিশ্রণীয়তা (পৃথকীকরণ ফানেল), স্ফুটনাঙ্ক (আংশিক পাতন: ইথানল ৭৮°C, পানি ১০০°C), ঊর্ধ্বপাতন (আয়োডিন, কর্পূর, নিশাদল গরমে সরাসরি বাষ্প হয়), আর শোষণ ও দ্রাব্যতার পার্থক্য (ক্রোমাটোগ্রাফি)।</p>',
 quiz:[['আয়োডিন ও লবণের মিশ্রণ আলাদা করার পদ্ধতি?','ঊর্ধ্বপাতন',['ছাঁকা','চুম্বক','পাতন'],''],['অ্যালকোহল ও পানি আলাদা হয় কোন ধর্মের পার্থক্যে?','স্ফুটনাঙ্ক',['রং','চৌম্বক ধর্ম','দ্রাব্যতা'],''],['কালির রঞ্জক আলাদা করার পদ্ধতি?','ক্রোমাটোগ্রাফি',['ঊর্ধ্বপাতন','চুম্বক','থিতানো'],'']],
 mount:function(ws,api){var TECH=['পানিতে দ্রবীভূত করো','ছাঁকো (পরিস্রাবণ)','বাষ্পীভবন','চুম্বক টানো','পৃথকীকরণ ফানেল','ক্রোমাটোগ্রাফি','আংশিক পাতন','ঊর্ধ্বপাতন','থিতাতে দাও'];
  var MX=[{n:'বালি + লবণ',seq:[0,1,2],why:['লবণ পানিতে গলে, বালি গলে না।','বালি ফিল্টার কাগজে আটকে থাকে, লবণ পানি নিচে যায়।','পানি বাষ্প হয়ে লবণ কেলাস পড়ে থাকে।']},{n:'লোহার গুঁড়া + সালফার',seq:[3],why:['লোহা চৌম্বক, সালফার নয়।']},{n:'তেল + পানি',seq:[4],why:['তেল হালকা ও পানিতে মেশে না, ওপরে স্তর হয়ে থাকে; নিচের পানি আগে বের করে নেওয়া হয়।']},{n:'কালির রঞ্জক',seq:[5],why:['প্রতিটি রঞ্জক কাগজ বেয়ে ভিন্ন গতিতে ওঠে।']},{n:'অ্যালকোহল + পানি',seq:[6],why:['ইথানল ৭৮°C-এ আগে বাষ্প হয়, ঘনীভূত হয়ে আলাদা পাত্রে জমে।']},{n:'আয়োডিন + লবণ',seq:[7],why:['আয়োডিন গরমে সরাসরি বেগুনি বাষ্প হয়, ঠান্ডা পৃষ্ঠে আবার কঠিন জমে।']},{n:'কাদা পানি',seq:[8,1],why:['ভারী কাদা ধীরে তলায় বসে।','বাকি সূক্ষ্ম কণা ফিল্টারে আটকায়, স্বচ্ছ পানি নিচে যায়।']}],mi=0,stage=0,anim=-1,lastT=-1,solved={};
  ctl(ws,'<label>মিশ্রণ:<br><select id="sp_m">'+MX.map(function(m,i){return '<option value="'+i+'">'+m.n+'</option>';}).join('')+'</select></label><button type="button" class="adv-btn" id="sp_r">↺ আবার শুরু</button>');
  var tc=ctl(ws,TECH.map(function(t,i){return '<button type="button" class="adv-btn" data-t="'+i+'">'+t+'</button>';}).join(''));
  var cv=api.cv(720,300,'পৃথকীকরণ'),x=cv.getContext('2d');
  $('sp_m').onchange=function(){mi=+this.value;stage=0;anim=-1;api.say('মিশ্রণ: '+MX[mi].n+'। উপযুক্ত পদ্ধতি বেছে নাও।','info');};$('sp_r').onclick=function(){stage=0;anim=-1;};
  tc.onclick=function(e){var b=e.target.closest('button');if(!b)return;var t=+b.dataset.t,m=MX[mi];if(stage>=m.seq.length){api.say('এই মিশ্রণ আগেই আলাদা হয়ে গেছে। অন্য মিশ্রণ বেছে নাও।','info');return;}
   if(t===m.seq[stage]){api.say('✅ '+TECH[t]+': '+m.why[stage],'ok');lastT=t;anim=performance.now();stage++;if(stage===m.seq.length){solved[mi]=1;api.result('<b>'+m.n+'</b> আলাদা হয়েছে: '+m.seq.map(function(q){return TECH[q];}).join(' → '));api.note(m.n+': '+m.seq.map(function(q){return TECH[q];}).join(' → '));
     if(mi===0)api.done(0);if(mi===1)api.done(1);if(mi===2)api.done(2);var other=[3,4,5,6].filter(function(q){return solved[q];}).length;if(other>=2)api.done(3);}}
   else api.say('❌ '+TECH[t]+' এই অবস্থায় কাজ করবে না। '+(m.seq.indexOf(t)>stage?'এটা পরের ধাপে লাগবে, আগে অন্য কিছু করো।':'উপাদানগুলোর কোন ধর্মে পার্থক্য আছে, ভাবো।'),'warn');};
  AL.loop(cv,function(t){bg(x,cv);var m=MX[mi],k=anim<0?1:Math.min(1,(performance.now()-anim)/1800),cur=stage>0?m.seq[stage-1]:-1;T(x,m.n+' · ধাপ '+bn(stage)+'/'+bn(m.seq.length),360,26,AMB,16,'center','700');
   if(cur<0){x.strokeStyle='rgba(220,235,255,.85)';x.lineWidth=2;x.beginPath();x.moveTo(300,90);x.lineTo(305,250);x.lineTo(415,250);x.lineTo(420,90);x.stroke();
    var mixC={0:['#d6b370','#f8fafc'],1:['#6b7280','#facc15'],2:['#facc15','#7dd3fc'],3:['#1e3a8a','#1e3a8a'],4:['#bae6fd','#bae6fd'],5:['#7c3aed','#f8fafc'],6:['#92400e','#7dd3fc']}[mi];
    if(mi===2){x.fillStyle='rgba(125,211,252,.4)';x.fillRect(306,170,108,78);x.fillStyle='rgba(250,204,21,.55)';x.fillRect(305,140,110,30);}else if(mi===4||mi===6){x.fillStyle=mi===6?'rgba(146,64,14,.55)':'rgba(186,230,253,.35)';x.fillRect(306,130,108,118);}
    else for(var i=0;i<90;i++){x.fillStyle=mixC[i%2];x.fillRect(312+(i*23)%96,236-Math.floor(i/10)*5,5,5);}T(x,'মিশ্রণ',360,280,DIM,12,'center');return;}
   if(cur===0){x.strokeStyle='rgba(220,235,255,.85)';x.beginPath();x.moveTo(300,90);x.lineTo(305,250);x.lineTo(415,250);x.lineTo(420,90);x.stroke();x.fillStyle='rgba(125,211,252,.3)';x.fillRect(306,110,108,138);for(var i=0;i<40;i++){x.fillStyle='#d6b370';x.fillRect(312+(i*23)%96,240-Math.floor(i/10)*4,5,4);}x.globalAlpha=1-k;for(var i=0;i<40;i++){x.fillStyle='#fff';x.fillRect(315+(i*29)%90,230-Math.floor(i/8)*5,4,4);}x.globalAlpha=1;T(x,'লবণ গলে যাচ্ছে, বালি গলে না',360,280,DIM,12,'center');}
   if(cur===1){x.strokeStyle='rgba(220,235,255,.85)';x.beginPath();x.moveTo(300,70);x.lineTo(420,70);x.lineTo(365,140);x.lineTo(365,170);x.moveTo(355,170);x.lineTo(355,140);x.lineTo(300,70);x.stroke();x.fillStyle=mi===6?'#92400e':'#d6b370';x.beginPath();x.moveTo(320,90);x.lineTo(400,90);x.lineTo(362,128);x.fill();x.fillStyle='rgba(125,211,252,.5)';for(var i=0;i<4;i++){x.beginPath();x.arc(360,180+((t*60+i*20)%60),3,0,7);x.fill();}
    x.strokeRect(310,240,100,50);x.fillStyle='rgba(125,211,252,.35)';x.fillRect(311,290-40*k,98,40*k);T(x,mi===6?'স্বচ্ছ পানি':'লবণপানি (পরিস্রুত)',360,300,DIM,11,'center');}
   if(cur===2){x.fillStyle='#ef4444';x.fillRect(310,240,100,8);x.fillStyle='rgba(125,211,252,'+(0.4*(1-k)).toFixed(2)+')';x.beginPath();x.ellipse(360,225,50,14,0,0,Math.PI);x.fill();x.fillStyle='#fff';for(var i=0;i<30*k;i++)x.fillRect(330+(i*7)%60,226+(i%3)*3,4,4);x.strokeStyle='rgba(220,235,255,.85)';x.beginPath();x.ellipse(360,222,52,16,0,0,Math.PI);x.stroke();
    x.fillStyle='rgba(230,240,255,.4)';for(var i=0;i<6*(1-k);i++){x.beginPath();x.arc(340+i*8,200-((t*40+i*12)%60),4,0,7);x.fill();}T(x,'লবণের কেলাস',360,280,DIM,12,'center');}
   if(cur===3){for(var i=0;i<40;i++){var fe=i%2===0,X=300+(i*23)%120,Y=200+(i*7)%40;if(fe){Y-=k*(Y-120);X+=k*(360-X)*0.6;}x.fillStyle=fe?'#6b7280':'#facc15';x.fillRect(X,Y,5,5);}x.fillStyle='#ef4444';x.fillRect(330,90,20,30);x.fillStyle='#3b82f6';x.fillRect(370,90,20,30);x.fillStyle='#9ca3af';x.fillRect(330,80,60,12);T(x,'চুম্বক লোহা টেনে নিচ্ছে',360,280,DIM,12,'center');}
   if(cur===4){x.strokeStyle='rgba(220,235,255,.85)';x.beginPath();x.moveTo(330,60);x.quadraticCurveTo(300,160,355,210);x.lineTo(355,250);x.moveTo(365,250);x.lineTo(365,210);x.quadraticCurveTo(420,160,390,60);x.stroke();var w=1-k;x.fillStyle='rgba(125,211,252,.45)';x.fillRect(318,190-50*w,84,50*w);x.fillStyle='rgba(250,204,21,.55)';x.fillRect(318,140-50*w+50*w*0,84,50);x.strokeRect(330,260,60,30);x.fillStyle='rgba(125,211,252,.45)';x.fillRect(331,290-28*k,58,28*k);T(x,'নিচের পানি আগে বের হলো',360,300,DIM,11,'center');}
   if(cur===5){x.fillStyle='#f8fafc';x.fillRect(320,50,80,220);x.fillStyle='rgba(125,211,252,.4)';x.fillRect(310,250,100,30);var top=240-150*k;[['#1e3a8a',1],['#db2777',0.75],['#facc15',0.45]].forEach(function(c,i){x.fillStyle=c[0];x.beginPath();x.ellipse(360,240-(240-top)*c[1],12,7,0,0,7);x.fill();});T(x,'রঞ্জকগুলো ভিন্ন উচ্চতায়',360,296,DIM,12,'center');}
   if(cur===6){x.fillStyle='rgba(146,64,14,.4)';x.beginPath();x.arc(260,200,40,0,7);x.fill();x.strokeStyle='rgba(220,235,255,.85)';x.beginPath();x.arc(260,200,40,0,7);x.stroke();x.fillStyle='#ef4444';x.fillRect(240,250,40,8);x.strokeStyle='#93c5fd';x.lineWidth=8;x.beginPath();x.moveTo(275,165);x.lineTo(470,210);x.stroke();x.lineWidth=2;T(x,'৭৮°C',260,150,AMB,14,'center','700');x.strokeRect(470,210,50,60);x.fillStyle='rgba(186,230,253,.5)';x.fillRect(471,270-50*k,48,50*k);T(x,'ইথানল জমছে',495,290,DIM,11,'center');}
   if(cur===7){x.fillStyle='#ef4444';x.fillRect(310,250,100,8);x.strokeStyle='rgba(220,235,255,.85)';x.beginPath();x.moveTo(300,240);x.lineTo(420,240);x.lineTo(360,150);x.closePath();x.stroke();x.fillStyle='#f8fafc';for(var i=0;i<20;i++)x.fillRect(325+(i*7)%70,232,4,4);x.fillStyle='rgba(124,58,237,'+(0.5*(1-k)).toFixed(2)+')';x.beginPath();x.arc(360,205,30,0,7);x.fill();x.fillStyle='#4c1d95';for(var i=0;i<15*k;i++)x.fillRect(350+(i*5)%20,158+(i%3)*3,3,3);T(x,'আয়োডিন বাষ্প হয়ে ওপরে কেলাস জমায়',360,280,DIM,12,'center');}
   if(cur===8){x.strokeStyle='rgba(220,235,255,.85)';x.beginPath();x.moveTo(300,90);x.lineTo(305,250);x.lineTo(415,250);x.lineTo(420,90);x.stroke();x.fillStyle='rgba(146,64,14,'+(0.5*(1-k)+0.1).toFixed(2)+')';x.fillRect(306,110,108,138);x.fillStyle='#78350f';x.fillRect(306,248-20*k,108,20*k);T(x,'কাদা তলায় বসছে',360,280,DIM,12,'center');}});}
});

/* ================= ১০. পদার্থের অবস্থা ================= */
AL.reg({id:'states',subj:'chem',title:'পদার্থের অবস্থা ও তাপন বক্ররেখা',en:'States of Matter',
 obj:['কঠিন, তরল ও গ্যাসে কণার বিন্যাস ও গতি তুলনা করা','গলন ও স্ফুটনের সময় তাপমাত্রা স্থির থাকে কেন তা বোঝা (সুপ্ত তাপ)','তাপন বক্ররেখা পড়া'],
 equip:['নিয়ন্ত্রিত তাপ উৎস','থার্মোমিটার','কণা দর্শক','তাপন বক্ররেখা রেকর্ডার'],
 steps:['তাপ দিয়ে কঠিন পদার্থ গলাতে শুরু করো','গলনের সময় তাপমাত্রা স্থির থাকে লক্ষ করো','স্ফুটনাঙ্ক পর্যন্ত গরম করে বাষ্প বানাও','ঠান্ডা করে আবার তরল বা কঠিন বানাও'],
 explain:'<p>কঠিনে কণাগুলো নির্দিষ্ট জায়গায় কাঁপে, তরলে কাছাকাছি থেকে চলাফেরা করে, গ্যাসে অনেক দূরে দ্রুত ছুটে বেড়ায়। তাপ দিলে কণার গতিশক্তি বাড়ে, তাই তাপমাত্রা বাড়ে। কিন্তু গলনাঙ্ক ও স্ফুটনাঙ্কে দেওয়া তাপ আন্তঃকণা আকর্ষণ ভাঙতে খরচ হয় (গলনের ও বাষ্পীভবনের সুপ্ত তাপ), তাই তখন তাপমাত্রা স্থির থাকে: বক্ররেখায় সমতল অংশ। পানির জন্য: গলনের সুপ্ত তাপ ৩৩৪ J/g, বাষ্পীভবনের ২২৬০ J/g, তরল পানির আপেক্ষিক তাপ ৪.১৮ J/g·°C। এখানে ১০ g নমুনা ধরা হয়েছে, চাপ ১ atm।</p>',
 quiz:[['বরফ গলার সময় তাপমাত্রা কী হয়?','স্থির থাকে',['বাড়ে','কমে','ওঠানামা করে'],'তাপ আকর্ষণ ভাঙতে খরচ হয়।'],['কোন অবস্থায় কণার গতি সবচেয়ে বেশি?','গ্যাস',['কঠিন','তরল','সবগুলোতে সমান'],''],['পানির বাষ্পীভবনের সুপ্ত তাপ কোনটির চেয়ে বেশি?','গলনের সুপ্ত তাপ',['কিছুর না','তরলের আপেক্ষিক তাপ নয়','এটাই সবচেয়ে কম'],'২২৬০ > ৩৩৪ J/g।']],
 mount:function(ws,api){var SB={'পানি':[0,100,2.09,4.18,2.01,334,2260],'ইথানল':[-114,78,2.0,2.44,1.42,108,841],'লোহা':[1538,2862,0.45,0.82,0.45,247,6090],'নাইট্রোজেন':[-210,-196,1.0,2.04,1.04,25.7,199]},key='পানি',m=10,Q=0,P=0,hist=[],parts=[],sawPlat=false,melted=false,boiled=false;
  ctl(ws,'<label>পদার্থ:<br><select id="sm_k">'+Object.keys(SB).map(function(s){return '<option>'+s+'</option>';}).join('')+'</select></label><label>তাপ প্রবাহ: <b id="sm_pv"></b> W<br><input type="range" id="sm_p" min="-200" max="400" step="10" value="0"></label><button type="button" class="adv-btn" id="sm_r">↺ শুরু</button>');
  var cv=api.cv(720,320,'কণা ও তাপন বক্ররেখা'),x=cv.getContext('2d');
  function init(){Q=0;hist=[];parts=[];for(var i=0;i<49;i++)parts.push({hx:40+(i%7)*24,hy:110+Math.floor(i/7)*22,x:0,y:0,vx:(Math.random()-.5),vy:(Math.random()-.5)});parts.forEach(function(p){p.x=p.hx;p.y=p.hy;});melted=boiled=false;}
  function st(){var s=SB[key],T0=s[0]-40,q1=m*s[2]*40,q2=q1+m*s[5],q3=q2+m*s[3]*(s[1]-s[0]),q4=q3+m*s[6],T,ph,f=0;if(Q<=q1){T=T0+Q/(m*s[2]);ph='কঠিন';}else if(Q<=q2){T=s[0];ph='গলছে';f=(Q-q1)/(q2-q1);}else if(Q<=q3){T=s[0]+(Q-q2)/(m*s[3]);ph='তরল';f=1;}else if(Q<=q4){T=s[1];ph='ফুটছে';f=1+(Q-q3)/(q4-q3);}else{T=s[1]+(Q-q4)/(m*s[4]);ph='গ্যাস';f=2;}return {T:T,ph:ph,f:f,q4:q4+m*s[4]*60,T0:T0};}
  $('sm_k').onchange=function(){key=this.value;init();};$('sm_p').oninput=function(){P=+this.value;$('sm_pv').textContent=(P>0?'+':'')+bn(P);};$('sm_r').onclick=init;$('sm_pv').textContent='০';
  AL.loop(cv,function(t,dt){var s=st0();function st0(){return st();}var S=SB[key],cur=st();Q=Math.max(0,Math.min(cur.q4,Q+P*dt*6));cur=st();if(P!==0&&(!hist.length||Math.abs(hist[hist.length-1][0]-Q)>cur.q4/400))hist.push([Q,cur.T]);if(hist.length>500)hist.shift();
   if(cur.ph==='গলছে'&&P>0){api.done(0);if(hist.length>5){var a=hist[hist.length-1],b=hist[Math.max(0,hist.length-6)];if(Math.abs(a[1]-b[1])<0.01&&a[0]>b[0]){sawPlat=true;api.done(1,'✅ গলনের সময় তাপ দিলেও তাপমাত্রা '+fx(S[0],0)+'°C-এ আটকে আছে: তাপ আকর্ষণ ভাঙতে খরচ হচ্ছে।');}}}
   if(cur.ph==='তরল'||cur.f>=1)melted=true;if(cur.ph==='গ্যাস'){boiled=true;api.done(2,'✅ সম্পূর্ণ বাষ্প হয়েছে।');}if(boiled&&P<0&&cur.f<1.9)api.done(3,'✅ ঠান্ডা করায় ঘনীভবন শুরু হয়েছে।');if(melted&&!boiled&&P<0&&cur.f<0.9)api.done(3,'✅ ঠান্ডা করায় আবার জমাট বাঁধছে।');
   bg(x,cv);x.strokeStyle='rgba(220,235,255,.6)';x.strokeRect(20,50,200,240);var f=cur.f,amp=1+Math.max(0,(cur.T-cur.T0))/Math.max(1,S[1]-cur.T0)*3;
   parts.forEach(function(p,i){var liq=f>i/49?1:0,gas=f-1>i/49?1:0;if(gas){p.x+=p.vx*6;p.y+=p.vy*6;if(p.x<26||p.x>214)p.vx*=-1;if(p.y<56||p.y>284)p.vy*=-1;}else if(liq){p.x+=p.vx*1.5;p.y+=p.vy*1.5+0.3;if(p.x<26||p.x>214)p.vx*=-1;if(p.y<150||p.y>284)p.vy*=-1;}else{p.x+=(p.hx-p.x)*0.3+(Math.random()-.5)*amp;p.y+=(p.hy+60-p.y)*0.3+(Math.random()-.5)*amp;}
    x.fillStyle=gas?'#fca5a5':liq?'#60a5fa':'#93c5fd';x.beginPath();x.arc(p.x,p.y,6,0,7);x.fill();});
   T(x,cur.ph,120,40,AMB,16,'center','700');T(x,fx(cur.T,1)+'°C',120,310,'#fff',15,'center','700');
   var gx=280,gy=40,gw=420,gh=240,lo=cur.T0,hi=S[1]+60;x.strokeStyle='#3b4b63';x.lineWidth=1;x.strokeRect(gx,gy,gw,gh);[S[0],S[1]].forEach(function(v){var Y=gy+gh-(v-lo)/(hi-lo)*gh;x.setLineDash([4,4]);x.beginPath();x.moveTo(gx,Y);x.lineTo(gx+gw,Y);x.stroke();x.setLineDash([]);T(x,fx(v,0)+'°C',gx-4,Y+4,DIM,10,'right');});
   x.strokeStyle=AMB;x.lineWidth=2.5;x.beginPath();hist.forEach(function(h,i){var X=gx+h[0]/cur.q4*gw,Y=gy+gh-(h[1]-lo)/(hi-lo)*gh;i?x.lineTo(X,Y):x.moveTo(X,Y);});x.stroke();
   T(x,'তাপমাত্রা বনাম দেওয়া তাপ (তাপন বক্ররেখা)',gx+gw/2,26,DIM,12,'center');T(x,'দেওয়া তাপ: '+fx(Q/1000,2)+' kJ →',gx+gw,gy+gh+18,DIM,11,'right');
   if(P===0)T(x,'তাপ প্রবাহ স্লাইডার ডানে সরাও (গরম) বা বামে (ঠান্ডা)',gx+gw/2,gy+gh/2,DIM,13,'center');});
  init();}
});

/* ================= ১১. সমীকরণ সমতাকারক ================= */
function balance(lhs,rhs){var sp=lhs.concat(rhs),els=[],F=sp.map(function(s){var c=parseF(s).c;for(var e in c)if(els.indexOf(e)<0)els.push(e);return c;});
 var n=sp.length,M=els.map(function(e){return sp.map(function(s,j){return (F[j][e]||0)*(j<lhs.length?1:-1);});});
 function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){var t=a%b;a=b;b=t;}return a;}
 function fr(n,d){if(d<0){n=-n;d=-d;}var g=gcd(n,d)||1;return [n/g,d/g];}function sub(a,b){return fr(a[0]*b[1]-b[0]*a[1],a[1]*b[1]);}function mul(a,b){return fr(a[0]*b[0],a[1]*b[1]);}function div(a,b){return fr(a[0]*b[1],a[1]*b[0]);}
 var A=M.map(function(r){return r.map(function(v){return [v,1];});}),rows=A.length,piv=[],r=0;
 for(var c=0;c<n&&r<rows;c++){var p=-1;for(var i=r;i<rows;i++)if(A[i][c][0]!==0){p=i;break;}if(p<0)continue;var t=A[p];A[p]=A[r];A[r]=t;var pv=A[r][c];for(var k=0;k<n;k++)A[r][k]=div(A[r][k],pv);for(var i2=0;i2<rows;i2++)if(i2!==r&&A[i2][c][0]!==0){var f=A[i2][c];for(var k2=0;k2<n;k2++)A[i2][k2]=sub(A[i2][k2],mul(f,A[r][k2]));}piv.push(c);r++;}
 var free=[];for(var c2=0;c2<n;c2++)if(piv.indexOf(c2)<0)free.push(c2);if(free.length!==1)return null;var fc=free[0],x=new Array(n);x[fc]=[1,1];piv.forEach(function(pc,ri){x[pc]=fr(-A[ri][fc][0],A[ri][fc][1]);});
 var L=x.reduce(function(a,v){return a*v[1]/gcd(a,v[1]);},1),ints=x.map(function(v){return v[0]*L/v[1];}),g=ints.reduce(function(a,v){return gcd(a,v);},0);ints=ints.map(function(v){return v/g;});if(ints.every(function(v){return v<=0;}))ints=ints.map(function(v){return -v;});
 if(ints.some(function(v){return v<=0;}))return null;return ints;}
AL.reg({id:'balancer',subj:'chem',title:'রাসায়নিক সমীকরণ সমতাকারক',en:'Chemical Equation Balancer',
 obj:['সহগ বদলে নিজে সমীকরণ সমতা করা','প্রতিটি মৌলের পরমাণু দুই পাশে গুনে যাচাই করা','বীজগাণিতিক (ম্যাট্রিক্স) পদ্ধতিতে জটিল সমীকরণ সমতা দেখা'],
 equip:['সহগ নিয়ন্ত্রক','পরমাণু গণনা পাল্লা','স্বয়ংক্রিয় সমাধানকারী'],
 steps:['একটি সমীকরণে নিজে সহগ বদলে পুরো সমতা করো','একটি জটিল সমীকরণের স্বয়ংক্রিয় সমাধান দেখো','নিজে একটি সমীকরণ লিখে সমতা করো'],
 explain:'<p>সমতা করতে শুধু <b>সহগ</b> (সংকেতের সামনের সংখ্যা) বদলানো যায়, সংকেতের ভেতরের ছোট সংখ্যা নয়: H₂O-কে H₂O₂ করলে সেটা অন্য পদার্থ। প্রতিটি মৌলের জন্য একটি সমীকরণ লেখা যায় (বাম পাশের পরমাণু = ডান পাশের)। এই রৈখিক সমীকরণগুলো গাউসীয় অপনয়ন দিয়ে সমাধান করে সবচেয়ে ছোট ধনাত্মক পূর্ণসংখ্যা নেওয়া হয়। জারণ-বিজারণ সমীকরণে আধানও সমান হতে হয়।</p>',
 quiz:[['Fe + O₂ → Fe₂O₃ সমতা করলে Fe-এর সহগ কত?','৪',['২','৩','১'],'4Fe + 3O₂ → 2Fe₂O₃'],['সমতা করার সময় কী বদলানো যায় না?','সংকেতের ভেতরের সংখ্যা',['সহগ','বিক্রিয়কের ক্রম','কিছুই না'],''],['C₃H₈ + O₂ → CO₂ + H₂O-তে O₂-এর সহগ?','৫',['৩','৪','১০'],'C₃H₈ + 5O₂ → 3CO₂ + 4H₂O']],
 mount:function(ws,api){var EX=['H2 + O2 -> H2O','Fe + O2 -> Fe2O3','C3H8 + O2 -> CO2 + H2O','Al + HCl -> AlCl3 + H2','C6H12O6 + O2 -> CO2 + H2O','Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O','KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O','Cu + HNO3 -> Cu(NO3)2 + NO + H2O'],L=[],R=[],co=[],custom=false;
  ctl(ws,'<label>সমীকরণ (→ এর জন্য -> লেখো):<br><input type="text" id="eb_i" style="width:340px" value="Fe + O2 -> Fe2O3"></label><button type="button" class="adv-btn" id="eb_l">লোড করো</button><button type="button" class="adv-btn pri" id="eb_s">🤖 সমাধান দেখাও</button>');
  ctl(ws,'<span style="font-weight:700">উদাহরণ:</span>'+EX.map(function(e,i){return '<button type="button" class="adv-btn" data-e="'+i+'">'+e.split(' -> ').map(pf).join(' → ')+'</button>';}).join('')).onclick=function(ev){var b=ev.target.closest('[data-e]');if(!b)return;$('eb_i').value=EX[+b.dataset.e];custom=false;load();};
  var box=document.createElement('div');box.className='adv-ctl';box.id='eb_c';ws.appendChild(box);var cv=api.cv(720,240,'পরমাণু গণনা'),x=cv.getContext('2d');
  function load(){try{var s=$('eb_i').value.replace(/→|=/g,'->').split('->');if(s.length!==2)throw new Error('একটি তীর (->) লাগবে');L=s[0].split('+').map(function(q){return q.trim();}).filter(Boolean);R=s[1].split('+').map(function(q){return q.trim();}).filter(Boolean);L.concat(R).forEach(parseF);co=L.concat(R).map(function(){return 1;});draw();api.say('প্রতিটি সংকেতের নিচের +/− দিয়ে সহগ বদলাও। পাল্লা দুই পাশে সমান হলেই সমতা।','info');}catch(e){api.say('⚠️ '+e.message,'warn');}}
  function counts(){var a={},b={};L.forEach(function(s,i){var c=parseF(s).c;for(var e in c)a[e]=(a[e]||0)+c[e]*co[i];});R.forEach(function(s,i){var c=parseF(s).c;for(var e in c)b[e]=(b[e]||0)+c[e]*co[L.length+i];});return [a,b];}
  function draw(){var sp=L.concat(R);box.innerHTML=sp.map(function(s,i){return (i===L.length?'<b style="font-size:22px">→</b>':i?'<b>+</b>':'')+'<span style="display:inline-flex;flex-direction:column;align-items:center;gap:2px"><span class="fm" style="font-size:20px;color:#fff"><b style="color:#ffd166">'+(co[i]>1?co[i]:'')+'</b>'+pf(s)+'</span><span><button type="button" class="adv-btn" data-i="'+i+'" data-d="-1">−</button><button type="button" class="adv-btn" data-i="'+i+'" data-d="1">+</button></span></span>';}).join(' ');
   var c=counts(),els=Object.keys(c[0]).concat(Object.keys(c[1]).filter(function(e){return !(e in c[0]);})),ok=els.every(function(e){return c[0][e]===c[1][e];});
   api.result(ok?'✅ <b>সমতাকৃত:</b> <span class="fm" style="font-size:19px">'+sp.map(function(s,i){return (i===L.length?' → ':i?' + ':'')+(co[i]>1?co[i]:'')+pf(s);}).join('')+'</span>':'এখনো সমতা হয়নি: '+els.filter(function(e){return c[0][e]!==c[1][e];}).map(function(e){return e+' (বামে '+bn(c[0][e]||0)+', ডানে '+bn(c[1][e]||0)+')';}).join(', '));
   if(ok&&!box.dataset.auto)api.done(custom?2:0,custom?'✅ নিজের লেখা সমীকরণ সমতা হলো!':'✅ নিজে সমতা করেছ!');if(ok&&custom)api.done(2);box.dataset.auto='';}
  box.onclick=function(e){var b=e.target.closest('[data-i]');if(!b)return;var i=+b.dataset.i;co[i]=Math.max(1,Math.min(20,co[i]+(+b.dataset.d)));draw();};
  $('eb_l').onclick=function(){custom=EX.indexOf($('eb_i').value.trim())<0;load();};
  $('eb_s').onclick=function(){if(!L.length)load();var r=balance(L,R);if(!r){api.say('⚠️ এই সমীকরণের একক সমাধান পাওয়া যায়নি (সংকেত বা বিক্রিয়ক/উৎপাদ ঠিক আছে কি না দেখো)।','warn');return;}co=r;box.dataset.auto='1';draw();if(L.length+R.length>=4)api.done(1,'✅ ম্যাট্রিক্স পদ্ধতিতে সমাধান: প্রতিটি মৌলের জন্য একটি সমীকরণ, গাউসীয় অপনয়নে সবচেয়ে ছোট পূর্ণসংখ্যা।');if(custom)api.done(2);};
  AL.loop(cv,function(){bg(x,cv);if(!L.length)return;var c=counts(),els=Object.keys(c[0]).concat(Object.keys(c[1]).filter(function(e){return !(e in c[0]);})),w=Math.min(90,640/els.length),mx=1;els.forEach(function(e){mx=Math.max(mx,c[0][e]||0,c[1][e]||0);});
   els.forEach(function(e,i){var X=40+i*w,a=c[0][e]||0,b=c[1][e]||0,ok=a===b;x.fillStyle='#60a5fa';x.fillRect(X,200-a/mx*150,w*0.38,a/mx*150);x.fillStyle='#f472b6';x.fillRect(X+w*0.42,200-b/mx*150,w*0.38,b/mx*150);T(x,e,X+w*0.4,220,ok?'#86efac':'#fca5a5',14,'center','700');T(x,bn(a),X+w*0.19,195-a/mx*150,INK,11,'center');T(x,bn(b),X+w*0.61,195-b/mx*150,INK,11,'center');});
   T(x,'নীল = বাম পাশ (বিক্রিয়ক) · গোলাপি = ডান পাশ (উৎপাদ)',360,22,DIM,12,'center');});
  load();}
});
})();
