from __future__ import annotations

import re
from dataclasses import dataclass
from typing import TYPE_CHECKING

from rfps.date_utils import to_iso_date
from rfps.types import DeadlineType, RequirementCategory, RiskLevel

if TYPE_CHECKING:
    from rfps.service import (
        ExtractedCriteria,
        ExtractedData,
        ExtractedDeadline,
        ExtractedRequirement,
        ExtractedSection,
    )


@dataclass(frozen=True)
class ExtractionResult:
    data: "ExtractedData"
    is_mocked: bool
    warning_message: str


MONTH_PATTERN = (
    r"(?:January|February|March|April|May|June|July|August|September|October|"
    r"November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)"
)
DATE_RE = re.compile(
    rf"(?P<date>{MONTH_PATTERN}\s+\d{{1,2}},\s+\d{{4}}|\d{{1,2}}/\d{{1,2}}/\d{{2,4}})",
    re.IGNORECASE,
)
SOLICITATION_RE = re.compile(
    r"(?:Solicitation|RFQ|RFP|Notice)\s*(?:No\.?|Number|#)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-/]+)",
    re.IGNORECASE,
)
PAGE_RE = re.compile(r"^\[Page (?P<page>\d+)\]$")


class ActualExtractionProvider:
    name = "actual"

    def extract(self, raw_text: str) -> ExtractionResult:
        from rfps.service import (
            ExtractedCriteria,
            ExtractedData,
            ExtractedDeadline,
            ExtractedRequirement,
            ExtractedSection,
        )

        pages = split_pages(raw_text)
        lines = collect_lines(pages)
        requirements = build_requirements(lines, ExtractedRequirement)
        deadlines = build_deadlines(lines, ExtractedDeadline)
        criteria = build_criteria(lines, ExtractedCriteria)
        sections = build_sections(requirements, ExtractedSection)

        data = ExtractedData(
            solicitation_number=find_solicitation_number(lines),
            agency=find_agency(lines),
            due_date=find_due_date(deadlines),
            requirements=requirements,
            deadlines=deadlines,
            evaluation_criteria=criteria,
            proposal_sections=sections,
        )
        return ExtractionResult(data=data, is_mocked=False, warning_message="")


def get_extraction_provider() -> ActualExtractionProvider:
    return ActualExtractionProvider()


def split_pages(raw_text: str) -> list[tuple[int | None, str]]:
    if not raw_text.strip():
        return [(None, "")]

    pages: list[tuple[int | None, str]] = []
    current_page: int | None = None
    current_lines: list[str] = []

    for line in raw_text.splitlines():
        match = PAGE_RE.match(line.strip())
        if match:
            if current_lines or current_page is not None:
                pages.append((current_page, "\n".join(current_lines).strip()))
            current_page = int(match.group("page"))
            current_lines = []
            continue
        current_lines.append(line)

    if current_lines or current_page is not None:
        pages.append((current_page, "\n".join(current_lines).strip()))

    return pages or [(None, raw_text)]


def collect_lines(pages: list[tuple[int | None, str]]) -> list[tuple[int | None, str]]:
    lines: list[tuple[int | None, str]] = []
    for page_number, page_text in pages:
        for raw_line in page_text.splitlines():
            line = " ".join(raw_line.split())
            if line:
                lines.append((page_number, line))
    return lines


def find_solicitation_number(lines: list[tuple[int | None, str]]) -> str:
    for _, line in lines[:80]:
        match = SOLICITATION_RE.search(line)
        if match:
            return match.group(1).strip()
    return ""


def find_agency(lines: list[tuple[int | None, str]]) -> str:
    agency_terms = ("department", "administration", "agency", "office", "bureau")
    for _, line in lines[:80]:
        lowered = line.lower()
        if any(term in lowered for term in agency_terms) and len(line) <= 120:
            return line.strip(":- ")
    return ""


def find_due_date(deadlines: list["ExtractedDeadline"]) -> str | None:
    for deadline in deadlines:
        if deadline.deadline_type == DeadlineType.SUBMISSION and deadline.date:
            return deadline.date
    for deadline in deadlines:
        if deadline.date:
            return deadline.date
    return None


