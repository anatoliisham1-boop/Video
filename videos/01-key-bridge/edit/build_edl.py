#!/usr/bin/env python3
"""Build edl.json from a shot list anchored to voiceover sentence times (vo/timeline.json).

Shot spec format: (time, kind, ref, opts)
  time  -- absolute seconds, or ('s', sentence_index, delta)
  kind  -- 'v' video, 'p' photo, 'g' graphic, 'b' black, 's' supplementary slot (falls back if missing)
"""
import json, os, glob

HERE = os.path.dirname(os.path.abspath(__file__))
VDIR = os.path.dirname(HERE)
T = [s['start'] for s in json.load(open(os.path.join(VDIR, 'vo/timeline.json')))]
KB = 'footage/keybridge'
SUPP = os.path.join(VDIR, 'footage/supp')
supp_map = json.load(open(os.path.join(SUPP, 'slots.json'))) if os.path.exists(os.path.join(SUPP, 'slots.json')) else {}


def find(sub, exts):
    m = [f for f in sorted(os.listdir(os.path.join(VDIR, KB))) if sub in f and f.lower().endswith(exts)]
    assert m, sub
    return f'{KB}/{m[0]}'

V = lambda sub: find(sub, ('.webm',))
P = lambda sub: find(sub, ('.jpg', '.jpeg', '.png'))

NIGHT = V('KH296-2189')                     # USCG night/dawn, 26 Mar 2024
AER = V('Aerial_Imagery')                   # NTSB drone aerials
HAZ = V('Hazardous_Material')               # NTSB aboard Dali (interior, bridge)
INV = V('NTSB_B-Roll_-_Investigators')      # NTSB investigators on deck
AER480 = V('TL908-2303')                    # USCG aerial (480p)
UNDER = V('LB555-1002')                     # vessel passes under remaining span
CUT = V('LB555-1001')                       # torch cutting
EXC = V('SF967-1002')                       # excavator + Dali
EXC2 = V('SF967-1001')
CRANE_BOX = V('240407-A-PA223-1003')        # crane lifts containers
CRANES = V('240407-A-PA223-1005')           # cranes with truss
BOW = V('240330-A-PA223-1001')              # bow close-up under truss
DIVE = V('SE916-2426')
BUOY = V('KY623-1003')

def p(sub): return P(sub)

S = lambda i, d=0.0: round(T[i] + d, 2)

