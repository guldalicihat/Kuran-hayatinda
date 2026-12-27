(function(g){
"use strict";
const strip=s=>String(s).normalize("NFC").replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g,"").replace(/ٱ/g,"ا");
// Normalize only comparison keys, not source text: ranges index the original
// meal string even when the source contains decomposed Unicode.
const normTR=s=>String(s).normalize("NFC").toLocaleLowerCase("tr-TR").replace(/[‘’\u02BC]/g,"'").trim();
const DICT=[
["Namaz / salât","lemma","صَلاة"],["Namaz ve salât kökü (صلو)","root","صلو"],["Namaz ile ilişkili diğer kök (صلي)","root","صلي"],
["Sabır","root","صبر"],["Şükür","root","شكر"],["Rahmet","root","رحم"],["Adalet","root","عدل"],["Zulüm","root","ظلم"],["Dua","root","دعو"],["Bağışlanma","root","غفر"],["İman","root","أمن"],["İnfak","root","نفق"],["Zekât","lemma","زَكاة"],["Dünya","lemma","دُنْيا"],["Ahir / son (tüm lemma kullanımları)","lemma","آخِر"],["Melek","lemma","مَلَك"],["Şeytan","lemma","شَيْطان"],["Hayat","lemma","حَياة"],["Ölüm","lemma","مَوْت"],["Gün","lemma","يَوْم"],["Ay (takvim)","lemma","شَهْر"],["Erkek / adam","lemma","رَجُل"],["Allah","lemma","اللَّه"],["Tesbih","root","سبح"],["Hamd","root","حمد"],["Secde","root","سجد"],["Rükû","root","ركع"],["Kıyam / ikame","root","قوم"],["Tövbe","root","توب"],["Tevekkül","root","وكل"],["Tevhit / bir","root","وحد"],["İlim","root","علم"],["Hidayet","root","هدي"],["Hak","root","حقق"],["Hakikat / gerçek","root","حقق"],["Doğruluk","root","صدق"],["Yalan","root","كذب"],["Cennet / bahçe kökü","root","جنن"],["Ateş","lemma","نار"],["Nimet","root","نعم"],["Rızık","root","رزق"],["Kalp","root","قلب"],
["Ticaret","root","تجر"],["Alışveriş","root","بيع"],["Para / mal","lemma","مال"],["Yetim","root","يتم"],["Anne","lemma","أُمّ"],["Baba","lemma","أَب"],["Aile","root","أهل"],["Merhamet","root","رحم"],["Korku","root","خوف"],["Sevgi","root","حبب"],["Affetmek","root","عفو"],["Bağışlamak","root","غفر"],["Yardım","root","عون"],["Yoksulluk","root","فقر"],["Barış","root","سلم"],["Hakkaniyet","root","قسط"],["Söz","root","قول"],["İyilik","root","حسن"],["Kötülük","root","سوأ"],["Fitne","root","فتن"],["İnsan","lemma","إِنسان"],["Su","lemma","ماء"],["Bilgi","root","علم"],["Oruç","root","صوم"],["Hac","root","حجج"],["Ahiret (son/sonraki)","lemma","آخِر"],["Dürüstlük","root","صدق"],["Yaratmak","root","خلق"],["Ölçü","root","قدر"],["Emanet","root","أمن"],["Rızık / geçim","root","رزق"]];
const aliases={"salat":"Namaz / salât","salât":"Namaz / salât","zekat":"Zekât","tövbe":"Tövbe","tevbe":"Tövbe","rükü":"Rükû","rüku":"Rükû","ay":"Ay (takvim)","adam":"Erkek / adam","ahiret":"Ahiret (son/sonraki)","para":"Para / mal","mal":"Para / mal","hakikat":"Hakikat / gerçek","gerçek":"Hakikat / gerçek","merhametli":"Merhamet","kuran":"Kur’an","kur'an":"Kur’an","kur’an":"Kur’an"};
DICT.push(["Kur’an","lemma","قُرْءان"]);
function concept(q){const n=normTR(q);return DICT.find(x=>normTR(x[0])===n||normTR(x[0].split(" / ")[0])===n||x[0]===aliases[n])}
// Keep internal apostrophes (including attached Turkish suffixes) in the
// written word. U+02BC is a Unicode letter, so exclude it from the base run
// and permit it only as a connector between two runs.
const trWords=s=>Array.from(String(s).matchAll(/(?:(?!\u02BC)[\p{L}\p{M}\p{N}])+(?:['‘’\u02BC](?:(?!\u02BC)[\p{L}\p{M}\p{N}])+)*/gu),m=>({word:normTR(m[0]),start:m.index,end:m.index+m[0].length}));
function trRanges(text,q){const needle=trWords(q).map(x=>x.word),words=trWords(text),out=[];if(!needle.length)return out;for(let i=0;i+needle.length<=words.length;i++)if(needle.every((x,j)=>x===words[i+j].word))out.push([words[i].start,words[i+needle.length-1].end]);return out}

function approxRanges(text,q){const needle=trWords(q).map(x=>x.word),words=trWords(text);if(!needle.length||!needle.every(term=>words.some(w=>w.word===term||(term.length>=3&&w.word.startsWith(term)))))return[];return words.filter(w=>needle.some(term=>w.word===term||(term.length>=3&&w.word.startsWith(term)))).map(w=>[w.start,w.end])}
function create(d){
 const T=d.tokens,V=d.verses;
 const idx={root:1,lemma:2,surface:0};const vals={};for(const mode in idx) vals[mode]=new Set(T.map(t=>t[idx[mode]]).filter(Boolean));
 const rootStats=new Map(); const lemmaStats=new Map();
 V.forEach(([s,a,ids],vi)=>{for(const id of ids){const t=T[id]; for(const [k,map] of [[t[1],rootStats],[t[2],lemmaStats]]){if(!k)continue;let v=map.get(k);if(!v)map.set(k,v={n:0,verses:new Set()});v.n++;v.verses.add(vi)}}});
 function resolve(q,mode,exact=false){
   q=q.trim();const entry=concept(q);const original=q;
   if(mode==="meal"||mode==="meal-prefix")return{mode,q,original,exact:true};
   if(mode==="auto"){
     if(entry&&vals[entry[1]]?.has(entry[2])){mode=entry[1];q=entry[2];exact=true}
     else if(/[\p{Script=Arabic}]/u.test(q)){if(q.split(/\s+/).length>1)mode="phrase";else mode=vals.root.has(q)||Array.from(vals.root).some(x=>strip(x)===strip(q))?"root":Array.from(vals.lemma).some(x=>strip(x)===strip(q))?"lemma":"surface"}
     else return{mode:"meal",q,original,exact:true};
   }else if(entry&&vals[entry[1]]?.has(entry[2])){
     // An explicitly selected unit always wins. Resolve an unambiguous
     // equivalent in that unit, never silently count the dictionary's unit.
     const canonical=entry[2];
     if(entry[1]===mode)q=canonical;
     else if(mode==="root"&&entry[1]==="lemma"){
       const roots=[...new Set(T.filter(t=>t[2]===canonical).map(t=>t[1]).filter(Boolean))];
       if(roots.length===1)q=roots[0];
       else return{mode,q,original,values:[],exact,unmapped:true};
     }else if(vals[mode]){
       const matches=[...vals[mode]].filter(v=>strip(v)===strip(canonical));
       if(matches.length===1)q=matches[0];
       else if(!exact&&matches.length)q=canonical;
       else return{mode,q,original,values:[],exact,unmapped:true};
     }else return{mode,q,original,forms:[],exact,unmapped:true};
   }
   if(mode==="phrase")return{mode,q,original,forms:q.split(/\s+/).filter(Boolean),exact};
   if(mode==="prayer")return{mode,q,original,person:q,exact:true};
   const col=idx[mode]; if(col===undefined||!q)return{mode,q,original,values:[],exact};
   const set=vals[mode], values=exact?(set.has(q)?[q]:[]):Array.from(set).filter(v=>strip(v)===strip(q));
   return{mode,q,original,values,exact};
 }
 function search(q,mode,opts={}){
   const spec=resolve(q,mode,!!opts.exact);let n=0, results=[], bySurah={};
   if(spec.mode==="meal"||spec.mode==="meal-prefix"){
     if(!opts.mealData||opts.mealData.meals.length!==V.length)throw Error("Türkçe meal dizini yüklenmedi.");
     V.forEach(([s,a,ids],vi)=>{if(opts.surah&&s!==Number(opts.surah))return;const [meal,status]=opts.mealData.meals[vi];const ranges=spec.mode==="meal-prefix"?approxRanges(meal,spec.q):trRanges(meal,spec.q);if(ranges.length){const hits=spec.mode==="meal-prefix"&&trWords(spec.q).length>1?1:ranges.length;n+=hits;bySurah[s]=(bySurah[s]||0)+hits;results.push({s,a,vi,ids,spans:[],meal,status,ranges,hits})}});
     return {spec,n,results,bySurah};
   }
   const wanted=new Set(spec.values||[]), form=spec.forms||[];
   for(let vi=0;vi<V.length;vi++){
    const [s,a,ids]=V[vi]; if(opts.surah&&s!==Number(opts.surah))continue;
    let spans=[];
    for(let i=0;i<ids.length;i++){
     const t=T[ids[i]];
     if(spec.mode==="prayer"){
       const u=T[ids[i+1]];let f=t[4].split("|");if(u&&t[1]==="قوم"&&f.includes("IMPV")&&f.includes("VF:4")&&(spec.person==="all"||f.includes(spec.person))&&["صلو","صلي"].includes(u[1])&&u[0]==="ٱلصَّلَوٰةَ")spans.push([i,i+1]);
     }else if(spec.mode==="phrase"){
       if(form.length&&i+form.length<=ids.length&&form.every((x,j)=>spec.exact?T[ids[i+j]][0]===x:strip(T[ids[i+j]][0])===strip(x)))spans.push([i,i+form.length-1]);
     }else if(wanted.has(t[idx[spec.mode]]))spans.push([i,i]);
    }
    if(spans.length){n+=spans.length;bySurah[s]=(bySurah[s]||0)+spans.length;results.push({s,a,vi,ids,spans})}
   }
   return{spec,n,results,bySurah};
 }
 function related(result,limit=12){
   const vSet=new Set(result.results.map(r=>r.vi)); const own=new Set();
   for(const r of result.results)for(const [i,j] of r.spans)for(let k=i;k<=j;k++){let root=T[r.ids[k]][1];if(root)own.add(root)}
   const c=new Map();for(const vi of vSet){const roots=new Set(V[vi][2].map(i=>T[i][1]).filter(Boolean));for(const root of roots){if(!own.has(root))c.set(root,(c.get(root)||0)+1)}}
   return Array.from(c,([root,shared])=>({root,shared,total:rootStats.get(root).verses.size,jaccard:shared/(vSet.size+rootStats.get(root).verses.size-shared)})).filter(x=>x.shared>=2).sort((a,b)=>b.jaccard-a.jaccard||b.shared-a.shared||a.root.localeCompare(b.root)).slice(0,limit);
 }
 function compare(x,y){const b=new Set(y.results.map(v=>v.vi));return {shared:x.results.filter(v=>b.has(v.vi)),difference:x.n-y.n}}
 function equalPairs(mode,min=20){const map=mode==="root"?rootStats:lemmaStats;const groups=new Map();for(const [value,v] of map)if(v.n>=min){if(!groups.has(v.n))groups.set(v.n,[]);groups.get(v.n).push(value)}
 return Array.from(groups,([n,values])=>({n,values:values.sort((a,b)=>a.localeCompare(b)),pairs:values.length*(values.length-1)/2})).filter(v=>v.values.length>1).sort((a,b)=>b.n-a.n)}
 // Exact frequency lookup and equal-frequency discovery share the same
 // normalization, scope and word units as the ordinary search.
 function frequencyGroups(mode,{target=null,min=2,surah,exact=true,mealData}={}){
   if(!['root','lemma','surface','meal'].includes(mode)|| (target!==null&&(!Number.isSafeInteger(target)||target<1)) || (target===null&&(!Number.isSafeInteger(min)||min<2)))return {supported:false,groups:[]};
   if(mode==='meal'&&(!mealData||mealData.meals.length!==V.length))return {supported:false,groups:[]};
   const terms=new Map(),norm=exact?v=>v:strip;
   const add=(key,value)=>{if(!key)return;let row=terms.get(key);if(!row)terms.set(key,row={key,value,n:0,variants:new Set()});row.n++;row.variants.add(value)};
   if(mode==='meal'){
     V.forEach(([s],vi)=>{if(surah&&s!==Number(surah))return;for(const w of trWords(mealData.meals[vi][0]))add(w.word,w.word)});
   }else{
     const col=idx[mode];for(const [s,a,ids] of V){if(surah&&s!==Number(surah))continue;for(const id of ids){const v=T[id][col];if(v)add(norm(v),v)}}
   }
   const groups=new Map();
   for(const term of terms.values()){
     if(target===null?term.n<min:term.n!==target)continue;
     if(!groups.has(term.n))groups.set(term.n,[]);
     groups.get(term.n).push({key:term.key,value:term.value,n:term.n,variants:[...term.variants]});
   }
   return{supported:true,groups:[...groups].filter(([n,items])=>target!==null||items.length>1).map(([n,items])=>({n,items:items.sort((a,b)=>a.key.localeCompare(b.key)),pairs:items.length*(items.length-1)/2})).sort((a,b)=>b.n-a.n)};
 }
 function repeatedPhrases(length=5,min=3){
   if(!Number.isInteger(length)||length<2||length>8||!Number.isInteger(min)||min<2)return [];
   const map=new Map();
   for(const [s,a,ids] of V)for(let i=0;i<=ids.length-length;i++){
     const parts=ids.slice(i,i+length).map(j=>T[j][0]);const phrase=parts.join(' ');let row=map.get(phrase);if(!row)map.set(phrase,row={phrase,n:0,refs:new Set()});row.n++;row.refs.add(s+':'+a);
   }
   return Array.from(map.values()).filter(x=>x.n>=min&&x.refs.size>=2).sort((a,b)=>b.n-a.n||b.refs.size-a.refs.size||a.phrase.localeCompare(b.phrase));
 }
 // Compare exactly the same unit, normalization and selected surah.
 function sameFrequency(result,{surah,mealData}={}){
   const spec=result.spec,mode=spec.mode, target=result.n;
   if(!Number.isInteger(target)||target<1||!['root','lemma','surface','phrase','meal'].includes(mode))return {supported:false,items:[]};
   const data=mealData||result.mealData, groups=new Map();
   const add=(key,value)=>{if(!key)return;let g=groups.get(key);if(!g)groups.set(key,g={key,value,n:0,variants:new Set()});g.n++;g.variants.add(value)};
   const norm=spec.exact?v=>v:strip, queryKey=mode==='meal'?trWords(spec.q).map(x=>x.word).join(' '):mode==='phrase'?spec.forms.map(norm).join(' '):norm(spec.q);
   if(mode==='meal'){
     if(!data||data.meals.length!==V.length)return{supported:false,items:[]};
     const length=trWords(spec.q).length;if(!length||length>20)return {supported:false,items:[]};
     V.forEach(([s],vi)=>{if(surah&&s!==Number(surah))return;const w=trWords(data.meals[vi][0]);for(let i=0;i<=w.length-length;i++){const key=w.slice(i,i+length).map(x=>x.word).join(' ');add(key,key)}});
   }else if(mode==='phrase'){
     const length=spec.forms.length;if(!length||length>20)return {supported:false,items:[]};
     for(const [s,a,ids] of V){if(surah&&s!==Number(surah))continue;for(let i=0;i<=ids.length-length;i++){const values=ids.slice(i,i+length).map(j=>T[j][0]);add(values.map(norm).join(' '),values.join(' '))}}
   }else{
     const col=idx[mode];
     for(const [s,a,ids] of V){if(surah&&s!==Number(surah))continue;for(const id of ids){let value=T[id][col];if(value)add(norm(value),value)}}
   }
   const items=Array.from(groups.values()).filter(g=>g.key!==queryKey&&g.n===target).map(g=>({value:g.value,key:g.key,n:g.n,variants:[...g.variants]})).sort((a,b)=>a.key.localeCompare(b.key));
   return{supported:true,items};
 }
 const lemmaGloss = {'آيَة':'Ayet, işaret','عَلِمَ':'Bilmek','آتَى':'Vermek','رَأَى':'Görmek','سَبِيل':'Yol','كَذَّبَ':'Yalanlamak','أَمْر':'İş, emir','اتَّقَى':'Sakınmak, korunmak','فَعَلَ':'Yapmak','مَثَل':'Örnek, misal','اتَّبَعَ':'Uymak, takip etmek','هَدَى':'Yol göstermek','سَأَلَ':'Sormak, istemek','وَجَدَ':'Bulmak','أَجْر':'Karşılık, ecir','عِلْم':'Bilgi','أَكَلَ':'Yemek','قَوْل':'Söz','دِين':'Din, hesap','غَفَرَ':'Bağışlamak','مَاء':'Su','ماء':'Su','أَخَذَ':'Almak','أَهْل':'Aile, halk','عَالَم':'Âlem','عالَم':'Âlem','قَوْم':'Topluluk, kavim','سَمِعَ':'İşitmek','بَعَثَ':'Göndermek, diriltmek','جَزَى':'Karşılık vermek','حَياة':'Hayat','مَوْت':'Ölüm'};
 function glossFor(mode,value,mealData){
   if(mode==='meal'||mode==='meal-prefix')return{label:value,kind:'Türkçe meal'};
   if(mode==='lemma'&&lemmaGloss[value])return{label:lemmaGloss[value],kind:'Türkçe sözlük karşılıkları'};
   const known=DICT.find(x=>x[1]===mode&&x[2]===value);
   if(known)return{label:known[0],kind:'Tanımlı Türkçe kavram'};
   if(mode==='root'){let match=mealData?.glosses?.find(x=>x[0]===value);return match?.[1]?.[0]?.[0]?{label:match[1][0][0],kind:'Kök açıklaması örneği'}:null}
   if(mode==='lemma'||mode==='surface'){let match=mealData?.unitGlosses?.[mode]?.[value];return match?{label:match,kind:'Mevcut ayet açıklamasındaki karşılık örneği'}:null}
   return null;
 }
 function candidateRoots(query,mealData){return (mealData?.glosses||[]).flatMap(([root,glosses])=>{const matches=glosses.filter(([g,n])=>trRanges(g,query).length);return matches.length?[{root,gloss:matches[0][0],n:matches.reduce((t,v)=>t+v[1],0)}]:[]}).sort((a,b)=>b.n-a.n).slice(0,10)}
 return {d,T,V,vals,search,resolve,related,compare,equalPairs,frequencyGroups,repeatedPhrases,sameFrequency,glossFor,rootStats,lemmaStats,candidateRoots};
}
g.Kesif={create,strip,DICT};
if(typeof module!=="undefined")module.exports=g.Kesif;
})(typeof globalThis!=="undefined"?globalThis:window);
