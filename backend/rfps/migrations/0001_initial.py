from __future__ import annotations

import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]

    operations = [
        migrations.CreateModel(
            name="RFP",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("name", models.CharField(max_length=500)),
                ("filename", models.CharField(max_length=500)),
                ("pdf_file", models.FileField(blank=True, upload_to="rfps/")),
                ("status", models.CharField(choices=[("uploaded", "Uploaded"), ("processing", "Processing"), ("analyzed", "Analyzed"), ("error", "Error")], default="uploaded", max_length=20)),
                ("raw_text", models.TextField(blank=True)),
                ("solicitation_number", models.CharField(blank=True, max_length=200)),
                ("agency", models.CharField(blank=True, max_length=500)),
                ("due_date", models.DateField(blank=True, null=True)),
                ("error_message", models.TextField(blank=True)),
                ("warning_message", models.TextField(blank=True)),
                ("is_mocked", models.BooleanField(default=False)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="rfps", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-created_at"]},
        ),
        migrations.CreateModel(
            name="Requirement",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("text", models.TextField()),
                ("category", models.CharField(choices=[("CMMC", "CMMC"), ("FAR", "FAR"), ("DFARS", "DFARS"), ("ITAR", "ITAR"), ("NIST", "NIST"), ("Other", "Other")], default="Other", max_length=20)),
                ("proposal_section", models.CharField(blank=True, max_length=300)),
                ("risk_level", models.CharField(choices=[("Low", "Low"), ("Medium", "Medium"), ("High", "High"), ("Critical", "Critical")], default="Medium", max_length=20)),
                ("is_flagged", models.BooleanField(default=False)),
                ("is_ambiguous", models.BooleanField(default=False)),
                ("source_page", models.IntegerField(blank=True, null=True)),
                ("notes", models.TextField(blank=True)),
                ("rfp", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="requirements", to="rfps.rfp")),
            ],
        ),
        migrations.CreateModel(
            name="Deadline",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("description", models.CharField(max_length=500)),
                ("date", models.DateField(blank=True, null=True)),
                ("deadline_type", models.CharField(choices=[("Submission", "Submission"), ("Q&A", "Q&A"), ("Site Visit", "Site Visit"), ("Amendment", "Amendment"), ("Other", "Other")], default="Other", max_length=50)),
                ("rfp", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="deadlines", to="rfps.rfp")),
            ],
        ),
        migrations.CreateModel(
            name="EvaluationCriteria",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("factor", models.CharField(max_length=300)),
                ("weight", models.CharField(blank=True, max_length=100)),
                ("description", models.TextField(blank=True)),
                ("rfp", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="evaluation_criteria", to="rfps.rfp")),
            ],
        ),
        migrations.CreateModel(
            name="ProposalSection",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("section_number", models.CharField(max_length=20)),
                ("title", models.CharField(max_length=300)),
                ("description", models.TextField(blank=True)),
                ("order", models.IntegerField(default=0)),
                ("requirements", models.ManyToManyField(blank=True, to="rfps.requirement")),
                ("rfp", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="sections", to="rfps.rfp")),
            ],
        ),
        migrations.CreateModel(
            name="ChecklistItem",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("text", models.TextField()),
                ("section", models.CharField(blank=True, max_length=300)),
                ("is_complete", models.BooleanField(default=False)),
                ("order", models.IntegerField(default=0)),
                ("rfp", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="checklist_items", to="rfps.rfp")),
            ],
        ),
    ]
