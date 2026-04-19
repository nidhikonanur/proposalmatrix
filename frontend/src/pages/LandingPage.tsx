import { ArrowRight, FileSpreadsheet, ShieldCheck, TimerReset, UploadCloud } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/auth";

const styles = `
  .landing {
    min-height: 100vh;
    background:
      radial-gradient(circle at top left, rgba(26,53,240,0.08), transparent 30%),
      radial-gradient(circle at 80% 20%, rgba(29,74,47,0.08), transparent 28%),
      #f2efe9;
    color: #1a1a18;
  }

  .landing-nav,
  .landing-section {
    padding-left: 48px;
    padding-right: 48px;
  }

  .landing-nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 24px;
    padding-bottom: 24px;
  }

  .landing-brand {
    font-weight: 900;
    font-size: 22px;
    letter-spacing: -0.03em;
  }

  .landing-cta {
    background: #1a35f0;
    color: white;
    text-decoration: none;
    padding: 12px 18px;
    border-radius: 8px;
    font-weight: 700;
    display: inline-flex;
    gap: 8px;
    align-items: center;
  }

  .landing-hero {
    display: grid;
    grid-template-columns: 1.2fr 0.8fr;
    gap: 40px;
    padding-top: 36px;
    padding-bottom: 56px;
  }

  .landing-kicker {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: rgba(26,26,24,0.5);
    margin-bottom: 14px;
  }

  .landing-title {
    font-size: clamp(44px, 7vw, 82px);
    font-weight: 900;
    line-height: 0.95;
    letter-spacing: -0.05em;
    margin: 0 0 18px;
  }

  .landing-title span {
    color: #1a35f0;
  }

  .landing-copy {
    font-family: Georgia, serif;
    font-size: 18px;
    line-height: 1.7;
    max-width: 680px;
    color: rgba(26,26,24,0.78);
  }

  .landing-panel {
    background: rgba(255,255,255,0.82);
    border: 1px solid rgba(26,26,24,0.1);
    border-radius: 14px;
    padding: 24px;
    backdrop-filter: blur(8px);
  }

  .landing-metrics {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 14px;
    margin-top: 18px;
  }

  .landing-metric {
    background: #fff;
    border: 1px solid rgba(26,26,24,0.08);
    border-radius: 10px;
    padding: 16px;
  }

  .landing-metric strong {
    display: block;
    font-size: 30px;
    letter-spacing: -0.03em;
  }

  .landing-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 14px;
    padding-bottom: 56px;
  }

  .landing-card {
    background: #fff;
    border: 1px solid rgba(26,26,24,0.1);
    border-radius: 12px;
    padding: 18px;
  }

  .landing-card h3 {
    font-size: 15px;
    margin: 14px 0 8px;
  }

  .landing-card p {
    margin: 0;
    font-size: 13px;
    line-height: 1.6;
    color: rgba(26,26,24,0.62);
  }

  @media (max-width: 900px) {
    .landing-nav,
    .landing-section {
      padding-left: 20px;
      padding-right: 20px;
    }

    .landing-hero,
    .landing-grid {
      grid-template-columns: 1fr;
    }
  }
`;

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <>
      <style>{styles}</style>
      <div className="landing">
        <div className="landing-nav">
          <div className="landing-brand">ProposalMatrix</div>
          <Link className="landing-cta" to={isAuthenticated ? "/dashboard" : "/login"}>
            {isAuthenticated ? `Open ${user?.first_name || "Workspace"}` : "Sign In"}
            <ArrowRight size={16} />
          </Link>
        </div>

        <section className="landing-section landing-hero">
          <div>
            <div className="landing-kicker">Automated RFP extraction for proposal teams</div>
            <h1 className="landing-title">
              Build a <span>compliance matrix</span> in minutes, not days.
            </h1>
            <p className="landing-copy">
              Upload a government RFP, extract compliance requirements, map them to proposal sections,
              track deadlines, and export an editable matrix your team can actually use.
            </p>
            <div style={{ display: "flex", gap: 12, marginTop: 24, flexWrap: "wrap" }}>
              <Link className="landing-cta" to={isAuthenticated ? "/dashboard" : "/login"}>
                {isAuthenticated ? "Open Workspace" : "Get Started"}
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/pricing"
                style={{ textDecoration: "none", padding: "12px 18px", borderRadius: 8, border: "1px solid rgba(26,26,24,0.14)", color: "#1a1a18", fontWeight: 700 }}
              >
                View Pricing
              </Link>
            </div>
          </div>

          <div className="landing-panel">
            <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.1em", color: "rgba(26,26,24,0.45)" }}>
              Demo Snapshot
            </div>
            <div className="landing-metrics">
              <div className="landing-metric">
                <strong>5 min</strong>
                <span>from upload to working matrix</span>
              </div>
              <div className="landing-metric">
                <strong>10+</strong>
                <span>requirements extracted in demo mode</span>
              </div>
              <div className="landing-metric">
                <strong>CSV</strong>
                <span>ready for proposal managers</span>
              </div>
              <div className="landing-metric">
                <strong>Live</strong>
                <span>risk dashboard and checklist tracking</span>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-section landing-grid">
          <div className="landing-card">
            <UploadCloud size={20} color="#1A35F0" />
            <h3>PDF Upload</h3>
            <p>Drop in an RFP and let the app extract text and seed review artifacts automatically.</p>
          </div>
          <div className="landing-card">
            <ShieldCheck size={20} color="#1D4A2F" />
            <h3>Compliance Coverage</h3>
            <p>Track CMMC, FAR, DFARS, ITAR, NIST, and general requirements in one shared view.</p>
          </div>
          <div className="landing-card">
            <TimerReset size={20} color="#E8450A" />
            <h3>Risk & Deadlines</h3>
            <p>Surface critical risks, upcoming submission windows, and clause ambiguity before review starts.</p>
          </div>
          <div className="landing-card">
            <FileSpreadsheet size={20} color="#1A1A18" />
            <h3>Exportable Matrix</h3>
            <p>Download Excel or CSV with proposal sections, notes, and risk tags for collaboration.</p>
          </div>
        </section>
      </div>
    </>
  );
}
