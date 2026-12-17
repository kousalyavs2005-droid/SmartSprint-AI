import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Zap } from "lucide-react";
import { api, saveAuth } from "../services/api";

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      saveAuth(await api.login(form));
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card form" onSubmit={submit}>
        <div className="brand" style={{ padding: 0 }}>
          <div className="brand-icon"><Zap size={18} /></div><span>SmartSprint AI</span>
        </div>
        <div>
          <h2>Welcome back</h2>
          <p className="muted">Log in to plan and track your sprints.</p>
        </div>
        {error && <div className="error">{error}</div>}
        <label>Email
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label>Password
          <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <button className="btn" disabled={loading}>{loading ? "Logging in..." : "Log in"}</button>
        <p className="muted">New here? <Link to="/register" style={{ color: "#c9ccff", fontWeight: 600 }}>Create an account</Link></p>
      </form>
    </div>
  );
}
