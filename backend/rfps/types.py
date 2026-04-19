from __future__ import annotations

from django.db import models


class RFPStatus(models.TextChoices):
    UPLOADED = "uploaded", "Uploaded"
    PROCESSING = "processing", "Processing"
    ANALYZED = "analyzed", "Analyzed"
    ERROR = "error", "Error"


class RequirementCategory(models.TextChoices):
    CMMC = "CMMC", "CMMC"
    FAR = "FAR", "FAR"
    DFARS = "DFARS", "DFARS"
    ITAR = "ITAR", "ITAR"
    NIST = "NIST", "NIST"
    OTHER = "Other", "Other"


class RiskLevel(models.TextChoices):
    LOW = "Low", "Low"
    MEDIUM = "Medium", "Medium"
    HIGH = "High", "High"
    CRITICAL = "Critical", "Critical"


class DeadlineType(models.TextChoices):
    SUBMISSION = "Submission", "Submission"
    QA = "Q&A", "Q&A"
    SITE_VISIT = "Site Visit", "Site Visit"
    AMENDMENT = "Amendment", "Amendment"
    OTHER = "Other", "Other"
