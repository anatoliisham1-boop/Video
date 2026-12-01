import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Avatar from './Avatar';
import { Btn, s, Win } from './ui';
import { C, F, RANK_COLOR, TIERS, tierOf } from '../theme';
import { EYE_COLORS, HAIR_COLORS, HAIR_STYLES, itemById, RARE_COLOR, RARE_NAME, rankOf, SKINS, STAT_KEYS, STATS, type Game, type Look, type Msg, type StatKey } from '../game/logic';

export function SystemModal({ msg, g, onOk, onCancel }: { msg?: Msg; g: Game | null; onOk: () => void; onCancel: () => void }) {
  const item = itemById(msg?.item);
  const tone = msg ? (msg.red ? C.red : msg.shadow ? C.vio : msg.rank ? RANK_COLOR[msg.rank] : item ? RARE_COLOR[item.rare] : C.cy) : C.cy;
  return (
    <Modal visible={!!msg} transparent animationType="fade" onRequestClose={onOk}>
      <View style={s.ov}>
        {msg && <View style={{ width: '100%', maxWidth: 420 }}>
          <Win title={msg.title} tone={tone}>
            {msg.rank && <Text style={{ fontFamily: F.d, fontSize: 110, lineHeight: 120, textAlign: 'center', color: tone, textShadowColor: tone, textShadowRadius: 24 }}>{msg.rank}</Text>}
            {msg.shadow && <Text style={{ fontFamily: F.d, fontSize: 64, lineHeight: 76, textAlign: 'center', color: C.vio, textShadowColor: C.vio, textShadowRadius: 24 }}>✦</Text>}
            {item && g && <View style={{ alignItems: 'center' }}>
              <Avatar lv={g.lv} st={g.st} hp={g.hp} look={g.look} shadows={0} streak={g.streak} rankColor={tone} tier={tierOf(g.lv)} size={150} gear={{ [item.slot]: item.id }} />
            </View>}
            <Text style={[s.txt, { textAlign: 'center', marginBottom: 16 }]}>{msg.body}</Text>
            {msg.confirm ? (
              <View style={{ gap: 8 }}>
                <Btn label="Так, чесно" tone={C.cy} wide onPress={onOk} />
                <Btn label="Ні, скасувати й повернути нагороду" tone={C.red} wide onPress={onCancel} />
              </View>
            ) : <Btn label={msg.rank ? 'ПРИЙНЯТИ' : 'OK'} tone={tone} onPress={onOk} />}
          </Win>
        </View>}
      </View>
    </Modal>
  );
}

export function LookEditor({ g, look, set }: { g: Game; look: Look; set: (l: Look) => void }) {
  const swatches = (colors: string[], k: keyof Look) => (
    <View style={s.swRow}>{colors.map((c, i) => (
      <Pressable key={c} onPress={() => set({ ...look, [k]: i })} style={[s.sw, { backgroundColor: c }, look[k] === i && s.swOn]} accessibilityLabel={`${k} ${i + 1}`} />
    ))}</View>
  );
  return (
    <>
      <View style={{ alignItems: 'center' }}>
        <Avatar lv={g.lv} st={g.st} hp={g.hp} look={look} shadows={g.shadows.length} streak={g.streak} rankColor={rankOf(g.lv)[2]} tier={tierOf(g.lv)} size={170} gear={g.gear} />
      </View>
      <Text style={s.lab}>Шкіра</Text>{swatches(SKINS, 'skin')}
      <Text style={s.lab}>Зачіска</Text>
      <View style={s.swRow}>{HAIR_STYLES.map((h, i) => (
        <Pressable key={h} onPress={() => set({ ...look, hair: i })} style={[s.chip, look.hair === i && { backgroundColor: C.cy }]}>
          <Text style={[s.small, { color: look.hair === i ? C.bg : C.cy, fontFamily: F.m }]}>{h}</Text>
        </Pressable>
      ))}</View>
      <Text style={s.lab}>Колір волосся</Text>{swatches(HAIR_COLORS, 'hairColor')}
      <Text style={s.lab}>Колір очей (світяться з 10 рівня)</Text>{swatches(EYE_COLORS, 'eyes')}
    </>
  );
}

export function LookModal({ visible, g, onClose, onSave }: { visible: boolean; g: Game; onClose: () => void; onSave: (l: Look) => void }) {
  const [look, set] = useState<Look>(g.look);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.ov}>
        <ScrollView style={{ width: '100%', maxWidth: 440 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 16 }}>
          <Win title="ВИГЛЯД">
            <LookEditor g={g} look={look} set={set} />
            <Text style={[s.small, { marginTop: 12 }]}>Одяг видає Система за ранг, наступний комплект — на рангу {TIERS[Math.min(5, tierOf(g.lv) + 1)]}. Зброю та прикраси здобувай у брамах підземель.</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
              <Btn label="Скасувати" tone={C.mut} onPress={onClose} />
              <Btn label="Зберегти" onPress={() => onSave(look)} />
            </View>
          </Win>
        </ScrollView>
      </View>
    </Modal>
  );
}

export function AddQuest({ visible, onClose, onAdd }: { visible: boolean; onClose: () => void; onAdd: (name: string, n: number, u: string, st: StatKey) => void }) {
  const [name, setName] = useState(''), [n, setN] = useState('1'), [u, setU] = useState(''), [st, setSt] = useState<StatKey>('STR');
  const submit = () => { if (!name.trim()) return; onAdd(name, parseInt(n, 10) || 1, u, st); setName(''); setN('1'); setU(''); };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.ov}>
        <View style={{ width: '100%', maxWidth: 440 }}>
          <Win title="НОВЕ ЗАВДАННЯ">
            <TextInput style={s.input} placeholder="Назва, напр. «Присідання»" placeholderTextColor={C.mut} value={name} onChangeText={setName} maxLength={50} autoFocus />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <TextInput style={[s.input, { flex: 1 }]} placeholder="Ціль" placeholderTextColor={C.mut} keyboardType="number-pad" value={n} onChangeText={setN} maxLength={3} />
              <TextInput style={[s.input, { flex: 2 }]} placeholder="одиниця (разів, км…)" placeholderTextColor={C.mut} value={u} onChangeText={setU} maxLength={10} />
            </View>
            <View style={[s.swRow, { marginTop: 10 }]}>
              {STAT_KEYS.map(k => (
                <Pressable key={k} onPress={() => setSt(k)} style={[s.chip, st === k && { backgroundColor: C.cy }]}>
                  <Text style={[s.small, { color: st === k ? C.bg : C.cy, fontFamily: F.m }]}>{STATS[k]}</Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
              <Btn label="Скасувати" tone={C.mut} onPress={onClose} />
              <Btn label="Додати" onPress={submit} disabled={!name.trim()} />
            </View>
          </Win>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ResetBtn({ onReset }: { onReset: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3000); return () => clearTimeout(t); }, [armed]);
  return (
    <Pressable onPress={() => { if (armed) { setArmed(false); onReset(); } else setArmed(true); }} style={{ paddingVertical: 10 }}>
      <Text style={[s.small, { textDecorationLine: 'underline', color: armed ? C.red : C.mut }]}>{armed ? 'Точно? Увесь прогрес зникне. Натисни ще раз' : 'Скинути гравця'}</Text>
    </Pressable>
  );
}

export const rareLabel = (id: string) => { const it = itemById(id); return it ? `${RARE_NAME[it.rare]} · ${it.name}` : ''; };