shots = [
    # ---------------- COLD OPEN
    (0.0, 'p', p('Skyline_of_Key_Bridge'), {'zoom': [1.0, 1.12]}),
    (3.9, 'g', 'graphics/t0125.png', {}),
    (S(1), 'v', NIGHT, {'ss': 0.3}),
    (S(2), 'v', NIGHT, {'ss': 15.5}),
    (S(3), 'v', NIGHT, {'ss': 9.3}),
    (S(3, 3.1), 'v', NIGHT, {'ss': 6.2}),
    (S(4), 'v', AER, {'ss': 25}),
    (S(4, 4.4), 'v', AER, {'ss': 135}),
    (S(5), 'v', NIGHT, {'ss': 46.5}),
    (S(6), 'v', INV, {'ss': 24}),
    (S(6, 2.1), 'p', p('Baltimore4'), {}),
    (S(7), 'p', p('Baltimore1_'), {'zoom': [1.05, 1.18]}),
    (S(7, 2.6), 'g', 'graphics/wire.png', {}),
    (S(8), 'v', AER, {'ss': 160}),
    (S(9), 'p', p('Dali_NTSB_view.jpg'), {'zoom': [1.0, 1.12]}),
    (S(10), 'v', NIGHT, {'ss': 34}),
    (S(10, 2.7), 'g', 'graphics/title.png', {}),
    # ---------------- PART 1  THE BRIDGE
    (S(12), 's', 'prebridge1', {'fb': ('p', p('TL908-2712'))}),
    (S(12, 5.0), 's', 'port1', {'fb': ('p', p('ZP826-3979'))}),
    (S(13), 's', 'prebridge2', {'fb': ('v', AER480, {'ss': 140})}),
    (S(15), 'g', 'graphics/truss1.png', {'zoom': [1.0, 1.06]}),
    (S(17), 's', 'prebridge3', {'fb': ('v', UNDER, {'ss': 2})}),
    (S(18, 2.7), 's', 'prebridge4', {'fb': ('p', p('MV622-1062'))}),
    (S(19), 'v', DIVE, {'ss': 136}),
    (S(20), 'p', p('9434'), {'zoom': [1.0, 1.1]}),
    (S(21), 'g', 'graphics/truss2.png', {'zoom': [1.0, 1.05]}),
    (S(23), 'v', UNDER, {'ss': 3}),
    (S(24), 'v', UNDER, {'ss': 18}),
    (S(25), 's', 'prebridge5', {'fb': ('v', NIGHT, {'ss': 21.6})}),
    # ---------------- PART 2  HOW A PORT WORKS
    (S(26), 's', 'port2', {'fb': ('p', p('ZP826-3979'), {'zoom': [1.12, 1.0]})}),
    (S(26, 4.0), 's', 'port3', {'fb': ('v', UNDER, {'ss': 66})}),
    (S(27), 's', 'ships1', {'fb': ('p', p('TL908-2713'))}),
    (S(28), 'v', UNDER, {'ss': 70}),
    (S(29), 's', 'pilot', {'fb': ('p', p('SE916-1533') if False else p('Catlett_crew_assists_in_recovery_operations_after_the_Key_Bridge_Collapse_240327-A-SE916-15'))}),
    (S(29, 4.7), 'v', HAZ, {'ss': 400}),
    (S(30), 's', 'tug1', {'fb': ('v', UNDER, {'ss': 74})}),
    (S(31), 's', 'ships2', {'fb': ('v', UNDER, {'ss': 79})}),
    (S(32), 'v', UNDER, {'ss': 30}),
    (S(34), 'p', p('Baltimore1_'), {'zoom': [1.0, 1.1], 'pan': [0.4, 0.5, 0.55, 0.5]}),
    (S(35), 'v', HAZ, {'ss': 410}),
    (S(35, 3.8), 'v', HAZ, {'ss': 395}),
    (S(36), 's', 'engine', {'fb': ('v', HAZ, {'ss': 330})}),
    (S(37), 'v', HAZ, {'ss': 290}),
    (S(38), 'v', AER, {'ss': 335}),
    (S(39), 'g', 'graphics/size.png', {}),
    (S(40), 'p', p('Baltimore2_'), {}),
    (S(41), 'p', p('TL908-2711'), {}),
    (S(42), 's', 'ships3', {'fb': ('p', p('GO105-2004'))}),
    (S(42, 4.5), 'v', AER, {'ss': 360}),
    (S(43), 'g', 'graphics/timeline1.png', {}),
    # ---------------- PART 3  THE NIGHT
    (S(45), 'g', 'graphics/t0125.png', {}),
    (S(46), 'v', HAZ, {'ss': 280}),
    (S(47), 'b', None, {}),
    (S(48), 'v', HAZ, {'ss': 250}),
    (S(49), 'v', NIGHT, {'ss': 9.5}),
    (S(49, 3.2), 'v', NIGHT, {'ss': 12.5}),
    (S(50), 'b', None, {}),
    (S(51), 'p', p('Baltimore3_'), {}),
    (S(52), 'v', HAZ, {'ss': 415}),
    (S(53), 's', 'tug2', {'fb': ('v', UNDER, {'ss': 64})}),
    (S(54), 'v', AER, {'ss': 385}),
    (S(55), 'v', AER, {'ss': 140}),
    (S(56), 'v', NIGHT, {'ss': 40.5}),
    (S(57), 'v', NIGHT, {'ss': 43.5}),
    (S(58), 'v', AER, {'ss': 22}),
    (S(59), 'v', AER, {'ss': 40}),
    (S(60), 'p', p('TL908-2716'), {}),
    (S(61), 'p', p('TL908-2707'), {'zoom': [1.1, 1.0]}),
    (S(62), 'v', AER, {'ss': 45}),
    (S(63), 'p', p('Wreckage_from_Key_Bridge_Collapse_240327'), {}),
    (S(64), 'g', 'graphics/t0129.png', {}),
    (S(65), 'p', p('SE916-2008'), {'zoom': [1.15, 1.0]}),
    (S(66), 'v', AER, {'ss': 100}),
    (S(66, 4.1), 'v', AER, {'ss': 290}),
    (S(67), 'v', NIGHT, {'ss': 52.5}),
    (S(68), 'v', NIGHT, {'ss': 24.7}),
    (S(69), 'b', None, {}),
    # ---------------- PART 4  WHY THE BRIDGE FELL
    (S(70), 'p', p('TL908-1002'), {}),
    (S(72), 'g', 'graphics/question.png', {}),
    (S(73), 'g', 'graphics/skyway.png', {}),
    (S(74), 's', 'skyway1', {'fb': ('p', p('TL908-1002'))}),
    (S(74, 4.4), 's', 'skyway2', {'fb': ('p', p('MV622-1078'))}),
    (S(75), 's', 'skyway3', {'fb': ('p', p('SE916-2006'))}),
    (S(76), 's', 'skyway4', {'fb': ('p', p('LB555-1200'))}),
    (S(77), 's', 'skyway5', {'fb': ('p', p('KH296-2255'))}),
    (S(78), 'g', 'graphics/timeline1.png', {'zoom': [1.0, 1.04]}),
    (S(78, 7.0), 's', 'bridges1', {'fb': ('p', p('MV622-1062'))}),
    (S(79), 's', 'skyway6', {'fb': ('p', p('SL031-3403'))}),
    (S(80), 's', 'skyway7', {'fb': ('p', p('KH296-2221'))}),
    (S(80, 4.3), 's', 'skyway8', {'fb': ('p', p('SE916-2010'))}),
    (S(81), 'v', UNDER, {'ss': 10}),
    (S(83), 's', 'bridges2', {'fb': ('p', p('KH296-2264'))}),
    (S(83, 4.4), 's', 'bridges3', {'fb': ('p', p('KH296-2265'))}),
    (S(84), 'p', p('MV622-1062'), {'zoom': [1.1, 1.0]}),
    (S(85), 'p', p('Baltimore6'), {}),
    (S(86), 'g', 'graphics/risk.png', {}),
    (S(88), 'p', p('PA223-1014'), {}),
    (S(89), 'v', BOW, {'ss': 25}),
    # ---------------- PART 5  THE INVESTIGATION
    (S(90), 'v', HAZ, {'ss': 23}),
    (S(91), 'v', HAZ, {'ss': 270}),
    (S(92), 'p', p('Baltimore5'), {}),
    (S(93), 'g', 'graphics/nov2025.png', {}),
    (S(94), 's', 'electric1', {'fb': ('v', HAZ, {'ss': 330})}),
    (S(94, 4.6), 's', 'electric2', {'fb': ('v', HAZ, {'ss': 435})}),
    (S(95), 'g', 'graphics/wire.png', {'zoom': [1.0, 1.05]}),
    (S(96), 'g', 'graphics/wire.png', {'zoom': [1.25, 1.5], 'pan': [0.7, 0.45, 0.72, 0.45]}),
    (S(97), 'v', HAZ, {'ss': 300}),
    (S(99), 's', 'engine2', {'fb': ('v', HAZ, {'ss': 215})}),
    (S(100), 'v', HAZ, {'ss': 285}),
    (S(101), 'b', None, {}),
    (S(102), 'v', NIGHT, {'ss': 6.5}),
    (S(103), 's', 'thermal', {'fb': ('p', p('Baltimore2_'), {'zoom': [1.15, 1.25]})}),
    (S(103, 4.6), 'v', HAZ, {'ss': 360}),
    (S(104), 'p', p('Baltimore1_'), {'zoom': [1.2, 1.05]}),
    (S(105), 'g', 'graphics/wire.png', {'zoom': [1.3, 1.6], 'pan': [0.7, 0.45, 0.72, 0.45]}),
    (S(107), 'p', p('TL908-2713'), {'zoom': [1.12, 1.0]}),
    # ---------------- PART 6  THE AFTERMATH
    (S(108), 'v', AER480, {'ss': 140}),
    (S(109), 'v', CUT, {'ss': 30}),
    (S(111), 'g', 'graphics/salvage.png', {}),
    (S(111, 4.5), 'v', CRANES, {'ss': 6}),
    (S(112), 'p', p('TL908-2707'), {'zoom': [1.0, 1.1]}),
    (S(113), 'v', UNDER, {'ss': 64}),
    (S(113, 4.5), 'v', EXC, {'ss': 85}),
    (S(114), 'v', CUT, {'ss': 100}),
    (S(115), 'g', 'graphics/newbridge.png', {}),
    (S(117), 's', 'skyway7b', {'fb': ('p', p('Sparrows_Point'))}),
    (S(118), 'v', CRANE_BOX, {'ss': 6}),
    (S(119), 'g', 'graphics/newbridge.png', {'zoom': [1.03, 1.0]}),
    (S(119, 6.0), 'v', EXC2, {'ss': 30}),
    (S(120), 's', 'capitol', {'fb': ('p', p('PA223-1011'))}),
    # ---------------- PART 7  COULD IT HAPPEN AGAIN?
    (S(121), 's', 'bridges4', {'fb': ('v', AER, {'ss': 300})}),
    (S(122), 'g', 'graphics/bridges68.png', {}),
    (S(123), 's', 'bridges5', {'fb': ('p', p('KH296-2250'))}),
    (S(124), 's', 'bridges6', {'fb': ('p', p('KH296-2254'))}),
    (S(125), 'g', 'graphics/bridges68.png', {'zoom': [1.04, 1.0]}),
    (S(126), 'v', AER, {'ss': 410}),
    (S(127), 'v', NIGHT, {'ss': 21.6}),
    (S(127, 4.8), 'v', AER480, {'ss': 120}),
    (S(128), 's', 'bridges4b', {'fb': ('p', p('PA223-1005_.jpg'))}),
    (S(130), 'g', 'graphics/end.png', {}),
    # ---------------- IN MEMORY
    (S(131), 'g', 'graphics/mem0.png', {}),
    (S(133), 'g', 'graphics/mem1.png', {}),
    (S(134), 'g', 'graphics/mem2.png', {}),
    (S(135), 'g', 'graphics/mem3.png', {}),
    (S(136), 'g', 'graphics/mem4.png', {}),
    (S(137), 'g', 'graphics/mem5.png', {}),
    (S(138), 'g', 'graphics/mem6.png', {}),
]

