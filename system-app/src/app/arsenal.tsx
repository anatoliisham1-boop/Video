import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Avatar from '../components/Avatar';
import ItemIcon from '../components/ItemIcon';
import { Btn, s, Screen, Win } from '../components/ui';
import { useGame } from '../state/GameContext';
import { C, F, RANK_COLOR, TIERS, tierOf } from '../theme';
import { equip, itemById, ITEMS, RARE_COLOR, RARE_NAME, rankOf, RANKS, type Item, type Slot } from '../game/logic';

const SLOTS: [Slot, string][] = [['weapon', 'Зброя'], ['head', 'Голова'], ['back', 'Спина']];
const WEIGHT = { rare: 6, epic: 3, legend: 1 } as const;
const RANK_LV: Record<string, number> = Object.fromEntries(RANKS.map(r => [r[1], r[0]]));

export default function ArsenalScreen() {
  const { g, apply } = useGame();
  const [open, setOpen] = useState<string | null>(null);
  if (!g) return null;
  const r = rankOf(g.lv);
  const left = ITEMS.filter(it => !g.inv.includes(it.id));
  const total = left.reduce((a, it) => a + WEIGHT[it.rare], 0);
  const chance = (rare: Item['rare']) => (total ? Math.round((left.filter(i => i.rare === rare).reduce((a, i) => a + WEIGHT[i.rare], 0) / total) * 100) : 0);
  const sel = itemById(open || undefined);

  return (
    <Screen title="АРСЕНАЛ" gold={g.gold}>
      <Win title="ТВОЄ СПОРЯДЖЕННЯ" tone={C.gold} icon="◆">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar lv={g.lv} st={g.st} hp={g.hp} look={g.look} shadows={0} streak={g.streak} rankColor={r[2]} tier={tierOf(g.lv)} size={140} gear={g.gear} />
          <View style={{ flex: 1, gap: 10 }}>
            {SLOTS.map(([sl, name]) => {
              const it = itemById(g.gear[sl]);
              return (
                <View key={sl} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={[st.slot, it && { borderColor: RARE_COLOR[it.rare] }]}>{it ? <ItemIcon id={it.id} size={30} /> : <Text style={s.small}>—</Text>}</View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.small, { fontSize: 11 }]}>{name}</Text>
                    <Text style={[s.txt, { fontFamily: F.m, fontSize: 14, color: it ? RARE_COLOR[it.rare] : C.mut }]} numberOfLines={1}>{it ? it.name : 'порожньо'}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
        <View style={st.progress}><View style={[st.progressFill, { width: `${(g.inv.length / ITEMS.length) * 100}%` }]} /></View>
        <Text style={s.small}>
          Зібрано {g.inv.length} з {ITEMS.length} ·{' '}
          {(['rare', 'epic', 'legend'] as const).map((k, i) => (
            <Text key={k} style={{ color: RARE_COLOR[k] }}>{i ? ' · ' : ''}{RARE_NAME[k].toLowerCase()} {ITEMS.filter(x => x.rare === k && g.inv.includes(x.id)).length}/{ITEMS.filter(x => x.rare === k).length}</Text>
          ))}
        </Text>
      </Win>

      {SLOTS.map(([sl, name]) => (
        <Win key={sl} title={name.toUpperCase()} tone={C.cy} icon="◇">
          <View style={st.grid}>
            {ITEMS.filter(it => it.slot === sl).map(it => {
              const have = g.inv.includes(it.id), on = g.gear[sl] === it.id, col = RARE_COLOR[it.rare];
              return (
                <Pressable key={it.id} onPress={() => setOpen(it.id)} accessibilityRole="button" accessibilityLabel={have ? it.name : 'Ще не здобуто'}
                  style={({ pressed }) => [st.cell, have && { borderColor: col + '99', backgroundColor: col + '10', shadowColor: col, shadowOpacity: on ? 0.9 : 0.35 }, on && { borderColor: col, borderWidth: 2 }, pressed && { opacity: 0.7 }]}>
                  <ItemIcon id={it.id} size={52} locked={!have} />
                  <Text style={[st.cellName, { color: have ? col : '#4a6275' }]} numberOfLines={2}>{have ? it.name : '???'}</Text>
                  <Text style={[st.rare, { color: have ? col : '#4a6275' }]}>{RARE_NAME[it.rare]}</Text>
                  {on && <Text style={[st.on, { backgroundColor: col }]}>НА ТОБІ</Text>}
                </Pressable>
              );
            })}
          </View>
        </Win>
      ))}

      <Win title="ОДЯГ РАНГІВ" tone={C.vio} icon="✦">
        <Text style={[s.small, { marginBottom: 10 }]}>Одяг не купується і не випадає. Система видає новий комплект за кожен ранг.</Text>
        <View style={st.ranks}>
          {TIERS.map((t, i) => {
            const got = tierOf(g.lv) >= i;
            return (
              <View key={t} style={[st.rankCell, got && { borderColor: RANK_COLOR[t] }]}>
                <View style={{ opacity: got ? 1 : 0.18 }}>
                  <Avatar lv={Math.max(g.lv, RANK_LV[t])} st={g.st} hp={100} look={g.look} shadows={0} streak={0} rankColor={RANK_COLOR[t]} tier={i} size={78} />
                </View>
                <Text style={[st.rankT, { color: got ? RANK_COLOR[t] : '#4a6275' }]}>{t}</Text>
                <Text style={[s.small, { fontSize: 11 }]}>{got ? 'отримано' : `рівень ${RANK_LV[t]}`}</Text>
              </View>
            );
          })}
        </View>
      </Win>

      <Text style={[s.small, { textAlign: 'center' }]}>
        Шанс з тижневої брами зараз: <Text style={{ color: RARE_COLOR.rare }}>рідкісний {chance('rare')}%</Text> · <Text style={{ color: RARE_COLOR.epic }}>епічний {chance('epic')}%</Text> · <Text style={{ color: RARE_COLOR.legend }}>легендарний {chance('legend')}%</Text>
      </Text>

      <Modal visible={!!sel} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <View style={s.ov}>
          {sel && (() => {
            const have = g.inv.includes(sel.id), on = g.gear[sel.slot] === sel.id, col = RARE_COLOR[sel.rare];
            return (
              <View style={{ width: '100%', maxWidth: 420 }}>
                <Win title={have ? sel.name.toUpperCase() : '???'} tone={have ? col : C.mut} icon="◆">
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <ItemIcon id={sel.id} size={96} locked={!have} />
                    {have && <Avatar lv={g.lv} st={g.st} hp={g.hp} look={g.look} shadows={0} streak={g.streak} rankColor={col} tier={tierOf(g.lv)} size={140} gear={{ ...g.gear, [sel.slot]: sel.id }} />}
                  </View>
                  <Text style={[s.small, { textAlign: 'center', color: have ? col : C.mut, marginTop: 4 }]}>{RARE_NAME[sel.rare]} · {SLOTS.find(x => x[0] === sel.slot)![1]}</Text>
                  <Text style={[s.txt, { textAlign: 'center', marginVertical: 10 }]}>{have ? sel.desc : 'Цей предмет ще не здобуто.'}</Text>
                  {!have && <Text style={[s.small, { textAlign: 'center', marginBottom: 12 }]}>Як отримати: зачистити тижневу браму підземелля (предмет гарантовано) або дійти до брами на мапі (шанс 25%). Легендарні випадають найрідше.</Text>}
                  <View style={{ gap: 8 }}>
                    {have && <Btn label={on ? 'Зняти' : 'Вдягнути'} tone={col} wide onPress={() => apply(d => equip(d, sel.id))} />}
                    <Btn label="Закрити" tone={C.mut} wide onPress={() => setOpen(null)} />
                  </View>
                </Win>
              </View>
            );
          })()}
        </View>
      </Modal>
    </Screen>
  );
}

const st = StyleSheet.create({
  slot: { width: 42, height: 42, borderRadius: 6, borderWidth: 1, borderColor: '#2bc6ff33', backgroundColor: '#02101d', alignItems: 'center', justifyContent: 'center' },
  progress: { height: 6, backgroundColor: C.field, borderRadius: 3, overflow: 'hidden', marginTop: 14, marginBottom: 6 },
  progressFill: { height: '100%', backgroundColor: C.gold },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '47%', flexGrow: 1, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6, borderRadius: 6, borderWidth: 1, borderColor: '#2bc6ff1f', backgroundColor: '#02101d', shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0 },
  cellName: { fontFamily: F.d, fontSize: 13, lineHeight: 16, textAlign: 'center', marginTop: 6, minHeight: 32 },
  rare: { fontFamily: F.m, fontSize: 11, marginTop: 2 },
  on: { position: 'absolute', top: 6, right: 6, fontFamily: F.b, fontSize: 9, color: '#04060c', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 3, overflow: 'hidden' },
  ranks: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rankCell: { width: '31%', flexGrow: 1, alignItems: 'center', borderWidth: 1, borderColor: '#2bc6ff1f', borderRadius: 6, paddingVertical: 8 },
  rankT: { fontFamily: F.d, fontSize: 20, lineHeight: 24 },
});
