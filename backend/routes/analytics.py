from collections import defaultdict
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

import models
from database import get_db
from routes.auth import get_current_user
from routes.projects import accessible_projects
from services.ai_service import compute_sprint_risk

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])
STATUSES = ["To Do", "In Progress", "Completed", "Blocked"]


@router.get("/overview")
def overview(project_id: Optional[int] = None, user=Depends(get_current_user), db: Session = Depends(get_db)):
    """One call that feeds both the Dashboard and the Analytics page."""
    projects = accessible_projects(user, db)
    if project_id:
        projects = [p for p in projects if p.id == project_id]
    tasks = [t for p in projects for t in p.tasks]
    today = date.today()

    status = {s: 0 for s in STATUSES}
    priority = {"High": 0, "Medium": 0, "Low": 0}
    for t in tasks:
        status[t.status] = status.get(t.status, 0) + 1
        if t.status != "Completed":
            priority[t.priority] = priority.get(t.priority, 0) + 1

    workload = defaultdict(lambda: {"open": 0, "completed": 0})
    for p in projects:
        for m in p.members:
            workload[m.name]  # show members even with zero tasks
    for t in tasks:
        workload[t.assignee or "Unassigned"]["completed" if t.status == "Completed" else "open"] += 1

    overdue = [t for t in tasks if t.due_date and t.due_date < today and t.status != "Completed"]
    risks = []
    for p in projects:
        for s in p.sprints:
            if s.status != "Completed":
                risks.append({**compute_sprint_risk(s, s.tasks, today), "project_name": p.name})
    risks.sort(key=lambda r: r["risk_score"], reverse=True)

    email = (user.email or "").lower()
    my_tasks = []
    for p in projects:
        names = {m.name.lower() for m in p.members if m.email and m.email.lower() == email}
        if p.owner_id == user.id:
            names.add(user.name.lower())
        for t in p.tasks:
            if t.assignee and t.assignee.lower() in names:
                my_tasks.append({"id": t.id, "title": t.title, "status": t.status, "priority": t.priority,
                                 "due_date": t.due_date, "project": p.name, "project_id": p.id})
    my_tasks.sort(key=lambda t: (t["status"] == "Completed", t["due_date"] is None, t["due_date"] or date.max))

    total, completed = len(tasks), status["Completed"]
    return {
        "totals": {
            "projects": len(projects), "tasks": total, "completed": completed,
            "pending": total - completed, "in_progress": status["In Progress"],
            "blocked": status["Blocked"], "overdue": len(overdue),
        },
        "completion_rate": round(completed * 100 / total) if total else 0,
        "status_breakdown": status,
        "open_by_priority": priority,
        "workload": [{"name": k, **v} for k, v in workload.items()],
        "recent_projects": [
            {"id": p.id, "name": p.name, "deadline": p.deadline, "status": p.status,
             "role": "owner" if p.owner_id == user.id else "member",
             "total_tasks": len(p.tasks),
             "progress": round(sum(t.status == "Completed" for t in p.tasks) * 100 / len(p.tasks)) if p.tasks else 0}
            for p in projects[:5]
        ],
        "overdue_tasks": [
            {"id": t.id, "title": t.title, "assignee": t.assignee, "due_date": t.due_date,
             "priority": t.priority, "project": t.project.name}
            for t in sorted(overdue, key=lambda t: t.due_date)
        ],
        "sprint_risks": risks,
        "my_tasks": my_tasks,
    }
