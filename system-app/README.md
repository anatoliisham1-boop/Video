# Система — прокачай себе

Мобільна гра-трекер звичок у стилі «Системи»: аватар, що росте з рангом і характеристиками,
щоденні та позачергові завдання, бос тижня, брами підземель зі спорядженням, тіні-звички, досягнення,
штрафна зона, вступ «Пробудження» і пуш-нагадування.

Концепція й ідеї на майбутнє — у [CONCEPT.md](CONCEPT.md).

![Аватар на рангах E–S](docs/tiers.png)

Expo SDK 58 · React Native · TypeScript. Прогрес зберігається на телефоні (AsyncStorage).

## Запуск

```bash
npm install
npm test          # тести ігрової логіки
npx expo start    # дев-сервер
```

- **Веб-версія для перевірки:** `npx expo start --web`.
- **На телефоні:** у застосунку є нативні модулі (сповіщення), тому для повної перевірки
  потрібна development build: `npx eas-cli@latest build --profile development --platform android`,
  встанови APK і запусти `npx expo start --dev-client`. В Expo Go пуші на Android не працюють.

## Нагадування

Застосунок сам планує локальні сповіщення на тиждень наперед (сервер не потрібен):
- 20:00 і 23:00 — якщо є невиконані завдання;
- момент появи позачергового завдання і за 30 хв до дедлайну;
- неділя 12:00 — якщо бос тижня ще живий.

Розклад перебудовується після кожної дії гравця (`src/notifications.ts`).

## Збірка й публікація

Потрібен акаунт на expo.dev (безкоштовно).

```bash
npx eas-cli@latest login
npx eas-cli@latest build --profile preview --platform android      # APK для друзів
npx eas-cli@latest build --profile production --platform android   # .aab для Google Play
npx eas-cli@latest build --profile production --platform ios       # для App Store (Mac не потрібен)
npx eas-cli@latest submit --platform android|ios
```

- Google Play: акаунт розробника $25 один раз; новим особистим акаунтам потрібне закрите тестування перед публікацією.
- App Store: Apple Developer Program $99/рік.
- Перед публікацією заміни `com.systemquest.app` в `app.json` на свій ідентифікатор і намалюй іконку в `assets/`.

## Структура

- `src/app/` — екрани (Expo Router): `index` Статус, `quests` Завдання, `dungeon` Брама, `more` Ще
- `src/game/logic.ts` — уся логіка гри (чисті функції), тести поруч у `logic.test.ts`
- `src/state/GameContext.tsx` — стан гри, збереження, вібрація, вікна Системи
- `src/components/` — аватар, вступ, модальні вікна, базові елементи інтерфейсу
- `src/notifications.ts` — планування пуш-нагадувань
- `scripts/make_icons.py` — генерація іконки і заставки
