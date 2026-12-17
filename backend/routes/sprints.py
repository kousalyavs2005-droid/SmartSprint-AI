from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db
from routes.auth import get_current_user
from routes.projects import get_owned_project, get_project_access

router = APIRouter(prefix="/api/sprints", tags=["Sprints"])


def get_owned_sprint(sprint_id: int, user, db: Session) -> models.Sprint:
    sprint = db.get(models.Sprint, sprint_id)
    if not sprint or sprint.project.owner_id != user.id:
        raise HTTPException(404, "Sprint not found")
    return sprint


@router.get("", response_model=list[schemas.SprintOut])
def list_sprints(project_id: int, user=Depends(get_current_user), db: Session = Depends(get_db)):
    project, _, _ = get_project_access(project_id, user, db)
    return sorted(project.sprints, key=lambda s: s.start_date)


@router.post("", response_model=schemas.SprintOut, status_code=201)
def create_sprint(data: schemas.SprintCreate, user=Depends(get_current_user), db: Session = Depends(get_db)):
    get_owned_project(data.project_id, user, db)
    if data.end_date < data.start_date:
        raise HTTPException(400, "Sprint end date must be on or after the start date")
    sprint = models.Sprint(**data.model_dump())
    db.add(sprint)
    db.commit()
    db.refresh(sprint)
    return sprint


@router.put("/{sprint_id}", response_model=schemas.SprintOut)
def update_sprint(sprint_id: int, data: schemas.SprintUpdate,
                  user=Depends(get_current_user), db: Session = Depends(get_db)):
    sprint = get_owned_sprint(sprint_id, user, db)
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(sprint, key, value)
    if sprint.end_date < sprint.start_date:
        raise HTTPException(400, "Sprint end date must be on or after the start date")
    db.commit()
    db.refresh(sprint)
    return sprint


@router.delete("/{sprint_id}", status_code=204)
def delete_sprint(sprint_id: int, user=Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(get_owned_sprint(sprint_id, user, db))  # its tasks move back to the backlog
    db.commit()
