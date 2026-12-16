
from datetime import datetime

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Boolean,
    Date,
    DateTime,
    ForeignKey
)
from sqlalchemy.orm import relationship

from database import Base


# 1. Tourist companies
class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    description = Column(Text)
    phone = Column(String(30))
    email = Column(String(120))
    website = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)

    tours = relationship("Tour", back_populates="company")


# 2. Travel destinations
class Destination(Base):
    __tablename__ = "destinations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    region = Column(String(100))
    description = Column(Text)

    tours = relationship("Tour", back_populates="destination")


# 3. Tours
class Tour(Base):
    __tablename__ = "tours"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text)
    price_kgs = Column(Integer, nullable=False)
    duration_days = Column(Integer, nullable=False)
    departure_location = Column(String(150))
    interests = Column(String(255))
    is_active = Column(Boolean, default=True)

    company_id = Column(Integer, ForeignKey("companies.id"))
    destination_id = Column(Integer, ForeignKey("destinations.id"))

    company = relationship("Company", back_populates="tours")
    destination = relationship("Destination", back_populates="tours")

    @property
    def company_name(self):
        return self.company.name if self.company else None

    @property
    def destination_name(self):
        return self.destination.name if self.destination else None


# 4. Tour applications
class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    customer_name = Column(String(150), nullable=False)
    phone = Column(String(30), nullable=False)
    people_count = Column(Integer, nullable=False)
    travel_date = Column(Date)
    message = Column(Text)
    status = Column(String(30), default="new")
    created_at = Column(DateTime, default=datetime.utcnow)

    tour_id = Column(Integer, ForeignKey("tours.id"))
    tour = relationship("Tour")
