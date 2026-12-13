import json,re,difflib,os
H=os.path.dirname(os.path.abspath(__file__))
sents=json.load(open(f'{H}/timeline.json'))
W=[w for w in json.load(open(f'{H}/words.json'))['words'] if w['type']=='word']
norm=lambda t:re.sub(r'[^a-z0-9]','',t.lower())
toks=[];own=[]
for i,s in enumerate(sents):
    for t in s['text'].split(): toks.append(t); own.append(i)
sm=difflib.SequenceMatcher(None,[norm(t) for t in toks],[norm(w['text']) for w in W],autojunk=False)
m={}
for a,b,n in sm.get_matching_blocks():
    for k in range(n): m[a+k]=b+k
def tstart(k):
    j=k
    while j not in m and j<len(toks)-1: j+=1
    return W[m[j]]['start'] if j in m else None
def tend(k):
    j=k
    while j not in m and j>0: j-=1
    return W[m[j]]['end']
cues=[];k=0
for i,s in enumerate(sents):
    idx=[x for x in range(len(toks)) if own[x]==i]
    # chunk into <=84 chars, prefer breaks at punctuation
    cur=[]
    for x in idx:
        cur.append(x); txt=' '.join(toks[y] for y in cur)
        if len(txt)>=70 or x==idx[-1] or (len(txt)>40 and re.search(r'[,;:—]$',toks[x])):
            cues.append(cur); cur=[]
def wrap(t):
    if len(t)<=42: return t
    best=min(range(len(t)),key=lambda c:abs(c-len(t)/2) if t[c]==' ' else 999)
    return t[:best]+'\n'+t[best+1:]
fmt=lambda t:f"{int(t//3600):02d}:{int(t%3600//60):02d}:{int(t%60):02d},{int(round(t%1*1000))%1000:03d}"
out=[]
for n,c in enumerate(cues):
    a=tstart(c[0]); b=tend(c[-1])+0.25
    if n+1<len(cues): b=min(b,tstart(cues[n+1][0])-0.02)
    out.append(f"{n+1}\n{fmt(a)} --> {fmt(b)}\n{wrap(' '.join(toks[y] for y in c))}\n")
open(os.path.join(os.path.dirname(H),'subtitles_en.srt'),'w').write('\n'.join(out))
print(len(out),'cues')
