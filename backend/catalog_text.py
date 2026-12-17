"""Reviewed translations for the seed catalog. Original fields stay untouched."""

LANGS = ("ru", "en", "ky")
FIELDS = {"tours": ("title", "description", "departure_location"),
          "destinations": ("name", "description", "region")}

DESTINATIONS = {
    "Иссык-Куль": ("Issyk-Kul", "Ысык-Көл"),
    "Энильчек": ("Enilchek", "Эңилчек"),
    "Горнолыжная база Каракол": ("Karakol Ski Resort", "Каракол лыжа базасы"),
    "Горнолыжная база Кашка-Суу": ("Kashka-Suu Ski Resort", "Кашка-Суу лыжа базасы"),
    "Ала-Тоо резорт": ("Ala-Too Resort", "Ала-Тоо эс алуу жайы"),
    "Ак-Сай каньон и Шатылы панорама": ("Ak-Sai Canyon and Shatyly Viewpoint",
                                       "Ак-Сай капчыгайы жана Шатылы панорамасы"),
    "Чункурчак": ("Chunkurchak", "Чуңкурчак"),
}

# English and Kyrgyz title, then English and Kyrgyz description.
TOUR_TEXT = {
    "Ара Көл Шоу - Саякат": (
        "Ara-Köl Show and Tour", "Ара-Көл шоу-саякаты",
        "Transfers, accommodation, guide, kattama",
        "Трансфер, жатакана, гид, каттама"),
    "ЭНИЛЬЧЕК": (
        "Enilchek", "Эңилчек",
        "Natural hot springs, Turgen Gorge, the Sary-Jaz River, the abandoned village of Enilchek and a traditional café in Karakol",
        "Табигый ысык булактар, Түргөн капчыгайы, Сары-Жаз дарыясы, кароосуз калган Эңилчек айылы жана Караколдогу этно-кафе"),
    "Горнолыжная база Каракол": (
        *DESTINATIONS["Горнолыжная база Каракол"],
        "Transfers, accommodation, breakfast, equipment",
        "Трансфер, жатакана, эртең мененки тамак, шаймандар"),
    "Горнолыжная база Кашка-Суу": (
        *DESTINATIONS["Горнолыжная база Кашка-Суу"],
        "Transfers, skis or snowboard, ski pass", "Трансфер, лыжа же сноуборд, ски-пасс"),
    "Ала-Тоо резорт": (
        *DESTINATIONS["Ала-Тоо резорт"],
        "Accommodation, breakfast, transfers, guide, ski pass",
        "Жатакана, эртең мененки тамак, трансфер, гид, ски-пасс"),
    "Ак-Сай каньон": (
        "Ak-Sai Canyon", "Ак-Сай капчыгайы", "Transfers, guide", "Трансфер, гид"),
    "Горнолыжный тур в Каракол": (
        "Ski trip to Karakol", "Караколго лыжа тебүү сапары",
        "Transfers, accommodation, breakfast, guide",
        "Трансфер, жатакана, эртең мененки тамак, гид"),
    "Женский тур в Чункурчак": (
        "Women's trip to Chunkurchak", "Айымдар үчүн Чуңкурчакка саякат",
        "Transfers, guide", "Трансфер, гид"),
    "Ала-Тоо резорт / Каракол Каприз": (
        "Ala-Too Resort / Karakol Caprice", "Ала-Тоо эс алуу жайы / Каракол Каприз",
        "Transfers, guide, accommodation, breakfast, skis, ski pass",
        "Трансфер, гид, жатакана, эртең мененки тамак, лыжа, ски-пасс"),
    "Кашка-Суу Тур": (
        "Kashka-Suu Tour", "Кашка-Сууга саякат",
        "Transfers, guide, equipment, ski pass", "Трансфер, гид, шаймандар, ски-пасс"),
}


def columns(field, original, en, ky):
    return {f"{field}_{lang}": value for lang, value in zip(LANGS, (original, en, ky))}


def destination_text(name):
    return columns("name", name, *DESTINATIONS[name]) if name in DESTINATIONS else {}


def tour_text(item):
    if item["title"] not in TOUR_TEXT:
        return {}
    en, ky, desc_en, desc_ky = TOUR_TEXT[item["title"]]
    values = columns("title", item["title"], en, ky)
    values.update(columns("description", item["description"], desc_en, desc_ky))
    if item["departure_location"] == "Бишкек":
        values.update(columns("departure_location", "Бишкек", "Bishkek", "Бишкек"))
    return values
