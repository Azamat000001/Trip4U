import os
from typing import List, Optional

from fastapi import Depends, FastAPI, HTTPException, Query, Request, status
from sqlalchemy.orm import Session, joinedload
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import SQLAlchemyError

import ai_service

from database import Base, engine, get_db
import models  # Register models before creating the tables.
from models import Application, Company, Destination, Tour
from schemas import (
    ApplicationCreate,
    ApplicationResponse,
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


# Creates any missing tables in the SQLite database.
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
def chat_endpoint(request: ChatRequest, http_request: Request, db: Session = Depends(get_db)):
    client = http_request.client.host if http_request.client else "unknown"
    if not ai_service.limiter.client_allowed(client):
        raise HTTPException(status_code=429, detail="Chat rate limit exceeded", headers={"Retry-After": "60"})
    result = ai_service.chat(db, request.message)
    if result is None:
        raise HTTPException(status_code=429, detail="AI rate limit exceeded", headers={"Retry-After": "60"})
    return result

@app.get("/")
def home():
    return {
        "message": "Welcome to Trip4U!",
        "status": "Backend is running",
        "database": "Connected",
    }


@app.get("/api/tours", response_model=list[TourResponse])
def get_tours(db: Session = Depends(get_db)):
    """Return active tours stored in the database."""
    return (
        db.query(Tour)
        .options(joinedload(Tour.company), joinedload(Tour.destination))
        .filter(Tour.is_active.is_(True))
        .all()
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
            detail="min_price_kgs cannot be greater than max_price_kgs",
        )
    if (
        min_duration_days is not None
        and max_duration_days is not None
        and min_duration_days > max_duration_days
    ):
        raise HTTPException(
            status_code=422,
            detail="min_duration_days cannot be greater than max_duration_days",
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
            Tour.departure_location.ilike(departure_location.strip())
        )

    tours = query.order_by(Tour.price_kgs, Tour.id).all()
    requested_interests = {
        value.strip().casefold()
        for value in (interest or [])
        if value.strip()
    }
    if requested_interests:
        tours = [
            tour
            for tour in tours
            if requested_interests.intersection(
                {
                    item.strip().casefold()
                    for item in (tour.interests or "").split(",")
                    if item.strip()
                }
            )
        ]
    return tours


@app.post("/api/tours/search", response_model=list[TourResponse])
def search_tours(
    filters: TourSearch,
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
            Tour.departure_location.ilike(filters.departure_location.strip())
        )
    if (
        filters.min_duration_days is not None
        and filters.max_duration_days is not None
        and filters.min_duration_days > filters.max_duration_days
    ):
        raise HTTPException(
            status_code=422,
            detail="min_duration_days cannot be greater than max_duration_days",
        )

    return query.order_by(Tour.price_kgs).all()


@app.post("/api/trips/recommend", response_model=list[RecommendationResponse])
def recommend_trips(
    preferences: TripPlanRequest,
    db: Session = Depends(get_db),
):
    """Rank active tours using transparent weighted preference matching."""
    normalized_interests = {
        interest.strip().casefold()
        for interest in preferences.interests
        if interest.strip()
    }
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
            detail="Provide at least one planning preference",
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
            reasons.append("Стоимость укладывается в указанный бюджет")

        if normalized_interests:
            tour_interests = {
                value.strip().casefold()
                for value in (tour.interests or "").split(",")
                if value.strip()
            }
            matched = normalized_interests.intersection(tour_interests)
            interest_score = len(matched) / len(normalized_interests)
            weighted_score += weights["interests"] * interest_score
            if matched:
                reasons.append("Совпали интересы: " + ", ".join(sorted(matched)))
            else:
                reasons.append("У тура нет совпадений по выбранным интересам")

        if preferences.duration_days is not None:
            difference = abs(tour.duration_days - preferences.duration_days)
            duration_score = max(
                0.0,
                1.0 - difference / preferences.duration_days,
            )
            weighted_score += weights["duration"] * duration_score
            if difference == 0:
                reasons.append("Продолжительность совпадает с желаемой")
            else:
                reasons.append(
                    f"Продолжительность тура: {tour.duration_days} дн. "
                    f"(вы указали {preferences.duration_days} дн.)"
                )

        if preferences.departure_location is not None:
            matches_departure = (
                (tour.departure_location or "").strip().casefold()
                == preferences.departure_location.strip().casefold()
            )
            if matches_departure:
                weighted_score += weights["departure"]
                reasons.append("Совпадает место отправления")
            else:
                reasons.append(
                    f"Место отправления: {tour.departure_location or 'не указано'}"
                )

        base_response = TourResponse.model_validate(tour).model_dump()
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
            Tour.departure_location.ilike(request.departure_location),
        )
    )
    tours = query.order_by(Tour.price_kgs, Tour.id).all()

    requested_interests = {
        value.casefold() for value in request.interests
    }
    options = []
    for tour in tours:
        tour_interests = [
            value.strip()
            for value in (tour.interests or "").split(",")
            if value.strip()
        ]
        tour_interest_set = {value.casefold() for value in tour_interests}
        # OR logic: keep the tour when at least one selected interest matches.
        if requested_interests and not any(
            interest in tour_interest_set for interest in requested_interests
        ):
            continue

        destination = tour.destination
        options.append(
            PlanTripOption(
                tour_id=tour.id,
                title=tour.title,
                description=tour.description,
                price_kgs=tour.price_kgs,
                duration_days=tour.duration_days,
                departure_location=tour.departure_location,
                interests=tour_interests,
                company_name=tour.company.name if tour.company else None,
                destination_id=destination.id if destination else None,
                destination_name=destination.name if destination else None,
                destination_region=destination.region if destination else None,
                destination_description=(
                    destination.description if destination else None
                ),
                estimated_total_kgs=None,
                price_note=(
                    "В базе указана цена тура, но не указано, является ли она "
                    "ценой за одного человека. Итог для группы не рассчитан."
                ),
            )
        )

    if options:
        message = "Найдены варианты, соответствующие заданным параметрам."
    else:
        message = (
            "Подходящие варианты не найдены. Попробуйте изменить бюджет, "
            "длительность, место отправления или интересы."
        )

    return PlanTripResponse(
        message=message,
        budget_kgs=request.budget_kgs,
        people_count=request.people_count,
        travel_date=request.travel_date,
        availability_note=(
            "Даты отправления и наличие мест не хранятся в базе и не подтверждены."
        ),
        options=options,
    )


