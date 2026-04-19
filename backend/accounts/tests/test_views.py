from __future__ import annotations

import pytest
from rest_framework.test import APIClient

from accounts.models import User
from accounts.tests.helpers import create_user

BASE_URL = "/api/accounts"


@pytest.mark.django_db
def test_current_user_returns_authenticated_user(authenticated_client: tuple[APIClient, User]) -> None:
    client, user = authenticated_client
    response = client.get(f"{BASE_URL}/me/")
    assert response.status_code == 200
    assert response.data["email"] == user.email


@pytest.mark.django_db
def test_current_user_returns_guest_when_unauthenticated(api_client: APIClient) -> None:
    response = api_client.get(f"{BASE_URL}/me/")
    assert response.status_code == 200
    assert response.data["email"] == "dev@localhost"


@pytest.mark.django_db
def test_user_list_returns_all_users(authenticated_client: tuple[APIClient, User]) -> None:
    client, user = authenticated_client
    user2 = create_user(email="user2@example.com", first_name="Second")
    response = client.get(f"{BASE_URL}/list")
    assert response.status_code == 200
    emails = {item["email"] for item in response.data}
    assert user.email in emails
    assert user2.email in emails


@pytest.mark.django_db
def test_register_sets_auth_cookies_and_returns_billing_profile(api_client: APIClient) -> None:
    response = api_client.post(
        f"{BASE_URL}/auth/register",
        {
            "email": "newuser@example.com",
            "password": "strongpass123",
            "first_name": "New",
            "last_name": "User",
        },
        format="json",
    )
    assert response.status_code == 201
    assert response.data["user"]["email"] == "newuser@example.com"
    assert response.data["user"]["billing_profile"]["subscription_status"] == "trial"
    assert "access_token" in response.cookies


@pytest.mark.django_db
def test_login_returns_authenticated_user_payload(api_client: APIClient) -> None:
    create_user(email="login@example.com", password="strongpass123")
    response = api_client.post(
        f"{BASE_URL}/auth/login",
        {"email": "login@example.com", "password": "strongpass123"},
        format="json",
    )
    assert response.status_code == 200
    assert response.data["user"]["email"] == "login@example.com"


@pytest.mark.django_db
def test_billing_profile_returns_default_trial(authenticated_client: tuple[APIClient, User]) -> None:
    client, _ = authenticated_client
    response = client.get(f"{BASE_URL}/billing/profile/")
    assert response.status_code == 200
    assert response.data["subscription_status"] == "trial"


@pytest.mark.django_db
def test_demo_checkout_activates_subscription(
    authenticated_client: tuple[APIClient, User],
    settings,
) -> None:
    client, _ = authenticated_client
    settings.DEMO_MODE = True
    settings.STRIPE_PAYMENT_LINK_URL = ""
    response = client.post(f"{BASE_URL}/billing/checkout/", {}, format="json")
    assert response.status_code == 200
    assert response.data["billing_profile"]["subscription_status"] == "active"
    assert response.data["billing_profile"]["plan_name"] == "Professional"
