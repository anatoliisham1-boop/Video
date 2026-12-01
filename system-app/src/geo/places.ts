import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseOverpass, ymd, type LatLon, type Place } from '../game/logic';

// Public OpenStreetMap Overpass servers. They are often overloaded, so we ask all of them at once
// and take the first good answer.
const SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const TOTAL_TIMEOUT_MS = 55000;
const CACHE_KEY = 'system-places-cache-v2';

export class PlacesError extends Error {
  constructor(public details: string[]) { super(details.join('; ')); }
}

/** Nodes and ways only (no relations). `out center` keeps node coordinates and gives ways a centre point. */
export function buildQuery(here: LatLon, km: number) {
  const lat = here.lat.toFixed(3), lon = here.lon.toFixed(3), r = Math.round(km * 1400);
  const a = `(around:${r},${lat},${lon})`;
  return `[out:json][timeout:40];(nw${a}[leisure~"^(park|garden|nature_reserve)$"][name];nw${a}[tourism~"^(viewpoint|attraction|artwork|museum)$"][name];nw${a}[historic~"^(monument|memorial|castle|ruins)$"][name];nw${a}[amenity=fountain][name];nw${a}[natural~"^(beach|peak)$"][name];);out center 250;`;
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** First promise to resolve wins; rejects only when all reject (Promise.any without relying on the JS engine). */
function firstOk<T>(ps: Promise<T>[]): Promise<T> {
  return new Promise((resolve, reject) => {
    let left = ps.length;
    ps.forEach(p => p.then(resolve, () => { if (--left === 0) reject(new Error('all failed')); }));
  });
}

async function askServer(url: string, q: string, signal: AbortSignal, details: string[]): Promise<Place[]> {
  const host = url.split('/')[2], started = Date.now();
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', Accept: 'application/json', 'User-Agent': 'SystemHabitGame/1.0 (Expo app)' },
        body: 'data=' + encodeURIComponent(q),
        signal,
      });
      const text = await res.text();
      if ((res.status === 429 || res.status >= 500) && attempt === 0 && !signal.aborted) { await sleep(2500); continue; }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = JSON.parse(text);
      // Overpass reports timeouts and overload as HTTP 200 with a "remark" and no elements
      if (typeof json.remark === 'string' && /error|timed out|timeout|memory/i.test(json.remark)) throw new Error('сервер не встиг: ' + json.remark.slice(0, 50));
      const places = parseOverpass(json);
      if (!places.length) { details.push(`${host}: 0 місць`); throw new Error('empty'); }
      return places;
    } catch (e: any) {
      if (signal.aborted) { details.push(`${host}: немає відповіді за ${Math.round((Date.now() - started) / 1000)} с`); throw e; }
      if (e?.message === 'empty') throw e;
      if (attempt === 1 || !/HTTP|не встиг/.test(e?.message || '')) { details.push(`${host}: ${e?.message || 'мережа'}`); throw e; }
    }
  }
  throw new Error('unreachable');
}

type Cache = { day: string; lat: number; lon: number; km: number; places: Place[] };

/** Named public places around a point. Coordinates are rounded to ~100 m before leaving the phone. */
export async function fetchPlaces(here: LatLon, km: number): Promise<Place[]> {
  const rounded = { lat: +here.lat.toFixed(3), lon: +here.lon.toFixed(3) };
  try {
    const c: Cache | null = JSON.parse((await AsyncStorage.getItem(CACHE_KEY)) || 'null');
    if (c && c.places?.length && c.day === ymd(new Date()) && c.km >= km && Math.abs(c.lat - rounded.lat) < 0.004 && Math.abs(c.lon - rounded.lon) < 0.006) return c.places;
  } catch {}

  const q = buildQuery(rounded, km), details: string[] = [], ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TOTAL_TIMEOUT_MS);
  try {
    const places = await firstOk(SERVERS.map(u => askServer(u, q, ctrl.signal, details)));
    try { await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ day: ymd(new Date()), ...rounded, km, places } as Cache)); } catch {}
    return places;
  } catch {
    // every server failed or found nothing; "nothing" is a real answer only if nobody errored
    if (details.length && details.every(d => d.endsWith(': 0 місць'))) return [];
    throw new PlacesError(details.length ? details : ['усі сервери недоступні']);
  } finally {
    clearTimeout(timer);
    ctrl.abort(); // stop the slower servers once one has answered
  }
}
