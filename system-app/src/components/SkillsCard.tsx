import { StyleSheet, Text, View } from 'react-native';
import { s, Win } from './ui';
import { C, F } from '../theme';
import { hasPerk, PERKS, STATS, type Game } from '../game/logic';

const TONE = '#7dd3fc';

/** Skills unlock automatically when a stat reaches its threshold. */
export default function SkillsCard({ g }: { g: Game }) {
  const open = PERKS.filter(p => hasPerk(g, p.id)).length;
  return (
    <Win title="НАВИЧКИ" tone={TONE} icon="✧">
      <Text style={[s.small, { marginBottom: 8 }]}>Відкрито {open} з {PERKS.length}. Навичка відкривається сама, коли характеристика досягає потрібного рівня. Вклади очки з нового рівня туди, куди хочеш рости.</Text>
      {PERKS.map(p => {
        const on = hasPerk(g, p.id), v = g.st[p.stat];
        return (
          <View key={p.id} style={[st.row, on && { borderColor: TONE, backgroundColor: '#7dd3fc12' }]}>
            <View style={s.row}>
              <Text style={[st.name, { color: on ? TONE : C.ink }]}>{on ? '✧ ' : ''}{p.name}</Text>
              <Text style={[s.small, { color: on ? TONE : C.mut }]}>{STATS[p.stat]} {Math.min(v, p.need)}/{p.need}</Text>
            </View>
            <Text style={[s.small, { marginTop: 2 }]}>{p.desc}</Text>
            {!on && <View style={st.bar}><View style={[st.fill, { width: `${Math.min(1, v / p.need) * 100}%` }]} /></View>}
          </View>
        );
      })}
    </Win>
  );
}

const st = StyleSheet.create({
  row: { borderWidth: 1, borderColor: '#2bc6ff22', borderRadius: 4, padding: 10, marginBottom: 8 },
  name: { fontFamily: F.d, fontSize: 15, flexShrink: 1, paddingRight: 8 },
  bar: { height: 4, backgroundColor: C.field, borderRadius: 2, overflow: 'hidden', marginTop: 8 },
  fill: { height: '100%', backgroundColor: TONE },
});
