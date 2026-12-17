import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Calendar, Mail, Plus, Trash2, Users, X } from "lucide-react";
import { api } from "../services/api";

const blankMember = { name: "", email: "", role: "Developer" };
const emptyForm = () => ({ name: "", description: "", deadline: "", members: [{ ...blankMember }] });

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [addFor, setAddFor] = useState(null);
  const [memberForm, setMemberForm] = useState(blankMember);
  const [params] = useSearchParams();
  const q = (params.get("q") || "").toLowerCase();

  const load = () => api.projects().then(setProjects).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const setMember = (i, key, val) =>
    setForm((f) => ({ ...f, members: f.members.map((m, j) => (j === i ? { ...m, [key]: val } : m)) }));

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.createProject({
        ...form, deadline: form.deadline || null,
        members: form.members.filter((m) => m.name.trim()).map((m) => ({ ...m, email: m.email.trim() || null })),
      });
      setForm(emptyForm());
      setShow(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function run(action) {
    setError("");
    try { await action(); load(); } catch (e) { setError(e.message); }
  }
  const remove = (p) => window.confirm(`Delete "${p.name}" with all its sprints and tasks?`) && run(() => api.deleteProject(p.id));
  const setEmail = (p, m) => {
    const email = window.prompt(`Email address for ${m.name} (they must register with this email)`, m.email || "");
    if (email !== null) run(() => api.updateMember(p.id, m.id, { email: email.trim() }));
  };
  async function submitMember(e, p) {
    e.preventDefault();
    await run(() => api.addMember(p.id, { name: memberForm.name.trim(), role: memberForm.role || "Developer", email: memberForm.email.trim() || null }));
    setMemberForm(blankMember);
    setAddFor(null);
  }

  const shown = projects.filter((p) => !q || p.name.toLowerCase().includes(q) || (p.description || "").toLowerCase().includes(q));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Projects</h1>
          <p className="muted">Add team members by email. They log in with that email and see only their projects.</p>
        </div>
        <button className="btn" onClick={() => setShow(!show)}><Plus size={16} /> New project</button>
      </div>
      {error && <div className="error">{error}</div>}

      {show && (
        <form className="card form" onSubmit={submit}>
          <h3>New project</h3>
          <div className="form-row">
            <label>Project name<input required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label>Deadline<input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></label>
          </div>
          <label>Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <div className="form">
            <strong>Team members</strong>
            {form.members.map((m, i) => (
              <div key={i} className="form-row">
                <label>Name<input value={m.name} onChange={(e) => setMember(i, "name", e.target.value)} /></label>
                <label>Email (so they can log in)<input type="email" value={m.email} onChange={(e) => setMember(i, "email", e.target.value)} /></label>
                <label>Role<input value={m.role} onChange={(e) => setMember(i, "role", e.target.value)} /></label>
              </div>
            ))}
            <div><button type="button" className="btn ghost sm" onClick={() => setForm({ ...form, members: [...form.members, { ...blankMember }] })}><Plus size={12} /> Add another member</button></div>
          </div>
          <div><button className="btn" disabled={saving}>{saving ? "Saving..." : "Save project"}</button></div>
        </form>
      )}

      {q && <p className="muted">Showing results for "{q}"</p>}
      <div className="grid grid-2">
        {shown.map((p) => {
          const owner = p.role === "owner";
          return (
            <div key={p.id} className="card" style={{ display: "grid", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <div>
                  <h3 style={{ marginBottom: 2 }}>{p.name}</h3>
                  <span className="muted" style={{ fontSize: 12, display: "inline-flex", gap: 4, alignItems: "center" }}><Calendar size={12} /> {p.deadline || "No deadline"}</span>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                  <span className="pill">{owner ? "Owner" : `Team member (owner: ${p.owner_name})`}</span>
                  {owner && <button className="btn danger sm" onClick={() => remove(p)} title="Delete project"><Trash2 size={14} /></button>}
                </div>
              </div>
              <p className="muted">{p.description || "No description"}</p>
              <div>
                <div className="progress"><span style={{ width: `${p.progress}%` }} /></div>
                <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{p.completed_tasks} of {p.total_tasks} tasks completed ({p.progress}%)</div>
              </div>
              <div className="task-meta">
                <Users size={14} />
                {p.members.map((m) => (
                  <span key={m.id} className="pill" title={m.email || "No email yet, so this person cannot log in"}>
                    {m.name}, {m.role}
                    {owner && !m.email && <Mail size={11} style={{ cursor: "pointer", color: "var(--amber)" }} onClick={() => setEmail(p, m)} />}
                    {owner && <X size={11} style={{ cursor: "pointer" }} onClick={() => run(() => api.deleteMember(p.id, m.id))} />}
                  </span>
                ))}
                {owner && <button className="btn ghost sm" onClick={() => setAddFor(addFor === p.id ? null : p.id)}><Plus size={12} /> Member</button>}
              </div>
              {owner && p.members.some((m) => !m.email) && (
                <div className="muted" style={{ fontSize: 12 }}>Click the yellow envelope on a member to add their email so they can log in.</div>
              )}
              {owner && addFor === p.id && (
                <form className="form" onSubmit={(e) => submitMember(e, p)}>
                  <div className="form-row">
                    <label>Name<input required value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} /></label>
                    <label>Email<input type="email" value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} /></label>
                    <label>Role<input value={memberForm.role} onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })} /></label>
                  </div>
                  <div><button className="btn sm">Add member</button></div>
                </form>
              )}
            </div>
          );
        })}
      </div>
      {!shown.length && <div className="card empty">{q ? "No projects match your search." : "No projects yet. Click New project to create one."}</div>}
    </>
  );
}
