// "East Sussex · England"; drops the area when it only repeats the country (EEA records often do).
export const placeLine = (area?: string, nation?: string) =>
  [area && area !== nation ? area : null, nation].filter(Boolean).join(' · ');
