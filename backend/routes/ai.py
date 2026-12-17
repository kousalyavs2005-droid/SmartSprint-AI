from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db
from routes.auth import get_current_user
from routes.projects import get_owned_project, get_project_access
from routes.tasks import check_sprint
from services import ai_service

router = APIRouter(prefix="/api/ai", tags=["AI Assistant"])
POINTS = {"Low": 2, "Medium": 3, "High": 5}


@router.post("/user-stories", response_model=schemas.StoryResponse)
def user_stories(data: schemas.StoryRequest, user=Depends(get_current_user)):
    stories, source = ai_service.generate_user_stories(data.project_name, data.description)
    return {"stories": stories, "source": source}


@router.post("/save-stories")
def save_stories(data: schemas.SaveStoriesRequest, user=Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_owned_project(data.project_id, user, db)
    check_sprint(db, data.sprint_id, project.id)
    created = 0
    for s in data.stories:
        db.add(models.UserStory(project_id=project.id, title=s.title[:200], story=s.story,
                                acceptance_criteria="\n".join(s.acceptance_criteria),
                                priority=s.priority, complexity=s.complexity))
        if data.create_tasks:
            for title in s.tasks:
                db.add(models.Task(project_id=project.id, sprint_id=data.sprint_id, title=title[:200],
                                   description=f"From user story: {s.title}", priority=s.priority,
                                   story_points=POINTS[s.complexity]))
                created += 1
    db.commit()
    return {"stories_saved": len(data.stories), "tasks_created": created}


@router.get("/stories", response_model=list[schemas.StoryOut])
def list_stories(project_id: int, user=Depends(get_current_user), db: Session = Depends(get_db)):
    return get_owned_project(project_id, user, db).stories


@router.post("/sprint-analysis")
def sprint_analysis(data: schemas.SprintAnalysisRequest, user=Depends(get_current_user),
                    db: Session = Depends(get_db)):
    sprint = db.get(models.Sprint, data.sprint_id)
    if not sprint:
        raise HTTPException(404, "Sprint not found")
    get_project_access(sprint.project_id, user, db)
    risk = ai_service.compute_sprint_risk(sprint, sprint.tasks, date.today())
    suggestions, source = ai_service.sprint_suggestions(sprint.project.name, risk, sprint.tasks)
    db.add(models.SprintReport(sprint_id=sprint.id, completion_rate=risk["completion_rate"],
                               risk_level=risk["risk_level"], summary="\n".join(suggestions)))
    db.commit()
    return {"risk": risk, "suggestions": suggestions, "source": source}
