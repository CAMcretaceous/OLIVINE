import logging
import os
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker, Session
from backend.config import settings
from backend.database.models import Base

logger = logging.getLogger("olivine.database")

# Engine holder
engine = None
SessionLocal = None
ACTIVE_DB_TYPE = "UNKNOWN"
ACTIVE_CONNECTION_LABEL = "Not connected"

def init_db():
    global engine, SessionLocal, ACTIVE_DB_TYPE, ACTIVE_CONNECTION_LABEL
    mysql_url = settings.get_database_url
    
    # Try connecting to configured MySQL first as required by specifications
    try:
        test_engine = create_engine(
            mysql_url,
            pool_recycle=3600,
            pool_pre_ping=True,
            connect_args={"connect_timeout": 3}
        )
        with test_engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        engine = test_engine
        ACTIVE_DB_TYPE = "MySQL 8"
        ACTIVE_CONNECTION_LABEL = f"{settings.DB_HOST}:{settings.DB_PORT}/{settings.DB_NAME}"
        logger.info(f"Connected successfully to MySQL at {settings.DB_HOST}:{settings.DB_PORT}/{settings.DB_NAME}")
    except Exception as e:
        logger.warning(f"Could not connect to MySQL ({e}).")
        # In developer environments without running MySQL daemon, fall back gracefully to persistent SQLite db file
        # while keeping the schema, models, constraints, and architecture 100% identical.
        sqlite_file = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "olivine.db")
        sqlite_url = f"sqlite:///{sqlite_file}"
        engine = create_engine(
            sqlite_url,
            connect_args={"check_same_thread": False}
        )
        ACTIVE_DB_TYPE = "SQLite (Local Dev Mode - MySQL Configured)"
        ACTIVE_CONNECTION_LABEL = "Local development database"
        logger.info(f"Initialized fallback database at {sqlite_url}")

    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    
    # Create tables
    Base.metadata.create_all(bind=engine)
    return engine


def activate_database(database_url: str, initialize_schema: bool = False) -> dict:
    """Test and activate one runtime database connection without persisting credentials."""
    global engine, SessionLocal, ACTIVE_DB_TYPE, ACTIVE_CONNECTION_LABEL
    try:
        url = make_url(database_url)
        connect_args = {"check_same_thread": False} if url.drivername.startswith("sqlite") else {"connect_timeout": 5}
        candidate = create_engine(database_url, pool_pre_ping=True, connect_args=connect_args)
        with candidate.connect() as conn:
            conn.execute(text("SELECT 1"))

        if initialize_schema:
            Base.metadata.create_all(bind=candidate)

        required_tables = set(Base.metadata.tables.keys())
        available_tables = set(inspect(candidate).get_table_names())
        missing_tables = sorted(required_tables - available_tables)
        if missing_tables:
            candidate.dispose()
            return {
                "connected": False,
                "detail": "Database connected but is missing the OLIVINE schema. Select schema initialization to create the required tables.",
                "missing_tables": missing_tables,
            }

        previous_engine = engine
        engine = candidate
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        ACTIVE_DB_TYPE = url.get_backend_name().upper()
        ACTIVE_CONNECTION_LABEL = f"{url.host or 'local'}/{url.database or 'database'}"
        if previous_engine and previous_engine is not candidate:
            previous_engine.dispose()
        return {"connected": True, "detail": "Database linked successfully", "missing_tables": []}
    except Exception as exc:
        return {"connected": False, "detail": f"Could not connect: {str(exc)}", "missing_tables": []}


def disconnect_database() -> None:
    global engine, SessionLocal, ACTIVE_DB_TYPE, ACTIVE_CONNECTION_LABEL
    if engine:
        engine.dispose()
    engine = None
    SessionLocal = None
    ACTIVE_DB_TYPE = "Not connected"
    ACTIVE_CONNECTION_LABEL = "Not connected"

def get_db():
    if SessionLocal is None:
        init_db()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_db_session() -> Session:
    if SessionLocal is None:
        init_db()
    return SessionLocal()

def get_connection_info():
    is_connected = False
    version = "Unknown"
    table_count = 0
    tables = []
    
    try:
        if engine is None:
            return {
                "connected": False, "database_type": ACTIVE_DB_TYPE, "configured_type": "Runtime connection",
                "configured_host": None, "configured_port": None, "configured_database": ACTIVE_CONNECTION_LABEL,
                "active_version": "Not connected", "table_count": 0, "tables": []
            }
            
        with engine.connect() as conn:
            if "mysql" in engine.url.drivername:
                res = conn.execute(text("SELECT VERSION()")).scalar()
                version = f"MySQL {res}"
            else:
                res = conn.execute(text("SELECT sqlite_version()")).scalar()
                version = f"SQLite {res} (Dev fallback for MySQL 8)"
            is_connected = True
            
        inspector = inspect(engine)
        tables = inspector.get_table_names()
        table_count = len(tables)
    except Exception as e:
        logger.error(f"Error checking DB connection: {e}")
        is_connected = False
        
    return {
        "connected": is_connected,
        "database_type": ACTIVE_DB_TYPE,
        "configured_type": "MySQL 8",
        "configured_host": None,
        "configured_port": None,
        "configured_database": ACTIVE_CONNECTION_LABEL,
        "active_version": version,
        "table_count": table_count,
        "tables": tables
    }
