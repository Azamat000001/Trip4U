// Параметры поездки: сохраняются между страницами текущей вкладки (sessionStorage)
import { interestIds, cityId } from '../i18n/catalog';

function normalize(prefs) {
  const merged = { ...DEFAULT_PREFS, ...prefs };
  return { ...merged, interests: interestIds(merged.interests || []), departure_location: cityId(merged.departure_location) };
}

const KEY = 'trip4u-prefs';

export const DEFAULT_PREFS = {
  departure_location: 'Бишкек',
  travel_date: '',
  people_count: 2,
  budget_per_person_kgs: null,
  duration_days: null,
  interests: [],
  pace: 'Balanced',
};

export function loadPrefs() {
  try {
    return normalize(JSON.parse(sessionStorage.getItem(KEY)));
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(normalize(prefs)));
  } catch {
    // Без sessionStorage поездка просто не запоминается между страницами.
  }
}
