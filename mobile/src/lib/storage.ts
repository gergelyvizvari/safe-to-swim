import AsyncStorage from '@react-native-async-storage/async-storage';

// Same keys as the website's localStorage, so the meaning stays identical.
export const KEYS = {
  location: 'safe-to-swim-location',
  language: 'safe-to-swim-language',
  favourites: 'safe-to-swim-favourites',
  windUnit: 'safe-to-swim-wind-unit',
};

export const storage = {
  get: (key: string) => AsyncStorage.getItem(key),
  set: (key: string, value: string) => AsyncStorage.setItem(key, value),
};
