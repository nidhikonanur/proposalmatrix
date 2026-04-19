from __future__ import annotations

from django.db import models

from rfps.types import DeadlineType, RequirementCategory, RFPStatus, RiskLevel
from shared.models import BaseModel


class RFP(BaseModel):
    user = models.ForeignKey("accounts.User", on_delete=models.CASCADE, related_name="rfps")
    name = models.CharField(max_length=500)
    filename = models.CharField(max_length=500)
    pdf_file = models.FileField(upload_to="rfps/", blank=True)
    status = models.CharField(max_length=20, choices=RFPStatus.choices, default=RFPStatus.UPLOADED)
    raw_text = models.TextField(blank=True)
    solicitation_number = models.CharField(max_length=200, blank=True)
    agency = models.CharField(max_length=500, blank=True)
    due_date = models.DateField(null=True, blank=True)
    error_message = models.TextField(blank=True)
    warning_message = models.TextField(blank=True)
    is_mocked = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]


class Requirement(BaseModel):
    rfp = models.ForeignKey(RFP, on_delete=models.CASCADE, related_name="requirements")
    text = models.TextField()
    category = models.CharField(
        max_length=20, choices=RequirementCategory.choices, default=RequirementCategory.OTHER
    )
    proposal_section = models.CharField(max_length=300, blank=True)
    risk_level = models.CharField(max_length=20, choices=RiskLevel.choices, default=RiskLevel.MEDIUM)
    is_flagged = models.BooleanField(default=False)
    is_ambiguous = models.BooleanField(default=False)
    source_page = models.IntegerField(null=True, blank=True)
    source_heading = models.CharField(max_length=300, blank=True)
    source_excerpt = models.TextField(blank=True)
    extraction_reason = models.TextField(blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["category", "risk_level", "created_at"]


class Deadline(BaseModel):
    rfp = models.ForeignKey(RFP, on_delete=models.CASCADE, related_name="deadlines")
    description = models.CharField(max_length=500)
    date = models.DateField(null=True, blank=True)
    deadline_type = models.CharField(max_length=50, choices=DeadlineType.choices, default=DeadlineType.OTHER)

    class Meta:
        ordering = ["date", "created_at"]


class EvaluationCriteria(BaseModel):
    rfp = models.ForeignKey(RFP, on_delete=models.CASCADE, related_name="evaluation_criteria")
    factor = models.CharField(max_length=300)
    weight = models.CharField(max_length=100, blank=True)
    description = models.TextField(blank=True)


class ProposalSection(BaseModel):
    rfp = models.ForeignKey(RFP, on_delete=models.CASCADE, related_name="sections")
    section_number = models.CharField(max_length=20)
    title = models.CharField(max_length=300)
    description = models.TextField(blank=True)
    requirements = models.ManyToManyField(Requirement, blank=True)
    order = models.IntegerField(default=0)

    class Meta:
        ordering = ["order", "section_number"]


class ChecklistItem(BaseModel):
    rfp = models.ForeignKey(RFP, on_delete=models.CASCADE, related_name="checklist_items")
    text = models.TextField()
    section = models.CharField(max_length=300, blank=True)
    is_complete = models.BooleanField(default=False)
    order = models.IntegerField(default=0)

    class Meta:
        ordering = ["section", "order", "created_at"]
