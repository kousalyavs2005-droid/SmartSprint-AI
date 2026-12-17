# SmartSprint AI: Agile Documents

## 1. Product backlog
| ID | User story | Priority | Points | Sprint |
|---|---|---|---|---|
| US1 | As a user, I want to register and log in, so that my data is private | High | 5 | 1 |
| US2 | As a project leader, I want to create projects with deadlines and team members | High | 5 | 1 |
| US3 | As a user, I want a dashboard of projects, tasks and progress | High | 5 | 1 |
| US4 | As a team member, I want a Kanban sprint board to update task status | High | 8 | 2 |
| US5 | As a project leader, I want to create sprints and assign tasks | High | 5 | 2 |
| US6 | As a project leader, I want AI-generated user stories and tasks | Medium | 8 | 3 |
| US7 | As a project leader, I want sprint risk alerts and suggestions | Medium | 8 | 3 |
| US8 | As a project leader, I want analytics on completion, workload and overdue tasks | Medium | 5 | 4 |

## 2. Sprint plan (4 weeks)
| Sprint | Goal | Stories |
|---|---|---|
| 1 (Week 1) | React setup, login, dashboard, project management | US1, US2, US3 |
| 2 (Week 2) | MySQL, FastAPI, team management, sprint board | US4, US5 |
| 3 (Week 3) | Gemini integration and sprint analysis | US6, US7 |
| 4 (Week 4) | Analytics, testing, debugging, documentation | US8 |

## 3. Sprint backlog template
| Task | Story | Owner | Estimate (h) | Status |
|---|---|---|---|---|
| | | | | To Do / In Progress / Done |

## 4. Daily progress record
| Date | Done yesterday | Plan today | Blockers |
|---|---|---|---|

## 5. Sprint review
- Sprint goal:
- Completed stories:
- Not completed (and why):
- Demo feedback:
- Changes to the backlog:

## 6. Sprint retrospective
- What went well:
- What to improve:
- Action for next sprint:

## 7. Test report
| ID | Feature | Test | Expected | Actual | Result |
|---|---|---|---|---|---|
| T1 | Register | Valid details | Account created, dashboard opens | | |
| T2 | Register | Duplicate email | Error message shown | | |
| T3 | Login | Wrong password | "Incorrect email or password" | | |
| T4 | Projects | Create with members | Project card shows members | | |
| T5 | Sprint board | Drag task to Completed | Status saved, progress updates | | |
| T6 | Sprint | End date before start | Request rejected | | |
| T7 | AI Assistant | Generate stories | Stories with criteria and tasks | | |
| T8 | AI Assistant | Save to project | Stories and tasks appear on board | | |
| T9 | Analytics | Overdue task | Listed under overdue and risk raised | | |
| T10 | Security | Open /api/projects without login | 401 | | |
