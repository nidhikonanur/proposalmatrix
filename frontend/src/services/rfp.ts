import { api } from "@/services/api";

export interface RFPSummary {
  id: string;
  name: string;
  filename: string;
  status: "uploaded" | "processing" | "analyzed" | "error";
  solicitation_number: string;
  agency: string;
  due_date: string | null;
  error_message: string;
  warning_message: string;
  is_mocked: boolean;
  created_at: string;
  updated_at: string;
  requirement_count: number;
  high_risk_count: number;
  deadline_count: number;
}

export interface Requirement {
  id: string;
  text: string;
  category: "CMMC" | "FAR" | "DFARS" | "ITAR" | "NIST" | "Other";
  proposal_section: string;
  risk_level: "Low" | "Medium" | "High" | "Critical";
  is_flagged: boolean;
  is_ambiguous: boolean;
  source_page: number | null;
  notes: string;
}

export interface Deadline {
  id: string;
  description: string;
  date: string | null;
  deadline_type: string;
  days_remaining: number | null;
}

export interface EvaluationCriteria {
  id: string;
  factor: string;
  weight: string;
  description: string;
}

export interface ProposalSection {
  id: string;
  section_number: string;
  title: string;
  description: string;
  requirements: Requirement[];
  order: number;
}

export interface ChecklistItem {
  id: string;
  text: string;
  section: string;
  is_complete: boolean;
  order: number;
}

export interface DashboardData {
  rfp: RFPSummary;
  stats: {
    total_requirements: number;
    high_risk_count: number;
    flagged_count: number;
    ambiguous_count: number;
    deadline_count: number;
  };
  risk_breakdown: Record<string, number>;
  category_breakdown: Record<string, number>;
  deadlines: Deadline[];
  evaluation_criteria: EvaluationCriteria[];
  flagged_requirements: Requirement[];
}

export interface OutlineData {
  rfp: { id: string; name: string; status: string };
  sections: ProposalSection[];
  checklist_progress: {
    total: number;
    completed: number;
    percent: number;
  };
}

export interface VoiceSummary {
  script: string;
  audio_url: string | null;
  is_mocked: boolean;
  warning_message: string;
  provider: string;
  generated_at: string;
}

export const rfpApi = {
  list: () => api.get<RFPSummary[]>("/api/rfps/"),
  get: (id: string) => api.get<RFPSummary>(`/api/rfps/${id}/`),
  sample: () => api.get<RFPSummary>("/api/rfps/sample/"),
  upload: (file: File, name?: string) => {
    const formData = new FormData();
    formData.append("file", file);
    if (name) {
      formData.append("name", name);
    }
    return api.post<RFPSummary>("/api/rfps/", formData, {
      headers: { "Content-Type": "multipart/form-data" }
    });
  },
  delete: (id: string) => api.delete(`/api/rfps/${id}/`),
  getMatrix: (id: string) => api.get<Requirement[]>(`/api/rfps/${id}/matrix/`),
  updateRequirement: (rfpId: string, reqId: string, data: Partial<Requirement>) =>
    api.patch<Requirement>(`/api/rfps/${rfpId}/requirements/${reqId}/`, data),
  getDashboard: (id: string) => api.get<DashboardData>(`/api/rfps/${id}/dashboard/`),
  getOutline: (id: string) => api.get<OutlineData>(`/api/rfps/${id}/outline/`),
  generateVoiceSummary: (id: string) => api.post<VoiceSummary>(`/api/rfps/${id}/voice-summary/`),
  getChecklist: (id: string) => api.get<ChecklistItem[]>(`/api/rfps/${id}/checklist/`),
  updateChecklistItem: (rfpId: string, itemId: string, is_complete: boolean) =>
    api.patch<ChecklistItem>(`/api/rfps/${rfpId}/checklist/${itemId}/`, { is_complete }),
  exportExcel: (id: string) => api.get(`/api/rfps/${id}/export/excel/`, { responseType: "blob" }),
  exportCsv: (id: string) => api.get(`/api/rfps/${id}/export/csv/`, { responseType: "blob" })
};

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
