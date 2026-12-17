import os
from typing import List, Optional

from fastapi import Depends, FastAPI, HTTPException, Query, Request, status
from sqlalchemy import inspect
from sqlalchemy.orm import Session, joinedload
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import SQLAlchemyError

import ai_service
from catalog_text import FIELDS, LANGS
from interests import interest_keys, split_interests, label
from localization import company_view, departure, destination_view, field, text, tour_list, tour_view

from database import Base, engine, get_db
import models  # Register models before creating the tables.
from models import Application, Company, Destination, Tour
from schemas import (
    ApplicationCreate,
    ApplicationResponse,
    Language,
    ChatRequest,
    ChatResponse,
    CompanyResponse,
    DestinationResponse,
    PlanTripRequest,
    PlanTripOption,
    PlanTripResponse,
    RecommendationResponse,
    TripPlanRequest,
    TourSearch,
    TourResponse,
)


def check_catalog_schema(bind):
    """Never serve a partially migrated catalog or alter an old DB on import."""
    inspector = inspect(bind)
    for table, fields in FIELDS.items():
        if inspector.has_table(table):
            columns = {column["name"] for column in inspector.get_columns(table)}
            if any(f"{key}_{lang}" not in columns for key in fields for lang in LANGS):
                raise RuntimeError("Catalog migration required. Preview with python migrate_languages.py "
                                   "and follow API_DOCUMENTATION.md before starting the server.")


if os.getenv("RENDER") == "true":
    from seed_data import prepare_catalog

    prepare_catalog(engine)
else:
    check_catalog_schema(engine)
    Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Trip4U API",
    description="Travel platform for Kyrgyzstan",
    version="1.0.0",
)

