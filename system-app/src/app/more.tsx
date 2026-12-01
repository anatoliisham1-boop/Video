import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ResetBtn } from '../components/modals';
import { play, setSoundOn, SFX_NAMES, soundOn, type Sfx } from '../sound';
import { Btn, s, Screen, Win } from '../components/ui';
import { useGame } from '../state/GameContext';
import { C, F } from '../theme';
import { ACHIEVEMENTS, devTools, buy, SHADOW_BONUS, SHADOW_DAYS, SHOP } from '../game/logic';

const RULES = [
  'Кожне виконане завдання дає EXP і золото та б\'є боса. Усі завдання за день — бонус +50 EXP.',
  'Серія ідеальних днів: +10% нагород за день, до +100%.',
  'Новий рівень: +3 очки характеристик і повне HP. Ранг: E (1–9), D (10–19), C (20–29), B (30–39), A (40–59), S (60+).',
  'Не виконав усе до півночі — штрафна зона: −HP, серія скидається, з\'являється штрафне завдання, EXP ×0.5.',
  'Раз на день (9:00–21:00) — позачергове завдання на 2 години: +60 EXP, +30 ◆, +1 характеристика. Провал: −10 HP.',
  'Щотижня — бос. Переміг до неділі: +200 EXP, +100 ◆, +3 очки. Не встиг: −25 HP.',
  'Щотижня — брама підземелля: 3 випробування за 48 годин. Нагорода — спорядження для аватара. Провал: −20 HP.',
  `Звичка ${SHADOW_DAYS} днів поспіль стає тінню: вона з'являється поруч з аватаром і дає +${SHADOW_BONUS * 100}% до нагород.`,
  'Аватар росте з тобою: одяг змінюється з рангом, Сила робить плечі ширшими, Спритність додає швидкість, Інтелект запалює очі, Сприйняття — іскри.',
  'Кроки з телефона зараховуються самі: завдання «Кроки» заповнюється, коли ходиш, а випробування брами «10 000 кроків» закривається автоматично.',
  'Раз на день (7:00–20:00) можна відкрити браму на мапі біля справжнього парку чи пам’ятки за 1, 3 або 5 км. Дійди туди — отримаєш EXP, золото, +1 Спритність і +1 Сприйняття. Штрафу за провал немає.',
  'Підтверджене цінується більше: кроки з телефона дають ×1.5, завдання з таймером ×1.25. Завдання на хвилини закриваються тільки таймером.',
  'Система помічає неможливе: 4 завдання за хвилину або «біг 3 км» без кроків на телефоні. Тоді вона спитає, чи це правда. Чесне «ні» забирає нагороду, але не карає.',
  'Штрафна зона: якщо підключено кроки, після провального дня треба пройти 3 000 кроків за 4 години (старт після 7:00 або о 12:00). Не встиг — −1 рівень.',
  'Навички відкриваються, коли характеристика досягає 20 або 25: Друге дихання, Чуття мисливця, Легкі ноги, Руйнівник, Швидке навчання.',
  'Тіні живі: ростуть до 10 рівня, щоночі б’ють боса, якщо ти виконав їхню звичку, і йдуть, якщо закинути звичку на тиждень.',
  'HP 0 — смерть: −1 рівень і половина золота.',
];

