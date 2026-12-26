(function(g){
"use strict";
const strip=s=>String(s).normalize("NFC").replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g,"").replace(/ٱ/g,"ا");
const normTR=s=>String(s).toLocaleLowerCase("tr-TR").trim();
const DICT=[
["Namaz / salât","lemma","صَلاة"],["Namaz ve salât kökü (صلو)","root","صلو"],["Namaz ile ilişkili diğer kök (صلي)","root","صلي"],
["Sabır","root","صبر"],["Şükür","root","شكر"],["Rahmet","root","رحم"],["Adalet","root","عدل"],["Zulüm","root","ظلم"],["Dua","root","دعو"],["Bağışlanma","root","غفر"],["İman","root","أمن"],["İnfak","root","نفق"],["Zekât","lemma","زَكاة"],["Dünya","lemma","دُنْيا"],["Ahir / son (tüm lemma kullanımları)","lemma","آخِر"],["Melek","lemma","مَلَك"],["Şeytan","lemma","شَيْطان"],["Hayat","lemma","حَياة"],["Ölüm","lemma","مَوْت"],["Gün","lemma","يَوْم"],["Ay (takvim)","lemma","شَهْر"],["Erkek / adam","lemma","رَجُل"],["Allah","lemma","اللَّه"],["Tesbih","root","سبح"],["Hamd","root","حمد"],["Secde","root","سجد"],["Rükû","root","ركع"],["Kıyam / ikame","root","قوم"],["Tövbe","root","توب"],["Tevekkül","root","وكل"],["Tevhit / bir","root","وحد"],["İlim","root","علم"],["Hidayet","root","هدي"],["Hak","root","حقق"],["Hakikat / gerçek","root","حقق"],["Doğruluk","root","صدق"],["Yalan","root","كذب"],["Cennet / bahçe kökü","root","جنن"],["Ateş","lemma","نار"],["Nimet","root","نعم"],["Rızık","root","رزق"],["Kalp","root","قلب"]];
function create(d){
 const T=d.tokens,V=d.verses;
 const idx={root:1,lemma:2,surface:0};const vals={};for(const mode in idx) vals[mode]=new Set(T.map(t=>t[idx[mode]]).filter(Boolean));
 const rootStats=new Map(); const lemmaStats=new Map();
 V.forEach(([s,a,ids],vi)=>{for(const id of ids){const t=T[id]; for(const [k,map] of [[t[1],rootStats],[t[2],lemmaStats]]){if(!k)continue;let v=map.get(k);if(!v)map.set(k,v={n:0,verses:new Set()});v.n++;v.verses.add(vi)}}});
 function resolve(q,mode,exact=false){
   q=q.trim();const entry=DICT.find(x=>normTR(x[0])===normTR(q)||normTR(x[0].split(" / ")[0])===normTR(q));
   if(entry){mode=entry[1];q=entry[2];exact=true}
   if(mode==="phrase")return{mode,q,forms:q.split(/\s+/).filter(Boolean),exact};
   if(mode==="prayer")return{mode,q,person:q,exact:true};
   const col=idx[mode]; if(col===undefined||!q)return{mode,q,values:[],exact};
   const set=vals[mode], values=exact?(set.has(q)?[q]:[]):Array.from(set).filter(v=>strip(v)===strip(q));
   return{mode,q,values,exact};
 }
 function search(q,mode,opts={}){
   const spec=resolve(q,mode,!!opts.exact);let n=0, results=[], bySurah={};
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
 function repeatedPhrases(length=5,min=3){
   if(!Number.isInteger(length)||length<2||length>8||!Number.isInteger(min)||min<2)return [];
   const map=new Map();
   for(const [s,a,ids] of V)for(let i=0;i<=ids.length-length;i++){
     const parts=ids.slice(i,i+length).map(j=>T[j][0]);const phrase=parts.join(' ');let row=map.get(phrase);if(!row)map.set(phrase,row={phrase,n:0,refs:new Set()});row.n++;row.refs.add(s+':'+a);
   }
   return Array.from(map.values()).filter(x=>x.n>=min&&x.refs.size>=2).sort((a,b)=>b.n-a.n||b.refs.size-a.refs.size||a.phrase.localeCompare(b.phrase));
 }
 return {d,T,V,vals,search,related,compare,equalPairs,repeatedPhrases,rootStats,lemmaStats};
}
g.Kesif={create,strip,DICT};
if(typeof module!=="undefined")module.exports=g.Kesif;
})(typeof globalThis!=="undefined"?globalThis:window);
