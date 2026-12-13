#!/usr/bin/env python3
"""Build edl.json for video 2 from a shot list anchored to vo/timeline.json sentences."""
import json, os
HERE=os.path.dirname(os.path.abspath(__file__)); VDIR=os.path.dirname(HERE)
T=[s['start'] for s in json.load(open(os.path.join(VDIR,'vo/timeline.json')))]
FM='footage/main'
def F(sub):
    m=[f for f in sorted(os.listdir(os.path.join(VDIR,FM))) if sub in f]; assert m,sub; return f'{FM}/{m[0]}'
S=lambda i,d=0.0: round(T[i]+d,2)
G=lambda n: f'graphics/{n}.png'
PDX=F('18.0667'); CKN=F('Video_of_Cockpit_in_night'); ADR=F('Adria')
img={'ckdark':F('737_MAX_cockpit'),'ckday':F('737_Max_Cockpit'),'rentonair':F('Aerial_Boeing_Renton'),'map':F('AlaskaAirlines1282.jpg'),
 'yardnight':F('door_plug_NTSB_01'),'yardlift':F('door_plug_NTSB_02'),'trees':F('door_plug_NTSB_03'),'n966':F('N966AK_on_final_approach_to_Boston_Oct_2024_1'),
 'n966b':F('N966AK_on_final_approach_to_Boston_Oct_2024_2'),'n913':F('N913AK'),'dep1':F('N928AK_departing_Boston_June_2025_1'),'dep2':F('N928AK_departing_Boston_June_2025_2'),
 'cabhole_v':F('Flight_1282_NTSB_01'),'exthole':F('Flight_1282_NTSB_02'),'n704ext':F('Flight_1282_NTSB_03'),'ckinv':F('Flight_1282_NTSB_04'),'cabhole':F('Flight_1282_NTSB_05'),
 'n707':F('N707AL'),'labcrate':F('door_plug_at_NTSB_lab'),'lab':F('door_plug_inspected'),'n931':F('N931AK'),'rollout':F('Boeing_737_MAX_23514088802'),
 'n823':F('N823AK'),'fuselrail':F('fuselage_train_hull'),'plant':F('Boeing_Plant_in_Renton'),'rentonS':F('Renton_Factory_from_the_south'),'wichita':F('Boeing_Wichita'),
 'homendy':F('Chair-Homendy-2024'),'cabin1':F('Flydubai'),'n704bfi':F('N704AL_2023-10-28_KBFI'),'inv0':F('Boeing_737-9_MAX_.jpg'),'inv1':F('Boeing__792'),
 'inv2':F('Boeing__793'),'inv3':F('Boeing__794'),'inv4':F('Boeing__795'),'inv5':F('Boeing__796'),'train1':F('Plane_Train_-_Flickr_-_brewbooks.jpg'),
 'train2':F('brewbooks_1_'),'pdxair':F('Portland_International_Airport_Aerial'),'pdxnight':F('Portland_at_night'),'renton7648':F('Renton_7648'),
 'kerry6':F('Pa_737'),'kerry7':F('Pacific_Regi'),'swcab':F('Southwest_737_MAX_8_Cabin'),'wjcab':F('WestJet')}
