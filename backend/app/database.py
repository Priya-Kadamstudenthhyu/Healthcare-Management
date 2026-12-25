import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import sessionmaker, declarative_base

load_dotenv()

DB_TYPE = os.getenv("DB_TYPE", "sqlite")
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "3306")
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "password")
DB_NAME = os.getenv("DB_NAME", "hms_db")

if os.getenv("DATABASE_URL"):
    SQLALCHEMY_DATABASE_URL = os.environ["DATABASE_URL"]
    if SQLALCHEMY_DATABASE_URL.startswith("mysql://"):
        SQLALCHEMY_DATABASE_URL = SQLALCHEMY_DATABASE_URL.replace("mysql://", "mysql+pymysql://", 1)
elif DB_TYPE.lower() == "mysql":
    SQLALCHEMY_DATABASE_URL = URL.create("mysql+pymysql", username=DB_USER, password=DB_PASSWORD, host=DB_HOST, port=int(DB_PORT), database=DB_NAME)
elif DB_TYPE.lower() == "sqlite":
    if os.getenv("APP_ENV", "development").lower() == "production":
        raise RuntimeError("Configure DATABASE_URL or DB_TYPE=mysql for production")
    SQLALCHEMY_DATABASE_URL = f"sqlite:///./{DB_NAME}.sqlite"
else:
    raise RuntimeError("DB_TYPE must be mysql or sqlite")

url_text = str(SQLALCHEMY_DATABASE_URL)
connect_args = {}
if url_text.startswith("sqlite:"):
    connect_args["check_same_thread"] = False
elif url_text.startswith("mysql") and os.getenv("DB_SSL_CA"):
    connect_args["ssl"] = {"ca": os.environ["DB_SSL_CA"]}
engine = create_engine(SQLALCHEMY_DATABASE_URL, pool_pre_ping=True, connect_args=connect_args)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """FastAPI dependency that yields a DB session and closes it afterwards."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
