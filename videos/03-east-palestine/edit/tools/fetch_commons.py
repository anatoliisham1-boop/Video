import json,sys,time,urllib.request,urllib.parse,os,re,subprocess
UA="DocumentaryFootageResearch/1.0 python-urllib"
API="https://commons.wikimedia.org/w/api.php"
def req(url):
    for a in range(5):
        try: return urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=60).read()
        except Exception as e: time.sleep(5*(a+1))
def dl(url,fn):
    for a in range(3):
        r=subprocess.run(['curl','-sS','-f','-A',UA,'--max-time','300','-o',fn,url])
        if r.returncode==0 and os.path.getsize(fn)>1000: return True
        time.sleep(5*(a+1))
    return False
sel=json.load(open(sys.argv[1])); outdir=sys.argv[2]; os.makedirs(outdir,exist_ok=True)
credp=os.path.join(outdir,'credits.json'); credits=json.load(open(credp)) if os.path.exists(credp) else {}
for i in range(0,len(sel),20):
    batch=[t for t in sel[i:i+20] if t not in credits]
    if not batch: continue
    q={'action':'query','titles':'|'.join(batch),'prop':'imageinfo|videoinfo','iiprop':'url|mime|extmetadata','iiurlwidth':'1920',
       'iiextmetadatafilter':'LicenseShortName|Artist','viprop':'derivatives','format':'json'}
    raw=req(API+'?'+urllib.parse.urlencode(q)); time.sleep(1)
    if not raw: print('meta fail',i,flush=True); continue
    for p in json.loads(raw)['query']['pages'].values():
        ii=(p.get('imageinfo') or [{}])[0]
        if not ii: continue
        em=ii.get('extmetadata',{}); lic=em.get('LicenseShortName',{}).get('value','')
        mime=ii.get('mime','')
        if mime.startswith('video') or mime=='application/ogg':
            ders={d.get('transcodekey'):d['src'] for d in (p.get('videoinfo') or [{}])[0].get('derivatives',[])}
            cands=[ders[k] for k in ('1080p.vp9.webm','720p.vp9.webm','480p.vp9.webm') if k in ders]; ext='.webm'
        else:
            cands=[(ii.get('thumburl') or ii['url']).split('?')[0].replace('//thumb.wikimedia.org/','//upload.wikimedia.org/')]; ext=os.path.splitext(cands[0])[1].lower()
        safe=re.sub(r'[^A-Za-z0-9._-]+','_',os.path.splitext(p['title'][5:])[0])[:110]
        fn=os.path.join(outdir,safe+ext)
        if any(c.get('file')==os.path.basename(fn) for c in credits.values()):
            safe=safe[:100]+'_'+re.sub(r'[^0-9]','',p['title'])[-3:]; fn=os.path.join(outdir,safe+ext)
        ok=any(dl(c,fn) for c in cands); time.sleep(2)
        if not ok: print('dl fail',p['title'],flush=True); continue
        credits[p['title']]={'file':os.path.basename(fn),'license':lic,'artist':re.sub('<[^>]+>','',em.get('Artist',{}).get('value',''))[:200].strip(),'source':ii.get('descriptionurl')}
        json.dump(credits,open(credp,'w'),indent=1)
        print('ok',len(credits),os.path.basename(fn),round(os.path.getsize(fn)/1e6,1),'MB',lic,flush=True)
print('DONE',flush=True)
