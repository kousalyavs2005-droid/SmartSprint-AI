import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, Doughnut } from "react-chartjs-2";
import { AlertTriangle, CheckCircle2, Clock, FolderKanban, ListChecks } from "lucide-react";
import StatCard from "../components/StatCard";
import { barOptions, doughnutOptions, statusChart, workloadChart } from "../components/charts";
import { api } from "../services/api";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = () => api.overview().then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  async function changeStatus(id, status) {
    try { await api.updateTask(id, { status }); load(); } catch (e) { setError(e.message); }
  }

  if (error) return <div className="error">{error}</div>;
  if (!data) return <p className="muted">Loading dashboard...</p>;

  const { totals, status_breakdown, workload, recent_projects, sprint_risks, my_tasks } = data;
  const risky = sprint_risks.filter((r) => r.risk_level !== "Low").slice(0, 2);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Projects, tasks and sprint progress at a glance.</p>
        </div>
        <Link to="/projects" className="btn">New project</Link>
      </div>

      {risky.map((r) => (
        <div key={r.sprint_id} className={`alert ${r.risk_level}`}>
          <AlertTriangle size={20} />
          <div>
            <strong>{r.sprint_name} in {r.project_name} is at {r.risk_level.toLowerCase()} risk</strong>
            <div className="muted">{r.reasons[0]}</div>
          </div>
          <Link to="/analytics" className="btn ghost sm" style={{ marginLeft: "auto" }}>See details</Link>
        </div>
      ))}

      <div className="grid grid-4">
        <StatCard icon={FolderKanban} label="Total Projects" value={totals.projects} color="#7c83fd" />
        <StatCard icon={ListChecks} label="Total Tasks" value={totals.tasks} color="#38bdf8" />
        <StatCard icon={CheckCircle2} label="Completed Tasks" value={totals.completed} color="#34d399" />
        <StatCard icon={Clock} label="Pending Tasks" value={totals.pending} color="#fbbf24" />
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h3>Sprint progress: {data.completion_rate}% of tasks completed</h3>
          <div className="chart-box">
            {totals.tasks ? <Doughnut data={statusChart(status_breakdown)} options={doughnutOptions} /> : <div className="empty">No tasks yet. Add some on the Sprint Board.</div>}
          </div>
        </div>
        <div className="card">
          <h3>Team workload</h3>
          <div className="chart-box">
            {workload.length ? <Bar data={workloadChart(workload)} options={barOptions} /> : <div className="empty">Add team members to a project and assign tasks.</div>}
          </div>
        </div>
      </div>

      <div className="card">
        <h3>My assigned tasks</h3>
        {my_tasks.length ? my_tasks.map((t) => (
          <div key={t.id} className="list-item">
            <div style={{ flex: 1 }}>
              <strong>{t.title}</strong>
              <div className="muted" style={{ fontSize: 12 }}>{t.project}{t.due_date ? `, due ${t.due_date}` : ""}</div>
            </div>
            <span className={`pill ${t.priority}`}>{t.priority}</span>
            <select value={t.status} onChange={(e) => changeStatus(t.id, e.target.value)} style={{ width: 140, padding: "5px 8px", fontSize: 12 }}>
              {["To Do", "In Progress", "Completed", "Blocked"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        )) : <div className="empty">No tasks are assigned to you yet.</div>}
      </div>

      <div className="card">
        <h3>Recent projects</h3>
        {recent_projects.length ? recent_projects.map((p) => (
          <div key={p.id} className="list-item">
            <div style={{ flex: 1 }}>
              <strong>{p.name}</strong> {p.role === "member" && <span className="pill">Team member</span>}
              <div className="muted" style={{ fontSize: 12 }}>Deadline {p.deadline || "not set"}, {p.total_tasks} tasks</div>
            </div>
            <div style={{ width: 180 }}>
              <div className="progress"><span style={{ width: `${p.progress}%` }} /></div>
              <div className="muted" style={{ fontSize: 12, textAlign: "right" }}>{p.progress}%</div>
            </div>
          </div>
        )) : <div className="empty">No projects yet. <Link to="/projects" style={{ color: "#c9ccff", fontWeight: 600 }}>Create your first project</Link></div>}
      </div>
    </>
  );
}
