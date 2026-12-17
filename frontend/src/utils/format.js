// Поле interests в базе — строка через запятую ("Озера, Горы")
export function parseInterests(value) {
  if (Array.isArray(value)) return value;
  return (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function formatNumber(value, lang) {
  return Number(value).toLocaleString(lang === 'ky' ? ['ky-KG', 'ru-RU'] : lang === 'ru' ? 'ru-RU' : 'en-US');
}

export function formatPrice(price, lang, t) {
  return `${formatNumber(price, lang)} ${t('currency')}`;
}

export function formatDuration(days, t) {
  return days === 1 ? t('days_one') : t('days_many', { n: days });
}

export function formatDate(iso, lang) {
  if (!iso) return null;
  const date = new Date(`${iso}T00:00:00`);
  return date.toLocaleDateString(lang === 'ky' ? ['ky-KG', 'ru-RU'] : lang === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function matchLabel(score, index, t) {
  if (index === 0) return t('match_best');
  if (score >= 70) return t('match_strong');
  return t('match_good');
}
