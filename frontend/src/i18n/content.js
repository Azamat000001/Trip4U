// Тексты квиза Travel DNA и блоков, которые удобнее хранить вместе с вариантами
export const dnaContent = {
  en: {
    questions: [
      {
        title: 'What inspires you to travel?',
        subtitle: 'Choose what feels most like you.',
        options: [
          { value: 'Mountains', label: 'Mountains', text: 'Reach new heights' },
          { value: 'Lakes & Nature', label: 'Lakes & Nature', text: 'Find your peace' },
          { value: 'Culture', label: 'Culture', text: 'Discover traditions' },
          { value: 'Adventure', label: 'Adventure', text: 'Explore the unknown' },
        ],
      },
      {
        title: "What's your ideal travel pace?",
        subtitle: 'Find the rhythm that suits you.',
        options: [
          { value: 'Relaxed', label: 'Relaxed', text: 'Take it slow' },
          { value: 'Balanced', label: 'Balanced', text: 'Explore and unwind' },
          { value: 'Active', label: 'Active', text: 'Keep moving' },
          { value: 'Intense', label: 'Intense', text: 'Push your limits' },
        ],
      },
      {
        title: 'Who are you traveling with?',
        subtitle: 'Every journey is different.',
        options: [
          { value: 1, label: 'Solo', text: 'Every journey is different.' },
          { value: 2, label: 'Couple', text: 'Memories for two' },
          { value: 4, label: 'Friends', text: 'Better together' },
          { value: 4, label: 'Family', text: 'Adventure for everyone' },
        ],
      },
      {
        title: "What's your travel budget?",
        subtitle: 'Choose your total budget per person.',
        options: [
          { value: 5000, label: 'Budget', text: 'Under 5,000 KGS' },
          { value: 14999, label: 'Standard', text: '5,000–14,999 KGS' },
          { value: 29999, label: 'Comfort', text: '15,000–29,999 KGS' },
          { value: 100000, label: 'Premium', text: '30,000+ KGS' },
        ],
      },
      {
        title: 'How long is your adventure?',
        subtitle: 'Make the most of your time in Kyrgyzstan',
        options: [
          { value: 1, label: 'Day Trip', text: '1 day' },
          { value: 2, label: 'Weekend Escape', text: '2–3 days' },
          { value: 5, label: 'Deep Exploration', text: '4–7 days' },
          { value: 8, label: 'Epic Journey', text: '8+ days' },
        ],
      },
    ],
    personalities: {
      Mountains: { name: 'The Explorer', text: 'You seek new heights, unforgettable adventures and the freedom of the mountains.' },
      'Lakes & Nature': { name: 'The Dreamer', text: 'You look for quiet lakes, open skies and time to simply be.' },
      Culture: { name: 'The Storyteller', text: 'You travel to meet people, taste traditions and hear the stories behind them.' },
      Adventure: { name: 'The Adventurer', text: 'You want the unknown: trails, rivers and places most people never reach.' },
    },
  },
  ru: {
    questions: [
      {
        title: 'Что вдохновляет вас в путешествиях?',
        subtitle: 'Выберите то, что ближе всего к вам.',
        options: [
          { value: 'Mountains', label: 'Горы', text: 'Покорять вершины' },
          { value: 'Lakes & Nature', label: 'Озёра и природа', text: 'Находить покой' },
          { value: 'Culture', label: 'Культура', text: 'Открывать традиции' },
          { value: 'Adventure', label: 'Приключения', text: 'Исследовать неизвестное' },
        ],
      },
      {
        title: 'Какой темп путешествия вам по душе?',
        subtitle: 'Найдите ритм, который вам подходит.',
        options: [
          { value: 'Relaxed', label: 'Спокойный', text: 'Не спешить' },
          { value: 'Balanced', label: 'Умеренный', text: 'Исследовать и отдыхать' },
          { value: 'Active', label: 'Активный', text: 'Всё время в движении' },
          { value: 'Intense', label: 'Интенсивный', text: 'Выходить за пределы' },
        ],
      },
      {
        title: 'С кем вы путешествуете?',
        subtitle: 'Каждое путешествие особенное.',
        options: [
          { value: 1, label: 'Один', text: 'Каждое путешествие особенное.' },
          { value: 2, label: 'Вдвоём', text: 'Воспоминания на двоих' },
          { value: 4, label: 'С друзьями', text: 'Вместе веселее' },
          { value: 4, label: 'С семьёй', text: 'Приключения для всех' },
        ],
      },
      {
        title: 'Какой у вас бюджет на поездку?',
        subtitle: 'Укажите общий бюджет на одного человека.',
        options: [
          { value: 5000, label: 'Бюджетный', text: 'До 5 000 сом' },
          { value: 14999, label: 'Стандарт', text: '5 000–14 999 сом' },
          { value: 29999, label: 'Комфорт', text: '15 000–29 999 сом' },
          { value: 100000, label: 'Премиум', text: 'От 30 000 сом' },
        ],
      },
      {
        title: 'Сколько длится ваше приключение?',
        subtitle: 'Используйте время в Кыргызстане с пользой.',
        options: [
          { value: 1, label: 'Однодневка', text: '1 день' },
          { value: 2, label: 'Короткий отдых', text: '2–3 дня' },
          { value: 5, label: 'Глубокое исследование', text: '4–7 дней' },
          { value: 8, label: 'Большое путешествие', text: '8+ дней' },
        ],
      },
    ],
    personalities: {
      Mountains: { name: 'Исследователь', text: 'Вы ищете новые высоты, незабываемые приключения и свободу гор.' },
      'Lakes & Nature': { name: 'Мечтатель', text: 'Вы ищете тихие озёра, открытое небо и время просто побыть наедине с природой.' },
      Culture: { name: 'Рассказчик', text: 'Вы путешествуете, чтобы встречать людей, пробовать традиции и слышать истории за ними.' },
      Adventure: { name: 'Авантюрист', text: 'Вам нужно неизвестное: тропы, реки и места, куда доходят немногие.' },
    },
  },
  ky: {
    questions: [
      {
        title: 'Саякатка эмне шыктырат?',
        subtitle: 'Өзүңүзгө эң жакын келгенин тандаңыз.',
        options: [
          { value: 'Mountains', label: 'Тоолор', text: 'Жаңы бийиктиктерге жетүү' },
          { value: 'Lakes & Nature', label: 'Көлдөр жана табият', text: 'Тынчтыкты табуу' },
          { value: 'Culture', label: 'Маданият', text: 'Салттарды ачуу' },
          { value: 'Adventure', label: 'Приключения', text: 'Белгисизди изилдөө' },
        ],
      },
      {
        title: 'Саякаттын ылайыктуу темпи кандай?',
        subtitle: 'Сизге ылайык ритмди табыңыз.',
        options: [
          { value: 'Relaxed', label: 'Тынч', text: 'Жай жүрүү' },
          { value: 'Balanced', label: 'Орточо', text: 'Изилдөө жана эс алуу' },
          { value: 'Active', label: 'Активдүү', text: 'Кыймылда болуу' },
          { value: 'Intense', label: 'Интенсивдүү', text: 'Чектерден чыгуу' },
        ],
      },
      {
        title: 'Кимдер менен саякаттайсыз?',
        subtitle: 'Ар бир сапар өзгөчө.',
        options: [
          { value: 1, label: 'Жалгыз', text: 'Ар бир сапар өзгөчө.' },
          { value: 2, label: 'Экөө', text: 'Экөөнө эскерүүлөр' },
          { value: 4, label: 'Досторум менен', text: 'Birge жакшы' },
          { value: 4, label: 'Үй-бүлө менен', text: 'Баардыгы үчүн приключение' },
        ],
      },
      {
        title: 'Саякатка бюджетиңиз канча?',
        subtitle: 'Адамга жалпы бюджетти тандаңыз.',
        options: [
          { value: 5000, label: 'Бюджеттик', text: '5 000 сомдон аз' },
          { value: 14999, label: 'Стандарт', text: '5 000–14 999 сом' },
          { value: 29999, label: 'Комфорт', text: '15 000–29 999 сом' },
          { value: 100000, label: 'Премиум', text: '30 000 сомдон жогору' },
        ],
      },
      {
        title: 'Приключениеңиз канча убакытка созулат?',
        subtitle: 'Кыргызстанда убактыңызды пайдалуу өткөрүңүз',
        options: [
          { value: 1, label: 'Бир күндүк', text: '1 күн' },
          { value: 2, label: 'Кыска эс алуу', text: '2–3 күн' },
          { value: 5, label: 'Терең изилдөө', text: '4–7 күн' },
          { value: 8, label: 'Чоң саякат', text: '8+ күн' },
        ],
      },
    ],
    personalities: {
      Mountains: { name: 'Изилдөөчү', text: 'Сиз жаңы бийиктиктерди, унутулгус приключениелерди жана тоолордун эркиндигин издейсиз.' },
      'Lakes & Nature': { name: 'Кыялкеч', text: 'Сиз тынч көлдөрдү, ачык асманды жана жөн гана болуу үчүн убакытты издейсиз.' },
      Culture: { name: 'Баяндоочу', text: 'Сиз адамдар менен таанышуу, салттарды татып көрүү жана алардын артындагы окуяларды угуу үчүн саякаттайсыз.' },
      Adventure: { name: 'Авантюрист', text: 'Сизге белгисиз нерсе керек: жолдор, дарыялар жана аз адамдар барган жерлер.' },
    },
  },
};
