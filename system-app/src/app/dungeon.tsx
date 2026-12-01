import { Pressable, StyleSheet, Text, View } from 'react-native';
import Avatar from '../components/Avatar';
import GeoCard from '../components/GeoCard';
import { Btn, s, Screen, Win } from '../components/ui';
import { useGame } from '../state/GameContext';
import { C, F, RANK_COLOR, tierOf } from '../theme';
import { canOpenGate, daysLeftInWeek, equip, itemById, ITEMS, openGate, RARE_COLOR, RARE_NAME, rankOf, STATS, toggleGateTask, type Slot } from '../game/logic';

const SLOT_NAME: Record<Slot, string> = { weapon: 'Зброя', head: 'Голова', back: 'Спина' };

export default function DungeonScreen() {
  const { g, apply, now } = useGame();
  if (!g) return null;
  const gate = g.gate, open = gate?.state === 'open', can = canOpenGate(g, new Date(now));
  const r = rankOf(g.lv);

  return (
    <Screen title="ПІДЗЕМЕЛЛЯ" gold={g.gold}>
      <GeoCard />

      <Win title={open ? `БРАМА РАНГУ ${gate!.rank}` : 'БРАМА'} tone={C.vio} icon="▣">
        {open ? renderGateOpen() : can ? (
          <>
            <View style={st.portal}><View style={st.portalIn}><Text style={[st.portalT, { color: RANK_COLOR[r[1]] }]}>{r[1]}</Text></View></View>
            <Text style={[s.txt, { textAlign: 'center', marginBottom: 6 }]}>Біля тебе з’явилася брама рангу {r[1]}.</Text>
            <Text style={[s.small, { textAlign: 'center', marginBottom: 14 }]}>3 важкі випробування за 48 годин. Нагорода: рідкісне спорядження для аватара, EXP і золото. Провал: −20 HP. Одна брама на тиждень.</Text>
            <Btn label="Увійти в браму" tone={C.vio} wide onPress={() => apply((d, m) => openGate(d, new Date(), m))} />
          </>
        ) : (
          <>
            <Text style={[s.txt, { textAlign: 'center' }]}>
              {gate?.state === 'cleared' ? 'Брама цього тижня зачищена.' : 'Брама цього тижня закрилася.'}
            </Text>
            {gate?.drop && <Text style={[s.small, { textAlign: 'center', color: RARE_COLOR[itemById(gate.drop)!.rare] }]}>Здобуто: {itemById(gate.drop)!.name}</Text>}
            <Text style={[s.small, { textAlign: 'center', marginTop: 6 }]}>Нова брама відкриється через {daysLeftInWeek(new Date(now))} дн. (у понеділок).</Text>
          </>
        )}
      </Win>

      <Win title="СПОРЯДЖЕННЯ" tone={C.gold} icon="◆">
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Avatar lv={g.lv} st={g.st} hp={g.hp} look={g.look} shadows={0} streak={g.streak} rankColor={r[2]} tier={tierOf(g.lv)} size={130} gear={g.gear} />
          <View style={{ flex: 1, gap: 8 }}>
            {(Object.keys(SLOT_NAME) as Slot[]).map(sl => {
              const it = itemById(g.gear[sl]);
              return (
                <View key={sl}>
                  <Text style={s.small}>{SLOT_NAME[sl]}</Text>
                  <Text style={[s.txt, { fontFamily: F.m, color: it ? RARE_COLOR[it.rare] : C.mut }]}>{it ? it.name : 'порожньо'}</Text>
                </View>
              );
            })}
          </View>
        </View>
        <Text style={[s.small, { marginTop: 12, marginBottom: 8 }]}>Зібрано {g.inv.length} з {ITEMS.length}. Натисни на предмет, щоб вдягнути або зняти.</Text>
        <View style={st.grid}>
          {ITEMS.map(it => {
            const have = g.inv.includes(it.id), on = g.gear[it.slot] === it.id, col = RARE_COLOR[it.rare];
            return (
              <Pressable key={it.id} disabled={!have} onPress={() => apply(d => equip(d, it.id))} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !have }}
                style={[st.cell, have && { borderColor: col + '88' }, on && { borderColor: col, backgroundColor: col + '22' }]}>
                <Text style={[st.cellName, { color: have ? col : '#4a6275' }]} numberOfLines={2}>{have ? it.name : '???'}</Text>
                <Text style={[s.small, { fontSize: 11, lineHeight: 15 }]}>{SLOT_NAME[it.slot]} · {RARE_NAME[it.rare]}</Text>
                {on && <Text style={[s.small, { fontSize: 11, color: col }]}>вдягнуто</Text>}
              </Pressable>
            );
          })}
        </View>
      </Win>
    </Screen>
  );

  function renderGateOpen() {
    const gt = g!.gate!, sec = Math.max(0, Math.floor((gt.until - now) / 1000));
    const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60;
    const done = gt.tasks.filter(t => t.done).length;
    return (
      <>
        <View style={[s.row, { marginBottom: 6 }]}>
          <Text style={s.small}>Зачищено {done} / 3</Text>
          <Text style={[st.timer, sec < 6 * 3600 && { color: C.red }]}>{h} год {String(m).padStart(2, '0')} хв</Text>
        </View>
        {gt.tasks.map((t, i) => (
          <Pressable key={t.name} onPress={() => apply((d, ms) => toggleGateTask(d, i, ms))} style={[s.item, { paddingVertical: 12 }]} accessibilityRole="checkbox" accessibilityState={{ checked: t.done }}>
            <View style={[st.box, t.done && { backgroundColor: C.vio }]}>{t.done && <Text style={{ color: C.bg, fontFamily: F.b }}>✓</Text>}</View>
            <View style={{ flex: 1 }}>
              <Text style={[s.qt, t.done && { color: C.mut, textDecorationLine: 'line-through' }]}>{t.name}</Text>
              <Text style={s.small}>{STATS[t.stat]}</Text>
            </View>
          </Pressable>
        ))}
        <Text style={[s.small, { marginTop: 10 }]}>Система вірить тобі на слово. Обманеш її — обманеш себе.</Text>
      </>
    );
  }
}

const st = StyleSheet.create({
  portal: { alignSelf: 'center', width: 120, height: 150, borderRadius: 60, borderWidth: 3, borderColor: C.vio, padding: 8, marginBottom: 14, shadowColor: C.vio, shadowOpacity: 0.9, shadowRadius: 22, shadowOffset: { width: 0, height: 0 }, elevation: 10 },
  portalIn: { flex: 1, borderRadius: 54, backgroundColor: '#1a0f3a', borderWidth: 1, borderColor: '#b388ff66', alignItems: 'center', justifyContent: 'center' },
  portalT: { fontFamily: F.d, fontSize: 54, lineHeight: 62 },
  timer: { fontFamily: F.d, fontSize: 18, color: C.vio },
  box: { width: 26, height: 26, borderRadius: 4, borderWidth: 1.5, borderColor: C.vio, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '31%', flexGrow: 1, minHeight: 78, borderWidth: 1, borderColor: '#2bc6ff22', borderRadius: 4, padding: 8, justifyContent: 'space-between' },
  cellName: { fontFamily: F.d, fontSize: 13, lineHeight: 16 },
});
