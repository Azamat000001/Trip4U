"""Shared catalog labels and exact, case-insensitive interest matching."""

LABELS = {
    "Горы": ("Гора",),
    "Каньоны": ("Каньон",),
    "Озёра": ("Озеро",),
    "Панорамы": ("Панорама",),
    "Походы": ("Поход",),
}


CATEGORIES = {
    "mountains": ("Горы", "Mountains", "Тоолор"),
    "canyons": ("Каньоны", "Canyons", "Каньондор"),
    "lakes": ("Озёра", "Lakes", "Көлдөр"),
    "panoramas": ("Панорамы", "Panoramas", "Панорамалар"),
    "hiking": ("Походы", "Hiking", "Жөө жүрүштөр"),
}


def _key(value):
    return value.strip().casefold().replace("ё", "е")


_ALIASES = {_key(name): label for label, names in LABELS.items() for name in (label, *names)}


for code, labels in CATEGORIES.items():
    for alias in (code, *labels):
        _ALIASES[_key(alias)] = labels[0]
_CODES = {labels[0]: code for code, labels in CATEGORIES.items()}


def interest_id(value):
    return _CODES.get(canonical(value), value.strip())


def label(value, lang):
    labels = CATEGORIES.get(interest_id(value))
    return labels[("ru", "en", "ky").index(lang)] if labels else value


def canonical(value):
    return _ALIASES.get(_key(value), value.strip())


def interest_keys(values):
    return {canonical(value).casefold() for value in values if value.strip()}


def split_interests(raw):
    # Preserve order and retain custom categories outside the seed catalog.
    return list(dict.fromkeys(canonical(v) for v in (raw or "").split(",") if v.strip()))


def normalize_csv(raw):
    return ", ".join(split_interests(raw)) if raw else raw
