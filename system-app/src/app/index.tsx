import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Avatar from '../components/Avatar';
import { LookModal } from '../components/modals';
import StepsCard from '../components/StepsCard';
import { Bar, Btn, KV, s, Screen, Win } from '../components/ui';
import { useGame } from '../state/GameContext';
import { C, F, tierOf } from '../theme';
import { JOBS, need, rankOf, SHADOW_BONUS, SHADOW_DAYS, setLook, shadowMult, spendPoint, STAT_KEYS, STATS, titleOf, topStat } from '../game/logic';

export default function StatusScreen() {
  const { g, apply } = useGame();
  const [styling, setStyling] = useState(false);
  if (!g) return null;
  const r = rankOf(g.lv), mx = Math.max(20, ...STAT_KEYS.map(k => g.st[k]));

  return (
    <Screen title="[ СИСТЕМА ]" gold={g.gold}>
      <Win title="СТАТУС">
        <View style={st.avatarBox}>
          <Avatar lv={g.lv} st={g.st} hp={g.hp} look={g.look} shadows={g.shadows.length} streak={g.streak} rankColor={r[2]} tier={tierOf(g.lv)} size={230} gear={g.gear} />
          <Pressable onPress={() => setStyling(true)} style={st.styleBtn} hitSlop={8} accessibilityRole="button"><Text style={[s.small, { color: C.cy }]}>Вигляд ✎</Text></Pressable>
        </View>
        <View style={st.who}>
          <View style={[st.rank, { borderColor: r[2], shadowColor: r[2] }]}><Text style={[st.rankT, { color: r[2], textShadowColor: r[2] }]}>{r[1]}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={st.lvn}>{g.lv} <Text style={[s.small, { fontSize: 15 }]}>рівень</Text></Text>
            <KV k="Гравець" v={g.name || 'Безіменний'} />
            <KV k="Клас" v={g.lv < 5 ? 'Немає (з 5 рівня)' : JOBS[topStat(g)]} />
            <KV k="Титул" v={titleOf(g.lv)} />
          </View>
        </View>
        <Bar label="HP" value={`${g.hp} / 100`} pct={g.hp / 100} color={C.red} />
        <Bar label="EXP" value={`${g.xp} / ${need(g.lv)}`} pct={g.xp / need(g.lv)} color={C.cy} />
        <View style={{ marginTop: 14, gap: 6 }}>
          {STAT_KEYS.map(k => (
            <View key={k} style={st.stat}>
              <Text style={[s.txt, { width: 108 }]}>{STATS[k]}</Text>
              <View style={st.mini}><View style={[st.miniFill, { width: `${(g.st[k] / mx) * 100}%` }]} /></View>
              <Text style={st.stV}>{g.st[k]}</Text>
              <Btn label="+" small disabled={!g.pts} onPress={() => apply(d => spendPoint(d, k))} />
            </View>
          ))}
        </View>
        {!!g.pts && <Text style={[s.txt, { color: C.gold, marginTop: 8 }]}>Доступно очок: {g.pts}. Розподіли їх кнопками «+».</Text>}
        {g.penalty && <View style={st.pen}><Text style={[s.txt, { color: '#ffd0d8' }]}><Text style={{ fontFamily: F.d, color: C.red }}>ШТРАФНА ЗОНА</Text> · EXP ×0.5, доки не виконаєш штрафне завдання.</Text></View>}
      </Win>

      <StepsCard />

      <Win title="ТІНІ" tone={C.vio} icon="✦">
        {g.shadows.length ? <>
          <Text style={[s.small, { marginBottom: 8 }]}>Разом тіні дають +{Math.round((shadowMult(g) - 1) * 100)}% EXP і золота.</Text>
          {g.shadows.map(sh => (
            <View key={sh.id} style={s.item}>
              <View style={st.shadowDot} />
              <View style={{ flex: 1 }}><Text style={s.qt}>{sh.name}</Text><Text style={s.small}>{STATS[sh.stat]} · пробуджена {sh.born}</Text></View>
              <Text style={[s.small, { color: C.vio }]}>+{SHADOW_BONUS * 100}%</Text>
            </View>
          ))}
        </> : <Text style={s.small}>Тримай будь-яку звичку {SHADOW_DAYS} днів поспіль, і вона стане твоєю тінню: з’явиться поруч з аватаром і назавжди даватиме +{SHADOW_BONUS * 100}% до нагород.</Text>}
      </Win>

      {styling && <LookModal visible g={g} onClose={() => setStyling(false)} onSave={look => { apply(d => setLook(d, look)); setStyling(false); }} />}
    </Screen>
  );
}

const st = StyleSheet.create({
  avatarBox: { alignItems: 'center', marginTop: -6, marginBottom: 8 },
  styleBtn: { position: 'absolute', top: 0, right: 0, borderWidth: 1, borderColor: '#2bc6ff66', borderRadius: 4, paddingHorizontal: 10, paddingVertical: 6 },
  who: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  rank: { width: 84, height: 84, borderWidth: 2, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000a', shadowOpacity: 0.8, shadowRadius: 16, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  rankT: { fontFamily: F.d, fontSize: 60, lineHeight: 70, textShadowRadius: 14 },
  lvn: { fontFamily: F.d, fontSize: 34, color: C.ink, lineHeight: 40 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mini: { flex: 1, height: 6, backgroundColor: C.field, borderRadius: 2, overflow: 'hidden' },
  miniFill: { height: '100%', backgroundColor: C.cy },
  stV: { fontFamily: F.d, fontSize: 18, color: C.ink, width: 36, textAlign: 'right' },
  pen: { marginTop: 14, padding: 10, borderWidth: 1, borderColor: C.red, backgroundColor: '#ff3b5c1a', borderRadius: 4 },
  shadowDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#070a14', borderWidth: 2, borderColor: C.vio },
});
