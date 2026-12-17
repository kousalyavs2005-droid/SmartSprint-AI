export const STATUS_COLORS = {
  "To Do": "#7c8aa5",
  "In Progress": "#38bdf8",
  Completed: "#34d399",
  Blocked: "#f87171",
};
const grid = { color: "rgba(148,163,184,.12)" };
const ticks = { color: "#8d99b3" };

export const doughnutOptions = {
  responsive: true, maintainAspectRatio: false, cutout: "66%",
  plugins: { legend: { position: "bottom", labels: { color: "#cbd5e1", usePointStyle: true } } },
};
export const barOptions = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { labels: { color: "#cbd5e1", usePointStyle: true } } },
  scales: {
    x: { stacked: true, grid, ticks },
    y: { stacked: true, beginAtZero: true, grid, ticks: { ...ticks, precision: 0 } },
  },
};
export const statusChart = (b) => ({
  labels: Object.keys(b),
  datasets: [{ data: Object.values(b), backgroundColor: Object.keys(b).map((k) => STATUS_COLORS[k]), borderWidth: 0 }],
});
export const workloadChart = (w) => ({
  labels: w.map((x) => x.name),
  datasets: [
    { label: "Open", data: w.map((x) => x.open), backgroundColor: "#7c83fd", borderRadius: 6 },
    { label: "Completed", data: w.map((x) => x.completed), backgroundColor: "#34d399", borderRadius: 6 },
  ],
});
