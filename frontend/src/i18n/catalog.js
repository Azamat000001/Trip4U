const interests = {
  mountains: ['Горы', 'Mountains', 'Тоолор', 'Гора'],
  lakes: ['Озёра', 'Lakes', 'Көлдөр', 'Озеро'],
  canyons: ['Каньоны', 'Canyons', 'Каньондор', 'Каньон'],
  hiking: ['Походы', 'Hiking', 'Жөө жүрүштөр', 'Поход'],
  panoramas: ['Панорамы', 'Panoramas', 'Панорамалар', 'Панорама'],
};

const key = (s) => s.trim().toLowerCase().replaceAll('ё', 'е');
const ids = new Map(Object.entries(interests).flatMap(([id, names]) =>
  [id, ...names].map((name) => [key(name), id])));

export const interestId = (name) => ids.get(key(name)) ?? name;
export const interestIds = (names) => [...new Set(names.map(interestId))];
export const interestName = (id, lang) =>
  interests[interestId(id)]?.[{ ru: 0, en: 1, ky: 2 }[lang]] || id;

const cities = {
  'Бишкек': 'Bishkek', 'Ош': 'Osh', 'Каракол': 'Karakol', 'Нарын': 'Naryn',
  'Талас': 'Talas', 'Джалал-Абад': 'Jalal-Abad', 'Чолпон-Ата': 'Cholpon-Ata',
};
export function cityId(name) {
  return Object.keys(cities).find((city) => cities[city] === name) || name;
}
export function cityName(name, lang) {
  const city = cityId(name);
  if (lang === 'en') return cities[city] || city;
  return lang === 'ky' && city === 'Джалал-Абад' ? 'Жалал-Абад' : city;
}
