# অ্যাডভান্সড ইন্টারেক্টিভ ল্যাব: অডিট ও স্থাপত্য

## ১. বিদ্যমান ব্যবস্থার অডিট (এগুলো অপরিবর্তিত রাখা হয়েছে)

- **অধ্যায়ভিত্তিক ল্যাব:** `chapters/*.html` পেজের ভেতরে `<section class="panel" id="labN">` হিসেবে। প্রতিটি পেজের নিজস্ব inline স্ক্রিপ্ট (CSP hash সহ), আর সাধারণ `js/theme.js`, `js/lab-stage.js` (ল্যাবের ফ্রেম), `js/lab-boost.js`, `js/motion.js`।
- **বোনাস ল্যাব:** `chapters/chem-x-*.html`, `chem-element-mixer.html`, `bio-heredity-mendel.html` ইত্যাদি (`chapters.js`-এ `extra:true`)।
- **ধাপে ধাপে আঁকার ট্রিক:** `js/draw-guide.js` + `js/draw/bio-*.js` (জীববিজ্ঞানের অধ্যায়ের `#draw` প্যানেলে)।
- **অন্যান্য:** `index.html` (হোম ও বিষয়), `lab.html`, `lesson.html`, `quiz.html`, `plans.html`, `account.html`, `admin.html`।

অধ্যায় ও ল্যাবের গণনা (`js/chapters.js` থেকে, স্বয়ংক্রিয়ভাবে গোনা):

