"""AI + sprint-risk logic. The Gemini key stays on the server; React never sees it."""
import json
import os
import re
from datetime import date

from dotenv import load_dotenv

load_dotenv()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
LEVELS = ("Low", "Medium", "High")


# ---------------------------------------------------------------- Gemini helpers
def _call_gemini(prompt: str):
    """Return Gemini's text, or None when no key is set or the request fails."""
    if not GEMINI_API_KEY:
        return None
    try:
        from google import genai

        client = genai.Client(api_key=GEMINI_API_KEY)
        response = client.models.generate_content(model=GEMINI_MODEL, contents=prompt)
        return response.text
    except Exception as exc:  # network error, bad key, quota, wrong model name...
        print(f"[Gemini] request failed: {exc}")
        return None


def _parse_json(text: str):
    text = re.sub(r"```(?:json)?", "", text).strip()
    starts = [i for i in (text.find("["), text.find("{")) if i != -1]
    if not starts:
        raise ValueError("No JSON found in model response")
    return json.JSONDecoder().raw_decode(text[min(starts):])[0]


def _level(value, default="Medium"):
    value = str(value or "").strip().capitalize()
    return value if value in LEVELS else default


def _as_list(value):
    if isinstance(value, list):
        return [str(x).strip() for x in value if str(x).strip()]
    if isinstance(value, str):
        return [line.strip("-•* ").strip() for line in value.splitlines() if line.strip()]
    return []


# ---------------------------------------------------------------- User stories
STORY_PROMPT = """You are an experienced Agile product owner.
Project name: {name}
Project description: {description}

Write 5 to 7 user stories that cover the main features of this project.
Return ONLY a JSON array (no markdown, no commentary). Each item must have:
"title": short feature name,
"story": "As a <role>, I want <goal>, so that <benefit>.",
"acceptance_criteria": array of 3 or 4 testable criteria,
"tasks": array of 3 to 5 concrete development tasks,
"priority": "High" or "Medium" or "Low",
"complexity": "High" or "Medium" or "Low"
"""


def generate_user_stories(name: str, description: str):
    text = _call_gemini(STORY_PROMPT.format(name=name, description=description))
    if text:
        try:
            data = _parse_json(text)
            if isinstance(data, dict):
                data = data.get("stories", [])
            stories = []
            for item in data:
                if not isinstance(item, dict) or not item.get("story"):
                    continue
                stories.append({
                    "title": str(item.get("title") or "User story")[:120],
                    "story": str(item["story"]),
                    "acceptance_criteria": _as_list(item.get("acceptance_criteria")),
                    "tasks": _as_list(item.get("tasks")),
                    "priority": _level(item.get("priority")),
                    "complexity": _level(item.get("complexity")),
                })
            if stories:
                return stories, "gemini"
        except (ValueError, TypeError) as exc:
            print(f"[Gemini] could not parse stories: {exc}")
    return _template_stories(name), "template"


def _template_stories(name: str):
    n = name.strip()
    return [
        {"title": "User registration",
         "story": f"As a new user, I want to create an account in {n}, so that I can access its features.",
         "acceptance_criteria": ["Form validates name, email and password",
                                 "Duplicate emails are rejected with a clear message",
                                 "User lands on the login page after registering"],
         "tasks": ["Design registration page", "Create registration API",
                   "Store users with hashed passwords", "Validate user inputs"],
         "priority": "High", "complexity": "Medium"},
        {"title": "Secure login",
         "story": f"As a registered user, I want to log in to {n}, so that my data stays private.",
         "acceptance_criteria": ["Valid credentials open the dashboard",
                                 "Wrong credentials show an error",
                                 "Protected pages redirect to login"],
         "tasks": ["Design login page", "Create login API with tokens", "Protect private routes"],
         "priority": "High", "complexity": "Low"},
        {"title": "Core feature workflow",
         "story": f"As a user, I want to use the main features of {n}, so that I can reach my goal.",
         "acceptance_criteria": ["Main workflow works end to end",
                                 "Data is saved and can be viewed again",
                                 "Invalid input is rejected with a helpful message"],
         "tasks": ["Design database tables for core entities", "Build CRUD APIs",
                   "Create UI screens for the main workflow", "Write tests for core logic"],
         "priority": "High", "complexity": "High"},
        {"title": "Dashboard overview",
         "story": "As a user, I want a dashboard that summarises my activity, so that I see my status at a glance.",
         "acceptance_criteria": ["Key numbers are shown in cards", "Numbers match the stored data"],
         "tasks": ["Design dashboard layout", "Create summary API", "Connect dashboard to the API"],
         "priority": "Medium", "complexity": "Medium"},
        {"title": "Admin management",
         "story": "As an administrator, I want to manage users and data, so that the system stays accurate and secure.",
         "acceptance_criteria": ["Admin can view and edit records", "Changes are saved immediately"],
         "tasks": ["Create admin screens", "Add role checks to the API"],
         "priority": "Medium", "complexity": "Medium"},
    ]


