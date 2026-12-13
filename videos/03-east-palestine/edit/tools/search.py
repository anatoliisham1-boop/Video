import json,sys,time,urllib.request,urllib.parse
UA="DocumentaryFootageResearch/1.0 python-urllib"
def get(q):
    for a in range(6):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(q),headers={'User-Agent':UA}),timeout=60).read())
        except Exception as e: time.sleep(5*(a+1))
for arg in sys.argv[1:]:
    if arg.startswith('Category:'):
        d=get({'action':'query','list':'categorymembers','cmtitle':arg,'cmlimit':'300','format':'json'}); r=(d or {}).get('query',{}).get('categorymembers',[])
    else:
        d=get({'action':'query','list':'search','srnamespace':'6','srlimit':'50','format':'json','srsearch':arg}); r=(d or {}).get('query',{}).get('search',[])
    print('##',arg,len(r))
    for x in r: print(x['title'])
    time.sleep(8)
