export default function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="card stat">
      <div className="stat-icon" style={{ background: `${color}26`, color }}><Icon size={22} /></div>
      <div>
        <div className="muted">{label}</div>
        <div className="stat-value">{value}</div>
      </div>
    </div>
  );
}
