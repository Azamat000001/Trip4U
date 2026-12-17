"""Build localized response models without mutating SQLAlchemy objects."""
from interests import interest_id, label, split_interests
from schemas import CompanyResponse, DestinationResponse, TourResponse


def text(lang, ru, en, ky):
    return {"ru": ru, "en": en, "ky": ky}[lang]


def field(row, key, lang):
    translated = getattr(row, f"{key}_{lang}", None)
    return translated if translated and translated.strip() else getattr(row, key)


def departure(value):
    return "Бишкек" if value.strip().casefold() in ("bishkek", "бишкек") else value.strip()


def destination_view(row, lang):
    return DestinationResponse(id=row.id, **{
        key: field(row, key, lang) for key in ("name", "region", "description")
    })


def tour_view(row, lang):
    view = TourResponse.model_validate(row)
    view.title = field(row, "title", lang)
    view.description = field(row, "description", lang)
    view.departure_location = field(row, "departure_location", lang)
    if row.destination:
        view.destination_name = field(row.destination, "name", lang)
    tags = split_interests(row.interests)
    view.interest_ids = [interest_id(tag) for tag in tags]
    if row.interests is not None:
        view.interests = ", ".join(label(tag, lang) for tag in tags)
    return view


def tour_list(rows, lang):
    return [tour_view(row, lang) for row in rows]


def company_view(row, lang):
    view = CompanyResponse.model_validate(row)
    view.tours = tour_list((tour for tour in row.tours if tour.is_active), lang)
    return view