def p(k,**o): return ('p',img[k],o)
def g(n,**o): return ('g',G(n),o)
def v(src,ss,**o): return ('v',src,dict(ss=ss,**o))
X=[
 (0.0,)+p('cabhole',zoom=[1.3,1.08]),(S(0,3.6),)+p('exthole',zoom=[1.0,1.18],pan=[0.62,0.45,0.66,0.42]),
 (S(1),)+g('t512'),(S(1,3.4),)+v(PDX,122.5),(S(2),)+p('cabhole_v',zoom=[1.0,1.12],pan=[0.5,0.4,0.5,0.5]),(S(3),)+p('inv0'),
 (S(4),)+p('inv1'),(S(5),)+p('inv2'),(S(6),)+p('n707',zoom=[1.0,1.1]),
 (S(8),)+p('inv4',zoom=[1.0,1.12]),(S(8,4.0),)+p('lab'),(S(9),)+g('plugbolts'),(S(11),)+p('plant',zoom=[1.0,1.1]),
 (S(12),)+p('n704ext',zoom=[1.0,1.15],pan=[0.4,0.5,0.45,0.5]),(S(12,4.7),)+g('title'),
 # PART 1
 (S(13),)+p('n931'),(S(14),)+p('n823'),(S(15),)+p('n913'),(S(16),)+p('wjcab'),(S(17),)+p('cabin1'),
 (S(18),)+p('dep1',pan=[0.45,0.5,0.55,0.5]),(S(19),)+p('n966'),(S(20),)+p('n966b'),(S(21),)+g('plugloc'),
 (S(22),)+p('inv3',zoom=[1.0,1.08]),(S(23),)+p('swcab'),(S(24),)+g('dims'),(S(25),)+v(PDX,340),(S(26),)+p('ckdark'),
 (S(27),)+p('dep2'),(S(28),)+g('plug'),(S(29),)+p('lab',zoom=[1.1,1.25]),(S(30),)+g('plug'),(S(32),)+p('yardlift'),
 (S(33),)+g('plugup'),(S(34),)+g('plug'),(S(35),)+g('plugbolts'),(S(37),)+p('yardnight',zoom=[1.0,1.12]),
 # PART 2
 (S(38),)+p('pdxair'),(S(39),)+g('onboard'),(S(40),)+p('n704bfi',zoom=[1.1,1.25],pan=[0.5,0.55,0.55,0.55]),(S(41),)+g('alt'),
 (S(42),)+p('ckdark',zoom=[1.15,1.3]),(S(43),)+v(CKN,20),(S(44),)+p('ckinv'),(S(44,4.6),)+p('ckday'),(S(45),)+v(ADR,300),
 (S(47),)+v(CKN,40),(S(48),)+v(PDX,500),(S(50),)+p('inv0'),(S(51),)+p('cabhole'),(S(52),)+p('inv1'),
 (S(53),)+p('cabhole_v',zoom=[1.1,1.25]),(S(54),)+g('seats'),(S(56),)+p('inv2',zoom=[1.1,1.2]),(S(57),)+g('seats'),
 (S(59),)+p('pdxair',zoom=[1.15,1.3],pan=[0.4,0.5,0.6,0.5]),(S(60),)+v(PDX,180),(S(61),)+g('landed'),
 # PART 3
 (S(63),)+p('inv5'),(S(64),)+p('map',zoom=[1.0,1.1]),(S(65),)+p('trees'),(S(66),)+p('yardnight'),(S(67),)+p('pdxnight'),
 (S(68),)+p('map',zoom=[1.3,1.5],pan=[0.4,0.35,0.42,0.38]),(S(70),)+p('lab'),(S(71),)+g('plug'),(S(72),)+p('yardlift',zoom=[1.15,1.3]),
 (S(73),)+p('exthole'),(S(74),)+g('plug'),(S(77),)+p('inv4'),(S(79),)+p('n704ext'),(S(80),)+p('n704bfi'),
 # PART 4
 (S(81),)+p('plant'),(S(82),)+p('rentonair'),(S(83),)+p('wichita'),(S(84),)+p('fuselrail'),(S(85),)+p('train1'),
 (S(86),)+g('route'),(S(88),)+p('rentonS'),(S(89),)+p('kerry7',zoom=[1.2,1.35],pan=[0.25,0.3,0.3,0.3]),(S(90),)+g('sept'),
 (S(93),)+p('kerry6',zoom=[1.3,1.45],pan=[0.2,0.3,0.25,0.3]),(S(95),)+g('sept'),(S(96),)+g('plugbolts'),(S(97),)+g('plugup'),
 (S(98),)+g('sept'),(S(99),)+p('yardlift'),(S(100),)+p('plant',zoom=[1.15,1.3]),(S(101),)+g('sept'),(S(102),)+g('plug'),
 # PART 5
 (S(103),)+p('rollout'),(S(104),)+p('renton7648'),(S(105),)+g('record'),(S(106),)+p('kerry7',zoom=[1.2,1.3],pan=[0.7,0.3,0.65,0.3]),
 (S(107),)+g('record'),(S(109),)+p('plant',pan=[0.3,0.5,0.4,0.5]),(S(110),)+g('record'),(S(111),)+g('norecord'),(S(113),)+p('rentonair'),
 (S(115),)+p('n704bfi'),(S(115,5.0),)+p('n707'),(S(116),)+p('inv0'),(S(117),)+p('kerry6',zoom=[1.2,1.3],pan=[0.6,0.4,0.55,0.4]),
 (S(118),)+g('days30'),(S(120),)+p('inv5'),(S(121),)+g('tenyrs'),(S(123),)+p('rentonS'),(S(124),)+g('plug'),
 # PART 6
 (S(125),)+p('ckdark'),(S(126),)+p('dep1'),(S(127),)+p('n966'),(S(128),)+('v','graphics/counter.mp4',{'ss':0,'speed':0.68}),
 (S(131),)+p('cabhole'),(S(132),)+g('lights'),(S(133),)+p('n913'),(S(134),)+g('lights'),(S(135),)+p('n704ext'),
 (S(136),)+p('plant'),(S(137),)+p('kerry7',zoom=[1.2,1.35],pan=[0.3,0.3,0.25,0.3]),
 # PART 7
 (S(138),)+g('grounded'),(S(139),)+p('inv3'),(S(140),)+p('rentonair'),(S(141),)+p('rentonS'),(S(142),)+g('recs'),
 (S(143),)+p('homendy'),(S(143,4.0),)+g('verdict'),
 # ENDING
 (S(144),)+p('n823'),(S(145),)+p('lab'),(S(146),)+g('paper'),(S(147),)+p('plant'),(S(148),)+p('dep2'),(S(149),)+p('yardlift'),
 (S(150),)+v(PDX,360),(S(151),)+g('seats'),(S(152),)+g('norecord'),(S(153),)+g('plugbolts'),(S(154),)+p('n704ext'),
 (S(155),)+p('n704bfi',zoom=[1.0,1.15]),(S(155,4.6),)+g('end'),
]
KIND={'v':'vid','p':'img','g':'gfx'}
out=[]
for t,k,ref,o in X:
    e={'t':t,'kind':KIND[k],'src':ref}; e.update(o)
    if k=='p': e.setdefault('sat',1.0)
    out.append(e)
ts=[e['t'] for e in out]; assert ts==sorted(ts),[(a,b) for a,b in zip(ts,ts[1:]) if b<a]
END=round(T[155]+11.5,2)
d=[b-a for a,b in zip(ts,ts[1:]+[END])]
print('shots',len(out),'min',round(min(d),2),'max',round(max(d),2))
for e,x in zip(out,d):
    if x<1.3 or x>10: print('  dur',round(x,2),e['t'],e['src'][-40:])
json.dump({'audio':'vo/full_voiceover.mp3','end':END,'output':'output/alaska_1282_v1.mp4','shots':out},open(os.path.join(HERE,'edl.json'),'w'),indent=1)
