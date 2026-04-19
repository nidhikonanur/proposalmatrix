from __future__ import annotations

from typing import Any

import pytest
from rest_framework.test import APIClient

from accounts.models import User


def create_user(
    email: str = "test@example.com",
    password: str = "testpass123",
    first_name: str = "Test",
    last_name: str = "User",
    **kwargs: Any,
) -> User:
    return User.objects.create_user(
        email=email,
        password=password,
        first_name=first_name,
        last_name=last_name,
        **kwargs,
    )


@pytest.fixture
def authenticated_client(api_client: APIClient) -> tuple[APIClient, User]:
    user = create_user()
    api_client.force_authenticate(user=user)
    return api_client, user
