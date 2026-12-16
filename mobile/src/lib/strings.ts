// App-only labels that the website does not have. English is the fallback for languages
// not listed yet; the full 44-language set goes into shared/locales before the store release.
const STRINGS: Record<string, Record<string, string>> = {
  en: { now: 'Now', forecast: 'Forecast', map: 'Map', favourites: 'Favourites', settings: 'Settings', language: 'Language', website: 'Safe to Swim on the web' },
  hu: { now: 'Most', forecast: 'Előrejelzés', map: 'Térkép', favourites: 'Kedvencek', settings: 'Beállítások', language: 'Nyelv', website: 'Safe to Swim a weben' },
};

export const appString = (language: string, key: keyof typeof STRINGS.en) => STRINGS[language]?.[key] ?? STRINGS.en[key];
