"""Insert the source catalog without deleting or updating existing records.

Run from the backend folder with: python seed_data.py
Records are matched by exact company/destination name and tour title.
Ambiguous existing matches cause the transaction to roll back.
"""

import os
from pathlib import Path
from uuid import uuid4

from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

from catalog_text import destination_text, tour_text
from interests import normalize_csv
from database import Base, engine
from models import Company, Destination, Tour


COMPANY_NAMES = [
    "Boorsok travel",
    "Kg.country",
    "Fun Travel",
    "In Tourists",
    "Kettik KG",
    "KYRGYZSTAN TOUR TRIP",
    "Kyrgyzstan Tour",
    "Barakat Sisters KG",
    "AlaToo Trips KG",
]


DESTINATION_NAMES = [
    "Иссык-Куль",
    "Энильчек",
    "Горнолыжная база Каракол",
    "Горнолыжная база Кашка-Суу",
    "Ала-Тоо резорт",
    "Ак-Сай каньон и Шатылы панорама",
    "Чункурчак",
]


TOURS = [
    {
        "title": "Ара Көл Шоу - Саякат",
        "description": "Трансфер, проживание, гид, каттама",
        "price_kgs": 1800,
        "duration_days": 2,
        "departure_location": "Бишкек",
        "interests": "Озёра, Горы",
        "is_active": True,
        "company_name": "Boorsok travel",
        "destination_name": "Иссык-Куль",
    },
    {
        "title": "ЭНИЛЬЧЕК",
        "description": "Дикие горячие источники, ущелье Турген, река Сары-Джаз, заброшенный посёлок Энильчек и этно кафе в Караколе",
        "price_kgs": 9500,
        "duration_days": 2,
        "departure_location": "Бишкек",
        "interests": "Горы, Походы, Озёра, Каньоны",
        "is_active": True,
        "company_name": "Kg.country",
        "destination_name": "Энильчек",
    },
    {
        "title": "Горнолыжная база Каракол",
        "description": "Трансфер, проживание, завтраки, снаряжение",
        "price_kgs": 9500,
        "duration_days": 2,
        "departure_location": "Бишкек",
        "interests": "Горы, Походы, Озёра, Каньоны",
        "is_active": True,
        "company_name": "Fun Travel",
        "destination_name": "Горнолыжная база Каракол",
    },
    {
        "title": "Горнолыжная база Кашка-Суу",
        "description": "Трансфер, лыжи/сноуборд, Ski-Pass",
        "price_kgs": 2700,
        "duration_days": 1,
        "departure_location": "Бишкек",
        "interests": "Горы, Походы, Озёра, Каньоны",
        "is_active": True,
        "company_name": "In Tourists",
        "destination_name": "Горнолыжная база Кашка-Суу",
    },
    {
        "title": "Ала-Тоо резорт",
        "description": "Проживание, завтраки, трансфер, гид, Ski-pass",
        "price_kgs": 10500,
        "duration_days": 2,
        "departure_location": "Бишкек",
        "interests": "Горы, Походы, Озёра, Каньоны",
        "is_active": True,
        "company_name": "Kettik KG",
        "destination_name": "Ала-Тоо резорт",
    },
    {
        "title": "Ак-Сай каньон",
        "description": "Трансфер, гид",
        "price_kgs": 1800,
        "duration_days": 1,
        "departure_location": "Бишкек",
        "interests": "Каньоны, Озёра, Панорамы",
        "is_active": True,
        "company_name": "KYRGYZSTAN TOUR TRIP",
        "destination_name": "Ак-Сай каньон и Шатылы панорама",
    },
    {
        "title": "Горнолыжный тур в Каракол",
        "description": "Трансфер, проживание, завтраки, гид",
        "price_kgs": 7000,
        "duration_days": 3,
        "departure_location": "Бишкек",
        "interests": "Горы",
        "is_active": True,
        "company_name": "Kyrgyzstan Tour",
        "destination_name": "Горнолыжная база Каракол",
    },
    {
        "title": "Женский тур в Чункурчак",
        "description": "Трансфер, гид",
        "price_kgs": 890,
        "duration_days": 1,
        "departure_location": "Бишкек",
        "interests": "Горы",
        "is_active": True,
        "company_name": "Barakat Sisters KG",
        "destination_name": "Чункурчак",
    },
    {
        "title": "Ала-Тоо резорт / Каракол Каприз",
        "description": "Трансфер, гид, проживание, завтраки, лыжи, Ski Pass",
        "price_kgs": 8900,
        "duration_days": 3,
        "departure_location": "Бишкек",
        "interests": "Горы",
        "is_active": True,
        "company_name": "AlaToo Trips KG",
        "destination_name": "Горнолыжная база Каракол",
    },
    {
        "title": "Кашка-Суу Тур",
        "description": "Трансфер, гид, снаряжение, Ski-Pass",
        "price_kgs": 1550,
        "duration_days": 1,
        "departure_location": "Бишкек",
        "interests": "Горы, Походы, Озёра, Каньоны",
        "is_active": True,
        "company_name": "AlaToo Trips KG",
        "destination_name": "Горнолыжная база Кашка-Суу",
    },
]


def seed_catalog(db: Session) -> dict:
    """Insert missing catalog rows into the caller's transaction."""
    counts = {"companies": 0, "destinations": 0, "tours": 0}
    companies = {}
    destinations = {}

    for name in COMPANY_NAMES:
        company = db.query(Company).filter(Company.name == name).one_or_none()
        if company is None:
            company = Company(name=name)
            db.add(company)
            counts["companies"] += 1
        companies[name] = company

    for name in DESTINATION_NAMES:
        destination = db.query(Destination).filter(Destination.name == name).one_or_none()
        if destination is None:
            destination = Destination(name=name, **destination_text(name))
            db.add(destination)
            counts["destinations"] += 1
        destinations[name] = destination

    # Resolve IDs before inserting tours, including when autoflush is disabled.
    db.flush()

    for item in TOURS:
        tour = db.query(Tour).filter(Tour.title == item["title"]).one_or_none()
        if tour is not None:
            continue

        db.add(Tour(
            **tour_text(item),
            title=item["title"],
            description=item["description"],
            price_kgs=item["price_kgs"],
            duration_days=item["duration_days"],
            departure_location=item["departure_location"],
            interests=normalize_csv(item["interests"]),
            is_active=item["is_active"],
            company=companies[item["company_name"]],
            destination=destinations[item["destination_name"]],
        ))
        counts["tours"] += 1

    db.flush()
    return counts


def prepare_catalog(bind):
    """Upgrade an existing Render DB before any ORM reads, then seed missing rows."""
    if os.getenv("RENDER") == "true" and inspect(bind).has_table("tours"):
        from migrate_languages import migrate

        path = Path(bind.url.database)
        directory = Path(os.getenv("BACKUP_DIR") or path.parent / ".backups")
        directory.mkdir(mode=0o700, parents=True, exist_ok=True)
        migrate(path, directory / f"before-languages-{uuid4().hex}.db")

    Base.metadata.create_all(bind=bind)
    with Session(bind, autoflush=False) as db, db.begin():
        # Serialize the read-then-insert steps across concurrent starts.
        db.execute(text("BEGIN IMMEDIATE"))
        return seed_catalog(db)


def main():
    counts = prepare_catalog(engine)

    print(f"Added companies: {counts['companies']}")
    print(f"Added destinations: {counts['destinations']}")
    print(f"Added tours: {counts['tours']}")


if __name__ == "__main__":
    main()
