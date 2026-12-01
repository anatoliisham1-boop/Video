import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { s, Win } from './ui';
import { useGame } from '../state/GameContext';
import { C, F } from '../theme';
import { hhmm, ZONE_AUTO, ZONE_FROM } from '../game/logic';

/** The red, pulsing penalty-zone panel shown on top of the Quests tab. */
export default function ZoneCard() {
  const { g, now } = useGame();
  const [pulse] = useState(() => new Animated.Value(0));
  const z = g?.zone;
  const live = !!z && (z.state === 'pending' || z.state === 'active');

  useEffect(() => {
    if (!live) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [live, pulse]);

  if (!z || !live) return null;
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] });

  if (z.state === 'pending') {
    return (
      <Win title="ШТРАФНА ЗОНА" tone={C.red} icon="!">
        <Text style={[s.txt, { textAlign: 'center' }]}>Сьогодні тебе чекає штрафна зона: {z.need} кроків за 4 години.</Text>
        <Text style={[s.small, { textAlign: 'center', marginTop: 6 }]}>Вона відкриється, щойно ти зайдеш у гру після {ZONE_FROM}:00, або сама о {ZONE_AUTO}:00. Не встигнеш — втратиш рівень. До того EXP ×0.5.</Text>
      </Win>
    );
  }

  const left = Math.max(0, (z.until || 0) - now), sec = Math.floor(left / 1000);
  const t = [(sec / 3600) | 0, ((sec / 60) | 0) % 60, sec % 60].map(n => String(n).padStart(2, '0')).join(':');
  const got = z.got || 0, pct = Math.min(1, got / z.need);
  return (
    <Win title="ШТРАФНА ЗОНА" tone={C.red} icon="!">
      <Animated.View style={[st.glow, { opacity }]} pointerEvents="none" />
      <Text style={st.timer}>{t}</Text>
      <Text style={[s.small, { textAlign: 'center' }]}>до {z.until ? hhmm(z.until) : '—'} · не встигнеш — −1 рівень</Text>
      <View style={st.bar}><View style={[st.fill, { width: `${pct * 100}%` }]} /></View>
      <View style={s.row}>
        <Text style={st.steps}>{got.toLocaleString('uk-UA').replace(/,/g, ' ')}</Text>
        <Text style={[s.small, { color: C.ink }]}>з {z.need.toLocaleString('uk-UA').replace(/,/g, ' ')} кроків</Text>
      </View>
      <Text style={[s.small, { marginTop: 8 }]}>Кроки рахує телефон, оновлюється щохвилини. Вийди на вулицю: це найшвидший шлях.</Text>
    </Win>
  );
}

const st = StyleSheet.create({
  glow: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 6, borderWidth: 2, borderColor: C.red, backgroundColor: '#ff3b5c14' },
  timer: { fontFamily: F.d, fontSize: 44, lineHeight: 52, color: C.red, textAlign: 'center', textShadowColor: C.red, textShadowRadius: 16 },
  bar: { height: 12, backgroundColor: C.field, borderRadius: 2, overflow: 'hidden', marginTop: 14, marginBottom: 6, borderWidth: 1, borderColor: '#ff3b5c66' },
  fill: { height: '100%', backgroundColor: C.red },
  steps: { fontFamily: F.d, fontSize: 24, color: C.ink },
});