cors_origins = {"http://localhost:5173"}
for origin in os.getenv("CORS_ORIGINS", "").split(","):
    origin = origin.strip().rstrip("/")
    if origin and origin != "*":
        cors_origins.add(origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=sorted(cors_origins),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/api/chat", response_model=ChatResponse)
def chat_endpoint(request: ChatRequest, http_request: Request, lang: Optional[Language] = None, db: Session = Depends(get_db)):
    lang = lang or request.lang or "ru"
    client = http_request.client.host if http_request.client else "unknown"
    if not ai_service.limiter.client_allowed(client):
        raise HTTPException(status_code=429, detail=text(lang, "Слишком много сообщений. Попробуйте позже.", "Chat rate limit exceeded", "Билдирүүлөр өтө көп. Кийинчерээк кайталаңыз."), headers={"Retry-After": "60"})
    result = ai_service.chat(db, request.message, lang)
    if result is None:
        raise HTTPException(status_code=429, detail=text(lang, "Лимит запросов к ИИ исчерпан. Попробуйте позже.", "AI rate limit exceeded", "Жасалма интеллектке сурамдардын чеги ашты. Кийинчерээк кайталаңыз."), headers={"Retry-After": "60"})
    return result

@app.get("/")
def home(lang: Language = "ru"):
    return {
        "message": text(lang, "Добро пожаловать в Trip4U!", "Welcome to Trip4U!", "Trip4U кызматына кош келиңиз!"),
        "status": "Backend is running",
        "database": "Connected",
    }


@app.get("/api/tours", response_model=list[TourResponse])
def get_tours(lang: Language = "ru", db: Session = Depends(get_db)):
    """Return active tours stored in the database."""
    return tour_list(
        db.query(Tour)
        .options(joinedload(Tour.company), joinedload(Tour.destination))
        .filter(Tour.is_active.is_(True))
        .all(), lang
    )


@app.get("/api/tours/search", response_model=List[TourResponse])
def search_tours_get(
    min_price_kgs: Optional[float] = Query(default=None, ge=0),
    max_price_kgs: Optional[float] = Query(default=None, ge=0),
    destination_id: Optional[int] = Query(default=None, ge=1),
    min_duration_days: Optional[int] = Query(default=None, ge=1),
    max_duration_days: Optional[int] = Query(default=None, ge=1),
    departure_location: Optional[str] = Query(default=None),
    interest: Optional[List[str]] = Query(default=None),
    lang: Language = "ru",
    db: Session = Depends(get_db),
):
    """Search active tours with optional query-string filters."""
    if (
        min_price_kgs is not None
        and max_price_kgs is not None
        and min_price_kgs > max_price_kgs
    ):
        raise HTTPException(
            status_code=422,
            detail=text(lang, "Минимальная цена превышает максимальную", "min_price_kgs cannot be greater than max_price_kgs", "Эң төмөн баа эң жогорку баадан ашып кетти"),
        )
    if (
        min_duration_days is not None
        and max_duration_days is not None
        and min_duration_days > max_duration_days
    ):
        raise HTTPException(
            status_code=422,
            detail=text(lang, "Минимальная длительность превышает максимальную", "min_duration_days cannot be greater than max_duration_days", "Эң кыска мөөнөт эң узак мөөнөттөн ашып кетти"),
        )

    query = (
        db.query(Tour)
        .options(joinedload(Tour.company), joinedload(Tour.destination))
        .filter(Tour.is_active.is_(True))
    )
    if min_price_kgs is not None:
        query = query.filter(Tour.price_kgs >= min_price_kgs)
    if max_price_kgs is not None:
        query = query.filter(Tour.price_kgs <= max_price_kgs)
    if min_duration_days is not None:
        query = query.filter(Tour.duration_days >= min_duration_days)
    if max_duration_days is not None:
        query = query.filter(Tour.duration_days <= max_duration_days)
    if destination_id is not None:
        query = query.filter(Tour.destination_id == destination_id)
    if departure_location is not None:
        query = query.filter(
            Tour.departure_location.ilike(departure(departure_location))
        )

    tours = query.order_by(Tour.price_kgs, Tour.id).all()
    return tour_list(filter_interests(tours, interest or []), lang)


def filter_interests(tours, values):
    requested = interest_keys(values)
    if not requested:
        return tours
    return [
        tour for tour in tours
        if requested.intersection(interest_keys((tour.interests or "").split(",")))
    ]


@app.post("/api/tours/search", response_model=list[TourResponse])
def search_tours(
    filters: TourSearch,
    lang: Language = "ru",
    db: Session = Depends(get_db),
):
    """Filter active tours using fields currently stored in the database."""
    query = (
        db.query(Tour)
        .options(joinedload(Tour.company), joinedload(Tour.destination))
        .filter(Tour.is_active.is_(True))
    )

    if filters.max_price_kgs is not None:
        query = query.filter(Tour.price_kgs <= filters.max_price_kgs)
    if filters.destination_id is not None:
        query = query.filter(Tour.destination_id == filters.destination_id)
    if filters.min_duration_days is not None:
        query = query.filter(Tour.duration_days >= filters.min_duration_days)
    if filters.max_duration_days is not None:
        query = query.filter(Tour.duration_days <= filters.max_duration_days)
    if filters.departure_location is not None:
        query = query.filter(
            Tour.departure_location.ilike(departure(filters.departure_location))
        )
    if (
        filters.min_duration_days is not None
        and filters.max_duration_days is not None
        and filters.min_duration_days > filters.max_duration_days
    ):
        raise HTTPException(
            status_code=422,
            detail=text(lang, "Минимальная длительность превышает максимальную", "min_duration_days cannot be greater than max_duration_days", "Эң кыска мөөнөт эң узак мөөнөттөн ашып кетти"),
        )

    return tour_list(filter_interests(query.order_by(Tour.price_kgs).all(), filters.interests), lang)


@app.post("/api/trips/recommend", response_model=list[RecommendationResponse])
def recommend_trips(
    preferences: TripPlanRequest,
    lang: Language = "ru",
    db: Session = Depends(get_db),
):
    """Rank active tours using transparent weighted preference matching."""
    normalized_interests = interest_keys(preferences.interests)
    has_preferences = any(
        (
            preferences.budget_kgs is not None,
            preferences.duration_days is not None,
            preferences.departure_location is not None,
            bool(normalized_interests),
        )
    )
    if not has_preferences:
        raise HTTPException(
            status_code=422,
            detail=text(lang, "Укажите хотя бы одно пожелание", "Provide at least one planning preference", "Кеминде бир каалооңузду көрсөтүңүз"),
        )

    # Agreed weights: budget 40%, interests 30%, duration 20%, departure 10%.
    weights = {"budget": 40, "interests": 30, "duration": 20, "departure": 10}
    active_weights = []
    if preferences.budget_kgs is not None:
        active_weights.append(weights["budget"])
    if normalized_interests:
        active_weights.append(weights["interests"])
    if preferences.duration_days is not None:
        active_weights.append(weights["duration"])
    if preferences.departure_location is not None:
        active_weights.append(weights["departure"])
    total_weight = sum(active_weights)

    tours = (
        db.query(Tour)
        .options(joinedload(Tour.company), joinedload(Tour.destination))
        .filter(Tour.is_active.is_(True))
        .all()
    )

    recommendations = []
    for tour in tours:
        # A stated budget is a hard ceiling.
        if preferences.budget_kgs is not None and tour.price_kgs > preferences.budget_kgs:
            continue

        weighted_score = 0.0
        reasons = []

        if preferences.budget_kgs is not None:
            weighted_score += weights["budget"]
            reasons.append(text(lang, "Стоимость укладывается в указанный бюджет", "Within your budget", "Баасы бюджетиңизге туура келет"))

        if normalized_interests:
            tour_interests = interest_keys((tour.interests or "").split(","))
            matched = normalized_interests.intersection(tour_interests)
            interest_score = len(matched) / len(normalized_interests)
            weighted_score += weights["interests"] * interest_score
            if matched:
                reasons.append(text(lang, "Совпали интересы: ", "Matching interests: ", "Дал келген кызыгуулар: ") + ", ".join(label(v, lang) if lang != "ru" else v for v in sorted(matched)))
            else:
                reasons.append(text(lang, "У тура нет совпадений по выбранным интересам", "No matching interests", "Тандалган кызыгуулар дал келген жок"))

        if preferences.duration_days is not None:
            difference = abs(tour.duration_days - preferences.duration_days)
            duration_score = max(
                0.0,
                1.0 - difference / preferences.duration_days,
            )
            weighted_score += weights["duration"] * duration_score
            if difference == 0:
                reasons.append(text(lang, "Продолжительность совпадает с желаемой", "The duration matches your plans", "Сапардын узактыгы каалооңузга туура келет"))
            else:
                reasons.append(
                    text(lang, f"Продолжительность тура: {tour.duration_days} дн. (вы указали {preferences.duration_days} дн.)",
                         f"Tour length in days: {tour.duration_days} (requested: {preferences.duration_days})",
                         f"Сапар {tour.duration_days} күнгө созулат (сиз {preferences.duration_days} күн тандадыңыз)")
                )

        if preferences.departure_location is not None:
            matches_departure = (
                (tour.departure_location or "").strip().casefold()
                == departure(preferences.departure_location).casefold()
            )
            if matches_departure:
                weighted_score += weights["departure"]
                reasons.append(text(lang, "Совпадает место отправления", "The departure city matches", "Жөнөө шаары дал келет"))
            else:
                reasons.append(
                    text(lang, "Место отправления: ", "Departure: ", "Жөнөө шаары: ")
                    + (field(tour, "departure_location", lang) or text(lang, "не указано", "unspecified", "белгисиз"))
                )

        base_response = tour_view(tour, lang).model_dump()
        base_response["match_score"] = round(weighted_score / total_weight * 100)
        base_response["reasons"] = reasons
        recommendations.append(base_response)

    recommendations.sort(
        key=lambda item: (-item["match_score"], item["price_kgs"])
    )
    return recommendations


@app.post("/api/plan-trip", response_model=PlanTripResponse)
def plan_trip(
    request: PlanTripRequest,
    lang: Language = "ru",
    db: Session = Depends(get_db),
):
    """Find active tour options matching the supplied trip constraints."""
    query = (
        db.query(Tour)
        .options(joinedload(Tour.company), joinedload(Tour.destination))
        .filter(
            Tour.is_active.is_(True),
            Tour.price_kgs <= request.budget_kgs,
            Tour.duration_days <= request.duration_days,
            Tour.departure_location.ilike(departure(request.departure_location)),
        )
    )
    tours = query.order_by(Tour.price_kgs, Tour.id).all()

    requested_interests = interest_keys(request.interests)
    options = []
    for tour in tours:
        tour_interests = split_interests(tour.interests)
        tour_interest_set = {value.casefold() for value in tour_interests}
        # OR logic: keep the tour when at least one selected interest matches.
        if requested_interests and not any(
            interest in tour_interest_set for interest in requested_interests
        ):
            continue

        view = tour_view(tour, lang)
        destination = destination_view(tour.destination, lang) if tour.destination else None
        options.append(
            PlanTripOption(
                tour_id=tour.id,
                title=view.title,
                description=view.description,
                price_kgs=tour.price_kgs,
                duration_days=tour.duration_days,
                departure_location=view.departure_location,
                interests=[label(v, lang) for v in tour_interests],
                interest_ids=view.interest_ids,
                company_name=tour.company.name if tour.company else None,
                destination_id=destination.id if destination else None,
                destination_name=destination.name if destination else None,
                destination_region=destination.region if destination else None,
                destination_description=(
                    destination.description if destination else None
                ),
                estimated_total_kgs=None,
                price_note=(
                    text(lang, "В базе указана цена тура, но не указано, является ли она "
                    "ценой за одного человека. Итог для группы не рассчитан.", "The catalog does not specify whether the price is per person. No group total was calculated.", "Баанын бир адамга көрсөтүлгөнү белгисиз. Топ үчүн жалпы баа эсептелген жок.")
                ),
            )
        )

    if options:
        message = text(lang, "Найдены варианты, соответствующие заданным параметрам.", "We found options matching your preferences.", "Талаптарыңызга ылайык варианттар табылды.")
    else:
        message = (
            text(lang, "Подходящие варианты не найдены. Попробуйте изменить бюджет, "
            "длительность, место отправления или интересы.", "No matches. Try changing the budget, duration, departure city or interests.", "Ылайыктуу вариант табылган жок. Бюджетти, мөөнөттү, жөнөө шаарын же кызыгууларды өзгөртүп көрүңүз.")
        )

    return PlanTripResponse(
        message=message,
        budget_kgs=request.budget_kgs,
        people_count=request.people_count,
        travel_date=request.travel_date,
        availability_note=(
            text(lang, "Даты отправления и наличие мест не хранятся в базе и не подтверждены.", "Departure dates and availability are not recorded or confirmed.", "Жөнөө күндөрү жана бош орундар базада сакталбайт жана ырасталган эмес.")
        ),
        options=options,
    )


@app.get("/api/tours/{tour_id}", response_model=TourResponse)
def get_tour(tour_id: int, lang: Language = "ru", db: Session = Depends(get_db)):
    """Return a tour by ID, including inactive records, or HTTP 404."""
    tour = (
        db.query(Tour)
        .options(joinedload(Tour.company), joinedload(Tour.destination))
        .filter(Tour.id == tour_id)
        .first()
    )
    if tour is None:
        raise HTTPException(status_code=404, detail=text(lang, "Тур не найден", "Tour not found", "Тур табылган жок"))
    return tour_view(tour, lang)


@app.get("/api/destinations", response_model=list[DestinationResponse])
def get_destinations(lang: Language = "ru", db: Session = Depends(get_db)):
    """Return all destinations stored in the database."""
    return [destination_view(d, lang) for d in db.query(Destination).order_by(Destination.id)]


@app.get("/api/destinations/{destination_id}", response_model=DestinationResponse)
def get_destination(destination_id: int, lang: Language = "ru", db: Session = Depends(get_db)):
    """Return one destination by ID."""
    destination = (
        db.query(Destination)
        .filter(Destination.id == destination_id)
        .first()
    )
    if destination is None:
        raise HTTPException(status_code=404, detail=text(lang, "Направление не найдено", "Destination not found", "Багыт табылган жок"))
    return destination_view(destination, lang)


@app.get("/api/destinations/{destination_id}/tours", response_model=list[TourResponse])
def get_destination_tours(destination_id: int, lang: Language = "ru", db: Session = Depends(get_db)):
    """Return active tours for an existing destination."""
    destination_exists = (
        db.query(Destination.id)
        .filter(Destination.id == destination_id)
        .first()
    )
    if destination_exists is None:
        raise HTTPException(status_code=404, detail=text(lang, "Направление не найдено", "Destination not found", "Багыт табылган жок"))

    return tour_list(
        db.query(Tour)
        .options(joinedload(Tour.company), joinedload(Tour.destination))
        .filter(
            Tour.destination_id == destination_id,
            Tour.is_active.is_(True),
        )
        .order_by(Tour.id)
        .all(), lang
    )


@app.get("/api/companies", response_model=list[CompanyResponse])
def get_companies(lang: Language = "ru", db: Session = Depends(get_db)):
    """Return all companies and their active tour listings."""
    companies = (
        db.query(Company)
        .options(joinedload(Company.tours).joinedload(Tour.destination))
        .order_by(Company.id)
        .all()
    )
    return [company_view(company, lang) for company in companies]


@app.get("/api/companies/{company_id}/tours", response_model=list[TourResponse])
def get_company_tours(company_id: int, lang: Language = "ru", db: Session = Depends(get_db)):
    """Return active tours for an existing company."""
    company_exists = (
        db.query(Company.id)
        .filter(Company.id == company_id)
        .first()
    )
    if company_exists is None:
        raise HTTPException(status_code=404, detail=text(lang, "Компания не найдена", "Company not found", "Компания табылган жок"))

    return tour_list(
        db.query(Tour)
        .options(joinedload(Tour.company), joinedload(Tour.destination))
        .filter(
            Tour.company_id == company_id,
            Tour.is_active.is_(True),
        )
        .order_by(Tour.id)
        .all(), lang
    )


@app.get("/api/companies/{company_id}", response_model=CompanyResponse)
def get_company(company_id: int, lang: Language = "ru", db: Session = Depends(get_db)):
    """Return company contact details and its active tour listings."""
    company = (
        db.query(Company)
        .options(
            joinedload(Company.tours).joinedload(Tour.destination),
        )
        .filter(Company.id == company_id)
        .first()
    )
    if company is None:
        raise HTTPException(status_code=404, detail=text(lang, "Компания не найдена", "Company not found", "Компания табылган жок"))

    return company_view(company, lang)


@app.post(
    "/api/applications",
    response_model=ApplicationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_application(
    application_data: ApplicationCreate,
    lang: Language = "ru",
    db: Session = Depends(get_db),
):
    """Save a request for an existing active tour."""
    tour = (
        db.query(Tour)
        .filter(
            Tour.id == application_data.tour_id,
            Tour.is_active.is_(True),
        )
        .first()
    )
    if tour is None:
        raise HTTPException(status_code=404, detail=text(lang, "Активный тур не найден", "Active tour not found", "Активдүү тур табылган жок"))

    application = Application(
        tour_id=application_data.tour_id,
        customer_name=application_data.full_name,
        phone=application_data.phone,
        people_count=application_data.people_count,
        travel_date=application_data.travel_date,
        message=application_data.message,
        status="pending",
    )
    try:
        db.add(application)
        db.commit()
        db.refresh(application)
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=text(lang, "Не удалось сохранить заявку", "Could not save application", "Өтүнмө сакталган жок"),
        ) from exc
    return application


