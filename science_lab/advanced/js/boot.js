/* advanced/js/boot.js: পেজের body[data-page] দেখে ড্যাশবোর্ড বা বিষয়ের পেজ চালু করে (inline script নেই, তাই CSP কড়া থাকে) */
(function(){var p=document.body.getAttribute('data-page');function go(){if(p==='dash')AL.dashboard(document.getElementById('advDash'));else AL.subjectPage(p);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();
