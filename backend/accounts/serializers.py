from __future__ import annotations

from rest_framework import serializers

from accounts.models import BillingProfile, User


class BillingProfileSerializer(serializers.ModelSerializer):
    is_active = serializers.ReadOnlyField()

    class Meta:
        model = BillingProfile
        fields = [
            "plan_name",
            "subscription_status",
            "stripe_customer_id",
            "stripe_subscription_id",
            "current_period_end",
            "seats",
            "is_active",
        ]


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField()
    billing_profile = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "picture",
            "is_active",
            "created_at",
            "updated_at",
            "billing_profile",
        ]

    def get_billing_profile(self, obj: User):
        profile = getattr(obj, "billing_profile", None)
        if profile is None:
            return None
        return BillingProfileSerializer(profile).data
