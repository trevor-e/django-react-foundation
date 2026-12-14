# django-react-foundation

This repository contains the [Django and DRF package](python/README.md), the
[project blueprint](docs/blueprint.md) and the full-stack starter in `template/`.

The React and Vite package now lives in
[react-vite-foundation](https://github.com/trevor-e/react-vite-foundation).
Existing Git pins and historical `js-v*` tags keep working. To upgrade, change
the source of `react-vite-foundation` in your frontend and regenerate its lockfile.

```sh
pnpm add 'github:trevor-e/react-vite-foundation#v0.17.0'
```

Your TypeScript imports and the `gen-types` command stay the same.

## Start a project

```sh
scripts/new-project.sh myapp ~/dev/myapp
```

The script requires Kanspec and creates a Django, DRF and React project with
authentication, tests, CI and local development tools. The starter installs the
frontend package directly from its standalone repository.

## Install the backend

Choose a `py-v*` tag from [Releases](https://github.com/trevor-e/django-react-foundation/releases).
The Python package remains in the `python` subdirectory.

```sh
uv add "django-drf-foundation @ git+https://github.com/trevor-e/django-react-foundation.git@py-v0.22.1#subdirectory=python"
```

## Verify changes

```sh
(cd python && uv sync --locked --group dev && uv run ruff check . && uv run ruff format --check . && uv run pytest -q)
(cd template/frontend && pnpm install --frozen-lockfile && pnpm run typecheck && pnpm build)
```
