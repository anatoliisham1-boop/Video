import AsyncStorage from '@react-native-async-storage/async-storage';
import { fresh, migrate, type Game } from './game/logic';

const KEY = 'system-game-v1';

export async function loadGame(): Promise<Game> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const g = migrate(JSON.parse(raw));
      if (g) return g;
    }
  } catch {}
  return fresh();
}

export async function saveGame(g: Game) {
  try { await AsyncStorage.setItem(KEY, JSON.stringify(g)); } catch {}
}
