from __future__ import annotations

import datetime

import pytest

from accounts.tests.helpers import create_user
from rfps.models import Deadline, ProposalSection, RFP, Requirement
from rfps.types import RFPStatus


def create_voice_ready_rfp(*, user, name: str = "Voice Demo RFP") -> RFP:
    rfp = RFP.objects.create(
        user=user,
        name=name,
        filename="demo.pdf",
        status=RFPStatus.ANALYZED,
        agency="Small Business Administration",
        solicitation_number="SBA-VOICE-001",
        due_date=datetime.date(2026, 5, 15),
    )
    Requirement.objects.create(
        rfp=rfp,
        text="CMMC Level 2 certification is required for all systems handling contract data.",
        category="CMMC",
        proposal_section="Security & Compliance",
        risk_level="Critical",
        is_flagged=True,
    )
    Requirement.objects.create(
        rfp=rfp,
        text="Submit pricing with labor, overhead, and G and A separated by category.",
        category="FAR",
        proposal_section="Price Volume",
        risk_level="High",
        is_flagged=True,
    )
    Deadline.objects.create(
        rfp=rfp,
        description="Final proposal submission",
        date=datetime.date(2026, 5, 15),
        deadline_type="Submission",
    )
    ProposalSection.objects.create(
        rfp=rfp,
        section_number="1",
        title="Executive Summary",
        description="Overview of win themes.",
        order=0,
    )
    return rfp


@pytest.mark.django_db
def test_voice_summary_endpoint_returns_transcript_fallback(authenticated_client, monkeypatch, settings) -> None:
    client, user = authenticated_client
    settings.MEDIA_ROOT = settings.BASE_DIR / "test-media"
    rfp = create_voice_ready_rfp(user=user)
    monkeypatch.delenv("ELEVENLABS_API_KEY", raising=False)
    monkeypatch.delenv("ELEVENLABS_VOICE_ID", raising=False)
    monkeypatch.setenv("VOICE_AI_ENABLED", "true")

    response = client.post(f"/api/rfps/{rfp.id}/voice-summary/")

    assert response.status_code == 200
    assert response.data["audio_url"] is None
    assert response.data["is_mocked"] is True
    assert "ElevenLabs is not configured" in response.data["warning_message"]
    assert "SBA-VOICE-001" in response.data["script"]
    assert "Final proposal submission" in response.data["script"]
    assert "Security & Compliance" in response.data["script"]
    assert "Focus first on" in response.data["script"]
    assert "cmmc level 2 certification" in response.data["script"].lower()


@pytest.mark.django_db
def test_voice_summary_omits_empty_solicitation_phrase(authenticated_client, monkeypatch, settings) -> None:
    client, user = authenticated_client
    settings.MEDIA_ROOT = settings.BASE_DIR / "test-media"
    rfp = create_voice_ready_rfp(user=user)
    rfp.solicitation_number = "is"
    rfp.save(update_fields=["solicitation_number"])
    monkeypatch.delenv("ELEVENLABS_API_KEY", raising=False)
    monkeypatch.delenv("ELEVENLABS_VOICE_ID", raising=False)

    response = client.post(f"/api/rfps/{rfp.id}/voice-summary/")

    assert response.status_code == 200
    assert "Solicitation number is." not in response.data["script"]


@pytest.mark.django_db
def test_voice_summary_endpoint_rejects_other_users(authenticated_client) -> None:
    client, _ = authenticated_client
    other_user = create_user(email="other@example.com")
    rfp = create_voice_ready_rfp(user=other_user)

    response = client.post(f"/api/rfps/{rfp.id}/voice-summary/")

    assert response.status_code == 404


class DummyResponse:
    def __init__(self, content: bytes) -> None:
        self.content = content

    def raise_for_status(self) -> None:
        return None


@pytest.mark.django_db
def test_voice_summary_endpoint_returns_audio_when_configured(
    authenticated_client,
    monkeypatch,
    settings,
    tmp_path,
) -> None:
    client, user = authenticated_client
    settings.MEDIA_ROOT = tmp_path
    rfp = create_voice_ready_rfp(user=user, name="Audio Ready")
    monkeypatch.setenv("VOICE_AI_ENABLED", "true")
    monkeypatch.setenv("ELEVENLABS_API_KEY", "test-key")
    monkeypatch.setenv("ELEVENLABS_VOICE_ID", "voice-123")

    def fake_post(*args, **kwargs):
        return DummyResponse(b"fake-mp3")

    monkeypatch.setattr("rfps.voice.requests.post", fake_post)

    response = client.post(f"/api/rfps/{rfp.id}/voice-summary/")

    assert response.status_code == 200
    assert response.data["audio_url"] is not None
    assert response.data["provider"] == "elevenlabs"
    assert response.data["is_mocked"] is False
    relative_audio_path = response.data["audio_url"].removeprefix(settings.MEDIA_URL)
    assert (tmp_path / relative_audio_path).read_bytes() == b"fake-mp3"
