import AsyncStorage from '@react-native-async-storage/async-storage';
import { fresh, type Game } from './game/logic';

const KEY = 'system-game-v1';

export async function loadGame(): Promise<Game> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const g = JSON.parse(raw) as Game;
      if (g && g.v === 1 && Array.isArray(g.quests)) return g;
    }
  } catch {}
  return fresh();
}

export async function saveGame(g: Game) {
  try { await AsyncStorage.setItem(KEY, JSON.stringify(g)); } catch {}
}