# ---------------------------------------------------------------- Sprint risk
def compute_sprint_risk(sprint, tasks, today=None):
    """Rule-based risk from deadlines, completion rate and remaining workload."""
    today = today or date.today()
    total = len(tasks)
    completed = sum(t.status == "Completed" for t in tasks)
    open_tasks = [t for t in tasks if t.status != "Completed"]
    overdue = sum(1 for t in open_tasks if t.due_date and t.due_date < today)
    blocked = sum(t.status == "Blocked" for t in tasks)
    high_open = sum(t.priority == "High" for t in open_tasks)
    unassigned = sum(1 for t in open_tasks if not t.assignee)
    remaining_points = sum(t.story_points or 0 for t in open_tasks)

    rate = round(completed * 100 / total) if total else 0
    span = max((sprint.end_date - sprint.start_date).days, 1)
    elapsed = min(max((today - sprint.start_date).days, 0), span)
    time_pct = round(elapsed * 100 / span)
    days_left = (sprint.end_date - today).days

    score, reasons = 0, []
    gap = time_pct - rate
    if total and gap > 25:
        score += 2
        reasons.append(f"Only {rate}% of tasks are done but {time_pct}% of the sprint time has passed.")
    elif total and gap > 10:
        score += 1
        reasons.append(f"Progress ({rate}%) is slightly behind the sprint timeline ({time_pct}%).")
    if overdue:
        score += 2 if overdue >= 3 else 1
        reasons.append(f"{overdue} task(s) are past their due date.")
    if blocked:
        score += 1
        reasons.append(f"{blocked} task(s) are blocked.")
    if high_open and days_left <= 3:
        score += 2
        reasons.append(f"{high_open} high-priority task(s) are still open with {max(days_left, 0)} day(s) left.")
    if days_left < 0 and open_tasks:
        score += 2
        reasons.append("The sprint end date has passed with unfinished tasks.")
    if not total:
        reasons.append("No tasks have been added to this sprint yet.")
    if not reasons:
        reasons.append("Progress matches the sprint timeline.")

    return {
        "sprint_id": sprint.id, "sprint_name": sprint.name, "sprint_status": sprint.status,
        "completion_rate": rate, "time_elapsed": time_pct, "days_left": days_left,
        "total_tasks": total, "completed_tasks": completed, "overdue": overdue,
        "blocked": blocked, "high_priority_open": high_open, "unassigned": unassigned,
        "remaining_points": remaining_points,
        "risk_score": score,
        "risk_level": "High" if score >= 4 else "Medium" if score >= 2 else "Low",
        "reasons": reasons,
    }


def sprint_suggestions(project_name: str, risk: dict, tasks):
    open_lines = [
        f"- {t.title} | {t.status} | {t.priority} | assignee: {t.assignee or 'Unassigned'} | due: {t.due_date or 'n/a'}"
        for t in tasks if t.status != "Completed"
    ][:40]
    prompt = f"""You are an Agile Scrum Master reviewing a sprint.
Project: {project_name}
Sprint: {risk['sprint_name']} ({risk['days_left']} days left)
{risk['completion_rate']}% of tasks done, {risk['time_elapsed']}% of sprint time used
Overdue: {risk['overdue']}, blocked: {risk['blocked']}, open high-priority: {risk['high_priority_open']}
Computed risk level: {risk['risk_level']}
Open tasks:
{chr(10).join(open_lines) or 'None'}

Give 3 to 5 short, specific, actionable suggestions to keep this sprint on track.
Return ONLY a JSON array of strings."""
    text = _call_gemini(prompt)
    if text:
        try:
            items = _as_list(_parse_json(text))
            if items:
                return items[:5], "gemini"
        except (ValueError, TypeError) as exc:
            print(f"[Gemini] could not parse suggestions: {exc}")
    return _rule_suggestions(risk), "rules"


def _rule_suggestions(risk: dict):
    tips = []
    if risk["overdue"]:
        tips.append(f"Review the {risk['overdue']} overdue task(s) in the next stand-up and agree new owners or dates.")
    if risk["blocked"]:
        tips.append(f"Unblock the {risk['blocked']} blocked task(s) first and escalate any outside dependency.")
    if risk["high_priority_open"]:
        tips.append("Finish open High-priority tasks before starting new Medium or Low ones.")
    if risk["time_elapsed"] - risk["completion_rate"] > 15:
        tips.append("Progress is behind schedule: move low-priority tasks back to the product backlog.")
    if risk["unassigned"]:
        tips.append(f"Assign owners to the {risk['unassigned']} unassigned open task(s).")
    return tips or ["Sprint looks on track. Keep updating task status daily so reports stay accurate."]
