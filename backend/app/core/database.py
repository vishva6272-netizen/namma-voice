from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

db_uri = settings.SQLALCHEMY_DATABASE_URI
connect_args = {}
if db_uri.startswith("sqlite"):
    connect_args["check_same_thread"] = False

engine = create_engine(
    db_uri,
    connect_args=connect_args,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

from sqlalchemy import inspect, text

def run_migrations():
    """Ensure database schema has newly added road damage, location, and workflow columns."""
    try:
        inspector = inspect(engine)
        if "issues" in inspector.get_table_names():
            existing_cols = {c["name"] for c in inspector.get_columns("issues")}
            columns_to_add = [
                ("reference_id", "VARCHAR(50)"),
                ("damage_type", "VARCHAR(50)"),
                ("severity", "VARCHAR(20) DEFAULT 'MEDIUM'"),
                ("ai_detected_category", "VARCHAR(100)"),
                ("ai_confidence", "FLOAT"),
                ("user_confirmed_category", "VARCHAR(100)"),
                ("location_type", "VARCHAR(50) DEFAULT 'MANUAL_MAP'"),
                ("location_accuracy", "FLOAT"),
                ("landmark", "VARCHAR(300)"),
                ("verification_status", "VARCHAR(20) DEFAULT 'PENDING'"),
                ("verified_by_id", "INTEGER"),
                ("verified_at", "DATETIME"),
                ("assigned_department", "VARCHAR(150)"),
                ("assigned_team", "VARCHAR(150)"),
                ("repair_progress", "INTEGER DEFAULT 0"),
                ("resolution_notes", "TEXT"),
                ("resolved_at", "DATETIME"),
                ("resolved_by_id", "INTEGER"),
            ]
            with engine.connect() as conn:
                for col_name, col_type in columns_to_add:
                    if col_name not in existing_cols:
                        try:
                            conn.execute(text(f"ALTER TABLE issues ADD COLUMN {col_name} {col_type}"))
                            conn.commit()
                        except Exception as ex:
                            print(f"Migration note for column {col_name}: {ex}")
    except Exception as e:
        print(f"Error checking migrations: {e}")

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


