import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckSquare, ChevronDown, ChevronRight, ListChecks, Loader2, Square } from "lucide-react";
import { useParams } from "react-router-dom";
import { useToast } from "@vector-ui";
import { type ChecklistItem, type OutlineData, type ProposalSection, rfpApi } from "@/services/rfp";

const STYLES = `
  .outline-page { padding: 40px 48px; background: #F2EFE9; min-height: 100vh; }
  .outline-header { margin-bottom: 28px; padding-bottom: 20px; border-bottom: 1px solid rgba(26,26,24,0.12); }
  .outline-title { font-weight: 900; font-size: 28px; letter-spacing: -0.03em; }
  .outline-rfp-name { font-size: 13px; color: rgba(26,26,24,0.45); margin-top: 5px; }
  .outline-progress-wrap { background: #fff; border: 1px solid rgba(26,26,24,0.1); border-radius: 4px; padding: 20px 24px; margin-bottom: 28px; display: flex; align-items: center; gap: 20px; }
  .outline-progress-icon { width: 40px; height: 40px; background: rgba(26,53,240,0.08); border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #1A35F0; }
  .outline-progress-text { flex: 1; }
  .outline-progress-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(26,26,24,0.45); margin-bottom: 8px; }
  .outline-progress-bar-bg { height: 6px; background: rgba(26,26,24,0.08); border-radius: 3px; overflow: hidden; }
  .outline-progress-bar { height: 100%; background: #1D4A2F; border-radius: 3px; }
  .outline-progress-pct { font-weight: 900; font-size: 28px; color: #1D4A2F; }
  .outline-two-col { display: grid; grid-template-columns: 1fr 320px; gap: 20px; align-items: start; }
  .outline-sections { display: flex; flex-direction: column; gap: 12px; }
  .outline-section, .checklist-panel { background: #fff; border: 1px solid rgba(26,26,24,0.1); border-radius: 4px; overflow: hidden; }
  .outline-section-header { display: flex; align-items: center; gap: 12px; padding: 16px 20px; cursor: pointer; }
  .outline-section-num { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: rgba(26,26,24,0.35); min-width: 32px; }
  .outline-section-title { font-weight: 700; font-size: 14px; flex: 1; }
  .outline-section-req-count { font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.07em; color: rgba(26,26,24,0.35); background: rgba(26,26,24,0.05); padding: 3px 8px; border-radius: 2px; }
  .outline-section-body { border-top: 1px solid rgba(26,26,24,0.07); padding: 16px 20px; }
  .outline-section-desc { font-size: 12px; color: rgba(26,26,24,0.55); line-height: 1.6; margin-bottom: 12px; }
  .outline-req-list { display: flex; flex-direction: column; gap: 6px; }
  .outline-req-item { display: flex; gap: 8px; align-items: flex-start; padding: 8px 10px; background: #F8F7F4; border-radius: 3px; }
  .outline-req-cat { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; padding: 2px 6px; border-radius: 2px; }
  .cat-CMMC { background: rgba(26,53,240,0.08); color: #1A35F0; }
  .cat-FAR, .cat-DFARS, .cat-Other { background: rgba(26,26,24,0.07); color: rgba(26,26,24,0.6); }
  .cat-ITAR { background: rgba(232,69,10,0.08); color: #E8450A; }
  .cat-NIST { background: rgba(29,74,47,0.1); color: #1D4A2F; }
  .outline-req-text { font-size: 11px; line-height: 1.5; flex: 1; }
  .outline-req-risk { font-size: 9px; font-weight: 700; }
  .risk-Critical { color: #E8450A; } .risk-High { color: rgba(232,69,10,0.8); } .risk-Medium { color: #1A35F0; } .risk-Low { color: #1D4A2F; }
  .checklist-panel { position: sticky; top: 20px; }
  .checklist-panel-header { padding: 16px 20px; border-bottom: 1px solid rgba(26,26,24,0.07); display: flex; align-items: center; gap: 8px; }
  .checklist-panel-title { font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(26,26,24,0.5); }
  .checklist-section-group { border-bottom: 1px solid rgba(26,26,24,0.06); }
  .checklist-section-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(26,26,24,0.35); padding: 10px 16px 4px; }
  .checklist-item { display: flex; align-items: flex-start; gap: 10px; padding: 8px 16px; cursor: pointer; }
  .checklist-item-text.done { opacity: 0.4; text-decoration: line-through; }
  @media (max-width: 900px) { .outline-page { padding: 24px 20px; } .outline-two-col { grid-template-columns: 1fr; } .checklist-panel { position: static; } }
`;

