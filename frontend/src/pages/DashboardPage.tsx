import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  ChevronRight,
  Clock,
  FileAudio2,
  FileText,
  Loader2,
  PlayCircle,
  Trash2,
  Upload,
  Volume2,
  Zap
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@vector-ui";
import { RFPSummary, VoiceSummary, rfpApi } from "@/services/rfp";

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
    grid-template-columns: minmax(0, 1fr) auto;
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

  .dash-rfp-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    flex-wrap: wrap;
  }

  .dash-stat-chip,
  .status-badge,
  .dash-voice-chip {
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

  .dash-voice-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 11px;
    border-radius: 4px;
    border: 1px solid rgba(26,53,240,0.18);
    background: rgba(26,53,240,0.06);
    color: #1A35F0;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    cursor: pointer;
  }

  .dash-voice-btn:disabled,
  .dash-sample-btn:disabled,
  .dash-upload-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .dash-delete-btn {
    background: none;
    border: none;
    color: rgba(26,26,24,0.25);
    cursor: pointer;
  }

  .dash-voice-panel {
    margin-top: 24px;
    background: linear-gradient(135deg, #ffffff 0%, rgba(232,235,253,0.55) 100%);
    border: 1px solid rgba(26,26,24,0.12);
    border-radius: 4px;
    overflow: hidden;
  }

  .dash-voice-panel-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    padding: 20px 22px 14px;
    border-bottom: 1px solid rgba(26,26,24,0.08);
  }

  .dash-voice-title {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 12px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: rgba(26,26,24,0.55);
  }

  .dash-voice-name {
    margin-top: 8px;
    font-size: 22px;
    font-weight: 900;
    letter-spacing: -0.03em;
    color: #1A1A18;
  }

  .dash-voice-meta {
    margin-top: 8px;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 11px;
    color: rgba(26,26,24,0.45);
  }

  .dash-voice-chip {
    background: rgba(26,26,24,0.06);
    color: rgba(26,26,24,0.6);
  }

  .dash-voice-warning {
    margin: 0 22px 18px;
    padding: 12px 14px;
    border-radius: 4px;
    border: 1px solid rgba(232,69,10,0.16);
    background: rgba(232,69,10,0.06);
    color: #A63A10;
    font-size: 12px;
    line-height: 1.5;
  }

  .dash-voice-content {
    padding: 0 22px 22px;
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.9fr);
    gap: 20px;
  }

  .dash-transcript {
    background: rgba(255,255,255,0.72);
    border: 1px solid rgba(26,26,24,0.08);
    border-radius: 4px;
    padding: 18px;
  }

  .dash-transcript-label,
  .dash-player-label {
    font-size: 10px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: rgba(26,26,24,0.45);
    margin-bottom: 12px;
  }

  .dash-transcript-body {
    font-size: 14px;
    line-height: 1.7;
    color: #1A1A18;
  }

  .dash-player-card {
    background: #101628;
    color: #F4F6FF;
    border-radius: 4px;
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 100%;
  }

  .dash-player-copy {
    font-size: 13px;
    line-height: 1.6;
    color: rgba(244,246,255,0.82);
  }

  .dash-player-empty {
    padding: 14px;
    border-radius: 4px;
    background: rgba(255,255,255,0.08);
    font-size: 12px;
    color: rgba(244,246,255,0.78);
    line-height: 1.6;
  }

  .dash-player-card audio {
    width: 100%;
  }

  .dash-empty {
    text-align: center;
    padding: 64px 24px;
    color: rgba(26,26,24,0.4);
  }

  @media (max-width: 960px) {
    .dash { padding: 24px 20px; }
    .dash-header {
      align-items: flex-start;
      gap: 12px;
      flex-direction: column;
    }
    .dash-rfp-row {
      grid-template-columns: 1fr;
      align-items: flex-start;
    }
    .dash-rfp-actions {
      justify-content: flex-start;
    }
    .dash-voice-content {
      grid-template-columns: 1fr;
    }
  }
