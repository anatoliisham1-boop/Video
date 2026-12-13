#!/usr/bin/env python3
"""Voice the script section by section (ElevenLabs, voice Chris), then join with pauses."""
import json, os, re, subprocess, sys, urllib.request
HERE=os.path.dirname(os.path.abspath(__file__)); V=os.path.dirname(HERE)
VOICE='iP95p4xoKVk53GoZ742B'
s=open(os.path.join(V,'script.md')).read()
secs=[]
for m in re.finditer(r'^## (.+?)\n(.*?)(?=^## |\Z)',s,re.S|re.M):
    vo=re.search(r'\*\*VO:\*\*\n(.*?)\n\n> ',m.group(2),re.S)
    if vo: secs.append({'title':m.group(1).strip(),'text':vo.group(1).strip().replace('*','')})
json.dump(secs,open(os.path.join(HERE,'sections.json'),'w'),indent=1,ensure_ascii=False)
print(len(secs),'sections',sum(len(x['text']) for x in secs),'chars')
for i,x in enumerate(secs):
    out=os.path.join(HERE,f'{i:02d}.mp3')
    if os.path.exists(out): continue
    body={'text':x['text'],'model_id':'eleven_multilingual_v2',
          'voice_settings':{'stability':0.55,'similarity_boost':0.8,'style':0.1,'use_speaker_boost':True},
          'previous_text':secs[i-1]['text'][-400:] if i else None,
          'next_text':secs[i+1]['text'][:300] if i+1<len(secs) else None}
    req=urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128',
        data=json.dumps(body).encode(),headers={'xi-api-key':'proxy-injected','Content-Type':'application/json'})
    open(out,'wb').write(urllib.request.urlopen(req,timeout=300).read()); print('ok',out,flush=True)
# join: 0.9 s pause between sections
lst=os.path.join(HERE,'list.txt'); sil=os.path.join(HERE,'sil.mp3')
subprocess.run(['ffmpeg','-y','-v','error','-nostdin','-f','lavfi','-i','anullsrc=r=44100:cl=mono','-t','0.9','-c:a','libmp3lame','-b:a','128k',sil],check=True)
with open(lst,'w') as f:
    for i in range(len(secs)):
        f.write(f"file '{HERE}/{i:02d}.mp3'\n")
        if i+1<len(secs): f.write(f"file '{sil}'\n")
subprocess.run(['ffmpeg','-y','-v','error','-nostdin','-f','concat','-safe','0','-i',lst,'-ar','44100','-ac','1','-c:a','libmp3lame','-b:a','192k',os.path.join(HERE,'full_voiceover.mp3')],check=True)
os.remove(lst); os.remove(sil); print('DONE')
