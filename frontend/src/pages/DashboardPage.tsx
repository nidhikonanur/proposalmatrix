import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle, ChevronRight, Clock, FileText, Loader2, Trash2, Upload, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@vector-ui";
import { RFPSummary, rfpApi } from "@/services/rfp";

const STYLES = `
  .dash {
    padding: 40px 48px;
    min-height: 100vh;
    background: #F2EFE9;
  }

  .dash-header {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    margin-bottom: 36px;
    padding-bottom: 24px;
    border-bottom: 1px solid rgba(26,26,24,0.12);
  }

  .dash-title {
    font-weight: 900;
    font-size: 32px;
    letter-spacing: -0.03em;
    line-height: 1;
  }

  .dash-subtitle {
    font-size: 13px;
    color: rgba(26,26,24,0.5);
    margin-top: 6px;
    font-weight: 500;
  }

  .dash-sample-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    padding: 8px 16px;
    border-radius: 4px;
    cursor: pointer;
    border: 1px solid rgba(26,26,24,0.2);
    background: #fff;
  }

  .dash-upload-zone {
    border: 1.5px dashed rgba(26,26,24,0.25);
    border-radius: 4px;
    padding: 40px;
    text-align: center;
    background: rgba(255,255,255,0.5);
    cursor: pointer;
    margin-bottom: 32px;
    position: relative;
  }

  .dash-upload-zone.dragging {
    border-color: #1A35F0;
    background: rgba(26,53,240,0.04);
  }

  .dash-upload-icon {
    width: 40px;
    height: 40px;
    background: #1A1A18;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 16px;
    color: #F2EFE9;
  }

  .dash-upload-title {
    font-weight: 700;
    font-size: 15px;
    margin-bottom: 6px;
  }

  .dash-upload-sub {
    font-size: 12px;
    color: rgba(26,26,24,0.45);
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .dash-upload-btn {
    margin-top: 16px;
    background: #1A35F0;
    color: #F2EFE9;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    border: none;
    padding: 10px 24px;
    border-radius: 4px;
    cursor: pointer;
  }

  .dash-rfp-list {
    display: flex;
    flex-direction: column;
    border: 1px solid rgba(26,26,24,0.12);
    border-radius: 4px;
    overflow: hidden;
    background: #fff;
  }

  .dash-rfp-row {
    display: grid;
    grid-template-columns: 1fr auto auto auto auto;
    align-items: center;
    gap: 16px;
    padding: 16px 20px;
    border-bottom: 1px solid rgba(26,26,24,0.07);
  }

  .dash-rfp-row:last-child { border-bottom: none; }

  .dash-rfp-name {
    font-weight: 700;
    font-size: 14px;
    letter-spacing: -0.01em;
  }

  .dash-rfp-meta {
    font-size: 11px;
    color: rgba(26,26,24,0.45);
    margin-top: 3px;
  }

  .dash-stat-chip,
  .status-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    padding: 4px 10px;
    border-radius: 3px;
    white-space: nowrap;
  }

  .status-processing { background: rgba(26,53,240,0.1); color: #1A35F0; }
  .status-analyzed { background: rgba(29,74,47,0.1); color: #1D4A2F; }
  .status-error { background: rgba(232,69,10,0.1); color: #E8450A; }
  .status-uploaded { background: rgba(26,26,24,0.07); color: rgba(26,26,24,0.5); }
  .chip-neutral { background: rgba(26,26,24,0.06); color: rgba(26,26,24,0.6); }
  .chip-risk { background: rgba(232,69,10,0.1); color: #E8450A; }
  .chip-ok { background: rgba(29,74,47,0.1); color: #1D4A2F; }

  .dash-delete-btn {
    background: none;
    border: none;
    color: rgba(26,26,24,0.25);
    cursor: pointer;
  }

  .dash-empty {
    text-align: center;
    padding: 64px 24px;
    color: rgba(26,26,24,0.4);
  }

  @media (max-width: 768px) {
    .dash { padding: 24px 20px; }
    .dash-rfp-row { grid-template-columns: 1fr auto; }
    .dash-stat-chip { display: none; }
  }
`;

