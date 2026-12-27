/* Kur'an Hayatımda — Öğrenme Merkezi. Runs locally using the original corpus and project content. */
(function(){
'use strict';
const L=$('learning'), nav=$('learning-nav'), out=$('learning-out');
const modules=[['connections','01','Ayet bağlantıları','Kur’an’ı Kur’an ile incele'],['map','02','Kavram haritası','Birlikte geçen kavramları keşfet'],['ask','03','Kur’an’a Sor','Türkçe sorulara kaynaklı araştırma'],['journey','04','Kelimenin anlamı','Kök ve sözlük biçimlerini karşılaştır'],['daily','05','Günlük öğrenme','Bir konu, ayetler ve mini sınav'],['notebook','06','Araştırma defteri','Ayetleri, konuları ve notları sakla']];
const refIndex=new Map(E.V.map(([s,a],i)=>[s+':'+a,i]));
const keyOf=v=>v.s+':'+v.a;
function verse(i,data){const [s,a,ids]=E.V[i];const [meal,status]=data.meals[i];return{s,a,ids,vi:i,meal,status,spans:[]}}
function refVerse(ref,data){const i=refIndex.get(ref);return i===undefined?null:verse(i,data)}
function refTitle(ref){const [s,a]=ref.split(':');return (E.d.names[s]||s)+' '+s+':'+a}
function card(v,heading='',detail=''){if(!v)return'';return '<div class="learn-verse">'+(heading?'<div class="learn-eyebrow">'+esc(heading)+'</div>':'')+renderVerse(v)+(detail?'<p class="learn-explanation"><strong>Bağlantı / açıklama (yorum)</strong><br>'+esc(detail)+'</p>':'')+'</div>'}
function empty(msg){return '<p class="note" role="status">'+esc(msg)+'</p>'}
const lab=(s)=>'<p class="muted">'+esc(s)+'</p>';
function buttons(a,attr){return '<div class="chips">'+a.map(([v,t])=>'<button class="chip" '+attr+'="'+esc(v)+'">'+esc(t)+'</button>').join('')+'</div>'}
let current='', viewSeq=0, topicPromise, dayOffset=0;
const lessons=[
{topic:'Sabır',refs:['2:153','2:45','94:6'],q:'Bakara 2:153’te yardım istemenin hangi iki yolu anılıyor?',a:['Sabır ve namaz','Mal ve mevki','Yalnızlık ve susmak'],correct:0,source:'2:153'},
{topic:'Şükür',refs:['14:7','2:152','31:14'],q:'Bakara 2:152 hangi davranışı nankörlükle karşılaştırır?',a:['Zenginlik','Şükür','Yolculuk'],correct:1,source:'2:152'},
{topic:'Tevekkül',refs:['3:159','65:3','39:36'],q:'Âl-i İmrân 3:159’da karar verdikten sonra ne yapılması söylenir?',a:['Karardan vazgeçmek','Kimseye danışmamak','Allah’a tevekkül etmek'],correct:2,source:'3:159'},
{topic:'Borç ve sorumluluk',refs:['2:282','2:283','2:280'],q:'Bakara 2:280’de darlık içindeki borçluya ne yapılması istenir?',a:['Mühlet vermek','Borcu gizlemek','Derhal tahsil etmek'],correct:0,source:'2:280'},
{topic:'Ticarette dürüstlük',refs:['4:29','83:1','2:188'],q:'Nisâ 4:29 ticarette hangi ilkeye dikkat çeker?',a:['Gizli fiyat','Karşılıklı rıza','Eksik tartı'],correct:1,source:'4:29'},
{topic:'Anne baba',refs:['17:23','17:24','31:14'],q:'İsrâ 17:23, yaşlanan anne babayla nasıl konuşulmasını ister?',a:['Onları azarlamak','Onlarla konuşmamak','Güzel ve saygın söz söylemek'],correct:2,source:'17:23'},
{topic:'Adalet',refs:['5:8','4:58','16:90'],q:'Mâide 5:8’de bir topluluğa duyulan kin konusunda ne söylenir?',a:['Adaletsizliğe sürüklememeli','Adaleti değiştirmeli','Şahitlikten vazgeçilmeli'],correct:0,source:'5:8'},
{topic:'İsraf',refs:['7:31','6:141','17:26'],q:'A‘râf 7:31 yiyip içerken neyi yapmamayı söyler?',a:['Şükretmek','İsraf etmek','Yemek'],correct:1,source:'7:31'},
{topic:'İnfak',refs:['2:261','2:3','8:3'],q:'Bakara 2:3’te infak hangi kaynaktan yapılır?',a:['Yalnız mirastan','Yalnız borçtan','Allah’ın verdiği rızıktan'],correct:2,source:'2:3'},
{topic:'Bağışlanma ve umut',refs:['39:53','3:159','49:12'],q:'Zümer 39:53’te kullara neyden ümit kesmemeleri söylenir?',a:['Allah’ın rahmetinden','Mallarından','Ticaretlerinden'],correct:0,source:'39:53'},
{topic:'Konuşma ve gıybet',refs:['49:12','17:23','2:83'],q:'Hucurât 49:12’de hangi davranışlardan kaçınılması istenir?',a:['İstişare ve şükür','Casusluk ve gıybet','Adalet ve şahitlik'],correct:1,source:'49:12'},
{topic:'Emanet',refs:['4:58','2:283','23:8'],q:'Nisâ 4:58 emanetler için hangi davranışı emreder?',a:['Gizlemek','Sahibini unutmak','Sahiplerine vermek'],correct:2,source:'4:58'}
];
function topics(){return topicPromise||(topicPromise=fetch('../data/topics.json').then(r=>{if(!r.ok)throw Error('Konu dizini yok');return r.json()}).catch(e=>{topicPromise=null;throw e}))}
const concepts={
 'rizik':['Rızık','root','رزق'],'infak':['İnfak','root','نفق'],'sukur':['Şükür','root','شكر'],'tevekkul':['Tevekkül','root','وكل'],'israf':['İsraf','root','سرف'],'sabir':['Sabır','root','صبر'],'dua':['Dua','root','دعو'],'adalet':['Adalet','root','عدل'],'rahmet':['Rahmet','root','رحم'],'ticaret':['Ticaret','root','تجر'],'zekat':['Zekât','lemma','زَكاة'],'iman':['İman','root','أمن']
};
const featuredMap={rizik:['infak','sukur','tevekkul','israf'],sabir:['sukur','dua','tevekkul','iman'],adalet:['ticaret','rahmet','iman','infak'],infak:['rizik','sukur','zekat','israf']};
const mapKeys=Object.keys(concepts);
const stop=new Set('ve ile bir bu şu o ne mi mı mu mü için gibi çok ama ben bana benim beni sen sana biz bize onu ona da de ki ya hem nasıl neden niye olur oldu olan var yok diye daha en hiç her şey şeyi zaman bunu şimdi artık kadar sonra önce ise ancak yani acaba lazım gerek istiyorum düşünüyorum yaşıyorum ediyorum yapıyorum olmalı mıyım miyim muyum müyüm kuran kur an kuranda kuranın ayet ayetler der diyor söylüyor söyler konuda konusunda hakkında allah allahtan rabbim bilgi bilgiye verir vermek hangi nedir olarak etmek etmeli gerekir yapmalıyım yapmalıyız yaptığım anlamı anlamına'.split(' '));
function norm(s){return String(s).toLocaleLowerCase('tr-TR').normalize('NFC').replace(/[âîû]/g,c=>({'â':'a','î':'i','û':'u'}[c])).replace(/[’']/g,'')}
function words(s){return norm(s).match(/[\p{L}\p{N}]+/gu)||[]}
function significant(s){return [...new Set(words(s).filter(x=>x.length>=3&&!stop.has(x)))].slice(0,12)}
function sameWord(t,a){if(t===a)return 2;if(a.length<4||t.length<4)return 0;const soft=x=>x.replace(/[çğşıöü]/g,c=>({'ç':'c','ğ':'g','ş':'s','ı':'i','ö':'o','ü':'u'}[c]));t=soft(t);a=soft(a);if(t===a)return 2;let ending={k:'g',p:'b',t:'d'};const f=ending[a.at(-1)]?a.slice(0,-1)+ending[a.at(-1)]:a;return t.startsWith(a)||t.startsWith(f)?1.1:0}
const curatedQuestion={
 borc:{refs:['2:282','2:280','2:283'],summary:'Vadeli borcun yazılması, darlık içindeki borçluya mühlet verilmesi ve yazı mümkün değilse güvence gibi düzenlemeler bu ayetlerde ele alınır.'},
 ticaret:{refs:['4:29','2:188','83:1','2:282'],summary:'Karşılıklı rıza, haksız kazançtan ve eksik ölçüp tartmaktan kaçınma, borcun yazılması gibi ilkeler ilgili ayetlerde yer alır.'},
 anne_baba:{refs:['17:23','17:24','31:14'],summary:'Anne babaya iyilik etmek, saygılı konuşmak ve şükretmekle ilgili ifadeler bu ayetlerde bulunur.'},
 rizik:{refs:['65:3','2:3','6:141'],summary:'Rızkın verilmesi, Allah’a tevekkül etme, verilen rızıktan paylaşma ve israftan kaçınma bu ayetlerde farklı bağlamlarda ele alınır.'},
 sabir:{refs:['2:153','2:45','94:6'],summary:'Sabır ve namazla yardım isteme, güçlükle beraber kolaylık vurgusu bu ayetlerde bulunur.'},
 sukur:{refs:['14:7','2:152','31:14'],summary:'Şükür ve nankörlük karşılaştırılır; Allah’a ve anne babaya şükretmeye dair öğütler yer alır.'},
 tevekkul:{refs:['3:159','65:3','39:36'],summary:'Danışıp karar verdikten sonra Allah’a güvenme ve O’nun yeterliliğine dair ifadeler bulunur.'},
 faiz:{refs:['2:275','2:278','2:279'],summary:'Alışverişle faizin ayrılması ve faizden vazgeçme çağrısı bu ayetlerde yer alır.'},
 adalet:{refs:['5:8','4:58','16:90'],summary:'Kin nedeniyle adaletten ayrılmamak, adaletli hükmetmek ve iyilik bu ayetlerde vurgulanır.'},
 israf:{refs:['7:31','6:141','17:26'],summary:'Yeme, içme ve hasat bağlamında israftan kaçınma, ihtiyaç sahiplerine haklarını verme gibi öğütler yer alır.'},
 sadaka:{refs:['2:261','2:3','8:3'],summary:'Verilen rızıktan paylaşma ve Allah yolunda infakla ilgili ifadeler bulunur.'},
 giybet:{refs:['49:12','49:11'],summary:'Gıybet, casusluk, kötü zannın yanı sıra alay ve kötü lakaplar konusunda uyarılar yer alır.'}
};

function rankQuestion(q,data,td){
 const terms=significant(q), nq=norm(q);if(!terms.length)return{hits:[],verses:[],terms};
 const scored=td.konular.map(t=>{let matches=[];let score=0;for(const a0 of t.anahtar){const a=norm(a0);if(a.includes(' ')){if(nq.includes(a)){matches.push(a0);score+=5}}else{const best=Math.max(0,...terms.map(v=>sameWord(v,a)));if(best){matches.push(a0);score+=best}}}return{t,score,matched:[...new Set(matches)]}}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 const hits=scored.slice(0,3), acc=new Map(), add=(i,p,reason)=>{if(i===undefined)return;const hit=acc.get(i)||{i,p:0,reasons:new Set()};hit.p+=p;hit.reasons.add(reason);acc.set(i,hit)};
 const direct=new Map();
 data.meals.forEach(([meal],i)=>{const ws=words(meal);const ms=terms.filter(term=>ws.some(w=>sameWord(w,term)));if(ms.length){direct.set(i,ms);add(i,ms.length*5+(ms.length===terms.length?2:0),'Mealde eşleşen ifadeler: '+ms.join(', '))}});
 for(const h of hits){const best=h.t.ayetler[0]?.[2]||1;for(const [s,a,p] of h.t.ayetler){const i=refIndex.get(s+':'+a);add(i,(h.score/(hits[0]?.score||1))*7*(p/best),'Konu dizini: '+h.t.ad)}}
 // Curated sources only for clear top topic; show separate explanation when activated.
 const top=hits[0], curated=top&&curatedQuestion[top.t.id]&&(!hits[1]||top.score>=hits[1].score)?curatedQuestion[top.t.id]:null;
 if(curated)curated.refs.forEach((ref,i)=>add(refIndex.get(ref),40-i,'Konuyla ilgili temel kaynak ayet'));
 const rows=[...acc.values()].sort((a,b)=>b.p-a.p||a.i-b.i).slice(0,10);return{hits,verses:rows,terms,curated};
}
function initSub(id,opts={}){
 const m=modules.find(x=>x[0]===id);if(!m)return;
 const old=current;current=id;out.onclick=null;if(old&&old!==id)animateNavigation(out,modules.findIndex(x=>x[0]===id)>modules.findIndex(x=>x[0]===old)?1:-1);
 nav.querySelectorAll('[data-learn-tab]').forEach(b=>{let active=b.dataset.learnTab===id;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
 const seq=++viewSeq;
 out.innerHTML='<div class="panel"><h2>'+esc(m[2])+'</h2><p class="muted" role="status">Yükleniyor…</p></div>';
 switch(id){
 case 'connections':connections(opts,seq);break;
 case 'map':mapView(opts,seq);break;
 case 'ask':askView(opts,seq);break;
 case 'journey':journeyView(opts,seq);break;
 case 'daily':dailyView(seq);break;
 case 'notebook':notebookView(opts,seq);break;
 }
}
function openLearning(id='connections',opts={}){
 tab('learning');initSub(id,opts);L.scrollIntoView({block:'start',behavior:'auto'});
}
function currentSeq(seq){return seq===viewSeq;}
function handleLoadError(target,seq){if(currentSeq(seq))target.innerHTML=empty('Veri yüklenemedi. İnternet bağlantınızı kontrol edip yeniden deneyin.')}
nav.innerHTML=modules.map(([id,n,name,desc])=>'<button class="learn-nav-card" data-learn-tab="'+id+'" aria-pressed="false"><span class="learn-number">'+n+'</span><strong>'+esc(name)+'</strong><small>'+esc(desc)+'</small></button>').join('');
nav.onclick=e=>{const b=e.target.closest('[data-learn-tab]');if(b)initSub(b.dataset.learnTab)};
function connections(opts,seq){
 out.innerHTML='<div class="panel"><h2>Kur’an’ı Kur’an ile incele</h2><p class="muted">Bir ayetin diğer ayetlerle ilişkisini kaynaklarından inceleyin; açıklamalar ilahi metin değil, yorumdur.</p><form id="conn-form" class="row"><label>Sure<select id="conn-s">'+surahOptions+'</select></label><label>Ayet<select id="conn-a"></select></label><button>Bağlantıları göster</button></form><div class="chips" id="conn-examples">'+[['2:3','Rızık ve infak'],['2:282','Borç'],['17:23','Anne baba'],['2:153','Sabır']].map(([r,l])=>'<button class="chip" data-conn-ref="'+r+'">'+l+'</button>').join('')+'</div></div><div id="conn-out" aria-live="polite"></div>';
 const refresh=()=>{const s=Number($('conn-s').value);$('conn-a').innerHTML=E.V.filter(x=>x[0]===s).map(x=>'<option value="'+x[1]+'">'+x[1]+'. ayet</option>').join('')};
 $('conn-s').onchange=refresh;
 const ref=refIndex.has(opts.ref)?opts.ref:'2:3';
 const setRef=(r)=>{const[s,a]=r.split(':');$('conn-s').value=s;refresh();$('conn-a').value=a;showConn(r)};
 $('conn-form').onsubmit=e=>{e.preventDefault();showConn($('conn-s').value+':'+$('conn-a').value)};
 $('conn-examples').onclick=e=>{const b=e.target.closest('[data-conn-ref]');if(b)setRef(b.dataset.connRef)};
 let request=0;
 async function showConn(ref){const n=++request,t=$('conn-out');t.innerHTML='<div class="panel muted">Kaynak ayetler yükleniyor…</div>';
 try{
 const [data,content]=await Promise.all([loadMeal(),fetch('../content/'+ref.replace(':','/')+'.json').then(r=>{if(!r.ok)throw Error('Ayet açıklaması yüklenemedi');return r.json()}).catch(()=>null)]);
 if(!currentSeq(seq)||request!==n)return;const v=refVerse(ref,data);if(!v){t.innerHTML=empty('Ayet bulunamadı.');return}
 const cross=(content?.kuraniKurana||[]).filter(x=>x.ref!==ref&&refIndex.has(x.ref));const seen=new Set([ref,...cross.map(x=>x.ref)]);
 let rows=[];
 if(cross.length)rows=cross.filter((x,i)=>cross.findIndex(y=>y.ref===x.ref)===i).map(x=>card(refVerse(x.ref,data),'Mevcut ayet açıklamasındaki bağlantı · '+(content.durum==='incelendi'?'İncelendi':'Taslak'),x.baglanti));
 const roots=new Set(v.ids.map(id=>E.T[id][1]).filter(Boolean));const candidates=new Map();
 for(const root of roots){const stats=E.rootStats.get(root);if(!stats)continue;const weight=1/Math.log2(stats.verses.size+2);for(const i of stats.verses){const [s,a]=E.V[i];if(seen.has(s+':'+a))continue;const x=candidates.get(i)||{i,roots:[],p:0};x.roots.push(root);x.p+=weight;candidates.set(i,x)}}
 const similar=[...candidates.values()].filter(x=>x.roots.length>=2).sort((a,b)=>b.p-a.p||b.roots.length-a.roots.length||a.i-b.i).slice(0,4);
 t.innerHTML='<div class="panel"><h3>Merkez ayet</h3>'+card(v)+'</div><div class="panel"><h3>Açıklamada belirtilen ayet bağlantıları ('+rows.length+')</h3>'+lab('Türkçe mealler mevcut proje metninden alınır. Açıklama ve bağlam bağlantıları yorum niteliğindedir.')+(rows.join('')||empty('Bu ayet için kaynak açıklama bağlantısı bulunamadı. Aşağıdaki dilsel adaylara bakabilirsiniz.'))+'</div><div class="panel"><h3>Ortak kökten gelen diğer ayetler</h3>'+lab('Otomatik dilsel adaylar: ortak kökler, anlamın aynı olduğunu veya bir ayetin diğerini açıkladığını tek başına göstermez.')+(similar.map(x=>card(verse(x.i,data),'Ortak '+x.roots.length+' kök: '+x.roots.map(root=>((E.glossFor('root',root,data)?.label||root)+' ('+root+')')).join(' · '))).join('')||empty('En az iki ortak köklü ek aday yok.'))+'</div>';
 }catch(e){if(request===n)handleLoadError(t,seq)}}
 setRef(ref);
}
const resultCache=new Map();function result(mode,q){const key=mode+':'+q;if(!resultCache.has(key)){if(resultCache.size>=80)resultCache.delete(resultCache.keys().next().value);resultCache.set(key,E.search(q,mode,{exact:true}))}return resultCache.get(key)}
function rootLabel(root,data){return E.glossFor('root',root,data)?.label||root}
function mapView(opts,seq){
 out.innerHTML='<div class="panel"><h2>Kavram haritası</h2><p class="muted">Bir kavramı merkeze alın. Çizgiler seçilen Arapça kelime veya kökle aynı ayette geçen öğeleri gösterir. Üzerinde “konu önerisi” yazan kutularda ortak kök ayeti bulunmasa da ilgili tema araştırılabilir; anlam ilişkisi kanıtlanmış değildir.</p><form class="row" id="map-form"><label class="q">Türkçe kavram veya Arapça kök<input id="map-q" list="suggestions" placeholder="Örn. Rızık"></label><button>Haritayı çıkar</button></form>'+buttons([['Rızık','Rızık'],['Sabır','Sabır'],['Adalet','Adalet'],['İnfak','İnfak'],['Ticaret','Ticaret']],'data-map-query')+'</div><div id="map-out" aria-live="polite"></div>';
 let request=0;
 const run=async(q)=>{const n=++request,t=$('map-out');q=q.trim();if(!q){t.innerHTML=empty('Bir kavram yazın.');return}$('map-q').value=q;t.innerHTML='<div class="panel muted">Kavram bağlantıları taranıyor…</div>';
 try{const data=await loadMeal();if(!currentSeq(seq)||request!==n)return;
 const key=mapKeys.find(k=>norm(concepts[k][0])===norm(q));
 let r=key?result(concepts[key][1],concepts[key][2]):await searchTerm(q,'auto');
 if(!currentSeq(seq)||request!==n)return;
 if(r.spec.mode.startsWith('meal')){
 const candidates=E.candidateRoots(q,data);
 if(candidates.length){t.innerHTML='<div class="panel"><h3>Bir Arapça kök seçin</h3>'+lab('Türkçe açıklamalarda bulunan adaylar. Kökü seçerek haritayı çıkarın.')+buttons(candidates.map(x=>[x.root,x.gloss+' · '+x.root]),'data-map-query')+'</div>';return}
 t.innerHTML=empty('Arapça kök veya sözlük biçimi bulunamadı. Bilinen bir kavram ya da Arapça kök seçin.');return}
 if(!r.n){t.innerHTML=empty('Bu kavram için eşleşme yok.');return}
 const rr=new Map(r.results.map(x=>[x.vi,x]));
 let edges=[];
 const add=(label,mode,value,featured=false)=>{const other=result(mode,value),shared=other.results.filter(v=>rr.has(v.vi)).map(v=>v.vi);if(other.n&&!edges.some(e=>e.mode===mode&&e.value===value)&&(shared.length||featured))edges.push({label,mode,value,shared,total:other.results.length,featured})};
 for(const k of featuredMap[key]||[]){let x=concepts[k];add(x[0],x[1],x[2],true)}
 for(const rel of E.related(r,7)){if(edges.length>=7)break;add(rootLabel(rel.root,data),'root',rel.root)}
 if(!edges.length){t.innerHTML='<div class="panel"><h3>'+esc(q)+'</h3>'+empty('Bu sayım için haritada gösterilecek ortak ayetli kök bulunmadı.')+'</div>';return}
 let layout='<div class="learn-map-center"><span class="learn-eyebrow">Merkez kavram</span><strong>'+esc(q)+'</strong><span>'+nf(r.results.length)+' ayet · '+esc(labels[r.spec.mode])+'</span></div><div class="learn-map-lines" aria-hidden="true"></div><div class="learn-map-grid">'+edges.map((x,i)=>'<button class="learn-map-node" data-edge="'+i+'" aria-pressed="false"><span lang="ar" dir="rtl" class="word-ar">'+esc(x.value)+'</span><strong>'+esc(x.label)+'</strong><span>'+nf(x.shared.length)+' ortak ayet</span><small>'+nf(x.total)+' toplam ayet'+(!x.shared.length?' · Konu önerisi':'')+'</small></button>').join('')+'</div>';
 t.innerHTML='<div class="panel"><h3>Bağlantı haritası</h3>'+lab('Her kutuya dokunarak ortak ayetleri ve eşleşen kelimeleri inceleyin.')+'<div class="learn-map">'+layout+'</div></div><div id="map-evidence"></div>';
 function evidence(i){const x=edges[i];if(!x)return;t.querySelectorAll('[data-edge]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.edge)===i)));let shown=4;
 if(!x.shared.length){const refs=(key==='rizik'&&x.value==='سرف')?['6:141','7:31','17:26'].filter(ref=>refIndex.has(ref)).map(ref=>refIndex.get(ref)):result(x.mode,x.value).results.slice(0,4).map(v=>v.vi);
 $('map-evidence').innerHTML='<div class="panel"><h3>'+esc(q)+' ↔ '+esc(x.label)+'</h3>'+empty('Seçilen iki Arapça kök / sözlük biçimi aynı ayette birlikte bulunmadı. Bu, tematik bir araştırma önerisidir; aşağıdaki ayetler ortak kök sonucu değildir.')+'<div class="chips"><button class="chip" data-map-query="'+esc(x.value)+'">Bu kavramı merkeze al</button></div>'+refs.map(vi=>card(verse(vi,data),'Konu önerisi için kaynak ayet')).join('')+'</div>';return}
 
 const draw=()=>{$('map-evidence').innerHTML='<div class="panel"><h3>'+esc(q)+' ↔ '+esc(x.label)+'</h3><p class="muted">'+nf(x.shared.length)+' ortak ayet · '+nf(x.total)+' ilgili kavramın toplam ayeti. Her ayet bir kez sayılır.</p><div class="chips"><button class="chip" data-map-query="'+esc(x.value)+'">Bu kavramı merkeze al</button></div>'+x.shared.slice(0,shown).map(vi=>{
 const v=verse(vi,data),a=rr.get(vi),b=result(x.mode,x.value).results.find(v=>v.vi===vi);v.spans=[...a.spans,...(b?.spans||[])];return card(v,'Ortak kaynak ayet')}).join('')+(shown<x.shared.length?'<button class="secondary" id="map-more">Daha fazla ortak ayet</button>':'')+'</div>';if($('map-more'))$('map-more').onclick=()=>{shown+=10;draw()}};draw()}
 t.querySelectorAll('[data-edge]').forEach(b=>b.onclick=()=>evidence(Number(b.dataset.edge)));evidence(0);
 }catch(e){if(request===n)handleLoadError(t,seq)}};
 $('map-form').onsubmit=e=>{e.preventDefault();run($('map-q').value)};
 out.onclick=e=>{const b=e.target.closest('[data-map-query]');if(b)run(b.dataset.mapQuery)};
 run(opts.query||'Rızık');
}
function askView(opts,seq){
 out.innerHTML='<div class="panel"><h2>Kur’an’a Sor</h2><p class="muted">Türkçe bir soru yazın. Cihazda çalışan konu ve meal dizini, kaynağını gösteren ayetleri sıralar; bu bir canlı yapay zekâ sohbeti veya dinî fetva değildir.</p><form id="learn-ask-form" class="row"><label class="q">Sorunuz<input id="learn-question" placeholder="Örn. Ticarette hangi kurallar var?" maxlength="240"></label><button>Kaynak ayetleri bul</button></form>'+buttons([['Allah borç konusunda ne söylüyor?','Borç hakkında'],['Ticarette hangi kurallar var?','Ticaret hakkında'],['Anne babama nasıl davranmalıyım?','Anne baba hakkında'],['Zor bir dönemden geçiyorum, sabır nedir?','Sabır hakkında']],'data-ask-query')+'</div><div id="ask-out" aria-live="polite"></div>';
 let request=0;
 const run=async q=>{const n=++request,t=$('ask-out');q=q.trim();$('learn-question').value=q;if(q.length<3){t.innerHTML=empty('Sorunuzu birkaç kelimeyle yazın.');return}t.innerHTML='<div class="panel muted">Kaynaklar aranıyor…</div>';
 try{const[data,td]=await Promise.all([loadMeal(),topics()]);if(!currentSeq(seq)||n!==request)return;
 const r=rankQuestion(q,data,td);
 if(!r.verses.length){t.innerHTML=empty('Bu soruyla güvenilir bir konu veya meal eşleşmesi bulunamadı. Daha kısa ve somut bir kavramla yeniden deneyin.');return}
 const curated=r.curated&&r.curated.refs.every(x=>refIndex.has(x));
 t.innerHTML='<div class="panel"><h3>Araştırma sonucu</h3><p><strong>'+esc(q)+'</strong></p>'+lab('Aranan kavramlar: '+r.terms.join(' · '))+(r.hits.length?'<div class="chips">'+r.hits.map(x=>'<span class="smallstat">'+esc(x.t.ad)+'</span>').join('')+'</div>':'')+(curated?'<div class="learn-explanation"><div class="learn-eyebrow">Kısa açıklama · hazır araştırma özeti (yorum, ayet metni değil)</div><p>'+esc(r.curated.summary)+'</p><p class="muted">Dayanak: '+r.curated.refs.map(x=>esc(refTitle(x))).join(' · ')+'</p></div>':empty('Sorunuza özel yeni yorum üretilmedi. Aşağıdaki kaynak ayetleri ve mevcut açıklamalarını karşılaştırarak değerlendirin.'))+'</div><div id="ask-context"></div><div class="panel"><h3>Kaynak ayetler</h3>'+r.verses.map(x=>card(verse(x.i,data),[...x.reasons].join(' · '))).join('')+'</div>';
 // For a general natural-language question, only quote a pre-existing explanation tied to its source verse.
 if(!curated){
 const top=r.verses[0],v=verse(top.i,data);
 try{const res=await fetch('../content/'+v.s+'/'+v.a+'.json');if(res.ok){const c=await res.json();if(currentSeq(seq)&&n===request&&Array.isArray(c.neAnlatiyor)&&c.neAnlatiyor[0]){
 $('ask-context').innerHTML='<div class="panel"><h3>İlk kaynak ayetin mevcut açıklaması</h3><div class="learn-explanation"><div class="learn-eyebrow">Ayet yorumu · '+(c.durum==='incelendi'?'İncelendi':'Yapay zekâ destekli taslak')+'</div><p>'+esc(c.neAnlatiyor[0])+'</p><p class="muted">Kaynak: '+esc(title(v))+' · Bu, soruya özel oluşturulmuş bir cevap değildir.</p><a href="../#/sure/'+v.s+'/'+v.a+'">Ayetin tamamını incele</a></div></div>'
 }}}catch{}
 }
 }catch(e){if(n===request)handleLoadError(t,seq)}};
 $('learn-ask-form').onsubmit=e=>{e.preventDefault();run($('learn-question').value)};
 out.onclick=e=>{const b=e.target.closest('[data-ask-query]');if(b)run(b.dataset.askQuery)};
 if(opts.query)run(opts.query);
}
function journeyView(opts,seq){
 out.innerHTML='<div class="panel"><h2>Kelimenin anlam yolculuğu</h2><p class="muted">Aynı kökün farklı sözlük biçimlerine ve gerçek ayetlerdeki kullanım örneklerine bakın. Bir kökün bütün türevleri aynı anlama gelmez.</p><form id="journey-form" class="row"><label class="q">Türkçe kelime veya Arapça kök<input id="journey-q" list="suggestions" placeholder="Örn. İnfak"></label><button>İncele</button></form>'+buttons([['İnfak','İnfak'],['Rahmet','Rahmet'],['İlim','İlim'],['Sabır','Sabır']],'data-journey-query')+'</div><div id="journey-out" aria-live="polite"></div>';
 let request=0;
 const run=async q=>{const n=++request,t=$('journey-out');q=q.trim();$('journey-q').value=q;if(!q){t.innerHTML=empty('Bir kelime yazın.');return}t.innerHTML='<div class="panel muted">Kelime biçimleri inceleniyor…</div>';
 try{const data=await loadMeal();if(!currentSeq(seq)||n!==request)return;let r=await searchTerm(q,'auto');if(!currentSeq(seq)||n!==request)return;
 let roots=new Set();if(r.spec.mode==='root')for(const x of r.spec.values||[])roots.add(x);else if(!r.spec.mode.startsWith('meal'))for(const v of r.results)for(const [a,b] of v.spans)for(let i=a;i<=b;i++){const root=E.T[v.ids[i]][1];if(root)roots.add(root)}
 if(!roots.size){const candidates=E.candidateRoots(q,data);if(candidates.length){t.innerHTML='<div class="panel"><h3>Arapça kök adayları</h3>'+lab('Mevcut kelime açıklamasındaki karşılıklardan bulunan adaylardan birini seçin.')+buttons(candidates.map(x=>[x.root,x.gloss+' · '+x.root]),'data-journey-query')+'</div>';return}t.innerHTML=empty('Bu kelimeden Arapça köke güvenli bağlantı kurulamadı. Arapça kök veya tanımlı bir kavram deneyin.');return}
 if(roots.size>1){t.innerHTML='<div class="panel"><h3>Bir kök seçin</h3>'+lab('Bu kelime farklı köklerle ilişkilendirilebiliyor. Hangi aileyi araştırmak istersiniz?')+buttons([...roots].map(x=>[x,rootLabel(x,data)+' · '+x]),'data-journey-query')+'</div>';return}
 const root=[...roots][0],family=result('root',root);const groups=new Map();
 for(const v of family.results)for(const [a] of v.spans){const token=E.T[v.ids[a]],lemma=token[2]||token[0];let g=groups.get(lemma)||{lemma,mode:token[2]?'lemma':'surface',n:0,forms:new Set(),refs:new Map()};g.n++;g.forms.add(token[0]);if(!g.refs.has(v.vi))g.refs.set(v.vi,{spans:[],forms:new Set()});const hit=g.refs.get(v.vi);hit.spans.push([a,a]);hit.forms.add(token[0]);groups.set(lemma,g)}
 const ordered=[...groups.values()].sort((a,b)=>b.n-a.n||a.lemma.localeCompare(b.lemma));
 const glosses=data.glosses?.find(x=>x[0]===root)?.[1]?.map(x=>x[0])||[];
 t.innerHTML='<div class="panel"><h3>'+esc(q)+' — kök ailesi <b lang="ar" dir="rtl">'+esc(root)+'</b></h3><p><strong>'+nf(family.n)+' kelime kullanımı</strong> · '+nf(family.results.length)+' farklı ayet · '+ordered.length+' sözlük/yazım grubu</p>'+lab('Mevcut kök açıklaması örnekleri: '+(glosses.slice(0,8).join(' · ')||'Türkçe açıklama bulunamadı'))+'<div class="learn-lemma-grid">'+ordered.map((g,i)=>'<button class="learn-map-node" data-lemma="'+i+'" aria-pressed="false"><span class="word-ar" lang="ar" dir="rtl">'+esc(g.lemma)+'</span><strong>'+esc(E.glossFor(g.mode,g.lemma,data)?.label||'Türkçe karşılık örneği yok')+'</strong><span>'+nf(g.n)+' aile içi kullanım</span><small>'+nf(g.refs.size)+' ayet · '+(g.mode==='lemma'?'sözlük biçimi':'yazılı biçim')+'</small></button>').join('')+'</div></div><div id="journey-examples"></div>';
 function details(i){const g=ordered[i];if(!g)return;let shown=4;t.querySelectorAll('[data-lemma]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.lemma)===i)));const refs=[...g.refs];
 function draw(){ $('journey-examples').innerHTML='<div class="panel"><h3><span lang="ar" dir="rtl">'+esc(g.lemma)+'</span> · '+esc(E.glossFor(g.mode,g.lemma,data)?.label||'Kullanım örnekleri')+'</h3>'+lab('Yazılı biçimler: '+[...g.forms].slice(0,15).join(' · '))+lab('Ayet içindeki ilgili sözcük vurgulanır. Türkçe karşılıklar örnektir; bağlamı bütün ayetle okuyun.')+refs.slice(0,shown).map(([vi,hit])=>{const v=verse(vi,data);v.spans=hit.spans;return card(v,'Ayet içindeki biçim: '+[...hit.forms].join(' · '))}).join('')+(shown<refs.length?'<button id="journey-more" class="secondary">Daha fazla kullanım</button>':'')+'</div>';if($('journey-more'))$('journey-more').onclick=()=>{shown+=10;draw()}}draw()}
 t.querySelectorAll('[data-lemma]').forEach(b=>b.onclick=()=>details(Number(b.dataset.lemma)));details(0)
 }catch(e){if(n===request)handleLoadError(t,seq)}};
 $('journey-form').onsubmit=e=>{e.preventDefault();run($('journey-q').value)};out.onclick=e=>{const b=e.target.closest('[data-journey-query]');if(b)run(b.dataset.journeyQuery)};
 run(opts.query||'İnfak');
}
const DAYKEY='kh:learn-days:v1', BOOKKEY='kh:learn-book:v1';
function loadLocal(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
function saveLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
function dayNumber(offset){const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)+offset}
function dailyView(seq){
 const day=dayNumber(dayOffset),lesson=lessons[((day%lessons.length)+lessons.length)%lessons.length],date=new Date(day*86400000),dateLabel=new Intl.DateTimeFormat('tr-TR',{dateStyle:'long',timeZone:'UTC'}).format(date);
 out.innerHTML='<div class="panel"><div class="learn-eyebrow">'+esc(dateLabel)+'</div><h2>Günlük öğrenme: '+esc(lesson.topic)+'</h2><p class="muted">12 kaynaklı mini dersten her gün biri gösterilir. Önce ayetleri okuyun, ardından kaynak ayetin metninden cevaplanabilen kısa soruyu çözün.</p><div class="learn-actions"><button class="secondary" id="daily-prev">‹ Önceki gün</button><button class="secondary" id="daily-today">Bugün</button><button class="secondary" id="daily-next">Sonraki gün ›</button></div></div><div id="daily-out" aria-live="polite"></div>';
 $('daily-prev').onclick=()=>{dayOffset--;initSub('daily')};$('daily-today').onclick=()=>{dayOffset=0;initSub('daily')};$('daily-next').onclick=()=>{dayOffset++;initSub('daily')};
 loadMeal().then(data=>{if(!currentSeq(seq))return;const t=$('daily-out');let completed=loadLocal(DAYKEY,{});if(!completed||typeof completed!=='object'||Array.isArray(completed))completed={};
 let selected=Number.isInteger(completed[day])?completed[day]:null;
 const src=refVerse(lesson.source,data);
 t.innerHTML='<div class="panel"><h3>Bugünün kaynak ayetleri</h3>'+lesson.refs.map(r=>card(refVerse(r,data))).join('')+'</div><div class="panel" id="lesson-quiz"><h3>Mini sınav</h3><p>'+esc(lesson.q)+'</p><div class="quiz-choices">'+lesson.a.map((answer,i)=>'<button class="secondary" data-quiz="'+i+'" aria-pressed="false">'+esc(answer)+'</button>').join('')+'</div><div id="quiz-feedback" aria-live="polite"></div><button id="quiz-retry" class="chip" hidden>Tekrar dene</button></div>';
 function answer(i){selected=i;completed[day]=i;const keys=Object.keys(completed).sort((a,b)=>Number(b)-Number(a));keys.slice(370).forEach(k=>delete completed[k]);const saved=saveLocal(DAYKEY,completed);showFeedback(saved)}
 function showFeedback(saved=true){const feedback=$('quiz-feedback');t.querySelectorAll('[data-quiz]').forEach(b=>{const i=Number(b.dataset.quiz);b.setAttribute('aria-pressed',String(i===selected));b.disabled=selected!==null;b.classList.toggle('correct',selected!==null&&i===lesson.correct);b.classList.toggle('incorrect',selected===i&&i!==lesson.correct)});$('quiz-retry').hidden=selected===null;if(selected===null){feedback.textContent='';return}feedback.innerHTML='<div class="note"><strong>'+ (selected===lesson.correct?'Doğru cevap!':'Cevap: '+esc(lesson.a[lesson.correct]))+'</strong><p>Kaynak: '+esc(refTitle(lesson.source))+'</p><p>'+esc(src?.meal||'')+'</p><p class="muted">'+(src?.status==='incelendi'?'İncelendi':'Yapay zekâ destekli taslak meal')+'</p>'+(!saved?'<p>Yanıt bu cihazda saklanamadı.</p>':'')+'</div>'}
 t.querySelectorAll('[data-quiz]').forEach(b=>b.onclick=()=>answer(Number(b.dataset.quiz)));$('quiz-retry').onclick=()=>{delete completed[day];saveLocal(DAYKEY,completed);selected=null;showFeedback()};showFeedback();
 }).catch(()=>handleLoadError($('daily-out'),seq));
}

function validBook(raw){
 if(!raw||!Array.isArray(raw.folders)||!Array.isArray(raw.entries))return null;
 const folders=[...new Set(['Genel',...raw.folders.filter(x=>typeof x==='string').map(x=>x.trim().slice(0,60)).filter(Boolean)])].slice(0,100), entries=[];
 for(const x of raw.entries){if(!x||typeof x!=='object'||!refIndex.has(String(x.ref))||!folders.includes(x.folder)||typeof x.note!=='string')continue;if(!entries.some(y=>y.ref===x.ref&&y.folder===x.folder))entries.push({ref:String(x.ref),folder:x.folder,note:x.note.slice(0,4000)});if(entries.length>=3000)break}
 return{folders,entries}
}
function readBook(){return validBook(loadLocal(BOOKKEY,{folders:['Genel'],entries:[]}))||{folders:['Genel'],entries:[]}}
function notebookView(opts,seq){
 let book=readBook(),selected=book.folders.includes(opts.folder)?opts.folder:'Genel',message='';
 const incoming=refIndex.has(opts.ref)?opts.ref:null;
 out.innerHTML='<div class="panel"><h2>Araştırma defteri</h2><p class="muted">Kendi konu klasörlerinizi ve araştırma notlarınızı oluşturun. Veriler yalnızca bu tarayıcıda saklanır; yedek indirerek başka cihaza aktarabilirsiniz. Tarayıcı verisi silinirse defter silinebilir.</p><form id="book-folder-form" class="row"><label class="q">Yeni konu klasörü<input id="book-folder-name" maxlength="60" placeholder="Örn. Ticaret araştırmam"></label><button>Klasör oluştur</button></form><label style="margin-top:12px">Klasör seç<select id="book-folder"></select></label><div class="learn-actions"><button class="secondary" id="book-export">Yedeği indir</button><label class="book-import">Yedekten birleştir<input type="file" id="book-import" accept=".json,application/json"></label></div><p class="muted" id="book-status" role="status"></p></div><div class="panel"><h3>Ayet kaydet</h3><form id="book-add-form"><label>Ayet (sure:ayet)<input id="book-ref" value="'+esc(incoming||'')+'" placeholder="Örn. 2:282"></label><label>Notunuz (isteğe bağlı)<textarea id="book-note" maxlength="4000" rows="3" placeholder="Bu ayetten ne öğrendiniz?"></textarea></label><button>Deftere kaydet</button></form></div><div id="book-list"></div>';
 const status=(s)=>{$('book-status').textContent=s;};
 function save(){if(!saveLocal(BOOKKEY,book)){status('Defter cihazda saklanamadı. Tarayıcı depolamasını kontrol edin.');return false}return true}
 function folderOptions(){$('book-folder').innerHTML=book.folders.map(f=>'<option value="'+esc(f)+'">'+esc(f)+'</option>').join('');$('book-folder').value=selected}
 const list=$('book-list');let drawSeq=0;
 async function draw(){const n=++drawSeq;folderOptions();const a=book.entries.filter(x=>x.folder===selected);list.innerHTML='<div class="panel"><h3>'+esc(selected)+' · '+a.length+' ayet</h3>'+(a.length?'<p class="muted">Ayetler yükleniyor…</p>':empty('Bu klasöre henüz ayet kaydedilmedi.'))+'</div>';if(!a.length)return;try{const data=await loadMeal();if(!currentSeq(seq)||n!==drawSeq)return;
 list.innerHTML='<div class="panel"><h3>'+esc(selected)+' · '+a.length+' ayet</h3>'+a.map((x,i)=>'<div class="book-entry">'+card(refVerse(x.ref,data))+'<label>Notunuz<textarea data-note-index="'+i+'" maxlength="4000" rows="3">'+esc(x.note)+'</textarea></label><div class="learn-actions"><button class="chip" data-book-save="'+i+'">Notu güncelle</button><button class="secondary" data-book-delete="'+i+'">Kaydı kaldır</button></div><details><summary>Başka klasöre taşı</summary><div class="row"><label>Klasör<select data-destination="'+i+'">'+book.folders.filter(f=>f!==selected).map(f=>'<option value="'+esc(f)+'">'+esc(f)+'</option>').join('')+'</select></label><button class="chip" data-book-move="'+i+'" '+(book.folders.length<2?'disabled':'')+'>Taşı</button></div></details></div>').join('')+'</div>';
 list.querySelectorAll('[data-book-save]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.bookSave),x=a[i];x.note=list.querySelector('[data-note-index="'+i+'"]').value;if(save()){status('Not güncellendi: '+x.ref);document.dispatchEvent(new CustomEvent('kh:saved',{detail:[list.querySelector('[data-note-index="'+i+'"]')]}))}});
 list.querySelectorAll('[data-book-delete]').forEach(b=>b.onclick=()=>{const x=a[Number(b.dataset.bookDelete)];book.entries=book.entries.filter(y=>y!==x);if(save())status('Kayıt kaldırıldı: '+x.ref);draw()});
 list.querySelectorAll('[data-book-move]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.bookMove),x=a[i],folder=list.querySelector('[data-destination="'+i+'"]').value;if(!folder||folder===selected)return;if(book.entries.some(y=>y!==x&&y.ref===x.ref&&y.folder===folder)){status('Bu ayet hedef klasörde zaten var; mevcut not korunuyor.');return}x.folder=folder;if(save())status('Ayet taşındı: '+folder);draw()});
 }catch(e){if(n===drawSeq)handleLoadError(list,seq)}}
 $('book-folder-form').onsubmit=e=>{e.preventDefault();let f=$('book-folder-name').value.trim();if(!f){status('Klasör adı yazın.');return}if(!book.folders.includes(f)){if(book.folders.length>=100){status('En fazla 100 klasör oluşturulabilir.');return}book.folders.push(f)}selected=f;$('book-folder-name').value='';if(save())status('Klasör hazır: '+f);draw()};
 $('book-folder').onchange=()=>{selected=$('book-folder').value;draw()};
 $('book-add-form').onsubmit=e=>{e.preventDefault();let ref=$('book-ref').value.trim().replace(/\s/g,'').replace('/',':');if(!refIndex.has(ref)){status('Geçerli bir sure:ayet numarası yazın.');return}let note=$('book-note').value,x=book.entries.find(x=>x.ref===ref&&x.folder===selected);if(x){if(note)x.note=note}else{if(book.entries.length>=3000){status('En fazla 3.000 kayıt saklanabilir.');return}book.entries.push({ref,folder:selected,note})}if(save()){status('Ayet kaydedildi: '+refTitle(ref));$('book-ref').value='';$('book-note').value='';document.dispatchEvent(new CustomEvent('kh:saved',{detail:[$('book-ref'),$('book-note')]}))}draw()};
 $('book-export').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,...book},null,2)],{type:'application/json'}));a.download='kuran-arastirma-defteri.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);status('Defter yedeği hazır.')};
 $('book-import').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>5e6)throw Error('Büyük dosya');const raw=JSON.parse(await file.text()),incoming=raw.version===1&&validBook(raw);if(!incoming)throw Error('Geçersiz yedek');if(!currentSeq(seq))return;const folders=[...new Set([...book.folders,...incoming.folders])];const additions=incoming.entries.filter(x=>!book.entries.some(y=>y.ref===x.ref&&y.folder===x.folder));if(folders.length>100||book.entries.length+additions.length>3000)throw Error('Kapasite');book.folders=folders;book.entries.push(...additions);if(save())status(additions.length+' kayıt eklendi. Aynı ayet ve klasördeki mevcut notlar korundu.');draw()}catch(e){if(currentSeq(seq))status('Yedek açılamadı veya kapasite aşıldı. Mevcut defter korunuyor.')}finally{if(currentSeq(seq))$('book-import').value=''}};
 if(incoming){const existing=book.entries.find(x=>x.ref===incoming&&x.folder===selected);if(existing)$('book-note').value=existing.note}
 draw();
}
// Every verse result keeps its normal reader link, with additional local learning actions.
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-learn-ref],[data-learn-save],[data-learn-word],[data-learn-map],[data-learn-conn]');
 if(!b)return;
 if(b.hasAttribute('data-learn-ref'))openLearning('connections',{ref:b.dataset.learnRef});
 else if(b.hasAttribute('data-learn-save')){openLearning('notebook',{ref:b.dataset.learnSave});}
 else if(b.hasAttribute('data-learn-word'))openLearning('journey',{query:b.dataset.learnWord});
 else if(b.hasAttribute('data-learn-map'))openLearning('map',{query:b.dataset.learnMap});
 else if(b.hasAttribute('data-learn-conn'))openLearning('connections',{ref:b.dataset.learnConn});
});
const learningTab=document.querySelector('[data-tab="learning"]');learningTab.onclick=()=>{selectTab('learning');if(!current)initSub('connections')};
const params=new URLSearchParams(location.hash.startsWith('#learn=')?location.hash.slice(1):location.search);if(params.get('learn')){const chosen=modules.some(x=>x[0]===params.get('learn'))?params.get('learn'):'connections';openLearning(chosen,{ref:params.get('ref')||'',query:params.get('q')||''})}
})();
