const assert=require('node:assert/strict');const fs=require('node:fs'),path=require('node:path');const html=fs.readFileSync(path.join(__dirname,'../../public/kesif/index.html'),'utf8');const d=JSON.parse(html.match(/<script id="dataset" type="application\/json">([\s\S]*?)<\/script>/)[1]);const K=require('./engine.cjs'),e=K.create(d);
assert.equal(d.verses.length,6236);assert.equal(d.wordCount,d.verses.reduce((n,x)=>n+x[2].length,0));assert.equal(Object.keys(d.names).length,114);
for(const [person,n] of [['2MS',5],['2MP',12],['2FP',1],['all',18]])assert.equal(e.search(person,'prayer').n,n);
assert.deepEqual(e.search('2MS','prayer').results.map(x=>x.s+':'+x.a),['11:114','17:78','20:14','29:45','31:17']);
assert.equal(e.search('صبر','root',{exact:true}).n,103);
assert.equal(e.search('رحم','root',{exact:true}).n,339);
assert.equal(e.search('مَلَك','lemma',{exact:true}).n,88);assert.equal(e.search('شَيْطان','lemma',{exact:true}).n,88);
assert.equal(e.search('يَوْم','lemma',{exact:true}).n,475);assert.equal(e.search('شَهْر','lemma',{exact:true}).n,21);
assert.equal(e.search('صَلاة','lemma',{exact:true}).n,83);assert.equal(e.search('Namaz','root').n,99);assert.equal(e.search('Namaz','root').spec.mode,'root');assert.equal(e.search('Namaz','auto').n,83);
assert.equal(e.search('dönüşsüzgeçersiz','root').n,0);assert.equal(e.search('2MS','prayer',{surah:11}).n,1);
assert.equal(e.search('2MS','prayer',{surah:1}).n,0);assert(e.related(e.search('صبر','root')).length>0);
assert.equal(e.compare(e.search('مَلَك','lemma',{exact:true}),e.search('شَيْطان','lemma',{exact:true})).difference,0);
assert(e.equalPairs('lemma').some(v=>v.n===88&&v.values.includes('مَلَك')&&v.values.includes('شَيْطان')));
assert.equal(e.search('ٱلصَّلَوٰةَ','surface',{exact:true}).n,e.search('ٱلصَّلَوٰةَ','phrase',{exact:true}).n);
assert(e.search('أَقِمِ ٱلصَّلَوٰةَ','phrase',{exact:false}).n>0);
console.log('21 assertions passed; equal lemma groups >=20:',e.equalPairs('lemma').length,'pairs:',e.equalPairs('lemma').reduce((n,v)=>n+v.pairs,0));
console.log('Shared angel/devil verses:',e.compare(e.search('مَلَك','lemma',{exact:true}),e.search('شَيْطان','lemma',{exact:true})).shared.map(v=>v.s+':'+v.a));
console.log('Sabır related:',e.related(e.search('صبر','root')).slice(0,5));

const repeated=e.repeatedPhrases(7,4);assert(repeated.some(x=>x.phrase==='إِنَّ فِى ذَٰلِكَ لَءَايَٰتٍ لِّكُلِّ صَبَّارٍ شَكُورٍ'&&x.n===4));assert.equal(e.search('إِنَّ فِى ذَٰلِكَ لَءَايَٰتٍ لِّكُلِّ صَبَّارٍ شَكُورٍ','phrase',{exact:true}).results.length,4);console.log('Tekrarlanan ifade doğrulandı.');

const meals=JSON.parse(fs.readFileSync(path.join(__dirname,'../../public/data/kesif-meal.json'),'utf8'));
assert.equal(meals.meals.length,6236);
assert.equal(e.search('Melek','auto',{mealData:meals}).n,88);
assert.equal(e.search('Şeytan','auto',{mealData:meals}).n,88);
assert.equal(e.search('Ticaret','auto',{mealData:meals}).n,9);
assert.equal(e.search('çok sabreden','auto',{mealData:meals}).n,4);
assert.equal(e.search('haksızlık','auto',{mealData:meals}).n,31);
assert(e.search('anne baba','meal-prefix',{mealData:meals}).n>0);
assert(e.search('gemi','meal-prefix',{mealData:meals}).n>=e.search('gemi','meal',{mealData:meals}).n);
assert.equal(e.search('borç','auto',{mealData:meals}).spec.mode,'meal');
assert(e.candidateRoots('ticaret',meals).some(x=>x.root==='تجر'));
console.log('10 Türkçe arama ve kök öneri testleri geçti.');