def build_requirements(
    lines: list[tuple[int | None, str]],
    requirement_cls: type["ExtractedRequirement"],
) -> list["ExtractedRequirement"]:
    requirements: list["ExtractedRequirement"] = []
    seen: set[str] = set()
    current_heading = ""

    for page_number, line in lines:
        if is_heading(line):
            current_heading = line.strip(":- ")
            continue
        if not is_requirement_candidate(line):
            continue

        normalized = normalize_requirement_text(line)
        dedupe_key = normalized.lower()
        if dedupe_key in seen:
            continue
        seen.add(dedupe_key)

        category = detect_category(normalized)
        proposal_section = infer_section(normalized, category)
        risk_level = infer_risk(normalized, category)
        is_ambiguous = any(token in normalized.lower() for token in ("if applicable", "as needed", "as appropriate"))
        requirements.append(
            requirement_cls(
                text=normalized,
                category=category,
                proposal_section=proposal_section,
                risk_level=risk_level,
                is_ambiguous=is_ambiguous,
                source_page=page_number,
                source_heading=current_heading,
                source_excerpt=line[:500],
                extraction_reason=build_extraction_reason(normalized, category, risk_level, is_ambiguous),
            )
        )
        if len(requirements) >= 40:
            break

    return requirements[:12] if requirements else [
        requirement_cls(
            text="Proposal text was extracted, but no structured requirement sentence was confidently identified.",
            category=RequirementCategory.OTHER,
            proposal_section="General Requirements",
            risk_level=RiskLevel.MEDIUM,
            is_ambiguous=True,
            source_page=lines[0][0] if lines else None,
            source_heading="",
            source_excerpt=lines[0][1][:500] if lines else "",
            extraction_reason="No clause-level requirement trigger was detected, so a fallback requirement was created to preserve traceability.",
        )
    ]


def build_deadlines(
    lines: list[tuple[int | None, str]],
    deadline_cls: type["ExtractedDeadline"],
) -> list["ExtractedDeadline"]:
    deadlines: list["ExtractedDeadline"] = []
    seen: set[tuple[str, str | None]] = set()

    for _, line in lines:
        match = DATE_RE.search(line)
        if not match:
            continue
        iso_date = to_iso_date(match.group("date"))
        if not iso_date:
            continue
        deadline_type = infer_deadline_type(line)
        description = build_deadline_description(line, deadline_type)
        key = (description.lower(), iso_date)
        if key in seen:
            continue
        seen.add(key)
        deadlines.append(
            deadline_cls(
                description=description,
                date=iso_date,
                deadline_type=deadline_type,
            )
        )
        if len(deadlines) >= 8:
            break

    return deadlines


def build_criteria(
    lines: list[tuple[int | None, str]],
    criteria_cls: type["ExtractedCriteria"],
) -> list["ExtractedCriteria"]:
    criteria: list["ExtractedCriteria"] = []
    seen: set[str] = set()
    for _, line in lines:
        if "%" not in line and "evaluation" not in line.lower():
            continue
        factor = infer_factor(line)
        if not factor or factor.lower() in seen:
            continue
        seen.add(factor.lower())
        weight_match = re.search(r"(\d{1,3}\s*%)", line)
        criteria.append(
            criteria_cls(
                factor=factor,
                weight=weight_match.group(1).replace(" ", "") if weight_match else "",
                description=line.strip(),
            )
        )
        if len(criteria) >= 6:
            break
    return criteria


def build_sections(
    requirements: list["ExtractedRequirement"],
    section_cls: type["ExtractedSection"],
) -> list["ExtractedSection"]:
    grouped: dict[str, list[int]] = {}
    for index, requirement in enumerate(requirements):
        grouped.setdefault(requirement.proposal_section or "General Requirements", []).append(index)

    sections: list["ExtractedSection"] = []
    for order, (title, indices) in enumerate(grouped.items(), start=1):
        sections.append(
            section_cls(
                number=str(order),
                title=title,
                description=f"Auto-generated section based on extracted document requirements for {title.lower()}.",
                requirement_indices=indices,
                checklist_items=build_checklist_items(title, requirements, indices),
            )
        )
    return sections


def build_checklist_items(
    title: str,
    requirements: list["ExtractedRequirement"],
    indices: list[int],
) -> list[str]:
    items = [f"Review extracted requirements for {title.lower()}."]
    for index in indices[:2]:
        items.append(shorten_checklist(requirements[index].text))
    return items[:3]


def shorten_checklist(text: str) -> str:
    if len(text) <= 90:
        return text
    return text[:87].rstrip() + "..."


def is_requirement_candidate(line: str) -> bool:
    lowered = line.lower()
    if len(line) < 30 or len(line) > 300:
        return False
    if lowered.startswith(("page ", "section ", "appendix ", "table of contents")):
        return False
    triggers = (
        " shall ",
        " must ",
        " required ",
        " proposal must ",
        " contractor must ",
        " offeror shall ",
        " submit ",
        " provide ",
        " include ",
        " maintain ",
        " comply ",
    )
    return any(trigger in f" {lowered} " for trigger in triggers)


