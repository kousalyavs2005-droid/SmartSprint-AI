import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Zap } from "lucide-react";
import { api, saveAuth } from "../services/api";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    setLoading(true);
    try {
      const { name, email, password } = form;
      saveAuth(await api.register({ name, email, password }));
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
          <h2>Create your account</h2>
          <p className="muted">Start managing sprints in a minute.</p>
        </div>
        {error && <div className="error">{error}</div>}
        <label>Full name<input required minLength={2} value={form.name} onChange={set("name")} /></label>
        <label>Email<input type="email" required value={form.email} onChange={set("email")} /></label>
        <label>Password (6+ characters)<input type="password" required minLength={6} maxLength={72} value={form.password} onChange={set("password")} /></label>
        <label>Confirm password<input type="password" required value={form.confirm} onChange={set("confirm")} /></label>
        <button className="btn" disabled={loading}>{loading ? "Creating account..." : "Create account"}</button>
        <p className="muted">Already registered? <Link to="/login" style={{ color: "#c9ccff", fontWeight: 600 }}>Log in</Link></p>
      </form>
    </div>
  );
}
