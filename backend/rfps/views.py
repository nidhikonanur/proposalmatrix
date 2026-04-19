from __future__ import annotations

import csv
import io
from pathlib import Path

import openpyxl
from django.core.files import File
from django.http import HttpResponse
from rest_framework import status
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from rfps.models import ChecklistItem, RFP, Requirement
from rfps.processing import schedule_rfp_processing
from rfps.serializers import (
    ChecklistItemSerializer,
    ChecklistItemUpdateSerializer,
    DeadlineSerializer,
    EvaluationCriteriaSerializer,
    ProposalSectionSerializer,
    RFPDetailSerializer,
    RFPListSerializer,
    RequirementSerializer,
    RequirementUpdateSerializer,
    VoiceSummarySerializer,
)
from rfps.types import RFPStatus
from rfps.voice import synthesize_voice_summary


class SampleRFPView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        sample = RFP.objects.filter(user=request.user, solicitation_number="SBA-2026-RFQ-001").first()
        if sample is None:
            sample_pdf_path = Path(__file__).resolve().parents[1] / "media" / "rfps" / "Momentum_SampleRFP.pdf"
            with sample_pdf_path.open("rb") as sample_pdf:
                sample = RFP.objects.create(
                    user=request.user,
                    name="SBA Consultant Services RFQ",
                    filename="Momentum_SampleRFP.pdf",
                    status=RFPStatus.UPLOADED,
                    pdf_file=File(sample_pdf, name="rfps/Momentum_SampleRFP.pdf"),
                )
            schedule_rfp_processing(str(sample.id))
            sample.refresh_from_db()
        return Response(RFPListSerializer(sample).data)


class RFPListCreateView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser]

    def get(self, request: Request) -> Response:
        rfps = RFP.objects.filter(user=request.user)
        return Response(RFPListSerializer(rfps, many=True).data)

    def post(self, request: Request) -> Response:
        pdf_file = request.FILES.get("file")
        if pdf_file is None:
            return Response({"error": "No file provided."}, status=status.HTTP_400_BAD_REQUEST)
        if not pdf_file.name.lower().endswith(".pdf"):
            return Response({"error": "Only PDF files are accepted."}, status=status.HTTP_400_BAD_REQUEST)

        rfp = RFP.objects.create(
            user=request.user,
            name=request.data.get("name") or pdf_file.name.rsplit(".", 1)[0],
            filename=pdf_file.name,
            status=RFPStatus.UPLOADED,
            pdf_file=pdf_file,
        )
        schedule_rfp_processing(str(rfp.id))
        rfp.refresh_from_db()
        return Response(RFPDetailSerializer(rfp).data, status=status.HTTP_201_CREATED)


class RFPDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request: Request, rfp_id: str) -> RFP | None:
        try:
            return RFP.objects.get(id=rfp_id, user=request.user)
        except RFP.DoesNotExist:
            return None

    def get(self, request: Request, rfp_id: str) -> Response:
        rfp = self.get_object(request, rfp_id)
        if rfp is None:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return Response(RFPListSerializer(rfp).data)

    def delete(self, request: Request, rfp_id: str) -> Response:
        rfp = self.get_object(request, rfp_id)
        if rfp is None:
            return Response(status=status.HTTP_404_NOT_FOUND)
        rfp.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class RFPMatrixView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request, rfp_id: str) -> Response:
        try:
            rfp = RFP.objects.get(id=rfp_id, user=request.user)
        except RFP.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return Response(RequirementSerializer(rfp.requirements.all(), many=True).data)


class RequirementUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request: Request, rfp_id: str, req_id: str) -> Response:
        try:
            requirement = Requirement.objects.get(id=req_id, rfp__id=rfp_id, rfp__user=request.user)
        except Requirement.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)
        serializer = RequirementUpdateSerializer(requirement, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(RequirementSerializer(requirement).data)


class RFPExcelExportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request, rfp_id: str) -> HttpResponse:
        try:
            rfp = RFP.objects.get(id=rfp_id, user=request.user)
        except RFP.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)

        workbook = openpyxl.Workbook()
        sheet = workbook.active
        sheet.title = "Compliance Matrix"
        sheet.append(["Requirement Text", "Category", "Proposal Section", "Risk Level", "Flagged", "Ambiguous", "Source Page", "Notes"])
        for req in rfp.requirements.all():
            sheet.append([req.text, req.category, req.proposal_section, req.risk_level, "Yes" if req.is_flagged else "No", "Yes" if req.is_ambiguous else "No", req.source_page or "", req.notes])

        output = io.BytesIO()
        workbook.save(output)
        output.seek(0)
        response = HttpResponse(
            output.getvalue(),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        response["Content-Disposition"] = f'attachment; filename="{rfp.name.replace(" ", "_")[:50]}_matrix.xlsx"'
        return response


class RFPCSVExportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request, rfp_id: str) -> HttpResponse:
        try:
            rfp = RFP.objects.get(id=rfp_id, user=request.user)
        except RFP.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Requirement Text", "Category", "Proposal Section", "Risk Level", "Flagged", "Ambiguous", "Source Page", "Notes"])
        for req in rfp.requirements.all():
            writer.writerow([req.text, req.category, req.proposal_section, req.risk_level, "Yes" if req.is_flagged else "No", "Yes" if req.is_ambiguous else "No", req.source_page or "", req.notes])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = f'attachment; filename="{rfp.name.replace(" ", "_")[:50]}_matrix.csv"'
        return response


class RFPDashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request, rfp_id: str) -> Response:
        try:
            rfp = RFP.objects.get(id=rfp_id, user=request.user)
        except RFP.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)

        requirements = rfp.requirements.all()
        deadlines = rfp.deadlines.all()
        criteria = rfp.evaluation_criteria.all()

        risk_breakdown = {"Low": 0, "Medium": 0, "High": 0, "Critical": 0}
        category_breakdown: dict[str, int] = {}
        for req in requirements:
            risk_breakdown[req.risk_level] = risk_breakdown.get(req.risk_level, 0) + 1
            category_breakdown[req.category] = category_breakdown.get(req.category, 0) + 1

        return Response(
            {
                "rfp": RFPListSerializer(rfp).data,
                "stats": {
                    "total_requirements": requirements.count(),
                    "high_risk_count": requirements.filter(risk_level__in=["High", "Critical"]).count(),
                    "flagged_count": requirements.filter(is_flagged=True).count(),
                    "ambiguous_count": requirements.filter(is_ambiguous=True).count(),
                    "deadline_count": deadlines.count(),
                },
                "risk_breakdown": risk_breakdown,
                "category_breakdown": category_breakdown,
                "deadlines": DeadlineSerializer(deadlines, many=True).data,
                "evaluation_criteria": EvaluationCriteriaSerializer(criteria, many=True).data,
                "flagged_requirements": RequirementSerializer(requirements.filter(is_flagged=True), many=True).data,
            }
        )


class RFPOutlineView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request, rfp_id: str) -> Response:
        try:
            rfp = RFP.objects.get(id=rfp_id, user=request.user)
        except RFP.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)

        checklist_items = rfp.checklist_items.all()
        total = checklist_items.count()
        completed = checklist_items.filter(is_complete=True).count()
        return Response(
            {
                "rfp": RFPDetailSerializer(rfp).data,
                "sections": ProposalSectionSerializer(rfp.sections.all(), many=True).data,
                "checklist_progress": {
                    "total": total,
                    "completed": completed,
                    "percent": round((completed / total) * 100) if total else 0,
                },
            }
        )


class RFPVoiceSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request: Request, rfp_id: str) -> Response:
        try:
            rfp = RFP.objects.get(id=rfp_id, user=request.user)
        except RFP.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)

        voice_summary = synthesize_voice_summary(rfp)
        payload = VoiceSummarySerializer(voice_summary).data
        return Response(payload)


class ChecklistListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request, rfp_id: str) -> Response:
        try:
            rfp = RFP.objects.get(id=rfp_id, user=request.user)
        except RFP.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return Response(ChecklistItemSerializer(rfp.checklist_items.all(), many=True).data)


class ChecklistItemUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request: Request, rfp_id: str, item_id: str) -> Response:
        try:
            item = ChecklistItem.objects.get(id=item_id, rfp__id=rfp_id, rfp__user=request.user)
        except ChecklistItem.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)
        serializer = ChecklistItemUpdateSerializer(item, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(ChecklistItemSerializer(item).data)
