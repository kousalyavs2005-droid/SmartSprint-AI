from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db
from routes.auth import get_current_user
from routes.projects import accessible_projects, get_owned_project, get_project_access

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])


def check_sprint(db: Session, sprint_id: Optional[int], project_id: int):
    if sprint_id is None:
        return
    sprint = db.get(models.Sprint, sprint_id)
    if not sprint or sprint.project_id != project_id:
        raise HTTPException(400, "That sprint does not belong to this project")


def load_task(task_id: int, user, db: Session):
    task = db.get(models.Task, task_id)
    if not task:
        raise HTTPException(404, "Task not found")
    _, role, member = get_project_access(task.project_id, user, db)
    return task, role, member


@router.get("", response_model=list[schemas.TaskOut])
def list_tasks(project_id: Optional[int] = None, sprint_id: Optional[int] = None, backlog: bool = False,
               user=Depends(get_current_user), db: Session = Depends(get_db)):
    ids = [p.id for p in accessible_projects(user, db)]
    if not ids:
        return []
    q = db.query(models.Task).filter(models.Task.project_id.in_(ids))
    if project_id:
        q = q.filter(models.Task.project_id == project_id)
    if backlog:
        q = q.filter(models.Task.sprint_id.is_(None))
    elif sprint_id:
        q = q.filter(models.Task.sprint_id == sprint_id)
    return q.order_by(models.Task.created_at.desc()).all()


@router.post("", response_model=schemas.TaskOut, status_code=201)
def create_task(data: schemas.TaskCreate, user=Depends(get_current_user), db: Session = Depends(get_db)):
    get_owned_project(data.project_id, user, db)
    check_sprint(db, data.sprint_id, data.project_id)
    task = models.Task(**data.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.put("/{task_id}", response_model=schemas.TaskOut)
def update_task(task_id: int, data: schemas.TaskUpdate,
                user=Depends(get_current_user), db: Session = Depends(get_db)):
    task, role, member = load_task(task_id, user, db)
    changes = data.model_dump(exclude_unset=True)
    if role == "member":
        if not member or (task.assignee or "").lower() != member.name.lower():
            raise HTTPException(403, "You can only update tasks that are assigned to you")
        if set(changes) - {"status"}:
            raise HTTPException(403, "Team members can only change the status of their own tasks")
    if "sprint_id" in changes:
        check_sprint(db, changes["sprint_id"], task.project_id)
    for key, value in changes.items():
        setattr(task, key, value)
    db.commit()
    db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=204)
def delete_task(task_id: int, user=Depends(get_current_user), db: Session = Depends(get_db)):
    task, role, _ = load_task(task_id, user, db)
    if role != "owner":
        raise HTTPException(403, "Only the project owner can delete tasks")
    db.delete(task)
    db.commit()
