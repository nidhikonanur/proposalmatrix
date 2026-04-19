import { useCallback, useEffect, useState } from "react";
import { Download, FileSpreadsheet, Filter, Loader2 } from "lucide-react";
import { useParams } from "react-router-dom";
import { useToast } from "@vector-ui";
import { downloadBlob, type Requirement, type RFPSummary, rfpApi } from "@/services/rfp";

const STYLES = `
  .matrix-page { padding: 40px 48px; min-height: 100vh; background: #F2EFE9; }
  .matrix-header { display: flex; justify-content: space-between; gap: 16px; align-items: flex-end; margin-bottom: 28px; padding-bottom: 20px; border-bottom: 1px solid rgba(26,26,24,0.12); }
  .matrix-title { font-weight: 900; font-size: 28px; letter-spacing: -0.03em; }
  .matrix-rfp-name { font-size: 13px; color: rgba(26,26,24,0.45); margin-top: 5px; }
  .matrix-actions { display: flex; gap: 8px; flex-wrap: wrap; }
  .matrix-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 4px; border: 1px solid rgba(26,26,24,0.2); background: #fff; cursor: pointer; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; }
  .matrix-btn-primary { background: #1A1A18; color: #fff; border-color: transparent; }
  .matrix-filters { display: flex; gap: 8px; align-items: center; margin-bottom: 16px; flex-wrap: wrap; }
  .matrix-filter-btn { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.07em; padding: 5px 12px; border-radius: 3px; border: 1px solid rgba(26,26,24,0.15); background: #fff; cursor: pointer; }
  .matrix-filter-btn.active { background: #1A1A18; color: #fff; border-color: transparent; }
  .matrix-count { margin-left: auto; font-size: 11px; color: rgba(26,26,24,0.4); font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; }
  .matrix-table-wrap { background: #fff; border: 1px solid rgba(26,26,24,0.12); border-radius: 4px; overflow: auto; }
  .matrix-table { width: 100%; border-collapse: collapse; font-size: 12px; }
  .matrix-table th { position: sticky; top: 0; background: #F8F7F4; padding: 10px 14px; text-align: left; font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: rgba(26,26,24,0.5); border-bottom: 1px solid rgba(26,26,24,0.1); }
  .matrix-table td { padding: 12px 14px; border-bottom: 1px solid rgba(26,26,24,0.07); vertical-align: top; }
  .matrix-text { line-height: 1.5; max-width: 380px; }
  .matrix-flags { display: flex; gap: 4px; flex-wrap: wrap; margin-top: 6px; }
  .flag-chip, .category-chip, .risk-chip { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; padding: 3px 7px; border-radius: 3px; white-space: nowrap; }
  .flag-chip { background: rgba(26,26,24,0.06); color: rgba(26,26,24,0.45); }
  .cat-CMMC { background: rgba(26,53,240,0.08); color: #1A35F0; }
  .cat-FAR, .cat-DFARS, .cat-Other { background: rgba(26,26,24,0.07); color: rgba(26,26,24,0.65); }
  .cat-ITAR { background: rgba(232,69,10,0.08); color: #E8450A; }
  .cat-NIST { background: rgba(29,74,47,0.1); color: #1D4A2F; }
  .risk-Critical { background: #E8450A; color: #fff; }
  .risk-High { background: rgba(232,69,10,0.12); color: #E8450A; }
  .risk-Medium { background: rgba(26,53,240,0.08); color: #1A35F0; }
  .risk-Low { background: rgba(29,74,47,0.1); color: #1D4A2F; }
  .matrix-input { width: 160px; padding: 6px 8px; border-radius: 4px; border: 1px solid rgba(26,26,24,0.15); }
  .matrix-select { width: auto; padding: 6px 8px; border-radius: 4px; border: 1px solid rgba(26,26,24,0.15); background: #fff; }
  .matrix-empty { text-align: center; padding: 60px; color: rgba(26,26,24,0.4); }
`;

type CategoryFilter = "all" | "CMMC" | "FAR" | "DFARS" | "ITAR" | "NIST" | "Other";
type RiskFilter = "all" | "Critical" | "High" | "Medium" | "Low";

