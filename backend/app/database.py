from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlmodel import SQLModel

from app.config import settings

engine = create_engine(
    settings.database_url,
    connect_args={"check_same_thread": False},
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def create_db_and_tables():
    import app.models  # noqa: F401 — ensure all models are registered
    SQLModel.metadata.create_all(engine)
    _run_migrations()


def _run_migrations():
    """Run idempotent schema migrations for existing databases."""
    with engine.connect() as conn:
        # Add is_travel column if missing
        try:
            conn.execute(text(
                "ALTER TABLE expenses ADD COLUMN is_travel BOOLEAN DEFAULT 0"
            ))
            conn.commit()
        except Exception:
            conn.rollback()

        # Migrate Travel/* expense types to plain names + is_travel flag
        try:
            conn.execute(text(
                "UPDATE expenses SET is_travel = 1 "
                "WHERE expense_type LIKE 'Travel/%' AND is_travel = 0"
            ))
            conn.execute(text(
                "UPDATE expenses SET expense_type = REPLACE(expense_type, 'Travel/', '') "
                "WHERE expense_type LIKE 'Travel/%'"
            ))
            conn.commit()
        except Exception:
            conn.rollback()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
