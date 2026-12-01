import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import type { Msg } from './game/logic';

// Original sounds synthesized by scripts/make_sounds.py
const FILES = {
  tap: require('../assets/sfx/tap.wav'),
  window: require('../assets/sfx/window.wav'),
  quest: require('../assets/sfx/quest.wav'),
  levelup: require('../assets/sfx/levelup.wav'),
  awaken: require('../assets/sfx/awaken.wav'),
  alarm: require('../assets/sfx/alarm.wav'),
  item: require('../assets/sfx/item.wav'),
  shadow: require('../assets/sfx/shadow.wav'),
};
export type Sfx = keyof typeof FILES;
export const SFX_NAMES: Record<Sfx, string> = {
  window: 'Вікно Системи', quest: 'Завдання', levelup: 'Новий рівень', awaken: 'Пробудження',
  item: 'Предмет', shadow: 'Тінь', alarm: 'Тривога', tap: 'Клік',
};
const VOLUME: Record<Sfx, number> = { tap: 0.35, window: 0.8, quest: 0.75, levelup: 0.9, awaken: 1, alarm: 0.8, item: 0.9, shadow: 0.9 };
const KEY = 'system-sfx-on';

let enabled = true;
let ready = false;
// two players per sound so quick repeats don't cut each other off
const players: Partial<Record<Sfx, AudioPlayer[]>> = {};
const next: Partial<Record<Sfx, number>> = {};

export async function initSound() {
  if (ready) return;
  ready = true;
  try { enabled = (await AsyncStorage.getItem(KEY)) !== '0'; } catch {}
  try {
    // respect the silent switch and never stop the player's own music
    await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
  } catch {}
  for (const k of Object.keys(FILES) as Sfx[]) {
    try {
      players[k] = [createAudioPlayer(FILES[k]), createAudioPlayer(FILES[k])];
      players[k]!.forEach(p => { p.volume = VOLUME[k]; });
    } catch {}
  }
}

export const soundOn = () => enabled;
export async function setSoundOn(on: boolean) {
  enabled = on;
  try { await AsyncStorage.setItem(KEY, on ? '1' : '0'); } catch {}
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

export async function play(name: Sfx, force = false) {
  if (!enabled && !force) return;
  const list = players[name];
  if (!list?.length) return;
  // prefer an idle player; otherwise take turns
  let i = list.findIndex(p => !p.playing);
  if (i < 0) { i = next[name] ?? 0; }
  next[name] = (i + 1) % list.length;
  const p = list[i];
  try {
    for (let n = 0; n < 10 && !p.isLoaded; n++) await sleep(50); // still loading right after launch
    if (p.playing) p.pause();
    if (p.currentTime > 0) await p.seekTo(0); // wait for the rewind, or iOS may "play" from the end
    p.play();
  } catch {}
}

/** Pick the one sound that best fits what just happened. */
export function soundFor(msgs: Msg[], questDone: boolean, tap: boolean): Sfx | null {
  if (msgs.some(m => m.red)) return 'alarm';
  if (msgs.some(m => m.rank)) return 'awaken';
  if (msgs.some(m => m.item)) return 'item';
  if (msgs.some(m => m.shadow)) return 'shadow';
  if (msgs.some(m => m.title === 'РІВЕНЬ ПІДВИЩЕНО' || m.title === 'БОС ПЕРЕМОЖЕНИЙ' || m.title === 'БРАМУ ЗАЧИЩЕНО')) return 'levelup';
  if (msgs.length) return 'window';
  if (questDone) return 'quest';
  return tap ? 'tap' : null;
}