| বিষয় | অধ্যায় | ল্যাব সংখ্যা | ফাইল |
|---|---|---|---|
| chemistry | রসায়নের ধারণা (অধ্যায় ১) | 5 | chapters/chem-concepts-of-chemistry.html |
| chemistry | পদার্থের অবস্থা (অধ্যায় ২) | 5 | chapters/chem-states-of-matter.html |
| chemistry | পদার্থের গঠন (অধ্যায় ৩) | 6 | chapters/chem-structure-of-matter.html |
| chemistry | পর্যায় সারণি (অধ্যায় ৪) | 3 | chapters/chem-periodic-table.html |
| chemistry | রাসায়নিক বন্ধন (অধ্যায় ৫) | 6 | chapters/chem-chemical-bond.html |
| chemistry | মোলের ধারণা ও রাসায়নিক গণনা (অধ্যায় ৬) | 6 | chapters/chem-mole-concept.html |
| chemistry | রাসায়নিক বিক্রিয়া (অধ্যায় ৭) | 6 | chapters/chem-chemical-reactions.html |
| chemistry | রসায়ন ও শক্তি (অধ্যায় ৮) | 7 | chapters/chem-chemistry-energy.html |
| chemistry | এসিড-ক্ষারক সমতা (অধ্যায় ৯) | 8 | chapters/chem-acid-base-balance.html |
| chemistry | খনিজ সম্পদ: ধাতু-অধাতু (অধ্যায় ১০) | 9 | chapters/chem-metals-nonmetals.html |
| chemistry | খনিজ সম্পদ: জীবাশ্ম (অধ্যায় ১১) | 5 | chapters/chem-fossil-hydrocarbon.html |
| chemistry | আমাদের জীবনে রসায়ন (অধ্যায় ১২) | 9 | chapters/chem-life-chemistry.html |
| chemistry | ⚗️ মৌল মেশানোর ল্যাব (বিশেষ) | 0 | chapters/chem-element-mixer.html |
| chemistry | অম্ল-ক্ষার ও নিরপেক্ষকরণ | 0 | chapters/chem-acid-base.html |
| chemistry | ⚗️ টাইট্রেশন ল্যাব (বিশেষ) | 2 | chapters/chem-x-titration.html |
| chemistry | 🌈 pH ও নির্দেশক ল্যাব (বিশেষ) | 3 | chapters/chem-x-ph-indicator.html |
| chemistry | 🔥 শিখা পরীক্ষা ল্যাব (বিশেষ) | 2 | chapters/chem-x-flame-test.html |
| chemistry | 🧪 দ্রবণ তৈরি ও লঘুকরণ ল্যাব (বিশেষ) | 3 | chapters/chem-x-solution-dilution.html |
| chemistry | 🥽 ল্যাব নিরাপত্তা ও যন্ত্রপাতি (বিশেষ) | 3 | chapters/chem-x-lab-safety.html |
| physics | ভৌত রাশি এবং তাদের পরিমাপ (অধ্যায় ১) | 9 | chapters/phy-physical-quantities.html |
| physics | গতি (অধ্যায় ২) | 10 | chapters/phy-motion.html |
| physics | বল (অধ্যায় ৩) | 12 | chapters/phy-force.html |
| physics | কাজ, ক্ষমতা ও শক্তি (অধ্যায় ৪) | 11 | chapters/phy-energy.html |
| physics | পদার্থের অবস্থা ও চাপ (অধ্যায় ৫) | 13 | chapters/phy-matter-pressure.html |
| physics | বস্তুর ওপর তাপের প্রভাব (অধ্যায় ৬) | 13 | chapters/phy-heat-matter.html |
| physics | তরঙ্গ ও শব্দ (অধ্যায় ৭) | 13 | chapters/phy-waves-sound.html |
| physics | আলোর প্রতিফলন (অধ্যায় ৮) | 13 | chapters/phy-light-reflection.html |
| physics | আলোর প্রতিসরণ (অধ্যায় ৯) | 13 | chapters/phy-light-refraction.html |
| physics | স্থির বিদ্যুৎ (অধ্যায় ১০) | 13 | chapters/phy-static-electricity.html |
| physics | চল বিদ্যুৎ (অধ্যায় ১১) | 13 | chapters/phy-current-electricity.html |
| physics | বিদ্যুতের চৌম্বক ক্রিয়া (অধ্যায় ১২) | 13 | chapters/phy-magnetic-effects.html |
| physics | তেজস্ক্রিয়তা ও ইলেকট্রনিকস (অধ্যায় ১৩) | 13 | chapters/phy-radioactivity-electronics.html |
| biology | জীবনপাঠ (অধ্যায় ১) | 13 | chapters/bio-life-study.html |
| biology | জীবকোষ ও টিস্যু (অধ্যায় ২) | 13 | chapters/bio-cell-tissue.html |
| biology | কোষ বিভাজন (অধ্যায় ৩) | 13 | chapters/bio-cell-division.html |
| biology | জীবনীশক্তি (অধ্যায় ৪) | 13 | chapters/bio-bioenergy.html |
| biology | খাদ্য, পুষ্টি ও পরিপাক (অধ্যায় ৫) | 13 | chapters/bio-food-digestion.html |
| biology | জীবে পরিবহণ (অধ্যায় ৬) | 13 | chapters/bio-transport.html |
| biology | গ্যাসীয় বিনিময় (অধ্যায় ৭) | 13 | chapters/bio-gas-exchange.html |
| biology | রেচন প্রক্রিয়া (অধ্যায় ৮) | 13 | chapters/bio-excretion.html |
| biology | দৃঢ়তা প্রদান ও চলন (অধ্যায় ৯) | 13 | chapters/bio-skeleton-movement.html |
| biology | সমন্বয় (অধ্যায় ১০) | 13 | chapters/bio-coordination.html |
| biology | জীবের প্রজনন (অধ্যায় ১১) | 13 | chapters/bio-reproduction.html |
| biology | বংশগতি ও জৈব অভিব্যক্তি (অধ্যায় ১২) | 13 | chapters/bio-heredity-evolution.html |
| biology | জীবের পরিবেশ (অধ্যায় ১৩) | 13 | chapters/bio-environment.html |
| biology | জীবপ্রযুক্তি (অধ্যায় ১৪) | 13 | chapters/bio-biotechnology.html |
| physics | ⚡ বৈদ্যুতিক সার্কিট (বিশেষ) | 4 | chapters/phy-electric-circuits.html |
| math | 🔢 সেট ও ফাংশন (উচ্চতর গণিত অধ্যায় ১) | 5 | chapters/math-sets-functions.html |
| math | 🧮 বীজগাণিতিক রাশি (উচ্চতর গণিত অধ্যায় ২) | 6 | chapters/math-algebraic-expr.html |
| math | 📐 জ্যামিতি (উচ্চতর গণিত অধ্যায় ৩) | 6 | chapters/math-geometry.html |
| math | ✏️ জ্যামিতিক অঙ্কন (উচ্চতর গণিত অধ্যায় ৪) | 3 | chapters/math-geometric-drawing.html |
| math | ⚖️ সমীকরণ (উচ্চতর গণিত অধ্যায় ৫) | 5 | chapters/math-equations.html |
| math | ⚖️ অসমতা (উচ্চতর গণিত অধ্যায় ৬) | 4 | chapters/math-inequality.html |
| math | ♾️ অসীম ধারা (উচ্চতর গণিত অধ্যায় ৭) | 4 | chapters/math-infinite-series.html |
| math | 📐 ত্রিকোণমিতি (উচ্চতর গণিত অধ্যায় ৮) | 5 | chapters/math-trigonometry.html |
| math | 📈 সূচকীয় ও লগারিদমীয় ফাংশন (উচ্চতর গণিত অধ্যায় ৯) | 5 | chapters/math-exp-log.html |
| math | 🔺 দ্বিপদী বিস্তৃতি (উচ্চতর গণিত অধ্যায় ১০) | 5 | chapters/math-binomial.html |
| math | 📍 স্থানাঙ্ক জ্যামিতি (উচ্চতর গণিত অধ্যায় ১১) | 6 | chapters/math-coordinate-geometry.html |
| math | ➡️ সমতলীয় ভেক্টর (উচ্চতর গণিত অধ্যায় ১২) | 6 | chapters/math-planar-vector.html |
| math | 🧊 ঘন জ্যামিতি (উচ্চতর গণিত অধ্যায় ১৩) | 6 | chapters/math-solid-geometry.html |
| math | 🎲 সম্ভাবনা (উচ্চতর গণিত অধ্যায় ১৪) | 6 | chapters/math-probability.html |
| math | 📈 ফাংশন ও গ্রাফ (বিশেষ) | 5 | chapters/math-functions-graphs.html |
| biology | 🧬 বংশগতি: মেন্ডেলের ল্যাব (বিশেষ) | 4 | chapters/bio-heredity-mendel.html |
| ict | তথ্য ও যোগাযোগ প্রযুক্তি পরিচিতি (অধ্যায় ১) | — | ফাইল নেই |
| ict | তথ্য ও যোগাযোগ প্রযুক্তি সংশ্লিষ্ট যন্ত্রপাতি (অধ্যায় ২) | 6 | chapters/c6-ict-ict-devices.html |
| ict | তথ্য ও যোগাযোগ প্রযুক্তির নিরাপদ ব্যবহার (অধ্যায় ৩) | 5 | chapters/c6-ict-ict-safety.html |
| ict | ওয়ার্ড প্রসেসিং (অধ্যায় ৪) | 5 | chapters/c6-ict-ict-wordproc.html |
| ict | ইন্টারনেট পরিচিতি (অধ্যায় ৫) | 5 | chapters/c6-ict-ict-internet.html |
| chemistry 1য় পত্র | ল্যাবরেটরির নিরাপদ ব্যবহার (অধ্যায় ১) | 11 | chapters/c1112-chem-p1-lab-safety.html |
| chemistry 1য় পত্র | গুণগত রসায়ন (অধ্যায় ২) | 16 | chapters/c1112-chem-p1-qualitative.html |
| chemistry 1য় পত্র | মৌলের পর্যায়বৃত্ত ধর্ম ও রাসায়নিক বন্ধন (অধ্যায় ৩) | 17 | chapters/c1112-chem-p1-periodic-bonding.html |
| chemistry 1য় পত্র | রাসায়নিক পরিবর্তন (অধ্যায় ৪) | 19 | chapters/c1112-chem-p1-chemical-change.html |
| chemistry 1য় পত্র | কর্মমুখী রসায়ন (অধ্যায় ৫) | 16 | chapters/c1112-chem-p1-applied-chemistry.html |
| chemistry 2য় পত্র | পরিবেশ রসায়ন (অধ্যায় ১) | 22 | chapters/c1112-chem-p2-environmental.html |
| chemistry 2য় পত্র | জৈব রসায়ন (অধ্যায় ২) | 24 | chapters/c1112-chem-p2-organic.html |
| chemistry 2য় পত্র | পরিমাণগত রসায়ন (অধ্যায় ৩) | 19 | chapters/c1112-chem-p2-quantitative.html |

