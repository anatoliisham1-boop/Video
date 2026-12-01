import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { EYE_COLORS, HAIR_COLORS, SKINS, type Look, type Slot, type StatKey } from '../game/logic';

export type AvatarProps = {
  lv: number; st: Record<StatKey, number>; hp: number; look: Look; shadows: number; streak: number;
  rankColor: string; tier: number; size?: number; gear?: Partial<Record<Slot, string>>;
};

// Outfit palette per rank tier: E, D, C, B, A, S
const OUTFIT = [
  { top: '#5b6170', top2: '#4a4f5c', legs: '#2f3b52', shoe: '#d8dde6', line: '' },
  { top: '#1e3a6e', top2: '#172d56', legs: '#1a2440', shoe: '#e6f6ff', line: '#4fd8ff' },
  { top: '#1b1f2a', top2: '#3b4b63', legs: '#161a24', shoe: '#2a2f3c', line: '#7dff9a' },
  { top: '#121826', top2: '#0c111c', legs: '#10141e', shoe: '#1a1f2b', line: '#ffd166' },
  { top: '#2a3550', top2: '#1c2540', legs: '#151b2e', shoe: '#2a3550', line: '#4fd8ff' },
  { top: '#0d0b1a', top2: '#1a1530', legs: '#0b0916', shoe: '#1a1530', line: '#b388ff' },
];

