import collections,json,re,hashlib,pathlib
P=pathlib.Path(__file__).resolve().parent
ROOT=P.parent.parent
OUT=ROOT/'public'/'kesif'
OUT.mkdir(parents=True,exist_ok=True)
raw=(ROOT/'data'/'raw'/'quran-morphology.txt').read_bytes()
verses=collections.defaultdict(lambda:collections.defaultdict(list))
for line in raw.decode().splitlines():
    loc,form,pos,feats=line.split('\t'); s,a,w,k=map(int,loc.split(':'))
    tags=feats.split('|'); attrs=dict(x.split(':',1) for x in tags if ':' in x)
    verses[s,a][w].append((form,pos,tags,attrs))
table=[]; lookup={}; rows=[]; rootcounts=collections.Counter(); lemcounts=collections.Counter(); positions=[]
for (s,a),words in sorted(verses.items()):
    assert list(sorted(words))==list(range(1,len(words)+1))
    ids=[]
    for w,ss in sorted(words.items()):
        main=next((x for x in ss if 'ROOT' in x[3]),next((x for x in ss if 'PREF' not in x[2] and 'SUFF' not in x[2]),ss[0]))
        ar=''.join(x[0] for x in ss); root=main[3].get('ROOT',''); lemma=main[3].get('LEM',''); pos=main[1]; flags='|'.join(x for x in main[2] if x in ('IMPV','IMPF','PERF','2MS','2MP','2FP','2FS') or x.startswith('VF:'))
        t=(ar,root,lemma,pos,flags)
        if t not in lookup:lookup[t]=len(table);table.append(t)
        ids.append(lookup[t]);rootcounts[root]+=1;lemcounts[lemma]+=1
    rows.append([s,a,ids])
assert len(rows)==6236 and len({x[0] for x in rows})==114 and sum(len(x[2]) for x in rows)==77429
meta=json.loads((ROOT/'data'/'surah_meta.json').read_text())
data={'tokens':table,'verses':rows,'names':{x[0]:x[1] for x in meta},'sha256':hashlib.sha256(raw).hexdigest(),'wordCount':77429,'segments':len(raw.splitlines())}
# Existing project translations are kept separate from Arabic counts.
meals=[];glosses=collections.defaultdict(collections.Counter)
for s,a,_ in rows:
    item=json.loads((ROOT/'content'/str(s)/f'{a}.json').read_text(encoding='utf-8'))
    assert item['sure']==s and item['ayet']==a and isinstance(item['meal'],str)
    meals.append([item['meal'],item['durum']])
    for word in item.get('kokler',[]):
        root=word.get('kok','');gloss=word.get('kokAnlam','')
        if root in rootcounts and root and gloss:glosses[root][gloss]+=1
mealdata={'meals':meals,'glosses':[[k,v.most_common(18)] for k,v in sorted(glosses.items())]}
(ROOT/'public'/'data').mkdir(parents=True,exist_ok=True)
(ROOT/'public'/'data'/'kesif-meal.json').write_text(json.dumps(mealdata,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
html=(P/'template.html').read_text(encoding='utf-8').replace('__DATA__',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')).replace('__ENGINE__',(P/'engine.cjs').read_text(encoding='utf-8'))
(OUT/'index.html').write_text(html,encoding='utf-8')
(OUT/'GPL-3.0.txt').write_bytes((P/'GPL-3.0.txt').read_bytes())
print(f'Keşif: {len(rows)} ayet, {data["wordCount"]} kelime; {len(html.encode())} bytes')
