import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn, s, Win } from './ui';
import { LookEditor } from './modals';
import { C, F } from '../theme';
import { finishOnboarding, PRESETS, STATS, tick, type Game, type Look, type Msg } from '../game/logic';

type Props = { g: Game; apply: (fn: (d: Game, msgs: Msg[]) => void) => void; enableNotifications: () => Promise<boolean> };

export default function Onboarding({ g, apply, enableNotifications }: Props) {
  const [stepN, setStep] = useState(0);
  const [refused, setRefused] = useState(false);
  const [name, setName] = useState('');
  const [look, setLook] = useState<Look>(g.look);
  const [picks, setPicks] = useState<number[]>(Platform.OS === 'ios' ? [0, 1, 5, 7, 9] : [1, 5, 7, 9]);
  const steps = 5;

  const finish = async (notify: boolean) => {
    if (notify) await enableNotifications();
    apply((d, msgs) => {
      finishOnboarding(d, name, look, picks);
      tick(d, new Date(), msgs);
      msgs.unshift({ title: 'РЕЄСТРАЦІЮ ЗАВЕРШЕНО', body: `Вітаю, ${d.name || 'гравцю'}.\nТвій ранг: E.\nТвоє перше щоденне завдання вже чекає.` });
    });
  };

  const toggle = (i: number) => setPicks(p => (p.includes(i) ? p.filter(x => x !== i) : p.length >= 8 ? p : [...p, i]));

  return (
    <View style={[s.root, { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }]}>
      <View style={[s.glow, { top: -160, left: -120, backgroundColor: '#0d2a4a' }]} />
      <View style={[s.glow, { bottom: -180, right: -140, backgroundColor: '#1b0f3a' }]} />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={[s.scroll, { flexGrow: 1, justifyContent: 'center' }]} keyboardShouldPersistTaps="handled">
            <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }}>
              {Array.from({ length: steps }, (_, i) => <View key={i} style={{ width: i === stepN ? 22 : 8, height: 4, borderRadius: 2, backgroundColor: i <= stepN ? C.cy : '#2bc6ff33' }} />)}
            </View>

            {stepN === 0 && (
              <Win title="СИСТЕМА">
                <Text style={{ fontFamily: F.d, fontSize: 64, lineHeight: 72, color: C.cy, textAlign: 'center', textShadowColor: C.cy, textShadowRadius: 20 }}>!</Text>
                <Text style={[s.txt, { textAlign: 'center', fontSize: 17, lineHeight: 26, marginBottom: 18 }]}>
                  {refused ? 'Відмова неможлива.\nСистема вже обрала тебе.' : 'Виявлено гравця, що відповідає умовам.\n\nБажаєш стати гравцем?'}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {!refused && <View style={{ flex: 1 }}><Btn label="Ні" tone={C.mut} wide onPress={() => setRefused(true)} /></View>}
                  <View style={{ flex: 1 }}><Btn label={refused ? '…Гаразд' : 'Так'} wide onPress={() => setStep(1)} /></View>
                </View>
              </Win>
            )}

            {stepN === 1 && (
              <Win title="РЕЄСТРАЦІЯ">
                <Text style={[s.txt, { marginBottom: 10 }]}>Як Системі до тебе звертатися?</Text>
                <TextInput style={s.input} placeholder="Ім'я або нікнейм" placeholderTextColor={C.mut} value={name} onChangeText={setName} maxLength={20} autoFocus returnKeyType="next" onSubmitEditing={() => setStep(2)} />
                <View style={{ marginTop: 14 }}><Btn label="Далі" wide onPress={() => setStep(2)} /></View>
              </Win>
            )}

            {stepN === 2 && (
              <Win title="ТВІЙ АВАТАР">
                <Text style={[s.small, { textAlign: 'center' }]}>Це ти на рангу E. Одяг, сяйво і тіні з’являтимуться, коли ти ростимеш.</Text>
                <LookEditor g={g} look={look} set={setLook} />
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
                  <View style={{ flex: 1 }}><Btn label="Назад" tone={C.mut} wide onPress={() => setStep(1)} /></View>
                  <View style={{ flex: 1 }}><Btn label="Далі" wide onPress={() => setStep(3)} /></View>
                </View>
              </Win>
            )}

            {stepN === 3 && (
              <Win title="ЩОДЕННЕ ЗАВДАННЯ">
                <Text style={[s.small, { marginBottom: 10 }]}>Обери 3–5 звичок для старту. Не бери забагато: краще виконувати все щодня, ніж падати в штрафну зону. Свої завдання додаси пізніше.</Text>
                {PRESETS.map((p, i) => {
                  const on = picks.includes(i);
                  return (
                    <Pressable key={p.name} onPress={() => toggle(i)} style={[s.item, { paddingVertical: 10 }]} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
                      <View style={{ width: 24, height: 24, borderRadius: 4, borderWidth: 1.5, borderColor: C.cy, backgroundColor: on ? C.cy : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                        {on && <Text style={{ color: C.bg, fontFamily: F.b }}>✓</Text>}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.qt}>{p.name}</Text>
                        <Text style={s.small}>{STATS[p.stat]}{p.n > 1 ? ` · ${p.n} ${p.u}` : ''}{p.auto ? ' · рахується автоматично' : ''}</Text>
                      </View>
                    </Pressable>
                  );
                })}
                <Text style={[s.small, { marginTop: 10, color: picks.length > 5 ? C.gold : C.mut }]}>Обрано: {picks.length}{picks.length > 5 ? ' — це сміливо' : ''}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                  <View style={{ flex: 1 }}><Btn label="Назад" tone={C.mut} wide onPress={() => setStep(2)} /></View>
                  <View style={{ flex: 1 }}><Btn label="Далі" wide disabled={!picks.length} onPress={() => setStep(4)} /></View>
                </View>
              </Win>
            )}

            {stepN === 4 && (
              <Win title="ПРАВИЛА">
                {[
                  ['Щодня', 'Виконуй щоденне завдання до півночі. Інакше — штрафна зона і втрата HP.'],
                  ['Раптово', 'Раз на день Система дасть позачергове завдання на 2 години.'],
                  ['Щотижня', 'Бос, якого б\'ють твої завдання, і брама підземелля з рідкісним спорядженням.'],
                  ['Назавжди', 'Звичка 7 днів поспіль стає тінню, що йде поруч з тобою.'],
                ].map(([h, t]) => (
                  <View key={h} style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
                    <Text style={{ fontFamily: F.d, color: C.cy, width: 82 }}>{h}</Text>
                    <Text style={[s.txt, { flex: 1 }]}>{t}</Text>
                  </View>
                ))}
                <Text style={[s.small, { marginVertical: 8 }]}>Система нагадуватиме про невиконані завдання, позачергові квести й боса. Без нагадувань гра втрачає половину сенсу.</Text>
                <Btn label="Увімкнути нагадування і почати" wide onPress={() => finish(true)} />
                <Pressable onPress={() => finish(false)} style={{ paddingVertical: 12, alignItems: 'center' }}>
                  <Text style={[s.small, { textDecorationLine: 'underline' }]}>Почати без нагадувань</Text>
                </Pressable>
              </Win>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
