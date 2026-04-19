from __future__ import annotations

import datetime

from django.conf import settings
from django.contrib.auth import authenticate
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.serializers import CharField, EmailField, Serializer
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import BillingProfile, SubscriptionStatus, User
from accounts.serializers import BillingProfileSerializer, UserSerializer


def ensure_billing_profile(user: User) -> BillingProfile:
    profile, _ = BillingProfile.objects.get_or_create(
        user=user,
        defaults={
            "plan_name": "Starter",
            "subscription_status": SubscriptionStatus.TRIAL,
            "current_period_end": datetime.date.today() + datetime.timedelta(days=14),
        },
    )
    return profile


def build_auth_response(user: User, status_code: int = status.HTTP_200_OK) -> Response:
    refresh = RefreshToken.for_user(user)
    response = Response({"user": UserSerializer(user).data}, status=status_code)
    response.set_cookie(
        settings.ACCESS_TOKEN_COOKIE,
        str(refresh.access_token),
        max_age=settings.ACCESS_TOKEN_COOKIE_MAX_AGE,
        httponly=settings.ACCESS_TOKEN_COOKIE_HTTPONLY,
        secure=settings.ACCESS_TOKEN_COOKIE_SECURE,
        samesite=settings.ACCESS_TOKEN_COOKIE_SAMESITE,
        path=settings.ACCESS_TOKEN_COOKIE_PATH,
    )
    response.set_cookie(
        settings.REFRESH_TOKEN_COOKIE,
        str(refresh),
        max_age=settings.REFRESH_TOKEN_COOKIE_MAX_AGE,
        httponly=settings.REFRESH_TOKEN_COOKIE_HTTPONLY,
        secure=settings.REFRESH_TOKEN_COOKIE_SECURE,
        samesite=settings.REFRESH_TOKEN_COOKIE_SAMESITE,
        path=settings.REFRESH_TOKEN_COOKIE_PATH,
    )
    return response


class RegisterSerializer(Serializer):
    email = EmailField()
    password = CharField(min_length=8)
    first_name = CharField(required=False, allow_blank=True)
    last_name = CharField(required=False, allow_blank=True)


class LoginSerializer(Serializer):
    email = EmailField()
    password = CharField()


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        ensure_billing_profile(request.user)
        return Response(UserSerializer(request.user).data)


class UserListView(generics.ListAPIView):
    queryset = User.objects.all().order_by("email")
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]


class LogoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        response = Response({"detail": "Logged out."}, status=status.HTTP_200_OK)
        response.delete_cookie(settings.ACCESS_TOKEN_COOKIE, path=settings.ACCESS_TOKEN_COOKIE_PATH)
        response.delete_cookie(settings.REFRESH_TOKEN_COOKIE, path=settings.REFRESH_TOKEN_COOKIE_PATH)
        return response


class RegisterView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request: Request) -> Response:
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        if User.objects.filter(email=validated["email"]).exists():
            return Response({"detail": "An account with that email already exists."}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.create_user(
            email=validated["email"],
            password=validated["password"],
            first_name=validated.get("first_name", ""),
            last_name=validated.get("last_name", ""),
        )
        ensure_billing_profile(user)
        return build_auth_response(user, status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request: Request) -> Response:
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate(
            request,
            username=serializer.validated_data["email"],
            password=serializer.validated_data["password"],
        )
        if user is None:
            return Response({"detail": "Invalid email or password."}, status=status.HTTP_401_UNAUTHORIZED)
        ensure_billing_profile(user)
        return build_auth_response(user)


class TokenRefreshView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request: Request) -> Response:
        raw_refresh = request.COOKIES.get(settings.REFRESH_TOKEN_COOKIE)
        if not raw_refresh:
            return Response({"detail": "No refresh token."}, status=status.HTTP_401_UNAUTHORIZED)

        refresh = RefreshToken(raw_refresh)
        response = Response(status=status.HTTP_204_NO_CONTENT)
        response.set_cookie(
            settings.ACCESS_TOKEN_COOKIE,
            str(refresh.access_token),
            max_age=settings.ACCESS_TOKEN_COOKIE_MAX_AGE,
            httponly=settings.ACCESS_TOKEN_COOKIE_HTTPONLY,
            secure=settings.ACCESS_TOKEN_COOKIE_SECURE,
            samesite=settings.ACCESS_TOKEN_COOKIE_SAMESITE,
            path=settings.ACCESS_TOKEN_COOKIE_PATH,
        )
        response.set_cookie(
            settings.REFRESH_TOKEN_COOKIE,
            str(refresh),
            max_age=settings.REFRESH_TOKEN_COOKIE_MAX_AGE,
            httponly=settings.REFRESH_TOKEN_COOKIE_HTTPONLY,
            secure=settings.REFRESH_TOKEN_COOKIE_SECURE,
            samesite=settings.REFRESH_TOKEN_COOKIE_SAMESITE,
            path=settings.REFRESH_TOKEN_COOKIE_PATH,
        )
        return response


class BillingProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        profile = ensure_billing_profile(request.user)
        return Response(BillingProfileSerializer(profile).data)


class BillingCheckoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        payment_link_url = settings.STRIPE_PAYMENT_LINK_URL
        if payment_link_url:
            return Response({"checkout_url": payment_link_url})

        if settings.DEMO_MODE:
            profile = ensure_billing_profile(request.user)
            profile.plan_name = "Professional"
            profile.subscription_status = SubscriptionStatus.ACTIVE
            profile.current_period_end = datetime.date.today() + datetime.timedelta(days=30)
            profile.save(update_fields=["plan_name", "subscription_status", "current_period_end", "updated_at"])
            return Response(
                {
                    "checkout_url": None,
                    "detail": "Demo subscription activated.",
                    "billing_profile": BillingProfileSerializer(profile).data,
                }
            )

        return Response(
            {"detail": "Stripe checkout is not configured."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )
