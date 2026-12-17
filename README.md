# SmartSprint AI

An Agile project management web app: plan projects and sprints, run a Kanban board,
generate user stories with Google Gemini, and see sprint risk analytics.

| Layer | Technology |
|---|---|
| Frontend | React (Vite), CSS, Chart.js, Lucide React |
| Backend | Python, FastAPI, SQLAlchemy |
| Database | MySQL (`smartsprint_db`) |
| AI | Google Gemini API (called only from the backend) |

## Screens
1. **Login & Registration** (JWT authentication, bcrypt password hashing)
2. **Dashboard**: stat cards, sprint progress chart, recent projects, team workload, risk alerts
3. **Projects**: create projects with deadline and team, add or remove members
4. **Sprint Board**: create sprints, Kanban columns (To Do, In Progress, Completed, Blocked), drag and drop
5. **AI Assistant**: user stories, acceptance criteria, task breakdown, priority, complexity; save them into a project
6. **Analytics**: completion rate, workload, overdue tasks, sprint risk with AI suggestions

## 1. Prerequisites
VS Code, Python 3.10+, Node.js (LTS), MySQL Community Server, Git.

## 2. Create the database
In MySQL Workbench (or the mysql shell):
```sql
CREATE DATABASE smartsprint_db;
```
The 7 tables (users, projects, team_members, user_stories, sprints, tasks, sprint_reports)
are created automatically the first time the backend starts.

## 3. Run the backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows   (macOS/Linux: source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env         # macOS/Linux: cp .env.example .env
```
Open `backend/.env` and set `DATABASE_URL` (your MySQL password), `SECRET_KEY`, and optionally
`GEMINI_API_KEY` (free key: https://aistudio.google.com/apikey). Then:
```bash
uvicorn main:app --reload
```
API docs: http://127.0.0.1:8000/docs

## 4. Run the frontend
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173, register an account and start with **Projects**.

## Suggested demo flow
1. Register and log in.
2. Projects: create "Online Shopping System" with 3 team members.
3. AI Assistant: pick the project, generate stories, **Save to project**.
4. Sprint Board: create "Sprint 1", move tasks (drag and drop), set due dates.
5. Analytics: view risk, click **Get AI suggestions**.

## Working with a team (assign tasks, track progress)
1. Owner: on **Projects**, add each team member with their **name and email**.
2. Each member registers on the login page using **that same email**, then logs in.
3. Owner: on **Sprint Board**, assign tasks with the Assignee dropdown on each card.
4. Members see the project, their tasks on the Dashboard ("My assigned tasks") and can change the status of **their own tasks only**.
5. Owner: **Analytics** shows team member progress, completion rate, overdue tasks and sprint risk.

Rules: only the owner can create projects, sprints and tasks, assign people and delete things. Members can view the project and update the status of tasks assigned to them. Existing databases get the new `email` column automatically when the backend restarts.

## Notes
- Without a Gemini key the AI Assistant returns clearly labelled template stories, so the app still works.
- If Gemini returns a model-not-found error in the backend console, change `GEMINI_MODEL` in `.env`.
- Sprint risk is calculated from completion rate vs elapsed time, overdue tasks, blocked tasks and open high-priority tasks. Gemini then writes suggestions on top of that.
- Never put your Gemini key in React code. It lives only in `backend/.env`.

## Project structure
```
SmartSprint-AI/
  backend/   main.py database.py models.py schemas.py routes/ services/ .env.example requirements.txt
  frontend/  index.html vite.config.js package.json src/{components,pages,services}
  docs/      AGILE_DOCUMENTS.md   (backlogs, sprint plan, daily log, review, test report templates)
```