const same=e.sameFrequency(e.search('Melek','auto'),{});assert.deepEqual(same.items.map(x=>x.value).sort(),['شَيْطان','فَعَلَ','مَثَل'].sort());
assert.equal(e.sameFrequency(e.search('İnfak','auto')).items.length,0);
const trade=e.search('Ticaret','auto'),tradeSame=e.sameFrequency(trade);assert.equal(tradeSame.items.length,35);for(const p of tradeSame.items)assert.equal(e.search(p.value,'root',{exact:true}).n,trade.n);
const local=e.search('Ticaret','auto',{surah:2}),localSame=e.sameFrequency(local,{surah:2});assert(localSame.items.length>0);for(const p of localSame.items)assert.equal(e.search(p.value,'root',{exact:true,surah:2}).n,local.n);
const h=e.search('haksızlık','auto',{mealData:meals});for(const p of e.sameFrequency(h,{mealData:meals}).items)assert.equal(e.search(p.value,'meal',{mealData:meals}).n,h.n);
assert.equal(e.sameFrequency(e.search('anne baba','meal-prefix',{mealData:meals})).supported,false);
assert(e.glossFor('lemma','آيَة',meals).label.includes('Ayet'));
assert(e.glossFor('lemma','عَلِمَ',meals).label==='Bilmek');
console.log('Eşit frekans, kapsam, Türkçe karşılık ve özel filtre kontrolleri geçti.');

// Explicit modes and source glosses are independent of the automatic default.
for(const [q,m,n] of [['لهو','root',16],['غدو','root',16],['لهو','lemma',10],['غدو','lemma',5],['لهو','surface',19],['غدو','surface',0],['Melek','root',206],['Melek','lemma',152],['Sabır','lemma',73]]){const r=e.search(q,m,{exact:false});assert.equal(r.spec.mode,m);assert.equal(r.n,n)}
assert.equal(e.search('Melek','lemma',{exact:true}).n,88);
assert.equal(e.search('Melek','surface',{exact:true}).spec.mode,'surface');
assert.equal(e.search('Melek','phrase',{exact:true}).spec.mode,'phrase');
assert.equal(e.search('Melek','phrase',{exact:true}).spec.unmapped,true);
assert.equal(e.glossFor('root','لهو',meals).label,'eğlence, oyalanma');
assert.equal(e.glossFor('root','غدو',meals).label,'sabah vakti');
console.log('24 mode-aware count and Turkish gloss assertions passed.');

const groups88=e.frequencyGroups('lemma',{target:88,exact:true});assert.equal(groups88.supported,true);assert.equal(groups88.groups.length,1);
assert.deepEqual(groups88.groups[0].items.map(x=>x.value).sort(),['مَلَك','شَيْطان','فَعَلَ','مَثَل'].sort());
for(const row of groups88.groups[0].items)assert.equal(e.search(row.value,'lemma',{exact:true}).n,88);
const grouped=e.frequencyGroups('lemma',{min:20,exact:true}).groups;
assert.equal(grouped.length,e.equalPairs('lemma',20).length);
assert.equal(grouped.reduce((n,g)=>n+g.pairs,0),e.equalPairs('lemma',20).reduce((n,g)=>n+g.pairs,0));
const scoped=e.frequencyGroups('root',{target:2,surah:2,exact:true});
assert(scoped.groups[0].items.some(x=>x.value==='تجر'));for(const row of scoped.groups[0].items)assert.equal(e.search(row.value,'root',{surah:2,exact:true}).n,2);
const normalized=e.frequencyGroups('lemma',{target:10,exact:false});
for(const row of normalized.groups[0].items.slice(0,40))assert.equal(e.search(row.value,'lemma',{exact:false}).n,10);
const mealFreq=e.frequencyGroups('meal',{target:3,surah:1,mealData:meals});
for(const row of mealFreq.groups.flatMap(g=>g.items))assert.equal(e.search(row.value,'meal',{surah:1,mealData:meals}).n,3);
assert.equal(e.frequencyGroups('lemma',{target:0}).supported,false);
assert.equal(e.frequencyGroups('lemma',{target:1.5}).supported,false);
assert.equal(e.frequencyGroups('meal',{target:3}).supported,false);
assert.deepEqual(e.frequencyGroups('lemma',{target:999999}).groups,[]);
console.log('Exact repeat, scope, normalization, meal and equal-frequency grouping parity assertions passed.');
