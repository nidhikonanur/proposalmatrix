from __future__ import annotations

import os

import pytest

from accounts.tests.helpers import create_user
from rfps.models import RFP
from rfps.processing import get_processing_mode, schedule_rfp_processing
from rfps.types import RFPStatus


@pytest.mark.django_db
def test_schedule_rfp_processing_runs_inline_by_default(settings, tmp_path) -> None:
    settings.MEDIA_ROOT = tmp_path
    user = create_user(email="processor@example.com")
    rfp = RFP.objects.create(
        user=user,
        name="Inline RFP",
        filename="inline.pdf",
        status=RFPStatus.UPLOADED,
    )

    os.environ.pop("RFP_PROCESSING_MODE", None)

    mode = schedule_rfp_processing(str(rfp.id))

    rfp.refresh_from_db()
    assert mode == "inline"
    assert rfp.status == RFPStatus.ANALYZED
    assert rfp.is_mocked is False
    assert rfp.requirements.exists()


def test_invalid_processing_mode_falls_back_to_inline(monkeypatch) -> None:
    monkeypatch.setenv("RFP_PROCESSING_MODE", "queue")
    assert get_processing_mode() == "inline"