`;

interface ActiveVoiceSummary extends VoiceSummary {
  rfpId: string;
  rfpName: string;
}

function StatusBadge({ status }: { status: RFPSummary["status"] }) {
  if (status === "processing") {
    return <span className="status-badge status-processing"><Loader2 size={10} className="spin" />Processing</span>;
  }
  if (status === "analyzed") {
    return <span className="status-badge status-analyzed"><CheckCircle size={10} />Analyzed</span>;
  }
  if (status === "error") {
    return <span className="status-badge status-error">Error</span>;
  }
  return <span className="status-badge status-uploaded"><Clock size={10} />Uploaded</span>;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(dateStr: string) {
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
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
  const [voiceLoadingId, setVoiceLoadingId] = useState<string | null>(null);
  const [voiceSummary, setVoiceSummary] = useState<ActiveVoiceSummary | null>(null);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);

  useEffect(() => () => {
    if (audioSrc) {
      URL.revokeObjectURL(audioSrc);
    }
  }, [audioSrc]);

  const loadRfps = useCallback(async () => {
    try {
      const response = await rfpApi.list();
      setRfps(response.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRfps();
  }, [loadRfps]);

  useEffect(() => {
    const hasProcessing = rfps.some((item) => item.status === "processing" || item.status === "uploaded");
    if (!hasProcessing) {
      return;
    }
    const timer = window.setInterval(() => {
      void loadRfps();
    }, 3000);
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
      await rfpApi.sample();
      await loadRfps();
      toast({
        title: "Sample RFP ready",
        description: "The sample is loaded on the dashboard. Use Listen to Summary to hear the narrated brief."
      });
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
      setVoiceSummary((current) => current?.rfpId === id ? null : current);
      toast({ title: "RFP deleted" });
    } catch {
      toast({ title: "Delete failed", variant: "destructive" });
    }
  }

  async function handleGenerateVoiceSummary(rfp: RFPSummary) {
    setVoiceLoadingId(rfp.id);
    setVoiceSummary(null);
    setAudioSrc((current) => {
      if (current) {
        URL.revokeObjectURL(current);
      }
      return null;
    });
    try {
      const response = await rfpApi.generateVoiceSummary(rfp.id);
      if (response.data.audio_url) {
        try {
          const audioResponse = await fetch(response.data.audio_url);
          if (!audioResponse.ok) {
            throw new Error("Audio fetch failed");
          }
          const audioBlob = await audioResponse.blob();
          const objectUrl = URL.createObjectURL(audioBlob);
          setAudioSrc((current) => {
            if (current) {
              URL.revokeObjectURL(current);
            }
            return objectUrl;
          });
        } catch {
          toast({
            title: "Audio unavailable",
            description: "The summary was generated, but the audio file could not be loaded in the browser.",
            variant: "destructive"
          });
        }
      }
      setVoiceSummary({
        ...response.data,
        rfpId: rfp.id,
        rfpName: rfp.name
      });
      toast({
        title: response.data.audio_url ? "Voice summary ready" : "Transcript ready",
        description: response.data.audio_url
          ? "Narrated briefing generated successfully."
          : "Transcript generated. Audio fallback is active."
      });
    } catch {
      toast({
        title: "Voice summary failed",
        description: "Please try again in a moment.",
        variant: "destructive"
      });
    } finally {
      setVoiceLoadingId(null);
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
          <button className="dash-sample-btn" onClick={() => void handleTrySample()} disabled={loadingSample}>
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
          <>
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

                  <div className="dash-rfp-actions">
                    <StatusBadge status={rfp.status} />
                    {rfp.status === "analyzed" && (
                      <>
                        <div className="dash-stat-chip chip-neutral">{rfp.requirement_count} reqs</div>
                        <div className={`dash-stat-chip ${rfp.high_risk_count > 0 ? "chip-risk" : "chip-ok"}`}>
                          <AlertTriangle size={11} />
                          {rfp.high_risk_count} high risk
                        </div>
                        <button
                          className="dash-voice-btn"
                          onClick={(event) => {
                            event.stopPropagation();
                            void handleGenerateVoiceSummary(rfp);
                          }}
                          disabled={voiceLoadingId === rfp.id}
                        >
                          {voiceLoadingId === rfp.id ? <Loader2 size={12} className="spin" /> : <PlayCircle size={12} />}
                          {voiceLoadingId === rfp.id ? "Generating..." : "Listen"}
                        </button>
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
                </div>
              ))}
            </div>

            {(voiceSummary || voiceLoadingId) && (
              <div className="dash-voice-panel">
                <div className="dash-voice-panel-header">
                  <div>
                    <div className="dash-voice-title">
                      <Volume2 size={14} />
                      Narrated RFP Summary
                    </div>
                    <div className="dash-voice-name">
                      {voiceSummary?.rfpName ?? rfps.find((rfp) => rfp.id === voiceLoadingId)?.name ?? "Generating briefing"}
                    </div>
                    {voiceSummary && (
                      <div className="dash-voice-meta">
                        <span className="dash-voice-chip"><FileAudio2 size={11} />{voiceSummary.provider}</span>
                        <span>Generated {formatDateTime(voiceSummary.generated_at)}</span>
                        {voiceSummary.is_mocked && <span>Fallback transcript mode</span>}
                      </div>
                    )}
                  </div>
                  {voiceLoadingId && <Loader2 size={18} className="spin" color="#1A35F0" />}
                </div>

                {voiceSummary?.warning_message && (
                  <div className="dash-voice-warning">
                    {voiceSummary.warning_message}
                  </div>
                )}

                {voiceSummary ? (
                  <div className="dash-voice-content">
                    <div className="dash-transcript">
                      <div className="dash-transcript-label">Transcript</div>
                      <div className="dash-transcript-body">{voiceSummary.script}</div>
                    </div>

                    <div className="dash-player-card">
                      <div className="dash-player-label">Audio</div>
                      <div className="dash-player-copy">
                        Use this narrated brief for accessible review, a stakeholder walkthrough, or a quick demo of the extracted RFP intelligence.
                      </div>
                      {audioSrc ? (
                        <audio controls src={audioSrc} preload="metadata" />
                      ) : (
                        <div className="dash-player-empty">
                          {voiceSummary.audio_url
                            ? "The transcript is ready, but the browser could not attach the generated audio file."
                            : "ElevenLabs audio is not available right now, but the transcript is ready for demo and accessibility review."}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="dash-empty">
                    <Loader2 size={24} className="spin" />
                    <div style={{ marginTop: 10 }}>Building a narrated summary from the extracted requirements and deadlines...</div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
