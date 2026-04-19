from __future__ import annotations

import os

from django.conf import settings
from django.contrib.auth import get_user_model
from rest_framework.authentication import BaseAuthentication
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError


class JWTCookieAuthentication(JWTAuthentication):
    def authenticate(self, request):
        raw_token = request.COOKIES.get(settings.ACCESS_TOKEN_COOKIE)
        if raw_token is not None:
            try:
                validated_token = self.get_validated_token(raw_token.encode())
            except (InvalidToken, TokenError):
                return None
            return self.get_user(validated_token), validated_token
        return super().authenticate(request)


class DevAutoAuthentication(BaseAuthentication):
    _cached_user = None

    def authenticate(self, request):
        if os.getenv("DEMO_MODE", "true").lower() != "true":
            return None
        if DevAutoAuthentication._cached_user is not None:
            return DevAutoAuthentication._cached_user, None

        user_model = get_user_model()
        user, _ = user_model.objects.get_or_create(
            email=os.getenv("DEV_USER_EMAIL", "dev@localhost"),
            defaults={"is_active": True},
        )
        DevAutoAuthentication._cached_user = user
        return user, None