export function MatrixPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [rfp, setRfp] = useState<RFPSummary | null>(null);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [riskFilter, setRiskFilter] = useState<RiskFilter>("all");
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      return;
    }
    Promise.all([rfpApi.get(id), rfpApi.getMatrix(id)])
      .then(([rfpResponse, matrixResponse]) => {
        setRfp(rfpResponse.data);
        setRequirements(matrixResponse.data);
      })
      .catch(() => toast({ title: "Failed to load matrix", variant: "destructive" }))
      .finally(() => setLoading(false));
  }, [id, toast]);

  const handleFieldChange = useCallback(
    async (req: Requirement, field: keyof Requirement, value: string | boolean) => {
      if (!id) {
        return;
      }
      const updated = { ...req, [field]: value };
      setRequirements((current) => current.map((item) => (item.id === req.id ? updated : item)));
      setSaving(req.id);
      try {
        await rfpApi.updateRequirement(id, req.id, { [field]: value } as Partial<Requirement>);
      } catch {
        setRequirements((current) => current.map((item) => (item.id === req.id ? req : item)));
        toast({ title: "Save failed", variant: "destructive" });
      } finally {
        setSaving(null);
      }
    },
    [id, toast]
  );

  async function handleExport(type: "excel" | "csv") {
    if (!id) {
      return;
    }
    try {
      const response = type === "excel" ? await rfpApi.exportExcel(id) : await rfpApi.exportCsv(id);
      downloadBlob(response.data as Blob, `${rfp?.name || "matrix"}.${type === "excel" ? "xlsx" : "csv"}`);
    } catch {
      toast({ title: "Export failed", variant: "destructive" });
    }
  }

  const filtered = requirements.filter((item) => {
    if (categoryFilter !== "all" && item.category !== categoryFilter) {
      return false;
    }
    if (riskFilter !== "all" && item.risk_level !== riskFilter) {
      return false;
    }
    return true;
  });

  if (loading) {
    return <div style={{ display: "flex", justifyContent: "center", paddingTop: 160 }}><Loader2 className="spin" /></div>;
  }

  return (
    <>
      <style>{STYLES}</style>
      <style>{`.spin { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div className="matrix-page">
        <div className="matrix-header">
          <div>
            <div className="matrix-title">Compliance Matrix</div>
            <div className="matrix-rfp-name">{rfp?.name}</div>
          </div>
          <div className="matrix-actions">
            <button className="matrix-btn" onClick={() => void handleExport("csv")}><Download size={13} />CSV</button>
            <button className="matrix-btn matrix-btn-primary" onClick={() => void handleExport("excel")}><FileSpreadsheet size={13} />Export Excel</button>
          </div>
        </div>

        <div className="matrix-filters">
          <Filter size={13} color="rgba(26,26,24,0.35)" />
          {(["all", "CMMC", "FAR", "DFARS", "ITAR", "NIST", "Other"] as CategoryFilter[]).map((value) => (
            <button key={value} className={`matrix-filter-btn${categoryFilter === value ? " active" : ""}`} onClick={() => setCategoryFilter(value)}>
              {value === "all" ? "All Categories" : value}
            </button>
          ))}
          {(["all", "Critical", "High", "Medium", "Low"] as RiskFilter[]).map((value) => (
            <button key={value} className={`matrix-filter-btn${riskFilter === value ? " active" : ""}`} onClick={() => setRiskFilter(value)}>
              {value === "all" ? "All Risk" : value}
            </button>
          ))}
          <div className="matrix-count">{filtered.length} requirements</div>
        </div>

        <div className="matrix-table-wrap">
          {filtered.length === 0 ? (
            <div className="matrix-empty">No requirements match the current filter.</div>
          ) : (
            <table className="matrix-table">
              <thead>
                <tr>
                  <th style={{ width: "40%" }}>Requirement</th>
                  <th>Category</th>
                  <th>Risk Level</th>
                  <th>Proposal Section</th>
                  <th>Page</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((req) => (
                  <tr key={req.id}>
                    <td>
                      <div className="matrix-text">{req.text}</div>
                      <div className="matrix-flags">
                        {req.is_flagged && <span className="flag-chip">Flagged</span>}
                        {req.is_ambiguous && <span className="flag-chip">Ambiguous</span>}
                        {saving === req.id && <span className="flag-chip">Saving…</span>}
                      </div>
                    </td>
                    <td><span className={`category-chip cat-${req.category}`}>{req.category}</span></td>
                    <td>
                      <select className="matrix-select" value={req.risk_level} onChange={(event) => void handleFieldChange(req, "risk_level", event.target.value)}>
                        {["Low", "Medium", "High", "Critical"].map((option) => <option key={option}>{option}</option>)}
                      </select>
                    </td>
                    <td>
                      <input className="matrix-input" value={req.proposal_section} onChange={(event) => void handleFieldChange(req, "proposal_section", event.target.value)} placeholder="Section..." />
                    </td>
                    <td>{req.source_page ?? "—"}</td>
                    <td>
                      <input className="matrix-input" value={req.notes} onChange={(event) => void handleFieldChange(req, "notes", event.target.value)} placeholder="Notes..." />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
