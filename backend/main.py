from fastapi import FastAPI
from sqlalchemy import inspect, text
from fastapi.middleware.cors import CORSMiddleware

import models  # noqa: F401  (registers tables)
from database import Base, engine
from routes import ai, analytics, auth, projects, sprints, tasks

Base.metadata.create_all(bind=engine)  # creates all 7 tables if they don't exist


def ensure_columns():
    """Adds columns introduced after the first version to an existing database."""
    columns = [c["name"] for c in inspect(engine).get_columns("team_members")]
    if "email" not in columns:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE team_members ADD COLUMN email VARCHAR(150) NULL"))


ensure_columns()

app = FastAPI(title="SmartSprint AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for module in (auth, projects, sprints, tasks, analytics, ai):
    app.include_router(module.router)


@app.get("/")
def root():
    return {"message": "SmartSprint AI API is running", "docs": "/docs"}
