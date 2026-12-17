import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Search } from "lucide-react";
import { api, getUser } from "../services/api";

export default function Navbar() {
  const navigate = useNavigate();
  const user = getUser();
  const [q, setQ] = useState("");
  const [alerts, setAlerts] = useState(0);

  useEffect(() => {
    api.overview()
      .then((d) => setAlerts(d.totals.overdue + d.sprint_risks.filter((r) => r.risk_level === "High").length))
      .catch(() => {});
  }, []);

  return (
    <header className="navbar">
      <form className="search" onSubmit={(e) => { e.preventDefault(); navigate(`/projects?q=${encodeURIComponent(q)}`); }}>
        <Search size={16} />
        <input placeholder="Search projects" value={q} onChange={(e) => setQ(e.target.value)} />
      </form>
      <div className="user-chip">
        <button className="icon-btn" title="Overdue tasks and high-risk sprints" onClick={() => navigate("/analytics")}>
          <Bell size={18} />
          {alerts > 0 && <span className="badge-dot">{alerts}</span>}
        </button>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontWeight: 600 }}>{user?.name}</div>
          <div className="muted" style={{ fontSize: 12 }}>{user?.email}</div>
        </div>
        <div className="avatar">{user?.name?.[0]?.toUpperCase()}</div>
      </div>
    </header>
  );
}
