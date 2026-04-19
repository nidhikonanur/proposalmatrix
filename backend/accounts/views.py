from __future__ import annotations

from django.conf import settings
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import User
from accounts.serializers import UserSerializer


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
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