const rnd = (seed: number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

export default function Avatar({ lv, st, hp, look, shadows, streak, rankColor, tier, size = 260, gear = {} }: AvatarProps) {
  const [bob] = useState(() => new Animated.Value(0));
  const [lift] = useState(() => bob.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }));
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(bob, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [bob]);

  const o = OUTFIT[Math.min(5, Math.max(0, tier))];
  const skin = SKINS[look.skin] ?? SKINS[1], hair = HAIR_COLORS[look.hairColor] ?? HAIR_COLORS[0];
  const eye = tier >= 5 ? '#b388ff' : EYE_COLORS[look.eyes] ?? EYE_COLORS[0];
  const str = Math.min(1.35, 1 + Math.max(0, st.STR - 10) * 0.015);
  const glow = Math.min(1, 0.15 + lv / 60 + Math.max(0, st.INT - 10) * 0.01);
  const tired = hp < 40, happy = streak >= 3;
  const cx = 120, tw = 30 * str, aw = 11 * str; // half torso width, arm width
  const r = rnd(7 + tier);

  return (
    <Animated.View style={{ width: size, height: size * 1.2, transform: [{ translateY: lift }] }}>
      <Svg width="100%" height="100%" viewBox="0 0 240 288">
        <Defs>
          <RadialGradient id="aura" cx="50%" cy="48%" r="50%">
            <Stop offset="0" stopColor={rankColor} stopOpacity={0.55 * glow} />
            <Stop offset="0.6" stopColor={rankColor} stopOpacity={0.12 * glow} />
            <Stop offset="1" stopColor={rankColor} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="floor" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={rankColor} stopOpacity={0.5} />
            <Stop offset="1" stopColor={rankColor} stopOpacity={0} />
          </RadialGradient>
        </Defs>

        <Ellipse cx={cx} cy={140} rx={118} ry={140} fill="url(#aura)" />
        {/* perception: floating motes */}
        {Array.from({ length: Math.min(18, Math.max(0, st.PER - 8)) }, (_, i) => (
          <Circle key={i} cx={20 + r() * 200} cy={20 + r() * 230} r={1 + r() * 1.6} fill={rankColor} opacity={0.35 + r() * 0.5} />
        ))}
        <Ellipse cx={cx} cy={270} rx={80} ry={12} fill="url(#floor)" />

        {/* shadows: habits turned into companions */}
        {Array.from({ length: Math.min(4, shadows) }, (_, i) => {
          const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), x = cx + side * (78 + row * 26), s = 0.62 - row * 0.1;
          return (
            <G key={'sh' + i} transform={`translate(${x} ${262 - row * 6}) scale(${s})`} opacity={0.9 - row * 0.2}>
              <Path d="M-26 0 L-22 -70 Q-30 -120 0 -126 Q30 -120 22 -70 L26 0Z" fill="#070a14" stroke="#b388ff" strokeOpacity={0.5} strokeWidth={2} />
              <Circle cx={0} cy={-142} r={20} fill="#070a14" stroke="#b388ff" strokeOpacity={0.5} strokeWidth={2} />
              <Rect x={-11} y={-146} width={8} height={4} rx={2} fill="#b388ff" />
              <Rect x={3} y={-146} width={8} height={4} rx={2} fill="#b388ff" />
            </G>
          );
        })}

        {/* agility: speed lines */}
        {st.AGI >= 14 && [0, 1, 2].map(i => (
          <G key={'sp' + i} opacity={0.55}>
            <Line x1={cx - 52 - i * 4} y1={214 + i * 14} x2={cx - 30} y2={214 + i * 14} stroke={rankColor} strokeWidth={2} strokeLinecap="round" />
            <Line x1={cx + 30} y1={221 + i * 14} x2={cx + 52 + i * 4} y2={221 + i * 14} stroke={rankColor} strokeWidth={2} strokeLinecap="round" />
          </G>
        ))}

        {/* back gear */}
        {gear.back === 'cloak' && <Path d={`M${cx - tw} 110 Q${cx} 98 ${cx + tw} 110 L${cx + tw + 20} 250 Q${cx} 262 ${cx - tw - 20} 250Z`} fill="#0f1a3a" stroke="#4fd8ff" strokeOpacity={0.5} strokeWidth={1.5} />}
        {(gear.back === 'wings' || gear.back === 'dwings') && [-1, 1].map(sd => (
          <G key={'w' + sd}>
            {gear.back === 'wings'
              ? [0, 1, 2, 3].map(k => <Path key={k} d={`M${cx + sd * 18} ${124 + k * 6} Q${cx + sd * (70 + k * 6)} ${70 + k * 22} ${cx + sd * (96 - k * 8)} ${96 + k * 26} Q${cx + sd * (60 - k * 4)} ${120 + k * 14} ${cx + sd * 18} ${140 + k * 6}Z`} fill="#fff7d6" opacity={0.85 - k * 0.15} stroke="#ffd166" strokeWidth={1} />)
              : <Path d={`M${cx + sd * 16} 122 L${cx + sd * 96} 70 L${cx + sd * 88} 112 L${cx + sd * 100} 126 L${cx + sd * 80} 140 L${cx + sd * 88} 166 L${cx + sd * 60} 158 L${cx + sd * 50} 182 L${cx + sd * 20} 150Z`} fill="#2a0f2e" stroke="#ff5c8a" strokeWidth={1.5} strokeLinejoin="round" />}
          </G>
        ))}
        {gear.back === 'blades' && [0, 1, 2, 3, 4, 5].map(k => {
          const a = (-150 + k * 24) * Math.PI / 180, x = cx + Math.cos(a) * 82, y = 140 + Math.sin(a) * 82, deg = (a * 180) / Math.PI + 90;
          return <G key={'bl' + k} transform={`translate(${x} ${y}) rotate(${deg})`}><Path d="M0 -26 L4 -18 L3 10 L-3 10 L-4 -18Z" fill="#dfe8ff" stroke="#ffd166" strokeWidth={1} /><Rect x={-7} y={10} width={14} height={3} fill="#ffd166" /><Rect x={-1.5} y={13} width={3} height={8} fill="#5a3b22" /></G>;
        })}

        {/* cape (rank S) */}
        {tier >= 5 && <Path d={`M${cx - tw} 112 Q${cx} 100 ${cx + tw} 112 L${cx + tw + 26} 262 Q${cx} 274 ${cx - tw - 26} 262Z`} fill="#2a1450" stroke="#b388ff" strokeOpacity={0.6} strokeWidth={1.5} />}
        {/* long coat tail (rank B) */}
        {tier === 3 && <Path d={`M${cx - tw - 2} 150 L${cx - tw - 10} 236 L${cx + tw + 10} 236 L${cx + tw + 2} 150Z`} fill={o.top2} stroke={o.line} strokeWidth={1.5} />}
        {/* ponytail behind */}
        {look.hair === 3 && <Path d={`M${cx + 18} 62 Q${cx + 44} 74 ${cx + 34} 118 Q${cx + 28} 92 ${cx + 12} 76Z`} fill={hair} />}
        {/* long hair behind */}
        {look.hair === 1 && <Path d={`M${cx - 30} 66 Q${cx - 36} 112 ${cx - 26} 124 L${cx + 26} 124 Q${cx + 36} 112 ${cx + 30} 66Z`} fill={hair} />}
        {/* hood (rank E) */}
        {tier === 0 && <Path d={`M${cx - 34} 104 Q${cx - 38} 52 ${cx} 46 Q${cx + 38} 52 ${cx + 34} 104Z`} fill={o.top2} />}

        {/* legs */}
        <Rect x={cx - 21} y={186} width={18} height={72} rx={6} fill={o.legs} />
        <Rect x={cx + 3} y={186} width={18} height={72} rx={6} fill={o.legs} />
        <Rect x={cx - 25} y={252} width={24} height={10} rx={4} fill={o.shoe} />
        <Rect x={cx + 1} y={252} width={24} height={10} rx={4} fill={o.shoe} />
        {tier >= 4 && <><Rect x={cx - 21} y={214} width={18} height={14} rx={3} fill={o.top2} stroke={o.line} strokeWidth={1} /><Rect x={cx + 3} y={214} width={18} height={14} rx={3} fill={o.top2} stroke={o.line} strokeWidth={1} /></>}

        {/* arms */}
        <Rect x={cx - tw - aw + 2} y={112} width={aw} height={70} rx={aw / 2} fill={o.top} stroke={tier >= 2 ? o.line : 'none'} strokeOpacity={0.4} strokeWidth={1} />
        <Rect x={cx + tw - 2} y={112} width={aw} height={70} rx={aw / 2} fill={o.top} stroke={tier >= 2 ? o.line : 'none'} strokeOpacity={0.4} strokeWidth={1} />
        <Circle cx={cx - tw - aw / 2 + 2} cy={184} r={6.5} fill={tier >= 3 ? '#1a1f2b' : skin} />
        <Circle cx={cx + tw + aw / 2 - 2} cy={184} r={6.5} fill={tier >= 3 ? '#1a1f2b' : skin} />

        {/* torso */}
        <Path d={`M${cx - tw} 110 Q${cx} 102 ${cx + tw} 110 L${cx + tw - 4} 192 L${cx - tw + 4} 192Z`} fill={o.top} stroke={tier >= 2 ? o.line : 'none'} strokeOpacity={0.45} strokeWidth={1.2} />
        {tier === 0 && <><Path d={`M${cx - 14} 152 h28 v16 h-28Z`} fill={o.top2} /><Line x1={cx - 6} y1={112} x2={cx - 8} y2={132} stroke="#cfd5df" strokeWidth={1.5} /><Line x1={cx + 6} y1={112} x2={cx + 8} y2={132} stroke="#cfd5df" strokeWidth={1.5} /></>}
        {tier === 1 && <><Line x1={cx} y1={108} x2={cx} y2={190} stroke="#0d1b36" strokeWidth={2} /><Line x1={cx - tw + 3} y1={114} x2={cx - tw + 6} y2={188} stroke={o.line} strokeWidth={2.5} /><Line x1={cx + tw - 3} y1={114} x2={cx + tw - 6} y2={188} stroke={o.line} strokeWidth={2.5} /></>}
        {tier === 2 && <><Path d={`M${cx - tw + 6} 118 Q${cx} 112 ${cx + tw - 6} 118 L${cx + tw - 10} 160 Q${cx} 168 ${cx - tw + 10} 160Z`} fill={o.top2} stroke={o.line} strokeOpacity={0.7} strokeWidth={1.2} /><Rect x={cx - tw + 3} y={176} width={tw * 2 - 6} height={7} fill="#3a2a1a" /><Path d={`M${cx + tw - 6} 178 l12 30 l-4 2 l-12 -28Z`} fill="#cfd8e6" /></>}
        {tier === 3 && <><Path d={`M${cx - 10} 108 L${cx} 150 L${cx + 10} 108`} fill="none" stroke={o.line} strokeWidth={2} /><Line x1={cx - tw + 2} y1={112} x2={cx - tw + 6} y2={190} stroke={o.line} strokeWidth={1.5} /><Line x1={cx + tw - 2} y1={112} x2={cx + tw - 6} y2={190} stroke={o.line} strokeWidth={1.5} /></>}
        {tier >= 4 && <><Path d={`M${cx - tw + 4} 116 Q${cx} 110 ${cx + tw - 4} 116 L${cx + tw - 8} 170 Q${cx} 180 ${cx - tw + 8} 170Z`} fill={o.top2} stroke={o.line} strokeWidth={1.5} /><Path d={`M${cx} 122 L${cx + 8} 140 L${cx} 158 L${cx - 8} 140Z`} fill={o.line} opacity={0.85} /><Path d={`M${cx - tw - aw} 108 Q${cx - tw} 96 ${cx - tw + 10} 112 L${cx - tw - aw + 2} 128Z`} fill={o.top2} stroke={o.line} strokeWidth={1.5} /><Path d={`M${cx + tw + aw} 108 Q${cx + tw} 96 ${cx + tw - 10} 112 L${cx + tw + aw - 2} 128Z`} fill={o.top2} stroke={o.line} strokeWidth={1.5} /></>}

        {/* weapon in the right hand */}
        {(() => {
          const hx = cx + tw + aw / 2 - 2, hy = 184;
          switch (gear.weapon) {
            case 'dagger': return <G><Path d={`M${hx - 2} ${hy - 6} L${hx} ${hy - 40} L${hx + 4} ${hy - 6}Z`} fill="#c9d4ea" stroke="#4fd8ff" strokeWidth={1} /><Rect x={hx - 7} y={hy - 7} width={16} height={3} fill="#2a2f3c" /></G>;
            case 'sword': return <G><Path d={`M${hx - 3} ${hy - 6} L${hx - 3} ${hy - 86} L${hx + 1} ${hy - 96} L${hx + 5} ${hy - 86} L${hx + 5} ${hy - 6}Z`} fill="#fff4cc" stroke="#ffd166" strokeWidth={1.5} /><Rect x={hx - 10} y={hy - 8} width={22} height={4} rx={2} fill="#ffd166" /><Rect x={hx - 1.5} y={hy - 4} width={5} height={12} fill="#5a3b22" /></G>;
            case 'staff': return <G><Rect x={hx - 2} y={hy - 92} width={5} height={150} rx={2} fill="#6b4a2b" /><Circle cx={hx + 0.5} cy={hy - 98} r={9} fill="#4fd8ff" opacity={0.9} /><Circle cx={hx + 0.5} cy={hy - 98} r={15} fill="#4fd8ff" opacity={0.2} /></G>;
            case 'scythe': return <G><Rect x={hx - 2} y={hy - 100} width={5} height={160} rx={2} fill="#2a1f33" /><Path d={`M${hx} ${hy - 100} Q${hx - 50} ${hy - 110} ${hx - 70} ${hy - 70} Q${hx - 44} ${hy - 92} ${hx} ${hy - 86}Z`} fill="#d9dde8" stroke="#b388ff" strokeWidth={1.5} /></G>;
            default: return null;
          }
        })()}

        {/* neck + head */}
        <Rect x={cx - 7} y={96} width={14} height={14} fill={skin} />
        <Ellipse cx={cx} cy={76} rx={25} ry={28} fill={skin} />
        {/* hair */}
        {look.hair === 2
          ? <Path d={`M${cx - 27} 74 L${cx - 30} 50 L${cx - 18} 58 L${cx - 14} 38 L${cx - 2} 52 L${cx + 6} 34 L${cx + 12} 52 L${cx + 26} 42 L${cx + 22} 60 L${cx + 30} 58 L${cx + 26} 76 Q${cx + 20} 58 ${cx} 58 Q${cx - 20} 58 ${cx - 27} 74Z`} fill={hair} />
          : <Path d={`M${cx - 27} 78 Q${cx - 30} 44 ${cx} 44 Q${cx + 30} 44 ${cx + 27} 78 Q${cx + 22} 60 ${cx + 6} 58 Q${cx - 4} 66 ${cx - 16} 60 Q${cx - 24} 64 ${cx - 27} 78Z`} fill={hair} />}
        {/* eyes */}
        {lv >= 10 && <><Ellipse cx={cx - 10} cy={80} rx={8} ry={5} fill={eye} opacity={0.35 * glow + 0.1} /><Ellipse cx={cx + 10} cy={80} rx={8} ry={5} fill={eye} opacity={0.35 * glow + 0.1} /></>}
        <Rect x={cx - 14} y={tired ? 80 : 77} width={8} height={tired ? 3 : 6} rx={2} fill={lv >= 10 || tier >= 5 ? eye : '#1b1340'} />
        <Rect x={cx + 6} y={tired ? 80 : 77} width={8} height={tired ? 3 : 6} rx={2} fill={lv >= 10 || tier >= 5 ? eye : '#1b1340'} />
        <Path d={tier >= 3 ? `M${cx - 16} 72 l10 2 M${cx + 16} 72 l-10 2` : `M${cx - 15} 72 l9 0 M${cx + 15} 72 l-9 0`} stroke={hair} strokeWidth={2.5} strokeLinecap="round" />
        {/* mouth */}
        <Path d={happy ? `M${cx - 6} 92 Q${cx} 97 ${cx + 6} 92` : tired ? `M${cx - 5} 94 Q${cx} 91 ${cx + 5} 94` : `M${cx - 5} 93 L${cx + 5} 93`} stroke="#5a2e22" strokeWidth={2} fill="none" strokeLinecap="round" />
        {tired && <Rect x={cx + 12} y={86} width={10} height={5} rx={1} fill="#f2efe6" transform={`rotate(-20 ${cx + 17} 88)`} />}
        {/* head gear */}
        {gear.head === 'mask' && <Path d={`M${cx - 24} 84 Q${cx} 80 ${cx + 24} 84 Q${cx + 20} 104 ${cx} 106 Q${cx - 20} 104 ${cx - 24} 84Z`} fill="#0d1220" stroke="#4fd8ff" strokeWidth={1.2} />}
        {gear.head === 'band' && <><Rect x={cx - 26} y={60} width={52} height={7} rx={2} fill="#e0323f" /><Path d={`M${cx - 24} 63 L${cx - 40} 74 L${cx - 36} 60Z`} fill="#e0323f" /></>}
        {gear.head === 'horns' && [-1, 1].map(sd => <Path key={'h' + sd} d={`M${cx + sd * 14} 54 Q${cx + sd * 30} 40 ${cx + sd * 26} 22 Q${cx + sd * 38} 40 ${cx + sd * 22} 60Z`} fill="#2a1520" stroke="#ff5c8a" strokeWidth={1.2} />)}
        {gear.head === 'halo' && <><Ellipse cx={cx} cy={36} rx={22} ry={6} fill="none" stroke="#ffd166" strokeWidth={3} /><Ellipse cx={cx} cy={36} rx={26} ry={9} fill="none" stroke="#ffd166" strokeOpacity={0.3} strokeWidth={4} /></>}
        {/* rank S crown of light */}
        {tier >= 5 && <Path d={`M${cx - 22} 46 L${cx - 14} 30 L${cx - 6} 42 L${cx} 26 L${cx + 6} 42 L${cx + 14} 30 L${cx + 22} 46`} fill="none" stroke="#b388ff" strokeWidth={2.5} strokeLinejoin="round" />}
      </Svg>
    </Animated.View>
  );
}
