# Generic

Open source AI agent core in Python. A new agent is only configuration, never core code.

## Stack

- LangGraph (ReAct) with `init_chat_model`
- Tools from MCP servers
- FastAPI with streaming
- PostgreSQL with the LangGraph checkpointer
- uv
- Web chat in TypeScript, with pnpm

## Where things are

- `PRD.md`: vision, versions and requirements.
- `ROADMAP.md`: features in order, each linked to its issue.
- `docs/api.md`: the HTTP contract. Created by the first API feature.
- `app/`: the core.
- `agents/<name>/`: one agent per folder, with its config, prompt and MCP servers.
- `web/`: the web chat served by Generic. Created by the first frontend feature.
- `tests/`
  - `unit/`: against fakes.
  - `integration/`: real PostgreSQL and the HTTP API.

## Workflow

One feature at a time, in `ROADMAP.md` order.

- **Backend only:** the steps below with the backend builder.
- **Frontend only:** the same steps with the frontend builder. It uses the API as `docs/api.md` defines it.
- **Both:** two PRs in order.
  1. Backend, with its contract and its pytest scenarios.
  2. Frontend, once the backend is merged, with its browser scenarios.

1. **Issue:** what to build and when it is done.
2. **Contract:** only if the feature touches the API, the stream events or the agent config.
   - `fastapi-pro` writes it in `docs/api.md` with the `api-design-principles` skill.
   - The tester lists what is undefined or untestable. It never proposes endpoints, fields or errors.
   - *The maintainer approves it.*
3. **Scenarios:** `qa-tester` writes black-box scenarios from the issue and `docs/api.md`, without reading the code.
   - Backend: pytest tests, at most 8. The main flow, the errors a client sees and one regression.
   - Frontend: browser scenarios driven in the real app in Chrome, at most 8. The main flow, the errors a user sees and one regression.
   - No scenario for a case another test already covers.
   - It lists open questions with a recommendation.
   - If I agree with every recommendation, I record them in `.features/<feature>.md` and keep going.
   - *I stop and ask the maintainer only for my own observations.*
4. **Build:** the builder of that side codes until every scenario passes.
   - It never changes the approved tests.
   - It never writes its own acceptance tests.
5. **Ship:** the builder runs the `subir-cambios` skill through the merge. I only confirm the merge.
   - It may add the `size/exception` label.
   - In "AI usage" it ticks "AI-generated" and adds "Reviewed by a second AI model and accepted through tests approved by the maintainer."
6. **Close:** tick `ROADMAP.md` and close the issue.

## Agents and tests

- **Backend builder:** `fastapi-pro` on Opus.
- **Frontend builder:** `react-specialist` on Sonnet.
- **Tester:** `qa-tester` on the model the builder does not use.
- **Browser:** frontend acceptance runs in the real app in Chrome. Nobody uses Playwright, builders included.
- **Fast tests:** `TestClient` in-process and a fake chat model by default.
- **Real services:** PostgreSQL, MCP servers or processes only where needed, a handful of tests.
- **Never in tests:** a paid LLM or a real third-party API like HubSpot. Only the version demo, by hand.
- **Done:** every approved test passes.

## "Next steps"

- Answer with the next roadmap features, not chores.
- Check the real state first with `gh issue list`, `gh pr list` and `git worktree list`.
- Format: one bullet per feature, one sub-bullet per field.

- **Grafo ReAct (#3)**
  - State: incomplete, 80%
  - Stage: Build
  - To close: handle tool errors, push
  - Who: builder + `fastapi-pro`

## Rules

- **Issue first:** no change without an issue, except typos.
- **Design first:** API, stream events or agent config changes update `docs/api.md` in the same PR.
- **One change per PR:** if the title needs "and", it is two PRs.
- **PR size:** aim under 200 lines.
  - CI fails over 400 (`pr-size.yml`), lockfiles excluded.
  - Over 400 only because of acceptance tests: one PR with `size/exception`.
- **Branches:** `feat/…`, `fix/…`, `docs/…` from `main`.
- **Commits and PR titles:** Conventional Commits in English, lowercase, e.g. `feat(agent): load tools from mcp servers`.
- **Records:** a line under `[Unreleased]` in `CHANGELOG.md`.
- **Checks:** run `sh .features/checks.sh` before a PR. It mirrors CI.
- **README:** only what Generic is today. No versions, plans or status.
- **Code style**
  - ruff and type hints on every function.
  - Nothing runs at import time. Graph, settings and clients come from factories wired in the FastAPI lifespan.
  - Secrets only from the environment.
  - TypeScript in strict mode, no `any`.
- **Dependencies**
  - Python with uv only, pinned in `uv.lock`, with `exclude-newer`. Audit with `uvx pip-audit`.
  - JavaScript with pnpm only, never npm.

## The loop

Local tooling in `.features/`, not part of the product. Run it from the feature worktree.

```
node ~/projects/generic/.features/loop.mjs approve|explore|build|compare|status <feature>
```

- `approve`: records `docs/api.md` and `.features/<feature>.md` as the reference.
- `explore`: writes scenarios in `tests/test_<feature>_spec.py` and lists open questions.
- `build`: plans and codes until every scenario passes.
- Everything in `.features/` is in English.

## Product direction

- **Audience:** Python developers who want full control without building the core.
- **New agent:** a folder under `agents/`. The core never changes for one agent.
- **Scope:** only ReAct. No per-agent logic and no long-term memory until the PRD says so.
