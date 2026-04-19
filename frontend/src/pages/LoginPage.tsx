import { FormEvent, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useToast } from "@vector-ui";
import { useAuth } from "@/auth";

const styles = `
  .auth-page { min-height: 100vh; display:grid; place-items:center; background:#f2efe9; padding:24px; }
  .auth-card { width:min(460px,100%); background:#fff; border:1px solid rgba(26,26,24,0.1); border-radius:16px; padding:28px; }
  .auth-tabs { display:flex; gap:8px; margin-bottom:20px; }
  .auth-tab { flex:1; padding:10px 14px; border-radius:8px; border:1px solid rgba(26,26,24,0.12); background:#f8f7f4; font-weight:700; cursor:pointer; }
  .auth-tab.active { background:#1a35f0; color:#fff; border-color:#1a35f0; }
  .auth-title { font-size:28px; font-weight:900; letter-spacing:-0.03em; margin-bottom:8px; }
  .auth-copy { color:rgba(26,26,24,0.58); margin-bottom:20px; line-height:1.6; }
  .auth-form { display:grid; gap:12px; }
  .auth-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
  .auth-input { width:100%; border:1px solid rgba(26,26,24,0.14); border-radius:10px; padding:12px 14px; font-size:14px; }
  .auth-submit { border:none; background:#1a35f0; color:#fff; border-radius:10px; padding:12px 16px; font-weight:800; cursor:pointer; }
`;

export function LoginPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAuthenticated, login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register({ email, password, first_name: firstName, last_name: lastName });
      }
      navigate("/dashboard");
    } catch {
      toast({
        title: mode === "login" ? "Login failed" : "Registration failed",
        description: "Check your details and try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <style>{styles}</style>
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-tabs">
            <button className={`auth-tab${mode === "login" ? " active" : ""}`} onClick={() => setMode("login")}>Sign In</button>
            <button className={`auth-tab${mode === "register" ? " active" : ""}`} onClick={() => setMode("register")}>Create Account</button>
          </div>
          <div className="auth-title">{mode === "login" ? "Welcome back" : "Create your workspace account"}</div>
          <div className="auth-copy">ProposalMatrix now includes built-in login and persisted subscription status for each account.</div>
          <form className="auth-form" onSubmit={(event) => void handleSubmit(event)}>
            {mode === "register" && (
              <div className="auth-grid">
                <input className="auth-input" placeholder="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                <input className="auth-input" placeholder="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
              </div>
            )}
            <input className="auth-input" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input className="auth-input" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button className="auth-submit" type="submit" disabled={submitting}>
              {submitting ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
