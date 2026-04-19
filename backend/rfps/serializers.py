from __future__ import annotations

import datetime

from rest_framework import serializers

from rfps.models import ChecklistItem, Deadline, EvaluationCriteria, ProposalSection, RFP, Requirement


class RFPListSerializer(serializers.ModelSerializer):
    requirement_count = serializers.SerializerMethodField()
    high_risk_count = serializers.SerializerMethodField()
    deadline_count = serializers.SerializerMethodField()

    class Meta:
        model = RFP
        fields = [
            "id",
            "name",
            "filename",
            "status",
            "solicitation_number",
            "agency",
            "due_date",
            "error_message",
            "warning_message",
            "is_mocked",
            "created_at",
            "updated_at",
            "requirement_count",
            "high_risk_count",
            "deadline_count",
        ]

    def get_requirement_count(self, obj: RFP) -> int:
        return obj.requirements.count()

    def get_high_risk_count(self, obj: RFP) -> int:
        return obj.requirements.filter(risk_level__in=["High", "Critical"]).count()

    def get_deadline_count(self, obj: RFP) -> int:
        return obj.deadlines.count()


class RFPDetailSerializer(serializers.ModelSerializer):
    class Meta:
        model = RFP
        fields = [
            "id",
            "name",
            "filename",
            "status",
            "solicitation_number",
            "agency",
            "due_date",
            "error_message",
            "warning_message",
            "is_mocked",
            "created_at",
            "updated_at",
        ]


class RequirementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Requirement
        fields = [
            "id",
            "text",
            "category",
            "proposal_section",
            "risk_level",
            "is_flagged",
            "is_ambiguous",
            "source_page",
            "source_heading",
            "source_excerpt",
            "extraction_reason",
            "notes",
        ]


class RequirementUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Requirement
        fields = ["proposal_section", "risk_level", "is_flagged", "notes"]


class DeadlineSerializer(serializers.ModelSerializer):
    days_remaining = serializers.SerializerMethodField()

    class Meta:
        model = Deadline
        fields = ["id", "description", "date", "deadline_type", "days_remaining"]

    def get_days_remaining(self, obj: Deadline) -> int | None:
        if obj.date is None:
            return None
        return (obj.date - datetime.date.today()).days


class EvaluationCriteriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = EvaluationCriteria
        fields = ["id", "factor", "weight", "description"]


class ProposalSectionSerializer(serializers.ModelSerializer):
    requirements = RequirementSerializer(many=True, read_only=True)

    class Meta:
        model = ProposalSection
        fields = ["id", "section_number", "title", "description", "requirements", "order"]


class ChecklistItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChecklistItem
        fields = ["id", "text", "section", "is_complete", "order"]


class ChecklistItemUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChecklistItem
        fields = ["is_complete"]


class VoiceSummarySerializer(serializers.Serializer):
    script = serializers.CharField()
    audio_url = serializers.CharField(allow_null=True)
    is_mocked = serializers.BooleanField()
    warning_message = serializers.CharField()
    provider = serializers.CharField()
    generated_at = serializers.DateTimeField()
