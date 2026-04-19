import { useAuth } from "@/auth";

const styles = `
  .account { min-height:100vh; background:#f2efe9; padding:40px 48px; }
  .account-title { font-size:34px; font-weight:900; letter-spacing:-0.04em; margin-bottom:20px; }
  .account-grid { display:grid; gap:16px; max-width:760px; }
  .account-card { background:#fff; border:1px solid rgba(26,26,24,0.1); border-radius:14px; padding:22px; }
  .account-label { font-size:11px; text-transform:uppercase; letter-spacing:0.1em; color:rgba(26,26,24,0.45); margin-bottom:10px; }
  .account-value { font-size:16px; font-weight:700; }
  .account-muted { color:rgba(26,26,24,0.58); margin-top:6px; }
`;

export function AccountPage() {
  const { user } = useAuth();
  const billing = user?.billing_profile;

  return (
    <>
      <style>{styles}</style>
      <div className="account">
        <div className="account-title">Account</div>
        <div className="account-grid">
          <div className="account-card">
            <div className="account-label">User</div>
            <div className="account-value">{user?.full_name || user?.email}</div>
            <div className="account-muted">{user?.email}</div>
          </div>
          <div className="account-card">
            <div className="account-label">Subscription</div>
            <div className="account-value">{billing?.plan_name ?? "Starter"} · {billing?.subscription_status ?? "inactive"}</div>
            <div className="account-muted">
              {billing?.current_period_end ? `Current period ends ${billing.current_period_end}` : "No active billing period yet."}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
