// Разбор свободного текста туриста в параметры поездки — прямо в браузере, без сервера.
// Это порт правил из backend/ai_planner.py (parse_rules). Качество замерено на том же наборе:
// см. golden_requests.json и holdout_requests.json в папке backend/evaluation.

const CITIES = {
  Бишкек: ['бишкек', 'bishkek'],
  Ош: ['ош', 'osh'],
  Каракол: ['каракол', 'karakol'],
  Нарын: ['нарын', 'naryn'],
  Талас: ['талас', 'talas'],
  'Джалал-Абад': ['джалал-абад', 'джалалабад', 'jalal-abad'],
  'Чолпон-Ата': ['чолпон-ат', 'чолпон ат', 'cholpon-at'],
};

const INTEREST_WORDS = {
  Горы: ['тоого', 'тоолор', 'горы', 'горах', 'гор ', 'горн', 'mountain', 'mountains', 'лыж', 'ski', 'снег', 'snow', 'альп'],
  Озёра: ['көл', 'озер', 'озёр', 'lake', 'lakes', 'иссык', 'issyk', 'ара-көл', 'ара-кол', 'ара көл'],
  Походы: ['жөө жүрүш', 'поход', 'трек', 'trek', 'hike', 'hiking', 'trail', 'тропа'],
  Каньоны: ['каньон', 'canyon', 'canyons', 'ущель', 'gorge'],
  Панорамы: ['panorama', 'панорам', 'view', 'viewpoint', 'смотров', 'vista'],
};

const WORD_NUMBERS = { бир: 1, эки: 2, үч: 3, төрт: 4, беш: 5, алты: 6, жети: 7, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, один: 1, одна: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7 };
const PACES = ['Relaxed', 'Balanced', 'Active'];

// Аналог \b для кириллицы (в JS \b работает только с латиницей)
const word = (w) => `(?<![\\p{L}\\d])${w}(?![\\p{L}\\d])`;

function extractBudget(low) {
  const re = /(\d[\d ]*(?:[.,]\d+)?)\s*(тыс[\p{L}\d_]*|к(?![\p{L}\d_])|k(?![\p{L}\d_]))?\s*(сом[\p{L}\d_]*|kgs|som(?![\p{L}\d_])|с(?![\p{L}\d_]))?/gu;
  let m;
  while ((m = re.exec(low)) !== null) {
    const notBudgetAfter = low.slice(m.index + m[1].length).match(/^\s*(дн|день|дня|дней|күн|киши|адам|ноч|night|day|чел|человек|people|pax)/u);
    if (notBudgetAfter) continue;
    const value0 = parseFloat(m[1].replace(/ /g, '').replace(',', '.'));
    if (Number.isNaN(value0)) continue;
    const value = m[2] ? value0 * 1000 : value0;
    const hasCurrency = Boolean(m[2] || m[3]);
    const context = low.slice(Math.max(0, m.index - 25), m.index + m[0].length + 5);
    if ((hasCurrency || /бюджет|budget|до |не дороже|max/.test(context)) && value >= 100) {
      return value;
    }
  }
  return null;
}

export function parseRequest(text) {
  let low = text.toLowerCase().replace(/ё/g, 'е');
  low = low.replace(
    new RegExp(`(?<![\\p{L}\\d])(${Object.keys(WORD_NUMBERS).join('|')})\\s+(?=дн|день|дня|дней|ноч|күн|киши|адам|days?|people)`, 'gu'),
    (_, w) => `${WORD_NUMBERS[w]} `,
  );
  const data = {};

  const budget = extractBudget(low);

  const dm = low.match(/(\d+)\s*(дн[\p{L}\d_]*|день|күн|day[\p{L}\d_]*)/u);
  const nm = low.match(/(\d+)\s*(ноч[\p{L}\d_]*|night[\p{L}\d_]*)/u);
  if (dm) data.duration_days = parseInt(dm[1], 10);
  else if (nm) data.duration_days = parseInt(nm[1], 10) + 1;
  else if (/выходн|weekend/.test(low)) data.duration_days = 2;
  else if (/недел|week/.test(low)) data.duration_days = 7;

  let people = null;
  const pm = low.match(/(\d+)\s*(чел[\p{L}\d_]*|киши|адам|people|persons?|pax)/u);
  if (pm) people = parseInt(pm[1], 10);
  else if (new RegExp(`вдвоем|вдвоих|на двоих|${word('two')}`, 'u').test(low)) people = 2;
  else if (new RegExp(`втроем|втроих|на троих|${word('three')}`, 'u').test(low)) people = 3;
  else if (new RegExp(`${word('один')}|${word('одна')}|${word('solo')}|${word('alone')}`, 'u').test(low)) people = 1;
  if (people) data.people_count = people;

  if (budget !== null) {
    let value = budget;
    if (people && people > 1 && /на всех|на группу|всего|жалпы|total|в общей/.test(low)) value = budget / people;
    if (value > 0 && value <= 1000000) data.budget_per_person_kgs = value;
  }

  for (const [city, variants] of Object.entries(CITIES)) {
    if (variants.some((v) => low.includes(v))) {
      data.departure_location = city;
      break;
    }
  }

  data.interests = Object.entries(INTEREST_WORDS)
    .filter(([, words]) => words.some((w) => low.includes(w)))
    .map(([name]) => name);

  if (/спокой|relax|неспеш|расслаб|lazy/.test(low)) data.pace = 'Relaxed';
  else if (/интенсив|активн|active|экстрим|hardcore|быстр/.test(low)) data.pace = 'Active';

  const result = {
    budget_per_person_kgs: data.budget_per_person_kgs ?? null,
    duration_days: data.duration_days ?? null,
    people_count: data.people_count ?? null,
    departure_location: data.departure_location ?? null,
    interests: data.interests ?? [],
    pace: PACES.includes(data.pace) ? data.pace : null,
  };
  result.found_fields = Object.keys(result).filter(
    (k) => result[k] !== null && !(Array.isArray(result[k]) && result[k].length === 0),
  );
  return result;
}
