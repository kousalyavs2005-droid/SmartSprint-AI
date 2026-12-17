import { Calendar, Trash2, User } from "lucide-react";

const STATUSES = ["To Do", "In Progress", "Completed", "Blocked"];
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time

// canManage: project owner (assign, move sprint, delete). canUpdate: may change the status.
export default function TaskCard({
  task, sprints = [], members = [], canManage = false, canUpdate = false,
  onMove, onAssign, onAssignee, onDelete,
}) {
  const overdue = task.due_date && task.status !== "Completed" && task.due_date < today();
  const names = members.map((m) => m.name);
  if (task.assignee && !names.includes(task.assignee)) names.push(task.assignee);
  const small = { padding: "5px 8px", fontSize: 12 };

  return (
    <div className="task" draggable={canUpdate} onDragStart={(e) => e.dataTransfer.setData("text/plain", String(task.id))}
         style={canUpdate ? undefined : { cursor: "default", opacity: 0.85 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <strong>{task.title}</strong>
        <span className={`pill ${task.priority}`}>{task.priority}</span>
      </div>
      {task.description && <div className="muted" style={{ fontSize: 12 }}>{task.description}</div>}
      <div className="task-meta">
        {!(canManage && names.length) && <span><User size={12} /> {task.assignee || "Unassigned"}</span>}
        {task.due_date && (
          <span style={{ color: overdue ? "var(--red)" : undefined }}><Calendar size={12} /> {task.due_date}</span>
        )}
        <span>{task.story_points} pts</span>
      </div>

      {canManage && names.length > 0 && (
        <select value={task.assignee || ""} onChange={(e) => onAssignee(task.id, e.target.value || null)}
                style={small} title="Assign this task to a team member">
          <option value="">Unassigned</option>
          {names.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      )}
      {canManage && sprints.length > 0 && (
        <select value={task.sprint_id ?? ""} onChange={(e) => onAssign(task.id, e.target.value ? Number(e.target.value) : null)}
                style={small} title="Move this task to a sprint">
          <option value="">Product backlog</option>
          {sprints.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <select value={task.status} disabled={!canUpdate} onChange={(e) => onMove(task.id, e.target.value)} style={small}
                title={canUpdate ? "Change status" : "Only the assignee or the owner can change this"}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        {canManage && (
          <button className="btn danger sm" onClick={() => onDelete(task.id)} title="Delete task"><Trash2 size={14} /></button>
        )}
      </div>
    </div>
  );
}