@app.get("/api/tours/{tour_id}", response_model=TourResponse)
def get_tour(tour_id: int, db: Session = Depends(get_db)):
    """Return a tour by ID, including inactive records, or HTTP 404."""
    tour = (
        db.query(Tour)
        .options(joinedload(Tour.company), joinedload(Tour.destination))
        .filter(Tour.id == tour_id)
        .first()
    )
    if tour is None:
        raise HTTPException(status_code=404, detail="Tour not found")
    return tour


@app.get("/api/destinations", response_model=list[DestinationResponse])
def get_destinations(db: Session = Depends(get_db)):
    """Return all destinations stored in the database."""
    return db.query(Destination).order_by(Destination.id).all()


@app.get("/api/destinations/{destination_id}", response_model=DestinationResponse)
def get_destination(destination_id: int, db: Session = Depends(get_db)):
    """Return one destination by ID."""
    destination = (
        db.query(Destination)
        .filter(Destination.id == destination_id)
        .first()
    )
    if destination is None:
        raise HTTPException(status_code=404, detail="Destination not found")
    return destination


@app.get("/api/destinations/{destination_id}/tours", response_model=list[TourResponse])
def get_destination_tours(destination_id: int, db: Session = Depends(get_db)):
    """Return active tours for an existing destination."""
    destination_exists = (
        db.query(Destination.id)
        .filter(Destination.id == destination_id)
        .first()
    )
    if destination_exists is None:
        raise HTTPException(status_code=404, detail="Destination not found")

    return (
        db.query(Tour)
        .options(joinedload(Tour.company), joinedload(Tour.destination))
        .filter(
            Tour.destination_id == destination_id,
            Tour.is_active.is_(True),
        )
        .order_by(Tour.id)
        .all()
    )


@app.get("/api/companies", response_model=list[CompanyResponse])
def get_companies(db: Session = Depends(get_db)):
    """Return all companies and their active tour listings."""
    companies = (
        db.query(Company)
        .options(joinedload(Company.tours).joinedload(Tour.destination))
        .order_by(Company.id)
        .all()
    )
    for company in companies:
        company.tours = [tour for tour in company.tours if tour.is_active]
    return companies


@app.get("/api/companies/{company_id}/tours", response_model=list[TourResponse])
def get_company_tours(company_id: int, db: Session = Depends(get_db)):
    """Return active tours for an existing company."""
    company_exists = (
        db.query(Company.id)
        .filter(Company.id == company_id)
        .first()
    )
    if company_exists is None:
        raise HTTPException(status_code=404, detail="Company not found")

    return (
        db.query(Tour)
        .options(joinedload(Tour.company), joinedload(Tour.destination))
        .filter(
            Tour.company_id == company_id,
            Tour.is_active.is_(True),
        )
        .order_by(Tour.id)
        .all()
    )


@app.get("/api/companies/{company_id}", response_model=CompanyResponse)
def get_company(company_id: int, db: Session = Depends(get_db)):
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
        raise HTTPException(status_code=404, detail="Company not found")

    # Keep inactive offers out of the public company page.
    company.tours = [tour for tour in company.tours if tour.is_active]
    return company


@app.post(
    "/api/applications",
    response_model=ApplicationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_application(
    application_data: ApplicationCreate,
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
        raise HTTPException(status_code=404, detail="Active tour not found")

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
            detail="Could not save application",
        ) from exc
    return application


