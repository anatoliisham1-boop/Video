#!/usr/bin/env python3
"""Render the video from edl.json.

Each EDL entry: {"t": start_seconds, "src": path_relative_to_video_dir, "kind": "vid"|"img"|"gfx"|"black",
                 "ss": source_offset (vid), "zoom": [z0, z1] (img/gfx), "pan": [x0,y0,x1,y1] (img, 0..1)}
Clip duration = next entry's t - this t. Final entry ends at "end" in edl.json.
"""
import json, os, subprocess, sys, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
VDIR = os.path.dirname(HERE)
W, H, FPS = 1920, 1080, 30
CACHE = os.environ.get('CLIPCACHE', os.path.join(HERE, 'clips'))
os.makedirs(CACHE, exist_ok=True)
ENC = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-an']


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(' '.join(cmd)); print(r.stderr[-2000:]); sys.exit(1)


def clip(e, d, out):
    k = e['kind']
    n = max(1, round(d * FPS))
    if k == 'black':
        run(['ffmpeg', '-y', '-v', 'error', '-f', 'lavfi', '-i', f'color=c=black:s={W}x{H}:r={FPS}', '-frames:v', str(n)] + ENC + [out])
        return
    src = os.path.join(VDIR, e['src'])
    if k == 'vid':
        speed = e.get('speed', 1.0)
        pre = (e["crop"] + ",") if e.get("crop") else ""
        vf = (f"{pre}setpts=PTS/{speed},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},"
              f"fps={FPS},eq=saturation={e.get('sat',1.0)}")
        run(['ffmpeg', '-y', '-v', 'error', '-stream_loop', '-1', '-ss', str(e.get('ss', 0)), '-i', src,
             '-vf', vf, '-frames:v', str(n)] + ENC + [out])
        return
    # still image: Ken Burns via zoompan on a 2x canvas
    z0, z1 = e.get('zoom', [1.0, 1.08] if k == 'img' else [1.0, 1.025])
    x0, y0, x1, y1 = e.get('pan', [0.5, 0.5, 0.5, 0.5])
    big_w, big_h = W * 2, H * 2
    # zoompan: x,y are top-left in input pixels; center at (cx*iw) clamped
    z = f"({z0}+({z1}-{z0})*on/{n})"
    cx = f"(({x0})+(({x1})-({x0}))*on/{n})"
    cy = f"(({y0})+(({y1})-({y0}))*on/{n})"
    x = f"max(0,min(iw-iw/zoom,{cx}*iw-iw/zoom/2))"
    y = f"max(0,min(ih-ih/zoom,{cy}*ih-ih/zoom/2))"
    vf = (f"scale={big_w}:{big_h}:force_original_aspect_ratio=increase:flags=lanczos,crop={big_w}:{big_h},"
          f"zoompan=z='{z}':x='{x}':y='{y}':d={n}:s={W}x{H}:fps={FPS}")
    run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-vf', vf, '-frames:v', str(n)] + ENC + [out])


def main():
    edl = json.load(open(os.path.join(HERE, 'edl.json')))
    shots, end = edl['shots'], edl['end']
    shots.sort(key=lambda s: s['t'])
    lst = []
    for i, e in enumerate(shots):
        t1 = shots[i + 1]['t'] if i + 1 < len(shots) else end
        d = round(t1 - e['t'], 3)
        if d <= 0: continue
        key = hashlib.md5(json.dumps([e, d], sort_keys=True).encode()).hexdigest()[:12]
        out = os.path.join(CACHE, f'{i:03d}_{key}.mp4')
        if not os.path.exists(out):
            print(f'[{i+1}/{len(shots)}] {e["t"]:7.2f} {d:5.2f}s {e["kind"]} {os.path.basename(e.get("src",""))[:60]}', flush=True)
            clip(e, d, out + '.tmp.mp4'); os.rename(out + '.tmp.mp4', out)
        lst.append(out)
    with open(os.path.join(CACHE, 'list.txt'), 'w') as f:
        for p in lst: f.write(f"file '{p}'\n")
    silent = os.path.join(CACHE, 'video_silent.mp4')
    run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', os.path.join(CACHE, 'list.txt'), '-c', 'copy', silent])
    final = os.path.join(VDIR, edl.get('output', 'output/final.mp4'))
    os.makedirs(os.path.dirname(final), exist_ok=True)
    audio = os.path.join(VDIR, edl['audio'])
    fade_out = end - 1.5
    run(['ffmpeg', '-y', '-v', 'error', '-i', silent, '-i', audio,
         '-filter_complex', f"[0:v]fade=t=in:st=0:d=0.3,fade=t=out:st={fade_out}:d=1.5[v];"
                            f"[1:a]adelay={int(edl.get('audio_offset',0)*1000)}:all=1,apad,loudnorm=I=-14:TP=-1.5:LRA=11[a]",
         '-map', '[v]', '-map', '[a]', '-t', str(end),
         '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k',
         '-movflags', '+faststart', final])
    print('WROTE', final)


if __name__ == '__main__':
    main()
