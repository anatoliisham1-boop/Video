import json,re,difflib
secs=json.load(open('sections.json'))
W=[w for w in json.load(open('words.json'))['words'] if w['type']=='word']
norm=lambda t:re.sub(r'[^a-z0-9]','',t.lower())
sents=[]
for si,s in enumerate(secs):
    for p in s['text'].split('\n\n'):
        for t in re.split(r'(?<=[.?!])\s+(?=[A-Z0-9"“])',p.strip()):
            if t: sents.append({'sec':si,'text':t})
sw=[]; owner=[]
for i,s in enumerate(sents):
    for tok in s['text'].split():
        sw.append(norm(tok)); owner.append(i)
ww=[norm(w['text']) for w in W]
sm=difflib.SequenceMatcher(None,sw,ww,autojunk=False)
first={}
for a,b,n in sm.get_matching_blocks():
    for k in range(n):
        o=owner[a+k]; first.setdefault(o,b+k)
for i,s in enumerate(sents):
    j=first.get(i)
    s['start']=W[j]['start'] if j is not None else None
for i,s in enumerate(sents):
    if s['start'] is None: s['start']=sents[i-1]['start']+0.5
for i,s in enumerate(sents):
    s['end']=sents[i+1]['start'] if i+1<len(sents) else W[-1]['end']
json.dump(sents,open('timeline.json','w'),indent=1,ensure_ascii=False)
for i,s in enumerate(sents): print(i,s['sec'],round(s['start'],2),s['text'][:70])
print('ratio',round(sm.ratio(),3))