export default function MoreScreen() {
  const { g, apply, reset, enableNotifications } = useGame();
  const [notif, setNotif] = useState<'idle' | 'on' | 'off'>('idle');
  const [sfx, setSfx] = useState(soundOn());
  if (!g) return null;

  return (
    <Screen title="ЩЕ" gold={g.gold}>
      <Win title="МАГАЗИН" tone={C.gold} icon="◆">
        <Text style={[s.small, { marginBottom: 6 }]}>Нагороди з реального життя. Купуй їх золотом, а не відмовками.</Text>
        {SHOP.map(([name, price], i) => (
          <View key={name} style={s.item}>
            <Text style={[s.txt, { flex: 1 }]}>{name}</Text>
            <Btn label={`${price} ◆`} tone={C.gold} disabled={g.gold < price} onPress={() => apply((d, m) => buy(d, i, m))} />
          </View>
        ))}
      </Win>

      <Win title="ДОСЯГНЕННЯ" tone={C.gold} icon="★">
        <Text style={[s.small, { marginBottom: 8 }]}>Відкрито {g.ach.length} з {ACHIEVEMENTS.length} · кожне +25 ◆</Text>
        <View style={st.achGrid}>
          {ACHIEVEMENTS.map(a => {
            const on = g.ach.includes(a.id);
            return (
              <View key={a.id} style={[st.ach, on && { borderColor: C.gold, backgroundColor: '#ffd16614' }]}>
                <Text style={[st.achName, { color: on ? C.gold : C.mut }]}>{on ? a.name : '???'}</Text>
                <Text style={[s.small, { fontSize: 12, lineHeight: 16 }]}>{a.desc}</Text>
              </View>
            );
          })}
        </View>
      </Win>

      <Win title="ЖУРНАЛ" icon="≡">
        {g.log.length ? g.log.slice(0, 30).map((l, i) => (
          <Text key={i} style={[s.small, st.logLine, { color: l.c === 'p' ? C.cy : l.c === 'n' ? C.red : l.c === 'g' ? C.gold : C.mut }]}>{l.t}</Text>
        )) : <Text style={s.small}>Система фіксуватиме тут кожну твою дію.</Text>}
      </Win>

      <Win title="ПРАВИЛА СИСТЕМИ" icon="?">
        {RULES.map((t, i) => <Text key={i} style={[s.small, { marginBottom: 6 }]}>• {t}</Text>)}
      </Win>

      <Win title="НАЛАШТУВАННЯ" tone={C.mut} icon="⚙">
        {Platform.OS !== 'web' && <>
          <Text style={[s.small, { marginBottom: 8 }]}>Нагадування: о 20:00 і 23:00, позачергові завдання, брама і бос.</Text>
          <Btn label={notif === 'on' ? 'Нагадування увімкнено ✓' : 'Увімкнути нагадування'} onPress={async () => setNotif((await enableNotifications()) ? 'on' : 'off')} />
          {notif === 'off' && <Text style={[s.small, { color: C.red, marginTop: 6 }]}>Дозвіл не надано. Увімкни сповіщення для «Система» в налаштуваннях телефону.</Text>}
        </>}
        <View style={{ marginTop: 14 }}>
          <Btn label={sfx ? 'Звуки Системи: увімкнено' : 'Звуки Системи: вимкнено'} tone={sfx ? C.cy : C.mut} onPress={() => { const v = !sfx; setSfx(v); setSoundOn(v); if (v) play('window', true); }} />
          <Text style={[s.small, { marginTop: 6 }]}>Звуки грають, тільки коли на айфоні вимкнено беззвучний режим, і не зупиняють твою музику. Прослухати:</Text>
          <View style={st.sfxRow}>
            {(Object.keys(SFX_NAMES) as Sfx[]).map(k => (
              <Pressable key={k} onPress={() => play(k, true)} style={st.sfxChip}><Text style={[s.small, { color: C.cy }]}>▶ {SFX_NAMES[k]}</Text></Pressable>
            ))}
          </View>
        </View>
        <ResetBtn onReset={reset} />
      </Win>

      {__DEV__ && (
        <Win title="ТЕСТУВАННЯ" tone={C.red} icon="⚒">
          <Text style={[s.small, { marginBottom: 8 }]}>Видно тільки в тестовій версії (Expo Go). У збірку для App Store не потрапить.</Text>
          <View style={{ gap: 8 }}>
            <Btn label="Нова брама на мапі зараз" tone={C.red} onPress={() => apply(d => devTools.newGeo(d))} />
            <Btn label="Зарахувати прихід до брами на мапі" tone={C.red} disabled={g.geo?.state !== 'active'} onPress={() => apply((d, m) => devTools.arriveGeo(d, m))} />
            <Btn label="Нова тижнева брама зараз" tone={C.red} onPress={() => apply(d => devTools.newGate(d))} />
            <Btn label="Позачергове завдання зараз" tone={C.red} onPress={() => apply(d => devTools.emergencyNow(d, new Date()))} />
            <Btn label="Наступний день (як справжня північ, зі штрафами)" tone={C.red} onPress={() => apply(d => devTools.nextDay(d))} />
            <Btn label="+100 EXP" tone={C.red} onPress={() => apply((d, m) => devTools.xp(d, m))} />
            <Btn label="Штрафна зона зараз" tone={C.red} onPress={() => apply(d => devTools.zoneNow(d))} />
            <Btn label="Штрафна зона: +1000 кроків" tone={C.red} disabled={g.zone?.state !== 'active'} onPress={() => apply((d, m) => devTools.zoneSteps(d, m))} />
            <Btn label="+5 до всіх характеристик (навички)" tone={C.red} onPress={() => apply(d => devTools.stats5(d))} />
            <Btn label="Додати тестову тінь" tone={C.red} onPress={() => apply(d => devTools.testShadow(d))} />
          </View>
        </Win>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  achGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ach: { width: '48%', flexGrow: 1, borderWidth: 1, borderColor: '#2bc6ff33', borderRadius: 4, padding: 10 },
  achName: { fontFamily: F.d, fontSize: 14, marginBottom: 2 },
  sfxRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  sfxChip: { borderWidth: 1, borderColor: '#2bc6ff55', borderRadius: 4, paddingHorizontal: 10, paddingVertical: 8 },
  logLine: { paddingVertical: 3, borderBottomWidth: 1, borderBottomColor: '#2bc6ff14' },
});
