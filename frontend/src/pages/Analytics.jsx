import { useEffect, useState } from "react";
import { Bar, Doughnut } from "react-chartjs-2";
import { AlertOctagon, CheckCircle2, Loader2, Sparkles, TrendingUp } from "lucide-react";
import StatCard from "../components/StatCard";
import { barOptions, doughnutOptions, statusChart, workloadChart } from "../components/charts";
import { api } from "../services/api";

export default function Analytics() {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [data, setData] = useState(null);
  const [ai, setAi] = useState({});
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { api.projects().then(setProjects).catch(() => {}); }, []);
  useEffect(() => {
    setData(null);
    api.overview(projectId).then(setData).catch((e) => setError(e.message));
  }, [projectId]);

  async function analyse(id) {
    setBusy(id); setError("");
    try { const r = await api.sprintAnalysis(id); setAi((a) => ({ ...a, [id]: r })); }
    catch (e) { setError(e.message); }
    finally { setBusy(null); }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Analytics</h1>
          <p className="muted">Sprint completion, workload, overdue tasks and risk.</p>
        </div>
        <label style={{ minWidth: 220 }}>Project
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">All projects</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
      </div>
      {error && <div className="error">{error}</div>}
      {!data ? <p className="muted">Loading analytics...</p> : (
        <>
          <div className="grid grid-4">
            <StatCard icon={TrendingUp} label="Sprint completion" value={`${data.completion_rate}%`} color="#7c83fd" />
            <StatCard icon={CheckCircle2} label="Completed / pending" value={`${data.totals.completed} / ${data.totals.pending}`} color="#34d399" />
            <StatCard icon={AlertOctagon} label="Blocked tasks" value={data.totals.blocked} color="#f87171" />
            <StatCard icon={AlertOctagon} label="Overdue tasks" value={data.totals.overdue} color="#fbbf24" />
          </div>

          <div className="grid grid-2">
            <div className="card">
              <h3>Completed versus pending</h3>
              <div className="chart-box">
                {data.totals.tasks ? <Doughnut data={statusChart(data.status_breakdown)} options={doughnutOptions} /> : <div className="empty">No tasks yet.</div>}
              </div>
            </div>
            <div className="card">
              <h3>Team workload</h3>
              <div className="chart-box">
                {data.workload.length ? <Bar data={workloadChart(data.workload)} options={barOptions} /> : <div className="empty">No team members or assignments yet.</div>}
              </div>
            </div>
          </div>

          <div className="card">
            <h3>Team member progress</h3>
            {data.workload.length ? data.workload.map((w) => {
              const total = w.open + w.completed;
              const pct = total ? Math.round((w.completed * 100) / total) : 0;
              return (
                <div key={w.name} className="list-item">
                  <div style={{ width: 160 }}><strong>{w.name}</strong></div>
                  <div style={{ flex: 1 }}>
                    <div className="progress"><span style={{ width: `${pct}%` }} /></div>
                  </div>
                  <div className="muted" style={{ width: 150, textAlign: "right", fontSize: 12 }}>{w.completed} of {total} done ({pct}%)</div>
                </div>
              );
            }) : <div className="empty">Assign tasks to team members to see their progress.</div>}
          </div>

          <div className="card">
            <h3>Sprint risk analysis</h3>
            {data.sprint_risks.length ? (
              <div className="form">
                {data.sprint_risks.map((r) => (
                  <div key={r.sprint_id} className={`alert ${r.risk_level}`} style={{ flexDirection: "column" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", width: "100%", gap: 8, flexWrap: "wrap" }}>
                      <strong>{r.sprint_name} in {r.project_name}: {r.risk_level} risk</strong>
                      <button className="btn ghost sm" disabled={busy === r.sprint_id} onClick={() => analyse(r.sprint_id)}>
                        {busy === r.sprint_id ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />} Get AI suggestions
                      </button>
                    </div>
                    <div className="muted">
                      {r.completion_rate}% done, {r.time_elapsed}% of time used, {r.days_left} days left, {r.remaining_points} story points remaining
                    </div>
                    <ul style={{ paddingLeft: 18 }}>{r.reasons.map((x, i) => <li key={i}>{x}</li>)}</ul>
                    {ai[r.sprint_id] && (
                      <div style={{ width: "100%" }}>
                        <strong>Suggestions{ai[r.sprint_id].source === "gemini" ? " from Gemini" : " (rule-based, add a Gemini key for AI advice)"}</strong>
                        <ul style={{ paddingLeft: 18 }}>{ai[r.sprint_id].suggestions.map((x, i) => <li key={i}>{x}</li>)}</ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : <div className="empty">No active or planned sprints. Create a sprint on the Sprint Board.</div>}
          </div>

          <div className="card">
            <h3>Overdue tasks</h3>
            {data.overdue_tasks.length ? data.overdue_tasks.map((t) => (
              <div key={t.id} className="list-item">
                <div><strong>{t.title}</strong><div className="muted" style={{ fontSize: 12 }}>{t.project}, {t.assignee || "Unassigned"}</div></div>
                <div style={{ textAlign: "right" }}><span className={`pill ${t.priority}`}>{t.priority}</span><div className="muted" style={{ fontSize: 12 }}>Due {t.due_date}</div></div>
              </div>
            )) : <div className="empty">No overdue tasks.</div>}
          </div>
        </>
      )}
    </>
  );
}
