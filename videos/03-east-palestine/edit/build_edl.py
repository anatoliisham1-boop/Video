#!/usr/bin/env python3
"""Build edl.json for video 3 (East Palestine) anchored to vo/timeline.json sentences."""
import json, os
HERE=os.path.dirname(os.path.abspath(__file__)); VDIR=os.path.dirname(HERE)
TL=json.load(open(os.path.join(VDIR,'vo/timeline.json'))); T=[s['start'] for s in TL]
FM='footage/main'
def F(sub):
    m=[f for f in sorted(os.listdir(os.path.join(VDIR,FM))) if sub in f]; assert m,sub; return f'{FM}/{m[0]}'
S=lambda i,d=0.0: round(T[i]+d,2)
G=lambda n: f'graphics/{n}.png'
N=lambda n: f'footage/ntsb/f-{n:03d}.png'
BR=F('NTSB_B-Roll'); MAR=F('Trains_in_Marion'); SMK=F('night_of_the_accident_longer'); CIRA=F('CIRA')
img={'wreck':F('2023_Ohio_train_derailment'),'aerial':F('Aerial_view_Norfolk'),'overhead':F('Overhead_aerial'),
 'smk1':F('LM1f00v'),'smk2':F('Lr99SLI'),'smk3':F('VM4GXiC'),'smk4':F('v0wn4mB'),'ngsuit':F('Support_Team_prepares_to_enter_an_incident_area_to_assess_and_monitor_public_'),
 'ngkneel':F('monit_233'),'creek1':F('AV5Fy8q'),'creek2':F('XJM0c0r'),'creek3':F('Digging_up'),'park':F('Entrance_to_East'),
 'down1':F('East_Palestine_OH_downtown'),'down2':F('East_Palestine_Ohio_August'),'town':F('East_Palestine_Ohio.jpg'),
 'dd1':F('Defect_Detector.jpg'),'ddb':F('Defect_Detector_bungalow'),'hbd':F('HBD_DD1'),'hbd2':F('Hor_Bearing'),'rdd':F('Railway-defect-detectors.jpg'),
 'horse':F('Horseshoe_Curve'),'hopper':F('Covered_Hopper'),'hear1':F('Pal_301'),'hear2':F('Palestine_Ohi.jpg'),'air':F('Air_monitoring'),
 'salem':N(6),'vcmcars':N(8),'prd':N(9),'vbdiag':N(10),'vbcloud':N(11),'marks1':N(12),'marks2':N(13),'hbdsite':N(14),'journal':N(16),'cup':N(17),
 'cup2':N(19),'journal2':N(20),'punct':N(21),'placard':N(26),'placards':N(27),'sitemap':N(30),'hbdmap':N(31),'routemap':N(3)}
