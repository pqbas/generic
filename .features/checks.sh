#!/bin/sh
# Mirrors CI. Run from the feature worktree before opening a PR.
set -e
uv sync --locked
uv run ruff format --check .
uv run ruff check .
uv run pytest
if [ -d web ]; then
  cd web
  pnpm install --frozen-lockfile
  pnpm build
fi
