# Safe to Swim — iOS / Android app

Expo (SDK 58, Expo Router) app built from the approved design. It reuses the website's
platform-neutral logic from `../shared` (safety assessment, forecasts, tides, 44 languages)
and talks to the Safe to Swim API on the Hetzner/Coolify stack (`src/lib/config.ts`).

```bash
npm install
npx expo start          # open in Expo Go or a simulator
npx tsc --noEmit        # typecheck
```

- `metro.config.js` lets Metro watch and bundle `../shared`.
- `src/polyfills.js` adds `Intl.ListFormat`, which Hermes lacks and `shared/safety.js` needs.
- Screens: `src/app/(tabs)/` — Now, Forecast, Map (search list for now; native map is next), Favourites, Settings.
