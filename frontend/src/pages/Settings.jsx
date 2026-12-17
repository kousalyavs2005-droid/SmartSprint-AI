import { getUser } from "../services/api";

export default function Settings() {
  const user = getUser();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="muted">Your account details.</p>
        </div>
      </div>
      <div className="card form" style={{ maxWidth: 480 }}>
        <label>Name<input value={user?.name || ""} readOnly /></label>
        <label>Email<input value={user?.email || ""} readOnly /></label>
        <p className="muted">AI features use the Gemini key in <code>backend/.env</code>. The key stays on the server and is never sent to the browser.</p>
      </div>
    </>
  );
}