**মোট:** 76টি অধ্যায়, 679টি অধ্যায়ভিত্তিক ল্যাব (`id="labN"` প্যানেল গুনে; ০ দেখানো পেজগুলো একক ল্যাবের পেজ বা ভিন্ন আইডি ব্যবহার করে, যেমন মৌল মেশানোর ল্যাব)।

## ২. নতুন অংশের স্থাপত্য (পুরনো কোড থেকে আলাদা)

```
advanced/
  index.html         ড্যাশবোর্ড (অগ্রগতি, সাম্প্রতিক, সম্পন্ন, সংরক্ষিত পর্যবেক্ষণ)
  chemistry.html  biology.html  physics.html  math.html  drawing.html
  css/adv.css        শুধু এই ফোল্ডারের স্টাইল
  js/engine.js       পরীক্ষা-ইঞ্জিন: AL.reg({...}) + স্ট্যান্ডার্ড লেআউট
  js/boot.js         পেজ চালু (inline স্ক্রিপ্ট নেই, CSP কড়া)
  js/data-elements.js  ১১৮টি মৌল + ইলেকট্রন বিন্যাস (Aufbau + ব্যতিক্রম)
  js/chem.js  bio.js  bio2.js  phys.js  math.js  studio.js
```

প্রতিটি পরীক্ষায়: শিরোনাম, শেখার উদ্দেশ্য, ভার্চুয়াল যন্ত্রপাতি, ইন্টারেক্টিভ ওয়ার্কস্পেস, শিক্ষার্থী-নিয়ন্ত্রিত ধাপ, তাৎক্ষণিক ফিডব্যাক, বৈজ্ঞানিক ব্যাখ্যা, পর্যবেক্ষণ খাতা, ফলাফল, জ্ঞান যাচাই, সম্পন্নতার অবস্থা। অগ্রগতি ব্রাউজারের `localStorage` (`sl_adv_v1`, স্টুডিও `sl_studio_v1`)-এ থাকে; কোনো ডেটাবেস বা মাইগ্রেশন লাগেনি।

