"""Curated, source-verified Quran names/attributes; not a canonical list of 99."""
import hashlib,json,re,unicodedata
from pathlib import Path
from build_data import load
ROOT=Path(__file__).resolve().parent.parent
d=json.loads((ROOT/'data/esma.json').read_text())
raw=load()
meta={x[0]:x[1] for x in json.loads((ROOT/'data/surah_meta.json').read_text())}
def norm(x):
    return re.sub(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]','',unicodedata.normalize('NFC',x)).replace('ٱ','ا')
def source(ref):
    s,a=map(int,ref.split(':'))
    words=[''.join(x[0] for x in segs) for segs in raw[(s,a)].values()]
    c=json.loads((ROOT/'content'/str(s)/f'{a}.json').read_text())
    assert (c['sure'],c['ayet'])==(s,a) and c['meal'] and c['durum'] in ['taslak','incelendi'],ref
    return {'ref':ref,'surah':meta[s],'arabic':' '.join(words),'meal':c['meal'],'status':c['durum']},words
verses={};names=[];seen=set()
for row in d['names']:
    id,arabic,title,gloss,*rest=row; refs=rest[:2]; reflection=rest[2]
    assert id not in seen and all([arabic,title,gloss,reflection]);seen.add(id)
    evidence=[]
    for r in filter(None,refs):
        ref,form=r.split('|')
        v,words=source(ref)
        matches=[x for x in words if unicodedata.normalize("NFC",x)==unicodedata.normalize("NFC",form)] or [x for x in words if norm(x)==norm(form)]
        assert len(set(matches))==1, (id,ref,form,matches)
        actual=matches[0];verses[ref]=v;evidence.append({'ref':ref,'form':actual})
    assert evidence
    names.append({'id':id,'arabic':arabic,'title':title,'gloss':gloss,'evidence':evidence,'reflection':reflection})
for theme in d['themes']:
    assert len(set(theme['names']))==len(theme['names']) and all(n in seen for n in theme['names'])
    for ref in theme['prayers']+theme['related']:
        verses[ref]=source(ref)[0]
for ref in d['principles']:verses[ref]=source(ref)[0]
output={'names':names,'themes':d['themes'],'principles':d['principles'],'verses':verses,'sourceHash':hashlib.sha256((ROOT/'data/raw/quran-morphology.txt').read_bytes()).hexdigest()}
(ROOT/'src/lib/esma.generated.ts').write_text('// Generated from curated data and the project Quran corpus by scripts/build_esma.py\nexport const esmaData = '+json.dumps(output,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
print(f"Esma: {len(names)} curated name/attribute entries, {sum(len(x['evidence']) for x in names)} verified textual attestations, {len(verses)} unique source verses, {len(d['themes'])} prayer themes")
