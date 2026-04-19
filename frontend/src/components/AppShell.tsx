import { FileText, LayoutDashboard, ShieldAlert, ListChecks } from "lucide-react";
import { Link, NavLink, Outlet, useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/auth";

const shellStyles = `
  .shell {
    display: grid;
    grid-template-columns: 260px 1fr;
    min-height: 100vh;
    background: #f2efe9;
  }

  .shell-sidebar {
    border-right: 1px solid rgba(26,26,24,0.12);
    padding: 28px 18px;
    background: linear-gradient(180deg, #fff 0%, #f8f7f4 100%);
    position: sticky;
    top: 0;
    height: 100vh;
  }

  .shell-brand {
    text-decoration: none;
    color: #1a1a18;
    display: block;
    margin-bottom: 28px;
  }

  .shell-brand-name {
    font-size: 22px;
    font-weight: 900;
    letter-spacing: -0.03em;
  }

  .shell-brand-sub {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: rgba(26,26,24,0.45);
    margin-top: 4px;
  }

  .shell-nav {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .shell-link {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 11px 12px;
    border-radius: 6px;
    text-decoration: none;
    color: rgba(26,26,24,0.65);
    font-weight: 700;
    font-size: 13px;
  }

  .shell-link.active {
    background: #1a35f0;
    color: #fff;
  }

  .shell-main {
    min-width: 0;
  }

  .shell-user {
    margin-top: 18px;
    padding-top: 18px;
    border-top: 1px solid rgba(26,26,24,0.08);
    display: grid;
    gap: 8px;
  }

  .shell-user-name {
    font-size: 13px;
    font-weight: 800;
  }

  .shell-user-meta {
    font-size: 11px;
    color: rgba(26,26,24,0.48);
  }

  .shell-user-btn {
    border: 1px solid rgba(26,26,24,0.12);
    background: #fff;
    border-radius: 8px;
    padding: 10px 12px;
    font-weight: 700;
    cursor: pointer;
    text-align: left;
  }

  @media (max-width: 900px) {
    .shell {
      grid-template-columns: 1fr;
    }

    .shell-sidebar {
      position: static;
      height: auto;
      padding-bottom: 16px;
    }
  }
`;

export function AppShell() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const links = id
    ? [
        { to: `/rfp/${id}/dashboard`, label: "Risk Dashboard", icon: ShieldAlert },
        { to: `/rfp/${id}/matrix`, label: "Compliance Matrix", icon: LayoutDashboard },
        { to: `/rfp/${id}/outline`, label: "Outline & Checklist", icon: ListChecks }
      ]
    : [{ to: "/dashboard", label: "Dashboard", icon: FileText }];

  return (
    <>
      <style>{shellStyles}</style>
      <div className="shell">
        <aside className="shell-sidebar">
          <Link className="shell-brand" to={id ? `/rfp/${id}/dashboard` : "/dashboard"}>
            <div className="shell-brand-name">ProposalMatrix</div>
            <div className="shell-brand-sub">RFP Compliance Workspace</div>
          </Link>
          <nav className="shell-nav">
            <Link className="shell-link" to="/dashboard">
              <FileText size={16} />
              RFP Library
            </Link>
            <NavLink className={({ isActive }) => `shell-link${isActive ? " active" : ""}`} to="/pricing">
              <FileText size={16} />
              Pricing
            </NavLink>
            <NavLink className={({ isActive }) => `shell-link${isActive ? " active" : ""}`} to="/account">
              <FileText size={16} />
              Account
            </NavLink>
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink key={link.to} className={({ isActive }) => `shell-link${isActive ? " active" : ""}`} to={link.to}>
                  <Icon size={16} />
                  {link.label}
                </NavLink>
              );
            })}
          </nav>
          <div className="shell-user">
            <div className="shell-user-name">{user?.full_name || user?.email}</div>
            <div className="shell-user-meta">
              {user?.billing_profile?.plan_name ?? "Starter"} · {user?.billing_profile?.subscription_status ?? "inactive"}
            </div>
            <button
              className="shell-user-btn"
              onClick={() => {
                void logout().then(() => navigate("/"));
              }}
            >
              Sign Out
            </button>
          </div>
        </aside>
        <main className="shell-main">
          <Outlet />
        </main>
      </div>
    </>
  );
}
