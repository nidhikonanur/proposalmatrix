from __future__ import annotations

from django.urls import path

from rfps.views import (
    ChecklistItemUpdateView,
    ChecklistListView,
    RFPCSVExportView,
    RFPDashboardView,
    RFPDetailView,
    RFPExcelExportView,
    RFPListCreateView,
    RFPMatrixView,
    RFPOutlineView,
    RFPVoiceSummaryView,
    RequirementUpdateView,
    SampleRFPView,
)

urlpatterns = [
    path("", RFPListCreateView.as_view(), name="rfp-list-create"),
    path("sample/", SampleRFPView.as_view(), name="sample-rfp"),
    path("<str:rfp_id>/", RFPDetailView.as_view(), name="rfp-detail"),
    path("<str:rfp_id>/matrix/", RFPMatrixView.as_view(), name="rfp-matrix"),
    path("<str:rfp_id>/requirements/<str:req_id>/", RequirementUpdateView.as_view(), name="requirement-update"),
    path("<str:rfp_id>/export/excel/", RFPExcelExportView.as_view(), name="rfp-export-excel"),
    path("<str:rfp_id>/export/csv/", RFPCSVExportView.as_view(), name="rfp-export-csv"),
    path("<str:rfp_id>/dashboard/", RFPDashboardView.as_view(), name="rfp-dashboard"),
    path("<str:rfp_id>/outline/", RFPOutlineView.as_view(), name="rfp-outline"),
    path("<str:rfp_id>/voice-summary/", RFPVoiceSummaryView.as_view(), name="rfp-voice-summary"),
    path("<str:rfp_id>/checklist/", ChecklistListView.as_view(), name="rfp-checklist"),
    path("<str:rfp_id>/checklist/<str:item_id>/", ChecklistItemUpdateView.as_view(), name="checklist-item-update"),
]