def is_heading(line: str) -> bool:
    stripped = line.strip()
    if len(stripped) < 4 or len(stripped) > 120:
        return False
    if stripped.endswith((".", ";")):
        return False
    uppercase_ratio = sum(1 for char in stripped if char.isupper()) / max(
        1, sum(1 for char in stripped if char.isalpha())
    )
    return uppercase_ratio > 0.6 or stripped.lower().startswith(
        ("section ", "part ", "volume ", "tab ")
    )


def normalize_requirement_text(line: str) -> str:
    cleaned = line.strip("•- \t")
    cleaned = re.sub(r"\s+", " ", cleaned)
    if not cleaned.endswith((".", ";")):
        cleaned += "."
    return cleaned


def build_extraction_reason(
    text: str,
    category: str,
    risk_level: str,
    is_ambiguous: bool,
) -> str:
    reasons = [f"Matched {category} category keywords."]
    reasons.append(f"Assigned {risk_level} risk based on clause language.")
    if is_ambiguous:
        reasons.append("Marked ambiguous because the clause uses conditional or open-ended wording.")
    else:
        reasons.append("Clause contains a direct compliance or submission obligation.")
    return " ".join(reasons)


def detect_category(text: str) -> str:
    lowered = text.lower()
    if "cmmc" in lowered:
        return RequirementCategory.CMMC
    if "dfars" in lowered or "252.204" in lowered:
        return RequirementCategory.DFARS
    if "itar" in lowered or "export-controlled" in lowered or "ear " in f"{lowered} ":
        return RequirementCategory.ITAR
    if "nist" in lowered or "800-171" in lowered:
        return RequirementCategory.NIST
    if "far" in lowered or "sam.gov" in lowered or "federal acquisition" in lowered:
        return RequirementCategory.FAR
    return RequirementCategory.OTHER


def infer_section(text: str, category: str) -> str:
    lowered = text.lower()
    if any(token in lowered for token in ("technical", "approach", "solution", "methodology")):
        return "Technical Approach"
    if any(token in lowered for token in ("resume", "personnel", "staff", "management", "organizational chart")):
        return "Management Plan"
    if any(token in lowered for token in ("past performance", "experience", "reference")):
        return "Past Performance"
    if any(token in lowered for token in ("price", "cost", "labor", "overhead", "g&a")):
        return "Price / Cost Volume"
    if category in {
        RequirementCategory.CMMC,
        RequirementCategory.DFARS,
        RequirementCategory.ITAR,
        RequirementCategory.NIST,
    } or any(token in lowered for token in ("security", "compliance", "clearance", "safeguard", "control")):
        return "Security & Compliance"
    if any(token in lowered for token in ("insurance", "certification", "attachment", "form")):
        return "Attachments & Certifications"
    return "General Requirements"


def infer_risk(text: str, category: str) -> str:
    lowered = text.lower()
    critical_tokens = ("shall", "must", "required", "mandatory", "certification", "clearance")
    if category in {
        RequirementCategory.CMMC,
        RequirementCategory.DFARS,
        RequirementCategory.ITAR,
        RequirementCategory.NIST,
    } and any(token in lowered for token in critical_tokens):
        return RiskLevel.CRITICAL
    if any(token in lowered for token in ("deadline", "due", "submission", "sam.gov", "insurance", "security")):
        return RiskLevel.HIGH
    if any(token in lowered for token in ("include", "provide", "submit", "describe")):
        return RiskLevel.MEDIUM
    return RiskLevel.LOW


def infer_deadline_type(line: str) -> str:
    lowered = line.lower()
    if "question" in lowered or "q&a" in lowered:
        return DeadlineType.QA
    if "site visit" in lowered:
        return DeadlineType.SITE_VISIT
    if "amendment" in lowered:
        return DeadlineType.AMENDMENT
    if any(token in lowered for token in ("proposal", "submission", "due date", "closing date")):
        return DeadlineType.SUBMISSION
    return DeadlineType.OTHER


def build_deadline_description(line: str, deadline_type: str) -> str:
    if deadline_type != DeadlineType.OTHER:
        return deadline_type
    return line[:120]


def infer_factor(line: str) -> str:
    candidates = (
        "Technical Approach",
        "Past Performance",
        "Price / Cost",
        "Key Personnel",
        "Management Plan",
        "Compliance",
    )
    lowered = line.lower()
    for candidate in candidates:
        if candidate.lower().replace(" / ", " ") in lowered or candidate.lower() in lowered:
            return candidate
    if ":" in line:
        return line.split(":", 1)[0][:80].strip()
    return ""
