import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { RARE_COLOR, itemById } from '../game/logic';

/**
 * A standalone icon for each gear item (viewBox 64×64).
 * Locked items are drawn as a dark silhouette so the shape hints at what is still to find.
 */
export default function ItemIcon({ id, size = 56, locked = false }: { id: string; size?: number; locked?: boolean }) {
  const it = itemById(id);
  const glow = it ? RARE_COLOR[it.rare] : '#4fd8ff';
  const metal = locked ? '#141b2a' : '#dfe8ff';
  const dark = locked ? '#0e1420' : '#2a2f3c';
  const line = locked ? '#2a3a50' : glow;
  const P = (d: string, fill: string, extra: object = {}, key?: string) => <Path key={key} d={d} fill={fill} stroke={line} strokeWidth={1.4} strokeLinejoin="round" {...extra} />;

  let art = null;
  switch (id) {
    case 'dagger': art = <G transform="rotate(35 32 32)">{P('M30 8 L34 8 L35 38 L29 38Z', metal)}{P('M22 38 H42 V42 H22Z', dark)}{P('M29.5 42 H34.5 V54 H29.5Z', locked ? dark : '#5a3b22')}</G>; break;
    case 'sword': art = <G transform="rotate(35 32 32)">{P('M30 4 L32 0 L34 4 L34.5 40 L29.5 40Z', locked ? metal : '#fff4cc')}{P('M20 40 H44 V44 H20Z', locked ? dark : '#ffd166')}{P('M29.5 44 H34.5 V58 H29.5Z', locked ? dark : '#5a3b22')}<Circle cx={32} cy={60} r={2.5} fill={locked ? dark : '#ffd166'} /></G>; break;
    case 'staff': art = <G transform="rotate(25 32 32)">{P('M30.5 18 H33.5 V62 H30.5Z', locked ? dark : '#6b4a2b')}<Circle cx={32} cy={12} r={8} fill={locked ? metal : '#4fd8ff'} stroke={line} strokeWidth={1.4} />{!locked && <Circle cx={32} cy={12} r={13} fill="#4fd8ff" opacity={0.25} />}</G>; break;
    case 'scythe': art = <G transform="rotate(20 32 32)">{P('M31 6 H34 V62 H31Z', dark)}{P('M33 7 Q6 2 2 26 Q14 12 33 14Z', locked ? metal : '#d9dde8')}</G>; break;
    case 'mask': art = <G>{P('M10 26 Q32 18 54 26 Q50 50 32 54 Q14 50 10 26Z', locked ? dark : '#0d1220')}{!locked && <><Rect x={18} y={30} width={10} height={3} rx={1.5} fill={glow} /><Rect x={36} y={30} width={10} height={3} rx={1.5} fill={glow} /></>}</G>; break;
    case 'band': art = <G>{P('M8 26 Q32 18 56 26 L56 34 Q32 26 8 34Z', locked ? dark : '#e0323f')}{P('M10 32 L2 50 L12 44 L14 34Z', locked ? dark : '#e0323f')}</G>; break;
    case 'horns': art = <G>{P('M24 46 Q10 30 16 8 Q22 28 32 40Z', locked ? dark : '#2a1520')}{P('M40 46 Q54 30 48 8 Q42 28 32 40Z', locked ? dark : '#2a1520')}</G>; break;
    case 'halo': art = <G><Ellipse cx={32} cy={32} rx={24} ry={9} fill="none" stroke={locked ? '#2a3a50' : '#ffd166'} strokeWidth={5} />{!locked && <Ellipse cx={32} cy={32} rx={28} ry={13} fill="none" stroke="#ffd166" strokeOpacity={0.3} strokeWidth={5} />}</G>; break;
    case 'cloak': art = P('M22 8 Q32 4 42 8 L52 58 Q32 62 12 58Z', locked ? dark : '#0f1a3a'); break;
    case 'wings': {
      const wing = (side: string) => [[48, 27, 6], [30, 27, 6], [12, 24, 5.5], [-6, 20, 5], [-24, 15, 4.5]].map(([ang, L, w], k) => P(`M0 0 Q${-L / 2} ${-w} ${-L} 0 Q${-L / 2} ${w} 0 0Z`, locked ? dark : '#fff7d6', { transform: `translate(30 38) rotate(${ang})`, opacity: locked ? 1 : 1 - k * 0.1 }, side + k));
      art = <G>{wing('l')}<G transform="translate(64 0) scale(-1 1)">{wing('r')}</G></G>;
      break;
    }
    case 'dwings': art = <G>{P('M32 30 L4 8 L8 28 L2 36 L12 40 L8 52 L22 46 L28 56Z', locked ? dark : '#2a0f2e')}{P('M32 30 L60 8 L56 28 L62 36 L52 40 L56 52 L42 46 L36 56Z', locked ? dark : '#2a0f2e')}</G>; break;
    case 'blades': art = <G>{[0, 1, 2, 3, 4, 5].map(k => <G key={k} transform={`rotate(${-75 + k * 30} 32 44)`}>{P('M30.5 10 L32 6 L33.5 10 L33.5 30 L30.5 30Z', metal)}<Rect x={28} y={30} width={8} height={2.5} fill={locked ? dark : '#ffd166'} /></G>)}</G>; break;
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {art}
      {locked && <Path d="M28 26 Q28 20 32 20 Q37 20 37 25 Q37 29 32 31 L32 35 M32 40 L32 42" stroke="#5f7d92" strokeWidth={3} fill="none" strokeLinecap="round" />}
    </Svg>
  );
}