function SectionCard({ section }: { section: ProposalSection }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="outline-section">
      <div className="outline-section-header" onClick={() => setExpanded((current) => !current)}>
        <div className="outline-section-num">§{section.section_number}</div>
        <div className="outline-section-title">{section.title}</div>
        {section.requirements.length > 0 && <div className="outline-section-req-count">{section.requirements.length} reqs</div>}
        {expanded ? <ChevronDown size={15} color="rgba(26,26,24,0.3)" /> : <ChevronRight size={15} color="rgba(26,26,24,0.3)" />}
      </div>
      {expanded && (
        <div className="outline-section-body">
          {section.description && <div className="outline-section-desc">{section.description}</div>}
          {section.requirements.length > 0 && (
            <div className="outline-req-list">
              {section.requirements.map((req) => (
                <div key={req.id} className="outline-req-item">
                  <span className={`outline-req-cat cat-${req.category}`}>{req.category}</span>
                  <div className="outline-req-text">{req.text}</div>
                  <span className={`outline-req-risk risk-${req.risk_level}`}>{req.risk_level}</span>
                  {req.is_flagged && <AlertTriangle size={10} color="#E8450A" />}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function OutlinePage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [data, setData] = useState<OutlineData | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) {
      return;
    }
    Promise.all([rfpApi.getOutline(id), rfpApi.getChecklist(id)])
      .then(([outlineResponse, checklistResponse]) => {
        setData(outlineResponse.data);
        setChecklist(checklistResponse.data);
      })
      .catch(() => toast({ title: "Failed to load outline", variant: "destructive" }))
      .finally(() => setLoading(false));
  }, [id, toast]);

  const toggleItem = useCallback(async (item: ChecklistItem) => {
    if (!id) {
      return;
    }
    const newValue = !item.is_complete;
    setChecklist((current) => current.map((entry) => (entry.id === item.id ? { ...entry, is_complete: newValue } : entry)));
    try {
      await rfpApi.updateChecklistItem(id, item.id, newValue);
    } catch {
      setChecklist((current) => current.map((entry) => (entry.id === item.id ? item : entry)));
    }
  }, [id]);

  if (loading) {
    return <div style={{ display: "flex", justifyContent: "center", paddingTop: 160 }}><Loader2 className="spin" /></div>;
  }

  if (!data) {
    return null;
  }

  const completed = checklist.filter((item) => item.is_complete).length;
  const total = checklist.length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const grouped = checklist.reduce<Record<string, ChecklistItem[]>>((acc, item) => {
    const key = item.section || "General";
    acc[key] = [...(acc[key] || []), item];
    return acc;
  }, {});

  return (
    <>
      <style>{STYLES}</style>
      <style>{`.spin { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div className="outline-page">
        <div className="outline-header">
          <div className="outline-title">Proposal Outline</div>
          <div className="outline-rfp-name">{data.rfp.name}</div>
        </div>

        <div className="outline-progress-wrap">
          <div className="outline-progress-icon"><ListChecks size={20} /></div>
          <div className="outline-progress-text">
            <div className="outline-progress-label">Pre-Submission Checklist</div>
            <div className="outline-progress-bar-bg"><div className="outline-progress-bar" style={{ width: `${percent}%` }} /></div>
            <div style={{ marginTop: 6, fontSize: 11, color: "rgba(26,26,24,0.4)" }}>{completed} of {total} items complete</div>
          </div>
          <div className="outline-progress-pct">{percent}%</div>
        </div>

        <div className="outline-two-col">
          <div className="outline-sections">
            {data.sections.map((section) => <SectionCard key={section.id} section={section} />)}
          </div>
          <div className="checklist-panel">
            <div className="checklist-panel-header">
              <ListChecks size={14} color="rgba(26,26,24,0.4)" />
              <div className="checklist-panel-title">Checklist</div>
              <div style={{ marginLeft: "auto", fontSize: 11, fontWeight: 700, color: "#1D4A2F" }}>{percent}%</div>
            </div>
            {Object.entries(grouped).map(([sectionName, items]) => (
              <div key={sectionName} className="checklist-section-group">
                <div className="checklist-section-label">{sectionName}</div>
                {items.map((item) => (
                  <div key={item.id} className="checklist-item" onClick={() => void toggleItem(item)}>
                    {item.is_complete ? <CheckSquare size={15} color="#1D4A2F" /> : <Square size={15} color="rgba(26,26,24,0.25)" />}
                    <div className={`checklist-item-text${item.is_complete ? " done" : ""}`}>{item.text}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
