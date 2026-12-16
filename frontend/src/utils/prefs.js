// Параметры поездки: сохраняются между страницами текущей вкладки (sessionStorage)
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
    return { ...DEFAULT_PREFS, ...(JSON.parse(sessionStorage.getItem(KEY)) || {}) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...DEFAULT_PREFS, ...prefs }));
  } catch {
    // Без sessionStorage поездка просто не запоминается между страницами.
  }
}
