from __future__ import annotations

from django.urls import path

from accounts.views import CurrentUserView, LogoutView, TokenRefreshView, UserListView

urlpatterns = [
    path("me/", CurrentUserView.as_view(), name="current-user"),
    path("list", UserListView.as_view(), name="user-list"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("auth/refresh", TokenRefreshView.as_view(), name="auth-refresh"),
]
