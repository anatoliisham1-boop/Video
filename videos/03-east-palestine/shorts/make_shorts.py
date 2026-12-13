#!/usr/bin/env python3
"""Build vertical Shorts from the finished long video + word timings.
Usage: python3 make_shorts.py [id ...]   (run `node render.js` first for overlays)"""
import json, os, re, subprocess, sys
HERE=os.path.dirname(os.path.abspath(__file__)); V=os.path.dirname(HERE)
SRC=os.path.join(V,'output','east_palestine_v1.mp4'); B=os.path.join(HERE,'build'); OUT=os.path.join(V,'output','shorts')
os.makedirs(OUT,exist_ok=True)
WORDS=[w for w in json.load(open(os.path.join(V,'vo','words.json')))['words'] if w.get('type')=='word']
END_D=2.5

def ts(t):
    h=int(t//3600); m=int(t%3600//60); s=t%60
    return f"{h}:{m:02d}:{s:05.2f}"

def captions(ranges, path):
    words=[]; off=0.0
    for a,b in ranges:
        for w in WORDS:
            if w['start']>=a-0.02 and w['start']<b-0.05:
                words.append([w['text'], w['start']-a+off, min(w['end'],b)-a+off])
        off+=b-a
    chunks=[]; cur=[]
    for w in words:
        cur.append(w)
        txt=' '.join(x[0] for x in cur)
        if len(cur)>=3 or len(txt)>=14 or re.search(r'[.,:;?!—]$',w[0]):
            chunks.append(cur); cur=[]
    if cur: chunks.append(cur)
    hdr="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: C,Inter,78,&H00F2F2F2,&H00F2F2F2,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,6,0,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines=[]
    for i,c in enumerate(chunks):
        st=c[0][1]; en=chunks[i+1][0][1] if i+1<len(chunks) else c[-1][2]+0.3
        en=min(en, c[-1][2]+0.6)
        # highlight numbers / key words in red
        t=' '.join(x[0] for x in c).upper()
        t=re.sub(r"(\b[\d][\d,.:]*\b|ALARM|NOBODY|NOTHING|THIRTEEN|DECISION|NEVER)", r"{\\c&H2F30E5&}\1{\\c&HF2F2F2&}", t)
        lines.append(f"Dialogue: 0,{ts(st)},{ts(en)},C,,0,0,0,,{{\\pos(540,1420)}}{t}")
    open(path,'w').write(hdr+'\n'.join(lines)+'\n')
    return off

def build(s):
    sid=s['id']; ass=os.path.join(B,sid+'.ass'); dur=captions(s['ranges'],ass)
    inputs=[]; fc=[]; n=len(s['ranges'])
    for i,(a,b) in enumerate(s['ranges']):
        va=a+0.9 if a<0.5 else a   # skip the long video's fade-in from black
        inputs+=['-ss',f'{va}','-t',f'{b-a}','-i',SRC,'-ss',f'{a}','-t',f'{b-a}','-i',SRC]
        fc.append(f"[{2*i}:v]setpts=PTS-STARTPTS,fps=30[v{i}]")
        fc.append(f"[{2*i+1}:a]asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st={b-a-0.06}:d=0.06[a{i}]")
    fc.append(''.join(f"[v{i}][a{i}]" for i in range(n))+f"concat=n={n}:v=1:a=1[cv][ca]")
    fc.append("[cv]split[c1][c2]")
    fc.append("[c1]scale=-2:1920,crop=1080:1920,boxblur=28:2,hue=s=0,eq=brightness=-0.45[bg]")
    fc.append("[c2]scale=1080:608:flags=lanczos[fg]")
    k=2*n; inputs+=['-loop','1','-i',os.path.join(B,sid+'_overlay.png')]
    fc.append(f"[bg][fg]overlay=0:640[m1];[m1][{k}:v]overlay=0:0:shortest=1,subtitles='{ass}'[main]")
    vlast,alast='[main]','[ca]'
    if s.get('end_card'):
        inputs+=['-loop','1','-t',str(END_D),'-i',os.path.join(B,sid+'_end.png')]
        fc.append(f"[{k+1}:v]fps=30,format=yuv420p,setsar=1[ev];anullsrc=r=44100:cl=stereo,atrim=0:{END_D}[ea]")
        fc.append(f"[main]format=yuv420p,setsar=1[mv];[ca]aresample=44100,aformat=channel_layouts=stereo[ma];[mv][ma][ev][ea]concat=n=2:v=1:a=1[vo][ao]")
        vlast,alast='[vo]','[ao]'; dur+=END_D
    fc.append(f"{vlast}fade=t=in:d=0.25[vf]")
    out=os.path.join(OUT,sid+'.mp4')
    cmd=['ffmpeg','-y','-v','error','-nostdin']+inputs+['-filter_complex',';'.join(fc),'-map','[vf]','-map',alast,
         '-t',f"{dur:.2f}",'-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-r','30',
         '-c:a','aac','-b:a','192k','-movflags','+faststart',out]
    r=subprocess.run(cmd,capture_output=True,text=True)
    if r.returncode: print(r.stderr[-3000:]); sys.exit(1)
    print('WROTE',out,f"{dur:.1f}s")

S=json.load(open(os.path.join(HERE,'shorts.json')))
for s in S:
    if len(sys.argv)<2 or s['id'] in sys.argv[1:]: build(s)
