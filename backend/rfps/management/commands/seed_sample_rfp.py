from __future__ import annotations

from pathlib import Path

from django.core.files import File
from django.core.management.base import BaseCommand

from accounts.models import User
from rfps.models import RFP
from rfps.processing import schedule_rfp_processing
from rfps.types import RFPStatus


class Command(BaseCommand):
    help = "Seed a sample RFP for demo use"

    def handle(self, *args, **options) -> None:
        user, _ = User.objects.get_or_create(
            email="demo@proposalmatrix.local",
            defaults={"first_name": "Demo", "last_name": "User", "is_active": True},
        )

        if RFP.objects.filter(user=user, solicitation_number="SBA-2026-RFQ-001").exists():
            self.stdout.write(self.style.WARNING("Sample RFP already exists."))
            return

        sample_pdf_path = Path(__file__).resolve().parents[3] / "media" / "rfps" / "Momentum_SampleRFP.pdf"
        with sample_pdf_path.open("rb") as sample_pdf:
            rfp = RFP.objects.create(
                user=user,
                name="SBA Consultant Services RFQ",
                filename="Momentum_SampleRFP.pdf",
                status=RFPStatus.UPLOADED,
                pdf_file=File(sample_pdf, name="rfps/Momentum_SampleRFP.pdf"),
            )
        schedule_rfp_processing(str(rfp.id))
        rfp.refresh_from_db()
        self.stdout.write(self.style.SUCCESS(f"Seeded sample RFP: {rfp.name}"))
