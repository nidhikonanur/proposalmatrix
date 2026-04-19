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
