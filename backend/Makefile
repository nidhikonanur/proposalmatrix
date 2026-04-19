.PHONY: install format lint test

install:
	uv sync

format:
	uv run ruff format .
	uv run ruff check --fix .

lint:
	uv run ruff check .

test:
	DJANGO_SETTINGS_MODULE=config.settings uv run pytest --rootdir=.
