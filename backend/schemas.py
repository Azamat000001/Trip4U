from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


Language = Literal["ru", "en", "ky"]


class TourResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    price_kgs: int
    duration_days: int
    departure_location: Optional[str] = None
    interests: Optional[str] = None
    company_id: Optional[int] = None
    destination_id: Optional[int] = None
    company_name: Optional[str] = None
    destination_name: Optional[str] = None

    interest_ids: list[str] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class DestinationResponse(BaseModel):
    id: int
    name: str
    region: Optional[str] = None
    description: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class CompanyResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None
    tours: list[TourResponse] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class TourSearch(BaseModel):
    # All fields are optional, so an empty request returns every active tour.
    interests: list[str] = Field(default_factory=list, max_length=10)
    max_price_kgs: Optional[int] = Field(default=None, ge=0)
    destination_id: Optional[int] = Field(default=None, gt=0)
    min_duration_days: Optional[int] = Field(default=None, ge=1)
    max_duration_days: Optional[int] = Field(default=None, ge=1)
    departure_location: Optional[str] = Field(default=None, min_length=1, max_length=150)


class TripPlanRequest(BaseModel):
    budget_kgs: Optional[int] = Field(default=None, ge=0)
    duration_days: Optional[int] = Field(default=None, ge=1, le=60)
    departure_location: Optional[str] = Field(default=None, min_length=1, max_length=150)
    interests: list[str] = Field(default_factory=list, max_length=10)


class RecommendationResponse(TourResponse):
    match_score: int
    reasons: list[str]


class PlanTripRequest(BaseModel):
    budget_kgs: float = Field(gt=0)
    duration_days: int = Field(gt=0)
    people_count: int = Field(gt=0)
    departure_location: str = Field(min_length=1, max_length=150)
    interests: list[str] = Field(max_length=10)
    travel_date: date

    @field_validator("departure_location")
    @classmethod
    def strip_departure_location(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("departure_location cannot be blank")
        return value

    @field_validator("interests")
    @classmethod
    def normalize_interests(cls, values: list[str]) -> list[str]:
        normalized = [value.strip() for value in values]
        if any(not value for value in normalized):
            raise ValueError("interests cannot contain blank values")
        return normalized


class PlanTripOption(BaseModel):
    tour_id: int
    title: str
    description: Optional[str] = None
    price_kgs: int
    duration_days: int
    departure_location: Optional[str] = None
    interests: list[str]
    interest_ids: list[str] = Field(default_factory=list)
    company_name: Optional[str] = None
    destination_id: Optional[int] = None
    destination_name: Optional[str] = None
    destination_region: Optional[str] = None
    destination_description: Optional[str] = None
    estimated_total_kgs: Optional[float] = None
    price_note: str


class PlanTripResponse(BaseModel):
    message: str
    budget_kgs: float
    people_count: int
    travel_date: date
    availability_note: str
    options: list[PlanTripOption]


class ApplicationCreate(BaseModel):
    tour_id: int = Field(gt=0)
    full_name: str = Field(min_length=1, max_length=150)
    phone: str = Field(min_length=1, max_length=30)
    people_count: int = Field(gt=0)
    travel_date: date
    message: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("full_name", "phone")
    @classmethod
    def strip_and_reject_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank")
        return value


class ChatRequest(BaseModel):
    lang: Optional[Language] = None
    message: str = Field(min_length=1, max_length=1000)

    @field_validator("message")
    @classmethod
    def strip_message(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("message cannot be blank")
        return value


class ChatResponse(BaseModel):
    reply: str
    recommended_tours: list[TourResponse]
    source: Literal["gemini", "fallback"]


class ApplicationResponse(BaseModel):
    id: int
    full_name: str = Field(validation_alias="customer_name")
    phone: str
    people_count: int
    travel_date: Optional[date] = None
    message: Optional[str] = None
    status: str
    tour_id: Optional[int] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
