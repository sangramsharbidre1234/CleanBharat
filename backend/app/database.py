"""
Database engine and session management.
Uses SQLite for the hackathon build — swap DATABASE_URL for a Postgres URL
later with zero model/query changes, since we use SQLModel throughout.
"""
from sqlmodel import SQLModel, create_engine, Session
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "..", "cleanbharat.db")
DATABASE_URL = f"sqlite:///{DB_PATH}"

# check_same_thread=False is needed because FastAPI can use the connection
# across different threads within a single request lifecycle.
engine = create_engine(DATABASE_URL, echo=False, connect_args={"check_same_thread": False})


def init_db():
    """Create all tables if they don't already exist."""
    SQLModel.metadata.create_all(engine)


def get_session():
    """FastAPI dependency — yields a DB session per request."""
    with Session(engine) as session:
        yield session
