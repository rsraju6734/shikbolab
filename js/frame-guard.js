/* ShikboLab clickjacking সুরক্ষা (js/frame-guard.js)
   GitHub Pages এ X-Frame-Options / CSP frame-ancestors header বসানো যায় না, আর <meta> এ frame-ancestors কাজ করে না।
   তাই অন্য সাইট এই পেজকে <iframe> এ লুকিয়ে রেখে ক্লিক করাতে চাইলে পেজটা লুকিয়ে ফেলা হয়।
   <head> এ সবার আগে লোড করতে হবে। */
(function () {
  if (window.top === window.self) return;
  var root = document.documentElement;
  root.style.display = 'none';
  try { window.top.location.replace(window.self.location.href); } catch (e) { /* cross-origin: লুকানোই থাকবে */ }
})();