KIND = {'v': 'vid', 'p': 'img', 'g': 'gfx', 'b': 'black'}
out = []
for t, k, ref, o in shots:
    o = dict(o)
    if k == 's':
        if ref in supp_map:
            e = dict(supp_map[ref]); e['t'] = t; out.append(e); continue
        fb = o.pop('fb'); k, ref = fb[0], fb[1]; o = dict(fb[2]) if len(fb) > 2 else {}
    e = {'t': t, 'kind': KIND[k]}
    if ref: e['src'] = ref
    e.update(o)
    out.append(e)

times = [e['t'] for e in out]
assert times == sorted(times), [(a, b) for a, b in zip(times, times[1:]) if b < a]
durs = [b - a for a, b in zip(times, times[1:])]
print('shots', len(out), 'min', round(min(durs), 2), 'max', round(max(durs), 2), 'avg', round(sum(durs) / len(durs), 2))
for e, d in zip(out, durs):
    if d < 1.2 or d > 9: print('  dur', round(d, 2), e['t'], e.get('src', e['kind']))
json.dump({'audio': 'vo/full_voiceover.mp3', 'end': 620.0, 'output': 'output/key_bridge_v1.mp4', 'shots': out},
          open(os.path.join(HERE, 'edl.json'), 'w'), indent=1)
