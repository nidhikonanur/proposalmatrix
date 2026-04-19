import { AlertTriangle, Calendar, Clock, FileText, Flag, Loader2, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useToast } from "@vector-ui";
import { type DashboardData, rfpApi } from "@/services/rfp";

const STYLES = `
  .risk-page { padding: 40px 48px; background: #F2EFE9; min-height: 100vh; }
  .risk-header { margin-bottom: 32px; padding-bottom: 20px; border-bottom: 1px solid rgba(26,26,24,0.12); }
  .risk-title { font-weight: 900; font-size: 28px; letter-spacing: -0.03em; }
  .risk-rfp-name { font-size: 13px; color: rgba(26,26,24,0.45); margin-top: 5px; }
  .risk-stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 32px; }
  .risk-stat-card, .risk-panel { background: #fff; border: 1px solid rgba(26,26,24,0.1); border-radius: 4px; }
  .risk-stat-card { padding: 20px; display: flex; flex-direction: column; gap: 8px; }
  .risk-stat-num { font-weight: 900; font-size: 36px; letter-spacing: -0.03em; }
  .risk-stat-label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(26,26,24,0.45); }
  .risk-two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
  .risk-panel-header { padding: 16px 20px; border-bottom: 1px solid rgba(26,26,24,0.07); display: flex; align-items: center; gap: 8px; }
  .risk-panel-title { font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(26,26,24,0.6); }
  .risk-breakdown-row, .deadline-row, .req-row, .eval-row { padding: 12px 20px; border-bottom: 1px solid rgba(26,26,24,0.06); }
  .risk-breakdown-row:last-child, .deadline-row:last-child, .req-row:last-child, .eval-row:last-child { border-bottom: none; }
  .risk-breakdown-row { display: flex; align-items: center; gap: 12px; }
  .risk-breakdown-label { min-width: 70px; font-size: 12px; font-weight: 600; }
  .risk-breakdown-bar-bg { flex: 1; height: 6px; background: rgba(26,26,24,0.06); border-radius: 3px; overflow: hidden; }
  .risk-breakdown-bar { height: 100%; border-radius: 3px; }
  .bar-critical { background: #E8450A; } .bar-high { background: rgba(232,69,10,0.5); } .bar-medium { background: #1A35F0; } .bar-low { background: #1D4A2F; }
  .deadline-row { display: flex; align-items: center; gap: 12px; }
  .deadline-desc { flex: 1; font-size: 12px; font-weight: 600; }
  .deadline-type-chip, .req-risk-pill { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; padding: 2px 6px; border-radius: 2px; }
  .deadline-type-chip { background: rgba(26,26,24,0.06); color: rgba(26,26,24,0.5); }
  .req-row { display: flex; gap: 10px; align-items: flex-start; }
  .req-risk-pill { background: rgba(232,69,10,0.1); color: #E8450A; }
  .eval-row { display: grid; grid-template-columns: 1fr auto; gap: 12px; align-items: center; }
  .eval-factor { font-size: 12px; font-weight: 600; }
  .eval-desc { font-size: 11px; color: rgba(26,26,24,0.4); margin-top: 2px; }
  .eval-weight { font-size: 13px; font-weight: 900; color: #1A35F0; }
  @media (max-width: 900px) { .risk-page { padding: 24px 20px; } .risk-stats-grid { grid-template-columns: 1fr 1fr; } .risk-two-col { grid-template-columns: 1fr; } }
`;

