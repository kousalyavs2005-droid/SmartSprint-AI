import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import TaskCard from "../components/TaskCard";
import { STATUS_COLORS } from "../components/charts";
import { api } from "../services/api";

const STATUSES = ["To Do", "In Progress", "Completed", "Blocked"];
const blankTask = { title: "", description: "", assignee: "", priority: "Medium", story_points: 1, due_date: "", status: "To Do" };
const blankSprint = { name: "", goal: "", start_date: "", end_date: "", status: "Active" };

export default function SprintBoard() {
  const [loaded, setLoaded] = useState(false);
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [sprints, setSprints] = useState([]);
  const [sprintFilter, setSprintFilter] = useState("all");
  const [tasks, setTasks] = useState([]);
  const [taskForm, setTaskForm] = useState(blankTask);
  const [sprintForm, setSprintForm] = useState(blankSprint);
  const [panel, setPanel] = useState(null);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(null);
  const [mineOnly, setMineOnly] = useState(false);

  useEffect(() => {
    api.projects()
      .then((ps) => { setProjects(ps); if (ps.length) setProjectId(String(ps[0].id)); })
      .catch((e) => setError(e.message))
      .finally(() => setLoaded(true));
  }, []);

  const loadSprints = useCallback(() => {
    if (projectId) api.sprints(projectId).then(setSprints).catch((e) => setError(e.message));
  }, [projectId]);

  const loadTasks = useCallback(() => {
    if (!projectId) return;
    const params = { project_id: projectId };
    if (sprintFilter === "backlog") params.backlog = true;
    else if (sprintFilter !== "all") params.sprint_id = sprintFilter;
    api.tasks(params).then(setTasks).catch((e) => setError(e.message));
  }, [projectId, sprintFilter]);

  useEffect(() => { setSprintFilter("all"); loadSprints(); }, [loadSprints]);
  useEffect(() => { loadTasks(); }, [loadTasks]);

  const project = projects.find((p) => String(p.id) === projectId);
  const currentSprint = sprints.find((s) => String(s.id) === sprintFilter);
  const isOwner = project?.role === "owner";
  const myName = (project?.my_name || "").toLowerCase();
  const isMine = (t) => !!myName && (t.assignee || "").toLowerCase() === myName;
  const canUpdate = (t) => isOwner || isMine(t);
  const shownTasks = mineOnly ? tasks.filter(isMine) : tasks;

  async function move(id, status) {
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, status } : t)));
    try { await api.updateTask(id, { status }); } catch (e) { setError(e.message); loadTasks(); }
  }
  async function assignSprint(id, sprint_id) {
    try { await api.updateTask(id, { sprint_id }); loadTasks(); } catch (e) { setError(e.message); }
  }
  async function assignTo(id, assignee) {
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, assignee } : t)));
    try { await api.updateTask(id, { assignee }); } catch (e) { setError(e.message); loadTasks(); }
  }
  async function remove(id) {
    if (!window.confirm("Delete this task?")) return;
    try { await api.deleteTask(id); setTasks((ts) => ts.filter((t) => t.id !== id)); } catch (e) { setError(e.message); }
  }
  async function addTask(e) {
    e.preventDefault();
    setError("");
    try {
      await api.createTask({
        ...taskForm, project_id: Number(projectId),
        sprint_id: currentSprint ? currentSprint.id : null,
        assignee: taskForm.assignee || null, due_date: taskForm.due_date || null,
        story_points: Number(taskForm.story_points),
      });
      setTaskForm(blankTask);
      setPanel(null);
      loadTasks();
    } catch (err) { setError(err.message); }
  }
  async function addSprint(e) {
    e.preventDefault();
    setError("");
    try {
      const s = await api.createSprint({ ...sprintForm, project_id: Number(projectId) });
      setSprintForm(blankSprint);
      setPanel(null);
      await loadSprints();
      setSprintFilter(String(s.id));
    } catch (err) { setError(err.message); }
  }
  async function setSprintStatus(status) {
    try { await api.updateSprint(currentSprint.id, { status }); loadSprints(); } catch (e) { setError(e.message); }
  }

  if (!loaded) return <p className="muted">Loading board...</p>;
  if (!projects.length) return <div className="card empty">{error || "Create a project first, then plan its sprints here."}</div>;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Sprint Board</h1>
          <p className="muted">
            {isOwner ? "Assign tasks to your team and drag them between columns." : "You can change the status of tasks assigned to you."}
          </p>
        </div>
        {isOwner && <div style={{ display: "flex", gap: 8 }}>
          <button className="btn ghost" onClick={() => setPanel(panel === "sprint" ? null : "sprint")}><Plus size={16} /> Sprint</button>
          <button className="btn" onClick={() => setPanel(panel === "task" ? null : "task")}><Plus size={16} /> Task</button>
        </div>}
      </div>
      {error && <div className="error">{error}</div>}

      <div className="card form-row">
        <label>Project
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label>Sprint
          <select value={sprintFilter} onChange={(e) => setSprintFilter(e.target.value)}>
            <option value="all">All tasks</option>
            <option value="backlog">Product backlog (no sprint)</option>
            {sprints.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.status})</option>)}
          </select>
        </label>
        {currentSprint && isOwner && (
          <label>Sprint status
            <select value={currentSprint.status} onChange={(e) => setSprintStatus(e.target.value)}>
              {["Planned", "Active", "Completed"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        )}
        <label style={{ display: "flex", gap: 8, alignItems: "center", alignSelf: "end", paddingBottom: 10 }}>
          <input type="checkbox" style={{ width: "auto" }} checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} />
          Show only my tasks
        </label>
      </div>
      {!isOwner && <div className="alert Low">You are a team member of {project?.owner_name}'s project. Open your tasks, then update their status as you work.</div>}
      {currentSprint && <p className="muted">Goal: {currentSprint.goal || "not set"}. Runs {currentSprint.start_date} to {currentSprint.end_date}.</p>}

      {isOwner && panel === "sprint" && (
        <form className="card form" onSubmit={addSprint}>
          <h3>New sprint</h3>
          <div className="form-row">
            <label>Name<input required placeholder="Sprint 1" value={sprintForm.name} onChange={(e) => setSprintForm({ ...sprintForm, name: e.target.value })} /></label>
            <label>Start date<input type="date" required value={sprintForm.start_date} onChange={(e) => setSprintForm({ ...sprintForm, start_date: e.target.value })} /></label>
            <label>End date<input type="date" required value={sprintForm.end_date} onChange={(e) => setSprintForm({ ...sprintForm, end_date: e.target.value })} /></label>
            <label>Status
              <select value={sprintForm.status} onChange={(e) => setSprintForm({ ...sprintForm, status: e.target.value })}>
                <option>Planned</option><option>Active</option>
              </select>
            </label>
          </div>
          <label>Sprint goal<input value={sprintForm.goal} onChange={(e) => setSprintForm({ ...sprintForm, goal: e.target.value })} /></label>
          <div><button className="btn">Create sprint</button></div>
        </form>
      )}

      {isOwner && panel === "task" && (
        <form className="card form" onSubmit={addTask}>
          <h3>New task {currentSprint ? `in ${currentSprint.name}` : "in the product backlog"}</h3>
          <div className="form-row">
            <label>Title<input required value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} /></label>
            <label>Assignee
              {project?.members?.length ? (
                <select value={taskForm.assignee} onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })}>
                  <option value="">Unassigned</option>
                  {project.members.map((m) => <option key={m.id}>{m.name}</option>)}
                </select>
              ) : (
                <input placeholder="Name" value={taskForm.assignee} onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })} />
              )}
            </label>
            <label>Priority
              <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                <option>High</option><option>Medium</option><option>Low</option>
              </select>
            </label>
            <label>Story points<input type="number" min={0} max={100} value={taskForm.story_points} onChange={(e) => setTaskForm({ ...taskForm, story_points: e.target.value })} /></label>
            <label>Due date<input type="date" value={taskForm.due_date} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })} /></label>
            <label>Status
              <select value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
          </div>
          <label>Description<textarea value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} /></label>
          <div><button className="btn">Add task</button></div>
        </form>
      )}

      <div className="board">
        {STATUSES.map((status) => {
          const col = shownTasks.filter((t) => t.status === status);
          return (
            <div
              key={status}
              className={`column ${dragOver === status ? "drag-over" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(status); }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(null);
                const id = Number(e.dataTransfer.getData("text/plain"));
                const t = tasks.find((x) => x.id === id);
                if (t && t.status !== status && canUpdate(t)) move(id, status);
              }}
            >
              <div className="column-head">
                <span><span style={{ color: STATUS_COLORS[status] }}>●</span> {status}</span>
                <span className="pill">{col.length}</span>
              </div>
              {col.map((t) => <TaskCard
                  key={t.id} task={t} sprints={sprints} members={project?.members || []}
                  canManage={isOwner} canUpdate={canUpdate(t)}
                  onMove={move} onAssign={assignSprint} onAssignee={assignTo} onDelete={remove}
                />)}
              {!col.length && <div className="muted" style={{ fontSize: 12 }}>Nothing here.</div>}
            </div>
          );
        })}
      </div>
    </>
  );
}
