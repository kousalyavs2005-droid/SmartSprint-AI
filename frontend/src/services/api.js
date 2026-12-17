// All frontend <-> backend communication lives here.
const BASE = import.meta.env.VITE_API_URL || "";

export const getToken = () => localStorage.getItem("ss_token");
export const getUser = () => {
  try { return JSON.parse(localStorage.getItem("ss_user")); } catch { return null; }
};
export function saveAuth({ access_token, user }) {
  localStorage.setItem("ss_token", access_token);
  localStorage.setItem("ss_user", JSON.stringify(user));
}
export function logout() {
  localStorage.removeItem("ss_token");
  localStorage.removeItem("ss_user");
}

async function request(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running on port 8000?");
  }
  if (res.status === 401 && token) {
    logout();
    window.location.href = "/login";
    throw new Error("Session expired. Please log in again.");
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    let msg = data?.detail;
    if (Array.isArray(msg)) msg = msg.map((d) => `${d.loc?.slice(-1)[0]}: ${d.msg}`).join(", ");
    throw new Error(msg || `Request failed (${res.status})`);
  }
  return data;
}

const qs = (params) =>
  new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")).toString();

export const api = {
  register: (d) => request("/api/auth/register", { method: "POST", body: d }),
  login: (d) => request("/api/auth/login", { method: "POST", body: d }),

  projects: () => request("/api/projects"),
  createProject: (d) => request("/api/projects", { method: "POST", body: d }),
  deleteProject: (id) => request(`/api/projects/${id}`, { method: "DELETE" }),
  addMember: (id, d) => request(`/api/projects/${id}/members`, { method: "POST", body: d }),
  updateMember: (id, mid, d) => request(`/api/projects/${id}/members/${mid}`, { method: "PUT", body: d }),
  deleteMember: (id, mid) => request(`/api/projects/${id}/members/${mid}`, { method: "DELETE" }),

  sprints: (projectId) => request(`/api/sprints?project_id=${projectId}`),
  createSprint: (d) => request("/api/sprints", { method: "POST", body: d }),
  updateSprint: (id, d) => request(`/api/sprints/${id}`, { method: "PUT", body: d }),

  tasks: (params) => request(`/api/tasks?${qs(params)}`),
  createTask: (d) => request("/api/tasks", { method: "POST", body: d }),
  updateTask: (id, d) => request(`/api/tasks/${id}`, { method: "PUT", body: d }),
  deleteTask: (id) => request(`/api/tasks/${id}`, { method: "DELETE" }),

  overview: (projectId) => request(`/api/analytics/overview?${qs({ project_id: projectId })}`),

  generateStories: (d) => request("/api/ai/user-stories", { method: "POST", body: d }),
  saveStories: (d) => request("/api/ai/save-stories", { method: "POST", body: d }),
  sprintAnalysis: (sprint_id) => request("/api/ai/sprint-analysis", { method: "POST", body: { sprint_id } }),
};