function formatDate(dateStr: string | null) {
  if (!dateStr) {
    return "—";
  }
  return new Date(`${dateStr}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function DaysRemaining({ days }: { days: number | null }) {
  if (days === null) return null;
  if (days < 0) return <div style={{ fontSize: 10, color: "rgba(26,26,24,0.3)" }}>Passed</div>;
  if (days === 0) return <div style={{ fontSize: 10, color: "#E8450A" }}>Today</div>;
  if (days <= 7) return <div style={{ fontSize: 10, color: "#E8450A" }}>{days}d left</div>;
  if (days <= 30) return <div style={{ fontSize: 10, color: "#1A35F0" }}>{days}d left</div>;
  return <div style={{ fontSize: 10, color: "#1D4A2F" }}>{days}d left</div>;
}

export function RiskDashboardPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    rfpApi.getDashboard(id)
      .then((response) => setData(response.data))
      .catch(() => toast({ title: "Failed to load dashboard", variant: "destructive" }))
      .finally(() => setLoading(false));
  }, [id, toast]);

  if (loading) {
    return <div style={{ display: "flex", justifyContent: "center", paddingTop: 160 }}><Loader2 className="spin" /></div>;
  }
  if (!data) {
    return null;
  }

  const totalReqs = data.stats.total_requirements || 1;
  const riskLevels = [
    { key: "Critical", barClass: "bar-critical" },
    { key: "High", barClass: "bar-high" },
    { key: "Medium", barClass: "bar-medium" },
    { key: "Low", barClass: "bar-low" }
  ];

  return (
    <>
      <style>{STYLES}</style>
      <style>{`.spin { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div className="risk-page">
        <div className="risk-header">
          <div className="risk-title">Risk Dashboard</div>
          <div className="risk-rfp-name">{data.rfp.name}</div>
        </div>

        <div className="risk-stats-grid">
          <div className="risk-stat-card"><FileText size={16} /><div className="risk-stat-num">{data.stats.total_requirements}</div><div className="risk-stat-label">Total Requirements</div></div>
          <div className="risk-stat-card"><AlertTriangle size={16} color="#E8450A" /><div className="risk-stat-num" style={{ color: "#E8450A" }}>{data.stats.high_risk_count}</div><div className="risk-stat-label">High / Critical Risk</div></div>
          <div className="risk-stat-card"><Flag size={16} color="#1A35F0" /><div className="risk-stat-num" style={{ color: "#1A35F0" }}>{data.stats.flagged_count}</div><div className="risk-stat-label">Flagged for Review</div></div>
          <div className="risk-stat-card"><Clock size={16} color="#1D4A2F" /><div className="risk-stat-num">{data.stats.deadline_count}</div><div className="risk-stat-label">Key Deadlines</div></div>
        </div>

        <div className="risk-two-col">
          <div className="risk-panel">
            <div className="risk-panel-header"><TrendingUp size={14} /><div className="risk-panel-title">Risk Breakdown</div></div>
            {riskLevels.map(({ key, barClass }) => (
              <div key={key} className="risk-breakdown-row">
                <div className="risk-breakdown-label">{key}</div>
                <div className="risk-breakdown-bar-bg">
                  <div className={`risk-breakdown-bar ${barClass}`} style={{ width: `${Math.round(((data.risk_breakdown[key] || 0) / totalReqs) * 100)}%` }} />
                </div>
                <div>{data.risk_breakdown[key] || 0}</div>
              </div>
            ))}
          </div>

          <div className="risk-panel">
            <div className="risk-panel-header"><Calendar size={14} /><div className="risk-panel-title">Deadlines</div></div>
            {data.deadlines.map((deadline) => (
              <div key={deadline.id} className="deadline-row">
                <Clock size={14} />
                <div style={{ flex: 1 }}>
                  <div className="deadline-desc">{deadline.description}</div>
                  <div className="deadline-type-chip">{deadline.deadline_type}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "rgba(26,26,24,0.5)" }}>{formatDate(deadline.date)}</div>
                  <DaysRemaining days={deadline.days_remaining} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="risk-panel" style={{ marginBottom: 20 }}>
          <div className="risk-panel-header"><TrendingUp size={14} /><div className="risk-panel-title">Evaluation Criteria</div></div>
          {data.evaluation_criteria.map((criteria) => (
            <div key={criteria.id} className="eval-row">
              <div>
                <div className="eval-factor">{criteria.factor}</div>
                {criteria.description && <div className="eval-desc">{criteria.description}</div>}
              </div>
              <div className="eval-weight">{criteria.weight}</div>
            </div>
          ))}
        </div>

        <div className="risk-panel">
          <div className="risk-panel-header"><AlertTriangle size={14} color="#E8450A" /><div className="risk-panel-title" style={{ color: "#E8450A" }}>Flagged Requirements ({data.flagged_requirements.length})</div></div>
          {data.flagged_requirements.map((req) => (
            <div key={req.id} className="req-row">
              <span className="req-risk-pill">{req.risk_level}</span>
              <div style={{ flex: 1, fontSize: 12, lineHeight: 1.5 }}>{req.text}</div>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", color: "rgba(26,26,24,0.35)" }}>{req.category}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
