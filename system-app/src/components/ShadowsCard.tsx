import { StyleSheet, Text, View } from 'react-native';
import { s, Win } from './ui';
import { C, F } from '../theme';
import { SHADOW_BONUS, SHADOW_MAX_LV, SHADOW_XP_PER_LV, shadowDays, shadowDmg, shadowMult, STATS, type Game } from '../game/logic';

/** Living shadows: level, loyalty and the damage they deal to the boss every night. */
export default function ShadowsCard({ g }: { g: Game }) {
  const need = shadowDays(g);
  const total = g.shadows.reduce((a, sh) => a + shadowDmg(sh), 0);
  return (
    <Win title="АРМІЯ ТІНЕЙ" tone={C.vio} icon="✦">
      {g.shadows.length ? <>
        <Text style={[s.small, { marginBottom: 8 }]}>
          Разом: +{Math.round((shadowMult(g) - 1) * 100)}% EXP і золота, до {total} шкоди босу щоночі. Тінь б’є тільки тоді, коли ти виконав її звичку. Закинеш звичку — вірність падає, і на нулі тінь іде.
        </Text>
        {g.shadows.map(sh => (
          <View key={sh.id} style={st.row}>
            <View style={st.badge}><Text style={st.lv}>{sh.lv}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={s.qt}>{sh.name}</Text>
              <Text style={s.small}>{STATS[sh.stat]} · {shadowDmg(sh)} шкоди щоночі · +{SHADOW_BONUS * 100}%</Text>
              {sh.lv < SHADOW_MAX_LV && <View style={st.bar}><View style={[st.fill, { width: `${(sh.xp / SHADOW_XP_PER_LV) * 100}%` }]} /></View>}
              <View style={{ flexDirection: 'row', gap: 3, marginTop: 6, alignItems: 'center' }}>
                <Text style={[s.small, { fontSize: 11, marginRight: 4 }]}>вірність</Text>
                {Array.from({ length: 7 }, (_, i) => <View key={i} style={[st.pip, i < sh.loyal && { backgroundColor: sh.loyal <= 2 ? C.red : C.vio }]} />)}
              </View>
            </View>
          </View>
        ))}
      </> : <Text style={s.small}>Тримай будь-яку звичку {need} днів поспіль, і вона стане твоєю тінню. Тінь росте, поки ти тримаєш звичку, щоночі б’є боса і дає +{SHADOW_BONUS * 100}% до нагород.</Text>}
    </Win>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#b388ff22' },
  badge: { width: 40, height: 40, borderRadius: 8, borderWidth: 1.5, borderColor: C.vio, backgroundColor: '#070a14', alignItems: 'center', justifyContent: 'center' },
  lv: { fontFamily: F.d, fontSize: 18, color: C.vio },
  bar: { height: 4, backgroundColor: C.field, borderRadius: 2, overflow: 'hidden', marginTop: 6 },
  fill: { height: '100%', backgroundColor: C.vio },
  pip: { width: 12, height: 6, borderRadius: 2, backgroundColor: '#b388ff22' },
});