def p(k,**o): return ('p',img[k],o)
def g(n,**o): return ('g',G(n),o)
def v(src,ss,**o): return ('v',src,dict(ss=ss,**o))
X=[
 # COLD OPEN
 (0.0,)+p('vbcloud',zoom=[1.25,1.05],pan=[0.5,0.42,0.5,0.45]),(S(1),)+g('t437'),(S(3),)+v(BR,96),(S(4),)+p('vcmcars',zoom=[1.0,1.12]),
 (S(4,4.2),)+p('wreck',zoom=[1.05,1.18]),(S(5),)+g('blast'),(S(6),)+p('vbdiag'),(S(6,2.6),)+p('vbcloud',zoom=[1.0,1.15],pan=[0.5,0.5,0.5,0.4]),
 (S(7),)+p('hear2'),(S(8),)+g('verdict'),(S(9),)+v(SMK,1),(S(10),)+p('salem',zoom=[1.0,1.35],pan=[0.5,0.3,0.52,0.28]),
 (S(10,6.0),)+g('title'),
 # PART 1
 (S(11),)+v(MAR,48.5),(S(12),)+v(MAR,70.5),(S(13),)+v(MAR,57),(S(14),)+g('train'),(S(15),)+g('route'),
 (S(17),)+v(MAR,79),(S(17,5.0),)+v(MAR,141),(S(18),)+p('horse',zoom=[1.0,1.1]),(S(19),)+p('hopper',zoom=[1.0,1.12]),
 (S(20),)+v(MAR,82,speed=0.6),(S(21),)+g('bearing'),(S(22),)+p('hopper',zoom=[1.12,1.25],pan=[0.5,0.7,0.5,0.75]),(S(23),)+p('cup2',zoom=[1.0,1.08]),(S(25),)+g('bearing'),
 (S(26),)+p('journal2'),(S(27),)+p('journal',zoom=[1.0,1.15]),
 # PART 2
 (S(28),)+p('dd1'),(S(29),)+p('hbd',zoom=[1.0,1.12]),(S(29,5.0),)+g('hbd'),(S(30,1.5),)+p('ddb'),(S(31),)+p('hbdmap',zoom=[1.0,1.06]),
 (S(32),)+g('hbd1'),(S(33),)+v(MAR,61),(S(35),)+p('down2'),(S(36),)+p('salem',zoom=[1.0,1.4],pan=[0.5,0.35,0.55,0.25]),(S(37),)+g('hbd2'),
 (S(38),)+p('rdd'),(S(39),)+g('hbd2'),(S(40),)+v(MAR,192),(S(41),)+p('hbd2'),(S(42),)+p('hbdsite',zoom=[1.0,1.1]),
 (S(43),)+v(MAR,148),(S(44),)+g('hbd3'),(S(45),)+g('alarm'),(S(48),)+v(SMK,0.5,sat=0.9),(S(49),)+p('marks1',zoom=[1.0,1.12]),
 (S(49,4.0),)+v(BR,108),
 # PART 3
 (S(50),)+p('aerial',zoom=[1.0,1.1]),(S(51),)+g('cars'),(S(52),)+v(BR,145),(S(53),)+p('punct',zoom=[1.0,1.15]),(S(54),)+p('smk2'),
 (S(55),)+v(SMK,4),(S(56),)+p('smk3',zoom=[1.05,1.15]),(S(57),)+p('smk1'),(S(59),)+p('smk4',zoom=[1.0,1.12]),
 (S(60),)+p('placard',zoom=[1.0,1.1]),(S(61),)+g('t904'),(S(63),)+p('ngkneel'),(S(64),)+p('smk2',zoom=[1.1,1.25]),
 (S(65),)+p('sitemap',zoom=[1.0,1.1]),(S(66),)+p('placards',zoom=[1.0,1.1]),(S(67),)+g('evac'),(S(67,3.6),)+p('down1'),
 # PART 4
 (S(68),)+v(BR,128),(S(69),)+p('vcmcars',zoom=[1.0,1.15],pan=[0.7,0.5,0.75,0.5]),(S(70),)+g('vcm'),(S(71),)+p('prd',zoom=[1.0,1.12],pan=[0.3,0.5,0.25,0.5]),
 (S(71,5.5),)+p('prd',zoom=[1.1,1.2],pan=[0.72,0.5,0.75,0.5]),(S(72),)+v(SMK,8),(S(73),)+p('wreck'),(S(74),)+p('prd',zoom=[1.3,1.5],pan=[0.28,0.4,0.3,0.35]),
 (S(76),)+g('poly'),(S(77),)+v(MAR,150),(S(78),)+v(BR,165),(S(79),)+p('prd',zoom=[1.2,1.3],pan=[0.72,0.45,0.72,0.4]),(S(80),)+v(BR,160),(S(81),)+g('poly'),(S(83),)+g('blast'),(S(84),)+g('q1'),
 # PART 5
 (S(85),)+p('hear1'),(S(86),)+v(MAR,143),(S(87),)+v(BR,22),(S(88),)+p('ngsuit'),(S(89),)+g('oxy'),
 (S(90),)+v(BR,150),(S(92),)+g('temps'),(S(94),)+g('oxy'),(S(95),)+p('hear2',zoom=[1.1,1.2]),(S(96),)+g('room'),(S(97),)+p('hear1',zoom=[1.1,1.2]),
 (S(98),)+p('town'),(S(99),)+p('down1',zoom=[1.1,1.2]),(S(100),)+g('min13'),(S(101),)+p('park'),
 # PART 6
 (S(103),)+p('sitemap',zoom=[1.1,1.25]),(S(104),)+v(BR,100),(S(105),)+p('vbdiag'),(S(106),)+p('vbcloud',zoom=[1.0,1.2],pan=[0.5,0.6,0.5,0.45]),
 (S(107),)+p('aerial',zoom=[1.15,1.0]),(S(108),)+p('vbcloud',zoom=[1.2,1.4],pan=[0.5,0.35,0.5,0.3]),(S(108,5.0),)+p('ngsuit',zoom=[1.05,1.15]),(S(109),)+p('down2'),(S(110),)+v(MAR,196),
 (S(111),)+p('creek1'),(S(112),)+p('creek3'),(S(114),)+g('costs'),
 # ENDING
 (S(115),)+g('report'),(S(116),)+p('journal'),(S(117),)+p('hbdsite'),(S(117,5.0),)+g('hbd3'),(S(118),)+p('punct'),
 (S(119),)+p('vbcloud',zoom=[1.0,1.1]),(S(119,3.5),)+g('verdict'),(S(120),)+g('chain1'),(S(121),)+g('chain1'),(S(122),)+g('chain2'),(S(123),)+g('chain3'),
 (S(124),)+g('chain5'),(S(125),)+g('chain6'),(S(126),)+p('park',zoom=[1.0,1.12]),(S(127),)+p('town'),(S(127,5.5),)+p('vbcloud',zoom=[1.0,1.15]),
 (S(127,10.4),)+g('end'),
]
KIND={'v':'vid','p':'img','g':'gfx'}
out=[]
for t,k,ref,o in X:
    e={'t':t,'kind':KIND[k],'src':ref}; e.update(o)
    if k=='p': e.setdefault('sat',1.0)
    out.append(e)
ts=[e['t'] for e in out]; assert ts==sorted(ts),[(a,b) for a,b in zip(ts,ts[1:]) if b<a]
END=round(TL[-1]['end']+5.0,2)
d=[b-a for a,b in zip(ts,ts[1:]+[END])]
print('shots',len(out),'min',round(min(d),2),'max',round(max(d),2),'END',END)
for e,x in zip(out,d):
    if x<1.3 or x>10: print('  dur',round(x,2),e['t'],e['src'][-40:])
json.dump({'audio':'vo/full_voiceover.mp3','end':END,'output':'output/east_palestine_v1.mp4','shots':out},open(os.path.join(HERE,'edl.json'),'w'),indent=1)
