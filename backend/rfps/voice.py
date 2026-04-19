from __future__ import annotations

import datetime
import logging
import os
import re
from dataclasses import dataclass
from pathlib import Path

import requests
from django.conf import settings

from rfps.models import RFP

logger = logging.getLogger(__name__)

VOICE_SUMMARY_MAX_DEADLINES = 3
VOICE_SUMMARY_MAX_RISKS = 3
ELEVENLABS_API_URL = "https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
ELEVENLABS_MODEL_ID = "eleven_multilingual_v2"
USELESS_SOLICITATION_VALUES = {"", "n/a", "na", "none", "unknown", "is"}


@dataclass
class VoiceSummaryResult:
    script: str
    audio_url: str | None
    is_mocked: bool
    warning_message: str
    provider: str
    generated_at: datetime.datetime


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or "rfp"


def _format_date(value: datetime.date | None) -> str:
    if value is None:
        return "an unspecified date"
    return value.strftime("%B %-d, %Y")


def _clean_requirement_text(text: str) -> str:
    cleaned = re.sub(r"\s+", " ", text).strip().rstrip(".")
    if ":" in cleaned:
        prefix, suffix = cleaned.split(":", 1)
        if len(prefix.split()) <= 4 and suffix.strip():
            cleaned = suffix.strip().rstrip(".")
    return cleaned[:220]


def _valid_solicitation_number(value: str) -> bool:
    return value.strip().lower() not in USELESS_SOLICITATION_VALUES


def _join_with_and(items: list[str]) -> str:
    if not items:
        return ""
    if len(items) == 1:
        return items[0]
    if len(items) == 2:
        return f"{items[0]} and {items[1]}"
    return f"{', '.join(items[:-1])}, and {items[-1]}"


def _summarize_risks(requirements) -> str:
    high_risk = [req for req in requirements if req.risk_level in {"High", "Critical"}][:VOICE_SUMMARY_MAX_RISKS]
    if not high_risk:
        return ""

    section_names = [req.proposal_section for req in high_risk if req.proposal_section]
    unique_sections = list(dict.fromkeys(section_names))[:2]
    highlights = [_clean_requirement_text(req.text).lower() for req in high_risk]

    intro = "The main risk areas"
    if unique_sections:
        intro += f" are in {_join_with_and(unique_sections)}"
    intro += "."

    return f"{intro} Focus first on {_join_with_and(highlights)}."


def _summarize_deadlines(deadlines) -> str:
    dated = [deadline for deadline in deadlines if deadline.date is not None][:VOICE_SUMMARY_MAX_DEADLINES]
    if not dated:
        return ""
    items = [f"{deadline.description} on {_format_date(deadline.date)}" for deadline in dated]
    return f"Key dates to watch are {_join_with_and(items)}."


def _summarize_sections(sections) -> str:
    if not sections:
        return ""
    top_sections = [section.title for section in sections[:3]]
    return f"Proposal drafting should begin with {_join_with_and(top_sections)}."


def build_voice_summary_script(rfp: RFP) -> str:
    requirements = list(rfp.requirements.order_by("-is_flagged", "-updated_at", "category"))
    deadlines = [deadline for deadline in rfp.deadlines.order_by("date") if deadline.date is not None]
    sections = list(rfp.sections.order_by("order", "section_number"))

    intro_bits = [f"Here is your ProposalMatrix briefing for {rfp.name}."]
    if rfp.agency:
        intro_bits.append(f"This opportunity comes from {rfp.agency}.")
    if rfp.solicitation_number and _valid_solicitation_number(rfp.solicitation_number):
        intro_bits.append(f"Solicitation number {rfp.solicitation_number}.")
    if rfp.due_date:
        intro_bits.append(f"The proposal is due {_format_date(rfp.due_date)}.")

    risk_line = _summarize_risks(requirements)
    if not risk_line:
        if requirements:
            risk_line = f"The top extracted requirement is {_clean_requirement_text(requirements[0].text).lower()}."
        else:
            risk_line = "No requirements have been extracted yet, so this briefing is based on limited data."

    deadline_line = _summarize_deadlines(deadlines)
    section_line = _summarize_sections(sections)

    next_action_parts = []
    if risk_line and "limited data" not in risk_line:
        next_action_parts.append("assign owners to the highest-risk items")
    if deadlines:
        next_action_parts.append("lock the upcoming dates into the proposal calendar")
    if sections:
        next_action_parts.append("start the first outline pass")
    next_actions = (
        "Recommended next steps: " + ", ".join(next_action_parts) + "."
        if next_action_parts
        else "Recommended next step: review the uploaded RFP and trigger extraction again if needed."
    )

    script = " ".join(
        part
        for part in [
            " ".join(intro_bits),
            risk_line,
            deadline_line,
            section_line,
            next_actions,
        ]
        if part
    )
    return re.sub(r"\s+", " ", script).strip()


def _voice_enabled() -> bool:
    return os.getenv("VOICE_AI_ENABLED", "true").strip().lower() not in {"0", "false", "off", "no"}


def _write_audio_file(rfp: RFP, audio_bytes: bytes, generated_at: datetime.datetime) -> str:
    target_dir = Path(settings.MEDIA_ROOT) / "voice_summaries"
    target_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{_slugify(rfp.name)}-{rfp.id}-{generated_at.strftime('%Y%m%d%H%M%S')}.mp3"
    target_path = target_dir / filename
    target_path.write_bytes(audio_bytes)
    return f"{settings.MEDIA_URL}voice_summaries/{filename}"


def synthesize_voice_summary(rfp: RFP) -> VoiceSummaryResult:
    generated_at = datetime.datetime.now(datetime.timezone.utc)
    script = build_voice_summary_script(rfp)
    api_key = os.getenv("ELEVENLABS_API_KEY", "").strip()
    voice_id = os.getenv("ELEVENLABS_VOICE_ID", "").strip()

    if not _voice_enabled():
        return VoiceSummaryResult(
            script=script,
            audio_url=None,
            is_mocked=True,
            warning_message="Voice summaries are disabled. Transcript generated without audio.",
            provider="disabled",
            generated_at=generated_at,
        )

    if not api_key or not voice_id:
        return VoiceSummaryResult(
            script=script,
            audio_url=None,
            is_mocked=True,
            warning_message="ElevenLabs is not configured. Transcript generated without audio.",
            provider="fallback",
            generated_at=generated_at,
        )

    try:
        response = requests.post(
            ELEVENLABS_API_URL.format(voice_id=voice_id),
            headers={
                "xi-api-key": api_key,
                "Accept": "audio/mpeg",
                "Content-Type": "application/json",
            },
            json={
                "text": script,
                "model_id": ELEVENLABS_MODEL_ID,
                "voice_settings": {
                    "stability": 0.45,
                    "similarity_boost": 0.75,
                    "style": 0.3,
                    "use_speaker_boost": True,
                },
            },
            timeout=30,
        )
        response.raise_for_status()
    except requests.RequestException as exc:
        logger.warning("ElevenLabs synthesis failed for RFP %s: %s", rfp.id, exc)
        return VoiceSummaryResult(
            script=script,
            audio_url=None,
            is_mocked=True,
            warning_message="Audio generation is temporarily unavailable. Transcript generated without audio.",
            provider="fallback",
            generated_at=generated_at,
        )

    return VoiceSummaryResult(
        script=script,
        audio_url=_write_audio_file(rfp, response.content, generated_at),
        is_mocked=False,
        warning_message="",
        provider="elevenlabs",
        generated_at=generated_at,
    )