function StatusBadge({ status }: { status: RFPSummary["status"] }) {
  if (status === "processing") return <span className="status-badge status-processing"><Loader2 size={10} className="spin" />Processing</span>;
  if (status === "analyzed") return <span className="status-badge status-analyzed"><CheckCircle size={10} />Analyzed</span>;
  if (status === "error") return <span className="status-badge status-error">Error</span>;
  return <span className="status-badge status-uploaded"><Clock size={10} />Uploaded</span>;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rfps, setRfps] = useState<RFPSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [dragging, setDragging] = useState(false);

  const loadRfps = useCallback(async () => {
    try {
      const response = await rfpApi.list();
      setRfps(response.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRfps();
  }, [loadRfps]);

  useEffect(() => {
    const hasProcessing = rfps.some((item) => item.status === "processing" || item.status === "uploaded");
    if (!hasProcessing) {
      return;
    }
    const timer = window.setInterval(loadRfps, 3000);
    return () => window.clearInterval(timer);
  }, [loadRfps, rfps]);

  async function handleUpload(file: File) {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast({ title: "Invalid file", description: "Only PDF files are accepted.", variant: "destructive" });
      return;
    }
    setUploading(true);
    try {
      await rfpApi.upload(file);
      await loadRfps();
      toast({ title: "RFP uploaded", description: "Analysis started in the background." });
    } catch {
      toast({ title: "Upload failed", description: "Please try again.", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  }

  async function handleTrySample() {
    setLoadingSample(true);
    try {
      const response = await rfpApi.sample();
      await loadRfps();
      navigate(`/rfp/${response.data.id}/matrix`);
      toast({ title: "Sample RFP ready", description: "Loaded extracted data from the sample file." });
    } catch {
      toast({ title: "Sample unavailable", description: "Please try again.", variant: "destructive" });
    } finally {
      setLoadingSample(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await rfpApi.delete(id);
      setRfps((current) => current.filter((item) => item.id !== id));
      toast({ title: "RFP deleted" });
    } catch {
      toast({ title: "Delete failed", variant: "destructive" });
    }
  }
  return (
    <>
      <style>{STYLES}</style>
      <style>{`.spin { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div className="dash">
        <div className="dash-header">
          <div>
            <div className="dash-title">RFP Library</div>
            <div className="dash-subtitle">{rfps.length} active bids</div>
          </div>
          <button className="dash-sample-btn" onClick={handleTrySample} disabled={loadingSample}>
            {loadingSample ? <Loader2 size={13} className="spin" /> : <Zap size={13} />}
            {loadingSample ? "Loading..." : "Try Sample RFP"}
          </button>
        </div>

        <div
          className={`dash-upload-zone${dragging ? " dragging" : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files?.[0];
            if (file) {
              void handleUpload(file);
            }
          }}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="dash-upload-icon">{uploading ? <Loader2 size={20} className="spin" /> : <Upload size={20} />}</div>
          <div className="dash-upload-title">{uploading ? "Uploading & analyzing..." : "Drop your RFP here"}</div>
          <div className="dash-upload-sub">PDF upload with automatic extraction</div>
          {!uploading && <button className="dash-upload-btn" type="button">Select File</button>}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            style={{ display: "none" }}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                void handleUpload(file);
              }
              event.target.value = "";
            }}
          />
        </div>

        {loading ? (
          <div className="dash-empty"><Loader2 size={24} className="spin" /></div>
        ) : rfps.length === 0 ? (
          <div className="dash-empty">
            <FileText size={24} />
            <div style={{ marginTop: 10 }}>No RFPs yet. Upload one or open the sample.</div>
          </div>
        ) : (
          <div className="dash-rfp-list">
            {rfps.map((rfp) => (
              <div
                key={rfp.id}
                className="dash-rfp-row"
                onClick={() => {
                  if (rfp.status === "analyzed") {
                    navigate(`/rfp/${rfp.id}/matrix`);
                  }
                }}
                style={{ cursor: rfp.status === "analyzed" ? "pointer" : "default" }}
              >
                <div>
                  <div className="dash-rfp-name">{rfp.name}</div>
                  <div className="dash-rfp-meta">
                    {[rfp.agency, rfp.solicitation_number, formatDate(rfp.created_at)].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <StatusBadge status={rfp.status} />
                {rfp.status === "analyzed" && (
                  <>
                    <div className="dash-stat-chip chip-neutral">{rfp.requirement_count} reqs</div>
                    <div className={`dash-stat-chip ${rfp.high_risk_count > 0 ? "chip-risk" : "chip-ok"}`}>
                      <AlertTriangle size={11} />
                      {rfp.high_risk_count} high risk
                    </div>
                  </>
                )}
                <button
                  className="dash-delete-btn"
                  onClick={(event) => {
                    event.stopPropagation();
                    void handleDelete(rfp.id);
                  }}
                >
                  <Trash2 size={14} />
                </button>
                {rfp.status === "analyzed" && <ChevronRight size={16} color="rgba(26,26,24,0.2)" />}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
