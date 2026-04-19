from __future__ import annotations

import datetime
import logging
from dataclasses import dataclass, field

import pdfplumber

from rfps.pipeline import get_extraction_provider
from rfps.types import RFPStatus

logger = logging.getLogger(__name__)


@dataclass
class ExtractedRequirement:
    text: str
    category: str
    proposal_section: str
    risk_level: str
    is_ambiguous: bool = False
    source_page: int | None = None
    source_heading: str = ""
    source_excerpt: str = ""
    extraction_reason: str = ""


@dataclass
class ExtractedDeadline:
    description: str
    date: str | None
    deadline_type: str


@dataclass
class ExtractedCriteria:
    factor: str
    weight: str
    description: str


@dataclass
class ExtractedSection:
    number: str
    title: str
    description: str
    requirement_indices: list[int] = field(default_factory=list)
    checklist_items: list[str] = field(default_factory=list)


@dataclass
class ExtractedData:
    solicitation_number: str
    agency: str
    due_date: str | None
    requirements: list[ExtractedRequirement]
    deadlines: list[ExtractedDeadline]
    evaluation_criteria: list[ExtractedCriteria]
    proposal_sections: list[ExtractedSection]


def extract_pdf_text(pdf_path: str) -> str:
    try:
        pages: list[str] = []
        with pdfplumber.open(pdf_path) as pdf:
            for index, page in enumerate(pdf.pages, start=1):
                text = page.extract_text() or ""
                if text.strip():
                    pages.append(f"[Page {index}]\n{text}")
        return "\n\n".join(pages)[:60000]
    except Exception as exc:  # noqa: BLE001
        logger.warning("PDF extraction failed: %s", exc)
        return ""


def save_extraction_results(
    rfp_id: str,
    data: ExtractedData,
    *,
    is_mocked: bool = False,
    warning_message: str = "",
) -> None:
    from rfps.models import ChecklistItem, Deadline, EvaluationCriteria, ProposalSection, RFP, Requirement

    rfp = RFP.objects.get(id=rfp_id)
    rfp.requirements.all().delete()
    rfp.deadlines.all().delete()
    rfp.evaluation_criteria.all().delete()
    rfp.sections.all().delete()
    rfp.checklist_items.all().delete()
    rfp.solicitation_number = data.solicitation_number
    rfp.agency = data.agency
    rfp.due_date = datetime.date.fromisoformat(data.due_date) if data.due_date else None
    rfp.is_mocked = is_mocked
    rfp.warning_message = warning_message
    rfp.error_message = ""
    rfp.save(update_fields=["solicitation_number", "agency", "due_date", "is_mocked", "warning_message", "error_message"])

    saved_requirements: list[Requirement] = []
    for item in data.requirements:
        saved_requirements.append(
            Requirement.objects.create(
                rfp=rfp,
                text=item.text,
                category=item.category,
                proposal_section=item.proposal_section,
                risk_level=item.risk_level,
                is_flagged=item.risk_level in ("High", "Critical") or item.is_ambiguous,
                is_ambiguous=item.is_ambiguous,
                source_page=item.source_page,
                source_heading=item.source_heading,
                source_excerpt=item.source_excerpt,
                extraction_reason=item.extraction_reason,
            )
        )

    for item in data.deadlines:
        Deadline.objects.create(
            rfp=rfp,
            description=item.description,
            date=datetime.date.fromisoformat(item.date) if item.date else None,
            deadline_type=item.deadline_type,
        )

    for item in data.evaluation_criteria:
        EvaluationCriteria.objects.create(
            rfp=rfp,
            factor=item.factor,
            weight=item.weight,
            description=item.description,
        )

    for order, item in enumerate(data.proposal_sections):
        section = ProposalSection.objects.create(
            rfp=rfp,
            section_number=item.number,
            title=item.title,
            description=item.description,
            order=order,
        )
        for index in item.requirement_indices:
            if 0 <= index < len(saved_requirements):
                section.requirements.add(saved_requirements[index])
        for checklist_order, text in enumerate(item.checklist_items):
            ChecklistItem.objects.create(
                rfp=rfp,
                text=text,
                section=item.title,
                order=checklist_order,
            )


def process_rfp(rfp_id: str) -> None:
    from rfps.models import RFP

    rfp = RFP.objects.get(id=rfp_id)
    try:
        rfp.status = RFPStatus.PROCESSING
        rfp.save(update_fields=["status"])
        if rfp.pdf_file:
            rfp.raw_text = extract_pdf_text(rfp.pdf_file.path)
        else:
            rfp.raw_text = ""
        rfp.save(update_fields=["raw_text"])
        extraction = get_extraction_provider().extract(rfp.raw_text)
        save_extraction_results(
            rfp_id,
            extraction.data,
            is_mocked=extraction.is_mocked,
            warning_message=extraction.warning_message,
        )
        rfp.status = RFPStatus.ANALYZED
        rfp.save(update_fields=["status"])
    except Exception as exc:  # noqa: BLE001
        logger.exception("Unexpected error processing RFP %s", rfp_id)
        rfp.status = RFPStatus.ERROR
        rfp.error_message = str(exc)[:300]
        rfp.save(update_fields=["status", "error_message"])
