import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { Btn, s, Win } from './ui';
import { useGame } from '../state/GameContext';
import { fetchPlaces, PlacesError } from '../geo/places';
import { C, F } from '../theme';
import { bearing, geoRadius, geoRerolls, rerollGeo, cancelGeo, canOpenGeo, checkGeo, distanceM, GEO_HOURS, GEO_KM, geoReward, hhmm, pickPlace, startGeo, ymd } from '../game/logic';

const GOLD = '#ff9f43';
type Here = { lat: number; lon: number; acc: number };
const fmtDist = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)} км` : `${Math.round(m)} м`);

function openMaps(lat: number, lon: number, name: string) {
  const url = Platform.OS === 'ios'
    ? `https://maps.apple.com/?daddr=${lat},${lon}&dirflg=w&q=${encodeURIComponent(name)}`
    : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=walking`;
  Linking.openURL(url).catch(() => {});
}

export default function GeoCard() {
  const { g, apply, now } = useGame();
  const [km, setKm] = useState(3);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [here, setHere] = useState<Here | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const active = g?.geo?.state === 'active' ? g.geo : null;
  const activeId = active?.id, aLat = active?.lat, aLon = active?.lon, radius = g ? geoRadius(g) : 80;

  // While a map gate is active: follow position and compass, complete on arrival.
  useEffect(() => {
    if (!activeId || Platform.OS === 'web') return;
    let pos: Location.LocationSubscription | null = null, head: Location.LocationSubscription | null = null, dead = false;
    (async () => {
      const perm = await Location.getForegroundPermissionsAsync();
      if (!perm.granted || dead) return;
      pos = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 8 }, l => {
        const h = { lat: l.coords.latitude, lon: l.coords.longitude, acc: l.coords.accuracy ?? 50 };
        setHere(h);
        // only touch the game state once the player is actually close
        if (aLat !== undefined && aLon !== undefined && distanceM(h, { lat: aLat, lon: aLon }) <= Math.max(radius, Math.min(h.acc, 150))) apply((d, m) => { checkGeo(d, h, h.acc, m); }, 'none');
      });
      head = await Location.watchHeadingAsync(hd => setHeading(hd.trueHeading >= 0 ? hd.trueHeading : hd.magHeading)).catch(() => null);
      if (dead) { pos?.remove(); head?.remove(); }
    })();
    return () => { dead = true; pos?.remove(); head?.remove(); };
  }, [activeId, aLat, aLon, radius, apply]);

  if (!g) return null;
  const nowD = new Date(now), hour = nowD.getHours();

  const search = async () => {
    setErr(''); setBusy(true);
    let stage = 'геолокація';
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) { setErr('Без доступу до геолокації Система не бачить, де ти. Увімкни: Параметри → Приватність і безпека → Служби геолокації → Expo Go → «При використанні».'); return; }
      if (!(await Location.hasServicesEnabledAsync())) { setErr('Служби геолокації вимкнені на телефоні. Увімкни їх у Параметрах → Приватність і безпека.'); return; }
      const last = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60e3, requiredAccuracy: 300 }).catch(() => null);
      const l = last ?? await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error('GPS не відповів за 20 с')), 20000)),
      ]);
      const pos = { lat: l.coords.latitude, lon: l.coords.longitude };
      stage = 'пошук місць';
      const places = await fetchPlaces(pos, km);
      const place = pickPlace(places, pos, km);
      if (!place) { setErr(`Знайдено місць поруч: ${places.length}, але жодне не на відстані близько ${km} км. Спробуй іншу відстань.`); return; }
      apply((d, m) => startGeo(d, place, pos, new Date(), m));
    } catch (e: any) {
      const why = e instanceof PlacesError ? e.details.join('\n') : (e?.message || String(e));
      setErr(stage === 'геолокація'
        ? `Не вдалося визначити, де ти.\n${why}\nВийди ближче до вікна або на вулицю і спробуй ще раз.`
        : `Сервери карт не відповіли. Спробуй ще раз за хвилину.\nДеталі: ${why}`);
    } finally {
      setBusy(false);
    }
  };

  const reroll = async () => {
    if (!active) return;
    setErr(''); setBusy(true);
    try {
      const l = (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60e3 }).catch(() => null)) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const pos = { lat: l.coords.latitude, lon: l.coords.longitude };
      const places = await fetchPlaces(pos, active.km);
      const place = pickPlace(places, pos, Math.max(1, active.km), Math.random, [active.id]);
      if (!place) { setErr('Іншого місця на такій відстані не знайшлося.'); return; }
      apply((d, m) => rerollGeo(d, place, pos, m));
    } catch (e: any) {
      setErr('Не вдалося знайти інше місце. ' + (e instanceof PlacesError ? e.details.join('\n') : e?.message || ''));
    } finally {
      setBusy(false);
    }
  };

  const safety = <Text style={[s.small, { marginTop: 10, fontSize: 12 }]}>Дивись по сторонах, а не в телефон. Обирай людні місця вдень. Щоб знайти місця, гра надсилає приблизні координати (до ~100 м) у відкриту базу OpenStreetMap.</Text>;

  if (active) {
    const dist = here ? distanceM(here, active) : null;
    const brg = here ? bearing(here, active) : null;
    const rel = brg === null ? null : heading === null ? brg : (brg - heading + 360) % 360;
    const [xp, gold] = geoReward(active.km);
    return (
      <Win title="БРАМА НА МАПІ" tone={GOLD} icon="⌖">
        <Text style={[s.qt, { fontSize: 18 }]}>{active.name}</Text>
        <Text style={s.small}>{active.kind} · {active.km} км від старту · зникне о {hhmm(active.until)}</Text>
        <View style={st.radarRow}>
          <View style={st.radar}>
            <View style={[st.ring, { width: 140, height: 140, borderRadius: 70 }]} />
            <View style={[st.ring, { width: 90, height: 90, borderRadius: 45 }]} />
            <View style={[st.ring, { width: 40, height: 40, borderRadius: 20 }]} />
            {heading === null && <Text style={st.north}>N</Text>}
            {rel !== null && (
              <View style={[st.armWrap, { transform: [{ rotate: `${rel}deg` }] }]}>
                <View style={st.arm} />
                <View style={st.target} />
              </View>
            )}
            <View style={st.me} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.dist}>{dist === null ? '…' : fmtDist(Math.max(0, dist))}</Text>
            <Text style={s.small}>{dist === null ? 'Шукаю тебе на мапі…' : dist <= geoRadius(g) ? 'Ти на місці!' : `≈ ${Math.max(1, Math.round(dist / 80))} хв пішки`}</Text>
            <Text style={[s.small, { marginTop: 6 }]}>Нагорода: +{xp} EXP, +{gold} ◆, +1 Спритність, +1 Сприйняття, шанс знайти предмет</Text>
          </View>
        </View>
        {heading === null && Platform.OS !== 'web' && <Text style={[s.small, { fontSize: 12 }]}>Стрілка показує напрямок відносно півночі (N).</Text>}
        <View style={{ gap: 8, marginTop: 10 }}>
          <Btn label="Маршрут у Картах" tone={GOLD} wide onPress={() => openMaps(active.lat, active.lon, active.name)} />
          {(active.rerolls || 0) < geoRerolls(g) && <Btn label={busy ? 'Шукаю інше місце…' : `Інше місце (ще ${geoRerolls(g) - (active.rerolls || 0)})`} tone={C.mut} wide disabled={busy} onPress={reroll} />}
          {!!err && <Text style={[s.small, { color: C.red }]}>{err}</Text>}
          <Pressable onPress={() => apply(d => cancelGeo(d))} style={{ alignItems: 'center', paddingVertical: 8 }}>
            <Text style={[s.small, { textDecorationLine: 'underline' }]}>Відмовитися від цієї брами</Text>
          </Pressable>
        </View>
        {safety}
      </Win>
    );
  }

  const todays = g.geo && g.geo.day === ymd(nowD) ? g.geo : null;
  const open = canOpenGeo(g, nowD);
  return (
    <Win title="БРАМА НА МАПІ" tone={GOLD} icon="⌖">
      {todays ? (
        <Text style={[s.txt, { textAlign: 'center' }]}>
          {todays.state === 'done' ? `Сьогодні ти дійшов до «${todays.name}». Нова брама — завтра з ${GEO_HOURS[0]}:00.`
            : todays.state === 'expired' ? `Брама біля «${todays.name}» зникла. Нова — завтра з ${GEO_HOURS[0]}:00.`
            : `Ти відмовився від брами сьогодні. Нова — завтра з ${GEO_HOURS[0]}:00.`}
        </Text>
      ) : !open ? (
        <Text style={[s.txt, { textAlign: 'center' }]}>Брами на мапі відкриваються з {GEO_HOURS[0]}:00 до {GEO_HOURS[1]}:00. {hour >= GEO_HOURS[1] ? 'Відпочинь, завтра буде нова.' : ''}</Text>
      ) : (
        <>
          <Text style={[s.txt, { marginBottom: 10 }]}>Система відкриє браму біля справжнього цікавого місця поруч: парку, оглядового майданчика, пам’ятника чи фонтану. Дійди туди ногами — і отримаєш нагороду. Одна брама на день, без штрафу за провал.</Text>
          <Text style={s.lab}>Як далеко готовий іти?</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            {GEO_KM.map(k => (
              <Pressable key={k} onPress={() => setKm(k)} style={[s.chip, { flex: 1, alignItems: 'center', borderColor: GOLD }, km === k && { backgroundColor: GOLD }]}>
                <Text style={{ fontFamily: F.d, color: km === k ? C.bg : GOLD }}>{k} км</Text>
                <Text style={[s.small, { fontSize: 11, color: km === k ? C.bg : C.mut }]}>{k === 1 ? 'поруч' : k === 3 ? 'прогулянка' : 'похід'}</Text>
              </Pressable>
            ))}
          </View>
          {Platform.OS === 'web'
            ? <Text style={s.small}>Працює тільки на телефоні.</Text>
            : <Btn label={busy ? 'Сканую місцевість… (до хвилини)' : 'Знайти браму'} tone={GOLD} wide disabled={busy} onPress={search} />}
          {!!err && <Text style={[s.small, { color: C.red, marginTop: 8 }]}>{err}</Text>}
        </>
      )}
      {safety}
    </Win>
  );
}

const st = StyleSheet.create({
  radarRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14 },
  radar: { width: 150, height: 150, alignItems: 'center', justifyContent: 'center', borderRadius: 75, backgroundColor: '#ff9f430d', borderWidth: 1, borderColor: '#ff9f4366' },
  ring: { position: 'absolute', borderWidth: 1, borderColor: '#ff9f4333' },
  north: { position: 'absolute', top: 4, fontFamily: F.d, fontSize: 12, color: GOLD },
  armWrap: { position: 'absolute', width: 150, height: 150, alignItems: 'center' },
  arm: { position: 'absolute', top: 20, width: 2, height: 55, backgroundColor: '#ff9f4388' },
  target: { position: 'absolute', top: 8, width: 18, height: 18, borderRadius: 4, backgroundColor: GOLD, transform: [{ rotate: '45deg' }], shadowColor: GOLD, shadowOpacity: 1, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  me: { width: 12, height: 12, borderRadius: 6, backgroundColor: C.cy, borderWidth: 2, borderColor: C.ink },
  dist: { fontFamily: F.d, fontSize: 32, lineHeight: 38, color: C.ink },
});
