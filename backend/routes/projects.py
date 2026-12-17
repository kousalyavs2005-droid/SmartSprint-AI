from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db
from routes.auth import get_current_user

router = APIRouter(prefix="/api/projects", tags=["Projects"])


# ---------------------------------------------------------------- access helpers
def my_member(project: models.Project, user: models.User):
    """The team-member record that belongs to this user (matched by email), if any."""
    email = (user.email or "").lower()
    for m in project.members:
        if m.email and m.email.lower() == email:
            return m
    return None


def get_project_access(project_id: int, user: models.User, db: Session):
    """Returns (project, role, member). Role is 'owner' or 'member'; strangers get a 404."""
    project = db.get(models.Project, project_id)
    if not project:
        raise HTTPException(404, "Project not found")
    if project.owner_id == user.id:
        return project, "owner", my_member(project, user)
    member = my_member(project, user)
    if member:
        return project, "member", member
    raise HTTPException(404, "Project not found")


def get_owned_project(project_id: int, user: models.User, db: Session) -> models.Project:
    project, role, _ = get_project_access(project_id, user, db)
    if role != "owner":
        raise HTTPException(403, "Only the project owner can do this")
    return project


def accessible_projects(user: models.User, db: Session):
    """Projects the user owns plus projects where they were added as a team member."""
    member_project_ids = db.query(models.TeamMember.project_id).filter(
        func.lower(models.TeamMember.email) == (user.email or "").lower()
    )
    return (db.query(models.Project)
            .filter(or_(models.Project.owner_id == user.id, models.Project.id.in_(member_project_ids)))
            .order_by(models.Project.created_at.desc()).all())


def to_out(p: models.Project, user: models.User) -> schemas.ProjectOut:
    total = len(p.tasks)
    done = sum(1 for t in p.tasks if t.status == "Completed")
    owner = p.owner_id == user.id
    me = my_member(p, user)
    return schemas.ProjectOut(
        id=p.id, name=p.name, description=p.description or "", deadline=p.deadline,
        status=p.status, created_at=p.created_at,
        members=[schemas.MemberOut.model_validate(m) for m in p.members],
        total_tasks=total, completed_tasks=done,
        progress=round(done * 100 / total) if total else 0,
        role="owner" if owner else "member", owner_name=p.owner.name,
        my_name=me.name if me else (user.name if owner else None),
    )


def _check_duplicate_email(project: models.Project, email, ignore_id=None):
    if email and any(m.email and m.email.lower() == email and m.id != ignore_id for m in project.members):
        raise HTTPException(400, "That email is already on this project's team")


# ---------------------------------------------------------------- projects
@router.get("", response_model=list[schemas.ProjectOut])
def list_projects(user=Depends(get_current_user), db: Session = Depends(get_db)):
    return [to_out(p, user) for p in accessible_projects(user, db)]


@router.post("", response_model=schemas.ProjectOut, status_code=201)
def create_project(data: schemas.ProjectCreate, user=Depends(get_current_user), db: Session = Depends(get_db)):
    project = models.Project(name=data.name.strip(), description=data.description,
                             deadline=data.deadline, status=data.status, owner_id=user.id)
    seen = set()
    for m in data.members:
        if not m.name.strip():
            continue
        if m.email and m.email in seen:
            raise HTTPException(400, f"{m.email} is listed twice")
        if m.email:
            seen.add(m.email)
        project.members.append(models.TeamMember(name=m.name.strip(), role=m.role, email=m.email))
    db.add(project)
    db.commit()
    db.refresh(project)
    return to_out(project, user)


@router.get("/{project_id}", response_model=schemas.ProjectOut)
def get_project(project_id: int, user=Depends(get_current_user), db: Session = Depends(get_db)):
    project, _, _ = get_project_access(project_id, user, db)
    return to_out(project, user)


@router.put("/{project_id}", response_model=schemas.ProjectOut)
def update_project(project_id: int, data: schemas.ProjectUpdate,
                   user=Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_owned_project(project_id, user, db)
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(project, key, value)
    db.commit()
    db.refresh(project)
    return to_out(project, user)


@router.delete("/{project_id}", status_code=204)
def delete_project(project_id: int, user=Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(get_owned_project(project_id, user, db))
    db.commit()


# ---------------------------------------------------------------- team members
@router.post("/{project_id}/members", response_model=schemas.MemberOut, status_code=201)
def add_member(project_id: int, data: schemas.MemberCreate,
               user=Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_owned_project(project_id, user, db)
    _check_duplicate_email(project, data.email)
    member = models.TeamMember(project_id=project_id, name=data.name.strip(), role=data.role, email=data.email)
    db.add(member)
    db.commit()
    db.refresh(member)
    return member


@router.put("/{project_id}/members/{member_id}", response_model=schemas.MemberOut)
def update_member(project_id: int, member_id: int, data: schemas.MemberUpdate,
                  user=Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_owned_project(project_id, user, db)
    member = db.get(models.TeamMember, member_id)
    if not member or member.project_id != project_id:
        raise HTTPException(404, "Team member not found")
    changes = data.model_dump(exclude_unset=True)
    if "email" in changes:
        _check_duplicate_email(project, changes["email"], ignore_id=member.id)
    old_name = member.name
    for key, value in changes.items():
        setattr(member, key, value)
    if member.name != old_name:  # keep their tasks attached to the renamed person
        for t in project.tasks:
            if t.assignee == old_name:
                t.assignee = member.name
    db.commit()
    db.refresh(member)
    return member


@router.delete("/{project_id}/members/{member_id}", status_code=204)
def delete_member(project_id: int, member_id: int,
                  user=Depends(get_current_user), db: Session = Depends(get_db)):
    get_owned_project(project_id, user, db)
    member = db.get(models.TeamMember, member_id)
    if not member or member.project_id != project_id:
        raise HTTPException(404, "Team member not found")
    db.delete(member)
    db.commit()
