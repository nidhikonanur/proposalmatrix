from __future__ import annotations

from django.urls import path

from accounts.views import (
    BillingCheckoutView,
    BillingProfileView,
    CurrentUserView,
    LoginView,
    LogoutView,
    RegisterView,
    TokenRefreshView,
    UserListView,
)

urlpatterns = [
    path("me/", CurrentUserView.as_view(), name="current-user"),
    path("list", UserListView.as_view(), name="user-list"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("auth/login", LoginView.as_view(), name="auth-login"),
    path("auth/register", RegisterView.as_view(), name="auth-register"),
    path("auth/refresh", TokenRefreshView.as_view(), name="auth-refresh"),
    path("billing/profile/", BillingProfileView.as_view(), name="billing-profile"),
    path("billing/checkout/", BillingCheckoutView.as_view(), name="billing-checkout"),
]
