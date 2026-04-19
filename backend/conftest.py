from __future__ import annotations

import os

import django

pytest_plugins = ["shared.tests.helpers", "accounts.tests.helpers"]


def pytest_configure() -> None:
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    django.setup()