পুরনো ফাইলে মাত্র তিনটি ছোট সংযোজন: `index.html` মেনু ও ফুটারে একটি লিংক, `css/home2.css`-এ সেই লিংকের স্টাইল, `tools/security-headers.js`-এ `advanced` ফোল্ডার যোগ।

## ৩. নতুন পরীক্ষার তালিকা (৪৮টি)

- **রসায়ন (১১):** পর্যায় সারণি (১১৮ মৌল), পরমাণু নির্মাতা, অণু নির্মাতা (VSEPR আকৃতি), যৌগ গঠন, বিক্রিয়া সিমুলেটর (ভর সংরক্ষণ, সক্রিয়তা সিরিজ), এসিড-ক্ষার, pH সিমুলেটর, দ্রাব্যতা, মিশ্রণ পৃথকীকরণ, পদার্থের অবস্থা ও তাপন বক্ররেখা, সমীকরণ সমতাকারক (ম্যাট্রিক্স পদ্ধতি)।
- **জীববিজ্ঞান (১২):** ভার্চুয়াল অণুবীক্ষণ যন্ত্র (৬টি স্লাইড), পেঁয়াজের ত্বককোষ (১০ ধাপ হাতে-কলমে), রক্তকোষ ও ডিফারেনশিয়াল গণনা, অণুজীব (আকারের স্কেল), উদ্ভিদ কোষ (প্লাজমোলাইসিস), প্রাণী কোষ, মানবকোষ, পাতা (পত্ররন্ধ্র), মূল (অভিস্রবণ), কাণ্ড (দ্বিবীজপত্রী/একবীজপত্রী), মানব শরীরতত্ত্ব (৬ তন্ত্র), টিস্যু।
- **পদার্থবিজ্ঞান (১৪):** বর্তনী নির্মাতা (নোডাল অ্যানালাইসিস), সিরিজ ও সমান্তরাল, ভোল্টেজ-কারেন্ট পরিমাপ, ওহমের সূত্র, চুম্বকত্ব ও তড়িৎচুম্বক, প্রতিফলন, প্রতিসরণ ও পূর্ণ অভ্যন্তরীণ প্রতিফলন, উত্তল-অবতল লেন্স, বল ও গতি, অভিকর্ষ, ঘনত্ব, চাপ, সরল দোলক (RK4), সরল যন্ত্র।
- **গণিত (৯):** জ্যামিতিক অঙ্কন, গ্রাফ প্লটার (নিরাপদ পার্সার, eval নেই), বীজগণিত ভিজ্যুয়ালাইজার, স্থানাঙ্ক জ্যামিতি, সমীকরণ অনুসন্ধান, ত্রিমাত্রিক ঘনবস্তু, কোণ পরিমাপ, ক্ষেত্রফল ও π অনুমান, সূত্র অনুসন্ধান।
- **আঁকা স্টুডিও (২):** বৈজ্ঞানিক আঁকা স্টুডিও (কলম, রাবার, রেখা, তীর, আকৃতি, বক্ররেখা, লেখা, স্তর, আনডু/রিডু, জুম/প্যান, গ্রিড ও স্ন্যাপ, ছবি আমদানি, সংরক্ষণ, PNG রপ্তানি, রেফারেন্স রূপরেখা), চিত্র লেবেলিং অনুশীলন।
