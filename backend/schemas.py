import re
from datetime import date, datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

Status = Literal["To Do", "In Progress", "Completed", "Blocked"]
Level = Literal["Low", "Medium", "High"]
SprintStatus = Literal["Planned", "Active", "Completed"]


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- Auth ----------
class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=150)
    password: str = Field(min_length=6, max_length=72)


class UserLogin(BaseModel):
    email: str
    password: str


class UserOut(ORM):
    id: int
    name: str
    email: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Projects & team ----------
def _clean_email(value):
    value = (value or "").strip().lower()
    if not value:
        return None
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", value):
        raise ValueError("Enter a valid email address")
    return value


class MemberCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    role: str = Field(default="Developer", max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)

    @field_validator("email")
    @classmethod
    def check_email(cls, v):
        return _clean_email(v)


class MemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    role: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)

    @field_validator("email")
    @classmethod
    def check_email(cls, v):
        return _clean_email(v)


class MemberOut(ORM):
    id: int
    name: str
    role: Optional[str] = None
    email: Optional[str] = None


class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: str = ""
    deadline: Optional[date] = None
    status: str = "Active"
    members: List[MemberCreate] = []


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    description: Optional[str] = None
    deadline: Optional[date] = None
    status: Optional[str] = None


class ProjectOut(BaseModel):
    id: int
    name: str
    description: str = ""
    deadline: Optional[date] = None
    status: str
    created_at: datetime
    members: List[MemberOut] = []
    total_tasks: int = 0
    completed_tasks: int = 0
    progress: int = 0
    role: str = "owner"          # "owner" or "member"
    owner_name: str = ""
    my_name: Optional[str] = None  # the name this user has on the team


# ---------- Sprints ----------
class SprintCreate(BaseModel):
    project_id: int
    name: str = Field(min_length=1, max_length=100)
    goal: str = ""
    start_date: date
    end_date: date
    status: SprintStatus = "Planned"


class SprintUpdate(BaseModel):
    name: Optional[str] = None
    goal: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[SprintStatus] = None


class SprintOut(ORM):
    id: int
    project_id: int
    name: str
    goal: Optional[str] = None
    start_date: date
    end_date: date
    status: str


# ---------- Tasks ----------
class TaskCreate(BaseModel):
    project_id: int
    sprint_id: Optional[int] = None
    title: str = Field(min_length=1, max_length=200)
    description: str = ""
    assignee: Optional[str] = None
    status: Status = "To Do"
    priority: Level = "Medium"
    story_points: int = Field(default=1, ge=0, le=100)
    due_date: Optional[date] = None


class TaskUpdate(BaseModel):
    sprint_id: Optional[int] = None
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None
    assignee: Optional[str] = None
    status: Optional[Status] = None
    priority: Optional[Level] = None
    story_points: Optional[int] = Field(default=None, ge=0, le=100)
    due_date: Optional[date] = None


class TaskOut(ORM):
    id: int
    project_id: int
    sprint_id: Optional[int] = None
    title: str
    description: Optional[str] = None
    assignee: Optional[str] = None
    status: str
    priority: str
    story_points: int
    due_date: Optional[date] = None
    created_at: datetime


# ---------- AI ----------
class StoryItem(BaseModel):
    title: str
    story: str
    acceptance_criteria: List[str] = []
    tasks: List[str] = []
    priority: Level = "Medium"
    complexity: Level = "Medium"


class StoryRequest(BaseModel):
    project_name: str = Field(min_length=2)
    description: str = Field(min_length=5)


class StoryResponse(BaseModel):
    stories: List[StoryItem]
    source: str  # "gemini" or "template"


class SaveStoriesRequest(BaseModel):
    project_id: int
    stories: List[StoryItem]
    create_tasks: bool = True
    sprint_id: Optional[int] = None


class StoryOut(ORM):
    id: int
    project_id: int
    title: str
    story: str
    acceptance_criteria: Optional[str] = None
    priority: str
    complexity: str
    created_at: datetime


class SprintAnalysisRequest(BaseModel):
    sprint_id: int
