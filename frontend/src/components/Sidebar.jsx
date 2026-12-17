import { NavLink, useNavigate } from "react-router-dom";
import { BarChart3, Bot, FolderKanban, LayoutDashboard, ListTodo, LogOut, Settings, Zap } from "lucide-react";
import { logout } from "../services/api";

const links = [
  ["/", "Dashboard", LayoutDashboard],
  ["/projects", "Projects", FolderKanban],
  ["/sprint-board", "Sprint Board", ListTodo],
  ["/ai-assistant", "AI Assistant", Bot],
  ["/analytics", "Analytics", BarChart3],
  ["/settings", "Settings", Settings],
];

export default function Sidebar() {
  const navigate = useNavigate();
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon"><Zap size={18} /></div>
        <span>SmartSprint AI</span>
      </div>
      <nav className="nav">
        {links.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end={to === "/"}>
            <Icon size={18} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="nav" style={{ flex: 0 }}>
        <button onClick={() => { logout(); navigate("/login"); }}>
          <LogOut size={18} /><span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
